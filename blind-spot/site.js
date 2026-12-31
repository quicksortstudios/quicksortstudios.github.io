'use strict';
{
const $=s=>document.querySelector(s),calm=matchMedia('(prefers-reduced-motion: reduce)');

/* ---- First screen: the camera and the eye in the title follow the pointer. ---- */
const hero=$('#hero'),iris=$('#iris');
const roof=new Night.City($('#night'),{place:0,focus:w=>w>700?.72:.5,ground:(w,h)=>w>700?.1:.15,moon:innerWidth>860?.66:.79});
hero.onpointermove=e=>{
  const r=hero.getBoundingClientRect(),o=iris.ownerSVGElement.getBoundingClientRect(),x=e.clientX-o.left-o.width/2,y=e.clientY-o.top-o.height/2;
  roof.look(e.clientX-r.left,e.clientY-r.top);
  const a=Math.atan2(y,x),d=Math.min(13,Math.hypot(x,y)/6);iris.setAttribute('transform',`translate(${Math.cos(a)*d} ${Math.sin(a)*d})`)};
hero.onpointerleave=()=>{roof.look(null);iris.removeAttribute('transform')};

/* ---- The board. Rules and maps are the game's own (Level.kt, Session.kt, missions.txt). ---- */
const MISSIONS=[
  ['First Steps','Nobody is watching the back door. Walk in, take the file, walk out.','...*. ..... X.... ...*F .*... ...S.'],
  ['Coat Check','The ambassador left a folder in the cloakroom. Careless.','..X... *...*. .*.... ...... ....*F ..*... .*..S.'],
  ['Guest List',"Someone at tonight's party is not who they say. We need the names.",'.*X.*. *..... ..*.F. ...... ....*. **.... ...... .S.*..'],
];
const COLOURS=['','#58daff','#62f2a2','#ffd75a','#ff9447','#ff5c6c','#f46bdc','#b39bff','#fff'];
const art=(paint)=>Night.sprite(128,paint);
const ART={file:art((c,x,y,u)=>Night.file(c,x,y,u*1.2)),shut:art((c,x,y,u)=>Night.exit(c,x,y,u,false)),open:art((c,x,y,u)=>Night.exit(c,x,y,u,true)),camera:art((c,x,y,u)=>Night.camera(c,x,y,u*1.2,2.4)),mark:art((c,x,y,u)=>Night.camera(c,x,y,u,2.4,Night.hex('#ffc857'),1))};
const board=$('#board'),say=$('#say'),again=$('#again'),man=document.createElement('canvas');man.id='spy';man.setAttribute('aria-hidden','true');
let G,turn=0,marking=false,cells=[];
const spy={t:0,walk:0,side:0,up:0};

function load(n){
  const [title,text,map]=MISSIONS[n],rows=map.split(' '),w=rows[0].length,h=rows.length,all=rows.join('');
  const near=(i,corners)=>{const x=i%w,y=i/w|0,o=[];for(let b=-1;b<2;b++)for(let a=-1;a<2;a++)if((a||b)&&(corners||!a||!b)&&x+a>=0&&x+a<w&&y+b>=0&&y+b<h)o.push((y+b)*w+x+a);return o};
  G={n,w,h,cam:new Set([...all.matchAll(/\*/g)].map(m=>m.index)),file:all.indexOf('F'),exit:all.indexOf('X'),spy:all.indexOf('S'),opened:new Set,marks:new Set,taken:false,over:'',taps:0};
  G.beside=i=>near(i,false);G.around=i=>near(i,true);G.count=i=>G.around(i).filter(k=>G.cam.has(k)).length;
  turn++;Object.assign(spy,{walk:0,side:0,up:0});
  $('#title').textContent=`Mission ${n+1}: ${title}`;$('#briefing').textContent=text;
  board.className='board';board.style.gridTemplateColumns=`repeat(${w},1fr)`;
  cells=[...all].map((_,i)=>{const b=document.createElement('button');b.type='button';b.className='cell';b.tabIndex=i===G.spy?0:-1;hold(b,i);return b});
  board.replaceChildren(...cells,man);
  opening(G.spy).forEach((d,i)=>G.opened.add(i));show();fit();stand(G.spy);hint()}

/* A tile with no camera around it opens everything next to it, and so on. */
function opening(i){const found=new Map([[i,0]]);for(const [k,d] of found)if(!G.count(k)&&!G.cam.has(k))for(const m of G.around(k))if(!found.has(m))found.set(m,d+1);return found}
function paths(){const from=new Map([[G.spy,-1]]);for(const [k] of from)for(const m of G.beside(k))if(!from.has(m)&&G.opened.has(m))from.set(m,k);return from}


function show(fresh=new Map){
  const reach=paths();
  cells.forEach((b,i)=>{
    const open=G.opened.has(i),next=!open&&!G.over&&G.beside(i).some(k=>reach.has(k)),marked=G.marks.has(i),lens=G.over==='lost'&&G.cam.has(i),n=G.count(i);
    b.className='cell'+(open?' open':'')+(next&&!marked?' next':'')+(marked&&!lens?' marked':'')+(lens?' caught':'')+(fresh.has(i)?' new':'');
    b.style.setProperty('--d',(fresh.get(i)||0)*45+'ms');
    const pic=lens?'camera':marked?'mark':i===G.file&&!G.taken?'file':i===G.exit?(G.taken?'open':'shut'):'';
    b.replaceChildren();if(open&&n&&!pic){b.textContent=n;b.style.color=COLOURS[n]}
    if(pic){const m=new Image;m.src=ART[pic];m.alt='';b.append(m)}
    b.setAttribute('aria-label',`Row ${(i/G.w|0)+1}, column ${i%G.w+1}: `+[i===G.spy&&'the spy',i===G.file&&!G.taken&&'the file',i===G.exit&&(G.taken?'the exit, open':'the exit, locked until you have the file'),lens?'camera':marked?'marked as a camera':open?(n?`${n} camera${n>1?'s':''} nearby`:'open'):next?'closed, in reach':'closed'].filter(Boolean).join(', '))});
  again.textContent=G.over==='won'?(G.n<MISSIONS.length-1?'Next mission':'Play again'):G.over?'Try again':'Start over';again.classList.toggle('go',!!G.over)}
const tell=t=>say.textContent=t;
function hint(){tell(G.taken?(G.opened.has(G.exit)?'The exit is open. Tap it!':"That's everything. Now find a way to the exit."):G.n===0&&!G.taps?'Tap a glowing tile to send the spy there.':G.n===0&&G.taps<3?'A number is how many cameras touch that tile, corners too.':G.opened.has(G.file)?"There's the file. Tap it to go and take it.":G.n===1&&!G.marks.size?'Sure about a camera? Hold the tile to mark it.':'Take the file, then get to the exit.')}

const spot=i=>{const b=cells[i];return[b.offsetLeft+b.offsetWidth/2-man.offsetWidth/2,b.offsetTop+b.offsetHeight*.92-man.offsetHeight*.93]};
const stand=i=>{const [x,y]=spot(i);man.style.transform=`translate(${x}px,${y}px)`};
function fit(){const s=cells[0].offsetWidth*1.35;man.style.width=man.style.height=s+'px';man.width=man.height=Math.round(s*2);drawSpy()}
function drawSpy(){const c=man.getContext('2d'),s=man.width;c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,s,s);Night.spy(c,s/2,s*.93,s*.72,Night.PLACES[0].accent,spy.t,{walk:spy.walk,stride:spy.t*1.7,side:spy.side,up:spy.up})}

async function tap(i){
  if(G.over||spy.walk||i===G.spy)return;
  if(marking)return mark(i);
  if(G.marks.has(i))return tell('You marked that as a camera. Hold it to clear the mark.');
  const from=paths(),last=from.has(i)?i:[...from.keys()].find(k=>G.beside(k).includes(i));
  if(last===undefined)return tell("You can't get there yet.");
  const way=[];for(let k=last;k!==-1;k=from.get(k))way.unshift(k);if(last!==i)way.push(i);
  G.taps++;const mine=turn;
  if(!calm.matches){
    spy.walk=1;
    for(let k=1;k<way.length;k++){
      const [a,b]=[spot(way[k-1]),spot(way[k])];spy.side=Math.sign(Math.round(b[0]-a[0]));
      await man.animate([{transform:`translate(${a[0]}px,${a[1]}px)`},{transform:`translate(${b[0]}px,${b[1]}px)`}],{duration:way.length>5?110:170,fill:'none'}).finished;
      if(mine!==turn)return;stand(way[k])}
    spy.walk=spy.side=0}
  G.spy=i;stand(i);
  if(way.includes(G.file))G.taken=true;
  if(G.cam.has(i)){G.over='lost';spy.up=1;show();board.classList.add('lost');tell('A camera saw you!');drawSpy();return}
  const fresh=G.opened.has(i)?new Map:new Map([...opening(i)].filter(([k])=>!G.opened.has(k)));
  fresh.forEach((d,k)=>{G.opened.add(k);G.marks.delete(k)});
  if(i===G.exit&&G.taken){G.over='won';show(fresh);board.classList.add('won');tell(G.n<MISSIONS.length-1?'You got out unseen.':"You got out unseen. There are 57 more where that came from.");return}
  show(fresh);if(i===G.exit)tell("You can't leave without the file.");else hint()}
function mark(i){if(G.over||spy.walk||G.opened.has(i))return;if(!G.marks.delete(i))G.marks.add(i);show();hint();navigator.vibrate?.(15)}

/* A short press is a tap. A long one, or a right click, marks. */
function hold(b,i){
  let timer,held=false;const stop=()=>clearTimeout(timer);
  b.onpointerdown=e=>{held=false;if(e.button===0)timer=setTimeout(()=>{held=true;mark(i)},420)};
  b.onpointerup=b.onpointerleave=b.onpointercancel=stop;
  b.oncontextmenu=e=>{e.preventDefault();stop();if(!held){held=true;mark(i)}};
  b.onclick=e=>{if(held&&e.detail){held=false;return}cells.forEach(c=>c.tabIndex=-1);b.tabIndex=0;tap(i)};
  b.onkeydown=e=>{const d={ArrowLeft:i%G.w?-1:0,ArrowRight:i%G.w<G.w-1?1:0,ArrowUp:-G.w,ArrowDown:G.w}[e.key];if(e.key==='m'||e.key==='M')mark(i);if(d===undefined)return;e.preventDefault();const to=cells[i+d];if(to&&d){b.tabIndex=-1;to.tabIndex=0;to.focus()}}}
const mode=on=>{marking=on;$('#walk').setAttribute('aria-pressed',!on);$('#mark').setAttribute('aria-pressed',on)};
$('#walk').onclick=()=>mode(false);$('#mark').onclick=()=>mode(true);
again.onclick=()=>{mode(false);load(G.over==='won'?(G.n+1)%MISSIONS.length:G.n)};
load(0);
new ResizeObserver(()=>{fit();stand(G.spy)}).observe(board);
let visible=false,last=0;
new IntersectionObserver(e=>{const v=e[e.length-1].isIntersecting;if(v&&!visible&&!calm.matches)requestAnimationFrame(function tick(now){spy.t+=Math.min(.05,(now-last)/1000);last=now;drawSpy();if(visible)requestAnimationFrame(tick)});visible=v}).observe(board);

/* ---- Six places, each with a line from one of its briefings (Campaign.kt). ---- */
const OPS=[
  ['Lisbon','Glass Embassy','Forty years of secrets. We only need one.'],
  ['Zurich','Cold Vault','Nobody has ever broken in. Nobody that they know of.'],
  ['Tokyo','Neon Tower','He collects art, watches and other people\'s secrets.'],
  ['Cairo','Golden Museum','So many eyes on these walls. Only some of them are painted.'],
  ['Berlin','Night Watch','You trained with the head of security. So he knows how you think.'],
  ['Arctic','White Station','Nobody will see you coming. That includes us.'],
];
const picks=$('#picks'),section=$('#places');
const city=new Night.City($('#city'),{place:2,focus:w=>w>860?.7:.5,ground:(w,h)=>w>760?.17:.24,figure:.8,moon:.66});
picks.append(...OPS.map(([name],i)=>{const b=document.createElement('button');b.type='button';b.textContent=name;b.style.setProperty('--own',Night.PLACES[i].hex);b.onclick=()=>go(i);return b}));
function go(i){const [,op,line]=OPS[i];$('#op').textContent=op;$('#line').textContent=line;section.style.setProperty('--here',Night.PLACES[i].hex);[...picks.children].forEach((b,k)=>b.setAttribute('aria-pressed',k===i));if(city.place!==i)city.set({place:i})}
go(2);
section.onpointermove=e=>{const r=section.getBoundingClientRect();city.look(e.clientX-r.left,e.clientY-r.top)};section.onpointerleave=()=>city.look(null);

const copy=$('#copy');
copy.onclick=async()=>{try{await navigator.clipboard.writeText('quicksortstudios@gmail.com');copy.textContent='Copied'}catch{copy.textContent="Couldn't copy, sorry"}setTimeout(()=>copy.textContent='Copy address',2200)};
}
