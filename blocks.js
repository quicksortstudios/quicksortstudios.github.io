'use strict';
/* The studio's name, built from rounded cubes in colour order. They sort themselves into place once, then
   sway a little and make way for the pointer. Everything moves in the vertex shader. */
const Blocks=(()=>{
const TAU=Math.PI*2,{sin,cos,min,max,sqrt,random,ceil}=Math,D=14;   // D: camera distance. The view is 10 units tall at z = 0.
const smooth=x=>x*x*(3-2*x);

const VERT=`#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec3 n;
layout(location=2)in vec4 a;layout(location=3)in vec4 b;layout(location=4)in vec4 r;layout(location=5)in float u;
uniform float T,K,aspect,push;uniform vec3 mid;uniform vec2 ptr,sway;
out vec3 N,V;out float U,R,lift;
mat3 turn(vec3 k,float t){float s=sin(t),c=cos(t),o=1.-c;return mat3(o*k.x*k.x+c,o*k.x*k.y+k.z*s,o*k.x*k.z-k.y*s,o*k.x*k.y-k.z*s,o*k.y*k.y+c,o*k.y*k.z+k.x*s,o*k.x*k.z+k.y*s,o*k.y*k.z-k.x*s,o*k.z*k.z+c);}
void main(){
  float k=smoothstep(r.x*.45,r.x*.45+.55,K),fly=sin(k*3.14159);
  vec3 q=mix(a.xyz,b.xyz,k);float size=mix(a.w,b.w,k);
  vec3 way=normalize(r.yzw-.5+1e-4);
  q+=fly*(way*vec3(1.6,1.4,1.2)+vec3(0.,0.,.8));
  q.z+=sin(T*.9+q.x*.7+q.y*.5)*.05;
  // The whole shape leans towards the pointer.
  mat3 lean=turn(vec3(0,1,0),sway.x)*turn(vec3(1,0,0),sway.y);q=lean*(q-mid)+mid;
  // They make way for the pointer.
  vec2 away=q.xy-ptr;float near=exp(-dot(away,away)/.7)*push;
  q.xy+=normalize(away+.001)*near*.45;q.z+=near*(.4+r.y*.7);
  float spin=fly*(2.+r.y*2.)+near*1.2*(r.w-.5);
  mat3 m=lean*turn(way,spin);
  vec3 w=q+m*(p*size);
  N=m*n;V=vec3(0.,0.,${D}.)-w;U=u;R=r.w;lift=near*.5;
  float d=${D}.-w.z,f=${(D/5).toFixed(2)};
  gl_Position=vec4(w.x*f/aspect,w.y*f,d*1.0408-2.0408,d);
}`;
const FRAG=`#version 300 es
precision highp float;in vec3 N,V;in float U,R,lift;out vec4 o;
vec3 hue(float t){                       // The studio's seven colours, in order.
  vec3 k[8]=vec3[8](vec3(.94,.1,.12),vec3(1.,.36,.06),vec3(1.,.72,.06),vec3(.1,.78,.38),vec3(.03,.72,.78),vec3(.13,.4,1.),vec3(.52,.26,.98),vec3(1.,.2,.56));
  float x=clamp(t,0.,.9999)*7.;int i=int(x);return mix(k[i],k[min(i+1,7)],smoothstep(0.,1.,fract(x)));}
void main(){
  vec3 n=normalize(N),v=normalize(V),l=normalize(vec3(-.45,.8,.75)),h=normalize(l+v);
  vec3 c=hue(U)*(.88+.24*R);
  float d=max(dot(n,l),0.),sky=.5+.5*n.y,rim=pow(1.-max(dot(n,v),0.),3.);
  vec3 q=c*(.42+.3*sky+.85*d)+c*c*.18*(1.-sky);
  q+=pow(max(dot(n,h),0.),70.)*.75;                                  // lamp
  q+=smoothstep(.55,.9,reflect(-v,n).y)*.16;                          // a soft box above
  q+=rim*mix(c,vec3(1.),.5)*.3+c*max(lift,0.)*.55;
  q*=smoothstep(34.,15.,length(V));
  o=vec4(q,1.);
}`;

/* A cube with round edges: each face is a 3 by 3 patch, pulled in at the rim. */
function cube(round=.3){
  const v=[],ix=[],g=[-1,-1+round,1-round,1];
  for(let axis=0;axis<3;axis++)for(const s of [-1,1]){
    const base=v.length/6;
    for(const y of g)for(const x of g){const p=[0,0,0];p[axis]=s;p[(axis+1)%3]=x*s;p[(axis+2)%3]=y;const inner=p.map(q=>max(round-1,min(1-round,q))),d=p.map((q,i)=>q-inner[i]),m=Math.hypot(...d);v.push(...inner.map((q,i)=>(q+d[i]/m*round)/2),...d.map(q=>q/m))}
    for(let y=0;y<3;y++)for(let x=0;x<3;x++){const i=base+y*4+x;ix.push(i,i+1,i+5,i,i+5,i+4)}}
  return[new Float32Array(v),new Uint16Array(ix)]}

/* ---- Shapes: each gives n places as x, y, z, size. ---- */
/* Fills a drawing with a grid just fine enough to use the blocks there are. */
function fill(n,draw,ratio,wide,layers,cx,cy){
  const pen=document.createElement('canvas'),c=pen.getContext('2d',{willReadFrequently:true}),want=n*.95/layers;let cols=80,cells;
  for(let k=0;k<7;k++){
    const rows=ceil(cols/ratio);pen.width=cols;pen.height=rows;c.clearRect(0,0,cols,rows);c.save();c.scale(cols,cols);c.fillStyle=c.strokeStyle='#000';draw(c,1/ratio);c.restore();
    const px=c.getImageData(0,0,cols,rows).data;cells=[];for(let i=0;i<cols*rows;i++)if(px[i*4+3]>125)cells.push([i%cols,i/cols|0]);
    if(cells.length<=want&&cells.length>want*.93)break;const next=Math.floor(cols*sqrt(want*.97/max(1,cells.length)));if(next===cols)break;cols=max(12,next)}
  if(cells.length>want)cells.length=Math.floor(want);
  const s=wide/cols,rows=ceil(cols/ratio),out=[];
  for(const [x,y] of cells)for(let z=0;z<layers;z++)out.push([cx+(x+.5-cols/2)*s,cy-(y+.5-rows/2)*s,(z-(layers-1)/2)*-s,s*.95]);
  return out}
const pack=out=>{out.sort((p,q)=>p[0]-q[0]);return new Float32Array(out.flat())};

const word=lines=>(c,h)=>{c.font='900 100px Anybody';c.fontStretch='expanded';c.textAlign='center';c.textBaseline='alphabetic';
  const f=lines.map(l=>c.measureText(l).width),k=.98/max(...f);c.scale(k,k);const line=h/lines.length;lines.forEach((l,i)=>c.fillText(l,.5/k,line*(i+.5)/k+36))};

function shapes(n,W){
  const tall=W<8.6,name=tall?fill(n,word(['Quick','Sort']),1.45,W*.86,2,0,1):fill(n,word(['QuickSort']),5.2,min(W*.74,15),2,0,.55);
  // Before they are sorted, the same blocks lie scattered around the same place.
  const loose=name.map(([x,y,z,s])=>[(random()-.5)*W*1.1,y+(random()-.5)*7,z+(random()-.5)*4,s]);
  return[pack(loose),pack(name)]}

/* ---- The scene ---- */
function start(canvas){
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'high-performance'});if(!gl)return null;
  const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));return o};
  const prog=gl.createProgram();try{gl.attachShader(prog,sh(gl.VERTEX_SHADER,VERT));gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,FRAG));gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog))}catch(e){console.warn(e);return null}
  gl.useProgram(prog);gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);gl.clearColor(0,0,0,0);
  const at={};for(const k of ['T','K','aspect','push','mid','ptr','sway'])at[k]=gl.getUniformLocation(prog,k);
  const n=innerWidth<800?2700:5600,buf=(data,kind=gl.ARRAY_BUFFER)=>{const b=gl.createBuffer();gl.bindBuffer(kind,b);gl.bufferData(kind,data,gl.STATIC_DRAW);return b};
  const attr=(i,size,b,stride=0,off=0,each=1)=>{gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,size,gl.FLOAT,false,stride,off);gl.vertexAttribDivisor(i,each)};
  const [verts,index]=cube(),box=buf(verts);attr(0,3,box,24,0,0);attr(1,3,box,24,12,0);buf(index,gl.ELEMENT_ARRAY_BUFFER);
  attr(4,4,buf(Float32Array.from({length:n*4},random)));attr(5,1,buf(Float32Array.from({length:n},(_,i)=>i/n)));

  const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let S=[],count=0,W=0,H=0,made=0,sharp=min(devicePixelRatio||1,1.75),time=0,born=calm?1:0,slow=0,seen=true;
  const mouse={x:0,y:0,tx:0,ty:0,on:0,want:0};
  function size(){
    W=canvas.clientWidth;H=canvas.clientHeight;canvas.width=W*sharp;canvas.height=H*sharp;gl.viewport(0,0,canvas.width,canvas.height);
    const wide=10*W/H;if(Math.abs(wide-made)>.05){made=wide;S.forEach(b=>gl.deleteBuffer(b));const s=shapes(n,wide);count=s[1].length/4;S=s.map(p=>buf(p))}
    if(calm)draw(0)}
  const spot=(x,y)=>[(x/W-.5)*made,(.5-y/H)*10];
  function draw(dt){
    time+=dt;born=min(1,born+dt/2);const e=1-Math.exp(-dt*7);
    mouse.x+=(mouse.tx-mouse.x)*e;mouse.y+=(mouse.ty-mouse.y)*e;mouse.on+=(mouse.want-mouse.on)*(1-Math.exp(-dt*4));
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    attr(2,4,S[0]);attr(3,4,S[1]);
    gl.uniform1f(at.T,time);gl.uniform1f(at.K,smooth(born));gl.uniform1f(at.aspect,W/H);gl.uniform1f(at.push,mouse.on);
    gl.uniform3f(at.mid,0,.7,0);gl.uniform2f(at.ptr,mouse.x,mouse.y);
    gl.uniform2f(at.sway,(calm?-.12:sin(time*.3)*.1)+mouse.on*mouse.x/made*.12,.06);
    gl.drawElementsInstanced(gl.TRIANGLES,index.length,gl.UNSIGNED_SHORT,0,count)}
  size();new ResizeObserver(size).observe(canvas);
  if(!calm){
    new IntersectionObserver(e=>seen=e[e.length-1].isIntersecting).observe(canvas);
    addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;[mouse.tx,mouse.ty]=spot(e.clientX,e.clientY-canvas.getBoundingClientRect().top);if(mouse.on<.02){mouse.x=mouse.tx;mouse.y=mouse.ty}mouse.want=1},{passive:true});
    document.documentElement.addEventListener('pointerleave',()=>mouse.want=0);
    let last=performance.now();requestAnimationFrame(function tick(now){
      const gap=now-last;last=now;if(!seen){requestAnimationFrame(tick);return}draw(min(.05,gap/1000));
      // On a slow machine, draw fewer pixels before dropping frames.
      if(gap<200){slow=slow*.95+gap*.05;if(time>4&&slow>24&&sharp>.8){sharp*=.8;slow=16;size()}}
      requestAnimationFrame(tick)})}
  return true}
return{start}})();
