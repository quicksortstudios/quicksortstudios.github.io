'use strict';
/* The blocks. One set of rounded cubes, always in colour order, that sorts itself into whatever the page is
   talking about. Everything moves in the vertex shader, so the processor only sends a few numbers a frame. */
const Blocks=(()=>{
const TAU=Math.PI*2,{sin,cos,min,max,sqrt,random,ceil}=Math,D=14;   // D: camera distance. The view is 10 units tall at z = 0.
const smooth=(a,b,x)=>{x=min(1,max(0,(x-a)/(b-a)));return x*x*(3-2*x)};

const VERT=`#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec3 n;
layout(location=2)in vec4 a;layout(location=3)in vec4 b;layout(location=4)in vec4 r;layout(location=5)in float u;
uniform float T,K,aspect,push,boomAge;uniform vec3 cA,cB;uniform vec2 loose,wave,ptr,boom,sway;
out vec3 N,V;out float U,R,lift;
mat3 turn(vec3 k,float t){float s=sin(t),c=cos(t),o=1.-c;return mat3(o*k.x*k.x+c,o*k.x*k.y+k.z*s,o*k.x*k.z-k.y*s,o*k.x*k.y-k.z*s,o*k.y*k.y+c,o*k.y*k.z+k.x*s,o*k.x*k.z+k.y*s,o*k.y*k.z-k.x*s,o*k.z*k.z+c);}
void main(){
  float k=smoothstep(r.x*.45,r.x*.45+.55,K),fly=sin(k*3.14159);
  vec3 c=mix(cA,cB,k),q=mix(a.xyz,b.xyz,k);
  float L=mix(loose.x,loose.y,k),W=mix(wave.x,wave.y,k),size=mix(a.w,b.w,k);
  vec3 way=normalize(r.yzw-.5+1e-4);
  q+=fly*(way*vec3(3.4,3.,2.6)+vec3(0.,0.,1.6));
  // Drifting, when nothing holds them together.
  q+=L*vec3(sin(T*.31+r.y*40.),cos(T*.27+r.z*40.),sin(T*.23+r.w*40.))*.7;
  q.z+=(1.-L)*sin(T*1.1+q.x*.7+q.y*.5)*.07;
  float far=length((q-c).xz);
  float h=sin(far*1.55-T*2.4)*W;q.y+=h*.42;
  // The whole shape leans towards the pointer.
  vec2 s=sway*(1.-L);mat3 lean=turn(vec3(0,1,0),s.x)*turn(vec3(1,0,0),s.y);q=lean*(q-c)+c;
  // The pointer parts them; a tap sends out a ring.
  vec2 away=q.xy-ptr;float near=exp(-dot(away,away)/1.5)*push;
  q.xy+=normalize(away+.001)*near*1.15;q.z+=near*(1.2+r.y*2.);
  vec2 out2=q.xy-boom;float ring=length(out2)-boomAge*11.;float hit=exp(-ring*ring*.9)*exp(-boomAge*1.7);
  q.xy+=normalize(out2+.001)*hit*1.3;q.z+=hit*(1.5+r.z*2.5);
  float spin=fly*(4.+r.y*5.)+L*(T*(.25+r.z*.5)+r.w*6.)+near*3.*(r.w+.3)+hit*4.*(r.y-.2);
  mat3 m=turn(way,spin);if(L<1.)m=lean*m;
  vec3 w=q+m*(p*size);
  N=m*n;V=vec3(0.,0.,${D}.)-w;U=u;R=r.w;lift=near+hit+W*h*.35;
  float d=${D}.-w.z,f=${(D/5).toFixed(2)};
  gl_Position=vec4(w.x*f/aspect,w.y*f,d*1.0408-2.0408,d);
}`;
const FRAG=`#version 300 es
precision highp float;in vec3 N,V;in float U,R,lift;uniform vec4 tint;uniform float glow;out vec4 o;
vec3 hue(float t){                       // The studio's seven colours, in order.
  vec3 k[8]=vec3[8](vec3(.94,.1,.12),vec3(1.,.36,.06),vec3(1.,.72,.06),vec3(.1,.78,.38),vec3(.03,.72,.78),vec3(.13,.4,1.),vec3(.52,.26,.98),vec3(1.,.2,.56));
  float x=clamp(t,0.,.9999)*7.;int i=int(x);return mix(k[i],k[min(i+1,7)],smoothstep(0.,1.,fract(x)));}
void main(){
  vec3 n=normalize(N),v=normalize(V),l=normalize(vec3(-.45,.8,.75)),h=normalize(l+v);
  vec3 c=mix(hue(U),tint.rgb,tint.a)*(.88+.24*R);
  float d=max(dot(n,l),0.),sky=.5+.5*n.y,rim=pow(1.-max(dot(n,v),0.),3.);
  vec3 q=c*(.42+.3*sky+.85*d)+c*c*.18*(1.-sky);
  q+=pow(max(dot(n,h),0.),70.)*.75;                                  // lamp
  q+=smoothstep(.55,.9,reflect(-v,n).y)*.16;                          // a soft box above
  q+=rim*mix(c,vec3(1.),.5)*.3*glow+c*max(lift,0.)*.55;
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
function fill(n,draw,ratio,wide,layers,cx,cy,dome=0){
  const pen=document.createElement('canvas'),c=pen.getContext('2d',{willReadFrequently:true}),want=n*.95/layers;let cols=80,cells;
  for(let k=0;k<7;k++){
    const rows=ceil(cols/ratio);pen.width=cols;pen.height=rows;c.clearRect(0,0,cols,rows);c.save();c.scale(cols,cols);c.fillStyle=c.strokeStyle='#000';draw(c,1/ratio);c.restore();
    const px=c.getImageData(0,0,cols,rows).data;cells=[];for(let i=0;i<cols*rows;i++)if(px[i*4+3]>125)cells.push([i%cols,i/cols|0]);
    if(cells.length<=want&&cells.length>want*.93)break;const next=Math.floor(cols*sqrt(want*.97/max(1,cells.length)));if(next===cols)break;cols=max(12,next)}
  if(cells.length>want)cells.length=Math.floor(want);
  const s=wide/cols,rows=ceil(cols/ratio),out=[],full=new Set(cells.map(([x,y])=>y*cols+x)),reach=ceil(cols*.16);
  // Thicker towards the middle, like a cushion.
  const edge=(x,y)=>{for(let q=1;q<=reach;q++)for(let a=0;a<16;a++){const X=Math.round(x+cos(a*TAU/16)*q),Y=Math.round(y+sin(a*TAU/16)*q);if(X<0||X>=cols||!full.has(Y*cols+X))return q/reach}return 1};
  for(const [x,y] of cells){const swell=dome?1+dome*sqrt(1-(1-edge(x,y))**2):1;for(let z=0;z<layers;z++)out.push([cx+(x+.5-cols/2)*s,cy-(y+.5-rows/2)*s,(z-(layers-1)/2)*-s*swell,s*.95])}
  return out}
/* Whatever is left over floats about. */
const dust=(out,n,x,y,w,h)=>{while(out.length<n){const a=random()*TAU,q=.75+random()*.6;out.push([x+cos(a)*q*w,y+sin(a)*q*h,(random()-.5)*4,.05+random()*.14])}return out};
const pack=out=>{out.sort((p,q)=>p[0]-q[0]);return new Float32Array(out.flat())};

const word=lines=>(c,h)=>{c.font='900 100px Anybody';c.fontStretch='expanded';c.textAlign='center';c.textBaseline='alphabetic';
  const f=lines.map(l=>c.measureText(l).width),k=.98/max(...f);c.scale(k,k);const line=h/lines.length;lines.forEach((l,i)=>c.fillText(l,.5/k,line*(i+.5)/k+36))};
const play=c=>{c.lineJoin='round';c.lineWidth=.2;c.beginPath();c.moveTo(.2,.14);c.lineTo(.86,.5);c.lineTo(.2,.86);c.closePath();c.fill();c.stroke()};
const piece=c=>{c.beginPath();c.roundRect(.06,.27,.67,.67,.05);c.fill();c.beginPath();c.arc(.395,.17,.125,0,TAU);c.fill();c.fillRect(.33,.2,.13,.12);c.beginPath();c.arc(.83,.605,.125,0,TAU);c.fill();c.fillRect(.7,.54,.12,.13);
  c.globalCompositeOperation='destination-out';c.beginPath();c.arc(.15,.605,.115,0,TAU);c.fill();c.fillRect(0,.55,.1,.11);c.beginPath();c.arc(.395,.85,.115,0,TAU);c.fill();c.fillRect(.34,.88,.11,.1);c.globalCompositeOperation='source-over'};
const smile=c=>{c.beginPath();c.arc(.5,.5,.49,0,TAU);c.fill();c.globalCompositeOperation='destination-out';for(const x of [.34,.66]){c.beginPath();c.ellipse(x,.37,.06,.1,0,0,TAU);c.fill()}c.lineWidth=.085;c.lineCap='round';c.beginPath();c.arc(.5,.5,.27,.35,Math.PI-.35);c.stroke();c.globalCompositeOperation='source-over'};

function shapes(n,W){
  const tall=W<8.6,side=tall?[0,2.1]:[W*.235,0],big=tall?min(W*.72,4.3):min(W*.4,6.6);
  const last=tall?[0,2.45]:side,end=tall?3.3:big;
  const cloud=clear=>{const o=[];while(o.length<n){const x=(random()-.5)*W*1.7,y=(random()-.5)*15,z=-9+random()*11,near=14/(14-z),mid=tall?Math.abs(y*near)/4:Math.hypot(x*near/W*1.75,y*near/4.6);if(clear&&mid<1&&(z>-6||random()<.985))continue;o.push([x,y,z,.1+random()**3*.55])}return o};
  const name=tall?fill(n,word(['Quick','Sort']),1.45,W*.9,2,0,1.25):fill(n,word(['QuickSort']),5.2,W*.89,2,0,.75);
  const ripple=[],R=tall?big*.6:big*.55;for(let i=0;i<n;i++){const q=sqrt((i+.5)/n)*R,t=i*2.399963,s=R*sqrt(Math.PI/n);ripple.push([side[0]+cos(t)*q,side[1]+sin(t)*q*.62,-sin(t)*q*.78,s*1.12])}
  const floor=[],across=ceil(sqrt(n*1.5)),deep=ceil(n/across);for(let i=0;i<n;i++){const x=i%across,z=i/across|0,s=W*2.6/across;floor.push([(x+.5-across/2)*s,-4.3,2-z*s*1.1,s*.8])}
  const at=[...side,0],mid=[0,0,0],T=(h,a)=>[...[1,3,5].map(i=>parseInt(h.substr(i,2),16)/255),a];
  return[
    {p:cloud(false),c:mid,loose:1,tint:T('#ffffff',0)},
    {p:dust(name,n,0,tall?1.25:.75,W*.5,tall?2.6:2.2),c:[0,tall?1.25:.75,0],tint:T('#ffffff',0)},
    {p:cloud(true),c:mid,loose:1,tint:T('#ffffff',0)},
    {p:dust(fill(n,play,1,big,4,...side,1.6),n,...side,big*.5,big*.58),c:at,tint:T('#e8142f',.93)},
    {p:dust(fill(n,piece,1,big,4,...side,1.6),n,...side,big*.5,big*.58),c:at,tint:T('#fff6df',.95)},
    {p:ripple,c:at,wave:1,tint:T('#4a22c8',.93)},
    {p:floor,c:[0,-4.3,-6],wave:1.5,tint:T('#ffffff',0)},
    {p:dust(fill(n,smile,1,end,4,...last,1.6),n,...last,end*.5,end*.55),c:[...last,0],tint:T('#4a22c8',.93)},
  ].map(s=>({loose:0,wave:0,...s,p:pack(s.p)}))}

/* ---- The scene ---- */
function start(canvas,sections){
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'high-performance'});if(!gl)return null;
  const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));return o};
  const prog=gl.createProgram();try{gl.attachShader(prog,sh(gl.VERTEX_SHADER,VERT));gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,FRAG));gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog))}catch(e){console.warn(e);return null}
  gl.useProgram(prog);gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);gl.clearColor(0,0,0,0);
  const at={};for(const k of ['T','K','aspect','push','boomAge','cA','cB','loose','wave','ptr','boom','sway','tint','glow'])at[k]=gl.getUniformLocation(prog,k);
  const n=innerWidth<800?2700:5600,buf=(data,kind=gl.ARRAY_BUFFER)=>{const b=gl.createBuffer();gl.bindBuffer(kind,b);gl.bufferData(kind,data,gl.STATIC_DRAW);return b};
  const attr=(i,size,b,stride=0,off=0,each=1)=>{gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,size,gl.FLOAT,false,stride,off);gl.vertexAttribDivisor(i,each)};
  const [verts,index]=cube(),box=buf(verts);attr(0,3,box,24,0,0);attr(1,3,box,24,12,0);buf(index,gl.ELEMENT_ARRAY_BUFFER);
  attr(4,4,buf(Float32Array.from({length:n*4},random)));attr(5,1,buf(Float32Array.from({length:n},(_,i)=>i/n)));

  const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let S=[],W=0,H=0,made=0,sharp=min(devicePixelRatio||1,1.75),shown=calm?1:0,time=calm?4:0,born=0,slow=0;
  const mouse={x:0,y:0,tx:0,ty:0,on:0,want:0},boom={x:0,y:0,age:9};
  function size(){
    W=canvas.clientWidth;H=canvas.clientHeight;canvas.width=W*sharp;canvas.height=H*sharp;gl.viewport(0,0,canvas.width,canvas.height);
    const wide=10*W/H;if(Math.abs(wide-made)>.05){made=wide;S.forEach(s=>gl.deleteBuffer(s.b));S=shapes(n,wide);for(const s of S)s.b=buf(s.p)}
    if(calm)draw(0)}
  /* Which shape the page is on: one more for each section boundary the middle of the screen has passed. */
  const where=()=>{let s=1;for(let i=1;i<sections.length;i++)s+=smooth(-.42,.42,(H*.5-sections[i].getBoundingClientRect().top)/H);return s};
  const spot=(x,y)=>[(x/W-.5)*made,(.5-y/H)*10],lerp=(a,b,t)=>a+(b-a)*t,mix=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],t));
  function draw(dt){
    time+=dt;const goal=where();
    if(calm)shown=goal;else if(born<1&&goal<1.05){born=min(1,born+dt/2.3);shown=smooth(0,1,born)*goal}else{born=1;shown+=(goal-shown)*(1-Math.exp(-dt*6))}
    const i=min(S.length-2,max(0,Math.floor(shown))),A=S[i],B=S[i+1],k=min(1,shown-i),e=1-Math.exp(-dt*9);
    mouse.x+=(mouse.tx-mouse.x)*e;mouse.y+=(mouse.ty-mouse.y)*e;mouse.on+=(mouse.want-mouse.on)*(1-Math.exp(-dt*4));boom.age+=dt;
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    attr(2,4,A.b);attr(3,4,B.b);
    gl.uniform1f(at.T,time);gl.uniform1f(at.K,k);gl.uniform1f(at.aspect,W/H);gl.uniform1f(at.push,mouse.on);gl.uniform1f(at.boomAge,boom.age);
    gl.uniform3fv(at.cA,A.c);gl.uniform3fv(at.cB,B.c);gl.uniform2f(at.loose,A.loose,B.loose);gl.uniform2f(at.wave,A.wave,B.wave);
    gl.uniform2f(at.ptr,mouse.x,mouse.y);gl.uniform2f(at.boom,boom.x,boom.y);
    gl.uniform2f(at.sway,(calm?-.3:-.12+sin(time*.45)*.3)+mouse.on*mouse.x/made*.45,(calm?.08:sin(time*.31)*.06)-mouse.on*mouse.y*.022);
    gl.uniform4fv(at.tint,mix(A.tint,B.tint,k));gl.uniform1f(at.glow,1);
    gl.drawElementsInstanced(gl.TRIANGLES,index.length,gl.UNSIGNED_SHORT,0,n)}
  size();new ResizeObserver(size).observe(canvas);
  if(calm){addEventListener('scroll',()=>requestAnimationFrame(()=>draw(0)),{passive:true})}
  else{
    addEventListener('pointermove',e=>{[mouse.tx,mouse.ty]=spot(e.clientX,e.clientY);if(mouse.on<.02){mouse.x=mouse.tx;mouse.y=mouse.ty}mouse.want=1},{passive:true});
    const rest=()=>mouse.want=0;document.documentElement.addEventListener('pointerleave',rest);addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')rest()});addEventListener('pointercancel',rest);
    addEventListener('click',e=>{if(e.target.closest('a,button')||!e.clientX&&!e.clientY)return;[boom.x,boom.y]=spot(e.clientX,e.clientY);boom.age=0});
    let last=performance.now();requestAnimationFrame(function tick(now){
      const gap=now-last;last=now;draw(min(.05,gap/1000));
      // On a slow machine, draw fewer pixels before dropping frames.
      if(gap<200){slow=slow*.95+gap*.05;if(time>4&&slow>24&&sharp>.8){sharp*=.8;slow=16;size()}}
      requestAnimationFrame(tick)})}
  return{get state(){return shown}}}
return{start}})();
