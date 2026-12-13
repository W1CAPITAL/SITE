// Integração opcional com um VoiceStudio já instalado no próprio computador.
const check=(ok,message)=>{if(!ok)throw Error(message)};
export function parseOrigin(s){const u=new URL(s);check(u.protocol==='http:'&&['127.0.0.1','localhost','[::1]'].includes(u.hostname)&&u.pathname==='/'&&!u.username&&!u.password&&!u.search&&!u.hash,'VoiceStudio exige localhost; não exponha uma API de voz pública');return u.origin;}
export async function requestVoice({base,text,voice,speed=1,fetcher=fetch}){
 const host=parseOrigin(base);check(typeof text==='string'&&text.length>=4&&text.length<=1500,'Roteiro de voz inválido');check(typeof voice==='string'&&/^[\p{L}0-9_-]{2,100}$/u.test(voice),'Voz inválida');
 check(Number.isFinite(speed)&&speed>=.78&&speed<=1.24,'Ritmo inválido');
 const r=await fetcher(host+'/v1/audio/speech',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({model:'tts-1',input:text,voice,response_format:'wav',speed,language:'pt',instructions:'Português brasileiro natural, expressivo, com pausas humanas; sem entonação robótica.'}),credentials:'omit',redirect:'error',signal:AbortSignal.timeout(120000)});
 check(r.ok,'VoiceStudio HTTP '+r.status+'; confirme modelo/voz pt-BR instalada');
 check(/audio\/(wav|x-wav|wave|vnd.wave)|application\/octet-stream/i.test(r.headers.get('content-type')||''),'VoiceStudio não retornou WAV');
 const buf=await r.arrayBuffer();check(buf.byteLength>=4&&buf.byteLength<=35_000_000,'Narração inválida');return buf;
}
export async function listVoices({base,fetcher=fetch}){
 const host=parseOrigin(base);
 const r=await fetcher(host+'/v1/audio/voices',{method:'GET',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(12000)});
 check(r.ok,'VoiceStudio não respondeu à consulta de vozes');
 const data=await r.json();
 const items=Array.isArray(data.voices)?data.voices:[];
 return items.filter(x=>x&&x.type==='profile'&&typeof x.voice_id==='string').map(x=>({
  id:x.voice_id,name:String(x.name||x.voice_id),language:String(x.language||'')
 }));
}
