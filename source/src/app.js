(function(){
'use strict';
const $ = (s, r=document) => r.querySelector(s);
const $$ = (s, r=document) => Array.from(r.querySelectorAll(s));
const KEY = 'rustige-rit-v2';

/* ---------------- pictograms ---------------- */
const C = {need:'var(--t-need)', social:'var(--t-social)', stop:'var(--t-stop)', feel:'var(--t-feel)', act:'var(--t-act)', place:'var(--t-place)', food:'var(--t-food)'};
const PICTOS = [
  {id:'boire', e:'🥤', fr:'Boire', nl:'Drinken', c:'need'},
  {id:'manger', e:'🍕', fr:'Manger', nl:'Eten', c:'need'},
  {id:'calin', e:'🤗', fr:'Câlin', nl:'Knuffel', c:'social'},
  {id:'stop', e:'✋', fr:'Stop', nl:'Stop', c:'stop'},
  {id:'mal', e:'🤕', fr:"J'ai mal", nl:'Pijn', c:'stop'},
  {id:'encore', e:'🔁', fr:'Encore', nl:'Nog', c:'act'},
  {id:'fini', e:'✅', fr:'Fini', nl:'Klaar', c:'act'},
  {id:'aide', e:'🙋', fr:'Aide', nl:'Help', c:'social'},
  {id:'lange', e:'🚼', fr:'Changer la lange', nl:'Pamper verversen', c:'need'},
  {id:'toilettes', e:'🚽', fr:'Toilettes', nl:'Toilet', c:'need'},
  {id:'dormir', e:'😴', fr:'Dormir', nl:'Slapen', c:'need'},
  {id:'fatigue', e:'🥱', fr:'Fatigué', nl:'Moe', c:'feel'},
  {id:'content', e:'😄', fr:'Content', nl:'Blij', c:'feel'},
  {id:'triste', e:'😢', fr:'Triste', nl:'Verdrietig', c:'feel'},
  {id:'colere', e:'😠', fr:'En colère', nl:'Boos', c:'feel'},
  {id:'peur', e:'😨', fr:'Peur', nl:'Bang', c:'feel'},
  {id:'chaud', e:'🥵', fr:"J'ai chaud", nl:'Warm', c:'feel'},
  {id:'froid', e:'🥶', fr:"J'ai froid", nl:'Koud', c:'feel'},
  {id:'oui', e:'👍', fr:'Oui', nl:'Ja', c:'act'},
  {id:'non', e:'👎', fr:'Non', nl:'Nee', c:'stop'},
  {id:'compote', e:'🍎', fr:'Compote', nl:'Appelmoes', c:'food'},
  {id:'frites', e:'🍟', fr:'Frites', nl:'Frietjes', c:'food'},
  {id:'ballon', e:'⚽', fr:'Ballon', nl:'Bal', c:'act'},
  {id:'musique', e:'🎵', fr:'Musique', nl:'Muziek', c:'act'},
  {id:'lumiere', e:'💡', fr:'Lumière', nl:'Licht', c:'act'},
  {id:'chatouilles', e:'😆', fr:'Chatouilles', nl:'Kietelen', c:'social'},
  {id:'dehors', e:'🌳', fr:'Dehors', nl:'Buiten', c:'place'},
  {id:'maison', e:'🏠', fr:'Maison', nl:'Naar huis', c:'place'},
  {id:'bus', e:'🚌', fr:'Bus', nl:'Bus', c:'place'},
  {id:'ecole', e:'🏫', fr:'École', nl:'School', c:'place'},
  {id:'papa', e:'👨', fr:'Papa', nl:'Papa', c:'social'},
  {id:'maman', e:'👩', fr:'Maman', nl:'Mama', c:'social'}
];
const GAMES = [
  {id:'lumieres', e:'✨', fr:'Lumières', nl:'Lichtjes', c:'#3b3f9e'},
  {id:'ballons', e:'🎈', fr:'Ballons', nl:'Ballonnen', c:'#c2416b'},
  {id:'calme', e:'🌙', fr:'Calme', nl:'Rustig', c:'#285f86'},
  {id:'vent', e:'🍃', fr:'Vent', nl:'Wind', c:'#2f7d55'},
  {id:'encastrer', e:'🧩', fr:'Encastrer', nl:'Puzzel', c:'#a86a1c'}
];
const TALK = {id:'talk', e:'🗣️', fr:'Parler', nl:'Praten', c:'#d3863a'};

/* ---------------- settings ---------------- */
const DEFAULTS = {
  visible:['boire','manger','calin','stop'],
  order: PICTOS.map(p=>p.id),
  custom: [],
  lang:'nl', ui:'nl', rate:0.85, voice:true, bigView:true,
  sound:true, volume:0.7,
  games:{lumieres:true, ballons:true, calme:true, vent:true, encastrer:true, talk:true},
  single:'', homeHold:true, puzzleLevel:1, wake:false, photos:{}
};
let S = load();
function load(){
  let s = {};
  try { s = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch(e){ s = {}; }
  const out = Object.assign({}, DEFAULTS, s);
  out.games = Object.assign({}, DEFAULTS.games, s.games || {});
  if(!out.photos || typeof out.photos!=='object') out.photos = {};
  if(!Array.isArray(out.custom)) out.custom = [];
  if(!Array.isArray(out.visible)) out.visible = DEFAULTS.visible.slice();
  if(!Array.isArray(out.order)) out.order = DEFAULTS.order.slice();
  // make sure every known picto appears in order exactly once
  const all = PICTOS.map(p=>p.id).concat(out.custom.map(p=>p.id));
  out.order = out.order.filter((id,i,a)=>all.includes(id) && a.indexOf(id)===i);
  all.forEach(id=>{ if(!out.order.includes(id)) out.order.push(id); });
  return out;
}
function save(){
  try { localStorage.setItem(KEY, JSON.stringify(S)); return true; }
  catch(e){ return false; }
}
function pictoById(id){ const p = PICTOS.find(p=>p.id===id) || S.custom.find(p=>p.id===id); return (p && S.photos[id]) ? Object.assign({}, p, {img:S.photos[id]}) : p; }
function label(p){ return S.lang==='fr' ? p.fr : S.lang==='both' ? p.nl + ' · ' + p.fr : p.nl; }
function color(p){ return C[p.c] || p.c || 'var(--panel-2)'; }

/* ---------------- audio ---------------- */
let AC=null, master=null, noiseBuf=null, voices=0;
try { if(navigator.audioSession) navigator.audioSession.type = 'playback'; } catch(e){}
function audio(){
  if(!AC){
    try {
      AC = new (window.AudioContext || window.webkitAudioContext)();
      master = AC.createGain(); master.connect(AC.destination);
      noiseBuf = AC.createBuffer(1, AC.sampleRate*2, AC.sampleRate);
      const d = noiseBuf.getChannelData(0); for(let i=0;i<d.length;i++) d[i] = Math.random()*2-1;
    } catch(e){ AC = null; return null; }
  }
  if(AC.state==='suspended') AC.resume();
  master.gain.value = S.sound ? S.volume*0.7 : 0;
  return AC;
}
const PENTA=[0,2,4,7,9];
function note(i){ const o=Math.floor(i/5), k=((i%5)+5)%5; return 196*Math.pow(2,(PENTA[k]+12*o)/12); }
function chime(freq, dur=1.6, vol=0.22){
  const a=audio(); if(!a || !S.sound || voices>14) return;
  const t=a.currentTime, o=a.createOscillator(), o2=a.createOscillator(), g=a.createGain(), g2=a.createGain();
  o.type='sine'; o.frequency.value=freq; o2.type='sine'; o2.frequency.value=freq*2.005; g2.gain.value=0.12;
  o.connect(g); o2.connect(g2); g2.connect(g); g.connect(master);
  g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(vol,t+0.015); g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
  o.start(t); o2.start(t); o.stop(t+dur+0.05); o2.stop(t+dur+0.05);
  voices++; o.onended=()=>{voices--;};
}
function puff(freq=1400, dur=0.12, vol=0.35){
  const a=audio(); if(!a || !S.sound) return;
  const t=a.currentTime, s=a.createBufferSource(), f=a.createBiquadFilter(), g=a.createGain();
  s.buffer=noiseBuf; f.type='bandpass'; f.frequency.value=freq; f.Q.value=0.9;
  s.connect(f); f.connect(g); g.connect(master);
  g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
  s.start(t, Math.random()); s.stop(t+dur+0.02);
}
function arpeggio(base=5){ [0,1,2,3,5].forEach((k,i)=>setTimeout(()=>chime(note(base+k),1.4,0.18),i*110)); }

/* ---------------- speech ---------------- */
function pickVoice(l){
  if(!('speechSynthesis' in window)) return null;
  const vs = speechSynthesis.getVoices();
  const pref = l==='fr' ? ['fr-BE','fr-FR','fr'] : ['nl-BE','nl-NL','nl'];
  for(const p of pref){
    const v = vs.find(v=>v.lang && v.lang.replace('_','-').toLowerCase().startsWith(p.toLowerCase()) && v.localService!==false);
    if(v) return v;
  }
  return null;
}
/* ---------------- recorded voices (parent's own voice) ---------------- */
const REC = (()=>{
  let dbp=null;
  const open=()=> dbp || (dbp=new Promise((res,rej)=>{ try{ const r=indexedDB.open('rustige-rit',1);
    r.onupgradeneeded=()=>r.result.createObjectStore('rec'); r.onsuccess=()=>res(r.result); r.onerror=()=>rej(r.error); }catch(e){ rej(e); } }));
  const tx=(mode,fn)=>open().then(db=>new Promise((res,rej)=>{ const t=db.transaction('rec',mode); const q=fn(t.objectStore('rec'));
    t.oncomplete=()=>res(q && q.result); t.onerror=()=>rej(t.error); }));
  return { get:k=>tx('readonly',st=>st.get(k)), set:(k,v)=>tx('readwrite',st=>st.put(v,k)), del:k=>tx('readwrite',st=>st.delete(k)), keys:()=>tx('readonly',st=>st.getAllKeys()) };
})();
let recIds=new Set(), player=null;
REC.keys().then(k=>{ recIds=new Set(k||[]); }).catch(()=>{});
function stopVoice(){ try{ speechSynthesis.cancel(); }catch(e){} if(player){ try{ player.pause(); }catch(e){} player=null; } }
function playRec(id){
  return REC.get(id).then(r=>{
    if(!r) return false;
    stopVoice();
    const url=URL.createObjectURL(new Blob([r.data],{type:r.type}));
    player=new Audio(url); player.onended=()=>URL.revokeObjectURL(url);
    return player.play().then(()=>true).catch(()=>false);
  }).catch(()=>false);
}
function speak(p){
  if(!S.voice) return;
  if(p.id && recIds.has(p.id)){ playRec(p.id).then(ok=>{ if(!ok) tts(p); }); return; }
  tts(p);
}
function tts(p){
  if(!('speechSynthesis' in window)) return;
  try {
    if(player){ try{ player.pause(); }catch(e){} player=null; }
    const langs = S.lang==='both' ? ['nl','fr'] : [S.lang];
    const go=()=>{ try{ speechSynthesis.resume(); }catch(e){} langs.forEach(l=>{
      const u = new SpeechSynthesisUtterance(l==='fr' ? p.fr : p.nl);
      const v = pickVoice(l);
      u.lang = v ? v.lang : (l==='fr' ? 'fr-FR' : 'nl-NL'); if(v) u.voice = v;
      u.rate = S.rate; u.pitch = 1.05;
      speechSynthesis.speak(u);
    }); };
    // iOS drops an utterance spoken right after cancel(): only cancel when busy, then wait a moment
    if(speechSynthesis.speaking || speechSynthesis.pending){ speechSynthesis.cancel(); setTimeout(go,120); } else go();
  } catch(e){}
}
if('speechSynthesis' in window){ speechSynthesis.getVoices(); speechSynthesis.onvoiceschanged = ()=>speechSynthesis.getVoices(); }

/* ---------------- screens ---------------- */
let current='home';
function show(id){
  if(current==='game' && id!=='game') stopGame();
  $$('.screen').forEach(s=>s.hidden = s.id!==id);
  current=id;
}
function enabledHomeItems(){
  const list=[];
  if(S.games.talk) list.push(TALK);
  GAMES.forEach(g=>{ if(S.games[g.id]) list.push(g); });
  return list;
}
function gridShape(n, el){
  const w = el.clientWidth || innerWidth, h = el.clientHeight || innerHeight*0.8;
  let best=[1,n], bestScore=-1;
  for(let cols=1; cols<=n; cols++){
    const rows=Math.ceil(n/cols), cw=w/cols, ch=h/rows;
    const score = Math.min(cw,ch) - (rows*cols-n)*8;
    if(score>bestScore){ bestScore=score; best=[cols,rows]; }
  }
  return best;
}
function layoutGrid(el, n){
  const [cols,rows]=gridShape(n, el);
  el.style.gridTemplateColumns = `repeat(${cols},minmax(0,1fr))`;
  el.style.gridTemplateRows = `repeat(${rows},minmax(0,1fr))`;
  const cell = Math.min((el.clientWidth||innerWidth)/cols, (el.clientHeight||innerHeight)/rows);
  el.style.setProperty('--pic', Math.max(36, cell*0.48)+'px');
  el.style.setProperty('--lbl', Math.max(15, Math.min(34, cell*0.12))+'px');
}
function tileHTML(p, extra=''){
  const pic = p.img ? `<img alt="" src="${p.img}">` : p.e;
  return `<button class="tile ${p.img?'photo':''}" data-id="${p.id}" ${extra} style="--c:${color(p)}"><span class="pic">${pic}</span><span class="lbl">${esc(label(p))}</span></button>`;
}
function esc(s){ return String(s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

function renderHome(){
  const items = enabledHomeItems();
  const g = $('#homeGrid');
  g.innerHTML = items.map(p=>tileHTML(p)).join('');
  layoutGrid(g, Math.max(1,items.length));
}
function renderTalk(){
  const ids = S.order.filter(id=>S.visible.includes(id) && pictoById(id));
  const g = $('#talkGrid');
  g.innerHTML = ids.length ? ids.map(id=>tileHTML(pictoById(id))).join('')
    : `<div style="grid-column:1/-1;display:grid;place-items:center;color:var(--muted);text-align:center">${T('Aucun picto choisi.<br>Ouvrez les réglages (🔒, 3 secondes).','Geen pictogrammen gekozen.<br>Open de instellingen (🔒, 3 seconden).')}</div>`;
  layoutGrid(g, Math.max(1,ids.length));
}
function applyMode(){
  const single = S.single;
  $$('.home-btn').forEach(b=>b.hidden = !!single);
  if(single){ open(single); } else { renderHome(); show('home'); }
}
function open(id){
  if(id==='talk'){ renderTalk(); show('talk'); }
  else if(GAMES.some(g=>g.id===id)){ show('game'); startGame(id); }
  else { renderHome(); show('home'); }
}

$('#homeGrid').addEventListener('click', e=>{
  const t=e.target.closest('.tile'); if(!t) return;
  audio(); chime(note(7),0.6,0.12);
  open(t.dataset.id);
});
let bigTimer=0;
$('#talkGrid').addEventListener('click', e=>{
  const t=e.target.closest('.tile'); if(!t) return;
  const p = pictoById(t.dataset.id); if(!p) return;
  audio(); speak(p);
  t.classList.add('pressed'); setTimeout(()=>t.classList.remove('pressed'),180);
  if(S.bigView){
    const b=$('#big');
    b.style.setProperty('--c', color(p));
    $('.pic',b).innerHTML = p.img ? `<img alt="" src="${p.img}">` : p.e;
    $('.lbl',b).textContent = label(p);
    b.hidden=false; b.style.animation='none'; void b.offsetWidth; b.style.animation='';
    clearTimeout(bigTimer); bigTimer=setTimeout(()=>{ b.hidden=true; }, 2200);
  }
});
$('#big').addEventListener('click', ()=>{ clearTimeout(bigTimer); $('#big').hidden=true; });

/* ---------------- hold buttons ---------------- */
function holdable(el, ms, done){
  let start=0, raf=0;
  const tick=()=>{ const p=Math.min(1,(performance.now()-start)/ms); el.style.setProperty('--p',p);
    if(p>=1){ reset(); done(); } else raf=requestAnimationFrame(tick); };
  const reset=()=>{ cancelAnimationFrame(raf); start=0; el.style.setProperty('--p',0); };
  el.addEventListener('pointerdown', e=>{ e.preventDefault(); e.stopPropagation(); start=performance.now(); raf=requestAnimationFrame(tick); });
  ['pointerup','pointerleave','pointercancel'].forEach(ev=>el.addEventListener(ev, reset));
  el.addEventListener('click', e=>{ e.preventDefault(); e.stopPropagation(); });
}
function bindHomeButtons(){
  $$('.home-btn').forEach(b=>{
    if(b._bound) return; b._bound=true;
    let start=0, raf=0;
    const done=()=>{ $('#big').hidden=true; renderHome(); show('home'); };
    const tick=()=>{ const p=Math.min(1,(performance.now()-start)/1000); b.style.setProperty('--p',p);
      if(p>=1){ cancelAnimationFrame(raf); b.style.setProperty('--p',0); start=0; done(); } else raf=requestAnimationFrame(tick); };
    b.addEventListener('pointerdown', e=>{ e.stopPropagation(); if(!S.homeHold) return; start=performance.now(); raf=requestAnimationFrame(tick); });
    ['pointerup','pointerleave','pointercancel'].forEach(ev=>b.addEventListener(ev, ()=>{ cancelAnimationFrame(raf); b.style.setProperty('--p',0); start=0; }));
    b.addEventListener('click', e=>{ e.stopPropagation(); if(!S.homeHold) done(); });
  });
}
bindHomeButtons();
$$('.lock').forEach(b=>holdable(b, 3000, openLock));

/* ---------------- parent lock ---------------- */
let lockAnswer=0, typed='';
function openLock(){
  const a=2+Math.floor(Math.random()*8), b=3+Math.floor(Math.random()*7);
  lockAnswer=a+b; typed='';
  $('#lockQ').textContent = `${a} + ${b} = ?`;
  $('#lockA').textContent=''; $('#lockErr').textContent='';
  $('#lockT').textContent=T('Espace parent','Voor ouders'); $('#lockP').textContent=T('Répondez pour ouvrir les réglages.','Los de som op om de instellingen te openen.'); $('#lockCancel').textContent=T('Annuler','Annuleren');
  $('#lockDlg').hidden=false;
}
$('#lockPad').innerHTML = [1,2,3,4,5,6,7,8,9,'⌫',0,'OK'].map(k=>`<button data-k="${k}" class="${k==='OK'?'go':''}">${k}</button>`).join('');
$('#lockPad').addEventListener('click', e=>{
  const k=e.target.closest('button')?.dataset.k; if(k==null) return;
  if(k==='⌫') typed=typed.slice(0,-1);
  else if(k==='OK'){
    if(Number(typed)===lockAnswer){ $('#lockDlg').hidden=true; openSettings(); return; }
    $('#lockErr').textContent=T('Ce n’est pas la bonne réponse.','Dat is niet het juiste antwoord.'); typed='';
  } else if(typed.length<3) typed+=k;
  $('#lockA').textContent=typed;
});
$('#lockCancel').addEventListener('click', ()=>{ $('#lockDlg').hidden=true; });

/* ---------------- settings ---------------- */
let returnTo='home';
function openSettings(){ returnTo=current; if(current==='game') stopGame(); renderSettings(); show('settings'); }
$('#closeSettings').addEventListener('click', ()=>{ if(rec) rec.stop(); save(); applyMode(); wakeLock(); });

function opt(v, cur, txt){ return `<option value="${v}" ${String(v)===String(cur)?'selected':''}>${txt}</option>`; }
function T(fr, nl){ return S.ui==='fr' ? fr : nl; }
function renderSettings(){
  const standalone = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  const items = S.order.map(pictoById).filter(Boolean);
  const only = T('Seulement : ','Alleen: ');
  const singleOpts = [opt('',S.single,T('Non, montrer le menu','Nee, het menu tonen')), opt('talk',S.single,only+label(TALK))]
    .concat(GAMES.map(g=>opt(g.id,S.single,only+label(g)))).join('');
  $('#setTitle').textContent = T('Réglages parent','Instellingen ouders');
  $('#closeSettings').textContent = T('Fermer','Sluiten');
  $('#setBody').innerHTML = `
  <div class="sec"><div class="row"><label for="sUi">Langue des réglages / Taal van de instellingen</label><select id="sUi">${opt('nl',S.ui,'Nederlands')}${opt('fr',S.ui,'Français')}</select></div></div>

  ${standalone ? '' : `<div class="sec"><h2>${T('Installer l’app sur l’iPhone','De app op de iPhone zetten')}</h2>
    <p>${T(`Pour qu’elle marche sans internet : dans <b>Safari</b>, touchez <span class="tag">Partager</span> (le carré avec la flèche), puis <span class="tag">Sur l’écran d’accueil</span>, puis <span class="tag">Ajouter</span>. Ouvrez ensuite l’app depuis sa nouvelle icône.`,
    `Zodat ze zonder internet werkt: tik in <b>Safari</b> op <span class="tag">Deel</span> (het vierkant met de pijl), dan <span class="tag">Zet op beginscherm</span>, dan <span class="tag">Voeg toe</span>. Open de app daarna via het nieuwe icoon.`)}</p></div>`}

  <div class="sec"><h2>${T('Pictos de communication','Pictogrammen')} <span class="count">${S.visible.length} ${T('affichés','zichtbaar')}</span></h2>
    <p class="note">${T('Cochez ceux à montrer. Commencez avec peu de pictos (2 à 4), comme au CAR, puis ajoutez-en petit à petit. Les flèches changent l’ordre.','Vink aan welke getoond worden. Begin met weinig pictogrammen (2 tot 4), zoals in het CAR, en voeg er stap voor stap bij. De pijlen veranderen de volgorde.')}</p>
    <p class="note">${T('🎤 = enregistrer le mot avec votre voix (6 secondes max). Une voix connue (papa, maman) aide souvent plus que la voix de l’iPhone. ▶ = écouter, 🗑 = effacer l’enregistrement.','🎤 = het woord opnemen met je eigen stem (max. 6 seconden). Een bekende stem (papa, mama) helpt vaak meer dan de stem van de iPhone. ▶ = beluisteren, 🗑 = opname wissen.')}</p>
    <p class="note">${T('📷 = remplacer le dessin par une vraie photo (par exemple une photo de vous sur « Papa »).','📷 = de tekening vervangen door een echte foto (bijvoorbeeld een foto van jou bij “Papa”).')}</p>
    <input type="file" id="phPick" accept="image/*" hidden>
    <p class="note count" id="recMsg" aria-live="polite"></p>
    <div class="plist" id="plist">${items.map((p,i)=>`
      <div class="pitem" data-id="${p.id}">
        <input type="checkbox" id="v_${p.id}" ${S.visible.includes(p.id)?'checked':''} aria-label="${esc(p.nl)}">
        <span class="e" style="--c:${color(p)}">${p.img?`<img alt="" src="${p.img}">`:p.e}</span>
        <label class="n" for="v_${p.id}">${esc(S.ui==='fr'?p.fr:p.nl)}<small>${esc(S.ui==='fr'?p.nl:p.fr)}</small></label>
        <span class="ctl">
        <button class="btn small" data-act="rec" aria-label="${T('Enregistrer ma voix','Mijn stem opnemen')}">🎤</button>
        ${p.id.startsWith('c')?'':`<button class="btn small" data-act="photo" aria-label="${T('Mettre une photo','Foto kiezen')}">📷</button>`}
        ${S.photos[p.id]?`<button class="btn small del" data-act="unphoto" aria-label="${T('Enlever la photo','Foto weghalen')}">🖼✕</button>`:''}
        ${recIds.has(p.id)?`<button class="btn small" data-act="play" aria-label="${T('Écouter','Beluisteren')}">▶</button><button class="btn small del" data-act="delrec" aria-label="${T('Effacer l’enregistrement','Opname wissen')}">🗑</button>`:''}
        <button class="btn small" data-act="up" aria-label="↑" ${i===0?'disabled':''}>↑</button>
        <button class="btn small" data-act="down" aria-label="↓" ${i===items.length-1?'disabled':''}>↓</button>
        ${p.img?`<button class="btn small del" data-act="del" aria-label="${T('Supprimer','Verwijderen')}">✕</button>`:''}
        </span>
      </div>`).join('')}</div>
  </div>

  <div class="sec"><h2>${T('Ajouter un picto avec une photo','Een pictogram met een foto toevoegen')}</h2>
    <p class="note">${T('Neo savait choisir entre des photos. Une photo de sa gourde, de sa compote ou de maman marche souvent mieux qu’un dessin.','Neo kon kiezen tussen foto’s. Een foto van zijn drinkbus, zijn appelmoes of mama werkt vaak beter dan een tekening.')}</p>
    <div class="row"><input type="file" id="ph" accept="image/*"></div>
    <div class="row" id="famChips">${[['Papa','Papa'],['Mama','Maman'],['Broer','Frère'],['Zus','Sœur'],['Oma','Mamie'],['Opa','Papy'],['Juf','Institutrice']].map(([n,f])=>`<button class="btn small" data-fam="${n}|${f}">${S.ui==='fr'?f:n}</button>`).join('')}</div>
    <p class="note">${T('Pour la famille : touchez un nom ci-dessus puis remplacez-le par le prénom (ex. le prénom de sa sœur).','Voor de familie: tik op een naam hierboven en vervang die eventueel door de voornaam (bv. de naam van zijn zus).')}</p>
    <div class="row"><label for="phNl">${T('Mot en néerlandais','Woord in het Nederlands')}</label><input type="text" id="phNl" placeholder="bv. Mijn drinkbus"></div>
    <div class="row"><label for="phFr">${T('Mot en français (facultatif)','Woord in het Frans (niet verplicht)')}</label><input type="text" id="phFr" placeholder="ex. Ma gourde"></div>
    <div class="row"><label for="phC">${T('Couleur','Kleur')}</label><select id="phC">
      ${opt('need','',T('Orange (besoins)','Oranje (behoeften)'))}${opt('food','',T('Jaune (nourriture)','Geel (eten)'))}${opt('social','',T('Rose (personnes)','Roze (personen)'))}${opt('feel','',T('Bleu (émotions)','Blauw (gevoelens)'))}${opt('act','',T('Vert (actions)','Groen (acties)'))}${opt('place','',T('Violet (lieux)','Paars (plaatsen)'))}${opt('stop','',T('Rouge (stop)','Rood (stop)'))}</select></div>
    <div class="row"><button class="btn primary" id="phAdd">${T('Ajouter ce picto','Pictogram toevoegen')}</button><span id="phMsg" class="note"></span></div>
  </div>

  <div class="sec"><h2>${T('Voix et textes pour Neo','Stem en teksten voor Neo')}</h2>
    <div class="row"><label for="sLang">${T('Langue des pictos et de la voix','Taal van de pictogrammen en de stem')}</label><select id="sLang">${opt('nl',S.lang,'Nederlands')}${opt('fr',S.lang,'Français')}${opt('both',S.lang,T('Les deux (néerlandais puis français)','Beide (Nederlands, dan Frans)'))}</select></div>
    <div class="row"><label for="sVoice">${T('Dire le mot à voix haute','Het woord hardop zeggen')}</label><input type="checkbox" id="sVoice" ${S.voice?'checked':''}></div>
    <div class="row"><label for="sRate">${T('Vitesse','Snelheid')}</label><input type="range" id="sRate" min="0.5" max="1.2" step="0.05" value="${S.rate}"></div>
    <div class="row"><label for="sBig">${T('Montrer le picto en grand après un appui','Het pictogram groot tonen na een tik')}</label><input type="checkbox" id="sBig" ${S.bigView?'checked':''}></div>
    <div class="row"><button class="btn" id="sTest">${T('Essayer la voix','Stem testen')}</button><span class="note" id="voiceInfo"></span></div>
    <p class="note">${T('Pas de son ? 1) Le bouton silencieux sur le côté de l’iPhone ne doit pas montrer d’orange. 2) Montez le volume pendant que l’app est ouverte. 3) Réglages > Accessibilité > Contenu énoncé > Voix > Nederlands : téléchargez une voix.','Geen geluid? 1) De stil-knop aan de zijkant van de iPhone mag geen oranje tonen. 2) Zet het volume hoger terwijl de app open is. 3) Instellingen > Toegankelijkheid > Gesproken materiaal > Stemmen > Nederlands: download een stem.')}</p>
  </div>

  <div class="sec"><h2>${T('Sons des jeux','Geluiden van de spelletjes')}</h2>
    <div class="row"><label for="sSound">${T('Sons doux','Zachte geluiden')}</label><input type="checkbox" id="sSound" ${S.sound?'checked':''}></div>
    <div class="row"><label for="sVol">${T('Volume','Volume')}</label><input type="range" id="sVol" min="0" max="1" step="0.05" value="${S.volume}"></div>
    <p class="note">${T('Si on n’entend rien : vérifiez le bouton « silencieux » sur le côté de l’iPhone et le volume.','Hoor je niets? Controleer de stil-knop aan de zijkant van de iPhone en het volume.')}</p>
  </div>

  <div class="sec"><h2>${T('Menu et jeux','Menu en spelletjes')}</h2>
    <div class="row"><label for="g_talk">${TALK.e} ${label(TALK)}</label><input type="checkbox" id="g_talk" ${S.games.talk?'checked':''}></div>
    ${GAMES.map(g=>`<div class="row"><label for="g_${g.id}">${g.e} ${label(g)}</label><input type="checkbox" id="g_${g.id}" ${S.games[g.id]?'checked':''}></div>`).join('')}
    <div class="row"><label for="sLevel">🧩 ${T('Encastrer : difficulté','Puzzel: moeilijkheid')}</label><select id="sLevel">${opt(1,S.puzzleLevel,T('1 pièce','1 stuk'))}${opt(2,S.puzzleLevel,T('2 ou 3 pièces','2 of 3 stukken'))}</select></div>
  </div>

  <div class="sec"><h2>${T('Sécurité dans l’app','Veiligheid in de app')}</h2>
    <div class="row"><label for="sSingle">${T('Rester sur un seul écran (le bouton 🏠 disparaît)','Op één scherm blijven (de 🏠-knop verdwijnt)')}</label><select id="sSingle">${singleOpts}</select></div>
    <div class="row"><label for="sHold">${T('Bouton 🏠 : appuyer 1 seconde (évite les sorties par accident)','🏠-knop: 1 seconde indrukken (voorkomt per ongeluk verlaten)')}</label><input type="checkbox" id="sHold" ${S.homeHold?'checked':''}></div>
    <div class="row"><label for="sWake">${T('Garder l’écran allumé pendant le jeu','Scherm aan laten tijdens het spelen')}</label><input type="checkbox" id="sWake" ${S.wake?'checked':''}></div>
    <p class="note">${T('Le cadenas 🔒 s’ouvre en appuyant 3 secondes, puis en répondant à une petite addition.','Het slot 🔒 opent door 3 seconden in te drukken en daarna een kleine optelsom op te lossen.')}</p>
  </div>

  <div class="sec"><h2>${T('Empêcher Neo de quitter l’app : l’Accès guidé','Voorkomen dat Neo de app verlaat: Begeleide toegang')}</h2>
    <p>${T('Une app web ne peut pas bloquer l’iPhone toute seule. Mais l’iPhone a un outil gratuit, déjà installé : l’<b>Accès guidé</b>. Il bloque l’iPhone sur une seule app.','Een web-app kan de iPhone niet zelf vergrendelen. Maar de iPhone heeft een gratis, ingebouwde functie: <b>Begeleide toegang</b>. Die houdt de iPhone op één app.')}</p>
    <p><b>${T('À faire une seule fois :','Eén keer instellen:')}</b></p>
    <ol>${T(`
      <li>Ouvrez <b>Réglages</b> ⚙️, puis <b>Accessibilité</b>.</li>
      <li>Tout en bas, touchez <b>Accès guidé</b> et activez-le.</li>
      <li>Touchez <b>Réglages des codes</b>, puis <b>Définir le code de l’accès guidé</b>. Choisissez un code que Neo ne connaît pas. Vous pouvez aussi activer Face ID.</li>`,`
      <li>Open <b>Instellingen</b> ⚙️, dan <b>Toegankelijkheid</b>.</li>
      <li>Helemaal onderaan: tik op <b>Begeleide toegang</b> en zet het aan.</li>
      <li>Tik op <b>Toegangscode-instellingen</b>, dan <b>Stel toegangscode in</b>. Kies een code die Neo niet kent. Je kunt ook Face ID aanzetten.</li>`)}
    </ol>
    <p><b>${T('À chaque trajet :','Bij elke rit:')}</b></p>
    <ol>${T(`
      <li>Ouvrez cette app.</li>
      <li>Appuyez <b>3 fois vite</b> sur le bouton sur le côté de l’iPhone (ou le bouton rond en bas sur les anciens iPhone).</li>
      <li>Touchez <b>Options</b> en bas à gauche et désactivez <b>Boutons latéraux</b> si vous voulez. Touchez <b>OK</b>.</li>
      <li>Touchez <b>Démarrer</b> en haut à droite. L’iPhone est bloqué sur l’app.</li>`,`
      <li>Open deze app.</li>
      <li>Druk <b>3 keer snel</b> op de zijknop van de iPhone (of op de ronde knop onderaan bij oudere iPhones).</li>
      <li>Tik linksonder op <b>Opties</b> en zet <b>Zijknop</b> uit als je wilt. Tik op <b>Gereed</b>.</li>
      <li>Tik rechtsboven op <b>Start</b>. De iPhone blijft nu in de app.</li>`)}
    </ol>
    <p>${T('<b>Pour arrêter :</b> appuyez 3 fois vite sur le bouton du côté, tapez votre code (ou Face ID), puis touchez <b>Fin</b> en haut à gauche.','<b>Stoppen:</b> druk 3 keer snel op de zijknop, typ je code (of Face ID) en tik linksboven op <b>Stop</b>.')}</p>
  </div>

  <div class="sec"><h2>${T('À savoir','Goed om te weten')}</h2>
    <p class="note">${T('Les réglages et les photos restent seulement sur cet iPhone. Rien n’est envoyé sur internet. Si vous supprimez l’icône de l’app, les photos ajoutées sont perdues.','Instellingen en foto’s blijven alleen op deze iPhone. Er wordt niets naar het internet gestuurd. Als je het icoon van de app verwijdert, zijn de toegevoegde foto’s weg.')}</p>
    <div class="row"><button class="btn" id="sReset">${T('Remettre les réglages de départ','Standaardinstellingen terugzetten')}</button><span id="resetMsg" class="note"></span></div>
  </div>`;
}

$('#setBody').addEventListener('change', e=>{
  const t=e.target, id=t.id;
  if(id==='phPick'){ setPictoPhoto(t.files[0]); return; }
  if(id.startsWith('v_')){
    const pid=id.slice(2);
    S.visible = S.visible.filter(x=>x!==pid); if(t.checked) S.visible.push(pid);
    const c=$('.count'); if(c) c.textContent = S.visible.length+' affichés';
  }
  else if(id.startsWith('g_')) S.games[id.slice(2)] = t.checked;
  else if(id==='sVoice') S.voice=t.checked;
  else if(id==='sLang'){ S.lang=t.value; save(); renderSettings(); return; }
  else if(id==='sUi'){ S.ui=t.value; save(); renderSettings(); return; }
  else if(id==='sRate') S.rate=Number(t.value);
  else if(id==='sBig') S.bigView=t.checked;
  else if(id==='sSound') S.sound=t.checked;
  else if(id==='sVol'){ S.volume=Number(t.value); audio(); chime(note(7),0.8,0.2); }
  else if(id==='sLevel') S.puzzleLevel=Number(t.value);
  else if(id==='sSingle') S.single=t.value;
  else if(id==='sHold') S.homeHold=t.checked;
  else if(id==='sWake') S.wake=t.checked;
  save();
});
$('#setBody').addEventListener('click', e=>{
  const b=e.target.closest('button'); if(!b) return;
  if(b.id==='sTest'){ audio(); speak({fr:'Bonjour Neo', nl:'Hallo Neo'});
    const vs=('speechSynthesis' in window)?speechSynthesis.getVoices():[]; const l=S.lang==='fr'?'fr':'nl'; const v=pickVoice(l);
    const m=$('#voiceInfo'); if(m) m.textContent = !('speechSynthesis' in window) ? T('Cet appareil n’a pas de voix de synthèse.','Dit toestel heeft geen spraakstem.')
      : T(`Voix trouvées : ${vs.length}. Voix utilisée : ${v?v.name+' ('+v.lang+')':'par défaut'}.`, `Stemmen gevonden: ${vs.length}. Gebruikte stem: ${v?v.name+' ('+v.lang+')':'standaard'}.`);
    return; }
  if(b.id==='phAdd'){ addPhoto(); return; }
  if(b.dataset.fam){ const [n,f]=b.dataset.fam.split('|'); $('#phNl').value=n; $('#phFr').value=f; $('#phC').value='social'; return; }
  if(b.id==='sReset'){
    if(b.dataset.armed){ const keepCustom=S.custom, keepPhotos=S.photos; S=JSON.parse(JSON.stringify(DEFAULTS)); S.custom=keepCustom; S.photos=keepPhotos; S.order=S.order.concat(keepCustom.map(c=>c.id)); save(); renderSettings(); $('#resetMsg').textContent=T('Réglages remis à zéro (photos gardées).','Instellingen teruggezet (foto’s bewaard).'); }
    else { b.dataset.armed='1'; b.textContent=T('Touchez encore pour confirmer','Tik nog eens om te bevestigen'); }
    return;
  }
  const item=b.closest('.pitem'); if(!item) return;
  const pid=item.dataset.id, i=S.order.indexOf(pid), act=b.dataset.act;
  if(act==='rec'){ startRec(pid,b); return; }
  if(rec) return;
  if(act==='play'){ audio(); playRec(pid); return; }
  if(act==='photo'){ photoTarget=pid; const inp=$('#phPick'); inp.value=''; inp.click(); return; }
  if(act==='unphoto'){ delete S.photos[pid]; save(); renderSettings(); const a=$(`.pitem[data-id="${pid}"]`); if(a) a.scrollIntoView({block:'nearest'}); return; }
  if(act==='delrec'){ REC.del(pid).catch(()=>{}); recIds.delete(pid); renderSettings(); const a=$(`.pitem[data-id="${pid}"]`); if(a) a.scrollIntoView({block:'nearest'}); return; }
  if(act==='up' && i>0){ [S.order[i-1],S.order[i]]=[S.order[i],S.order[i-1]]; }
  else if(act==='down' && i<S.order.length-1){ [S.order[i+1],S.order[i]]=[S.order[i],S.order[i+1]]; }
  else if(act==='del'){
    if(!b.dataset.armed){ b.dataset.armed='1'; b.textContent=T('Sûr ?','Zeker?'); b.style.width='auto'; return; }
    REC.del(pid).catch(()=>{}); recIds.delete(pid); S.custom=S.custom.filter(c=>c.id!==pid); S.order=S.order.filter(x=>x!==pid); S.visible=S.visible.filter(x=>x!==pid);
  }
  save(); renderSettings();
  const again=$(`.pitem[data-id="${pid}"]`); if(again) again.scrollIntoView({block:'nearest'});
});
// square photo, slightly biased to the top so faces stay in frame
function resizePhoto(file){
  return new Promise((res,rej)=>{
    const url=URL.createObjectURL(file), img=new Image();
    img.onload=()=>{
      const side=Math.min(img.width,img.height), sx=(img.width-side)/2, sy=(img.height-side)*0.25, m=Math.min(400,side);
      const cv=document.createElement('canvas'); cv.width=cv.height=m;
      const cx=cv.getContext('2d'); cx.fillStyle='#fff'; cx.fillRect(0,0,m,m); cx.drawImage(img,sx,sy,side,side,0,0,m,m);
      URL.revokeObjectURL(url); res(cv.toDataURL('image/jpeg',0.82));
    };
    img.onerror=()=>{ URL.revokeObjectURL(url); rej(); };
    img.src=url;
  });
}
const noRoom=()=>T('Plus de place pour cette photo. Supprimez une autre photo.','Geen plaats meer voor deze foto. Verwijder eerst een andere foto.');
const badPhoto=()=>T('Cette photo ne peut pas être lue. Essayez-en une autre.','Deze foto kan niet gelezen worden. Probeer een andere.');
function addPhoto(){
  const f=$('#ph').files[0], nl=$('#phNl').value.trim(), fr=$('#phFr').value.trim() || nl, msg=$('#phMsg');
  if(!f){ msg.textContent=T('Choisissez d’abord une photo.','Kies eerst een foto.'); return; }
  if(!nl){ msg.textContent=T('Écrivez le mot en néerlandais.','Schrijf het woord in het Nederlands.'); return; }
  msg.textContent='…';
  resizePhoto(f).then(img=>{
    const p={id:'c'+Date.now(), img, fr, nl, c:$('#phC').value};
    S.custom.push(p); S.order.unshift(p.id); S.visible.push(p.id);
    if(!save()){ S.custom.pop(); S.order.shift(); S.visible.pop(); msg.textContent=noRoom(); return; }
    renderSettings(); $('#phMsg').textContent=T('Picto ajouté ✓ Il est en haut de la liste. Touchez 🎤 pour enregistrer le prénom avec votre voix.','Pictogram toegevoegd ✓ Het staat bovenaan de lijst. Tik op 🎤 om de naam met je eigen stem op te nemen.');
  }).catch(()=>{ msg.textContent=badPhoto(); });
}
let photoTarget=null;
function setPictoPhoto(file){
  const pid=photoTarget; photoTarget=null; if(!file||!pid) return;
  recMsg('…');
  resizePhoto(file).then(img=>{
    const old=S.photos[pid]; S.photos[pid]=img; const wasVisible=S.visible.includes(pid); if(!wasVisible) S.visible.push(pid);
    if(!save()){ if(old) S.photos[pid]=old; else delete S.photos[pid]; if(!wasVisible) S.visible.pop(); recMsg(noRoom()); return; }
    renderSettings(); recMsg(T('Photo mise ✓','Foto ingesteld ✓')); const a=$(`.pitem[data-id="${pid}"]`); if(a) a.scrollIntoView({block:'nearest'});
  }).catch(()=>recMsg(badPhoto()));
}

/* ---------------- recorder ---------------- */
let rec=null;
function recMime(){ const c=['audio/mp4','audio/aac','audio/webm;codecs=opus','audio/webm']; for(const m of c){ try{ if(window.MediaRecorder && MediaRecorder.isTypeSupported(m)) return m; }catch(e){} } return ''; }
function recMsg(t){ const m=$('#recMsg'); if(m) m.textContent=t; }
async function startRec(pid, btn){
  if(rec){ rec.stop(); return; }
  if(!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder){ recMsg(T('Le micro n’est pas disponible ici. Il marche dans l’app installée sur l’iPhone.','De microfoon is hier niet beschikbaar. Hij werkt in de geïnstalleerde app op de iPhone.')); return; }
  let stream;
  try{
    try{ if(navigator.audioSession) navigator.audioSession.type='play-and-record'; }catch(e){}
    stream=await navigator.mediaDevices.getUserMedia({audio:true});
  }catch(e){ recMsg(T('Pas d’accès au micro. Autorisez le micro pour Safari dans Réglages > Safari > Micro.','Geen toegang tot de microfoon. Sta de microfoon toe via Instellingen > Safari > Microfoon.')); return; }
  const mime=recMime(); const chunks=[];
  try{ rec=new MediaRecorder(stream, mime?{mimeType:mime}:undefined); }catch(e){ stream.getTracks().forEach(t=>t.stop()); recMsg('MediaRecorder ✕'); return; }
  rec.ondataavailable=e=>{ if(e.data && e.data.size) chunks.push(e.data); };
  rec.onstop=async()=>{
    stream.getTracks().forEach(t=>t.stop()); clearTimeout(rec._t); const type=rec.mimeType||mime||'audio/mp4'; rec=null;
    try{ if(navigator.audioSession) navigator.audioSession.type='playback'; }catch(e){}
    if(!chunks.length){ renderSettings(); return; }
    const data=await new Blob(chunks,{type}).arrayBuffer();
    try{ await REC.set(pid,{data,type}); recIds.add(pid); renderSettings(); recMsg(T('Enregistré ✓ Touchez ▶ pour écouter.','Opgenomen ✓ Tik op ▶ om te luisteren.')); }
    catch(e){ renderSettings(); recMsg(T('Impossible d’enregistrer : plus de place ?','Opslaan lukt niet: geen plaats meer?')); }
    const again=$(`.pitem[data-id="${pid}"]`); if(again) again.scrollIntoView({block:'nearest'});
  };
  stopVoice(); rec.start(); btn.textContent='■'; btn.classList.add('recording');
  recMsg(T('Parlez maintenant… touchez ■ pour arrêter.','Spreek nu… tik op ■ om te stoppen.'));
  rec._t=setTimeout(()=>{ if(rec && rec.state==='recording') rec.stop(); }, 6000);
}

/* ---------------- wake lock ---------------- */
let wl=null;
async function wakeLock(){
  try{
    if(S.wake && 'wakeLock' in navigator && document.visibilityState==='visible'){ if(!wl) { wl=await navigator.wakeLock.request('screen'); wl.addEventListener('release',()=>{wl=null;}); } }
    else if(wl){ await wl.release(); wl=null; }
  }catch(e){ wl=null; }
}
document.addEventListener('visibilitychange', ()=>{ if(document.visibilityState==='visible') wakeLock(); });

/* ---------------- games engine ---------------- */
const cv=$('#cv'); const ctx=cv.getContext('2d');
let W=0,H=0,DPR=1,game=null,raf=0,last=0;
function resize(){
  DPR=Math.min(2, window.devicePixelRatio||1); W=innerWidth; H=innerHeight;
  cv.width=Math.round(W*DPR); cv.height=Math.round(H*DPR); ctx.setTransform(DPR,0,0,DPR,0,0);
  if(game && game.resize) game.resize();
}
function startGame(id){
  stopGame(); resize(); audio();
  game = MAKERS[id](); last=performance.now();
  const loop=t=>{ const dt=Math.min(0.05,(t-last)/1000); last=t; game.update(dt,t/1000); game.draw(t/1000); raf=requestAnimationFrame(loop); };
  raf=requestAnimationFrame(loop); wakeLock();
}
function stopGame(){ cancelAnimationFrame(raf); if(game && game.stop) game.stop(); game=null; }
const pts=new Map();
cv.addEventListener('pointerdown', e=>{ audio(); const p={x:e.clientX,y:e.clientY,vx:0,vy:0,t:performance.now()}; pts.set(e.pointerId,p); try{cv.setPointerCapture(e.pointerId);}catch(_){} if(game&&game.down) game.down(p,e.pointerId); });
cv.addEventListener('pointermove', e=>{ const p=pts.get(e.pointerId); if(!p) return; const now=performance.now(), dt=Math.max(1,now-p.t);
  p.vx=(e.clientX-p.x)/dt*16; p.vy=(e.clientY-p.y)/dt*16; p.x=e.clientX; p.y=e.clientY; p.t=now; if(game&&game.move) game.move(p,e.pointerId); });
const up=e=>{ const p=pts.get(e.pointerId); if(p && game && game.up) game.up(p,e.pointerId); pts.delete(e.pointerId); };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
const rnd=(a,b)=>a+Math.random()*(b-a);

/* -- Lumières: touch to make glowing lights and chimes -- */
function makeLumieres(){
  let parts=[], orbs=[], hue=rnd(0,360), lastNote=0;
  for(let i=0;i<7;i++) orbs.push({x:rnd(0,W),y:rnd(0,H),vx:rnd(-12,12),vy:rnd(-12,12),r:rnd(40,90),h:rnd(180,320)});
  ctx.fillStyle='#050816'; ctx.fillRect(0,0,W,H);
  const burst=(x,y,n,sp)=>{ for(let i=0;i<n;i++){ const a=rnd(0,Math.PI*2), s=rnd(20,sp); parts.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,r:rnd(6,18),h:hue+rnd(-25,25),life:1,decay:rnd(0.35,0.7)}); } };
  const tone=(x,y)=>{ const i=Math.round((1-y/H)*12)+3; chime(note(i), 2.2, 0.2); };
  return {
    down(p){ hue=(hue+40)%360; burst(p.x,p.y,26,220); tone(p.x,p.y); },
    move(p){ hue=(hue+1.5)%360; burst(p.x,p.y,3,60); const now=performance.now(); if(now-lastNote>200 && Math.hypot(p.vx,p.vy)>4){ lastNote=now; tone(p.x,p.y); } },
    update(dt){
      orbs.forEach(o=>{ o.x+=o.vx*dt; o.y+=o.vy*dt; if(o.x<-100)o.x=W+100; if(o.x>W+100)o.x=-100; if(o.y<-100)o.y=H+100; if(o.y>H+100)o.y=-100; o.h+=dt*6; });
      parts.forEach(q=>{ q.x+=q.vx*dt; q.y+=q.vy*dt; q.vx*=0.97; q.vy*=0.97; q.life-=q.decay*dt; });
      parts=parts.filter(q=>q.life>0); if(parts.length>700) parts.splice(0,parts.length-700);
    },
    draw(){
      ctx.globalCompositeOperation='source-over'; ctx.fillStyle='rgba(5,8,22,0.16)'; ctx.fillRect(0,0,W,H);
      ctx.globalCompositeOperation='lighter';
      orbs.forEach(o=>{ const g=ctx.createRadialGradient(o.x,o.y,0,o.x,o.y,o.r); g.addColorStop(0,`hsla(${o.h},80%,60%,0.10)`); g.addColorStop(1,'hsla(0,0%,0%,0)'); ctx.fillStyle=g; ctx.beginPath(); ctx.arc(o.x,o.y,o.r,0,7); ctx.fill(); });
      parts.forEach(q=>{ const r=q.r*(0.5+q.life); const g=ctx.createRadialGradient(q.x,q.y,0,q.x,q.y,r); g.addColorStop(0,`hsla(${q.h},100%,75%,${q.life})`); g.addColorStop(1,`hsla(${q.h},100%,50%,0)`); ctx.fillStyle=g; ctx.beginPath(); ctx.arc(q.x,q.y,r,0,7); ctx.fill(); });
      ctx.globalCompositeOperation='source-over';
    }
  };
}

/* -- Ballons: balloons float up, touch to pop -- */
function makeBallons(){
  let balls=[], parts=[], spawn=0;
  const add=(y)=>{ const r=Math.max(38,Math.min(W,H)*rnd(0.09,0.13)); balls.push({x:rnd(r,W-r),y:y??H+r*1.5,r,h:[0,28,50,140,200,280,320][Math.floor(rnd(0,7))],vy:rnd(28,48),ph:rnd(0,6)}); };
  for(let i=0;i<4;i++) add(rnd(H*0.3,H));
  const popAt=(b)=>{ for(let i=0;i<30;i++){ const a=rnd(0,7), s=rnd(60,280); parts.push({x:b.x,y:b.y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,h:b.h+rnd(-20,40),life:1,s:rnd(4,9)}); }
    puff(1600,0.1,0.4); chime(note(Math.round(b.h/40)+5),1.2,0.18); };
  return {
    down(p){ for(let i=balls.length-1;i>=0;i--){ const b=balls[i]; if(Math.hypot(p.x-b.x,(p.y-b.y)*0.9)<b.r*1.35){ popAt(b); balls.splice(i,1); return; } } chime(note(2),0.5,0.06); },
    update(dt,t){
      spawn-=dt; if(spawn<=0 && balls.length<8){ add(); spawn=rnd(0.9,1.8); }
      balls.forEach(b=>{ b.y-=b.vy*dt; b.x+=Math.sin(t*0.9+b.ph)*12*dt; });
      balls=balls.filter(b=>b.y>-b.r*3);
      parts.forEach(q=>{ q.x+=q.vx*dt; q.y+=q.vy*dt; q.vy+=260*dt; q.vx*=0.98; q.life-=dt*0.9; }); parts=parts.filter(q=>q.life>0);
    },
    draw(t){
      const g=ctx.createLinearGradient(0,0,0,H); g.addColorStop(0,'#16306b'); g.addColorStop(1,'#3a6fb0'); ctx.fillStyle=g; ctx.fillRect(0,0,W,H);
      ctx.fillStyle='rgba(255,255,255,0.10)'; for(let i=0;i<4;i++){ const cx=((t*8+i*W/3)%(W+300))-150, cy=H*(0.18+i*0.18); ctx.beginPath(); ctx.ellipse(cx,cy,110,34,0,0,7); ctx.ellipse(cx+60,cy-14,70,30,0,0,7); ctx.fill(); }
      balls.forEach(b=>{
        ctx.strokeStyle='rgba(255,255,255,0.55)'; ctx.lineWidth=2; ctx.beginPath(); ctx.moveTo(b.x,b.y+b.r*1.15);
        ctx.quadraticCurveTo(b.x+Math.sin(t*2+b.ph)*12,b.y+b.r*1.8,b.x,b.y+b.r*2.6); ctx.stroke();
        ctx.fillStyle=`hsl(${b.h},75%,52%)`; ctx.beginPath(); ctx.moveTo(b.x-6,b.y+b.r*1.18); ctx.lineTo(b.x+6,b.y+b.r*1.18); ctx.lineTo(b.x,b.y+b.r*1.05); ctx.fill();
        const gg=ctx.createRadialGradient(b.x-b.r*0.35,b.y-b.r*0.45,b.r*0.1,b.x,b.y,b.r*1.2); gg.addColorStop(0,`hsl(${b.h},90%,78%)`); gg.addColorStop(1,`hsl(${b.h},75%,45%)`);
        ctx.fillStyle=gg; ctx.beginPath(); ctx.ellipse(b.x,b.y,b.r,b.r*1.15,0,0,7); ctx.fill();
        ctx.fillStyle='rgba(255,255,255,0.45)'; ctx.beginPath(); ctx.ellipse(b.x-b.r*0.38,b.y-b.r*0.45,b.r*0.14,b.r*0.24,-0.5,0,7); ctx.fill();
      });
      parts.forEach(q=>{ ctx.fillStyle=`hsla(${q.h},90%,65%,${q.life})`; ctx.fillRect(q.x,q.y,q.s,q.s); });
    }
  };
}

/* -- Calme: slow breathing light, touches make soft ripples -- */
function makeCalme(){
  let ripples=[], bubbles=[];
  for(let i=0;i<18;i++) bubbles.push({x:rnd(0,W),y:rnd(0,H),r:rnd(4,14),v:rnd(8,22),ph:rnd(0,6)});
  return {
    down(p){ ripples.push({x:p.x,y:p.y,r:10,life:1}); chime(note(Math.floor(rnd(0,8))),3,0.16); },
    move(p){ if(Math.random()<0.08){ ripples.push({x:p.x,y:p.y,r:6,life:0.7}); } },
    update(dt){
      ripples.forEach(r=>{ r.r+=70*dt; r.life-=dt*0.35; }); ripples=ripples.filter(r=>r.life>0);
      bubbles.forEach(b=>{ b.y-=b.v*dt; if(b.y<-20){ b.y=H+20; b.x=rnd(0,W); } });
    },
    draw(t){
      const hue=(200+Math.sin(t/20)*40), br=0.5+0.5*Math.sin(t*Math.PI*2/8 - Math.PI/2);
      const g=ctx.createLinearGradient(0,0,0,H); g.addColorStop(0,`hsl(${hue+20},45%,10%)`); g.addColorStop(1,`hsl(${hue},50%,18%)`); ctx.fillStyle=g; ctx.fillRect(0,0,W,H);
      const R=Math.min(W,H)*(0.22+0.12*br), cx=W/2, cy=H/2;
      const gl=ctx.createRadialGradient(cx,cy,R*0.2,cx,cy,R*1.9); gl.addColorStop(0,`hsla(${hue+30},80%,75%,0.95)`); gl.addColorStop(0.45,`hsla(${hue+10},70%,55%,0.35)`); gl.addColorStop(1,'hsla(0,0%,0%,0)');
      ctx.fillStyle=gl; ctx.beginPath(); ctx.arc(cx,cy,R*1.9,0,7); ctx.fill();
      ctx.fillStyle=`hsla(${hue+40},90%,88%,0.9)`; ctx.beginPath(); ctx.arc(cx,cy,R*0.55,0,7); ctx.fill();
      bubbles.forEach(b=>{ ctx.strokeStyle='rgba(220,240,255,0.35)'; ctx.lineWidth=1.5; ctx.beginPath(); ctx.arc(b.x+Math.sin(t+b.ph)*6,b.y,b.r,0,7); ctx.stroke(); });
      ripples.forEach(r=>{ ctx.strokeStyle=`hsla(${hue+60},90%,85%,${r.life*0.8})`; ctx.lineWidth=4*r.life+1; ctx.beginPath(); ctx.arc(r.x,r.y,r.r,0,7); ctx.stroke(); });
    }
  };
}

/* -- Vent: swipe to blow wind through grass and leaves -- */
function makeVent(){
  let blades=[], leaves=[], gusts=[], wind=null, wgain=null, level=0;
  const build=()=>{ blades=[]; const n=Math.ceil(W/9); for(let i=0;i<n;i++) blades.push({x:i*9+rnd(-3,3),len:rnd(H*0.12,H*0.3),a:0,v:0,h:rnd(95,140),l:rnd(30,48)}); };
  build();
  for(let i=0;i<26;i++) leaves.push({x:rnd(0,W),y:rnd(0,H*0.8),vx:0,vy:0,r:rnd(8,15),rot:rnd(0,7),vr:0,h:[20,35,48,95,330][Math.floor(rnd(0,5))]});
  const startWind=()=>{ const a=audio(); if(!a||wind) return; wind=a.createBufferSource(); wind.buffer=noiseBuf; wind.loop=true; const f=a.createBiquadFilter(); f.type='bandpass'; f.frequency.value=700; f.Q.value=0.6; wgain=a.createGain(); wgain.gain.value=0; wind.connect(f); f.connect(wgain); wgain.connect(master); wind.start(); };
  return {
    resize: build,
    down(p){ startWind(); gusts.push({x:p.x,y:p.y,vx:0,vy:0,life:0.6}); },
    move(p){ gusts.push({x:p.x,y:p.y,vx:p.vx,vy:p.vy,life:1}); if(gusts.length>60) gusts.shift(); level=Math.min(1, level+Math.hypot(p.vx,p.vy)*0.01); },
    update(dt,t){
      gusts.forEach(g=>g.life-=dt*1.4); gusts=gusts.filter(g=>g.life>0);
      const breeze=Math.sin(t*0.7)*0.6+Math.sin(t*1.9)*0.25;
      blades.forEach(b=>{
        let f=breeze*0.6; for(const g of gusts){ const d=Math.hypot(g.x-b.x,(g.y-(H-b.len*0.6))*0.6); if(d<160) f+=g.vx*0.35*(1-d/160)*g.life; }
        b.v+=(-14*b.a + f*1.2)*dt; b.v*=0.92; b.a+=b.v*dt*6; b.a=Math.max(-1.2,Math.min(1.2,b.a));
      });
      leaves.forEach(l=>{
        for(const g of gusts){ const d=Math.hypot(g.x-l.x,g.y-l.y); if(d<170){ const k=(1-d/170)*g.life; l.vx+=g.vx*k*4*dt*10; l.vy+=g.vy*k*4*dt*10 - 30*k*dt; l.vr+=g.vx*k*0.02; } }
        l.vx+=breeze*6*dt; l.vy+=18*dt; l.vx*=0.985; l.vy*=0.985; l.vr*=0.97; l.x+=l.vx*dt; l.y+=l.vy*dt; l.rot+=l.vr*dt*4+Math.sin(t+l.r)*0.01;
        if(l.y>H-30){ l.y=H-30; l.vy*=-0.2; l.vx*=0.9; } if(l.y<-40) l.y=H*0.2;
        if(l.x<-40) l.x=W+30; if(l.x>W+40) l.x=-30;
      });
      level*=Math.pow(0.25,dt);
      if(wgain && AC) wgain.gain.setTargetAtTime(S.sound? level*0.55 : 0, AC.currentTime, 0.12);
    },
    draw(t){
      const g=ctx.createLinearGradient(0,0,0,H); g.addColorStop(0,'#8fc7ef'); g.addColorStop(0.7,'#cfe9f6'); g.addColorStop(1,'#e9f3d6'); ctx.fillStyle=g; ctx.fillRect(0,0,W,H);
      ctx.fillStyle='rgba(255,236,170,0.9)'; ctx.beginPath(); ctx.arc(W*0.82,H*0.14,Math.min(W,H)*0.08,0,7); ctx.fill();
      blades.forEach(b=>{ const bx=b.x, by=H+4, tipx=bx+Math.sin(b.a)*b.len, tipy=by-Math.cos(b.a)*b.len;
        ctx.strokeStyle=`hsl(${b.h},55%,${b.l}%)`; ctx.lineWidth=5; ctx.lineCap='round'; ctx.beginPath(); ctx.moveTo(bx,by);
        ctx.quadraticCurveTo(bx+Math.sin(b.a*0.4)*b.len*0.5, by-b.len*0.55, tipx, tipy); ctx.stroke(); });
      leaves.forEach(l=>{ ctx.save(); ctx.translate(l.x,l.y); ctx.rotate(l.rot); ctx.fillStyle=`hsl(${l.h},70%,52%)`;
        ctx.beginPath(); ctx.ellipse(0,0,l.r,l.r*0.5,0,0,7); ctx.fill(); ctx.strokeStyle='rgba(0,0,0,0.18)'; ctx.lineWidth=1.5; ctx.beginPath(); ctx.moveTo(-l.r,0); ctx.lineTo(l.r,0); ctx.stroke(); ctx.restore(); });
    },
    stop(){ try{ if(wind){ wind.stop(); wind.disconnect(); } }catch(e){} wind=null; }
  };
}

/* -- Encastrer: drag the shape into its hole -- */
function makeEncastrer(){
  const SH=['rond','carre','triangle','etoile','coeur','ovale','losange'];
  const COL=['#ff6b6b','#4f9dff','#ffc93c','#4fd18b','#e86fb0','#9a7bff','#ff9f43'];
  const THEMES=[
    {kind:'shape'},
    {kind:'emoji', items:[['🐶','Hond','Chien'],['🐱','Kat','Chat'],['🐮','Koe','Vache'],['🐷','Varken','Cochon'],['🐸','Kikker','Grenouille'],['🐰','Konijn','Lapin'],['🦁','Leeuw','Lion'],['🐻','Beer','Ours'],['🐘','Olifant','Éléphant'],['🐟','Vis','Poisson']]},
    {kind:'emoji', items:[['🍎','Appel','Pomme'],['🍌','Banaan','Banane'],['🍐','Peer','Poire'],['🍓','Aardbei','Fraise'],['🍕','Pizza','Pizza'],['🍟','Frietjes','Frites'],['🍇','Druiven','Raisin'],['🥕','Wortel','Carotte']]},
    {kind:'emoji', items:[['🚌','Bus','Bus'],['🚗','Auto','Voiture'],['🚂','Trein','Train'],['✈️','Vliegtuig','Avion'],['🚲','Fiets','Vélo'],['🚀','Raket','Fusée'],['🚒','Brandweer','Pompiers'],['⛵','Boot','Bateau']]},
    {kind:'emoji', items:[['⭐','Ster','Étoile'],['🌙','Maan','Lune'],['☀️','Zon','Soleil'],['☁️','Wolk','Nuage'],['🌈','Regenboog','Arc-en-ciel'],['🌸','Bloem','Fleur'],['🍄','Paddenstoel','Champignon'],['🎈','Ballon','Ballon']]}
  ];
  const BGS=[['#f3e6cf','#d9b98a','#6e5032'],['#e3f1e6','#a9d1b2','#3f6b4c'],['#e6ecf8','#b3c3e6','#3e4f7a'],['#f8e6ec','#e3b3c4','#7a3e55'],['#fdf3d8','#ecd08a','#7a6024']];
  let holes=[], pieces=[], drag=null, parts=[], idle=0, done=0, lastTheme=-1, bg=BGS[0], fx=0, roundNo=0;
  const sil=new Map();
  function silhouette(e,s,col){
    const k=e+'|'+Math.round(s)+'|'+col; if(sil.has(k)) return sil.get(k);
    const c=document.createElement('canvas'); const z=Math.ceil(s*1.4*DPR); c.width=c.height=z; const x=c.getContext('2d');
    x.textAlign='center'; x.textBaseline='middle'; x.font=`${s*DPR}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
    x.fillText(e,z/2,z/2+s*DPR*0.06); x.globalCompositeOperation='source-in'; x.fillStyle=col; x.fillRect(0,0,z,z);
    sil.set(k,c); return c;
  }
  function path(shape,x,y,s){
    ctx.beginPath();
    if(shape==='rond') ctx.arc(x,y,s*0.5,0,7);
    else if(shape==='ovale') ctx.ellipse(x,y,s*0.58,s*0.4,0,0,7);
    else if(shape==='losange'){ ctx.moveTo(x,y-s*0.58); ctx.lineTo(x+s*0.45,y); ctx.lineTo(x,y+s*0.58); ctx.lineTo(x-s*0.45,y); ctx.closePath(); }
    else if(shape==='carre'){ const r=s*0.12, h=s*0.46; ctx.moveTo(x-h+r,y-h); ctx.arcTo(x+h,y-h,x+h,y+h,r); ctx.arcTo(x+h,y+h,x-h,y+h,r); ctx.arcTo(x-h,y+h,x-h,y-h,r); ctx.arcTo(x-h,y-h,x+h,y-h,r); }
    else if(shape==='triangle'){ ctx.moveTo(x,y-s*0.52); ctx.lineTo(x+s*0.56,y+s*0.44); ctx.lineTo(x-s*0.56,y+s*0.44); ctx.closePath(); }
    else if(shape==='etoile'){ for(let i=0;i<10;i++){ const a=-Math.PI/2+i*Math.PI/5, r=i%2?s*0.24:s*0.56; ctx.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r); } ctx.closePath(); }
    else { const k=s*0.52; ctx.moveTo(x,y+k*0.9); ctx.bezierCurveTo(x-k*1.3,y+k*0.1,x-k*0.9,y-k*1.05,x,y-k*0.4); ctx.bezierCurveTo(x+k*0.9,y-k*1.05,x+k*1.3,y+k*0.1,x,y+k*0.9); }
  }
  const shuffle=a=>{ for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; };
  function round(){
    roundNo++;
    let ti; do { ti=Math.floor(Math.random()*THEMES.length); } while(ti===lastTheme); lastTheme=ti;
    const th=THEMES[ti]; bg=BGS[Math.floor(Math.random()*BGS.length)]; fx=Math.floor(Math.random()*3);
    // level 1: always 1 piece; level 2: 2 or 3 pieces
    const n = S.puzzleLevel>1 ? (Math.random()<0.5?2:3) : 1;
    const s = Math.min(W,H)*(n===1?rnd(0.24,0.3):n===2?0.2:0.17);
    const picks = th.kind==='shape' ? shuffle(SH.slice()).slice(0,n).map((sh,i)=>({shape:sh,col:COL[SH.indexOf(sh)]}))
                                    : shuffle(th.items.slice()).slice(0,n).map(it=>({emoji:it[0],nl:it[1],fr:it[2]}));
    const portrait=H>W;
    // holes spread on one side, pieces on the other (sides swap at random), with a little jitter
    const flip=Math.random()<0.5;
    const slots=(k,band)=>Array.from({length:k},(_,i)=>{ const t=(i+1)/(k+1);
      return portrait ? {x:W*t+rnd(-W*0.05,W*0.05), y:H*band+rnd(-H*0.04,H*0.04)} : {x:W*band+rnd(-W*0.03,W*0.03), y:H*(0.12+0.76*t)+rnd(-H*0.04,H*0.04)}; });
    const hs=slots(n, flip?0.72:0.33), ps=shuffle(slots(n, flip?0.33:0.72));
    holes=picks.map((p,i)=>Object.assign({x:hs[i].x,y:hs[i].y},p));
    pieces=picks.map((p,i)=>Object.assign({x:ps[i].x,y:ps[i].y,hx:ps[i].x,hy:ps[i].y,placed:false,anim:null,s,wob:rnd(0,6)},p));
    idle=0; done=0;
  }
  round();
  const celebrate=()=>{
    if(fx===0) for(let i=0;i<70;i++){ const a=rnd(0,7), sp=rnd(80,360); parts.push({k:0,x:W/2,y:H/2,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,h:rnd(0,360),life:1}); }
    else if(fx===1) for(let i=0;i<24;i++) parts.push({k:1,x:rnd(0,W),y:H+rnd(0,120),vx:rnd(-15,15),vy:-rnd(120,260),h:rnd(30,60),life:1.4});
    else for(let i=0;i<5;i++) parts.push({k:2,x:W/2,y:H/2,r:i*-40,life:1.2,h:rnd(0,360)});
    const base=Math.floor(rnd(3,8)); const pat=[[0,1,2,3,5],[0,2,4,5],[5,4,2,4,5],[0,2,1,3,5]][Math.floor(rnd(0,4))];
    pat.forEach((k,i)=>setTimeout(()=>chime(note(base+k),1.4,0.18),i*120));
  };
  const hit=(p)=>pieces.slice().reverse().find(q=>!q.placed && Math.hypot(p.x-q.x,p.y-q.y)<q.s*0.85);
  const hole=(q)=>holes.find(h=>q.emoji? h.emoji===q.emoji : h.shape===q.shape);
  const place=(q)=>{ const h=hole(q); q.anim={fx:q.x,fy:q.y,tx:h.x,ty:h.y,t:0}; q.placed=true; chime(note(8),1.4,0.22); puff(500,0.12,0.25);
    if(q.emoji) setTimeout(()=>speak(q),250);
    if(pieces.every(p=>p.placed)){ setTimeout(celebrate,350); done=3; } };
  return {
    resize(){ sil.clear(); round(); },
    down(p,id){ const q=hit(p); idle=0; if(q){ drag={q,id,ox:q.x-p.x,oy:q.y-p.y}; chime(note(4),0.4,0.1); } },
    move(p,id){ if(!drag||drag.id!==id) return; const q=drag.q; q.x=p.x+drag.ox; q.y=p.y+drag.oy; idle=0;
      const h=hole(q); if(Math.hypot(q.x-h.x,q.y-h.y)<q.s*0.35){ drag=null; place(q); } },
    up(p,id){ if(!drag||drag.id!==id) return; const q=drag.q; drag=null; const h=hole(q);
      if(Math.hypot(q.x-h.x,q.y-h.y)<q.s*0.7) place(q); else { q.anim={fx:q.x,fy:q.y,tx:q.hx,ty:q.hy,t:0}; chime(note(1),0.5,0.08); } },
    update(dt){
      pieces.forEach(q=>{ if(q.anim){ q.anim.t=Math.min(1,q.anim.t+dt*4); const e=1-Math.pow(1-q.anim.t,3); q.x=q.anim.fx+(q.anim.tx-q.anim.fx)*e; q.y=q.anim.fy+(q.anim.ty-q.anim.fy)*e; if(q.anim.t>=1) q.anim=null; } });
      parts.forEach(q=>{ if(q.k===2){ q.r+=160*dt; } else { q.x+=q.vx*dt; q.y+=q.vy*dt; if(q.k===0) q.vy+=200*dt; } q.life-=dt*0.6; }); parts=parts.filter(q=>q.life>0);
      if(done>0){ done-=dt; if(done<=0) round(); }
      idle+=dt;
      if(idle>9 && !drag){ idle=0; const q=pieces.find(p=>!p.placed); if(q){ const h=hole(q); q.anim={fx:q.x,fy:q.y,tx:q.x+(h.x-q.x)*0.45,ty:q.y+(h.y-q.y)*0.45,t:0}; q.hx=q.anim.tx; q.hy=q.anim.ty; chime(note(5),0.8,0.1); } }
    },
    draw(t){
      ctx.fillStyle=bg[0]; ctx.fillRect(0,0,W,H);
      ctx.fillStyle=bg[1]; const bw=Math.min(W,H)*0.04; ctx.fillRect(0,0,W,bw); ctx.fillRect(0,H-bw,W,bw);
      holes.forEach(h=>{ const s=pieces[0].s*1.06, pulse= idle>6 ? 1+Math.sin(t*6)*0.04 : 1;
        ctx.save(); ctx.translate(h.x,h.y); ctx.scale(pulse,pulse);
        if(h.emoji){ const c=silhouette(h.emoji,s,bg[2]); const z=c.width/DPR; ctx.globalAlpha=0.85; ctx.drawImage(c,-z/2,-z/2,z,z); ctx.globalAlpha=1; }
        else { path(h.shape,0,0,s); ctx.fillStyle=bg[2]; ctx.globalAlpha=0.85; ctx.fill(); ctx.globalAlpha=1; path(h.shape,0,4,s*0.94); ctx.fillStyle='rgba(0,0,0,0.25)'; ctx.fill(); }
        ctx.restore(); });
      pieces.slice().sort((a,b)=>(drag&&drag.q===a)?1:(drag&&drag.q===b)?-1:0).forEach(q=>{
        const lifted = drag && drag.q===q; const sc= lifted?1.08:1+ (q.placed?0:Math.sin(t*1.5+q.wob)*0.015);
        ctx.save(); ctx.translate(q.x,q.y); ctx.scale(sc,sc);
        if(q.emoji){
          if(!q.placed||q.anim){ const c=silhouette(q.emoji,q.s,'rgba(0,0,0,0.22)'); const z=c.width/DPR; ctx.drawImage(c,-z/2+4,-z/2+(lifted?14:7),z,z); }
          ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.font=`${q.s}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`; ctx.fillText(q.emoji,0,q.s*0.06);
        } else {
          if(!q.placed||q.anim){ path(q.shape,4,lifted?14:7,q.s); ctx.fillStyle='rgba(0,0,0,0.22)'; ctx.fill(); }
          path(q.shape,0,0,q.s); ctx.fillStyle=q.col; ctx.fill(); ctx.lineWidth=4; ctx.strokeStyle='rgba(0,0,0,0.15)'; ctx.stroke();
          ctx.fillStyle='rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.arc(0,0,q.s*0.07,0,7); ctx.fill();
        }
        ctx.restore(); });
      parts.forEach(q=>{
        if(q.k===0){ ctx.fillStyle=`hsla(${q.h},90%,55%,${q.life})`; ctx.beginPath(); ctx.arc(q.x,q.y,6,0,7); ctx.fill(); }
        else if(q.k===1){ ctx.globalAlpha=Math.min(1,q.life); ctx.font='34px "Apple Color Emoji","Segoe UI Emoji",sans-serif'; ctx.textAlign='center'; ctx.fillText('⭐',q.x,q.y); ctx.globalAlpha=1; }
        else if(q.r>0){ ctx.strokeStyle=`hsla(${q.h},80%,55%,${Math.max(0,q.life)*0.7})`; ctx.lineWidth=8; ctx.beginPath(); ctx.arc(q.x,q.y,q.r,0,7); ctx.stroke(); }
      });
    }
  };
}
const MAKERS={lumieres:makeLumieres, ballons:makeBallons, calme:makeCalme, vent:makeVent, encastrer:makeEncastrer};

/* ---------------- block escapes and stray gestures ---------------- */
['gesturestart','gesturechange','gestureend'].forEach(ev=>document.addEventListener(ev, e=>e.preventDefault(), {passive:false}));
document.addEventListener('touchmove', e=>{ if(!e.target.closest('.scroll')) e.preventDefault(); }, {passive:false});
document.addEventListener('dblclick', e=>e.preventDefault(), {passive:false});
document.addEventListener('contextmenu', e=>e.preventDefault());
let lastTouch=0; document.addEventListener('touchend', e=>{ const n=Date.now(); if(n-lastTouch<350 && !e.target.closest('.scroll,input,select,button')) e.preventDefault(); lastTouch=n; }, {passive:false});

let rT=0; window.addEventListener('resize', ()=>{ clearTimeout(rT); rT=setTimeout(()=>{ if(current==='game') resize(); else if(current==='home') renderHome(); else if(current==='talk') renderTalk(); },120); });

/* ---------------- start ---------------- */
applyMode();
if('serviceWorker' in navigator && (location.protocol==='https:'||location.hostname==='localhost') && !/claude|anthropic/.test(location.hostname)){
  const hadController = !!navigator.serviceWorker.controller; let reloaded=false;
  navigator.serviceWorker.addEventListener('controllerchange', ()=>{ if(hadController && !reloaded && current!=='settings'){ reloaded=true; location.reload(); } });
  navigator.serviceWorker.register('sw.js', {updateViaCache:'none'}).then(reg=>{
    reg.update().catch(()=>{});
    document.addEventListener('visibilitychange', ()=>{ if(document.visibilityState==='visible') reg.update().catch(()=>{}); });
  }).catch(()=>{});
}
})();
