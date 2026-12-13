/** Exportação offline do Estúdio 3D. O JSON contém apenas dados da cena. */
import {createRequire} from 'node:module';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {readFile,stat} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {FPS,validate,total} from '../../projetos/estudio-3d/projeto.mjs';
import {stage} from '../../projetos/estudio-3d/cena.mjs';
import {probe} from './studio.mjs';

export function checkTiming(media,frameCount){
  const audio=media.streams.find(s=>s.codec_type==='audio');
  const duration=Number(audio?.duration??media.duration);
  if(!audio||!Number.isFinite(duration)||Math.abs(duration-frameCount/FPS)>1/FPS+.001)
    throw Error('Faixa incompatível. Escolha o áudio no Estúdio 3D e salve o projeto com os novos tempos.');
}

export async function render3D(planPath,outPath,sound){
  if(!planPath||!outPath||!outPath.endsWith('.mp4'))
    throw Error('Uso: node scripts/reel-studio/render-3d.mjs projeto.json saida.mp4 [audio.wav]');
  if((await stat(planPath)).size>16000)throw Error('Projeto muito grande.');
  const plan=validate(JSON.parse(await readFile(planPath,'utf8'))),count=total(plan);
  const output=resolve(outPath);
  if(sound)checkTiming(await probe(resolve(sound)),count);
  let createCanvas;
  try{({createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas'))}
  catch{throw Error('Instale @napi-rs/canvas conforme o README do Reel Studio.')}
  const canvas=createCanvas(1080,1920),draw=stage(canvas,createCanvas);
  const args=['-v','error','-nostdin','-n','-f','rawvideo','-pixel_format','rgba',
    '-video_size','1080x1920','-framerate',String(FPS),'-i','pipe:0'];
  if(sound)args.push('-i',resolve(sound),'-map','0:v','-map','1:a:0','-af','asetpts=PTS-STARTPTS','-c:a','aac','-ar','48000','-b:a','192k');
  else args.push('-an');
  args.push('-vf','scale=out_color_matrix=bt709,format=yuv420p','-colorspace','bt709','-color_primaries','bt709',
    '-color_trc','bt709','-c:v','libx264','-preset','veryfast','-crf','17','-movflags','+faststart',output);
  const child=spawn('ffmpeg',args,{stdio:['pipe','ignore','pipe']});
  let diagnostic='';
  child.stderr.on('data',chunk=>{diagnostic=(diagnostic+chunk).slice(-1000)});
  child.stdin.on('error',()=>{}); // Erros de escrita também chegam ao callback de write.
  const done=once(child,'close').catch(err=>{diagnostic=err.message;return [-1]});
  try{
    for(let i=0;i<count;i++){
      draw(plan,i);
      const data=canvas.data();
      if(data.length!==1080*1920*4)throw Error('Quadro inválido.');
      await new Promise((ok,fail)=>child.stdin.write(data,err=>err?fail(err):ok()));
    }
  }catch(error){
    child.stdin.destroy();child.kill();await done;
    throw Error(diagnostic||error.message);
  }
  child.stdin.end();
  if((await done)[0]!==0)throw Error(diagnostic||'Falha na codificação.');
  const media=await probe(output),video=media.streams.find(s=>s.codec_type==='video');
  if(video?.codec_name!=='h264'||Number(video.nb_frames)!==count||video.width!==1080||video.height!==1920||
    video.avg_frame_rate!=='30/1')throw Error('Confira os quadros e as dimensões da saída.');
  if(sound)checkTiming(media,count);
  return {output,frames:count,seconds:count/FPS,audio:Boolean(sound)};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  render3D(...process.argv.slice(2)).then(console.log).catch(err=>{console.error(err.message);process.exitCode=1});
}
