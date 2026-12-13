import {rate} from './voz.mjs';
const {PI,sin,cos,min,max,pow,round,abs,exp,sqrt}=Math;
const spf=rate/30;
function power(x,start,end){
 let e=0;for(let j=start;j<end;j++)e+=x[j]*x[j];
 return sqrt(e/max(1,end-start));
}
// Só corta as pontas. As pausas internas e a duração das sílabas ficam intactas.
export function master(source){
 if(!(source instanceof Float32Array)||source.length>rate*30||source.length<rate*.18)throw Error('Use uma gravação de 0,18 a 30 s por cena.');
 const data=new Float32Array(source.length);
 let top=0,prev=0,v=0;
 for(let j=0;j<data.length;j++){
  const x=source[j];if(!Number.isFinite(x))throw Error('Amostra inválida.');
  v=x-prev+.982*v;prev=x;data[j]=v;top=max(top,abs(v));
 }
 const gate=max(.001,top*.015);
 let first=-1,last=0,sum=0,frames=0;
 for(let k=0;k<data.length;k+=240){
  const level=power(data,k,min(k+240,data.length));
  if(level<gate)continue;
  if(first===-1)first=k;
  last=k+240;sum+=level**2;frames++;
 }
 if(frames<7)throw Error('Não detectei fala. Confira o microfone ou gere outra tomada.');
 const clip=data.slice(max(0,first-1680),min(data.length,last+2880));
 const gain=min(10,.136/sqrt(sum/frames));
 for(let j=0;j<clip.length;j++){
  const x=clip[j]*gain,mag=abs(x);
  const y=mag<=.56?x:Math.sign(x)*(.56+.28*Math.tanh((mag-.56)/.28));
  clip[j]=y*min(1,j/100,(clip.length-j)/180);
 }
 return clip;
}
export function timeline(project,takes){
 let n=0;
 const shots=project.cenas.map((s,i)=>{
  const clip=takes[i],len=clip?clip.length:round(rate*max(1.5,s.fala.split(/\s+/).length/2.8));
  const start=n,at=start*spf+(i===0?2880:480),end=at+len;
  n=Math.ceil((end+rate*s.pausa/1000)/spf);
  const mouth=new Float32Array(n-start);
  if(clip)for(let k=0;k<mouth.length;k++){
   const m=(start+k)*spf-at;
   const level=power(clip,max(0,m-120),min(clip.length,m+spf+120));
   mouth[k]=min(1,max(0,(level-.009)*4.7)**.68);
  }
  const groups=[];
  for(const word of s.fala.split(' ')){
   const prev=groups.at(-1);
   if(!prev||prev.length+word.length>=32||(/[.!?,]$/.test(prev)&&prev.length>=14))groups.push(word);
   else groups[groups.length-1]+=' '+word;
  }
  if(groups.length>1&&groups.at(-1).length<11&&groups.at(-2).length+groups.at(-1).length<38){
   const tail=groups.pop();groups[groups.length-1]+=' '+tail;
  }
  let offset=0;
  const cues=groups.map(text=>{
   const begin=at+round(len*offset/s.fala.length);
   offset+=text.length+1;
   return {text,begin,finish:min(end,at+round(len*offset/s.fala.length))};
  });
  return {s,start,at,end,stop:n,mouth,clip,cues};
 });
 if(n>30*120)throw Error('O filme ultrapassou dois minutos. Divida o roteiro.');
 return {shots,frames:n,samples:n*spf};
}
export function mix(plan,music=true){
 const voice=new Float32Array(plan.samples),final=new Float32Array(plan.samples);
 for(const k of plan.shots)if(k.clip)voice.set(k.clip,k.at);
 if(!music)return voice;
 // Teclas elétricas, baixo, bumbo, chimbal e toques de interface.
 const notes=[[146.83,220,277.18,329.63],[164.81,246.94,293.66,369.99],[123.47,185,246.94,293.66],[110,164.81,220,277.18]];
 let seed=15,duck=0,noise=0,shot=0;
 const cycle=2*PI,beat=.50;
 for(let i=0;i<final.length;i++){
  if(shot+1<plan.shots.length&&i>=plan.shots[shot+1].start*spf)shot++;
  const t=i/rate,b=Math.floor(t/beat),h=t-b*beat,u=h%(.5*beat),p=t%2,ns=notes[Math.floor(t/2)%4];
  const rand=((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2147483648)-1,hat=rand-noise;noise=rand;
  duck+=(min(1,abs(voice[i])*22)-duck)*(abs(voice[i])*22>duck?.015:.00019);
  let bed=.062*sin(cycle*(49*h+2*(1-exp(-40*h))))*exp(-18*h)+hat*.009*exp(-75*u);
  bed+=.05*sin(PI*ns[0]*h)*exp(-5*h)*min(1,h*80);
  for(let j=0;j<4;j++){
   const q=p-j*.014;
   if(q>0)bed+=.019*sin(cycle*ns[j]*q+.6*sin(cycle*ns[j]*2*q)*exp(-8*q))*exp(-2*q)*min(1,q*115);
  }
  const ar=ns[[1,3,2,1][b%4]];
  bed+=.018*sin(cycle*ar*2*h)*exp(-9*h)*min(1,h*140);
  let fx=0;
  const dt=t-plan.shots[shot].start/30;
  for(let j=0;j<2;j++){
   const x=dt-.035-.105*j;
   if(x>0&&x<.6)fx+=(shot===0||plan.shots[shot].s.tipo==='celular'?.067:.029)*sin(cycle*(j?880:659.26)*x)*exp(-11*x)*min(1,x*245);
  }
  const fade=min(1,(final.length-i)/(rate*.52));
  final[i]=max(-.94,min(.94,voice[i]+fade*(fx+bed*(1-.79*duck))));
 }
 return final;
}
export function wav(data){
 const bytes=new ArrayBuffer(44+data.length*2),v=new DataView(bytes);
 const put=(k,str)=>[...str].forEach((x,i)=>v.setUint8(k+i,x.charCodeAt(0)));
 put(0,'RIFF');v.setUint32(4,bytes.byteLength-8,true);put(8,'WAVEfmt ');v.setUint32(16,16,true);
 v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);
 v.setUint16(32,2,true);v.setUint16(34,16,true);put(36,'data');v.setUint32(40,data.length*2,true);
 data.forEach((x,i)=>v.setInt16(44+2*i,round(max(-1,min(1,x))*32767),true));
 return bytes;
}
export function captions(plan){
 const stamp=s=>new Date(round(s*1000/rate)).toISOString().slice(11,23).replace('.',',');
 return plan.shots.flatMap(k=>k.cues).map(({text,begin,finish},i)=>[i+1,stamp(begin)+' --> '+stamp(finish),text,''].join('\n')).join('\n');
}
