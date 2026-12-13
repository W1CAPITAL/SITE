import {FPS,defaults,fitAudio,locate,names,resize,start,subtitles,themes,time,total,validate} from './projeto.mjs';
import {stage} from './cena.mjs';

const el=id=>document.getElementById(id);
const makeCanvas=(width,height)=>Object.assign(document.createElement('canvas'),{width,height});
const canvas=el('preview'),draw=stage(canvas,makeCanvas);
const notice=message=>{el('notice').textContent=message};
let project=defaults(),frame=0,selected=-1,playing=false,raf=0;
let context,buffer,source,recording,url;
const makeButton=(parent,label,click)=>{
  const button=document.createElement('button');
  button.type='button';button.textContent=label;button.onclick=click;
  el(parent).append(button);return button;
};
const beats=names.map((name,i)=>{
  const button=makeButton('beats',name,()=>seek(start(project,i)));
  const number=document.createElement('b');
  number.textContent=String(i+1).padStart(2,'0');button.prepend(number);
  button.setAttribute('aria-label','Cena '+(i+1)+' · '+name);
  return button;
});
const palette=Object.entries(themes).map(([key,theme])=>{
  const button=makeButton('themes',theme.name,()=>{
    pause();project.theme=key;refresh();show(frame);
  });
  const chip=document.createElement('i');chip.style.setProperty('--color',theme.accent);
  button.prepend(chip);
  return [key,button];
});

function refresh(){
  selected=-1;el('captions').checked=project.captions;
  for(const [key,node] of palette)node.setAttribute('aria-pressed',String(project.theme===key));
  el('duration').textContent=time(total(project))+' s';
  el('seek').max=el('scrub').max=total(project)-1;
  el('length-box').hidden=Boolean(buffer);
  el('length').value=total(project);
  el('length').setAttribute('aria-valuetext',time(total(project))+' segundos');
  el('seconds').textContent=time(total(project))+' s';
  el('remove-audio').hidden=!buffer;el('waveform').hidden=!buffer;
  el('choose-audio').textContent=buffer?'Trocar áudio':'Adicionar áudio';
  el('audio-label').textContent=buffer?'Faixa local · '+buffer.duration.toFixed(3).replace('.',',')+' s. Os cortes podem ser ajustados sem encurtar a faixa.':
    'Escolha um áudio de 2,5 a 60 s. As cenas acompanham sua duração. O arquivo fica no aparelho.';
}
function show(n){
  const pos=locate(project,n);frame=pos.frame;
  draw(project,frame);
  el('clock').textContent=time(frame)+' s';
  el('seek').value=frame;el('seek').setAttribute('aria-valuetext',time(frame)+' segundos');
  if(buffer){
    el('scrub').value=frame;
    el('scrub').setAttribute('aria-valuetext',time(frame)+' segundos');
    el('cursor').style.left=(100*frame/(total(project)-1))+'%';
  }
  if(selected===pos.index)return;
  selected=pos.index;
  const i=selected,from=start(project,i),end=start(project,i+1),last=i===names.length-1;
  beats.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
  el('counter').textContent='Cena '+(i+1)+' de '+names.length;
  el('scene-label').textContent=names[i];
  el('phrase').value=project.lines[i];
  el('interval').textContent=time(from)+' – '+time(end)+' s';
  el('cut-label').textContent=last?'Início da cena':'Fim da cena';
  const edge=last?i:i+1;
  el('cut').min=start(project,edge-1)+15;el('cut').max=start(project,edge+1)-15;
  el('cut').value=start(project,edge);
  el('cut-value').textContent=time(start(project,edge))+' s';
}
function pause(){
  playing=false;cancelAnimationFrame(raf);
  if(source){source.stop();source.disconnect();source=null}
  el('play').querySelector('path').setAttribute('d','M6 3v18l15-9z');
  el('play').setAttribute('aria-label','Reproduzir');el('play').title='Reproduzir';
}
function seek(n){pause();show(n)}
function lock(on){
  document.querySelectorAll('button,input,textarea').forEach(node=>{node.disabled=on});
}
function startPlayback(destination){
  const first=frame>=total(project)-1||destination?0:frame;
  show(first);
  const now=buffer?()=>context.currentTime:()=>performance.now()/1000;
  if(buffer){
    source=context.createBufferSource();source.buffer=buffer;
    source.connect(destination?.audio??context.destination);
    source.start(0,first/FPS);
  }
  const origin=now()-first/FPS;
  playing=true;
  el('play').setAttribute('aria-label','Pausar');el('play').title='Pausar';
  el('play').querySelector('path').setAttribute('d','M5 4h5v16H5zm9 0h5v16h-5z');
  function tick(){
    const next=Math.floor((now()-origin)*FPS);
    if(next>=total(project)){
      show(total(project)-1);pause();
      if(destination)destination.recorder.stop();
      return;
    }
    if(next!==frame)show(next);
    raf=requestAnimationFrame(tick);
  }
  raf=requestAnimationFrame(tick);
}
el('play').onclick=async()=>{
  if(playing)return pause();
  try{if(buffer)await context.resume();startPlayback()}
  catch{pause();notice('Não foi possível tocar a faixa. Tente outro arquivo de áudio.')}
};
el('next').onclick=()=>seek(frame+1);
el('back').onclick=()=>seek(frame-1);
el('scrub').oninput=el('seek').oninput=event=>seek(+event.target.value);
let beforeResize;
el('length').oninput=event=>{
  pause();
  beforeResize??={lengths:[...project.lengths]};
  const ratio=frame/total(project),count=+event.target.value;
  project.lengths=resize(beforeResize,count);
  refresh();show(Math.round(ratio*count));
};
el('length').onchange=()=>{beforeResize=null};
el('phrase').onfocus=pause;
el('phrase').oninput=event=>{
  pause();project.lines[selected]=event.target.value.replace(/[\x00-\x1f]/g,' ');show(frame);
};
el('captions').onchange=event=>{project.captions=event.target.checked;show(frame)};
el('safe').onchange=event=>{el('guides').hidden=!event.target.checked};
el('cut').oninput=event=>{
  pause();
  const last=selected===names.length-1,i=last?selected:selected+1;
  const delta=+event.target.value-start(project,i);
  project.lengths[i-1]+=delta;project.lengths[i]-=delta;
  selected=-1;show(start(project,i)-(last?0:1));
};
function waveform(){
  const wave=el('wave'),c=wave.getContext('2d'),data=buffer.getChannelData(0);
  c.clearRect(0,0,wave.width,wave.height);c.fillStyle='#8a3053';
  for(let i=0;i<wave.width;i+=5){
    let amp=0;
    const lo=Math.floor(i*data.length/wave.width),hi=Math.floor((i+5)*data.length/wave.width);
    for(let n=lo;n<hi;n++)amp=Math.max(amp,Math.abs(data[n]));
    const size=Math.max(2,Math.min(1,amp)*wave.height);
    c.fillRect(i,(wave.height-size)/2,3,size);
  }
}
function getFile(button,input,callback){
  el(button).onclick=()=>{pause();el(input).click()};
  el(input).onchange=async event=>{
    const file=event.target.files[0];if(!file)return;
    lock(true);pause();
    try{await callback(file)}
    catch(error){notice(error.message||'Não foi possível abrir o arquivo.')}
    finally{event.target.value='';lock(false)}
  };
}
getFile('choose-audio','audio-file',async file=>{
  if(file.size>25*1024*1024)throw Error('Escolha uma faixa de até 25 MB.');
  context??=new AudioContext();
  notice('Lendo o áudio localmente…');
  let audio;
  try{audio=await context.decodeAudioData(await file.arrayBuffer())}
  catch{throw Error('Áudio inválido. Experimente um arquivo WAV ou MP3.')}
  const count=Math.ceil(audio.duration*FPS);
  const lengths=fitAudio(project,audio.duration);
  if(count!==total(project))project.lengths=lengths;
  buffer=audio;waveform();refresh();show(0);
  notice('Duração ajustada ao áudio. Confira a entrada de cada texto antes de exportar.');
});
el('remove-audio').onclick=()=>{
  pause();buffer=null;refresh();show(0);notice('Faixa removida. A duração e os cortes foram mantidos.');
};
function download(blob,name){
  const link=document.createElement('a');
  link.href=URL.createObjectURL(blob);link.download=name;link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),60000);
}
el('save').onclick=()=>{
  download(new Blob([JSON.stringify(validate(project),null,2)],{type:'application/json'}),'w1-3d.json');
  notice('Projeto salvo sem o áudio. Reabra o JSON e escolha a mesma faixa para recuperar a sincronia.');
};
getFile('open','project-file',async file=>{
  if(file.size>16000)throw Error('Arquivo muito grande para um projeto 3D.');
  let data;
  try{data=JSON.parse(await file.text())}catch{throw Error('O projeto precisa ser um JSON válido.')}
  project=validate(data);buffer=null;refresh();show(0);
  notice('Projeto aberto. Se usou áudio, escolha a faixa original para ouvir a prévia.');
});
el('srt').onclick=()=>{
  const text=subtitles(project);
  if(!text)return notice('Escreva pelo menos uma legenda.');
  download(new Blob([text],{type:'text/plain;charset=utf-8'}),'w1-3d.srt');
};
el('still').onclick=()=>{
  pause();const photo=makeCanvas(1080,1920),n=frame;
  stage(photo,makeCanvas)(project,n);
  photo.toBlob(blob=>blob?download(blob,'w1-quadro-'+n+'.png'):notice('Falha ao exportar o quadro.'));
};

el('sheet').onclick=()=>{
  pause();
  const sheet=makeCanvas(1550,645),ctx=sheet.getContext('2d');
  const card=makeCanvas(540,960),drawCard=stage(card,makeCanvas);
  ctx.fillStyle='#240f1d';ctx.fillRect(0,0,sheet.width,sheet.height);
  for(let i=0;i<names.length;i++){
    const x=25+i*302,first=start(project,i),end=start(project,i+1);
    drawCard(project,Math.floor((first+end)/2));
    ctx.drawImage(card,x,25,288,512);
    ctx.fillStyle='#fff4e7';ctx.font='bold 23px sans-serif';
    ctx.fillText((i+1)+'  '+names[i],x,576);
    ctx.fillStyle='#f5c3ce';ctx.font='20px sans-serif';
    ctx.fillText(time(first)+' – '+time(end)+' s',x,609);
  }
  sheet.toBlob(blob=>blob?download(blob,'w1-cenas.png'):notice('Falha ao gerar a folha de revisão.'));
};

function stopRecording(){
  const current=recording;if(!current)return;
  recording=null;pause();lock(false);
  current.stream.getTracks().forEach(track=>track.stop());
  if(current.cancelled||!current.chunks.length){
    notice('Gravação interrompida. Mantenha a aba visível ou use o renderizador local.');return;
  }
  const blob=new Blob(current.chunks,{type:current.recorder.mimeType||current.mime});
  if(url)URL.revokeObjectURL(url);
  url=URL.createObjectURL(blob);
  const result=el('result');result.href=url;result.hidden=false;
  const ext=blob.type.includes('mp4')?'mp4':'webm';
  result.download='w1-previa.'+ext;
  result.textContent='Baixar prévia em '+ext.toUpperCase();
  notice('Prévia gravada em 540 × 960. Confira o vídeo e o áudio no seu aparelho.');
}
el('record').onclick=async()=>{
  pause();lock(true);el('result').hidden=true;
  let stream;
  try{
    const formats=buffer?['video/mp4;codecs=avc1.420028,mp4a.40.2','video/webm;codecs=vp8,opus']:['video/mp4;codecs=avc1.420028','video/webm;codecs=vp8'];
    const mime=formats.find(type=>window.MediaRecorder?.isTypeSupported(type));
    if(!mime||!canvas.captureStream)throw Error('Sem gravador');
    if(buffer)await context.resume();
    show(0);stream=canvas.captureStream(FPS);
    const audio=buffer?context.createMediaStreamDestination():null;
    if(audio)stream.addTrack(audio.stream.getAudioTracks()[0]);
    const recorder=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:4000000});
    const session={recorder,stream,audio,mime,chunks:[],cancelled:false};recording=session;
    recorder.ondataavailable=event=>{if(event.data.size)session.chunks.push(event.data)};
    recorder.onstop=stopRecording;
    recorder.onerror=()=>{session.cancelled=true;stopRecording()};
    recorder.start();startPlayback(session);
    notice('Gravando em tempo real. Deixe a aba visível até a última cena.');
  }catch{
    if(recording){recording.cancelled=true;stopRecording()}
    else if(stream)stream.getTracks().forEach(track=>track.stop());
    lock(false);notice('Gravação incompatível com este navegador. Salve o projeto e use o renderizador local em Outras opções.');
  }
};
document.addEventListener('visibilitychange',()=>{
  if(!document.hidden)return;
  pause();
  if(recording&&recording.recorder.state!=='inactive'){
    recording.cancelled=true;recording.recorder.stop();
  }
});
if(location.hash.startsWith('#roteiro=')){
  const data=location.hash.slice(9);
  history.replaceState(null,'',location.pathname+location.search);
  try{
    if(data.length>16000)throw Error();
    project=validate(JSON.parse(decodeURIComponent(data)));
    notice('Roteiro aberto. Revise os textos e os cortes. A personagem é uma ilustração. Use capturas reais para demonstrar o produto.');
  }catch{notice('Roteiro inválido. Abrimos o exemplo da W1.')}
}
refresh();show(0);
