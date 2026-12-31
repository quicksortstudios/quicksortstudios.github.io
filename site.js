'use strict';
{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const calm=matchMedia('(prefers-reduced-motion: reduce)');
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),lerp=(a,b,t)=>a+(b-a)*t,smooth=t=>t*t*(3-2*t);
const rnd=(a,b)=>a+Math.random()*(b-a);

/* Pictures load when something first asks for them. */
const cache={};
const pic=n=>{let i=cache[n];if(!i){i=cache[n]=new Image();i.decoding='async';i.src=`art/${n}.webp`}return i.complete&&i.naturalWidth?i:null};

/* Sounds only ever follow a click. */
let muted=false;try{muted=localStorage.getItem('muted')==='1'}catch{}
const clips={};
const play=(n,v=.35)=>{if(muted)return;const a=clips[n]||=new Audio(`sound/${n}.mp3`);a.volume=v;a.currentTime=0;a.play().catch(()=>{})};
const mute=$('#mute'),showMute=()=>mute.setAttribute('aria-pressed',muted);
mute.onclick=()=>{muted=!muted;try{localStorage.setItem('muted',muted?'1':'0')}catch{}showMute();play('pick')};showMute();

/* The fourteen places, with the game's own colours: sky from top to horizon, sun, ground, road, weather. */
const P=[
['punjab','Green fields','2ea8f5 8adcff fff0b8','fff3b0','e8c53a','4b4668'],
['karakoram','Mountain pass','3f6fe0 9cc8ff ffe1ec','ffffff','9cb7a0','454667','snow'],
['thar','Golden desert','7a2a8c ff6b5e ffc861','ffe27a','f0b458','55385e'],
['karachi','City nights','120b3f 3b1e7a b0418c','fff4cf','3a2a78','2a2145','',1],
['coast','Sunny coast','0fa3e8 7fe3f5 fff6d0','fff6b8','f3d088','4a5a72'],
['blossom','Blossom valley','8c8bef ffb9dc fff0e2','fffbe8','b5db92','5c4a72','petal'],
['canyon','Red canyon','1590b8 8fdcd2 ffe3b0','fff7cf','e28a55','5a3440'],
['rainforest','Rainforest','127c80 6ccfa0 f1f7b0','fbffc9','4c9a4b','4a4a44','rain'],
['aurora','Northern lights','07123f 124a7a 4fa8b8','effbff','ddf0fa','33406b','snow',1],
['volcano','Fire mountain','2a0f3a 8e2340 ff9a3d','ffd98a','5a3048','2b2136','ember'],
['autumn','Autumn woods','5ba6d6 ffd9a0 fff1d0','fff3c4','d9a441','54404f','leaf'],
['reef','Coral reef','5fe0e8 1c93cc 14529c','e8ffff','e8d3a0','3a4a70','bubble'],
['candy','Candy land','6fc8ff c9f0ff fff3dc','fff6b8','ffe3ee','6b3f35'],
['moon','Moon base','05061c 17173f 3a3468','3c9bea','bcb9ce','3b3a55','',1]
].map(([key,title,sky,sun,ground,road,air='',night=0])=>{const c=h=>[0,2,4].map(i=>parseInt(h.substr(i,2),16));return{key,title,sky:sky.split(' ').map(c),sun:c(sun),ground:c(ground),road:c(road),air,night}});
const at=k=>P.findIndex(p=>p.key===k);
const mixc=(a,b,t)=>`rgb(${a.map((v,i)=>Math.round(lerp(v,b[i],t)))})`;
const TRUCKS=['Classic','Peacock','Galaxy','Dragon','Tiger','Snowy Peaks','Rainbow','Neon City'];

/* The truck's own grid is 420 by 262 with its wheels on the bottom edge. */
function truck(c,i,x,ground,w,roll,{bob=0,tilt=0}={}){
  const g=w/420,body=pic('truck_'+i),wheel=pic('wheel_'+i);
  c.fillStyle='rgba(10,4,32,.28)';c.beginPath();c.ellipse(x+w*.5,ground,w*.49,w*.022,0,0,7);c.fill();
  if(!body||!wheel)return false;
  c.save();c.translate(x+w*.3,ground);c.rotate(tilt);c.drawImage(body,-w*.3-20*g,-352*g+bob*g,460*g,352*g);c.restore();
  for(const wx of [76,146,334]){c.save();c.translate(x+wx*g,ground-30*g);c.rotate(roll);c.drawImage(wheel,-32.6*g,-32.6*g,65.2*g,65.2*g);c.restore()}
  return true}

/* A canvas that only draws while it can be seen. */
const views=[];
function view(canvas,draw){
  const v={canvas,draw,on:false,c:canvas.getContext('2d'),w:0,h:0};
  const size=()=>{const r=canvas.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,r.width>1000?1.5:2);v.w=canvas.clientWidth;v.h=canvas.clientHeight;canvas.width=Math.round(v.w*d);canvas.height=Math.round(v.h*d);v.c.setTransform(d,0,0,d,0,0);v.c.imageSmoothingQuality='high'};
  const ro=new ResizeObserver(size);ro.observe(canvas);size();
  const io=new IntersectionObserver(e=>v.on=e[e.length-1].isIntersecting,{rootMargin:'120px'});io.observe(canvas);
  views.push(v);return v}

/* One drive through the scenery. Every layer slides at its own pace, as in the game. */
class Drive{
  constructor(from){this.a=from;this.b=from;this.mix=0;this.dist=0;this.speed=0;this.want=90;this.roll=0;this.hop=0;this.t=0;this.look=0;this.puffs=[];this.bits=[];this.stars=Array.from({length:90},()=>[Math.random(),Math.random(),rnd(.6,1.7),rnd(0,6)])}
  honk(){this.hop=1}
  draw(v,dt){
    const {c,w,h}=v,A=P[this.a],B=P[this.b],m=this.mix;this.t+=dt;
    const last=this.speed;this.speed+=(this.want-this.speed)*Math.min(1,dt*3.500);
    const u=clamp(h*.0032,1.7,3.6),horizon=h*(w<700?.77:.725),ground=horizon+26*u;
    this.dist+=this.speed*dt*u*.5;
    const sky=c.createLinearGradient(0,0,0,horizon);[0,.5,1].forEach((s,i)=>sky.addColorStop(s,mixc(A.sky[i],B.sky[i],m)));
    c.fillStyle=sky;c.fillRect(0,0,w,horizon+1);
    const night=lerp(A.night,B.night,m),reef=lerp(+(A.key==='reef'),+(B.key==='reef'),m);
    if(night>.02)for(const [x,y,r,o] of this.stars){c.globalAlpha=night*(.4+.6*Math.abs(Math.sin(this.t*.9+o)));c.fillStyle='#fff';c.beginPath();c.arc(x*w,y*horizon*.8,r,0,7);c.fill()}
    c.globalAlpha=1;
    const sx=w*(w<700?.8:.87),sy=horizon*(w<700?.52:.34),sun=mixc(A.sun,B.sun,m);
    c.save();c.translate(sx,sy);c.rotate(this.t*.05);c.fillStyle='#fff';c.globalAlpha=lerp(.09,.025,night);
    for(let i=0;i<12;i++){c.rotate(Math.PI/6);c.beginPath();c.moveTo(0,0);c.lineTo(-34*u,-460*u);c.lineTo(34*u,-460*u);c.fill()}
    c.restore();
    c.fillStyle=sun;c.globalAlpha=.18;c.beginPath();c.arc(sx,sy,46*u,0,7);c.fill();c.globalAlpha=.3;c.beginPath();c.arc(sx,sy,35*u,0,7);c.fill();c.globalAlpha=1;c.beginPath();c.arc(sx,sy,25*u,0,7);c.fill();
    const north=lerp(+(A.key==='aurora'),+(B.key==='aurora'),m);if(north>.02)this.aurora(c,w,horizon,north);
    const layer=(name,pace)=>{
      const lw=1644*u/4,lh=690*u/4,y=horizon-650*u/4,off=((this.dist*pace)%lw+lw)%lw;
      for(const [p,o] of this.a===this.b||m===0?[[A,1]]:m===1?[[B,1]]:[[A,1-smooth(clamp((m-.45)/.55))],[B,smooth(clamp(m/.55))]]){
        const i=pic(p.key+'_'+name);if(!i||o<=0)continue;c.globalAlpha=o;for(let x=-off;x<w;x+=lw)c.drawImage(i,x,y,lw+.7,lh)}
      c.globalAlpha=1};
    layer('far',.06);layer('mid',.17);layer('near',.32);
    c.fillStyle=mixc(A.ground,B.ground,m);c.fillRect(0,horizon-1,w,h-horizon+1);
    layer('side',.62);
    const top=ground-14*u,deep=34*u,road=mixc(A.road,B.road,m);
    c.fillStyle='rgba(20,8,48,.35)';c.fillRect(0,top-3*u,w,deep+7*u);c.fillStyle=road;c.fillRect(0,top,w,deep);
    const strip=(len,fn)=>{const off=((this.dist%len)+len)%len;for(let x=-off;x<w;x+=len)fn(x)};
    strip(44*u,x=>{c.fillStyle='#fff4d6';c.fillRect(x,top-5*u,22*u,4.500*u);c.fillStyle='#e5241d';c.fillRect(x+22*u,top-5*u,22*u,4.500*u)});
    c.fillStyle='#ffe48a';c.beginPath();strip(56*u,x=>c.roundRect(x,top+deep*.68,30*u,3.600*u,2*u));c.fill();
    const tw=Math.min(210*u,w*.84),tx=w<900&&w<h*1.3?(w-tw)/2:w*(w<900?.7:.68)-tw/2;
    this.box=[tx,ground-tw*.65,tw,tw*.65];
    this.roll+=this.speed*dt*u*.5/(tw*.0667);
    this.smoke(c,tx,ground,u,dt);
    if(night>.05){const l=c.createLinearGradient(tx+tw*.95,0,tx+tw*1.75,0);l.addColorStop(0,`rgba(255,240,170,${.5*night})`);l.addColorStop(1,'rgba(255,240,170,0)');c.fillStyle=l;c.beginPath();c.moveTo(tx+tw*.95,ground-tw*.215);c.lineTo(tx+tw*1.75,ground-tw*.34);c.lineTo(tx+tw*1.75,ground+tw*.03);c.lineTo(tx+tw*.95,ground-tw*.18);c.fill()}
    this.hop=Math.max(0,this.hop-dt*1.9);
    const live=calm.matches?0:1;
    truck(c,this.look,tx,ground,tw,this.roll,{bob:live*(Math.sin(this.t*19)*.7-Math.abs(Math.sin(this.hop*Math.PI*2))*this.hop*20),tilt:clamp((last-this.speed)*.0028,-.045,.045)*live});
    this.weather(c,m<.5?A.air:B.air,w,h,horizon,u,dt);
    if(reef>.02){c.fillStyle=`rgba(20,90,170,${.16*reef})`;c.fillRect(0,0,w,h)}
  }
  aurora(c,w,horizon,o){
    for(let k=0;k<3;k++){const base=horizon*(.3+k*.09),tall=horizon*(.24-k*.03),n=56;
      for(let i=0;i<n;i++){const x=i/n*w,y=base+Math.sin(i*.158+this.t*.45+k*2)*horizon*.05+Math.sin(i*.37-this.t*.6)*horizon*.02;
        const g=c.createLinearGradient(0,y-tall,0,y);g.addColorStop(0,'rgba(120,90,255,0)');g.addColorStop(.6,['rgba(60,255,190,.26)','rgba(80,220,255,.2)','rgba(190,110,255,.2)'][k]);g.addColorStop(1,'rgba(60,255,190,0)');
        c.globalAlpha=o;c.fillStyle=g;c.fillRect(Math.floor(x),y-tall,Math.ceil(w/n),tall)}}
    c.globalAlpha=1}
  smoke(c,x,ground,u,dt){
    if(calm.matches)return;
    this.next=(this.next||0)-dt;
    if(this.next<0&&Math.abs(this.speed)>20){this.next=.11;this.puffs.push({x:x+4*u,y:ground-7*u,r:rnd(3,5)*u,l:1,v:rnd(6,15)*u})}
    c.fillStyle='#fff';this.puffs=this.puffs.filter(p=>(p.l-=dt*.95)>0);
    for(const p of this.puffs){p.x-=(this.speed*.3*u+14)*dt;p.y-=p.v*dt;p.r+=8*u*dt;c.globalAlpha=p.l*.42;c.beginPath();c.arc(p.x,p.y,p.r,0,7);c.fill()}
    c.globalAlpha=1}
  weather(c,air,w,h,horizon,u,dt){
    if(calm.matches)return;
    if(air!==this.air||w!==this.w){this.air=air;this.w=w;this.bits=air?Array.from({length:air==='rain'?70:46},()=>({x:Math.random()*w,y:Math.random()*h,s:rnd(.6,1.3),o:rnd(0,6)})):[]}
    const up=air==='ember'||air==='bubble',fall={snow:46,petal:38,leaf:52,rain:620,ember:-60,bubble:-70}[air];
    const col={snow:['#fff'],petal:['#ffd3e6','#ff9cc4'],leaf:['#e2571e','#ffc526','#b8391a'],ember:['#ffb03a','#ff6a1f'],bubble:['#d9fbff'],rain:['#e4fff0']}[air];
    this.bits.forEach((b,i)=>{b.y+=fall*b.s*dt;b.x-=(this.speed*.35+(air==='rain'?90:12)+Math.sin(this.t*1.6+b.o)*22)*b.s*dt;
      if(b.y>h+20)b.y=-20;if(b.y<-20)b.y=h+20;if(b.x<-20)b.x+=w+40;if(b.x>w+20)b.x-=w+40;
      c.fillStyle=c.strokeStyle=col[i%col.length];const r=2.1*u*b.s;
      if(air==='rain'){c.globalAlpha=.4;c.lineWidth=1.5;c.beginPath();c.moveTo(b.x,b.y);c.lineTo(b.x-4,b.y+20*b.s);c.stroke()}
      else if(air==='bubble'){c.globalAlpha=.7;c.lineWidth=1.6;c.beginPath();c.arc(b.x,b.y,r*1.6,0,7);c.stroke()}
      else if(air==='petal'||air==='leaf'){c.globalAlpha=.95;c.save();c.translate(b.x,b.y);c.rotate(this.t*1.4*b.s+b.o);c.beginPath();c.ellipse(0,0,r*1.7,r*.85*Math.abs(Math.cos(this.t*1.7+b.o))+.6,0,0,7);c.fill();c.restore()}
      else{c.globalAlpha=up?.9*Math.abs(Math.sin(this.t*3+b.o)):.9;c.beginPath();c.arc(b.x,b.y,r*(up?.7:1),0,7);c.fill()}});
    c.globalAlpha=1}
}

/* First screen: scrolling drives the truck from one place to the next. */
const drive=$('#drive'),chapters=$$('.chapter'),honk=$('#honk'),line=$('.route b'),bar=$('.bar');
const trip=['karakoram','thar','karachi','aurora'].map(at),hero=new Drive(trip[0]);
let pace=0,lastY=scrollY,chapter=0;
addEventListener('scroll',()=>{const y=scrollY,d=y-lastY;lastY=y;pace+=d;
  if(y>drive.offsetHeight-innerHeight&&Math.abs(d)>2)bar.classList.toggle('away',d>0);else if(y<drive.offsetHeight-innerHeight)bar.classList.remove('away')},{passive:true});
view($('#road'),(v,dt)=>{
  const far=clamp(scrollY/Math.max(1,drive.offsetHeight-innerHeight)),t=far*trip.length*.9999,i=clamp(Math.floor(t),0,trip.length-1),f=t-i;
  hero.a=trip[i];hero.b=trip[Math.min(i+1,trip.length-1)];hero.mix=smooth(clamp((f-.72)/.28));
  if(f>.3&&i<trip.length-1)for(const n of ['far','mid','near','side'])pic(P[hero.b].key+'_'+n);
  const now=f>.86&&i<trip.length-1?i+1:i;
  if(now!==chapter||!v.ready){chapter=now;v.ready=1;chapters.forEach((e,k)=>{e.classList.toggle('on',k===now);e.classList.toggle('next',k>now)})}
  hero.want=(calm.matches?0:105)+clamp(pace/Math.max(dt,.008)*.32,-700,900);pace=0;
  hero.draw(v,dt);line.style.transform=`scaleX(${far})`;
  const b=hero.box.map(Math.round).join();if(b!==v.box){v.box=b;const [x,y,w,h]=hero.box;honk.style.cssText=`left:${x}px;top:${y}px;width:${w}px;height:${h}px`}
});
honk.onclick=()=>{hero.honk();play('horn',.5);honk.classList.remove('hint')};
setTimeout(()=>{if(scrollY<80){honk.classList.add('hint');setTimeout(()=>honk.classList.remove('hint'),4200)}},2600);

/* The puzzle. A tube holds four, bottom first. */
const board=$('#board'),tally=$('#tally'),undo=$('#undo');
let tubes=[],tiles=[],held=-1,past=[],round=1,moves=0,over=false;
const top=t=>t[t.length-1],same=t=>t.every(x=>x.k===t[0].k),done=t=>t.length===4&&same(t);
const run=t=>{let n=0;while(n<t.length&&t[t.length-1-n].k===top(t).k)n++;return n};
const fits=(a,b)=>a!==b&&a.length&&b.length<4&&(!b.length||top(a).k===top(b).k);
function solvable(start){
  const seen=new Set(),stack=[start.map(t=>t.map(x=>x.k).join(''))];let n=0;
  while(stack.length&&n++<6000){const s=stack.pop(),key=[...s].sort().join('|');if(seen.has(key))continue;seen.add(key);
    if(s.every(t=>!t||t.length===4&&new Set(t).size===1))return true;
    for(let a=0;a<s.length;a++)for(let b=0;b<s.length;b++){if(a===b||!s[a]||s[b].length>3||s[b]&&s[b].at(-1)!==s[a].at(-1)||!s[b]&&new Set(s[a]).size===1)continue;
      let x=s[a],y=s[b];const k=x.at(-1);while(x.at(-1)===k&&y.length<4){y+=k;x=x.slice(0,-1)}const q=[...s];q[a]=x;q[b]=y;stack.push(q)}}
  return false}
const slot=(t,h,lift=0)=>{const e=board.children[t],p=e.clientWidth,s=tiles[0].e.offsetWidth;return[e.offsetLeft+3+(p-s)/2,e.offsetTop+e.clientHeight-s*(h+1)-s*.12-(lift?s*.5:0)]};
const put=(x,t,h,lift)=>{const [a,b]=slot(t,h,lift);x.at=[a,b];x.e.style.transform=`translate(${a}px,${b}px)`};
const move=(x,t,h,lift,delay=0)=>{const from=x.at||[0,-200];put(x,t,h,lift);if(calm.matches)return;const [a,b]=x.at,far=Math.abs(a-from[0])>4,peak=Math.min(from[1],b,board.children[t].offsetTop-x.e.offsetWidth*.95);
  const T=(p,q,e='')=>({transform:`translate(${p}px,${q}px) ${e}`});
  x.e.animate(far?[{...T(...from),easing:'ease-out'},{...T(from[0],peak),offset:.3,easing:'ease-in-out'},{...T(a,peak),offset:.62,easing:'ease-in'},{...T(a,b),offset:.88},{...T(a,b+3,'scale(1.08,.9)'),offset:.93},T(a,b)]:[T(...from),T(a,b)],{duration:far?520:170,delay,fill:'backwards',easing:far?'linear':'cubic-bezier(.3,1.5,.5,1)'})};
const name=['red flower','green leaf','blue eye','orange sun','pink heart','teal star','purple moon'];
function label(){tubes.forEach((t,i)=>{const b=board.children[i];b.setAttribute('aria-label',`Tube ${i+1}: `+(t.length?t.map(x=>name[x.k]).reverse().join(', ')+', from the top':'empty')+(held===i?', picked up':''));b.classList.toggle('up',held===i);b.classList.toggle('done',done(t))});undo.disabled=!past.length||over}
const say=t=>tally.textContent=t,count=()=>`Puzzle ${round}. ${moves?moves+(moves===1?' move':' moves')+' so far.':'No moves yet.'}`;
function deal(){
  const kinds=[0,1,2,3,4,5,6].sort(()=>Math.random()-.5).slice(0,round<2?3:4);
  do{const all=kinds.flatMap(k=>[k,k,k,k]);for(let i=all.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[all[i],all[j]]=[all[j],all[i]]}
    tubes=kinds.map((_,i)=>all.slice(i*4,i*4+4).map(k=>({k})));tubes.push([],[])}while(tubes.some(t=>t.length&&done(t))||!solvable(tubes));
  board.replaceChildren(...tubes.map((_,i)=>{const b=document.createElement('button');b.type='button';b.className='tube';b.onclick=()=>tap(i);return b}));
  tiles=tubes.flat();for(const x of tiles){x.e=document.createElement('div');x.e.className='tile';const m=new Image();m.src=`art/tile_${x.k}.webp`;m.alt='';x.e.append(m);board.append(x.e)}
  held=-1;past=[];moves=0;over=false;
  tubes.forEach((t,i)=>t.forEach((x,h)=>{put(x,i,h);const [a,b]=x.at;if(!calm.matches)x.e.animate([{transform:`translate(${a}px,${b-260}px)`,opacity:0},{transform:`translate(${a}px,${b}px)`,opacity:1}],{duration:430,delay:i*60+h*70,fill:'backwards',easing:'cubic-bezier(.3,1.3,.5,1)'})}));
  label();say(count())}
function lift(i,up){const t=tubes[i],n=run(t);t.slice(-n).forEach((x,k)=>move(x,i,t.length-n+k,up))}
function tap(i){
  if(over)return;
  if(held<0){if(!tubes[i].length)return;held=i;lift(i,true);play('pick',.3);label();return}
  const a=held;held=-1;
  if(a===i){lift(a,false);label();return}
  if(!fits(tubes[a],tubes[i])){lift(a,false);const b=board.children[i];b.classList.remove('shake');void b.offsetWidth;b.classList.add('shake');play('reject',.3);label();return}
  past.push(tubes.map(t=>[...t]));moves++;
  const n=Math.min(run(tubes[a]),4-tubes[i].length);
  for(let k=0;k<n;k++){const x=tubes[a].pop();tubes[i].push(x);move(x,i,tubes[i].length-1,false,k*70)}
  tubes[a].slice(-1).forEach(()=>lift(a,false));
  setTimeout(()=>play('drop'+(1+moves%3),.4),calm.matches?0:430);
  if(done(tubes[i])){setTimeout(()=>{play('complete',.4);const r=board.children[i].getBoundingClientRect();burst(r.left+r.width/2,r.top+20,26)},calm.matches?0:480)}
  over=tubes.every(t=>!t.length||done(t));label();
  say(over?`Sorted! That took you ${moves} moves. Fancy another?`:count());
  if(over){const r=board.getBoundingClientRect();setTimeout(()=>{play('win',.45);burst(r.left+r.width*.25,r.top+60,70);burst(r.left+r.width*.75,r.top+60,70)},700);round++}}
undo.onclick=()=>{if(!past.length||over)return;held=-1;const was=tubes;tubes=past.pop();moves--;tubes.forEach((t,i)=>t.forEach((x,h)=>{if(was[i][h]!==x)move(x,i,h);else put(x,i,h)}));play('whoosh',.25);label();say(count())};
$('#fresh').onclick=()=>{play('whoosh',.25);deal()};
const bo=new ResizeObserver(()=>tubes.forEach((t,i)=>t.forEach((x,h)=>put(x,i,h))));deal();bo.observe(board);

/* Confetti in the tiles' colours. */
const paper=$('#confetti'),pc=paper.getContext('2d');let bitsOfPaper=[];
function burst(x,y,n){if(calm.matches)return;if(!bitsOfPaper.length){paper.width=innerWidth;paper.height=innerHeight;paper.style.display='block'}
  for(let i=0;i<n;i++){const a=rnd(-Math.PI,0),s=rnd(180,640);bitsOfPaper.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-120,r:rnd(0,6),l:rnd(1.3,2.3),w:rnd(6,12),c:['#f0322b','#18b25c','#2478f0','#ffc526','#f5409a','#08b3bd','#8e44e8'][i%7]})}}
function confetti(dt){if(!bitsOfPaper.length)return;pc.clearRect(0,0,paper.width,paper.height);bitsOfPaper=bitsOfPaper.filter(b=>(b.l-=dt)>0&&b.y<innerHeight+30);
  for(const b of bitsOfPaper){b.vy+=900*dt;b.vx*=.985;b.x+=b.vx*dt;b.y+=b.vy*dt;b.r+=dt*7;pc.save();pc.globalAlpha=Math.min(1,b.l*2);pc.translate(b.x,b.y);pc.rotate(b.r);pc.scale(1,Math.cos(b.r*1.7));pc.fillStyle=b.c;pc.fillRect(-b.w/2,-b.w/3,b.w,b.w*.66);pc.restore()}
  if(!bitsOfPaper.length)paper.style.display='none'}

/* The garage: one truck pulls out, the next pulls in. */
const picks=$('#picks'),bay={now:0,old:-1,t:1,roll:0,auto:0,touched:false,clock:0};
picks.append(...TRUCKS.map((n,i)=>{const b=document.createElement('button');b.type='button';b.className='pick';const m=new Image();m.loading='lazy';m.src=`art/wheel_${i}.webp`;m.alt='';m.width=m.height=80;b.append(m,n);b.onclick=()=>{bay.touched=true;fit(i);play('whoosh',.3)};return b}));
function fit(i){if(i===bay.now)return;bay.old=bay.now;bay.now=i;bay.t=calm.matches?1:0;hero.look=i;tour.look=i;pic('truck_'+i);pic('wheel_'+i);press(picks,i);$('#bay').setAttribute('aria-label',`The ${TRUCKS[i]} truck in the garage`)}
const press=(box,i)=>[...box.children].forEach((b,k)=>b.setAttribute('aria-pressed',k===i));press(picks,0);
view($('#bay'),(v,dt)=>{
  const {c,w,h}=v;bay.clock+=dt;
  if(!bay.touched&&!calm.matches&&(bay.auto+=dt)>3.4){bay.auto=0;fit((bay.now+1)%TRUCKS.length)}
  if(pic('truck_'+bay.now)&&pic('wheel_'+bay.now))bay.t=Math.min(1,bay.t+dt/1.15);
  c.clearRect(0,0,w,h);const floor=h*.9,tw=Math.min(w*.84,h*1.22),x=(w-tw)/2,cx=w/2;
  const lamp=(lx,o)=>{const g=c.createLinearGradient(0,0,0,floor);g.addColorStop(0,`rgba(255,214,120,${o})`);g.addColorStop(1,'rgba(255,214,120,0)');c.fillStyle=g;c.beginPath();c.moveTo(lx-14,0);c.lineTo(lx+14,0);c.lineTo(lx+(cx-lx)*.7+tw*.42,floor);c.lineTo(lx+(cx-lx)*.7-tw*.42,floor);c.fill()};
  const sway=calm.matches?0:Math.sin(bay.clock*.6)*w*.03;lamp(w*.22+sway,.34);lamp(w*.5-sway*.6,.26);lamp(w*.78-sway,.34);
  c.fillStyle='#5f0721';c.fillRect(0,floor-h*.035,w,h);c.fillStyle='#7a0a2a';c.fillRect(0,floor-h*.035,w,4);
  c.fillStyle='#ffc52655';c.beginPath();c.ellipse(cx,floor+h*.012,tw*.56,h*.032,0,0,7);c.fill();
  const g=tw*.0667;
  if(bay.t<1&&bay.old>=0){const k=clamp(bay.t/.55),gone=k*k*k*(w*.6+tw);if(k<1)truck(c,bay.old,x+gone,floor,tw,gone/g,{tilt:-.03*Math.sin(k*3)})}
  const k=bay.old<0?1:clamp((bay.t-.3)/.7),e=1-(1-k)**3.2,come=(e-1)*(w*.6+tw);
  truck(c,bay.now,x+come,floor,tw,come/g,{bob:calm.matches?0:Math.sin(bay.clock*17)*.5,tilt:.035*Math.sin(clamp((k-.55)/.45)*Math.PI)});
});

/* The world: pick a stop, or watch it go by. */
const stops=$('#stops'),tour=new Drive(at('coast'));tour.want=130;let next=0,picked=false,queued=-1;
stops.append(...P.map((p,i)=>{const b=document.createElement('button');b.type='button';b.className='stop';b.textContent=p.title;b.onclick=()=>{picked=true;play('drop2',.35);go(i)};return b}));
function go(i){queued=i;press(stops,i);const b=stops.children[i];stops.scrollTo({left:b.offsetLeft-stops.clientWidth/2+b.offsetWidth/2,behavior:calm.matches?'auto':'smooth'})}
press(stops,tour.a);
view($('#world'),(v,dt)=>{
  if(!picked&&!calm.matches&&(next+=dt)>5){next=0;go((tour.a+1)%P.length)}
  if(tour.a!==tour.b){tour.mix=Math.min(1,tour.mix+dt/(calm.matches?.01:1.1));tour.want=420;if(tour.mix>=1){tour.a=tour.b;tour.mix=0}}
  else{tour.want=calm.matches?0:130;if(queued>=0&&queued!==tour.a){const ready=['far','mid','near','side'].map(n=>pic(P[queued].key+'_'+n)).every(Boolean);if(ready){tour.b=queued;tour.mix=0;queued=-1}}else queued=-1}
  tour.draw(v,dt)});

/* Headlines, phones, footer wheels and the copy button. */
const look=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.remove('wait');look.unobserve(e.target)}}),{threshold:.35});
for(const h of $$('.rise')){const words=h.textContent.split(' ');h.setAttribute('aria-label',h.textContent);h.replaceChildren(...words.flatMap((w,i)=>{const o=document.createElement('span'),n=document.createElement('span');o.className='w';o.setAttribute('aria-hidden','true');n.textContent=w;n.style.setProperty('--i',i);o.append(n);return[o,' ']}));if(!calm.matches){h.classList.add('wait');look.observe(h)}}
if(matchMedia('(hover:hover)').matches&&!calm.matches)for(const f of $$('.phones figure')){f.onpointermove=e=>{const r=f.getBoundingClientRect();f.style.setProperty('--ry',((e.clientX-r.left)/r.width-.5)*22+'deg');f.style.setProperty('--rx',(.5-(e.clientY-r.top)/r.height)*14+'deg')};f.onpointerleave=()=>{f.style.setProperty('--rx','0deg');f.style.setProperty('--ry','0deg')}}
const wheels=$('#wheels');wheels.append(...TRUCKS.map((_,i)=>{const m=new Image();m.src=`art/wheel_${i}.webp`;m.alt='';m.loading='lazy';m.width=m.height=150;return m}));
const copy=$('#copy');copy.onclick=async()=>{try{await navigator.clipboard.writeText('quicksortstudios@gmail.com');copy.textContent='Copied';play('complete',.3)}catch{copy.textContent="Couldn't copy, sorry"}setTimeout(()=>copy.textContent='Copy address',2200)};

/* One clock for everything. */
let before=performance.now(),spin=0;
function tick(now){const dt=Math.min(.05,(now-before)/1000);before=now;
  for(const v of views)if(v.on&&v.w)v.draw(v,dt);
  confetti(dt);
  if(!calm.matches&&wheels.getBoundingClientRect().top<innerHeight){spin=scrollY*.4+now*.03;for(const m of wheels.children)m.style.rotate=spin+'deg'}
  requestAnimationFrame(tick)}
requestAnimationFrame(tick);
}
