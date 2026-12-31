'use strict';
/* Blind Spot's own pictures, ported from the game's drawing code (art/City.kt, Spy.kt, Things.kt).
   Everything here is drawn from shapes; there are no image files. */
const Night=(()=>{
const TAU=Math.PI*2,{sin,cos,min,max,abs,floor,ceil}=Math;
const hex=h=>[1,3,5].map(i=>parseInt(h.substr(i,2),16));
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const css=(c,a=1)=>`rgba(${c.map(Math.round).join()},${a})`;
const WHITE=[255,255,255],INK=hex('#05080f'),RED=hex('#ff3b4e'),GOLD=hex('#ffc857'),SAFE=hex('#3dffb0'),LAMP=hex('#ffdfa0');

/* Always the same "random" number for the same n, so a skyline never changes. */
const chance=n=>{let h=(Math.imul(n,374761393)+668265263)|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))&0xffffff)/16777216};

const PLACES=[
  ['lisbon','#38ddff','#155a7d','#0a1d36',11],
  ['zurich','#a593ff','#4a3b8f','#16123a',23],
  ['tokyo','#ff5fae','#8a2767','#240f33',37],
  ['cairo','#ff9a5c','#8a4a2b','#2b1626',41],
  ['berlin','#6e9bff','#2c4590','#0d1638',47],
  ['arctic','#5cffd0','#1b7a73','#082630',53],
].map(([key,accent,horizon,sky,seed])=>({key,hex:accent,accent:hex(accent),horizon:hex(horizon),sky:hex(sky),seed}));

/* ---- Brushes ---- */
const down=(c,y0,y1,...stops)=>{const g=c.createLinearGradient(0,y0,0,y1);stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s));return g};
const across=(c,x0,x1,...stops)=>{const g=c.createLinearGradient(x0,0,x1,0);stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s));return g};
const ball=(c,x,y,r,...stops)=>{const g=c.createRadialGradient(x,y,0,x,y,r);stops.forEach(([at,s])=>g.addColorStop(at,s));return g};
const disc=(c,x,y,r)=>{c.beginPath();c.arc(x,y,r,0,TAU);c.fill()};
const box=(c,x,y,w,h,r)=>{c.beginPath();c.roundRect(x,y,w,h,r);c.fill()};
const poly=(c,...p)=>{c.beginPath();for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.closePath()};
const line=(c,x0,y0,x1,y1,w)=>{c.lineWidth=w;c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);c.stroke()};
function glow(c,col,x,y,r,a=1){
  c.save();c.globalAlpha*=min(1,a);c.globalCompositeOperation='lighter';
  c.fillStyle=ball(c,x,y,r,[0,css(col,.75)],[.35,css(col,.28)],[1,css(col,0)]);disc(c,x,y,r);c.restore()}
/* What a camera sees: light that fans out and fades. */
function cone(c,x,y,angle,spread,len,col,a){
  c.save();c.globalCompositeOperation='lighter';c.globalAlpha*=a;
  c.fillStyle=ball(c,x,y,len,[0,css(col,.9)],[.5,css(col,.35)],[1,css(col,0)]);
  c.beginPath();c.moveTo(x,y);c.arc(x,y,len,angle-spread/2,angle+spread/2);c.closePath();c.fill();
  c.strokeStyle=ball(c,x,y,len,[0,css(col)],[1,css(col,0)]);
  for(const s of [-1,1])line(c,x,y,x+cos(angle+s*spread/2)*len,y+sin(angle+s*spread/2)*len,len*.004+.8);
  c.restore()}

/* ---- Things ---- */
/* The spy, feet at x, y, about 1.2 units tall. walk: 0 still, 1 walking. up: hands up, 0 to 1. side: -1, 0, 1. */
function spy(c,x,y,unit,accent,t,{walk=0,stride=0,up=0,side=0}={}){
  const A=css(accent),light='#5b7dac',dark='#243855',swing=sin(stride*TAU)*walk,lift=abs(swing),turned=side!==0;
  c.save();c.translate(x,y);c.scale(unit*(side<0?-1:1),unit);c.lineCap='round';c.lineJoin='round';
  c.fillStyle='rgba(0,0,0,.5)';c.beginPath();c.ellipse(0,.015,.27,.075,0,0,TAU);c.fill();
  const leg=(lx,f)=>{const step=turned?f*.15:0,h=max(0,f)*(turned?.05:.09);c.strokeStyle='#16233a';line(c,lx*.7,-.32,lx+step,-.05-h,.115);c.fillStyle='#05080e';box(c,lx+step-.065,-.08-h,turned?.19:.13,.09,.045)};
  leg(turned?-.02:-.09,-swing);leg(turned?.02:.09,swing);
  c.translate(0,-lift*.035-sin(t*2.2)*(1-walk)*.006);
  if(turned){const f=sin(t*9)*.035*(.35+walk),k=.16*walk;c.fillStyle=css(accent,.85);c.beginPath();c.moveTo(-.06,-.74);c.bezierCurveTo(-.2,-.76+f,-.26,-.66-f,-.22-k,-.62+f);c.lineTo(-.2-k,-.54+f);c.bezierCurveTo(-.22,-.58-f,-.14,-.64+f,-.05,-.66);c.fill()}
  const arm=(ax,f,behind)=>{const dx=turned?f*.2+.02:ax*1.28,dy=turned?-.4+abs(f)*.03:-.4-f*.05,ux=turned?ax*1.6+.06:ax*1.75,hx=dx+(ux-dx)*up,hy=dy+(-1-dy)*up;c.strokeStyle=behind?dark:light;line(c,turned?0:ax,-.66,hx,hy,.105);c.fillStyle='#05080e';disc(c,hx,hy,.055)};
  if(turned)arm(-.12,-swing,true);
  const hem=turned?.2:.235,sway=swing*.035;
  c.beginPath();c.moveTo(-.13,-.74);c.quadraticCurveTo(-.2,-.72,-.2,-.62);c.lineTo(-hem-(turned?.05*walk:0)+sway,-.17);c.quadraticCurveTo(0,-.12-lift*.02,hem+sway,-.17);c.lineTo(.2,-.62);c.quadraticCurveTo(.2,-.72,.13,-.74);c.closePath();
  c.fillStyle=across(c,-.24,.3,dark,light,dark);c.fill();c.strokeStyle='rgba(0,0,0,.35)';c.lineWidth=.016;c.stroke();
  c.strokeStyle=css(accent,.8);line(c,.195,-.62,hem+sway-.008,-.19,.018);
  c.lineCap='butt';c.strokeStyle=dark;line(c,-.205,-.44,.205,-.44,.05);c.lineCap='round';
  const m=turned?.1:0;c.fillStyle=css(GOLD);c.fillRect(m-.032,-.468,.064,.056);c.strokeStyle='rgba(0,0,0,.5)';line(c,m,-.41,m+sway,-.15,.014);
  if(!turned){c.fillStyle=dark;for(const s of [-1,1]){poly(c,s*.02,-.52,s*.12,-.74,s*.155,-.62);c.fill()}arm(-.19,swing);arm(.19,-swing)}else arm(.12,swing);
  c.fillStyle=A;box(c,-.13,-.79,.26,.1,.05);c.fillStyle='rgba(0,0,0,.25)';box(c,-.13,-.735,.26,.045,.02);
  const look=!turned&&!walk?sin(t*.7)**3*.035:0;
  c.fillStyle='#0b111c';disc(c,0,-.87,.15);
  const blink=t%3.7<.11?.15:1;
  for(const ex of turned?[.085]:[-.06,.06]){c.fillStyle=css(accent,.22);disc(c,ex+look,-.865,.065);c.fillStyle='#fff';box(c,ex+look-.03,-.865-.017*blink,.06,.034*blink,.017*blink)}
  c.translate(turned?.035:look*.4,0);
  c.fillStyle=down(c,-1.19,-.95,'#6c8cba','#2b4060');c.beginPath();c.moveTo(-.165,-.95);c.bezierCurveTo(-.17,-1.12,-.13,-1.19,-.06,-1.185);c.quadraticCurveTo(0,-1.14,.06,-1.185);c.bezierCurveTo(.13,-1.19,.17,-1.12,.165,-.95);c.fill();
  c.fillStyle=css(accent,.9);c.fillRect(-.165,-1.015,.33,.05);
  c.fillStyle=down(c,-1,-.9,'#6c8cba','#2b4060');c.beginPath();c.ellipse(0,-.9425,.28,.0575,0,0,TAU);c.fill();
  c.strokeStyle=css(accent,.7);c.lineWidth=.014;c.beginPath();c.ellipse(0,-.9425,.28,.0575,0,-.87,.87);c.stroke();
  c.restore()}

function camera(c,x,y,unit,angle,lens=RED,power=1){
  c.save();c.translate(x,y);c.scale(unit,unit);
  c.fillStyle='rgba(0,0,0,.45)';disc(c,0,.05,.27);c.fillStyle=down(c,-.24,.24,'#4b6079','#1d2a3b');disc(c,0,0,.24);c.fillStyle='#0b121c';disc(c,0,0,.155);
  c.rotate(angle);
  c.fillStyle=down(c,-.13,.13,'#edf4fc','#9db1c7');box(c,-.24,-.125,.42,.25,.06);c.fillStyle='#55697f';box(c,-.24,-.125,.11,.25,.05);c.fillStyle='#141e2b';box(c,.12,-.15,.15,.3,.05);
  c.fillStyle=css(mix(hex('#39434f'),lens,power));box(c,.2,-.09,.075,.18,.035);c.fillStyle=css(WHITE,.9*power);disc(c,.235,-.03,.032);
  c.restore();glow(c,lens,x+cos(angle)*unit*.24,y+sin(angle)*unit*.24,unit*.4,.8*power)}

/* The secret file: a gold folder with a red band. */
function file(c,x,y,unit,tilt=-.12){
  c.save();c.translate(x,y);c.rotate(tilt);c.scale(unit,unit);
  c.fillStyle='rgba(0,0,0,.35)';box(c,-.29,-.19,.62,.5,.05);
  c.fillStyle='#c98a25';box(c,-.31,-.19,.62,.41,.04);box(c,-.31,-.27,.25,.12,.04);
  c.fillStyle='#f7fbff';c.fillRect(-.25,-.17,.48,.3);c.fillStyle='#9fb4cc';c.fillRect(-.2,-.14,.3,.018);c.fillRect(-.2,-.095,.22,.018);
  c.fillStyle=down(c,-.09,.24,'#ffdd85','#f0ae3a');box(c,-.31,-.08,.62,.32,.04);
  c.fillStyle=css(RED,.92);c.fillRect(-.31,.06,.62,.075);c.fillStyle='#fff3d6';disc(c,.17,.098,.055);c.fillStyle=css(RED);disc(c,.17,.098,.028);
  c.restore()}

function exit(c,x,y,unit,open){
  const col=open?SAFE:RED;glow(c,col,x,y,unit*.75,open?.75:.35);
  c.save();c.translate(x,y);c.scale(unit,unit);c.lineCap=c.lineJoin='round';
  const door=()=>{c.beginPath();c.roundRect(-.25,-.37,.5,.71,[.13,.13,0,0])};
  door();c.fillStyle='#04070c';c.fill();if(open){c.fillStyle=down(c,-.37,.34,css(SAFE,.15),'#e4fff4');c.fill()}
  else for(let i=-1;i<2;i++){c.strokeStyle=css(RED,.25);line(c,i*.125,-.34,i*.125,.33,.06);c.strokeStyle='#ff8a95';line(c,i*.125,-.34,i*.125,.33,.024)}
  door();c.strokeStyle=css(col,.3);c.lineWidth=.1;c.stroke();c.strokeStyle=css(mix(col,WHITE,.25));c.lineWidth=.035;c.stroke();
  if(open){c.strokeStyle='#077a52';c.lineWidth=.045;for(const y0 of [-.1,.08]){c.beginPath();c.moveTo(-.11,y0+.07);c.lineTo(0,y0-.03);c.lineTo(.11,y0+.07);c.stroke()}}
  else{c.strokeStyle='#fff';c.lineWidth=.034;c.beginPath();c.arc(0,-.035,.07,Math.PI,0);c.stroke();c.fillStyle='#fff';box(c,-.105,-.04,.21,.165,.03);c.fillStyle=css(RED);disc(c,0,.04,.03)}
  c.restore()}

/* ---- The city. U is the width the game would have; wide screens carry on past it on both sides. ---- */
function skyline(c,P,layer,{w,roof,U,ox,d}){
  const X=f=>ox+f*U,{accent}=P;
  const wall=mix(mix(P.horizon,P.sky,.35+layer*.3),INK,.12+layer*.33);
  function houses(tall,gables=false,seedLayer=layer){
    let x=-w*.02,n=P.seed*100+seedLayer*1000;
    while(x<w){
      const bw=U*(.09+.1*chance(n++)),h=roof*((.46-layer*.1)*(.55+.6*chance(n++)))*tall,top=roof-h;
      c.fillStyle=down(c,top,roof,css(mix(wall,accent,.1)),css(wall));c.fillRect(x,top,bw+1,h);
      const kind=floor(chance(n++)*5);
      if(gables){
        const church=kind===0,peak=church?h*.4:bw*.55,l=church?x+bw*.22:x-bw*.04,r=church?x+bw*.78:x+bw*1.04;
        c.fillStyle=css(mix(wall,INK,.25));poly(c,l,top+1,(l+r)/2,top-peak,r,top+1);c.fill();c.strokeStyle=css(accent,.4);line(c,(l+r)/2,top-peak,r,top,d);
      }else{
        c.fillStyle=css(accent,.28);c.fillRect(x,top,bw,d);c.fillStyle=c.strokeStyle=css(wall);
        if(kind===0){const ty=top-h*.28;line(c,x+bw/2,top,x+bw/2,ty,d*2);glow(c,RED,x+bw/2,ty,d*14,.7);c.fillStyle=css(RED);disc(c,x+bw/2,ty,d*1.8)}
        else if(kind===1)c.fillRect(x+bw*.2,top-h*.08,bw*.6,h*.09);
        else if(kind===2){c.fillRect(x+bw*.12,top-h*.05,bw*.3,h*.06);c.fillRect(x+bw*.6,top-h*.1,bw*.16,h*.11)}
      }
      const pane=d*(3.2+layer*1.3),cols=max(1,floor(bw/(pane*2.1))),gap=bw/cols;
      for(let row=0;row<floor(h/(pane*2.6));row++)for(let col=0;col<cols;col++){
        const lit=chance(n++);if(lit<.6)continue;
        c.fillStyle=css(lit>.9?accent:LAMP,.16+.5*chance(n+9)*(1-layer*.2));c.fillRect(x+gap*col+(gap-pane)/2,top+pane*1.6+row*pane*2.6,pane,pane*1.35)}
      x+=bw+(chance(n++)>.6?U*.015:0)}
  }
  function bridge(){
    const deck=roof*.8,top=roof*.52,first=ceil(-X(.14)/(U*.7))-2,steel=mix(wall,accent,.16);
    for(let k=first;X(.14+.7*(k-1))<w;k++){
      const a=X(.14+.7*k),b=X(.84+.7*k),sag=deck*1.18;
      c.strokeStyle=css(mix(wall,accent,.45));c.lineWidth=d*1.8;c.beginPath();c.moveTo(a,top);c.quadraticCurveTo((a+b)/2,sag,b,top);c.stroke();
      for(let i=1;i<22;i++){const t=i/22,x=a+(b-a)*t,y=(1-t)**2*top+2*t*(1-t)*sag+t*t*top;c.strokeStyle=css(mix(wall,accent,.3));if(y<deck)line(c,x,y,x,deck,d*.7);c.fillStyle=css(LAMP,.8);disc(c,x,y,d*1.1)}
      c.strokeStyle=css(steel);for(const s of [-1,1])line(c,a+s*d*7,top-d*6,a+s*d*9,roof,d*4);
      for(let i=0;i<6;i++){const y=top+i*(deck-top)/5;line(c,a-d*8,y,a+d*8,y,d*2.4)}
      glow(c,RED,a,top-d*8,d*16,.8);c.fillStyle=css(RED);disc(c,a,top-d*8,d*2)}
    c.fillStyle=css(steel);c.fillRect(0,deck,w,d*5)}
  function mountains(tall,peaks){
    const step=U/peaks;
    for(let i=floor(-ox/step)-1;ox+step*(i-1)<w;i++){
      const n=P.seed+i*7+peaks*100,tx=ox+step*(i-.1+.5*chance(n)),ty=roof*(1-tall*(.68+.4*chance(n+1))),half=step*(.85+.4*chance(n+2)),H=roof-ty;
      c.fillStyle=down(c,ty,roof,css(mix(wall,accent,.22)),css(wall));poly(c,tx,ty,tx+half,roof,tx-half,roof);c.fill();
      c.fillStyle=css(INK,.28);poly(c,tx,ty,tx+half,roof,tx+half*.12,roof,tx-half*.06,ty+H*.4);c.fill();
      c.fillStyle=css(mix(WHITE,accent,.25),.62);poly(c,tx,ty,tx+half*.26,ty+H*.26,tx+half*.1,ty+H*.19,tx+half*.02,ty+H*.3,tx-half*.12,ty+H*.2,tx-half*.3,ty+H*.3);c.fill()}}
  function pyramids(){
    for(let k=-2;k<3;k++)for(const [px,ph,tall] of [[.62,.27,.3],[.2,.33,.4],[.95,.3,.34]]){
      const tx=X(px+k*1.15),ty=roof*(1-tall),half=U*ph,l=tx-half,e=tx+half*.3;
      c.fillStyle=down(c,ty,roof,css(mix(wall,accent,.5)),css(mix(wall,accent,.12)));poly(c,tx,ty,e,roof,l,roof);c.fill();
      c.fillStyle=css(mix(wall,INK,.35));poly(c,tx,ty,tx+half,roof,e,roof);c.fill();
      c.strokeStyle=css(INK,.2);for(let i=1;i<17;i++){const t=i/17,y=ty+(roof-ty)*t;line(c,tx+(l-tx)*t,y,tx+(e-tx)*t,y,d*.8)}
      c.strokeStyle=css(accent,.5);line(c,tx,ty,l,roof,d)}}
  function domes(){
    houses(.5);const lit=mix(wall,accent,.22);
    const dome=(x,y,r)=>{c.fillStyle=across(c,x-r,x+r,css(mix(lit,WHITE,.18)),css(wall));c.beginPath();c.moveTo(x-r,y);c.bezierCurveTo(x-r*1.15,y-r*.9,x-r*.3,y-r*1.1,x,y-r*1.5);c.bezierCurveTo(x+r*.3,y-r*1.1,x+r*1.15,y-r*.9,x+r,y);c.fill();c.strokeStyle=css(GOLD);line(c,x,y-r*1.5,x,y-r*1.8,d*1.5)};
    const base=roof*.86;c.fillStyle=down(c,base,roof,css(lit),css(wall));c.fillRect(X(.54),base,U*.34,roof-base);
    c.fillStyle=css(LAMP,.75);for(let i=0;i<6;i++)box(c,X(.565+i*.052),base+d*12,U*.024,d*17,U*.012);
    dome(X(.71),base,U*.1);dome(X(.59),base,U*.04);dome(X(.83),base,U*.04);
    for(const [px,t] of [[.35,.64],[.92,.58],[-.35,.6],[1.5,.62]]){const q=U*.02,x=X(px);c.fillStyle=across(c,x-q,x+q,css(mix(lit,WHITE,.12)),css(wall));c.fillRect(x-q,roof*t,q*2,roof*(1-t));c.fillStyle=css(lit);for(const k of [1,2])c.fillRect(x-q*1.6,roof*(t+k*.1),q*3.2,d*5);dome(x,roof*t,q*1.25);glow(c,GOLD,x,roof*(t+.1),U*.06,.5)}}
  function needle(){
    const x=X(.24),y=roof*.5,r=U*.055,lit=mix(wall,accent,.4),tip=roof*.3;
    c.fillStyle=across(c,x-r*.6,x+r*.6,css(mix(lit,WHITE,.15)),css(wall));poly(c,x-r*.3,y,x+r*.3,y,x+r*.75,roof,x-r*.75,roof);c.fill();
    c.fillStyle=css(lit);poly(c,x-r*.2,y,x+r*.2,y,x+d,tip,x-d,tip);c.fill();
    for(let i=0;i<4;i++){c.fillStyle=css(i%2?WHITE:RED,.7);c.fillRect(x-d*1.4,roof*(.3+i*.025),d*2.8,roof*.025)}
    glow(c,accent,x,y,r*3,.6);c.fillStyle=ball(c,x-r*.4,y-r*.4,r*1.7,[0,css(mix(lit,WHITE,.6))],[.5,css(lit)],[1,css(wall)]);disc(c,x,y,r);
    c.fillStyle=css(LAMP,.9);for(let i=-3;i<4;i++)c.fillRect(x+i*r*.24-r*.07,y+r*.08,r*.14,r*.16);
    glow(c,RED,x,tip,d*18);c.fillStyle=css(RED);disc(c,x,tip,d*2.4)}
  function tower(){
    const x=X(.2),top=roof*.37,H=roof-top,half=t=>d*3+U*.1*t**3;c.strokeStyle=css(mix(wall,accent,.55));
    for(let i=0;i<16;i++){const a=i/16,b=(i+1)/16,ya=top+H*a,yb=top+H*b;for(const s of [-1,1]){line(c,x+s*half(a),ya,x+s*half(b),yb,d*2.6);line(c,x+s*half(a),ya,x-s*half(b),yb,d*1.1)}line(c,x-half(b),yb,x+half(b),yb,d*1.3)}
    for(const t of [.36,.62]){const y=top+H*t,q=half(t);c.fillStyle=css(mix(wall,INK,.2));c.fillRect(x-q-d*6,y-d*9,q*2+d*12,d*11);c.fillStyle=css(LAMP);for(let k=0;k<5;k++)c.fillRect(x-q-d*3+k*(q*2+d*4)/5,y-d*6,d*3,d*4)}
    line(c,x,top,x,top-roof*.05,d*2);glow(c,accent,x,top+H*.4,U*.22,.5);glow(c,RED,x,top-roof*.05,d*18);c.fillStyle=css(RED);disc(c,x,top-roof*.05,d*2.4)}
  function station(){
    const lit=mix(wall,accent,.3),dome=(x,r)=>{const y=roof*.95;c.fillStyle=ball(c,x-r*.4,y-r*.7,r*1.6,[0,css(mix(lit,WHITE,.35))],[1,css(wall)]);disc(c,x,y,r);c.strokeStyle=css(INK,.25);c.lineWidth=d;for(const k of [1,2,3]){c.beginPath();c.ellipse(x,y,r*k/3.2,r,0,0,TAU);c.stroke()}};
    dome(X(.2),U*.1);dome(X(.8),U*.135);
    const hx=X(.3),hy=roof*.885,hw=U*.36;c.fillStyle=down(c,hy,roof,css(lit),css(wall));c.fillRect(hx,hy,hw,roof-hy);c.fillStyle=css(mix(WHITE,accent,.3),.8);c.fillRect(hx-d*4,hy-d*3,hw+d*8,d*5);
    for(let i=0;i<7;i++){c.fillStyle=css(LAMP,chance(i+3)>.3?.85:.2);c.fillRect(hx+U*(.02+i*.049),hy+d*12,U*.028,d*8)}
    const m=X(.36);c.strokeStyle=css(lit);line(c,m,hy,m,roof*.7,d*2.4);for(let i=0;i<6;i++)line(c,m-d*5,roof*(.72+i*.028),m+d*5,roof*(.735+i*.028),d);glow(c,RED,m,roof*.7,d*16);c.fillStyle=css(RED);disc(c,m,roof*.7,d*2.2);
    c.fillStyle=css(mix(P.horizon,WHITE,.22));c.beginPath();c.moveTo(0,roof);c.lineTo(0,roof*.93);c.quadraticCurveTo(w*.25,roof*.89,w*.5,roof*.94);c.quadraticCurveTo(w*.75,roof*.98,w,roof*.91);c.lineTo(w,roof);c.fill()}
  ({
    lisbon(){if(!layer)bridge();houses(layer?.85:.45)},
    zurich(){layer?houses(.75,true):mountains(.42,4)},
    tokyo(){houses(1);if(!layer)tower()},
    cairo(){[pyramids,domes,()=>houses(.6)][layer]()},
    berlin(){houses(.8,layer===1);if(!layer)needle()},
    arctic(){[()=>mountains(.46,4),()=>mountains(.24,6),station][layer]()},
  })[P.key]()}

/* A rooftop above one of the six cities, with searchlights, weather, and the spy keeping watch.
   focus: where the spy stands, 0 to 1 across. ground: height of the roof as a part of the canvas. */
class City{
  constructor(canvas,{place=0,focus=.5,ground=.12,figure=1,moon=.62}={}){
    Object.assign(this,{canvas,focus,ground,figure,place,moon,c:canvas.getContext('2d'),t:3,aim:null,up:0,angle:TAU*.43,seen:false,w:0});
    this.calm=matchMedia('(prefers-reduced-motion: reduce)');
    new ResizeObserver(()=>this.size()).observe(canvas);
    new IntersectionObserver(e=>{this.on=e[e.length-1].isIntersecting;if(this.on)this.start()},{rootMargin:'80px'}).observe(canvas);
  }
  set(options){Object.assign(this,options);if(this.w)this.bake();if(this.calm.matches)this.draw(0)}
  size(){
    const w=this.canvas.clientWidth,h=this.canvas.clientHeight;if(!w||!h||w===this.w&&h===this.h)return;
    this.w=w;this.h=h;this.r=min(devicePixelRatio||1,w>1000?1.5:2);this.canvas.width=Math.round(w*this.r);this.canvas.height=Math.round(h*this.r);
    this.bake();this.draw(0)}
  bake(){
    const {w,h,r}=this,f=typeof this.focus==='function'?this.focus(w,h):this.focus,g=typeof this.ground==='function'?this.ground(w,h):this.ground;
    const roof=h*(1-g),U=min(w,roof*.78),P=PLACES[this.place],pad=ceil(w*.03);
    this.g={roof,U,d:max(.8,U/400),fx:w*f,P};
    const sheet=(ww,paint)=>{const s=document.createElement('canvas');s.width=ceil(ww*r);s.height=ceil(h*r);const c=s.getContext('2d');c.scale(r,r);paint(c);return s};
    this.sky=sheet(w,c=>this.paintSky(c));
    this.pad=pad;this.layers=[0,1,2].map(i=>sheet(w+pad*2,c=>skyline(c,P,i,{w:w+pad*2,roof,U,ox:w*f-U/2+pad,d:this.g.d})))}
  paintSky(c){
    const {w,h}=this,{roof,U,d,fx,P}=this.g,g=c.createLinearGradient(0,0,0,roof);
    g.addColorStop(0,css(INK));g.addColorStop(.45,css(P.sky));g.addColorStop(.85,css(P.horizon));c.fillStyle=g;c.fillRect(0,0,w,h);
    const stars=min(260,Math.round(90*w/U));
    for(let i=0;i<stars;i++){c.fillStyle=css(WHITE,.15+chance(i+700)*.5);disc(c,chance(i*3+P.seed)*w,chance(i*3+1+P.seed)*h*.55,d*(.4+chance(i*3+2)*.9))}
    const y=roof*this.moon,R=min(U*.33,roof*(this.moon>.7?.19:.24)),A=P.accent;glow(c,A,fx,y,R*2.3,.5);
    c.fillStyle=ball(c,fx-R*.3,y-R*.3,R*1.6,[0,css(mix(WHITE,A,.12))],[1,css(mix(WHITE,A,.42))]);disc(c,fx,y,R);
    for(let i=0;i<9;i++){const a=chance(i+40)*TAU,q=R*.8*chance(i+60),k=R*(.05+.13*chance(i+80)),x=fx+cos(a)*q,yy=y+sin(a)*q;c.fillStyle=css(mix(WHITE,P.horizon,.55),.3);disc(c,x,yy,k);c.fillStyle=css(WHITE,.16);disc(c,x+k*.13,yy+k*.13,k*.86)}}
  start(){
    if(this.running||this.calm.matches)return;this.running=true;let last=performance.now();
    const tick=now=>{if(!this.on){this.running=false;return}const dt=min(.05,(now-last)/1000);last=now;if(this.w)this.draw(dt);requestAnimationFrame(tick)};requestAnimationFrame(tick)}
  /* Point the rooftop camera at a place on the canvas, or let it search by itself with null. */
  look(x,y){this.aim=x===null?null:[x,y]}
  draw(dt){
    const {c,w,h,r}=this,{roof,U,d,fx,P}=this.g,A=P.accent,t=this.t+=dt,tint=k=>mix(WHITE,A,k);
    c.setTransform(r,0,0,r,0,0);c.drawImage(this.sky,0,0,w,h);
    if(P.key==='arctic')this.aurora(A,t,roof);
    this.layers.forEach((s,i)=>{
      if(i)for(let b=0;b<2;b++)cone(c,fx+U*(b?.36:-.34)+(i-1)*U*.1,roof,-TAU/4+(b?-.32:.28)+sin(t*(.32+b*.09)+i*1.9)*.42,.11,roof*.95,tint(.35),.2/i);
      c.drawImage(s,-this.pad+sin(t*.11)*this.pad*.3*(i+1),0,w+this.pad*2,h)});
    c.fillStyle=down(c,roof*.72,roof,css(A,0),css(A,.13));c.fillRect(0,roof*.72,w,roof*.28);
    /* The roof. */
    c.fillStyle=down(c,roof,h,'#152238',css(INK));c.fillRect(0,roof,w,h-roof);c.fillStyle=P.key==='arctic'?'#d5f2ee':'#22344f';c.fillRect(0,roof-d*5,w,d*9);c.fillStyle=css(A,.75);c.fillRect(0,roof-d*5,w,d*1.2);
    const bx=fx-U*.4;c.fillStyle='#111c2e';c.fillRect(bx,roof-U*.11,U*.15,U*.11);c.fillStyle=css(A,.5);c.fillRect(bx,roof-U*.11,U*.15,d);c.fillStyle='#22344f';for(let i=0;i<5;i++)c.fillRect(bx+U*(.015+i*.027),roof-U*.085,U*.014,U*.06);
    /* The camera on its mast turns to whatever it is shown. */
    const unit=U*.31*this.figure,mx=min(fx+U*.37,w-U*.07),my=roof-U*.23,sweep=TAU*.43+sin(t*.8)*.35;
    let want=sweep;if(this.aim){want=Math.atan2(this.aim[1]-my,this.aim[0]-mx);if(want<-TAU/4)want+=TAU}
    this.angle+=(want-this.angle)*min(1,dt*(this.aim?7:2.5));
    const reach=this.aim?Math.hypot(this.aim[0]-mx,this.aim[1]-my):0,spot=Math.atan2(roof-unit*.6-my,fx-mx),spotA=spot<0?spot+TAU:spot;
    this.seen=!!this.aim&&abs(this.angle-spotA)<.2&&reach>(mx-fx)*.6;
    this.up+=((this.seen?1:0)-this.up)*min(1,dt*9);
    c.strokeStyle='#1b2a41';line(c,mx,roof,mx,my,d*5);
    glow(c,A,fx,roof-unit*.6,unit*1.1,.35);spy(c,fx,roof+d*3,unit,A,t,{up:this.up});
    cone(c,mx,my,this.angle,.36,max(U*.5,min(reach*1.25,U*1.4)),RED,this.seen?.55:.32);camera(c,mx,my,U*.13,this.angle,RED,t%1.4<.7?1:.35);
    this.weather(P,t,d,U);
    const v=c.createLinearGradient(0,0,0,h);v.addColorStop(0,css(INK,.55));v.addColorStop(.22,css(INK,0));v.addColorStop(.8,css(INK,0));v.addColorStop(1,css(INK,.7));c.fillStyle=v;c.fillRect(0,0,w,h)}
  weather(P,t,d,U){
    const {c,w,h}=this,snow=P.key==='arctic',dust=P.key==='cairo',n=min(150,Math.round(60*w/U)),tint=mix(WHITE,P.accent,.4);
    for(let i=0;i<n;i++){
      if(dust){c.fillStyle=css(tint,.12+.3*chance(i+20));disc(c,(chance(i)+t*(.02+.05*chance(i+5)))%1*w,(.35+.6*chance(i+300)+sin(t*.5+i)*.012)*h,d*(.6+1.1*chance(i+90)));continue}
      const speed=snow?.05+.06*chance(i+5):.75+.5*chance(i+5),y=(chance(i)+t*speed)%1*h*1.05,x=((chance(i+300)+(snow?sin(t*.6+i)*.02:t*-.05))%1+1)%1*w;
      if(snow){c.fillStyle=css(WHITE,.3+.4*chance(i+20));disc(c,x,y,d*(1+1.6*chance(i+90)))}
      else{c.strokeStyle=css(tint,.1+.16*chance(i+20));line(c,x,y,x-d*1.6,y+d*15,d*.7)}}}
  aurora(A,t,roof){
    const {c,w}=this;c.save();c.globalCompositeOperation='lighter';
    for(let b=0;b<3;b++)for(let i=0;i<48;i++){const x=i/47,foot=roof*(.34+b*.09+sin(x*5+t*.23+b*2.1)*.05+sin(x*11-t*.17+b)*.02),tall=roof*(.2+.07*sin(x*9+t*.4+b*3)),a=(.5+.5*sin(x*14+t*.6+b*1.7))*.2+.07,col=b===1?hex('#8e7bff'):A;c.fillStyle=down(c,foot-tall,foot+tall*.18,css(col,0),css(col,a),css(col,0));c.fillRect(x*w-w/92,foot-tall,w/46*1.02,tall*1.18)}
    c.restore()}
}

/* A thing as a picture, for the board. */
const sprite=(px,paint)=>{const s=document.createElement('canvas');s.width=s.height=px;const c=s.getContext('2d');paint(c,px/2,px/2,px);return s.toDataURL()};
return{City,PLACES,spy,camera,file,exit,sprite,RED,hex};
})();
