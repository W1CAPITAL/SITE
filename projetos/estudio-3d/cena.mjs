import {raster,group,add,mul,X,Y,Z} from './malha.mjs';
import {themes,locate,FPS} from './projeto.mjs';

const {sin,cos,PI,abs,min,max}=Math;
const ease=n=>{n=min(1,max(0,n));return n*n*(3-2*n)};
const pulse=(s,a,b)=>ease((s-a)/(b-a));
const mix=(a,b,p)=>a+(b-a)*p;
const move=(a,b,p)=>a.map((v,i)=>mix(v,b[i],p));
const black=0x242230,rubber=0x14151e,visor=0x090918,white=0xfffafa,silver=0xa3a0a8;
const blink=s=>1-.97*max(...[.42,1.54,2.21,3.67,4.89].map(k=>pulse(abs(s-k),.048,0)));

function robot(surface,s,t,paint){
  const {part,link}=surface;
  const enter=pulse(s,0,.57),inspect=pulse(s,.66,1.42)-pulse(s,1.72,2.4);
  const press=pulse(s,2.14,2.55)-pulse(s,2.61,2.97);
  const flip=pulse(s,2.57,3.12),send=pulse(s,3.38,3.99),wave=pulse(s,3.83,4.28);
  const look=pulse(s,.04,.56)-pulse(s,1.57,2.12);
  const bounce=sin(PI*send)*21;
  const turn=-.19+.13*sin(s*2)+.24*wave;
  const world=group([5*sin(t*1.28)-8*look,-16,0],mul(X(.065),Y(turn)));
  const up=2.9*sin(t*3.7)+bounce;
  const torso=world.child([0,-58+up,0],Z(.036*sin(t*3)-.06*inspect));
  // Os pés continuam apoiados durante a leitura. Joelhos e pés flexionam no impulso.
  for(const d of [-1,1]){
    const leg=world.child([d*46,-154+bounce,0],Y(.16*d));
    part(leg,[0,-5,0],[26,53,25],black,.6);
    part(leg,[0,-14,0],[28,9,27],paint,.43);
    part(leg,[0,-53,9],[41,29,48],black,.55,.47,20);
    part(leg,[0,-70,10],[42,12,49],paint,.42,.35);
    part(leg,[0,-79,10],[42,5,48],rubber,.47);
    part(leg,[0,-44,54],[18,3,2],silver,.44);
  }
  part(torso,[0,0,0],[84,81,62],black,.67,.53,28);
  part(torso,[0,0,11],[77,71,58],paint,.66,.48,32);
  part(torso,[0,0,65],[35,33,9],rubber,.9,.55,24);
  part(torso,[0,1,72],[28,27,5],black,.9,.45,22);
  for(let j=-1;j<=1;j++)part(torso,[j*10,0,78],[3,7+7*abs(sin(t*5+j*1.15)),2],white,.62,-1,12);
  part(torso,[0,66,0],[45,26,42],rubber,.44);
  const nod=.17*inspect+.15*press+.19*sin(PI*flip)-.1*wave;
  const head=torso.child([0,156,4],mul(Y(.13+.43*look-.39*send+.11*sin(t*1.97)),mul(X(nod-.07),Z(.066+.13*look-.15*inspect+.058*sin(t*2.8)))));
  // Casco arredondado, fones com aros, display frontal e antena articulada.
  part(head,[0,0,0],[135,107,98],black,.67,.74,40);
  for(const d of [-1,1]){
    part(head,[132*d,-6,0],[20,47,44],rubber,.61,.57,24);
    part(head,[144*d,-6,0],[19,41,39],paint,.57,.61,24);
    part(head,[160*d,-6,1],[6,23,23],black,.76);
    part(head,[165*d,-6,1],[3,13,13],silver,.81);
  }
  part(head,[0,0,70],[126,87,42],0x4b4650,.66,.78,32);
  part(head,[0,0,73],[122,83,45],visor,.63,.28,40);
  part(head,[-62,58,104],[27,3.8,2],0x535364,.65,.22,16,Z(.1));
  const cheerful=pulse(s,2.96,3.18)-pulse(s,4.53,4.87);
  for(const d of [-1,1]){
    const h=blink(s),x=d*45+6*look,y=9-7*inspect+3*sin(t*3.2);
    for(const k of [-1,1]){
      part(head,[x+k*4*cheerful,y,117],[11-4*cheerful,1.5+h*(22+5*look-9*cheerful),4],white,.8,-1,16,Z(k*.72*cheerful));
    }
  }
  for(let i=-5;i<5;i++){
    const point=j=>[j*3.7,-30+9*(j/5)**2+2*press,118];
    link(head,point(i),point(i+1),2.65,white,-1);
  }
  const stalk=head.child([0,96,-8],Z(-.18+.15*sin(t*4.1)+.17*sin(s*9)));
  part(stalk,[0,5,0],[19,15,18],rubber,.63);
  part(stalk,[0,28,0],[6,26,6],silver,.66);
  part(stalk,[0,59,0],[19,19,19],paint,1,.74,24);

  // O cartão chega à mão direita, vira ao toque da esquerda e sai em arco.
  let card=move([196,-38,98],[140,-43,123],enter);
  card=move(card,[48,-81,145],inspect);
  card=move(card,[91,-63,133],pulse(s,1.8,2.15));
  card=add(card,[190*send,335*send+22*sin(t*3)*send,45*send]);
  card[1]+=3*sin(t*3.8);
  const right=move(add(card,[5,-42,-6]),[130,0,87],pulse(s,3.35,3.58));
  const hello=sin((s-4.1)*16);
  const left=move([-118,-85+11*sin(t*4),39],[23,-56,174],press);
  for(const d of [-1,1]){
    const shoulder=[d*77,-22+up,0];
    const hand=d===1?move(right,[146+23*hello,48+10*cos(t*9),122],wave):left;
    const elbow=add(move(shoulder,hand,.46),[d*28,-34,2]);
    part(world,shoulder,[29,28,27],rubber);
    link(world,shoulder,elbow,22,paint);
    part(world,elbow,[24,24,24],black);
    link(world,elbow,hand,19,silver);
    const glove=world.child(hand,Z(d===1?-.18-.32*wave*hello:.2));
    part(glove,[0,-6,0],[28,29,26],black,.7,.54,20);
    for(let k=-1;k<=1;k++){
      const len=9+wave*(d===1?13:0)+(k===0?3:0);
      part(glove,[k*15,12+len*.47,10],[8.5,len,11],black,.8,.56,12,Z(-k*.12));
    }
    part(glove,[-d*21,3,15],[11,16,12],rubber,.85,.48,16,Z(d*.58));
  }
  if(send<1){
    const tile=world.child(card,mul(Z(-.16+.12*inspect+.9*send),Y(PI*flip-.22+.17*sin(t*2))));
    part(tile,[0,0,0],[63,44,11],paint,.26,.48,28);
    for(const d of [-1,1])link(tile,[0,-5,12],[d*49,24,12],4,white,-1);
    part(tile,[54,37,10],[18,18,9],white,1,.23,20);
    part(tile,[54,37,19],[10,10,3],paint);
    link(tile,[26,0,-12],[7,-16,-12],5,white,-1);
    link(tile,[7,-16,-12],[-31,19,-12],5,white,-1);
  }
  if(flip>0&&flip<1){
    for(let j=0;j<11;j++){
      const a=2*PI*j/11,r=65+flip*66,k=sin(PI*flip);
      part(world,add(card,[cos(a)*r,sin(a)*r,6]),[4*k,10*k,4*k],j%3?paint:white,.4,.48,8,Z(a));
    }
  }
}

function lettering(ctx,text,color,accent){
  if(!text.trim())return;
  const words=text.trim().split(/\s+/u);
  let lines=[],font=54;
  for(;font>=20;font-=2){
    ctx.font='900 '+font+'px Arial, "Liberation Sans", sans-serif';
    lines=[''];
    for(const word of words){
      const last=lines.length-1,phrase=(lines[last]+' '+word).trim();
      if(lines[last]&&ctx.measureText(phrase).width>434)lines.push(word);
      else lines[last]=phrase;
    }
    if(lines.length<=2&&lines.every(line=>ctx.measureText(line).width<=434))break;
    if(font===20){
      // URLs e termos sem espaços também precisam respeitar as margens.
      lines=[''];
      for(const char of Array.from(words.join(' '))){
        if(ctx.measureText(lines.at(-1)+char).width>434)lines.push('');
        lines[lines.length-1]+=char;
      }
      break;
    }
  }
  ctx.textAlign='center';ctx.textBaseline='middle';
  lines.forEach((line,i)=>{
    ctx.fillStyle=i===1?accent:color;
    ctx.fillText(line,270,157+(i-(lines.length-1)/2)*font*1.08,434);
  });
}
function star(ctx,x,y,r,color){
  ctx.beginPath();ctx.moveTo(x,y-r);
  ctx.quadraticCurveTo(x,y,x+r,y);ctx.quadraticCurveTo(x,y,x,y+r);
  ctx.quadraticCurveTo(x,y,x-r,y);ctx.quadraticCurveTo(x,y,x,y-r);ctx.fillStyle=color;ctx.fill();
}

// Separa camada 3D, fundo e textos. O quadro depende só do projeto e do relógio.
export function stage(canvas,makeCanvas){
  const ctx=canvas.getContext('2d',{alpha:false});
  const width=canvas.width,height=canvas.height,ratio=width/540;
  const layer=makeCanvas(width,height),fg=layer.getContext('2d');
  const buffer=fg.createImageData(width,height),surface=raster(width,height);
  return (project,frame)=>{
    const {frame:f,index,progress}=locate(project,frame);
    const theme=themes[project.theme],time=f/FPS,s=index+progress;
    ctx.save();ctx.scale(ratio,ratio);
    ctx.fillStyle=theme.paper;ctx.fillRect(0,0,540,960);
    const glow=ctx.createRadialGradient(270,448,24,270,460,396);
    glow.addColorStop(0,theme.accent+'66');glow.addColorStop(1,theme.accent+'00');
    ctx.fillStyle=glow;ctx.fillRect(0,0,540,960);
    ctx.strokeStyle=theme.accent+'52';ctx.lineWidth=1.3;
    for(let j=0;j<3;j++){
      ctx.beginPath();ctx.ellipse(270,493,215+j*46,215+j*46,0,0,2*PI);ctx.stroke();
    }
    for(let j=0;j<6;j++){
      const a=.85+j*PI/3+.16*sin(time*.8),r=224+j%2*26;
      star(ctx,270+cos(a)*r,493+sin(a)*r,11+7*sin(time*3+j),j%2?theme.accent:theme.ink);
    }
    ctx.save();ctx.translate(270,774);ctx.scale(1,.158);
    const shade=ctx.createRadialGradient(0,0,0,0,0,205);
    shade.addColorStop(0,theme.ink+'70');shade.addColorStop(.55,theme.ink+'33');shade.addColorStop(1,theme.ink+'00');
    ctx.fillStyle=shade;ctx.fillRect(-205,-205,410,410);ctx.restore();
    surface.clear();robot(surface,s,time,theme.paint);
    buffer.data.set(surface.pixels);fg.putImageData(buffer,0,0);
    ctx.drawImage(layer,0,0,540,960);
    if(project.captions){
      ctx.save();ctx.translate(0,6*(1-pulse(progress,0,.12)));
      lettering(ctx,project.lines[index],theme.ink,theme.text);ctx.restore();
    }
    ctx.restore();
  };
}
