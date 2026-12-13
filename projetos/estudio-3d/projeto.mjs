export const FPS=30;
export const themes={
  solar:{name:'Solar',paper:'#fff4e7',ink:'#23151b',accent:'#ff641d',text:'#b73508',paint:0xff641d},
  cereja:{name:'Cereja',paper:'#fceaf0',ink:'#340b27',accent:'#ae2054',text:'#971643',paint:0xc32157},
  azul:{name:'Cobalto',paper:'#eaf2ff',ink:'#141f41',accent:'#3765ec',text:'#2148b8',paint:0x3862f7}
};
export const names=['Chegada','Leitura','Escolha','Confirmação','Fechamento'];
export const defaults=()=>({
  version:1,format:'w1-3d',theme:'solar',captions:true,
  lines:['Chegou uma mensagem!','Qual é o assunto?','Escolha uma resposta.','Confira antes de enviar.','Tudo pronto?'],
  lengths:[54,60,66,60,60]
});
export const total=p=>p.lengths.reduce((s,n)=>s+n,0);
export function validate(p){
  if(!p||p.format!=='w1-3d'||p.version!==1||typeof p.theme!=='string'||!Object.hasOwn(themes,p.theme)||typeof p.captions!=='boolean'||
    !Array.isArray(p.lines)||!Array.isArray(p.lengths)||p.lines.length!==names.length||p.lengths.length!==names.length||
    !p.lines.every(x=>typeof x==='string'&&x.length<=52&&!/[\x00-\x1f]/.test(x))||
    !p.lengths.every(n=>Number.isSafeInteger(n)&&n>=15&&n<=1800)||total(p)>1800)
    throw Error('Use um projeto 3D da W1 com cinco cenas de pelo menos 0,5 s e até 60 s no total.');
  return {version:1,format:p.format,theme:p.theme,captions:p.captions,lines:[...p.lines],lengths:[...p.lengths]};
}
export const start=(p,index)=>p.lengths.slice(0,index).reduce((s,n)=>s+n,0);
export function locate(p,frame){
  const f=Math.min(total(p)-1,Math.max(0,Math.floor(frame)));
  let i=0,at=0;
  while(at+p.lengths[i]<=f)at+=p.lengths[i++];
  return {frame:f,index:i,progress:(f-at)/p.lengths[i]};
}
// A faixa inteira cabe em um número inteiro de quadros. A sobra é menor que 1/30 s.
export function fitAudio(p,seconds){
  if(!Number.isFinite(seconds)||seconds<2.5||seconds>60)throw Error('O áudio deve durar entre 2,5 e 60 segundos.');
  return resize(p,Math.ceil(seconds*FPS));
}
export function resize(p,count){
  if(!Number.isSafeInteger(count)||count<75||count>1800)throw Error('Duração inválida.');
  const free=count-15*names.length;
  const weight=p.lengths.map(n=>Math.max(0,n-15)),sum=weight.reduce((a,b)=>a+b,0);
  let limit=0,prev=0;
  return p.lengths.map((n,i)=>{
    limit+=sum?weight[i]/sum:1/names.length;
    const stop=Math.round(free*limit),frames=15+stop-prev;prev=stop;
    return frames;
  });
}
export const time=f=>(f/FPS).toFixed(2).replace('.',',');
export function subtitles(p){
  function clock(n){
    const ms=Math.round(n*1000/FPS);
    const pair=n=>String(n).padStart(2,'0');
    return '00:'+pair(Math.floor(ms/60000))+':'+pair(Math.floor(ms/1000)%60)+','+String(ms%1000).padStart(3,'0');
  }
  let id=0;
  return p.lines.map((text,i)=>text.trim()?[
    String(++id),clock(start(p,i))+' --> '+clock(start(p,i+1)),text.trim(),'',''
  ].join('\n'):'').join('');
}

// Os cinco intervalos do roteiro de Reel do AI Lab são 0–2–6–13–18–22 s.
export function fromReel(plan){
  if(plan.format!=='reel'||plan.scenes?.length!==names.length)throw Error('Escolha um roteiro de Reel.');
  const lines=plan.scenes.map(scene=>scene.headline.replace(/\s+/g,' ').trim());
  if(lines[0].length>52){
    const subject=plan.topic.replace(/\s+/g,' ').trim();
    if(subject.length>52)throw Error('Para animar, reduza o assunto a 52 caracteres e monte o roteiro novamente.');
    lines[0]=subject;
  }
  return validate({...defaults(),lines,lengths:[60,120,210,150,120]});
}
