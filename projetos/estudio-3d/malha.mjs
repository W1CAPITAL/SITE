// Pequeno rasterizador de malhas. Compartilhado pelo navegador e pelo render em CPU.
const {min,max,cos,sin,abs,PI}=Math;
export const add=([x,y,z],[a,b,c])=>[x+a,y+b,z+c];
const scale=([x,y,z],s)=>[x*s,y*s,z*s];
const norm=v=>scale(v,1/(Math.hypot(...v)||1));
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
export const identity=[[1,0,0],[0,1,0],[0,0,1]];
export const X=a=>[[1,0,0],[0,cos(a),sin(a)],[0,-sin(a),cos(a)]];
export const Y=a=>[[cos(a),0,-sin(a)],[0,1,0],[sin(a),0,cos(a)]];
export const Z=a=>[[cos(a),sin(a),0],[-sin(a),cos(a),0],[0,0,1]];
const rotate=([a,b,c],[x,y,z])=>[
  a[0]*x+b[0]*y+c[0]*z,a[1]*x+b[1]*y+c[1]*z,a[2]*x+b[2]*y+c[2]*z
];
export const mul=(a,b)=>b.map(v=>rotate(a,v));
export function group(center=[0,0,0],axes=identity){
  return {at:offset=>add(center,rotate(axes,offset)),axes,
    child(offset,rotation=identity){return group(this.at(offset),mul(axes,rotation))}};
}
const signed=(n,f)=>Math.sign(n)*abs(n)**f;
const templates=new Map();
function mesh(segments,power){
  const id=segments+':'+power;
  if(templates.has(id))return templates.get(id);
  const data=[],rings=segments/2;
  for(let j=0;j<=rings;j++){
    const e=PI*(j/rings-.5);
    for(let i=0;i<segments;i++){
      const a=2*PI*i/segments;
      const unit=[cos(e)*sin(a),sin(e),cos(e)*cos(a)].map(v=>abs(v)<1e-9?0:v);
      data.push([...unit.map(v=>signed(v,power)),...unit.map(v=>signed(v,2-power))]);
    }
  }
  templates.set(id,data);
  return data;
}

// É possível desenhar mais de uma peça por quadro sem ordenar as faces na mão.
export function raster(width,height){
  const pixels=new Uint8ClampedArray(width*height*4);
  const depth=new Float32Array(width*height);
  const unit=width/540;
  function triangle(a,b,c){
    const ux=b[0]-a[0],uy=b[1]-a[1],vx=c[0]-a[0],vy=c[1]-a[1];
    const det=ux*vy-uy*vx;
    if(abs(det)<1e-6)return;
    const x0=max(0,Math.ceil(min(a[0],b[0],c[0]))),x1=min(width-1,Math.floor(max(a[0],b[0],c[0])));
    const y0=max(0,Math.ceil(min(a[1],b[1],c[1]))),y1=min(height-1,Math.floor(max(a[1],b[1],c[1])));
    const du=vy/det,dv=-uy/det;
    for(let y=y0;y<=y1;y++){
      let u=(x0-a[0])*du-vx/det*(y-a[1]),v=(x0-a[0])*dv+ux/det*(y-a[1]);
      for(let x=x0,k=y*width+x0;x<=x1;x++,k++,u+=du,v+=dv){
        if(u<-.00001||v<-.00001||u+v>1.00001)continue;
        const w=1-u-v,z=a[2]*w+b[2]*u+c[2]*v;
        if(z<=depth[k])continue;
        depth[k]=z;
        const out=k*4;
        pixels[out]=a[3]*w+b[3]*u+c[3]*v;
        pixels[out+1]=a[4]*w+b[4]*u+c[4]*v;
        pixels[out+2]=a[5]*w+b[5]*u+c[5]*v;
        pixels[out+3]=255;
      }
    }
  }
  // Reutiliza o espaço dos vértices entre peças para reduzir pausas de coleta no celular.
  const projected=[];
  function part(parent,offset,size,color,power=1,shine=.44,n=16,axes=identity){
    const transform=mul(parent.axes,axes),[x,y,z]=parent.at(offset),[rx,ry,rz]=size;
    const red=color>>16,green=(color>>8)&255,blue=color&255;
    const shape=mesh(n,power),[A,B,C]=transform;
    for(let m=0;m<shape.length;m++){
      const v=shape[m],a=v[0]*rx,b=v[1]*ry,c=v[2]*rz;
      const dx=A[0]*a+B[0]*b+C[0]*c,dy=A[1]*a+B[1]*b+C[1]*c,dz=A[2]*a+B[2]*b+C[2]*c;
      const i=v[3]/rx,j=v[4]/ry,k=v[5]/rz,len=1/Math.sqrt(i*i+j*j+k*k);
      const nx=(A[0]*i+B[0]*j+C[0]*k)*len,ny=(A[1]*i+B[1]*j+C[1]*k)*len,nz=(A[2]*i+B[2]*j+C[2]*k)*len;
      const light=max(0,-.48*nx+.74*ny+.46*nz);
      const base=shine<0?1:.62+.42*light+.16*ny;
      const edge=shine<0?0:(1-max(0,nz))**3;
      const spec=shine<=0?0:shine*(
        143*max(0,-.29*nx+.44*ny+.848*nz)**26+
        182*max(0,.8*nx+.34*ny+.493*nz)**28);
      const zoom=unit*1450/(1450-z-dz);
      const out=projected[m]??=new Float64Array(7);
      out[0]=width/2+(x+dx)*zoom;out[1]=unit*530-(y+dy)*zoom;out[2]=z+dz;
      out[3]=red*base+spec+edge*37;out[4]=green*base+spec+edge*37;
      out[5]=blue*base+spec+edge*49;out[6]=nz;
    }
    for(let i=n;i<shape.length;i++){
      const j=i%n===n-1?i+1-n:i+1;
      const a=projected[i],b=projected[j],c=projected[i-n],d=projected[j-n];
      if(max(a[6],b[6],c[6],d[6])<-.3)continue;
      triangle(a,b,d);triangle(d,c,a);
    }
  }
  function link(parent,a,b,r,color,shine=.4){
    const delta=add(b,scale(a,-1)),axis=norm(delta);
    const side=norm(cross(axis,abs(axis[2])>.9?[0,1,0]:[0,0,1]));
    part(parent,scale(add(a,b),.5),[r,Math.hypot(...delta)/2+r*.28,r],color,.53,shine,12,[side,axis,cross(side,axis)]);
  }
  return {pixels,part,link,clear(){depth.fill(-Infinity);pixels.fill(0)}};
}
