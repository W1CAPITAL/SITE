import {stage} from './palco.mjs';
import {rate} from './voz.mjs';
export function surface(w,h){
 const c=document.createElement('canvas');c.width=w;c.height=h;return c;
}
const tick=()=>new Promise(r=>setTimeout(r,0));
const mp4URL='https://cdn.jsdelivr.net/npm/mp4-muxer@5.2.2/build/mp4-muxer.mjs';
const webmURL='https://cdn.jsdelivr.net/npm/webm-muxer@5.1.4/build/webm-muxer.mjs';
export async function encode(project,plan,track,{portrait,quality,sub,progress,signal}){
 if(!globalThis.VideoEncoder||!globalThis.AudioEncoder)throw Error('Para exportar, abra no Chrome ou Edge atualizado em HTTPS ou no arquivo local.');
 const short=Number(quality),long=short*16/9;
 const width=portrait?short:long,height=portrait?long:short;
 const canvas=surface(width,height),draw=stage(canvas,surface,short>=1080?800:short>=720?568:352);
 const base={width,height,framerate:30,bitrate:Math.round(7600000*(short/1080)**1.48)};
 const avc={...base,codec:'avc1.420029',avc:{format:'avc'}};
 const mp4=(await VideoEncoder.isConfigSupported(avc)).supported;
 const video=mp4?avc:{...base,codec:'vp8'};
 if(!(await VideoEncoder.isConfigSupported(video)).supported)throw Error('Tente uma resolução menor.');
 const options={sampleRate:rate,numberOfChannels:1,bitrate:96000};
 const aac=mp4&&(await AudioEncoder.isConfigSupported({...options,codec:'mp4a.40.2'})).supported;
 const audio={...options,codec:aac?'mp4a.40.2':'opus'};
 if(!(await AudioEncoder.isConfigSupported(audio)).supported)throw Error('Codificação de áudio indisponível neste navegador.');
 const {Muxer,ArrayBufferTarget}=await import(mp4?mp4URL:webmURL);
 const target=new ArrayBufferTarget();
 const mux=new Muxer({target,firstTimestampBehavior:'offset',...(mp4?{fastStart:'in-memory'}:{}),
  video:{codec:mp4?'avc':'V_VP8',width,height,frameRate:30},
  audio:{codec:mp4?(aac?'aac':'opus'):'A_OPUS',sampleRate:rate,numberOfChannels:1}});
 let failed;
 const error=e=>failed=e;
 const ve=new VideoEncoder({error,output:(c,m)=>{try{mux.addVideoChunk(c,m)}catch(e){error(e)}}});
 const ae=new AudioEncoder({error,output:(c,m)=>{try{mux.addAudioChunk(c,m)}catch(e){error(e)}}});
 const stamp=f=>Math.round(f*1e6/30);
 try{
  ve.configure(video);ae.configure(audio);
  for(let f=0;f<plan.frames;f++){
   signal.throwIfAborted();if(failed)throw failed;
   // Exatamente 800 amostras por quadro. Sem relógio de parede nem gravação da tela.
   const data=new AudioData({format:'f32',numberOfChannels:1,numberOfFrames:800,sampleRate:rate,timestamp:stamp(f),data:track.subarray(f*800,f*800+800)});
   try{ae.encode(data)}finally{data.close()}
   draw(project,plan,f,sub);
   const frame=new VideoFrame(canvas,{timestamp:stamp(f),duration:stamp(f+1)-stamp(f)});
   try{ve.encode(frame,{keyFrame:f%60===0})}finally{frame.close()}
   if(f%5===0||ve.encodeQueueSize>5||ae.encodeQueueSize>15){
    progress(f+1,plan.frames,canvas);
    do{await tick();signal.throwIfAborted();if(failed)throw failed}while(ve.encodeQueueSize>5||ae.encodeQueueSize>15);
   }
  }
  await Promise.all([ve.flush(),ae.flush()]);
  if(failed)throw failed;signal.throwIfAborted();mux.finalize();
  const ext=mp4?'mp4':'webm';
  return {blob:new Blob([target.buffer],{type:'video/'+ext}),ext,audio:aac?'AAC':'Opus'};
 }finally{
  if(ve.state!=='closed')ve.close();if(ae.state!=='closed')ae.close();
  canvas.width=1;
 }
}
