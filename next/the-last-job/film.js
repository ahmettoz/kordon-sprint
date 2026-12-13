// The Last Job · one linear film, 8 scenes, each gate scrubs its own clip.
const L=(h,t)=>`<a href="${h}" target="_blank" rel="noopener">${t}</a>`;
const S = [
  { id:'v1', k:'01 · FACTORIES', l:'First, the <em>machines</em>.', gate:'up', g:'DRAG THE LEVER UP', fx:.5,
    st:'<b>5,000,000</b>industrial robots now work in factories, a record. '+L('https://ifr.org/ifr-press-releases/news/five-million-robots-now-operate-in-factories-globally','International Federation of Robotics, 2026') },
  { id:'v2', k:'02 · OFFICES', l:'Then the <em>desks</em>.', gate:'hold', g:'HOLD', fx:.55,
    st:'<b>1 in 2</b>entry-level white-collar jobs could vanish within five years, warns Anthropic CEO Dario Amodei. '+L('https://www.axios.com/2025/05/28/ai-jobs-white-collar-unemployment-anthropic','Axios, 2025')+'<br>About 40% of all jobs are exposed to AI. '+L('https://www.imf.org/en/Blogs/Articles/2024/01/14/ai-will-transform-the-global-economy-lets-make-sure-it-benefits-humanity','IMF, 2024') },
  { id:'v3', k:'03 · DRIVERS', l:'Then the <em>wheel</em>.', gate:'right', g:'SWIPE →', fx:.42,
    st:'<b>500,000</b>paid rides a week with nobody at the wheel. '+L('https://techcrunch.com/2026/03/27/waymo-skyrocketing-ridership-in-one-chart/','Waymo via TechCrunch, 2026') },
  { id:'v4', k:'04 · MEDICINE', l:'It reads. <em>He stays</em>.', gate:'right', g:'DRAG ACROSS THE SCAN', fx:.12,
    st:'<b>−44%</b>radiologist reading work when AI helped screen mammograms, with no rise in false alarms. '+L('https://www.eurekalert.org/news-releases/1114399','MASAI trial, The Lancet, 2023–26') },
  { id:'v5', k:'05 · ART & SCHOOL', l:'Even the <em>canvas</em>.', gate:'hold', g:'HOLD', fx:.3,
    st:'<b>300,000,000</b>full-time jobs’ worth of work could be automated by generative AI. '+L('https://www.goldmansachs.com/insights/articles/generative-ai-could-raise-global-gdp-by-7-percent','Goldman Sachs, 2023') },
  { id:'v6', k:'06 · THE BALANCE', l:'The doors <em>open</em>.', gate:'up', g:'PUSH UP', fx:.5,
    st:'<b>92M → 170M</b>jobs ending vs. new jobs created by 2030. '+L('https://www.weforum.org/press/2025/01/future-of-jobs-report-2025-78-million-new-job-opportunities-by-2030-but-urgent-upskilling-needed-to-prepare-workforces/','World Economic Forum, 2025') },
  { id:'v7', k:'07 · AFTER WORK', l:'A fifteen-hour <em>week</em>?', gate:null, fx:.45,
    st:'In 1930 Keynes predicted his grandchildren would work 15 hours a week. '+L('https://www.marxists.org/reference/subject/economics/keynes/1930/our-grandchildren.htm','J. M. Keynes, 1930') },
  { id:'v8', k:'08 · YOU', l:'', gate:'ask', fx:.5 },
];
const $ = s => document.querySelector(s);
const stage=$('#stage'), copy=$('#copy'), line=$('#line'), kick=$('#kicker'), stat=$('#stat');
const gate=$('#gate'), gTrack=gate.querySelector('.gate-track'), gLbl=$('#gateLbl');
const ask=$('#ask'), wall=$('#wall'), end=$('#end'), rail=$('#rail'), count=$('#count');
const phone = matchMedia('(max-aspect-ratio: 1/1)').matches;
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const src = id => `media/${id}${phone?'-m':''}.mp4`;
S.forEach(()=>{ const i=document.createElement('i'); i.appendChild(document.createElement('b')); rail.appendChild(i); });

// ---------- media ----------
const vids = S.map(s=>{
  const v=document.createElement('video');
  v.muted=true; v.playsInline=true; v.preload='auto'; v.setAttribute('playsinline','');
  v.poster=`media/${s.id}${phone?'-m':''}.jpg`; v.setAttribute('aria-hidden','true');
  return v;
});
let loaded=0;
function load(i){ if(i<S.length && !vids[i].src){ vids[i].src=src(S[i].id); vids[i].load(); stage.appendChild(vids[i]); } }
load(0); load(1);

// ---------- audio (Web Audio, starts on first gesture) ----------
let AC=null, master=null, hum=null, sweep=null, soundOn=localStorage.getItem('wcn-sound')!=='0';
function audio(){
  if(AC) return; AC=new (window.AudioContext||window.webkitAudioContext)();
  master=AC.createGain(); master.gain.value=0; master.connect(AC.destination);
  const lp=AC.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=260; lp.Q.value=4; lp.connect(master);
  [55,55.4,82.5].forEach((f,n)=>{ const o=AC.createOscillator(); o.type=n<2?'sawtooth':'triangle'; o.frequency.value=f; const g=AC.createGain(); g.gain.value=n<2?.16:.1; o.connect(g); g.connect(lp); o.start(); });
  hum=lp;
  const nb=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate), d=nb.getChannelData(0); for(let i=0;i<d.length;i++) d[i]=Math.random()*2-1;
  const ns=AC.createBufferSource(); ns.buffer=nb; ns.loop=true; const bp=AC.createBiquadFilter(); bp.type='bandpass'; bp.frequency.value=400; bp.Q.value=1.4;
  const ng=AC.createGain(); ng.gain.value=0; ns.connect(bp); bp.connect(ng); ng.connect(master); ns.start(); sweep={bp,ng};
  setSound(soundOn);
}
function setSound(on){ soundOn=on; localStorage.setItem('wcn-sound',on?'1':'0'); const b=$('#sound'); b.setAttribute('aria-pressed',on); b.querySelector('.lbl').textContent=on?'SOUND ON':'SOUND OFF';
  if(master) master.gain.setTargetAtTime(on?.55:0, AC.currentTime, .4); }
function thud(){ if(!AC||!soundOn) return; const t=AC.currentTime, o=AC.createOscillator(), g=AC.createGain(); o.type='sine'; o.frequency.setValueAtTime(120,t); o.frequency.exponentialRampToValueAtTime(38,t+.6); g.gain.setValueAtTime(.9,t); g.gain.exponentialRampToValueAtTime(.001,t+1.2); o.connect(g); g.connect(master); o.start(t); o.stop(t+1.3); }
$('#sound').addEventListener('click',()=>{ audio(); setSound(!soundOn); });
document.addEventListener('visibilitychange',()=>{ if(!AC) return; document.hidden?AC.suspend():AC.resume(); });

// ---------- scene flow ----------
let cur=-1, p=0, shown=0, target=0, holding=false, dragging=false, done=false, auto=null;
function words(html){ // wrap words for the staggered reveal, keep <em>
  const tmp=document.createElement('div'); tmp.innerHTML=html; let out='', n=0;
  tmp.childNodes.forEach(nd=>{ const em=nd.nodeType===1; (nd.textContent.split(/(\s+)/)).forEach(w=>{ if(!w.trim()){out+=w;return;}
    out+=`<span class="w" style="transition-delay:${(n++)*110}ms">${em?`<em>${w}</em>`:w}</span>`; }); });
  return out;
}
function go(i){
  clearTimeout(auto); if(i>=S.length) return; const prev=vids[cur]; cur=i; const s=S[i];
  load(i); load(i+1); load(i+2);
  sessionStorage.setItem('wcn-lastjob', i);
  if(prev){ prev.classList.remove('on'); prev.classList.add('out'); setTimeout(()=>{prev.classList.remove('out'); prev.pause();},1400); thud(); }
  const v=vids[i]; v.style.objectPosition=`${s.fx*100}% 50%`; v.currentTime=0; v.classList.add('on');
  p=shown=target=0; done=false; count.textContent=`${String(i+1).padStart(2,'0')} / 08`;
  [...rail.children].forEach((r,n)=>r.firstChild.style.transform=`scaleX(${n<i?1:0})`);
  copy.classList.remove('show'); line.innerHTML=''; stat.innerHTML='';
  setTimeout(()=>{ kick.textContent=s.k; line.innerHTML=words(s.l); stat.innerHTML=''; copy.classList.add('show');
    requestAnimationFrame(()=>line.querySelectorAll('.w').forEach(w=>w.classList.add('in'))); }, prev?700:150);
  gate.className='gate'; ask.classList.remove('on'); document.getElementById('film').classList.toggle('gv', s.gate==='up');
  if(s.gate==='up'||s.gate==='right'||s.gate==='hold'){
    setTimeout(()=>{ gate.className='gate on '+({up:'v',right:'h',hold:'hold'})[s.gate]; gLbl.innerHTML=s.g+(matchMedia('(hover:hover)').matches?' <span class="k">· OR HOLD SPACE</span>':''); }, prev?1300:600);
    if(RM){ setTimeout(()=>{ gLbl.innerHTML='TAP TO CONTINUE'; }, 1400); }
  } else if(s.gate===null){ v.play().catch(()=>{}); if(s.st) setTimeout(()=>{stat.innerHTML=s.st;},2200); auto=setTimeout(()=>go(i+1), 10500); }
  else if(s.gate==='ask'){ v.play().catch(()=>{}); setTimeout(()=>ask.classList.add('on'), 2600); }
}
function complete(){
  if(done) return; done=true; gate.classList.remove('on'); const s=S[cur];
  if(sweep&&AC) sweep.ng.gain.setTargetAtTime(0,AC.currentTime,.3);
  if(s.st){ stat.innerHTML=s.st; auto=setTimeout(()=>go(cur+1), 6500); }
  else auto=setTimeout(()=>go(cur+1), 1800);
}

// ---------- gates ----------
let sx=0, sy=0, sp=0;
gTrack.addEventListener('pointerdown',e=>{ if(done) return; audio(); gTrack.setPointerCapture(e.pointerId); gate.classList.add('press');
  const s=S[cur]; if(RM){ p=target=1; return complete(); }
  if(s.gate==='hold') holding=true; else { dragging=true; sx=e.clientX; sy=e.clientY; sp=target; } });
gTrack.addEventListener('pointermove',e=>{ if(!dragging) return; const r=gTrack.getBoundingClientRect(), s=S[cur];
  const d = s.gate==='up' ? (sy-e.clientY)/(r.height-52) : (e.clientX-sx)/(r.width-52);
  target=Math.max(0,Math.min(1,sp+d)); });
const release=()=>{ holding=false; dragging=false; gate.classList.remove('press'); };
gTrack.addEventListener('pointerup',release); gTrack.addEventListener('pointercancel',release);
addEventListener('keydown',e=>{ if(e.code==='Space' && !e.repeat && document.activeElement.tagName!=='INPUT'){ e.preventDefault(); audio(); if(S[cur]&&S[cur].gate&&S[cur].gate!=='ask'&&!done){ if(RM){p=target=1;complete();} else holding=true; } } });
addEventListener('keyup',e=>{ if(e.code==='Space') holding=false; });

let last=performance.now();
function tick(now){
  const dt=Math.min(.05,(now-last)/1000); last=now; const s=S[cur];
  if(s && !done && s.gate && s.gate!=='ask'){
    if(holding) target=Math.min(1,target+dt/1.7);
    else if(!dragging) target=Math.max(0,target-dt/(s.gate==='hold'?.9:.6)*(target>0?1:0));
    p += (target-p)*Math.min(1,dt*9);
    if(target>=1 && p>.985){ p=1; }
    gate.style.setProperty('--p',p.toFixed(4));
    rail.children[cur].firstChild.style.transform=`scaleX(${p})`;
    const v=vids[cur];
    if(v.duration && !v.seeking){ const t=p*(v.duration-.08); if(Math.abs(v.currentTime-t)>.03) v.currentTime=t; }
    if(sweep&&AC&&soundOn){ sweep.bp.frequency.setTargetAtTime(300+p*2400,AC.currentTime,.08); sweep.ng.gain.setTargetAtTime((holding||dragging)?.06+p*.1:0,AC.currentTime,.12); hum.frequency.setTargetAtTime(220+p*600,AC.currentTime,.2); }
    if(p===1) complete();
  } else if(s && s.gate===null && vids[cur].duration){ rail.children[cur].firstChild.style.transform=`scaleX(${vids[cur].currentTime/vids[cur].duration})`; }
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);

// tap anywhere to move on once a scene's gate is done
document.getElementById('stage').addEventListener('click',()=>{ const s=S[cur]; if(s && s.gate!=='ask' && (done || s.gate===null)) go(cur+1); });
// ---------- final ask ----------
ask.addEventListener('submit',e=>{ e.preventDefault(); const w=$('#word').value.trim().replace(/[<>&"]/g,'').slice(0,18); if(!w) return $('#word').focus();
  $('#word').blur(); ask.classList.remove('on'); copy.classList.remove('show'); thud();
  wall.innerHTML=''; const big=document.createElement('span'); big.textContent=w; const sm=document.createElement('small'); sm.textContent='WHAT YOU WOULD DO WITH YOUR TIME';
  wall.append(big,sm); requestAnimationFrame(()=>wall.classList.add('on'));
  rail.children[7].firstChild.style.transform='scaleX(1)'; end.classList.add('on'); sessionStorage.removeItem('wcn-lastjob'); });
$('#again').addEventListener('click',()=>{ wall.classList.remove('on'); end.classList.remove('on'); $('#word').value=''; vids.forEach(v=>{v.classList.remove('on'); v.pause();}); cur=-1; go(0); });

// ---------- intro ----------
const saved=+sessionStorage.getItem('wcn-lastjob')||0;
vids[0].classList.add('on'); vids[0].style.objectPosition='50% 50%';
$('#begin').addEventListener('click',()=>{ audio(); $('#intro').classList.add('gone'); vids[0].classList.remove('on'); cur=-1; if(saved){ load(saved); } go(saved); });
