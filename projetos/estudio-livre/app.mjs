import {createSpeaker,voices,rate,pronounce} from './voz.mjs';
import {parse,example,kinds,prompt,pace} from './projeto.mjs';
import {timeline,master,mix,wav,captions} from './som.mjs';
import {archive,unpack} from './arquivo.mjs';
import {stage} from './palco.mjs';
import {encode,surface} from './exportar.mjs';
import {listVoices,requestVoice} from './bridge.mjs';
const el=id=>document.getElementById(id);
const value=id=>el(id).value;
const sayStatus=(text,error=false)=>{el('message').textContent=text;el('message').className=error?'error':''};
const scene=()=>project.cenas[which];
const speed=()=>Number(value('speed'))/100;
const narrator=()=>value('narrator');
const settings=()=>({speed:Number(value('speed')),narrator:narrator(),portrait:value('format')==='v',subs:el('subs').checked,music:el('music').checked});
const canvas=el('canvas');
let project=parse(example),takes=project.cenas.map(()=>null),which=0,frame=0,draw,plan,player,animation,ctx,neural,job,recorder,track,url;
const complete=()=>takes.every(Boolean);
const labelTime=f=>Math.floor(f/1800)+':'+String(Math.floor(f/30)%60).padStart(2,'0');
const choices=(id,list)=>{el(id).replaceChildren(...Object.entries(list).map(([v,t])=>new Option(t,v)))};
choices('kind',kinds);choices('narrator',voices);choices('voice',{'':'Narrador',...voices});el('narrator').value='pm_alex';
function stop(){
 cancelAnimationFrame(animation);
 if(player){player.onended=null;player.stop();player.disconnect();player=null}
 el('play').textContent='▶';
}
function statusError(e){
 console.error(e);
 sayStatus(e.name==='AbortError'?'Interrompido. Suas tomadas prontas foram preservadas.':/fetch|network|importing/i.test(e.message)?
 'Falha ao carregar o recurso. Confira a conexão. Para narrar, você também pode gravar ou importar áudio.':e.message,true);
}
function busy(on){
 for(const control of document.querySelectorAll('button,input,textarea,select'))if(control.id!=='cancel')control.disabled=on;
 el('cancel').hidden=!on;
}
async function task(fn){
 if(job)return;
 stop();job=new AbortController();busy(true);
 try{await fn(job.signal)}catch(e){statusError(e)}finally{job=null;busy(false)}
}
el('cancel').onclick=()=>{job?.abort();if(recorder?.state==='recording')recorder.stop()};
function show(f){
 frame=Math.min(plan.frames-1,Math.max(0,Math.round(f)));
 draw(project,plan,frame,el('subs').checked);
 el('clock').textContent=labelTime(frame)+' / '+labelTime(plan.frames);
 el('seek').value=frame;
}
function resize(){
 const v=value('format')==='v';
 canvas.width=v?540:960;canvas.height=v?960:540;draw=stage(canvas,surface,300);
}
function strip(){
 el('number').textContent='Cena '+(which+1)+' / '+takes.length;
 el('ready').textContent=takes.filter(Boolean).length+' de '+takes.length+' com voz';
 const list=el('strip');
 list.replaceChildren(...takes.map((take,i)=>{
  const button=document.createElement('button');button.textContent=String(i+1).padStart(2,'0');
  button.className=(i===which?'on ':'')+(take?'has':'');button.ariaLabel='Cena '+(i+1)+' · '+project.cenas[i].titulo;
  button.onclick=()=>select(i);button.disabled=Boolean(job);return button;
 }));
 const active=list.children[which];list.scrollLeft=active.offsetLeft-list.children[0].offsetLeft-list.clientWidth/2+20;
}
function times(){
 el('speedLabel').textContent=speed().toFixed(2).replace('.',',')+'×';
 el('pauseLabel').textContent=value('pause')+' ms';
}
function refresh(){
 stop();plan=timeline(project,takes);track=null;
 el('seek').max=plan.frames-1;el('name').textContent=project.titulo;el('result').hidden=true;
 times();strip();
 show(plan.shots[which].start+Math.min(31,Math.floor((plan.shots[which].stop-plan.shots[which].start)*.54)));
}
function select(i){
 which=i;const s=scene();
 for(const [id,val] of Object.entries({kind:s.tipo,title:s.titulo,line:s.fala,items:s.itens.join(' | '),voice:s.voz||'',reading:s.leitura||'',pause:s.pausa}))el(id).value=val;
 el('details').hidden=!['ficha','acao','caos','fim'].includes(s.tipo);
 refresh();
}
function apply(p,clips,config){
 timeline(p,clips);
 if(config){
  el('narrator').value=config.narrator;el('speed').value=config.speed;
  el('format').value=config.portrait?'v':'h';el('subs').checked=!!config.subs;el('music').checked=!!config.music;resize();
 }
 project=p;takes=clips;select(0);el('drawer').hidden=true;
 sayStatus(complete()?'Projeto com voz pronto para revisar.':'Roteiro aberto. Gere a narração ou grave as falas.');
}
function change(id){
 const old=scene(),p=structuredClone(project);
 p.cenas[which]={tipo:value('kind'),titulo:value('title'),fala:value('line'),pausa:Number(value('pause')),
  itens:value('items').trim()?value('items').split('|').map(x=>x.trim()):[],voz:value('voice')||undefined,leitura:id==='line'?'':value('reading').trim()};
 try{
  const valid=parse(p),s=valid.cenas[which];
  const dirty=['fala','leitura','voz','tipo'].some(k=>old[k]!==s[k]);
  const next=takes.slice();if(dirty)next[which]=null;
  timeline(valid,next);project=valid;takes=next;select(which);
  sayStatus(dirty?'A fala mudou. Gere ou grave essa cena novamente.':'Cena atualizada.');
 }catch(e){select(which);statusError(e)}
}
for(const id of ['kind','title','line','pause','voice','reading','items'])el(id).onchange=()=>change(id);
el('speed').oninput=el('pause').oninput=times;
for(const id of ['speed','narrator'])el(id).onchange=()=>{
 stop();sayStatus('As tomadas prontas foram mantidas. Para trocar a voz ou o ritmo, use Refazer voz da cena ou refaça todas.');
};
function move(offset){
 const i=which,j=i+offset;if(j<0||j>=takes.length)return;
 for(const arr of [project.cenas,takes])[arr[i],arr[j]]=[arr[j],arr[i]];
 select(j);
}
el('up').onclick=()=>move(-1);el('down').onclick=()=>move(1);
el('add').onclick=()=>{
 if(takes.length>=16)return sayStatus('O limite é 16 cenas.',true);
 const p=structuredClone(project),next=takes.slice();
 p.cenas.splice(which+1,0,{tipo:'mascote',titulo:'Nova cena',fala:'O que acontece agora?',itens:[],pausa:220});next.splice(which+1,0,null);
 try{timeline(p,next);project=p;takes=next;select(which+1)}catch(e){statusError(e)}
};
el('remove').onclick=()=>{
 if(takes.length<=1)return;
 project.cenas.splice(which,1);takes.splice(which,1);select(Math.min(which,takes.length-1));
};
function drawer(text){el('drawer').hidden=false;el('json').value=text;el('json').focus();el('drawer').scrollIntoView({block:'center'})}
el('paste').onclick=()=>drawer('');
el('edit').onclick=()=>drawer(JSON.stringify(project,null,2));
el('close').onclick=()=>el('drawer').hidden=true;
el('copy').onclick=async()=>{
 try{await navigator.clipboard.writeText(prompt);sayStatus('Prompt copiado. Cole no chat comum e escreva o tema no fim.')}
 catch{drawer(prompt);el('json').select();sayStatus('Selecione e copie o prompt para o chat.')}
};
function accept(text){
 const p=parse(text);
 const same=(s,k)=>k&&['fala','leitura','voz','tipo'].every(x=>s[x]===k[x]);
 apply(p,p.cenas.map((s,i)=>same(s,project.cenas[i])?takes[i]:null));
}
el('apply').onclick=()=>{try{accept(value('json'))}catch(e){statusError(e)}};
el('open').onclick=()=>el('file').click();
el('file').onchange=()=>task(async()=>{
 const file=el('file').files[0];if(!file)return;el('file').value='';
 if(file.size>9e6)throw Error('Arquivo muito grande.');
 const text=await file.text();
 if(file.name.toLowerCase().endsWith('.w1')){const {p,clips,config}=unpack(text);apply(p,clips,config)}else accept(text);
});
function download(data,name,type){
 const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([data],{type}));link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),60000);
}
el('save').onclick=()=>{download(archive(project,takes,settings()),'Projeto.w1','application/octet-stream');sayStatus('Projeto salvo com as tomadas atuais. Para reabrir, escolha Colar roteiro e Abrir arquivo.')};
el('script').onclick=()=>download(JSON.stringify(project,null,2),'Roteiro.json','application/json');
function requireVoice(){if(!complete())throw Error('Falta a voz de uma ou mais cenas. Clique em Gerar narração.')}
el('srt').onclick=()=>task(()=>{requireVoice();download(captions(plan),'Legendas.srt','text/plain')});
el('voiceFile').onclick=()=>task(()=>{requireVoice();download(wav(mix(plan,false)),'Voz.wav','audio/wav')});
el('format').onchange=()=>{resize();refresh()};
el('music').onchange=()=>refresh();el('subs').onchange=()=>{el('result').hidden=true;show(frame)};
el('seek').oninput=()=>{stop();show(Number(value('seek')))};
function audioContext(){ctx??=new AudioContext();return ctx.resume()}
async function play(single=false){
 if(player){stop();return}
 await audioContext();stop();
 const begin=single?plan.shots[which].start:frame>=plan.frames-1?0:frame;
 const end=single?plan.shots[which].stop:plan.frames;
 const samples=single?mix(plan,false):(track??=mix(plan,el('music').checked));
 const b=ctx.createBuffer(1,samples.length,rate);b.copyToChannel(samples,0);
 const source=ctx.createBufferSource();source.buffer=b;source.connect(ctx.destination);
 const t=ctx.currentTime+.055;
 source.onended=()=>{if(source===player){stop();show(end-1)}};
 source.start(t,begin/30,(end-begin)/30);
 player=source;el('play').textContent='Ⅱ';
 const loop=()=>{
  if(player!==source)return;
  const at=Math.max(begin,begin+Math.floor((ctx.currentTime-t)*30));
  if(at!==frame)show(Math.min(at,end-1));
  animation=requestAnimationFrame(loop);
 };
 loop();
}
el('play').onclick=()=>play().catch(statusError);
function keep(i,clip){
 const next=takes.slice();next[i]=master(clip);timeline(project,next);takes=next;
}
async function generate(one,signal){
 await audioContext();
 const redo=!one&&complete();
 if(redo&&!confirm('Refazer todas as falas com as vozes e o ritmo atuais? Isso substitui também as gravações.'))return;
 try{
  neural??=createSpeaker(sayStatus);
  for(const [i,s] of project.cenas.entries()){
   if(one?i!==which:(!redo&&takes[i]))continue;
   signal.throwIfAborted();sayStatus('Gerando a fala '+(i+1)+' de '+takes.length+' no aparelho…');
   await new Promise(r=>setTimeout(r,25));
   const clip=await neural.speak(s.leitura||s.fala,s.voz||narrator(),pace(s,speed()),signal);
   signal.throwIfAborted();keep(i,clip);strip();
  }
 }finally{refresh()}
 if(one)await play(true);else show(0);
 sayStatus(one?'Ouça a tomada. Ajuste a pronúncia ou o ritmo se precisar.':'Voz pronta. Dê play e confira os cortes antes de exportar.');
}
el('listen').onclick=()=>{if(!takes[which])return sayStatus('Gere ou grave a cena primeiro.',true);stop();play(true).catch(statusError)};
el('take').onclick=()=>task(signal=>generate(true,signal));
el('generate').onclick=()=>task(signal=>generate(false,signal));
async function useAudio(buffer){
 if(buffer.byteLength>35000000)throw Error('Envie um áudio de até 35 MB.');
 const offline=new OfflineAudioContext(1,1,rate),b=await offline.decodeAudioData(buffer);
 if(b.duration>30)throw Error('O limite é de 30 segundos por cena.');
 const mono=new Float32Array(b.length);
 for(let ch=0;ch<b.numberOfChannels;ch++){
  const x=b.getChannelData(ch);for(let i=0;i<x.length;i++)mono[i]+=x[i]/b.numberOfChannels;
 }
 keep(which,mono);refresh();sayStatus('Tomada pronta.');await play(true);
}
el('upload').onclick=()=>el('sound').click();
el('sound').onchange=()=>task(async()=>{
 const f=el('sound').files[0];if(!f)return;el('sound').value='';
 if(f.size>35000000)throw Error('Envie um áudio de até 35 MB.');
 await audioContext();await useAudio(await f.arrayBuffer());
});
el('record').onclick=()=>task(async signal=>{
 if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)throw Error('Para gravar, use HTTPS ou importe o áudio.');
 await audioContext();
 const stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true}});
 let timer;
 try{
  signal.throwIfAborted();const chunks=[];recorder=new MediaRecorder(stream);
  const ended=new Promise((ok,no)=>{recorder.ondataavailable=e=>chunks.push(e.data);recorder.onstop=ok;recorder.onerror=e=>no(e.error)});
  recorder.start();sayStatus('Gravando esta cena. Clique em Parar ao concluir.');
  timer=setTimeout(()=>{if(recorder.state==='recording')recorder.stop()},29500);await ended;
  await useAudio(await new Blob(chunks).arrayBuffer());
 }finally{clearTimeout(timer);stream.getTracks().forEach(t=>t.stop());recorder=null}
});
el('profiles').onclick=()=>task(async()=>{
 const rows=await listVoices({base:value('address')});el('profile').replaceChildren(...rows.map(r=>new Option(r.name,r.id)));
 sayStatus(rows.length?'Escolha um perfil de voz autorizado.':'Nenhum perfil local encontrado.');
});
el('local').onclick=()=>task(async signal=>{
 await audioContext();sayStatus('Pedindo a fala ao VoiceStudio local…');
 const audio=await requestVoice({base:value('address'),voice:value('profile'),text:pronounce(scene().leitura||scene().fala),speed:pace(scene(),speed())});
 signal.throwIfAborted();await useAudio(audio);
});
el('export').onclick=()=>task(async signal=>{
 requireVoice();neural?.close();sayStatus('Preparando a exportação…');
 const before=frame;
 let result;
 try{
  result=await encode(project,plan,mix(plan,el('music').checked),{portrait:settings().portrait,quality:value('quality'),sub:el('subs').checked,signal,
   progress:(n,total,c)=>{sayStatus('Renderizando · '+Math.floor(n*100/total)+'% · quadro '+n+' de '+total);
    const g=canvas.getContext('2d');g.save();g.resetTransform();g.drawImage(c,0,0,canvas.width,canvas.height);g.restore()}});
 }finally{show(before)}
 if(url)URL.revokeObjectURL(url);
 url=URL.createObjectURL(result.blob);
 const a=el('result');a.hidden=false;a.href=url;a.download='W1-Estudio.'+result.ext;
 a.textContent='Baixar '+result.ext.toUpperCase()+' · '+result.audio+' · '+(result.blob.size/1e6).toFixed(1)+' MB';
 sayStatus('Render concluído. Toque em Baixar para salvar o vídeo.');a.scrollIntoView({block:'nearest'});
});
const sampleAudio=null;
async function resetExample(){
 const p=parse(example),clips=p.cenas.map(()=>null);
 if(sampleAudio){
  const context=new OfflineAudioContext(1,1,rate);
  for(const [i,t] of sampleAudio.entries()){
   const b=await context.decodeAudioData(Uint8Array.from(atob(t),c=>c.charCodeAt(0)).buffer);
   clips[i]=master(b.getChannelData(0));
  }
 }
 apply(p,clips,{narrator:'pm_alex',speed:104,music:true,subs:true,portrait:true});
 show(0);sayStatus(complete()?'Exemplo pronto. Dê play para ouvir a conversa.':'Exemplo Infinitum aberto. Clique em Gerar narração ou grave a própria voz.');
}
el('demo').onclick=()=>task(resetExample);
resize();select(0);task(resetExample);
