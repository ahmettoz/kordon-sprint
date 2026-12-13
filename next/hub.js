// What Comes Next? hub: one living video of 8 worlds, hotspots mapped onto the video.
const W = [
  { n:'01', name:'THE LAST JOB', sub:'ENTER', href:'the-last-job/', live:true, d:[.375,.714], m:[.47,.694], r:[120,90] },
  { n:'02', name:'FOREVER', d:[.167,.58], m:[.233,.572], r:[90,70] },
  { n:'03', name:'SOMEONE WHO NEVER LEAVES', short:'NEVER LEAVES', d:[.258,.335], m:[.332,.161], r:[80,62] },
  { n:'04', name:'THE LAST INVENTION', short:'LAST INVENTION', d:[.417,.246], m:[.624,.236], r:[80,62] },
  { n:'05', name:'AFTER MONEY', d:[.589,.246], m:[.307,.367], r:[84,64] },
  { n:'06', name:'IS THIS REAL?', d:[.756,.31], m:[.767,.403], r:[84,64] },
  { n:'07', name:'BEYOND EARTH', d:[.825,.507], m:[.743,.867], r:[84,64] },
  { n:'08', name:'THE MEANING OF HUMAN', short:'MEANING OF HUMAN', d:[.644,.69], m:[.782,.617], r:[96,70] },
];
const $=s=>document.querySelector(s);
const hub=$('#hub'), sky=$('#sky'), still=$('#still'), loop=$('#loop'), dive=$('#dive'), box=$('#worlds'), soon=$('#soon');
const phone=()=>matchMedia('(max-aspect-ratio:1/1)').matches;
const P=phone();
still.src=P?'media/hub-m.jpg':'media/hub.jpg';
loop.src=P?'media/hub-m.mp4':'media/hub.mp4';
loop.addEventListener('playing',()=>loop.classList.add('on'),{once:true});
loop.play().catch(()=>{});
const els=W.map(w=>{
  const a=document.createElement(w.live?'a':'button'); a.className='w'+(w.live?' live':'');
  if(w.live) a.href=w.href; a.setAttribute('aria-label',`${w.name}${w.live?'':' · coming soon'}`);
  a.innerHTML=`<span class="t"><b>${P&&w.short?w.short:w.name}</b><i>${w.n} · ${w.live?'ENTER':'SOON'}</i></span>`;
  box.appendChild(a); return a;
});
function place(){
  const r=box.getBoundingClientRect(), p=phone(), mw=p?1080:1920, mh=p?1920:1080;
  const s=Math.max(r.width/mw, r.height/mh), ox=(r.width-mw*s)/2, oy=(r.height-mh*s)/2;
  W.forEach((w,i)=>{ const [u,v]=p?w.m:w.d, rad=(p?w.r[1]:w.r[0])*Math.min(1.25,Math.max(.75,s*(p?1.6:1.1)));
    const x=ox+u*mw*s, y=oy+v*mh*s; els[i].style.left=x+'px'; els[i].style.top=y+'px'; els[i].style.setProperty('--r',rad+'px'); w.px=[x/r.width,y/r.height]; });
}
place(); addEventListener('resize',place);
let st=null;
els.forEach((a,i)=>a.addEventListener('click',e=>{
  const w=W[i];
  if(!w.live){ soon.textContent=`${w.name} · COMING SOON`; soon.classList.add('on'); clearTimeout(st); st=setTimeout(()=>soon.classList.remove('on'),1800); return; }
  e.preventDefault(); enter(w);
}));
function enter(w){
  hub.classList.add('diving');
  const go=()=>{ $('#fade').classList.add('on'); setTimeout(()=>location.href=w.href,520); };
  if(matchMedia('(prefers-reduced-motion:reduce)').matches) return go();
  if(!P && dive.readyState>=2){ dive.classList.add('on'); dive.currentTime=0; dive.play(); dive.onended=go; setTimeout(go,8200); return; }
  // phone (or clip not ready): push the camera into the factory world
  sky.style.setProperty('--ox',(w.px[0]*100)+'%'); sky.style.setProperty('--oy',(w.px[1]*100)+'%');
  sky.style.transform='scale(7)'; setTimeout(go,1300);
}
if(!P){ dive.src='media/hub-dive.mp4'; dive.load(); }
addEventListener('pageshow',e=>{ if(e.persisted){ hub.classList.remove('diving'); $('#fade').classList.remove('on'); sky.style.transform=''; dive.classList.remove('on'); } });
