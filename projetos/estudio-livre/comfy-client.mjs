// ComfyUI local-only client. No cloud endpoints, partner-node keys, or implicit uploads.
const fail=msg=>{throw new Error(msg)};
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const nodeId=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,64}$/.test(v)&&!['__proto__','constructor','prototype'].includes(v);
export function localOrigin(value){
 if(typeof value!=='string'||!/^http:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d{1,5})?\/?$/i.test(value.trim()))fail('Use apenas http://127.0.0.1:8188, localhost ou [::1].');
 return new URL(value.trim()).origin;
}
export function parseGraph(text){
 if(typeof text!=='string'||text.length>2_000_000)fail('JSON inválido ou maior que 2 MB.');
 let g;try{g=JSON.parse(text)}catch{fail('JSON inválido. Exporte o workflow no formato API.');}
 if(!object(g))fail('Use o formato API, não o grafo visual.');
 if(object(g.prompt))g=g.prompt;
 const entries=Object.entries(g);if(!entries.length||entries.length>1000||entries.some(([id,n])=>!nodeId(id)||!object(n)||typeof n.class_type!=='string'||!n.class_type.trim()||!object(n.inputs)))fail('Workflow API inválido. Cada nó precisa de class_type e inputs.');
 return g;
}
const safePart=v=>typeof v==='string'&&v.length>0&&v.length<=240&&!/[\\/:\x00-\x1f\x7f]/.test(v)&&v!=='.'&&v!=='..';
const safeFolder=v=>typeof v==='string'&&v.length<=600&&(v===''||v.split('/').every(safePart));
const safePath=v=>typeof v==='string'&&v.length<=850&&v.split('/').every(safePart);
export function inputs(graph){
 const entries=Object.entries(graph).map(([id,n])=>({id,label:`${id} · ${n._meta?.title||n.class_type}`,n}));
 const take=(cls,field)=>entries.filter(x=>cls.includes(x.n.class_type)&&typeof x.n.inputs[field]==='string').map(({id,label})=>({id,label}));
 return {image:take(['LoadImage'],'image'),video:take(['VHS_LoadVideo','LoadVideo'],'video'),text:take(['CLIPTextEncode'],'text')};
}
export function bindMedia(graph,{imageNode,image,videoNode,video,textNode,text}={}){
 const result=structuredClone(graph),c=inputs(result);
 function put(kind,id,value,field){if(value===undefined)return;if(!c[kind].some(x=>x.id===id))fail('Nó incompatível: '+kind);if(kind!=='text'&&!safePath(value))fail('Nome de mídia inválido.');if(kind==='text'&&(typeof value!=='string'||value.length>6000))fail('Prompt inválido.');result[id].inputs[field]=value;}
 put('image',imageNode,image,'image');put('video',videoNode,video,'video');put('text',textNode,text,'text');return result;
}
function validOutput(x){return object(x)&&safePart(x.filename)&&safeFolder(x.subfolder??'')&&['output','temp'].includes(x.type??'output')&&/\.(mp4|webm|mov|mkv|gif)$/i.test(x.filename);}
export function videoOutputs(h){
 if(!object(h?.outputs))return[];
 const found=[];for(const o of Object.values(h.outputs))if(object(o))for(const list of Object.values(o))if(Array.isArray(list))for(const x of list)if(validOutput(x))found.push({filename:x.filename,subfolder:x.subfolder??'',type:x.type??'output'});
 return [...new Map(found.map(x=>[JSON.stringify(x),x])).values()];
}
export function makeClient(base,fetcher=fetch){
 const origin=localOrigin(base);
 async function request(path,options={}){
  const r=await fetcher(origin+path,{method:'GET',...options,credentials:'omit',redirect:'error',signal:options.signal??AbortSignal.timeout(options.body instanceof FormData?180000:15000)});
  let data;try{data=await r.json()}catch{fail('O ComfyUI não retornou JSON (HTTP '+r.status+').');}
  if(!r.ok)fail('ComfyUI HTTP '+r.status+': '+String(data.error?.message||data.error||'Confira os nós e modelos.').slice(0,400));return data;
 }
 return {origin,stats:()=>request('/system_stats'),async upload(file,kind){
  if(!['image','video'].includes(kind)||!file||typeof file.name!=='string'||!safePart(file.name)||!Number.isFinite(file.size)||file.size<=0||file.size>(kind==='image'?25:200)*1024*1024)fail('Arquivo inválido ou maior que o limite (imagem 25 MB, vídeo 200 MB).');
  if(!(kind==='image'?/\.(png|jpe?g|webp)$/i:/\.(mp4|webm|mov)$/i).test(file.name))fail('Formato de mídia não suportado.');
  const form=new FormData();form.append('image',file,file.name);form.append('type','input');form.append('subfolder','w1');form.append('overwrite','false');
  const x=await request('/upload/image',{method:'POST',body:form});if(x.type!=='input'||!safePart(x.name)||!safeFolder(x.subfolder??''))fail('Nome de upload inválido.');return x.subfolder?x.subfolder+'/'+x.name:x.name;
 },async queue(graph,confirmed){
  if(confirmed!==true)fail('Confirme a execução do workflow confiável.');
  const validated=parseGraph(JSON.stringify(graph));const x=await request('/prompt',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({prompt:validated,client_id:crypto.randomUUID()})});
  if(typeof x.prompt_id!=='string'||!/^[A-Za-z0-9_-]{1,128}$/.test(x.prompt_id))fail('ComfyUI não retornou um ID válido.');return x.prompt_id;
 },async history(id){if(typeof id!=='string'||!/^[A-Za-z0-9_-]{1,128}$/.test(id))fail('ID inválido.');const h=await request('/history/'+encodeURIComponent(id));return Object.hasOwn(h,id)?h[id]:null;},view(x){if(!validOutput(x))fail('Saída inválida.');return origin+'/view?'+new URLSearchParams({filename:x.filename,subfolder:x.subfolder??'',type:x.type??'output'}).toString();}};
}
