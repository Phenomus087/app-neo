(function(){
'use strict';
const $ = (s, r=document) => r.querySelector(s);
const $$ = (s, r=document) => Array.from(r.querySelectorAll(s));
const KEY = 'trajet-calme-v1';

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
  lang:'fr', rate:0.85, voice:true, bigView:true,
  sound:true, volume:0.7,
  games:{lumieres:true, ballons:true, calme:true, vent:true, encastrer:true, talk:true},
  single:'', homeHold:true, puzzleLevel:1, wake:false
};
let S = load();
function load(){
  let s = {};
  try { s = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch(e){ s = {}; }
  const out = Object.assign({}, DEFAULTS, s);
  out.games = Object.assign({}, DEFAULTS.games, s.games || {});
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
function pictoById(id){ return PICTOS.find(p=>p.id===id) || S.custom.find(p=>p.id===id); }
function label(p){ return S.lang==='nl' ? p.nl : S.lang==='both' ? p.fr + ' · ' + p.nl : p.fr; }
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
function speak(p){
  if(!S.voice || !('speechSynthesis' in window)) return;
  try {
    speechSynthesis.cancel();
    const langs = S.lang==='both' ? ['fr','nl'] : [S.lang];
    langs.forEach(l=>{
      const u = new SpeechSynthesisUtterance(l==='fr' ? p.fr : p.nl);
      const v = pickVoice(l);
      u.lang = v ? v.lang : (l==='fr' ? 'fr-FR' : 'nl-NL'); if(v) u.voice = v;
      u.rate = S.rate; u.pitch = 1.05;
      speechSynthesis.speak(u);
    });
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
    : `<div style="grid-column:1/-1;display:grid;place-items:center;color:var(--muted);text-align:center">Aucun picto choisi.<br>Ouvrez les réglages (🔒, 3 secondes).</div>`;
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
  $('#lockDlg').hidden=false;
}
$('#lockPad').innerHTML = [1,2,3,4,5,6,7,8,9,'⌫',0,'OK'].map(k=>`<button data-k="${k}" class="${k==='OK'?'go':''}">${k}</button>`).join('');
$('#lockPad').addEventListener('click', e=>{
  const k=e.target.closest('button')?.dataset.k; if(k==null) return;
  if(k==='⌫') typed=typed.slice(0,-1);
  else if(k==='OK'){
    if(Number(typed)===lockAnswer){ $('#lockDlg').hidden=true; openSettings(); return; }
    $('#lockErr').textContent='Ce n’est pas la bonne réponse.'; typed='';
  } else if(typed.length<3) typed+=k;
  $('#lockA').textContent=typed;
});
$('#lockCancel').addEventListener('click', ()=>{ $('#lockDlg').hidden=true; });

/* ---------------- settings ---------------- */
let returnTo='home';
function openSettings(){ returnTo=current; if(current==='game') stopGame(); renderSettings(); show('settings'); }
$('#closeSettings').addEventListener('click', ()=>{ save(); applyMode(); wakeLock(); });

function opt(v, cur, txt){ return `<option value="${v}" ${String(v)===String(cur)?'selected':''}>${txt}</option>`; }
function renderSettings(){
  const standalone = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  const items = S.order.map(pictoById).filter(Boolean);
  const singleOpts = [opt('',S.single,'Non, montrer le menu'), opt('talk',S.single,'Seulement : Parler')]
    .concat(GAMES.map(g=>opt(g.id,S.single,'Seulement : '+g.fr))).join('');
  $('#setBody').innerHTML = `
  ${standalone ? '' : `<div class="sec"><h2>Installer l’app sur l’iPhone</h2>
    <p>Pour qu’elle marche sans internet : dans <b>Safari</b>, touchez le bouton <span class="tag">Partager</span> (le carré avec la flèche), puis <span class="tag">Sur l’écran d’accueil</span>, puis <span class="tag">Ajouter</span>. Ouvrez ensuite l’app depuis sa nouvelle icône.</p></div>`}

  <div class="sec"><h2>Pictos de communication <span class="count">${S.visible.length} affichés</span></h2>
    <p class="note">Cochez ceux à montrer. Commencez avec peu de pictos (2 à 4), comme au CAR, puis ajoutez-en petit à petit. Les flèches changent l’ordre.</p>
    <div class="plist" id="plist">${items.map((p,i)=>`
      <div class="pitem" data-id="${p.id}">
        <input type="checkbox" id="v_${p.id}" ${S.visible.includes(p.id)?'checked':''} aria-label="Afficher ${esc(p.fr)}">
        <span class="e" style="--c:${color(p)}">${p.img?`<img alt="" src="${p.img}">`:p.e}</span>
        <label class="n" for="v_${p.id}">${esc(p.fr)}<small>${esc(p.nl)}</small></label>
        <button class="btn small" data-act="up" aria-label="Monter" ${i===0?'disabled':''}>↑</button>
        <button class="btn small" data-act="down" aria-label="Descendre" ${i===items.length-1?'disabled':''}>↓</button>
        ${p.img?`<button class="btn small del" data-act="del" aria-label="Supprimer">✕</button>`:''}
      </div>`).join('')}</div>
  </div>

  <div class="sec"><h2>Ajouter un picto avec une photo</h2>
    <p class="note">Neo savait choisir entre des photos. Une photo de sa gourde, de sa compote ou de maman marche souvent mieux qu’un dessin.</p>
    <div class="row"><input type="file" id="ph" accept="image/*"></div>
    <div class="row"><label for="phFr">Mot en français</label><input type="text" id="phFr" placeholder="ex. Ma gourde"></div>
    <div class="row"><label for="phNl">Mot en néerlandais</label><input type="text" id="phNl" placeholder="bv. Mijn drinkbus"></div>
    <div class="row"><label for="phC">Couleur</label><select id="phC">
      ${opt('need','','Orange (besoins)')}${opt('food','','Jaune (nourriture)')}${opt('social','','Rose (personnes)')}${opt('feel','','Bleu (émotions)')}${opt('act','','Vert (actions)')}${opt('place','','Violet (lieux)')}${opt('stop','','Rouge (stop)')}</select></div>
    <div class="row"><button class="btn primary" id="phAdd">Ajouter ce picto</button><span id="phMsg" class="note"></span></div>
  </div>

  <div class="sec"><h2>Voix</h2>
    <div class="row"><label for="sVoice">Dire le mot à voix haute</label><input type="checkbox" id="sVoice" ${S.voice?'checked':''}></div>
    <div class="row"><label for="sLang">Langue</label><select id="sLang">${opt('fr',S.lang,'Français')}${opt('nl',S.lang,'Néerlandais')}${opt('both',S.lang,'Les deux (français puis néerlandais)')}</select></div>
    <div class="row"><label for="sRate">Vitesse</label><input type="range" id="sRate" min="0.5" max="1.2" step="0.05" value="${S.rate}"></div>
    <div class="row"><label for="sBig">Montrer le picto en grand après un appui</label><input type="checkbox" id="sBig" ${S.bigView?'checked':''}></div>
    <div class="row"><button class="btn" id="sTest">Essayer la voix</button></div>
  </div>

  <div class="sec"><h2>Sons des jeux</h2>
    <div class="row"><label for="sSound">Sons doux</label><input type="checkbox" id="sSound" ${S.sound?'checked':''}></div>
    <div class="row"><label for="sVol">Volume</label><input type="range" id="sVol" min="0" max="1" step="0.05" value="${S.volume}"></div>
    <p class="note">Si on n’entend rien : vérifiez le petit bouton « silencieux » sur le côté de l’iPhone et le volume.</p>
  </div>

  <div class="sec"><h2>Menu et jeux</h2>
    <div class="row"><label for="g_talk">🗣️ Parler (pictos)</label><input type="checkbox" id="g_talk" ${S.games.talk?'checked':''}></div>
    ${GAMES.map(g=>`<div class="row"><label for="g_${g.id}">${g.e} ${g.fr}</label><input type="checkbox" id="g_${g.id}" ${S.games[g.id]?'checked':''}></div>`).join('')}
    <div class="row"><label for="sLevel">🧩 Encastrer : difficulté</label><select id="sLevel">${opt(1,S.puzzleLevel,'1 pièce')}${opt(2,S.puzzleLevel,'2 pièces')}</select></div>
  </div>

  <div class="sec"><h2>Sécurité dans l’app</h2>
    <div class="row"><label for="sSingle">Rester sur un seul écran (le bouton 🏠 disparaît)</label><select id="sSingle">${singleOpts}</select></div>
    <div class="row"><label for="sHold">Bouton 🏠 : il faut appuyer 1 seconde (évite les sorties par accident)</label><input type="checkbox" id="sHold" ${S.homeHold?'checked':''}></div>
    <div class="row"><label for="sWake">Garder l’écran allumé pendant le jeu</label><input type="checkbox" id="sWake" ${S.wake?'checked':''}></div>
    <p class="note">Le cadenas 🔒 s’ouvre en appuyant 3 secondes, puis en répondant à une petite addition.</p>
  </div>

  <div class="sec"><h2>Empêcher Neo de quitter l’app : l’Accès guidé</h2>
    <p>Une app web ne peut pas bloquer l’iPhone toute seule. Mais l’iPhone a un outil gratuit, déjà installé : l’<b>Accès guidé</b>. Il bloque l’iPhone sur une seule app.</p>
    <p><b>À faire une seule fois :</b></p>
    <ol>
      <li>Ouvrez <b>Réglages</b> ⚙️, puis <b>Accessibilité</b>.</li>
      <li>Tout en bas, touchez <b>Accès guidé</b> et activez-le.</li>
      <li>Touchez <b>Réglages des codes</b>, puis <b>Définir le code de l’accès guidé</b>. Choisissez un code que Neo ne connaît pas. Vous pouvez aussi activer Face ID.</li>
      <li>Option conseillée : <b>Limite de temps</b> → activez une alarme si vous voulez limiter la durée.</li>
    </ol>
    <p><b>À chaque trajet :</b></p>
    <ol>
      <li>Ouvrez cette app.</li>
      <li>Appuyez <b>3 fois vite</b> sur le bouton sur le côté de l’iPhone (ou le bouton rond en bas sur les anciens iPhone).</li>
      <li>Touchez <b>Options</b> en bas à gauche et désactivez <b>Boutons latéraux</b> et <b>Volume</b> si vous voulez. Touchez <b>OK</b>.</li>
      <li>Touchez <b>Démarrer</b> en haut à droite. L’iPhone est bloqué sur l’app.</li>
    </ol>
    <p><b>Pour arrêter :</b> appuyez 3 fois vite sur le bouton du côté, tapez votre code (ou Face ID), puis touchez <b>Fin</b> en haut à gauche.</p>
  </div>

  <div class="sec"><h2>À savoir</h2>
    <p class="note">Les réglages et les photos restent seulement sur cet iPhone. Rien n’est envoyé sur internet. Si vous supprimez l’icône de l’app, les photos ajoutées sont perdues.</p>
    <div class="row"><button class="btn" id="sReset">Remettre les réglages de départ</button><span id="resetMsg" class="note"></span></div>
  </div>`;
}

$('#setBody').addEventListener('change', e=>{
  const t=e.target, id=t.id;
  if(id.startsWith('v_')){
    const pid=id.slice(2);
    S.visible = S.visible.filter(x=>x!==pid); if(t.checked) S.visible.push(pid);
    const c=$('.count'); if(c) c.textContent = S.visible.length+' affichés';
  }
  else if(id.startsWith('g_')) S.games[id.slice(2)] = t.checked;
  else if(id==='sVoice') S.voice=t.checked;
  else if(id==='sLang') S.lang=t.value;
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
  if(b.id==='sTest'){ audio(); speak({fr:'Bonjour Neo', nl:'Hallo Neo'}); return; }
  if(b.id==='phAdd'){ addPhoto(); return; }
  if(b.id==='sReset'){
    if(b.dataset.armed){ const keepCustom=S.custom; S=JSON.parse(JSON.stringify(DEFAULTS)); S.custom=keepCustom; S.order=S.order.concat(keepCustom.map(c=>c.id)); save(); renderSettings(); $('#resetMsg').textContent='Réglages remis à zéro (photos gardées).'; }
    else { b.dataset.armed='1'; b.textContent='Touchez encore pour confirmer'; }
    return;
  }
  const item=b.closest('.pitem'); if(!item) return;
  const pid=item.dataset.id, i=S.order.indexOf(pid), act=b.dataset.act;
  if(act==='up' && i>0){ [S.order[i-1],S.order[i]]=[S.order[i],S.order[i-1]]; }
  else if(act==='down' && i<S.order.length-1){ [S.order[i+1],S.order[i]]=[S.order[i],S.order[i+1]]; }
  else if(act==='del'){
    if(!b.dataset.armed){ b.dataset.armed='1'; b.textContent='Sûr ?'; b.style.width='auto'; return; }
    S.custom=S.custom.filter(c=>c.id!==pid); S.order=S.order.filter(x=>x!==pid); S.visible=S.visible.filter(x=>x!==pid);
  }
  save(); renderSettings();
  const again=$(`.pitem[data-id="${pid}"]`); if(again) again.scrollIntoView({block:'nearest'});
});
function addPhoto(){
  const f=$('#ph').files[0], fr=$('#phFr').value.trim(), nl=$('#phNl').value.trim() || fr, msg=$('#phMsg');
  if(!f){ msg.textContent='Choisissez d’abord une photo.'; return; }
  if(!fr){ msg.textContent='Écrivez le mot en français.'; return; }
  msg.textContent='Un instant…';
  const url=URL.createObjectURL(f), img=new Image();
  img.onload=()=>{
    const m=360, sc=Math.min(1, m/Math.max(img.width,img.height));
    const cv=document.createElement('canvas'); cv.width=Math.round(img.width*sc); cv.height=Math.round(img.height*sc);
    const cx=cv.getContext('2d'); cx.fillStyle='#fff'; cx.fillRect(0,0,cv.width,cv.height); cx.drawImage(img,0,0,cv.width,cv.height);
    URL.revokeObjectURL(url);
    const p={id:'c'+Date.now(), img:cv.toDataURL('image/jpeg',0.82), fr, nl, c:$('#phC').value};
    S.custom.push(p); S.order.unshift(p.id); S.visible.push(p.id);
    if(!save()){ S.custom.pop(); S.order.shift(); S.visible.pop(); msg.textContent='Plus de place sur l’iPhone pour cette photo. Supprimez une autre photo.'; return; }
    renderSettings(); $('#phMsg').textContent='Picto ajouté et affiché ✓';
  };
  img.onerror=()=>{ msg.textContent='Cette photo ne peut pas être lue. Essayez-en une autre.'; };
  img.src=url;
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
  const SH=['rond','carre','triangle','etoile','coeur'];
  const COL={rond:'#ff6b6b',carre:'#4f9dff',triangle:'#ffc93c',etoile:'#4fd18b',coeur:'#e86fb0'};
  let holes=[], pieces=[], drag=null, parts=[], idle=0, done=0;
  const sz=()=>Math.min(W,H)*(S.puzzleLevel>1?0.2:0.26);
  function path(shape,x,y,s){
    ctx.beginPath();
    if(shape==='rond') ctx.arc(x,y,s*0.5,0,7);
    else if(shape==='carre'){ const r=s*0.12, h=s*0.46; ctx.moveTo(x-h+r,y-h); ctx.arcTo(x+h,y-h,x+h,y+h,r); ctx.arcTo(x+h,y+h,x-h,y+h,r); ctx.arcTo(x-h,y+h,x-h,y-h,r); ctx.arcTo(x-h,y-h,x+h,y-h,r); }
    else if(shape==='triangle'){ ctx.moveTo(x,y-s*0.52); ctx.lineTo(x+s*0.56,y+s*0.44); ctx.lineTo(x-s*0.56,y+s*0.44); ctx.closePath(); }
    else if(shape==='etoile'){ for(let i=0;i<10;i++){ const a=-Math.PI/2+i*Math.PI/5, r=i%2?s*0.24:s*0.56; ctx.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r); } ctx.closePath(); }
    else { const k=s*0.52; ctx.moveTo(x,y+k*0.9); ctx.bezierCurveTo(x-k*1.3,y+k*0.1,x-k*0.9,y-k*1.05,x,y-k*0.4); ctx.bezierCurveTo(x+k*0.9,y-k*1.05,x+k*1.3,y+k*0.1,x,y+k*0.9); }
  }
  function round(){
    const n=S.puzzleLevel>1?2:1, pool=SH.slice().sort(()=>Math.random()-0.5).slice(0,n), s=sz();
    const portrait=H>W;
    holes=pool.map((sh,i)=>({shape:sh, x: portrait? W*(n===1?0.5:(i?0.72:0.28)) : W*(n===1?0.3:0.22+i*0.22), y: portrait? H*0.32 : H*(n===1?0.5:0.5)}));
    const order=pool.slice().sort(()=>Math.random()-0.5);
    pieces=order.map((sh,i)=>{ const hx= portrait? W*(n===1?0.5:(i?0.72:0.28)) : W*(n===1?0.72:0.62+i*0.2), hy= portrait? H*0.74 : H*0.5;
      return {shape:sh,x:hx,y:hy,hx,hy,placed:false,anim:null,s}; });
    idle=0; done=0;
  }
  round();
  const celebrate=()=>{ for(let i=0;i<70;i++){ const a=rnd(0,7), sp=rnd(80,360); parts.push({x:W/2,y:H/2,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,h:rnd(0,360),life:1}); } arpeggio(6); };
  const hit=(p)=>pieces.slice().reverse().find(q=>!q.placed && Math.hypot(p.x-q.x,p.y-q.y)<q.s*0.85);
  const hole=(q)=>holes.find(h=>h.shape===q.shape);
  const place=(q)=>{ const h=hole(q); q.anim={fx:q.x,fy:q.y,tx:h.x,ty:h.y,t:0}; q.placed=true; chime(note(8),1.4,0.22); puff(500,0.12,0.25);
    if(pieces.every(p=>p.placed)){ setTimeout(celebrate,250); done=2.6; } };
  return {
    resize: round,
    down(p,id){ const q=hit(p); idle=0; if(q){ drag={q,id,ox:q.x-p.x,oy:q.y-p.y}; chime(note(4),0.4,0.1); } },
    move(p,id){ if(!drag||drag.id!==id) return; const q=drag.q; q.x=p.x+drag.ox; q.y=p.y+drag.oy; idle=0;
      const h=hole(q); if(Math.hypot(q.x-h.x,q.y-h.y)<q.s*0.35){ drag=null; place(q); } },
    up(p,id){ if(!drag||drag.id!==id) return; const q=drag.q; drag=null; const h=hole(q);
      if(Math.hypot(q.x-h.x,q.y-h.y)<q.s*0.7) place(q); else { q.anim={fx:q.x,fy:q.y,tx:q.hx,ty:q.hy,t:0}; chime(note(1),0.5,0.08); } },
    update(dt){
      pieces.forEach(q=>{ if(q.anim){ q.anim.t=Math.min(1,q.anim.t+dt*4); const e=1-Math.pow(1-q.anim.t,3); q.x=q.anim.fx+(q.anim.tx-q.anim.fx)*e; q.y=q.anim.fy+(q.anim.ty-q.anim.fy)*e; if(q.anim.t>=1) q.anim=null; } });
      parts.forEach(q=>{ q.x+=q.vx*dt; q.y+=q.vy*dt; q.vy+=200*dt; q.life-=dt*0.6; }); parts=parts.filter(q=>q.life>0);
      if(done>0){ done-=dt; if(done<=0) round(); }
      idle+=dt;
      if(idle>9 && !drag){ idle=0; const q=pieces.find(p=>!p.placed); if(q){ const h=hole(q); q.anim={fx:q.x,fy:q.y,tx:q.x+(h.x-q.x)*0.45,ty:q.y+(h.y-q.y)*0.45,t:0}; q.hx=q.anim.tx; q.hy=q.anim.ty; chime(note(5),0.8,0.1); } }
    },
    draw(t){
      ctx.fillStyle='#f3e6cf'; ctx.fillRect(0,0,W,H);
      ctx.fillStyle='#d9b98a'; const bw=Math.min(W,H)*0.04; ctx.fillRect(0,0,W,bw); ctx.fillRect(0,H-bw,W,bw);
      holes.forEach(h=>{ const s=pieces[0].s*1.06, pulse= idle>6 ? 1+Math.sin(t*6)*0.04 : 1;
        ctx.save(); ctx.translate(h.x,h.y); ctx.scale(pulse,pulse); path(h.shape,0,0,s); ctx.fillStyle='#7a5a35'; ctx.fill();
        path(h.shape,0,4,s*0.94); ctx.fillStyle='#5b4126'; ctx.fill(); ctx.restore(); });
      pieces.slice().sort((a,b)=>(drag&&drag.q===a)?1:(drag&&drag.q===b)?-1:0).forEach(q=>{
        const lifted = drag && drag.q===q; const sc= lifted?1.08:1;
        ctx.save(); ctx.translate(q.x,q.y); ctx.scale(sc,sc);
        if(!q.placed||q.anim){ path(q.shape,4,lifted?14:7,q.s); ctx.fillStyle='rgba(0,0,0,0.22)'; ctx.fill(); }
        path(q.shape,0,0,q.s); ctx.fillStyle=COL[q.shape]; ctx.fill();
        ctx.lineWidth=4; ctx.strokeStyle='rgba(0,0,0,0.15)'; ctx.stroke();
        ctx.fillStyle='rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.arc(0,0,q.s*0.07,0,7); ctx.fill();
        ctx.restore(); });
      parts.forEach(q=>{ ctx.fillStyle=`hsla(${q.h},90%,55%,${q.life})`; ctx.beginPath(); ctx.arc(q.x,q.y,6,0,7); ctx.fill(); });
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
  navigator.serviceWorker.register('sw.js').catch(()=>{});
}
})();
