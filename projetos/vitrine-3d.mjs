// Um único quadro ao abrir Projetos. A reprodução depende de um toque.
import {stage} from './estudio-3d/cena.mjs';
import {defaults,FPS,total} from './estudio-3d/projeto.mjs';

const makeCanvas=(width,height)=>Object.assign(document.createElement('canvas'),{width,height});
const sheet=makeCanvas(432,768),draw=stage(sheet,makeCanvas);
const canvas=document.getElementById('miniatura'),ctx=canvas.getContext('2d');
const action=document.getElementById('ver-cena'),project={...defaults(),captions:false};
let frame=12,animation=0;
function show(n){
  frame=n;draw(project,n);
  ctx.drawImage(sheet,0,185,432,476,0,0,432,476);
}
function stop(){
  cancelAnimationFrame(animation);animation=0;
  action.textContent=frame===total(project)-1?'↻  Rever animação':'▶  Ver animação';
}
action.onclick=()=>{
  if(animation)return stop();
  if(frame===total(project)-1||action.dataset.started!=='1')show(0);
  action.dataset.started='1';
  const origin=performance.now()-frame*1000/FPS;
  action.textContent='Ⅱ  Pausar animação';
  function tick(now){
    const n=Math.max(0,Math.floor((now-origin)*FPS/1000));
    if(n>=total(project)){show(total(project)-1);stop();return}
    if(n!==frame)show(n);
    animation=requestAnimationFrame(tick);
  }
  animation=requestAnimationFrame(tick);
};
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
if('IntersectionObserver' in window)new IntersectionObserver(entries=>{
  if(!entries[0].isIntersecting)stop();
}).observe(canvas);
show(frame);
action.hidden=false;
