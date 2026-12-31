'use strict';
{
const $=s=>document.querySelector(s);

/* The blocks draw the studio's name, so they need its typeface first. */
document.fonts.load('900 40px Anybody').catch(()=>{}).then(()=>{if(Blocks.start($('#blocks')))document.documentElement.classList.add('gl')});

/* The spy's rooftop. The camera, and the eye in the title, follow the pointer. */
const card=$('.spy'),iris=$('#iris'),city=new Night.City($('#night'),{place:0,focus:w=>w>520?.68:.5,ground:.2,moon:.75});
card.addEventListener('pointermove',e=>{
  const r=card.getBoundingClientRect(),o=iris.ownerSVGElement.getBoundingClientRect(),x=e.clientX-o.left-o.width/2,y=e.clientY-o.top-o.height/2;city.look(e.clientX-r.left,e.clientY-r.top);
  const a=Math.atan2(y,x),d=Math.min(13,Math.hypot(x,y)/6);iris.setAttribute('transform',`translate(${Math.cos(a)*d} ${Math.sin(a)*d})`)});
card.addEventListener('pointerleave',()=>{city.look(null);iris.removeAttribute('transform')});

const copy=$('#copy');
copy.onclick=async()=>{try{await navigator.clipboard.writeText('quicksortstudios@gmail.com');copy.textContent='Copied'}catch{copy.textContent="Couldn't copy, sorry"}setTimeout(()=>copy.textContent='Copy address',2200)};
}
