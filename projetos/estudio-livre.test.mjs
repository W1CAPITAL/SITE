import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {parse,example,pace,kinds} from './estudio-livre/projeto.mjs';
import {master,timeline,mix,captions,wav} from './estudio-livre/som.mjs';
import {rate,pronounce,verify,engine} from './estudio-livre/voz.mjs';
import {parseOrigin,requestVoice} from './estudio-livre/bridge.mjs';
import {archive,unpack} from './estudio-livre/arquivo.mjs';
import {binary} from './estudio-livre/mascote.mjs';
import {stage} from './estudio-livre/palco.mjs';
const one=(s={})=>parse({...example,cenas:[{...example.cenas[0],...s}]});
const sample=Float32Array.from({length:rate},(_,i)=>i<4000||i>20400||i>9000&&i<13000?0:.35*Math.sin(i*.047));
const data=master(sample);
test('aceita respostas de chat com ou sem cerca e preserva somente campos declarados',()=>{
 const p=parse(example);assert.deepEqual(parse('```json\n'+JSON.stringify(example)+'\n```'),p);
 assert.deepEqual(parse({...example,token:'x'}),p);
 assert.throws(()=>parse('não é JSON'));
 for(const s of [{tipo:'__proto__'},{tipo:['fim']},{titulo:''},{voz:'constructor'},{pausa:0},{fala:'a'.repeat(76)},{itens:[null]}])assert.throws(()=>one(s));
 assert.throws(()=>parse({...example,cenas:Array(17).fill(example.cenas[0])}));
});
test('dicionário separado da legenda, ritmo por situação e pesos verificados',async()=>{
 assert.equal(pronounce('Infinitum, da W1'),'Infinítum, da dáblio um');
 assert.ok(pace({tipo:'caos'},1)>pace({tipo:'fim'},1));
 await assert.rejects(()=>verify('voices/pf_dora.bin',new Uint8Array(20)),/incorreto/);
});
test('a inferência recebe fonemas pt-br e devolve a saída neural',async()=>{
 const calls=[];
 const dict={initialize(){},setVoice(id){calls.push(id)},getPhonemes(s){calls.push(s);return [{phonemes:'a',terminator:'!'}]}};
 const ort={env:{wasm:{}},Tensor:class {constructor(type,data){this.data=data}},
  InferenceSession:{create:async()=>({run:async input=>{
   assert.deepEqual([...input.input_ids.data],[0n,43n,5n,0n]);
   assert.equal(input.style.data.length,256);return {waveform:{data:sample}};
  }})}};
 const say=await engine(()=>{},{load:async()=>new ArrayBuffer(8192),ort,dict});
 assert.deepEqual(await say('W1','pm_alex'),sample);
 assert.deepEqual(calls,['pt-br','dáblio um']);
 await assert.rejects(()=>say('W1','foo'),/Voz/);
});
test('corta bordas em silêncio, preserva pausa interna, rejeita silêncio e valores inválidos',()=>{
 assert.ok(data.length<sample.length&&data.length>16000);
 assert.equal(data.slice(8500,10200).some(x=>Math.abs(x)>.001),false);
 assert.throws(()=>master(new Float32Array(rate)),/fala/);
 assert.throws(()=>master(new Float32Array(rate).fill(NaN)),/inválida/);
 assert.throws(()=>master(new Float32Array(rate*31)));
});
test('sem cortes no fim da fala, boca responde ao sinal e o mix é reproduzível',()=>{
 const p=parse(example),plan=timeline(p,p.cenas.map(()=>data));
 let f=0;
 for(const s of plan.shots){
  assert.equal(s.start,f);assert.equal(s.end-s.at,data.length);
  assert.ok(s.stop*800>=s.end+s.s.pausa*24);
  assert.ok(s.mouth.some(x=>x>.1));assert.equal(s.mouth.at(-1),0);f=s.stop;
 }
 assert.equal(plan.samples,plan.frames*800);
 assert.throws(()=>timeline(p,p.cenas.map(()=>new Float32Array(15*rate))),/dois minutos/);
 const short=timeline(one(),[data]),x=mix(short);
 assert.deepEqual(x,mix(short));assert.ok(x.every(y=>Math.abs(y)<=.94));
 assert.deepEqual(mix(short,false).slice(short.shots[0].at,short.shots[0].end),data);
 assert.equal(new DataView(wav(x)).getUint32(40,true),x.length*2);
 assert.ok(captions(plan).includes('00:00:00,120 -->'));
});
test('o projeto guarda áudio PCM e restaura as falas sem precisar do modelo',()=>{
 const p=one(),config={speed:104,narrator:'pm_alex'};
 const json=archive(p,[data],config),saved=unpack(json);
 assert.deepEqual(saved.p,p);assert.equal(saved.clips[0].length,data.length);
 assert.ok(saved.clips[0].every((x,i)=>Math.abs(x-data[i])<.00002));
 assert.throws(()=>unpack(json.replace('pm_alex','invalid')));
 assert.throws(()=>unpack(json.replace('w1-livre-1','w1-livre-2')));
});
test('VoiceStudio externo só aceita serviço local e rejeita velocidade fora da faixa',async()=>{
 for(const u of ['https://example.com','http://127.0.0.1.evil.example','http://u@localhost','http://localhost/data'])assert.throws(()=>parseOrigin(u));
 await assert.rejects(()=>requestVoice({base:'http://localhost',text:'Teste',voice:'pt_br',speed:5}),/Ritmo/);
});
test('a personagem WebAssembly não usa rede, sistema ou aleatoriedade externa',()=>{
 const mod=new WebAssembly.Module(Buffer.from(binary,'base64'));
 assert.deepEqual(WebAssembly.Module.imports(mod),[]);
 const m=new WebAssembly.Instance(mod).exports;m._initialize?.();
 assert.equal(m.init(1000,1000),0);
 const ptr=m.init(170,3000);
 const pose=a=>{m.frame(1,0,a,0,.22,0,.2,0,0,0,1,0,.25);return new Uint8Array(m.memory.buffer,ptr,170*170*4).slice()};
 const x=pose(.12);assert.ok(x.some(v=>v));assert.notDeepEqual(x,pose(.5));assert.deepEqual(x,pose(.12));
});
test('todas as cenas pintam nas duas orientações inclusive durante os cortes',()=>{
 const ctx=new Proxy({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),measureText:s=>({width:s.length*36}),
 createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]??(()=>{})});
 const canvas=(width,height)=>({width,height,getContext:()=>ctx});
 const p=parse(example),plan=timeline(p,[]);
 assert.deepEqual(new Set(p.cenas.map(x=>x.tipo)),new Set(Object.keys(kinds)));
 for(const dims of [[180,320],[320,180]]){
  const draw=stage(canvas(...dims),canvas,112);
  for(const s of plan.shots)for(const f of [s.start,(s.start+s.stop)/2,s.stop-1])draw(p,plan,f);
 }
});
test('HTML portátil contém todos os controles e é um módulo válido',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'w1-portatil-'));
 try{
  execFileSync(process.execPath,[fileURLToPath(new URL('../scripts/estudio-livre/portatil.mjs',import.meta.url)),dir]);
  const html=await readFile(join(dir,'Estudio-Livre-W1.html'),'utf8'),code=html.split('<script type="module">')[1].split('</script>')[0];
  execFileSync(process.execPath,['--input-type=module','--check'],{input:code});
  for(const [,id] of code.matchAll(/el\('([a-zA-Z]+)'\)/g))assert.ok(html.includes('id="'+id+'"'),id);
  assert.doesNotMatch(code,/speechSynthesis|innerHTML\s*=|eval\s*\(/);
 }finally{await rm(dir,{recursive:true,force:true})}
});

test('painel ComfyUI existe na versão web e não quebra o HTML portátil',async()=>{
 const source=await readFile(new URL('./estudio-livre/index.html',import.meta.url),'utf8');
 assert.ok(source.includes('href="./comfy.html"'));
 const dir=await mkdtemp(join(tmpdir(),'w1-comfy-portatil-'));
 try{
  execFileSync(process.execPath,[fileURLToPath(new URL('../scripts/estudio-livre/portatil.mjs',import.meta.url)),dir]);
  const html=await readFile(join(dir,'Estudio-Livre-W1.html'),'utf8');
  assert.ok(!html.includes('href="./comfy.html"'));
 }finally{await rm(dir,{recursive:true,force:true})}
});
