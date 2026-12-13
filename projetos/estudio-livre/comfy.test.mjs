import test from 'node:test';
import assert from 'node:assert/strict';
import {localOrigin,parseGraph,inputs,bindMedia,makeClient,videoOutputs} from './comfy-client.mjs';
const graph={'64':{class_type:'LoadImage',inputs:{image:'old.png'}},'13':{class_type:'VHS_LoadVideo',inputs:{video:'old.mp4'}},'124':{class_type:'CLIPTextEncode',inputs:{text:'original'}},'178':{class_type:'VHS_VideoCombine',inputs:{save_output:true}}};
test('only explicit HTTP loopback is allowed',()=>{
 assert.equal(localOrigin('http://127.0.0.1:8188/'),'http://127.0.0.1:8188');
 for(const u of ['https://api.example.com','http://localhost.evil.com:8188','http://u@localhost','http://127.0.0.1:8188/x','http://localhost?x=1','http://127.0.0.1#x','http://2130706433:8188'])assert.throws(()=>localOrigin(u));
});
test('API graph maps Wan reference nodes without changing source',()=>{
 const p=parseGraph(JSON.stringify(graph));assert.deepEqual(inputs(p).image.map(x=>x.id),['64']);assert.deepEqual(inputs(p).video.map(x=>x.id),['13']);
 const b=bindMedia(p,{imageNode:'64',image:'w1/ref.png',videoNode:'13',video:'w1/drive.mp4',textNode:'124',text:'Olha e corre.'});
 assert.equal(b['64'].inputs.image,'w1/ref.png');assert.equal(b['13'].inputs.video,'w1/drive.mp4');assert.equal(b['124'].inputs.text,'Olha e corre.');assert.equal(p['64'].inputs.image,'old.png');
 assert.throws(()=>bindMedia(p,{imageNode:'13',image:'a.png'}));assert.throws(()=>bindMedia(p,{imageNode:'64',image:'../a.png'}));
});
test('reject UI format, invalid nodes and prototype keys',()=>{
 for(const p of ['{"nodes":[]}','{}','{"1":{"class_type":"LoadImage","inputs":[]}}','{"__proto__":{"class_type":"LoadImage","inputs":{}}}'])assert.throws(()=>parseGraph(p));
});
test('local service requests only after call; upload, queue, history and video output',async()=>{
 const calls=[];const responses=[{devices:[{name:'T4'}]},{name:'ref.png',subfolder:'w1',type:'input'},{prompt_id:'abc-123'},{'abc-123':{status:{completed:true,status_str:'success'},outputs:{'178':{gifs:[{filename:'render.mp4',subfolder:'w1',type:'output'}],images:[{filename:'preview.png',type:'output'}]}}}}];
 const c=makeClient('http://localhost:8188',async(url,opts)=>{calls.push({url,opts});return new Response(JSON.stringify(responses.shift()),{status:200});});
 assert.equal(calls.length,0);assert.equal((await c.stats()).devices[0].name,'T4');
 assert.equal(await c.upload(new File(['fake'],'ref.png',{type:'image/png'}),'image'),'w1/ref.png');
 await assert.rejects(()=>c.queue(graph,false));assert.equal(calls.length,2);
 assert.equal(await c.queue(graph,true),'abc-123');const h=await c.history('abc-123');const v=videoOutputs(h);assert.equal(v.length,1);assert.equal(v[0].filename,'render.mp4');
 assert.equal(c.view(v[0]),'http://localhost:8188/view?filename=render.mp4&subfolder=w1&type=output');
 assert.deepEqual(calls.map(x=>[new URL(x.url).pathname,x.opts.method]),[['/system_stats','GET'],['/upload/image','POST'],['/prompt','POST'],['/history/abc-123','GET']]);assert.ok(calls.every(x=>x.opts.redirect==='error'&&x.opts.credentials==='omit'));
});
test('reject unsafe returned filenames and remote URLs',()=>{
 const c=makeClient('http://localhost:8188');for(const x of [{filename:'../x.mp4',type:'output'},{filename:'http://evil/x.mp4',type:'output'},{filename:'ok.mp4',subfolder:'../x',type:'output'},{filename:'ok.mp4',type:'input'}])assert.throws(()=>c.view(x));
 assert.deepEqual(videoOutputs({outputs:{'1':{gifs:[{filename:'../x.mp4',type:'output'}]}}}),[]);
});
