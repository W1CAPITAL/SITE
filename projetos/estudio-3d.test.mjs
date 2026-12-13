import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {buildPlan} from './plan-core.mjs';
import {defaults,validate,fitAudio,fromReel,total,start,locate,subtitles,FPS} from './estudio-3d/projeto.mjs';
import {group,raster} from './estudio-3d/malha.mjs';
import {stage} from './estudio-3d/cena.mjs';
import {checkTiming} from '../scripts/reel-studio/render-3d.mjs';

test('o primeiro quadro de cada cena corresponde ao início da legenda',()=>{
 const p=defaults();
 assert.equal(total(p),300);
 for(let i=1;i<5;i++){
  assert.equal(locate(p,start(p,i)-1).index,i-1);
  assert.equal(locate(p,start(p,i)).index,i);
 }
 assert.equal(locate(p,300).frame,299);
 assert.equal(locate(p,-1).frame,0);
 p.lines[1]='';
 const srt=subtitles(p);
 assert.match(srt,/00:00:00,000 --> 00:00:01,800/);
 assert.match(srt,/2\n00:00:03,800 --> 00:00:06,000/);
 assert.match(srt,/00:00:10,000/);
});
test('o áudio cabe inteiro mesmo com duração fracionária e cenas curtas',()=>{
 const p=defaults();
 for(const secs of [2.5,2.501,3,9.01,10.121,18.8,29.995,60]){
  p.lengths=fitAudio(p,secs);
  assert.equal(total(validate(p)),Math.ceil(secs*FPS));
  assert.ok(p.lengths.every(n=>n>=15));
  assert.ok(total(p)/FPS-secs<1/FPS);
 }
 assert.match(subtitles(p),/00:01:00,000/);
 for(const n of [NaN,2.49,60.01,Infinity])assert.throws(()=>fitAudio(p,n));
});
test('roteiro de Reel leva seus cinco tempos e suas falas para o editor',()=>{
 const input={brand:'w1',format:'reel',topic:'retornos atrasados'};
 const plan=buildPlan(input),p=fromReel(plan);
 assert.deepEqual(p.lines,plan.scenes.map(s=>s.headline));
 assert.deepEqual([0,1,2,3,4,5].map(i=>start(p,i)/FPS),[0,2,6,13,18,22]);
 assert.throws(()=>fromReel(buildPlan({...input,format:'carrossel'})));
 assert.throws(()=>fromReel(buildPlan({...input,topic:'x'.repeat(53)})),/52/);
});
test('o JSON salvo só transporta os campos de edição',()=>{
 const p=defaults();
 assert.deepEqual(validate({...p,audio:'example.wav',extra:true}),p);
 for(const patch of [{theme:'__proto__'},{theme:['azul']},{version:2},{captions:1},{lengths:[1]},{lengths:[16.6,24,23,300,200]},
   {lengths:[15,15,15,15,1800]},{lines:['x'.repeat(53),'','','','']}])assert.throws(()=>validate({...p,...patch}));
});
test('o renderizador protege a duração e exige uma faixa real quando há áudio',()=>{
 const media={duration:10,streams:[{codec_type:'audio',duration:'9.986'}]};
 checkTiming(media,300);
 assert.throws(()=>checkTiming(media,302));
 assert.throws(()=>checkTiming({duration:10,streams:[]},300));
});
test('o objeto à frente oculta o de trás em qualquer ordem de desenho',()=>{
 const r=raster(108,192),root=group();
 const near=()=>r.part(root,[0,0,60],[35,35,35],0xff641d,1,-1);
 const far=()=>r.part(root,[0,0,-60],[62,62,62],0x123456,1,-1);
 r.clear();near();far();
 const original=r.pixels.slice(),center=(106*108+54)*4;
 assert.deepEqual([...original.slice(center,center+4)],[255,100,29,255]);
 r.clear();far();near();assert.deepEqual(r.pixels,original);
});
test('voltar ao mesmo quadro reproduz a mesma pose e a última cena tem movimento',()=>{
 let pixels;
 const ctx=new Proxy({
   createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
   createRadialGradient:()=>({addColorStop(){}}),
   putImageData:im=>{pixels=im.data.slice()}
 },{get:(obj,k)=>obj[k]??(()=>{})});
 const canvas=()=>({width:135,height:240,getContext:()=>ctx});
 const draw=stage(canvas(),canvas),p={...defaults(),captions:false};
 draw(p,298);const before=pixels;
 draw(p,299);assert.notDeepEqual(pixels,before);
 draw(p,100);draw(p,298);assert.deepEqual(pixels,before);
});
test('editor local, atalhos e controles acessíveis estão disponíveis',async()=>{
 const read=file=>readFile(new URL(file,import.meta.url),'utf8');
 const html=await read('estudio-3d/index.html'),js=await read('estudio-3d/editor.mjs');
 assert.doesNotMatch(js,/fetch\s*\(|XMLHttpRequest|\.innerHTML\s*=|localStorage|sessionStorage/);
 for(const [,id] of js.matchAll(/el\('([\w-]+)'\)/g))assert.ok(html.includes('id="'+id+'"'),id);
 for(const path of ['../index.html','index.html','../explorar/index.html','../videos/index.html']){
  assert.ok((await read(path)).includes('estudio-3d/'),path);
 }
});
