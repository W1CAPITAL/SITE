#include <cmath>
#include <algorithm>
#include <cstring>
#include <initializer_list>
using namespace std;
using F=float;
constexpr F pi=3.14159265, tau=pi*2;
F sat(F a){return max(0.f,min(a,1.f));}
F sq(F x){return x*x;}
F sm(F a){a=sat(a);return sq(a)*(3-2*a);}
F seg(F a,F b,F t){return sm((t-a)/(b-a));}
F mix(F a,F b,F t){return a+(b-a)*t;}
struct V{
 F x,y,z;
 V(F a=0):x(a),y(a),z(a){}
 V(F a,F b,F c=0):x(a),y(b),z(c){}
 V operator+(V b) const{return {x+b.x,y+b.y,z+b.z};}
 V operator-(V b) const{return {x-b.x,y-b.y,z-b.z};}
 V operator*(F b) const{return {x*b,y*b,z*b};}
 V operator*(V b) const{return {x*b.x,y*b.y,z*b.z};}
 V operator/(F b) const{return *this*(1/b);}
 V operator-()const{return {-x,-y,-z};}
 F dot(V b)const{return x*b.x+y*b.y+z*b.z;}
 V cross(V b)const{return {y*b.z-z*b.y,z*b.x-x*b.z,x*b.y-y*b.x};}
 F len()const{return sqrt(dot(*this));}
 V norm()const{return *this/max(.00001f,len());}
};
V X(1,0,0),Y(0,1,0),Z(0,0,1),O(0);
V mix(V a,V b,F t){return a+(b-a)*t;}
V rgb(int h){ return V(h>>16,(h>>8)&255,h&255);}
struct M{
 V x=X,y=Y,z=Z;
 V operator*(V a)const{return x*a.x+y*a.y+z*a.z;}
 M operator*(M a)const{return {*this*a.x,*this*a.y,*this*a.z};}
};
M rz(F t){return {{cos(t),sin(t),0},{-sin(t),cos(t),0},Z};}
M rx(F t){return {X,{0,cos(t),sin(t)},{0,-sin(t),cos(t)}};}
M ry(F t){return {{cos(t),0,-sin(t)},Y,{sin(t),0,cos(t)}};}
M basis(V ax){V u=ax.norm(),v=(abs(u.y)<.88f?Y:X).cross(u).norm();return {v,u,v.cross(u)};}
struct Rng{
 unsigned n;
 Rng(unsigned n=7254):n(n){}
 F operator()(F a=0,F b=1){n=n*1664525u+1013904223u;return mix(a,b,(n>>8)*(1.f/16777216));}
 int index(int s){return (int)(operator()()*s);}
};
// Infinitum • mascote em malha 3D com uma faixa infinita de veludo.
int W,H;F sc,t,hue,smile,focus,rotX,rotY,rotZ,spin,voice,joy,alert,form,paws;
M body;
struct Node{V p,c;};
V project(V p){
 F d=sc*1280/(1280-p.z);
 return V(W*.5f+p.x*d,H*.5f-p.y*d,p.z);
}
constexpr int limit=864;
static V buf[limit*limit];static F zb[limit*limit];static unsigned char pix[limit*limit*4];
void tri(Node a,Node b,Node c){
 F ax=a.p.x,ay=a.p.y;
 V ab=b.p-a.p,ac=c.p-a.p;
 F det=ab.x*ac.y-ab.y*ac.x;
 if(fabs(det)<.0001f)return;
 int x0=max(0,(int)ceil(min({ax,b.p.x,c.p.x}))),x1=min(W-1,(int)floor(max({ax,b.p.x,c.p.x})));
 int y0=max(0,(int)ceil(min({ay,b.p.y,c.p.y}))),y1=min(H-1,(int)floor(max({ay,b.p.y,c.p.y})));
 if(x0>x1||y0>y1)return;
 F du=ac.y/det,dv=-ab.y/det,eu=-ac.x/det,ev=ab.x/det;
 V dc=b.c-a.c,ec=c.c-a.c;
 for(int y=y0;y<=y1;y++){
  int ind=y*W+x0;
  F u=du*(x0-ax)+eu*(y-ay),v=dv*(x0-ax)+ev*(y-ay);
  for(int x=x0;x<=x1;x++,ind++,u+=du,v+=dv){
   if(u>=-.00002f&&v>=-.00002f&&u+v<1.00002f){
    F z=a.p.z+ab.z*u+ac.z*v;
    if(z>zb[ind]){
     zb[ind]=z;buf[ind]=a.c+dc*u+ec*v;
    }
   }
  }
 }
}
V L=V(-.47,.76,.50).norm(),S=V(.65,.52,.64).norm();
V mat(V n,V p,V base,int type){
 if(type==0)return base;
 F k=sat(n.dot(L)*.71+.29),v=sat(n.z),a=seg(-.85,.92,n.y),rim=sq(1-v);
 F l=.18+.67*k+.27*a,shine=pow(sat(n.dot(V(-.38,.46,.802).norm())),36);
 if(type==1){
  F occ=seg(98,148,hypot(p.x,p.y*1.26))+seg(123,163,p.z);
  F b=.53f+.47f*sat(occ);
  return (base*l+V(43,13,27)*a*k+V(81,53,70)*pow(sat(n.dot(S)),5)+V(90,36,51)*rim+V(39,1,18)*sat(-n.y*.72f))*b+V(9,2,10);
 }
 if(type==2){
  F r=2*n.y*v;
  F line=seg(.22,.28,r)*seg(.84,.46,r);
  return base*(l+.19)+V(38,32,58)*rim+V(111,103,123)*shine+V(32,26,42)*line+V(61,42,57)*pow(sat(n.dot(S)),14)+V(31,3,15)*sat(-n.y);
 }
 if(type==3){
  F band=seg(.40,.48,n.y+.16*n.x)*seg(.90,.57,n.y+.16*n.x);
  return base+V(9,8,14)*a+V(55,51,70)*rim+V(23,23,32)*band+V(71,69,87)*shine+V(13,2,8)*sat(-n.y);
 }
 if(type==4){
  F h=n.y*2*n.z;
  return base*(.4+.64*k)+V(152,110,129)*(seg(.1,.24,h)-seg(.31,.75,h))+V(175,170,210)*(rim+shine);
 }
 return V(0);
}
F signpow(F x,F powr){return copysignf(powf(fabsf(x),powr),x);}
void oval(V loc,V r,int color,int type,F power=1,M R={},int count=28){
 V c=rgb(color);M axis=body*R;
 static Node data[45][88];
 for(int j=0;j<=count/2;j++){
  F phi=pi*(j*2.f/count-.5f);F cx=cos(phi),sy=sin(phi);
  for(int i=0;i<count;i++){
   F d=tau*i/count;
   V uv=V(cx*sin(d),sy,cx*cos(d));
   V raw=loc+R*V(r.x*signpow(uv.x,power),r.y*signpow(uv.y,power),r.z*signpow(uv.z,power));
   V point=body*raw;
   V nm=axis*V(signpow(uv.x,2-power)/r.x,signpow(uv.y,2-power)/r.y,signpow(uv.z,2-power)/r.z).norm();
   data[j][i]={project(point),mat(nm,raw,c,type)};
  }
  if(j>0)for(int i=0;i<count;i++){
   int k=(i+1)%count;
   tri(data[j][i],data[j-1][i],data[j][k]);tri(data[j][k],data[j-1][k],data[j-1][i]);
  }
 }
}
void tube(V a,V b,F r,int col,int mode=0){oval((a+b)*.5,V(r,(a-b).len()*.5+r*.52,r),col,mode,.69,basis(a-b),14);}
struct Thread{V pos,n,drift;F shade,len;};
Thread pile[204000];int fibers;
struct Strand{V p,n;};
Strand loop(F u,F v,F morph){
 // A lemniscata se dobra em torno da tela com uma torção em profundidade.
 F scale=1.f+.087f*cos(4*u);
 V mid0=V(148*sin(u),80*sin(2*u),52*cos(u));
 V mid=V(130*cos(u)*scale,128*sin(u)*scale,39*sin(3*u+.58));
 V tan0=V(148*cos(u),160*cos(2*u),-52*sin(u));
 V tan1=V(-130*sin(u)*scale-45*cos(u)*sin(4*u),128*cos(u)*scale-44.5*sin(u)*sin(4*u),117*cos(3*u+.58));
 V tan=mix(tan0,tan1,morph).norm();
 V a=tan.cross(Z).norm(),b=a.cross(tan);
 V n=a*cos(v)+b*sin(v);
 F r=mix(28,61+5*cos(3*u-.72),morph);
 return {mix(mid0,mid,morph)+n*r,n};
}
const int A=120,B=36;
void prepare(){
 Rng rng(818);
 for(int i=0;i<204000;i++){
  auto q=loop(rng(0,tau),rng(0,tau),1);
  auto wind=V(rng(-1,1),rng(-1,1),rng(-1,1))*.70+V(-.36,.04,.12);
  pile[i]={q.p,q.n,wind,rng(.76,1.19),rng(2.4,6.4)};
 }
}
void halo(){
 M M0=body*rz(spin);V tone=mix(V(197,9,73),V(255,82,128),hue);
 Node ring[A][B];
 for(int i=0;i<A;i++)for(int j=0;j<B;j++){
  auto q=loop(i*tau/A,j*tau/B,form);
  V p=M0*q.p,n=M0*q.n;
  ring[i][j]={project(p),mat(n,q.p,tone,1)};
 }
 for(int i=0;i<A;i++)for(int j=0;j<B;j++){
  int k=(i+1)%A,h=(j+1)%B;
  tri(ring[i][j],ring[i][h],ring[k][h]);tri(ring[i][j],ring[k][h],ring[k][j]);
 }
 if(form<.999)return;
 F sway=sin(t*6)*.06;
 for(int k=0;k<fibers;k++){const auto& q=pile[k];
  V n=M0*q.n;if(n.z<-.32)continue;
  V p=M0*q.pos,start=project(p),end=project(p+(n+M0*q.drift+V(sway))*q.len);
  int sx=int(start.x),sy=int(start.y);
  if(sx>=0&&sy>=0&&sx<W&&sy<H&&zb[sy*W+sx]>p.z+12)continue;
  V col=mat(n,q.pos,tone,1)*q.shade;
  V diff=end-start;
  int steps=max(1,(int)(max(abs(diff.x),abs(diff.y))*1.12f));
  for(int j=0;j<=steps;j++){
   F s=F(j)/steps;V pos=start+diff*s;
   int x=int(pos.x+.5f),y=int(pos.y+.5f);
   if(x<0||x>=W||y<0||y>=H)continue;
   int ind=y*W+x;
   if(zb[ind]>pos.z)continue;
   zb[ind]=pos.z;buf[ind]=mix(buf[ind],col*(.92+.16*s)+V(11,6,9)*s, (buf[ind].x<0?1.f:.71f));
  }
 }
}
void visor(){
 F side=focus;
 oval({0,0,45},{116,99,65},0x17101f,2,.55,{},68);
 oval({0,0,76},{109,93,40},0x704356,4,.56,{},76);
 oval({0,0,80},{106,90,45},0x05050d,3,.56,{},88);
 // Refletor e ponto de luz sobre o vidro.
 oval({-54,68,119},{15,2.6,2.3},0x716b79,0,.72,rz(.13),20);
 oval({-33,69.4,121},{2.3,2.3,2.3},0x585466,0);
 F blink=1.f;
 for(F sec:{.61f,2.31f,4.84f,6.75f,8.38f,10.55f,12.97f,15.78f,18.20f,19.92f,22.88f,23.12f,25.63f,28.21f,31.62f,33.67f,36.72f,39.15f})
  blink=min(blink,seg(.015,.107,abs(t-sec)));
 for(int d:{-1,1}){
  F cx=side*9+d*36,cy=6+alert*7;
  if(joy<.04)oval({cx,cy,124},{11.4f+2*alert,3+blink*(20+6*alert),4},0xfffaf7,0,.78,rz(d*.033),32);
  else{
   F h=joy*blink;
   for(int i=0;i<10;i++){
    auto curve=[&](F u){return V(cx+14*u,cy+2+h*(7-13*u*u),126);};
    tube(curve(i*.2-1),curve(i*.2-.8),4.8,0xfffaf4);
   }
   if(joy<.8)oval({cx,cy,124},{11.4f*(1-joy),3+blink*20*(1-joy),3},0xfffaf7,0,.78);
  }
  oval({d*59.f,-17,121},{10+3*joy,3.6f,2.2},0xff749c,0);
 }
 F y=-25+alert*6, w=16-7*alert;
 if(voice>.12||alert>.4)oval({side*6,y,126},{w*.84f,3+voice*8+7*alert,1},0xffeaf2,0,.9);
 else for(int i=0;i<14;i++){
  auto c=[&](F u){return V(6*side+u*w,y+u*u*(7+smile*3),126);};
  tube(c(i/7.f-1),c((i+1)/7.f-1),2.4,0xfffafa);
 }
}
void hands(){
 for(int d:{-1,1}){
  F waving=d>0?smile:0;
  V glove=V(d*(135+64*waving),-115+104*waving+7*cos(t*6+d),95);
  glove.x+=waving*16*sin(t*15);
  M hand=rz(d*.38-waving*(.52+.46*sin(t*15)));
  oval(glove,{24,23,24},0x2b172e,2,.65,hand);
  oval(glove+hand*V(0,-12,0),{26,11,25},0xd41b5b,2,.73,hand);
  for(int i=-1;i<=1;i++)oval(glove+hand*V(i*14.5,14+waving*(8-abs(i)*4),9),{8,12+waving*9,12},0x301c35,2,.83,hand*rz(-i*.15),20);
  oval(glove+hand*V(-d*19,4,19),{10,15,11},0x452742,2,.95,hand*rz(.62*d),20);
 }
}

extern "C" unsigned char* init(int size, int threads){
 if(size<64||size>limit||threads<0||threads>204000)return nullptr;
 W=H=size;sc=W/520.f;fibers=threads;
 static bool ready=false;
 if(!ready){prepare();ready=true;}
 return pix;
}
extern "C" void frame(F time,F pitch,F yaw,F tilt,F twist,F look,F happy,F startled,F wave,F mouth,F blend,F gloves,F pink){
 t=time;rotX=pitch;rotY=yaw;rotZ=tilt;spin=twist;focus=look;joy=happy;alert=startled;
 smile=wave;voice=mouth;form=blend;paws=gloves;hue=pink;
 fill_n(buf,W*H,V(-1));fill_n(zb,W*H,-1000.f);
 body=rz(rotZ)*ry(rotY)*rx(rotX);
 if(form>.5)visor();
 halo();
 if(paws>.5)hands();
 for(int i=0;i<W*H;i++){
  if(zb[i]<-900){memset(pix+4*i,0,4);continue;}
  auto u=[](F n){return (unsigned char)min(255.f,max(0.f,n+.5f));};
  pix[i*4]=u(buf[i].x);pix[i*4+1]=u(buf[i].y);pix[i*4+2]=u(buf[i].z);pix[i*4+3]=255;
 }
}
