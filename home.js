'use strict';
{
const $=s=>document.querySelector(s),calm=matchMedia('(prefers-reduced-motion: reduce)');

/* The studio's name arrives in the wrong order and is put right by an actual quicksort. */
const word=$('.sort'),letters=[...word.textContent].map((l,i)=>{const b=document.createElement('b');b.textContent=l;b.at=i;return b});
word.replaceChildren(...letters);
function steps(order){ // The swaps that sort it, in turn.
  const a=[...order],out=[],swap=(i,j)=>{if(i!==j){[a[i],a[j]]=[a[j],a[i]];out.push([i,j])}};
  (function sort(lo,hi){if(lo>=hi)return;swap(lo+hi>>1,hi);let k=lo;for(let i=lo;i<hi;i++)if(a[i]<a[hi])swap(i,k++);swap(k,hi);sort(lo,k-1);sort(k+1,hi)})(0,a.length-1);
  return out}
let busy=false;
async function sortName(){
  if(busy||calm.matches)return;busy=true;
  const n=letters.length,left=letters.map(b=>b.offsetLeft),wide=letters.map(b=>b.offsetWidth);
  let order=[...Array(n).keys()];do order.sort(()=>Math.random()-.5);while(order.every((v,i)=>v===i));
  // Letters differ in width, so lay each order out from the left.
  const place=o=>{const x=[];let at=left[0];for(const v of o){x[v]=at-left[v];at+=wide[v]}return x};
  let x=place(order);letters.forEach((b,i)=>b.style.transform=`translateX(${x[i]}px)`);
  await new Promise(r=>setTimeout(r,350));
  for(const [i,j] of steps(order)){
    [order[i],order[j]]=[order[j],order[i]];const to=place(order),up=order[i],under=order[j],high=wide[0]*.42;
    await Promise.all(letters.map((b,k)=>{if(to[k]===x[k])return;const y=k===up?-high:k===under?high*.55:0,m=(to[k]+x[k])/2;
      b.style.transform=`translateX(${to[k]}px)`;
      return b.animate([{transform:`translateX(${x[k]}px)`},{transform:`translate(${m}px,${y}px)`},{transform:`translateX(${to[k]}px)`}],{duration:210,easing:'ease-in-out'}).finished}));
    x=to}
  letters.forEach(b=>b.style.transform='');busy=false}
document.fonts.load('800 100px Baloo').then(sortName);
$('#name').onclick=sortName;

/* The spy's rooftop. The camera, and the eye in the title, follow the pointer. */
const city=new Night.City($('#night'),{place:0,focus:w=>w>520?.68:.5,ground:.2,moon:.75}),card=$('.spy'),iris=$('#iris');
card.onpointermove=e=>{
  const r=card.getBoundingClientRect(),o=iris.ownerSVGElement.getBoundingClientRect();city.look(e.clientX-r.left,e.clientY-r.top);
  const a=Math.atan2(e.clientY-o.top-o.height/2,e.clientX-o.left-o.width/2),d=Math.min(13,Math.hypot(e.clientX-o.left-o.width/2,e.clientY-o.top-o.height/2)/6);iris.setAttribute('transform',`translate(${Math.cos(a)*d} ${Math.sin(a)*d})`)};
card.onpointerleave=()=>{city.look(null);iris.removeAttribute('transform')};

const copy=$('#copy');
copy.onclick=async()=>{try{await navigator.clipboard.writeText('quicksortstudios@gmail.com');copy.textContent='Copied'}catch{copy.textContent="Couldn't copy, sorry"}setTimeout(()=>copy.textContent='Copy address',2200)};
}
