// Kokoro 82M. O dicionário só fornece fonemas. O sinal de voz vem da rede neural.
// O carregador aceita dependências injetadas para uso local e testes sem rede.
export const rate=24000;
export const voices={pf_dora:'Dora',pm_alex:'Alex',pm_santa:'Santa'};
const source='https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/1939ad2a8e416c0acfeecc08a694d14ef25f2231/';
const ortBase='https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/';
const dictBase='https://cdn.jsdelivr.net/npm/espeak-phonemizer@0.2.0/dist';
export const weights={
 'onnx/model_quantized.onnx':'fbae9257e1e05ffc727e951ef9b9c98418e6d79f1c9b6b13bd59f5c9028a1478',
 'voices/pf_dora.bin':'3da7b5b2d91847ebf5646f57631af6ececae3c29a89cd300f06edf9aa6cfe9ee',
 'voices/pm_alex.bin':'0175c753f59c54e7fd5a995bedef0c5ff2fb67e0043dd3dcb2ae74ec2acbeb2a',
 'voices/pm_santa.bin':'8b012db3185778afe2e45a62cbad69db73021774fe68dda634bcc748a982eede'
};
export async function verify(name,bytes){
 const hash=await crypto.subtle.digest('SHA-256',bytes);
 if(!Object.hasOwn(weights,name)||Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('')!==weights[name])
  throw Error('Arquivo do modelo incompleto ou incorreto. Refaça o download.');
 return bytes;
}
async function downloadWeight(name,notify){
 const url=source+name;
 let cache;
 try{cache=await caches.open('w1-kokoro-1')}catch{}
 const saved=await cache?.match(url);
 if(saved){
  try{return await verify(name,await saved.arrayBuffer())}catch{await cache.delete(url)}
 }
 const response=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer'});
 if(!response.ok)throw Error('Falha no download da voz ('+response.status+'). Confira sua conexão ou importe a voz.');
 const stream=response.body.getReader(),parts=[];
 let size=0;
 for(;;){
  const {value,done}=await stream.read();if(done)break;
  parts.push(value);size+=value.length;
  if(size>100e6){await stream.cancel();throw Error('Arquivo de voz inválido.')}
  if(name.endsWith('onnx'))notify('Baixando o modelo · '+Math.ceil(size/1e6)+' de 93 MB');
 }
 const data=await verify(name,await new Blob(parts).arrayBuffer());
 try{await cache?.put(url,new Response(data))}catch{}
 return data;
}
export async function engine(notify=()=>{},deps=null){
 let ort,dict,load;
 if(deps)({ort,dict,load}=deps);
 else{
  notify('Preparando a voz no dispositivo…');
  [ort,dict]=await Promise.all([import(ortBase+'ort.wasm.bundle.min.mjs'),import(dictBase+'/espeak.mjs')]);
  ort.env.wasm.wasmPaths=ortBase;
  load=name=>downloadWeight(name,notify);
 }
 ort.env.wasm.numThreads=1;
 await dict.initialize(deps?undefined:dictBase);
 await dict.setVoice('pt-br');
 const model=await load('onnx/model_quantized.onnx');
 notify('Abrindo o modelo de voz…');
 const session=await ort.InferenceSession.create(new Uint8Array(model),{executionProviders:['wasm']});
 const styles={};
 return async function say(text,id,speed=1){
  if(!Object.hasOwn(voices,id)||!(speed>=.78&&speed<=1.24))throw Error('Voz ou ritmo inválido.');
  const style=styles[id]??=new Float32Array(await load('voices/'+id+'.bin'));
  const ipa=dict.getPhonemes(pronounce(text)).map(({phonemes,terminator})=>phonemes+(terminator||'')).join(' ');
  const tokens=Array.from(ipa.replace(/\([a-z-]+\)/g,''),x=>vocab[x]).filter(Number.isInteger);
  if(!tokens.length||tokens.length>509)throw Error('Divida a fala em frases mais curtas.');
  const offset=tokens.length*256;
  const input_ids=new ort.Tensor('int64',BigInt64Array.from([0,...tokens,0],BigInt),[1,tokens.length+2]);
  const data=await session.run({input_ids,style:new ort.Tensor('float32',style.slice(offset,offset+256),[1,256]),speed:new ort.Tensor('float32',Float32Array.of(speed),[1])});
  const result=data.waveform.data.slice();
  for(const item of Object.values(data))item.dispose?.();
  return result;
 };
}
export function pronounce(text){
 return text.trim().replace(/\bW1\b/gi,'dáblio um').replace(/\bCRM\b/g,'cê érre eme')
 .replace(/\bInfinitum\b/gi,'Infinítum').replace(/\bWhatsApp\b/gi,'uáts áp').replace(/\bPDF\b/g,'pê dê éfe');
}
// Mapeamento IPA do tokenizer.json de onnx-community/Kokoro-82M-v1.0-ONNX (Apache-2.0).
const vocab={"$":0,";":1,":":2,",":3,".":4,"!":5,"?":6,"—":9,"…":10,"\"":11,"(":12,")":13,"“":14,"”":15," ":16,"̃":17,"ʣ":18,"ʥ":19,"ʦ":20,"ʨ":21,"ᵝ":22,"ꭧ":23,"A":24,"I":25,"O":31,"Q":33,"S":35,"T":36,"W":39,"Y":41,"ᵊ":42,"a":43,"b":44,"c":45,"d":46,"e":47,"f":48,"h":50,"i":51,"j":52,"k":53,"l":54,"m":55,"n":56,"o":57,"p":58,"q":59,"r":60,"s":61,"t":62,"u":63,"v":64,"w":65,"x":66,"y":67,"z":68,"ɑ":69,"ɐ":70,"ɒ":71,"æ":72,"β":75,"ɔ":76,"ɕ":77,"ç":78,"ɖ":80,"ð":81,"ʤ":82,"ə":83,"ɚ":85,"ɛ":86,"ɜ":87,"ɟ":90,"ɡ":92,"ɥ":99,"ɨ":101,"ɪ":102,"ʝ":103,"ɯ":110,"ɰ":111,"ŋ":112,"ɳ":113,"ɲ":114,"ɴ":115,"ø":116,"ɸ":118,"θ":119,"œ":120,"ɹ":123,"ɾ":125,"ɻ":126,"ʁ":128,"ɽ":129,"ʂ":130,"ʃ":131,"ʈ":132,"ʧ":133,"ʊ":135,"ʋ":136,"ʌ":138,"ɣ":139,"ɤ":140,"χ":142,"ʎ":143,"ʒ":147,"ʔ":148,"ˈ":156,"ˌ":157,"ː":158,"ʰ":162,"ʲ":164,"↓":169,"→":171,"↗":172,"↘":173,"ᵻ":177};

// Apenas código e parâmetros internos entram no módulo do Worker.
// O texto do usuário é transferido como dado por postMessage.
export function createSpeaker(notify){
 const constants=JSON.stringify({source,ortBase,dictBase,weights,voices,vocab});
 const js=[
  'const {source,ortBase,dictBase,weights,voices,vocab}='+constants+';',
  verify.toString(),downloadWeight.toString(),pronounce.toString(),engine.toString(),
  `let speak;
   onmessage=async event=>{
    try{
     speak??=await engine(progress=>postMessage({progress}));
     postMessage({progress:'Sintetizando a fala no dispositivo…'});
     const clip=await speak(...event.data);
     postMessage({clip},[clip.buffer]);
    }catch(e){postMessage({error:String(e.message||e)})}
   };`
 ].join('\n');
 let worker;
 function close(){worker?.terminate();worker=null}
 function start(){
  const url=URL.createObjectURL(new Blob([js],{type:'text/javascript'}));
  try{worker=new Worker(url,{type:'module'})}finally{URL.revokeObjectURL(url)}
 }
 return {close,speak(text,id,speed,signal){
  return new Promise((resolve,reject)=>{
   signal.throwIfAborted();if(!worker)start();
   const finish=(err,result)=>{
    signal.removeEventListener('abort',cancel);
    if(err){close();reject(err)}else resolve(result);
   };
   const cancel=()=>finish(signal.reason);
   signal.addEventListener('abort',cancel,{once:true});
   worker.onerror=e=>finish(Error(e.message||'Não foi possível iniciar a voz neste navegador.'));
   worker.onmessage=({data})=>{
    if(data.progress)notify(data.progress);
    else if(data.error)finish(Error(data.error));
    else finish(null,data.clip);
   };
   worker.postMessage([text,id,speed]);
  });
 }};
}
