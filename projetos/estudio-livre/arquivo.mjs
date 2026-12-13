import {parse} from './projeto.mjs';
import {rate,voices} from './voz.mjs';
import {timeline} from './som.mjs';
export function archive(project,takes,config){
 timeline(project,takes);
 return JSON.stringify({format:'w1-livre-1',project,config,takes:takes.map(t=>{
  if(!t)return null;
  const data=new Int16Array(t.length);
  for(let i=0;i<t.length;i++)data[i]=Math.round(t[i]*32767);
  const bytes=new Uint8Array(data.buffer);
  let str='';for(let i=0;i<bytes.length;i+=8192)str+=String.fromCharCode(...bytes.subarray(i,i+8192));
  return btoa(str);
 })});
}
export function unpack(text){
 if(text.length>9e6)throw Error('Projeto muito grande.');
 const {format,project,takes,config}=JSON.parse(text);
 const p=parse(project);
 if(format!=='w1-livre-1'||!Array.isArray(takes)||takes.length!==p.cenas.length||
  !Object.hasOwn(voices,config?.narrator)||!Number.isInteger(config.speed)||config.speed<86||config.speed>115)throw Error('Formato de projeto inválido.');
 const clips=takes.map(t=>{
  if(t===null)return null;
  if(typeof t!=='string'||t.length>rate*81)throw Error('Tomada inválida.');
  const pcm=new Int16Array(Uint8Array.from(atob(t),c=>c.charCodeAt(0)).buffer);
  if(pcm.length<rate*.12||pcm.length>30*rate||!pcm.some(x=>Math.abs(x)>30))throw Error('Tomada vazia ou longa demais.');
  return Float32Array.from(pcm,x=>x/32767);
 });
 timeline(p,clips);
 return {p,clips,config};
}
