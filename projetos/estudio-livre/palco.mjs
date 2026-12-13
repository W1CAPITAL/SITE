import {binary} from './mascote.mjs';
// A malha, o pelo, as mãos e o visor são calculados para cada pose em profundidade.
// Um quadro depende exclusivamente do índice, do áudio e do roteiro.
export function stage(canvas,createCanvas,size=320){
 const wasm=new WebAssembly.Instance(new WebAssembly.Module(Uint8Array.from(atob(binary),c=>c.charCodeAt(0)))).exports;
 wasm._initialize?.();
 const ptr=wasm.init(size,size>=700?204000:size>=500?105000:28000);
 if(!ptr)throw Error('Tamanho de malha inválido.');
 const raw=new Uint8ClampedArray(wasm.memory.buffer,ptr,size*size*4);
 const buff=createCanvas(size,size),bc=buff.getContext('2d'),img=bc.createImageData(size,size);
 const vert=canvas.width<canvas.height,W=vert?1080:1920,H=vert?1920:1080,C=W/2,D=H/2;
 const g=canvas.getContext('2d',{alpha:false});
 g.scale(canvas.width/W,canvas.height/H);
const {sin,cos,PI,sqrt,pow,exp,abs,max,min,round,floor}=Math;
const clamp=n=>min(1,max(0,n)),lerp=(a,b,r)=>a+(b-a)*r;
const ease=x=>x*x*(3-2*x),s=(a,b,T=t)=>ease(clamp((T-a)/(b-a))),rise=(at,d=.35)=>1-pow(1-clamp((t-at)/d),4);
const pop=(at,d=.45,N=t)=>{let x=clamp((N-at)/d);return 1+2.55*(x-1)**3+1.55*(x-1)**2};
const bell=(a,d=.12)=>exp(-(((t-a)/d)**2));
const win=(a,b,rd=.22)=>s(a,a+rd)*s(b,b-rd);
const ink='#14131a',berry='#bc1454',hot='#f33c7c',pale='#ffbbd4',paper='#fffaf9',white='#ffffff',muted='#675962',mint='#17694f';
let t=0;
function obj(x,y,scale,angle,alpha,fn){
 if(alpha<=0||scale<=.001)return;
 g.save();g.translate(x,y);g.rotate(angle);g.scale(scale,scale);g.globalAlpha*=clamp(alpha);fn();g.restore();
}
function grad(x,y,ex,ey,stops){
 let a=g.createLinearGradient(x,y,ex,ey);for(let i=0;i<stops.length;i++)a.addColorStop(i/(stops.length-1),stops[i]);return a;
}
function box(x,y,w,h,r,c,edge,b=1){
 g.beginPath();g.roundRect(x,y,w,h,r);if(c){g.fillStyle=c;g.fill()}if(edge){g.strokeStyle=edge;g.lineWidth=b;g.stroke()}
}
function disc(x,y,r,col){
 if(r<.01)return;g.fillStyle=col;g.beginPath();g.arc(x,y,r,0,PI*2);g.fill();
}
function ring(x,y,r,c,l=1,a=0,b=PI*2){
 if(r<.01)return;g.strokeStyle=c;g.lineWidth=l;g.beginPath();g.arc(x,y,r,a,b);g.stroke();
}
function line(points,c,l=3){
 g.beginPath();g.lineCap='round';g.lineJoin='round';g.moveTo(...points[0]);
 for(const q of points.slice(1))g.lineTo(...q);g.strokeStyle=c;g.lineWidth=l;g.stroke();
}
function glow(x,y,r,color,ry=r){
 g.save();g.translate(x,y);g.scale(1,ry/r);let rad=g.createRadialGradient(0,0,0,0,0,r);rad.addColorStop(0,color);rad.addColorStop(1,color.slice(0,7)+'00');
 g.fillStyle=rad;g.fillRect(-r,-r,r*2,r*2);g.restore();
}
function card(x,y,w,h,r,c='#fff',shadow=.14,outline='#fff'){
 g.save();g.shadowColor='rgba(48,8,26,'+shadow+')';g.shadowBlur=canvas.width/W*34;g.shadowOffsetY=canvas.width/W*14;box(x,y,w,h,r,c);g.restore();
 if(outline)box(x,y,w,h,r,null,outline,2);
}
function font(n,bold=true,sp=-.047){
 g.font=(bold?'bold ':'')+n+'px Inter, Arial, sans-serif';g.letterSpacing=n*sp+'px';g.textAlign='left';g.textBaseline='alphabetic';
}
function text(x,y,str,n,c=ink,align='center',maxW=5000,bold=true,ls=-.047){
 str=String(str);font(n,bold,ls);const w=g.measureText(str).width;
 if(w>maxW){n*=maxW/w;font(n,bold,ls)}
 g.textAlign=align;g.fillStyle=c;g.fillText(str,x,y+n*.36);g.textAlign='left';g.letterSpacing='0px';
}
function title(str,x,y,n,at,col=ink,width=W-95,align='center',duration=.34){
 // Entrada por caractere, com queda amortecida e atraso limitado.
 if(t<at)return;
 let chars=Array.from(str);font(n);let sp=-.045*n;
 g.letterSpacing='0px';let advances=chars.map(ch=>g.measureText(ch).width+sp),w=advances.reduce((a,b)=>a+b,0)-sp;
 let fit=min(1,width/w);let px=align==='center'?-w/2:align==='left'?0:-w;
 obj(x,y,fit,0,1,()=>{
  for(let i=0;i<chars.length;i++){
   let a=at+(duration*.58)*i/chars.length,ratio=clamp((t-a)/(.77*duration));
   if(ratio>0){
    let height=pop(a,duration*.74);
    g.save();g.globalAlpha*=min(1,ratio*2.65);
    g.translate(px,(1-height)*n*.58);g.rotate(.12*(1-height));
    g.fillStyle=col;g.fillText(chars[i],0,.36*n);g.restore();
   }
   px+=advances[i];
  }
 });
}
function spark(x,y,r,color,a=0){
 obj(x,y,r,a,1,()=>{g.fillStyle=color;g.beginPath();g.moveTo(0,-1);
 g.quadraticCurveTo(.12,-.12,1,0);g.quadraticCurveTo(.12,.12,0,1);g.quadraticCurveTo(-.12,.12,-1,0);g.quadraticCurveTo(-.12,-.12,0,-1);
 g.fill()});
}
function stars(x,y,scale,at,dark=false){
 for(let i=0;i<5;i++){
  const a=i*PI*.4+.2+.13*sin(i+2*t),r=(.48+.08*sin(t*3+i))*scale;
  spark(x+r*cos(a)*1.19,y+r*sin(a)*.96,(i%2===0?.053:.029)*scale*pop(at+i*.035)*(.67+.28*cos(4*t+i)),[dark?'#ff5994':berry,'#ffac34',dark?white:ink][i%3],t*.52+i);
 }
}
function loop(x,y,rx,ry,phase,col,l=2,shine=false){
 let pt=v=>[x+sin(v)*rx,y+sin(2*v)*ry+sin(v)*ry*.37];
 let arr=[];for(let j=0;j<=170;j++)arr.push(pt(phase+PI*j/85));line(arr,col,l);
 if(shine){
  g.save();let tail=arr.slice(0,42);tail.forEach((v,i)=>{if(!i)return;g.globalAlpha=i/41*.78;line([tail[i-1],v],hot,l*1.15)});
  let p=tail.at(-1);glow(...p,45,'#fb388abb');disc(...p,4,white);g.restore();
 }
}
function back(dark){
 g.fillStyle=dark?grad(0,0,W,H,['#08070e','#190c19','#09090f']):grad(0,0,W,H,['#fffdfa','#fff','#fff5f7']);g.fillRect(0,0,W,H);
 if(dark){
  glow(C+.27*W*sin(t*.62),D+H*.28,W*.76,'#a6085059',H*.92);glow(W*.82,H*.02,W*.55,'#ce1b6639');
  for(let i=0;i<76;i++){
   let x=W*((i*.6187+.01*cos(.6*t+i))%1),y=H*((i*.396+.035*cos(t*.77+i)+1)%1);
   disc(x,y,.65+(i%5)*.36,i%2?'#ffffff30':'#ff639766');
  }
 }else{
  glow(W*.83,D+.2*H*cos(.95*t),W*.62,'#ff8bb025',H*.76);glow(W*.04,H*.94,W*.69,'#ffd1a93c',H*.62);
 }
}
function pointer(x,y,n,press){
 let p=s(press-.03,press+.11),k=bell(press+.04,.088);
 if(t>press)ring(x,y,72*s(press,press+.36),'rgba(245,47,122,'+.71*(1-s(press,press+.36))+')',5);
 obj(x,y,n*(1-.2*k),-.14,1,()=>{
  g.save();g.shadowColor='#2b041871';g.shadowBlur=13;g.shadowOffsetY=5;
  g.beginPath();g.moveTo(0,0);
  for(const point of [[4,68],[22,52],[33,77],[46,71],[35,46],[59,45]])g.lineTo(...point);
  g.closePath();g.fillStyle=ink;g.fill();g.lineJoin='round';g.strokeStyle=white;g.lineWidth=4;g.stroke();g.restore()
 });
}
function check(x,y,r,c=white,p=1){
 const a=[x-.43*r,y],b=[x-.09*r,y+.31*r],d=[x+.49*r,y-.32*r];
 const m=(a,b,p)=>a.map((v,i)=>lerp(v,b[i],p));
 line(p<.38?[a,m(a,b,p/.38)]:[a,b,m(b,d,clamp((p-.38)/.62))],c,r*.15);
}
function icon(key,x,y,n,color){
 obj(x,y,n/50,0,1,()=>{
  if(key==='time'){ring(0,0,20,color,4);line([[0,-11],[0,0],[9,6]],color,4)}
  if(key==='search'){ring(-5,-4,14,color,4);line([[6,7],[19,20]],color,4)}
  if(key==='chat'){box(-21,-18,42,32,9,null,color,3.8);line([[-13,14],[-13,22],[-2,14]],color,3.8);for(let i=-1;i<=1;i++)disc(i*9,-2,2.4,color)}
  if(key==='doc'){box(-16,-20,32,40,5,null,color,4);for(let i=-1;i<=1;i++)line([[-8,10*i],[i===1?1:8,10*i]],color,3.3)}
  if(key==='date'){box(-20,-17,40,37,6,null,color,3.5);for(let i of [-1,1])line([[i*10,-22],[i*10,-12]],color,4);line([[-20,-6],[20,-6]],color,3);check(0,6,12,color)}
  if(key==='send'){line([[-19,0],[18,-17],[6,21],[-2,5],[-19,0]],color,3.7);line([[-2,5],[18,-17]],color,3.7)}
  if(key==='folder'){box(-21,-12,42,29,4,null,color,3.6);line([[-20,-11],[-20,-18],[-3,-18],[3,-12]],color,3)}
  if(key==='arrow'){line([[0,15],[0,-16],[-14,-3]],color,4);line([[0,-16],[14,-3]],color,4)}
 })
}
function avatar(x,y,r){
 g.save();g.beginPath();g.arc(x,y,r,0,PI*2);g.clip();
 box(x-r,y-r,r*2,r*2,0,grad(x-r,y-r,x+r,y+r,['#ffbc94','#e95477','#860f56']));
 disc(x,y-r*.23,r*.31,'#fff3eb');disc(x,y+r*.94,r*.77,'#fff3eb');g.restore()
}
function lines(str,width,px){
 font(px);
 const a=[''];
 for(const word of str.split(' ')){
  const next=(a.at(-1)+' '+word).trim();
  if(a.at(-1)&&g.measureText(next).width>width)a.push(word);else a[a.length-1]=next;
 }
 return a;
}
function heading(str,x,y,w,px,dark,at=0){
 const a=lines(str,w,px);
 const line=min(px,px*2.48/a.length);
 a.forEach((v,i)=>title(v,x,y+(i-(a.length-1)/2)*line*1.07,line,at+i*.08,
  i===a.length-1&&a.length>1?(dark?'#ff73a4':berry):(dark?white:ink),w));
}
function message(str,x,y,w,h,c,at=.23){
 const a=lines(str,w,68),sz=min(68,h/a.length);
 let n=0;
 a.forEach((v,i)=>{
  title(v,x,y+(i-(a.length-1)/2)*sz*1.18,sz,at+n*.014,c,w,'left',min(.43,.13+v.length*.014));n+=v.length;
 });
}
function capsule(x,y,w,label,bg,fg,sign=false){
 box(x-w/2,y-49,w,98,49,bg);text(x-(sign?36:0),y,label,43,fg,'center',w-(sign?145:64));
 if(sign){disc(x+w/2-50,y,35,fg);icon('arrow',x+w/2-50,y,38,bg)}
}
return function draw(project,plan,index,sub=true){
 const f=max(0,min(plan.frames-1,round(index))),k=plan.shots.find(o=>o.stop>f),shot=plan.shots.indexOf(k);
 const {s:o,start,stop,mouth}=k,items=o.itens||[],type=o.tipo;
 const T=f/30,d=(stop-start)/30;
 t=(f-start)/30;
 const q=t/d,a=mouth[f-start]||0,fade=clamp((d-t)*6),dark=['mensagem','caos','fim'].includes(type)||(type==='impacto'&&shot%2===0);
 const fg=dark?white:ink,accent=dark?pale:berry;
 function bot(x,y,n,act='falar',enter=0){
  if(t<enter)return;
  const r=pop(enter,.54),go=t-enter,peek=act==='olhar',wow=act==='surpresa',bye=act==='tchau',turn=peek?-.32:-.04;
  const wave=bye?s(.24,.49,go):act==='oi'?win(.18,min(d,.18+1.2)):0;
  const yaw=turn+.14*sin(3*T)+.37*(1-r),bend=.095*sin(5*T)+.047*sin(10*T)+.13*a;
  const tilt=.115*sin(T*4.2)+(wow?.19:0)+.18*(1-r);
  wasm.frame(T%39.8,bend,yaw,tilt,.29*sin(T*2.2),peek?-.9:sin(T*2.7)*.33,
   bye?s(d-.94,d-.54):0,wow?win(.02,.92,.14):0,wave,peek?0:a,1,wave>.01?1:0,.27+.2*sin(3*T));
  img.data.set(raw);bc.putImageData(img,0,0);
  const hover=sin(T*4.2)*.024+cos(7*T)*.007;
  glow(x,y+n*.435,n*(.33+hover),dark?'#ff13793d':'#44072347',n*.044);
  const l=n*(.69+.31*r)*(1+.02*cos(T*3.4));
  g.drawImage(buff,x-l/2,y+n*hover-l/2,l,l);
 }
 g.save();back(dark);
 const put=(x,y)=>{g.translate(x,y);g.scale(1+.027*q,1+.027*q);g.translate(-x,-y)};
 put(C,D);
 if(type==='mensagem'){
  loop(C,D,W*.74,H*.39,T*.73,'#fe52802e',3,true);
  const bx=vert?C:610,by=vert?D-140:D;
  obj(bx,by+12*sin(T*2),.93+.07*pop(0),-.017*cos(t*2),1,()=>{
   card(-445,-284,890,568,66,grad(-410,-220,370,230,['#371b30','#16121f']),.26,'#935179');
   avatar(-350,-197,44);text(-277,-197,o.titulo,46,white,'left',470);
   text(350,-197,'agora',30,'#e6d6e0','right',165,false);
   line([[-375,-120],[375,-120]],'#ffffff26',2);
   message(o.fala,-374,23,752,235,white,-.68);
   const u=pop(.35);disc(350,192,51*u,hot);icon('arrow',350,192,56*u,white);
  });
  bot(vert?C+100:1450,vert?D+368:D,vert?504:762,'olhar',.28);
 }else if(type==='caos'){
  for(let j=0;j<12;j++){
   const phi=j*2.4+T*.21,u=pop(j*d*.053,.35);
   const x=C+(vert?350:676)*cos(phi),y=D+(j%2?1:-1)*((vert?300:235)+((j*37)%197))+16*cos(j+T*3);
   obj(x,y,(vert?.91:1)*u,.11*sin(j+T),.89,()=>{
    card(-184,-53,368,106,19,'#302030',.1,'#743951');
    icon(['folder','doc','chat'][j%3],-136,0,39,pale);
    text(-91,0,items[j%3]||['E-mail','Agenda','Arquivo'][j%3],35,white,'left',235);
    text(155,-20,'×',26,pale);
   });
  }
  heading(o.titulo,C,D,vert?896:1350,vert?133:146,true,.09);
 }else if(type==='mascote'||type==='impacto'){
  const impact=type==='impacto',x=vert?C:(impact?1370:500),px=vert?C:(impact?503:1383);
  const y=vert?(impact?D-305:D+96):D-36;
  if(dark)for(let j=0;j<4;j++)ring(x,y,210+103*j+31*cos(2*T),'#f3629e3a',2.5);
  else loop(x,y,697,370,T*.8,'#da3a792e',3,true);
  stars(x,y,vert?756:777,.04,dark);
  bot(x,y,vert?(impact?743:860):832,impact?'surpresa':'oi');
  heading(o.titulo,px,vert?(impact?D+295:D-490):D-38,vert?920:810,impact?133:115,dark,.045);
 }else if(type==='ficha'){
  const x=vert?C:1244,y=vert?1050:D-60;
  bot(vert?C:436,vert?404:D-64,vert?485:704,'falar');
  obj(x,y,.95+.05*pop(0),-.014*cos(T*2),1,()=>{
   card(-447,-364,894,728,43,white,.14,'#f2dce3');
   box(-447,-364,894,93,[43,43,0,0],ink);
   text(-387,-318,project.titulo,41,white,'left',624);icon('search',366,-318,46,pale);
   avatar(-346,-174,57);text(-251,-175,o.titulo,63,ink,'left',614);
   for(let j=0;j<3;j++){
    const k=q*3.51-j-.38,on=k>=0&&k<1,yy=-11+137*j;
    obj(0,yy,.98+.02*pop(.15+j*.09),0,1,()=>{
     box(-395,-58,790,116,22,on?berry:'#f7f2f4');
     icon(['folder','time','chat'][j],-329,0,53,on?white:berry);
     text(-258,0,items[j]||'',43,on?white:ink,'left',533);
     if(k>=0)check(335,0,30,on?white:mint,clamp(k*5));
    });
   }
  });
  text(x,y+(vert?427:394),'Demonstração com dados fictícios',26,muted,'center',824,false,0);
 }else if(type==='acao'){
  const x=vert?C:1350,y=vert?1050:D-40,press=.56*d,ok=t>=press;
  heading(o.titulo,vert?C:480,vert?454:D-75,840,114,false);
  obj(x,y,.92+.08*pop(0),.01*sin(t*3),1,()=>{
   card(-377,-330,754,660,55);
   box(-377,-330,754,145,[55,55,0,0],berry);icon('date',-286,-258,62,white);
   text(-213,-257,items[0]||o.titulo,47,white,'left',542);
   for(let j=0;j<14;j++){
    let xx=(j%7-3)*91,yy=-94+98*floor(j/7);
    if(j===10)disc(xx,yy,39*pop(.32),ok?mint:'#ffd4e5');
    text(xx,yy,1+j,39,j===10&&ok?white:ink);
   }
   capsule(0,179,626,ok?(items[2]||'Tudo certo!'):(items[1]||'Confirmar'),ok?mint:ink,white);
   if(!ok||t<press+.35)pointer(323-114*s(.17,press),380-202*s(.17,press),1.14,press);
   if(ok)stars(0,0,748,press);
  });
 }else if(type==='celular'){
  loop(C,D,W*.57,H*.41,T*.84,'#de437d39',3,true);
  const x=vert?C:1257,y=vert?877:D-31;
  obj(x,y,(vert?1.19:.88)*(.93+.07*pop(0)),-.038*cos(T*1.5),1,()=>{
   card(-319,-502,638,1004,88,ink,.29,'#554b58');
   box(-299,-481,598,962,70,'#fffbfc');box(-86,-461,172,39,22,ink);
   avatar(-208,-337,48);text(-132,-339,o.titulo,47,ink,'left',356);
   line([[-298,-252],[298,-252]],'#e8d6df',2);
   obj(0,32-41*rise(.14),.68+.32*pop(.02),0,1,()=>{
    box(-250,-176,505,355,[46,46,8,46],ink);
    message(o.fala,-212,-8,425,249,white,.02);
    check(179,140,24,pale,s(.64,.82));check(196,140,24,pale,s(.74,.92));
   });
   box(-259,319,518,85,43,'#f4ebef');disc(214,361,35,berry);icon('send',214,361,37,white);
   box(-94,445,188,10,6,ink);
  });
  if(!vert)bot(497,D-35,734,'olhar');
  if(t>.36)capsule(vert?C:497,vert?1570:846,532,'Mensagem enviada',ink,white);
 }else{
  const x=vert?C:467,y=vert?645:D-22,xx=vert?C:1343;
  loop(x,y,vert?650:520,381,T,'#ffffff31',3,true);stars(x,y,843,.08,true);
  bot(x,y,vert?824:811,'tchau');
  heading(o.titulo,xx,vert?1156:404,vert?928:862,137,true,.03);
  text(xx,vert?1350:584,project.marca.toUpperCase(),36,pale,'center',715,true,.12);
  obj(xx,vert?1538:750,.88+.12*pop(.49),0,1,()=>capsule(0,0,712,items[0]||'Saiba mais','#ffdaea',ink,true));
 }
 g.restore();
 if(sub&&type!=='mensagem'&&type!=='celular'){
  const label=(k.cues.find(v=>v.finish>f*800)||k.cues.at(-1)).text,sz=vert?43:42;
  font(sz);const w=min(W-118,g.measureText(label).width+83),y=vert?1718:992;
  box(C-w/2,y-42,w,84,28,'#17121df0');text(C,y,label,sz,white,'center',w-54);
 }
 if(fade<1&&shot<plan.shots.length-1){
  g.save();g.fillStyle=shot%2?'#a91151':'#f9ccde';
  const r=1-fade**2;g.fillRect(0,H*(1-r),W,H*r);g.restore();
 }else if(shot>0&&t<.14){
  g.save();g.fillStyle=shot%2?'#f9ccde':'#a91151';
  g.fillRect(0,0,W,H*(1-t/.14)**2);g.restore();
 }
};
}
