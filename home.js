'use strict';
{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],calm=matchMedia('(prefers-reduced-motion: reduce)').matches,hover=matchMedia('(hover:hover)').matches;

/* The blocks draw the studio's name, so they need its typeface first. */
document.fonts.load('900 40px Anybody').catch(()=>{}).then(()=>{if(Blocks.start($('#blocks'),$$('main>section')))document.documentElement.classList.add('gl')});

/* The creed lights up word by word as you scroll through it. */
const creed=$('#creed'),mess=$('.mess');
const words=creed.textContent.split(' ').map(w=>{const s=document.createElement('span');s.textContent=w;return s});
creed.replaceChildren(...words.flatMap(w=>[w,' ']));
const read=()=>{const r=mess.getBoundingClientRect(),p=(innerHeight*.35-r.top)/(r.height-innerHeight*.9)*(words.length+4);words.forEach((w,i)=>w.style.setProperty('--v',calm?1:Math.min(1,Math.max(0,(p-i)/4))))};
addEventListener('scroll',read,{passive:true});addEventListener('resize',read);read();

/* Headings open out, and cards stand up, when they arrive. */
if(!calm){const seen=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.remove('wait');seen.unobserve(e.target)}}),{threshold:.25});$$('h2,.card').forEach(e=>{e.classList.add('wait');seen.observe(e)})}

/* Cards tilt under the pointer, and buttons lean towards it. */
if(hover&&!calm){
  for(const c of $$('.card')){c.addEventListener('pointermove',e=>{const r=c.getBoundingClientRect();c.style.setProperty('--ry',((e.clientX-r.left)/r.width-.5)*9+'deg');c.style.setProperty('--rx',(.5-(e.clientY-r.top)/r.height)*7+'deg')});c.addEventListener('pointerleave',()=>{c.style.removeProperty('--rx');c.style.removeProperty('--ry')})}
  for(const b of $$('.btn')){b.onpointermove=e=>{const r=b.getBoundingClientRect();b.style.translate=`${(e.clientX-r.left-r.width/2)*.22}px ${(e.clientY-r.top-r.height/2)*.3}px`};b.onpointerleave=()=>b.style.translate=''}}

/* The spy's rooftop. The camera, and the eye in the title, follow the pointer. */
const card=$('.spy'),iris=$('#iris'),city=new Night.City($('#night'),{place:0,focus:w=>w>520?.68:.5,ground:.2,moon:.75});
card.addEventListener('pointermove',e=>{
  const r=card.getBoundingClientRect(),o=iris.ownerSVGElement.getBoundingClientRect(),x=e.clientX-o.left-o.width/2,y=e.clientY-o.top-o.height/2;city.look(e.clientX-r.left,e.clientY-r.top);
  const a=Math.atan2(y,x),d=Math.min(13,Math.hypot(x,y)/6);iris.setAttribute('transform',`translate(${Math.cos(a)*d} ${Math.sin(a)*d})`)});
card.addEventListener('pointerleave',()=>{city.look(null);iris.removeAttribute('transform')});

const copy=$('#copy');
copy.onclick=async()=>{try{await navigator.clipboard.writeText('quicksortstudios@gmail.com');copy.textContent='Copied'}catch{copy.textContent="Couldn't copy, sorry"}setTimeout(()=>copy.textContent='Copy address',2200)};
}
