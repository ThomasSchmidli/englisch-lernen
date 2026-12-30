/* Klavier auf dem Bildschirm: Klang, Tastatur, Notenlinien, Übungen und Lieder.
   Inhalte in js/data-piano.js, Logik in js/pianologic.js.
   Wiederholung: 'piano:find|<Name>' und 'piano:read|<MIDI>'; Protokoll: t='piano:<Übung>' oder 'song:<id>', k='p-…'. */
const PA=id=>PIANO_ACTS.find(a=>a.id===id);
const PL=n=>PIANO_LEVELS.find(l=>l.n===+n);
const SG=id=>SONGS.find(s=>s.id===id);

/* ---------- Klang ---------- */
let pctx=null, pout=null, pload=null;
const pbuf={};
function pianoCtx(){
  if(!pctx){
    const AC=window.AudioContext||window.webkitAudioContext;
    pctx=new AC(); pout=pctx.createGain(); pout.gain.value=.8; pout.connect(pctx.destination);
    // iPhone: auch bei eingeschaltetem Stummschalter hörbar (Safari ab iOS 17)
    audioType('playback');
  }
  if(pctx.state!=='running') pctx.resume();
  return pctx;
}
function loadPiano(){
  if(!pload){
    const ctx=pianoCtx();
    pload=Promise.all(PIANO_SAMPLES.map(n=>fetch('audio/piano/'+n+'.mp3').then(r=>r.arrayBuffer())
      .then(b=>new Promise((ok,no)=>ctx.decodeAudioData(b,ok,no))).then(buf=>{pbuf[noteMidi(n.replace('s','#'))]=buf;}).catch(()=>{})));
  }
  return pload;
}
/* Erst wenn der Klang geladen ist, und nur wenn die Seite noch dieselbe ist */
function whenPiano(f){const n=pageNo; loadPiano().then(()=>{if(n===pageNo) f();});}
/* Zeit in Sekunden für Takt und Bewertung: die Audio-Uhr. ctxAt rechnet eine solche Zeit in Audio-Zeit um.
   (Die Bedienungs-Tests ersetzen pnow, weil die Audio-Uhr dort stillsteht.) */
function pnow(){return pianoCtx().currentTime;}
const ctxAt=t=>pianoCtx().currentTime+(t-pnow());
/* Ton spielen; liefert {stop()}. dur in Sekunden (sonst bis stop) */
function playNote(m,dur,when){
  const ctx=pianoCtx(), t0=when||ctx.currentTime;
  const g=ctx.createGain(); g.connect(pout);
  const keys=Object.keys(pbuf).map(Number);
  let src;
  if(keys.length){
    const s=keys.reduce((a,b)=>Math.abs(b-m)<Math.abs(a-m)?b:a);
    src=ctx.createBufferSource(); src.buffer=pbuf[s]; src.playbackRate.value=Math.pow(2,(m-s)/12);
    g.gain.setValueAtTime(1,t0);
  }else{
    // Ersatzklang, solange die Aufnahmen laden oder fehlen
    src=ctx.createOscillator(); src.type='triangle'; src.frequency.value=midiFreq(m);
    g.gain.setValueAtTime(0,t0); g.gain.linearRampToValueAtTime(.5,t0+.01); g.gain.exponentialRampToValueAtTime(.15,t0+.6);
  }
  src.connect(g); src.start(t0);
  let stopped=false;
  const stop=(at)=>{
    if(stopped) return; stopped=true;
    const t=Math.max(at||ctx.currentTime,t0+.05);
    g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value||.5,t); g.gain.exponentialRampToValueAtTime(.001,t+.35);
    try{src.stop(t+.4);}catch(e){}
  };
  liveSound(t0-ctx.currentTime+(dur||1.5));
  if(dur) stop(t0+dur);
  return {stop};
}
/* Metronom-Klick (erster Schlag lauter) */
function click(when,accent){
  const ctx=pianoCtx(), o=ctx.createOscillator(), g=ctx.createGain();
  o.frequency.value=accent?1600:1100; g.gain.setValueAtTime(accent?.5:.3,when); g.gain.exponentialRampToValueAtTime(.001,when+.06);
  liveSound(when-ctx.currentTime+.06);
  o.connect(g); g.connect(pout); o.start(when); o.stop(when+.08);
  PLAYING.add({stop:()=>{try{g.gain.cancelScheduledValues(0); g.gain.value=0; o.disconnect();}catch(e){}}});
}
const PLAYING=new Set();
function stopAllNotes(){PLAYING.forEach(h=>h.stop()); PLAYING.clear(); liveQuiet();}
CLEANUP.push(()=>{stopAllNotes(); if(LIVE.ear) LIVE.ear.low=0; cancelAnimationFrame(pianoRaf); document.body.classList.remove('wide'); pianoRoute=''; pianoRedraw=null; clearTimeout(onPianoResize.t); window.removeEventListener('resize',onPianoResize);});
let pianoRaf=0;

/* ---------- Tastatur ---------- */
/* Wie viele weisse Tasten passen? (mindestens 8 = eine Oktave, höchstens 15 = zwei Oktaven)
   Mit echtem Klavier wird die Tastatur nur angeschaut: dann immer zwei Oktaven, auch auf dem Handy. */
const whiteFit=()=>Math.max(liveOn()?15:8,Math.min(15,Math.floor((Math.min(window.innerWidth,1100)-24)/44)));
function whitesFrom(from,count){let m=from, w=0; while(true){if(!isBlack(m)){w++; if(w===count) return m;} m++;}}
function keyboardHTML(from,to,labels){
  const whites=[]; for(let m=from;m<=to;m++) if(!isBlack(m)) whites.push(m);
  const W=100/whites.length;
  const blacks=[]; for(let m=from;m<=to;m++) if(isBlack(m)){const i=whites.indexOf(m-1); if(i>=0) blacks.push({m,left:(i+1)*W-W*.32});}
  return `<div class="kb" style="--w:${W}%"${whites.length>12?' data-many':''}>${whites.map(m=>`<div class="key white" data-m="${m}"><span class="kl">${labels?deName(m):''}${m===60&&labels?'<small>•</small>':''}</span></div>`).join('')}
  ${blacks.map(b=>`<div class="key black" data-m="${b.m}" style="left:${b.left}%;width:${W*.64}%"><span class="kl">${labels==='all'?deName(b.m):''}</span></div>`).join('')}</div>`;
}
/* Tastatur bedienbar machen: mehrere Finger, Gleiten über Tasten. onDown(m,t), onUp(m) */
const bravo=()=>isGrown()?'Richtig.':pick(PRAISE);   // Lob: für Erwachsene sachlich
/* Übungszeit für den Verlauf der Erwachsenen: Zeit zwischen zwei Anschlägen, längere Pausen zählen nur kurz */
let lastTick=0;
function playTick(){
  if(dataKey!==GROWNKEY) return;
  const n=Date.now(), d=(n-lastTick)/1000; lastTick=n; addHist(data.hist,today(),{s:d>0&&d<30?d:3});
}
const saveTime=()=>{if(dataKey===GROWNKEY&&lastTick) save();};
CLEANUP.push(saveTime); document.addEventListener('visibilitychange',()=>{if(document.hidden) saveTime();}); window.addEventListener('pagehide',saveTime);
function attachKeyboard(root,o={}){
  const kb=root.querySelector('.kb'), held=new Map();
  const keyAt=(x,y)=>{const el=document.elementFromPoint(x,y); return el&&el.closest('.key')&&kb.contains(el)?el.closest('.key'):null;};
  const down=(id,key)=>{
    const m=+key.dataset.m; held.set(id,{m,key});
    key.classList.add('down');
    const h=o.silent?null:playNote(m); if(h){PLAYING.add(h); key._h=h;}
    playTick(); if(o.onDown) o.onDown(m,pnow(),key);
  };
  const up=id=>{
    const x=held.get(id); if(!x) return; held.delete(id);
    x.key.classList.remove('down');
    if(x.key._h){x.key._h.stop(); PLAYING.delete(x.key._h); x.key._h=null;}
    if(o.onUp) o.onUp(x.m);
  };
  kb.addEventListener('pointerdown',e=>{e.preventDefault(); const k=keyAt(e.clientX,e.clientY); if(k){try{kb.setPointerCapture(e.pointerId);}catch(x){} down(e.pointerId,k);}});
  kb.addEventListener('pointermove',e=>{
    const x=held.get(e.pointerId); if(!x) return;
    const k=keyAt(e.clientX,e.clientY); if(k&&k!==x.key){up(e.pointerId); down(e.pointerId,k);}
  });
  ['pointerup','pointercancel','lostpointercapture'].forEach(ev=>kb.addEventListener(ev,e=>up(e.pointerId)));
  loadPiano();
  /* Töne vom echten Klavier (js/piano-live.js): gleich behandeln wie Tippen, aber ohne Klang aus der App */
  const el=m=>kb.querySelector(`.key[data-m="${m}"]`);
  LIVE.kb={down:(m,t)=>{if(!pianoRoute.startsWith('pfree')) pianoBusy=true; const k=el(m); if(k) k.classList.add('down'); playTick(); if(o.onDown) o.onDown(m,t,k,true);},
    up:m=>{const k=el(m); if(k) k.classList.remove('down'); if(o.onUp) o.onUp(m);}};
  liveExpect(null); liveChip();
  return {
    expect:liveExpect,
    mark:(m,cls)=>{const k=kb.querySelector(`.key[data-m="${m}"]`); if(k) k.classList.add(cls); return k;},
    unmark:cls=>kb.querySelectorAll('.'+cls).forEach(k=>k.classList.remove(cls)),
    flash:(m,cls)=>{const k=kb.querySelector(`.key[data-m="${m}"]`); if(k){k.classList.remove(cls); void k.offsetWidth; k.classList.add(cls); later(()=>k.classList.remove(cls),700);}},
    keyEl:m=>kb.querySelector(`.key[data-m="${m}"]`),
    /* Fingernummer auf die Taste setzen, h: Hand r oder l (Farbe und Form) */
    finger:(m,f,h='r')=>{const k=kb.querySelector(`.key[data-m="${m}"]`); if(k&&f&&!k.querySelector('.kf')){k.classList.add('hasf'); k.insertAdjacentHTML('beforeend',`<i class="kf ${h}">${f}</i>`);}},
    noFingers:()=>kb.querySelectorAll('.kf').forEach(x=>{x.parentNode.classList.remove('hasf'); x.remove();})
  };
}
/* ---------- Welche Hand, welcher Finger? Rechts blau und rund, links orange und eckig ---------- */
const HAND_CHIP={r:'<span class="hd r"><i class="em">🫱 </i>Rechte Hand</span>',l:'<span class="hd l"><i class="em">🫲 </i>Linke Hand</span>'};
/* hands: 'r', 'l' oder 'b'; f: Fingernummer oder Text dazu */
const handHTML=(hands,f)=>(hands==='b'?HAND_CHIP.l+HAND_CHIP.r:HAND_CHIP[hands])+(f?`<span class="hf">${typeof f==='number'?`Finger ${f} (${FINGER_NAMES[f]})`:f}</span>`:'');
const handLine=(hands,f)=>`<p class="hands">${handHTML(hands,f)}</p>`;
const fingerText=m=>fiveFinger(m)?` ${handOf(m)==='l'?'Linke':'Rechte'} Hand, Finger ${fiveFinger(m)}.`:'';
/* Bild mit den Fingernummern, Hände von oben gesehen */
function handSVG(h){
  // [x, oberes Ende, Neigung] vom Daumen zum kleinen Finger, für die rechte Hand
  const F=[[20,62,-38],[42,22,-8],[62,12,0],[82,20,7],[101,38,16]], X=x=>h==='l'?124-x:x;
  return `<svg class="handpic ${h}" viewBox="0 0 124 136" role="img" aria-label="${h==='l'?'Linke':'Rechte'} Hand: 1 Daumen, 2 Zeigefinger, 3 Mittelfinger, 4 Ringfinger, 5 kleiner Finger">
  <rect x="${h==='l'?20:34}" y="68" width="70" height="62" rx="24"/>${F.map(([x,y,a],i)=>`<g transform="rotate(${h==='l'?-a:a} ${X(x)} ${y+10})"><rect x="${X(x)-10}" y="${y}" width="20" height="${i?64:50}" rx="10"/></g>`).join('')}
  ${F.map(([x,y],i)=>`<text x="${X(x)}" y="${y+16}">${i+1}</text>`).join('')}</svg>`;
}
const fingerGuide=(hands='b')=>`<div class="panel fguide"><div class="hpics">${(hands==='b'?['l','r']:[hands]).map(h=>`<div>${handSVG(h)}<p>${HAND_CHIP[h]}</p></div>`).join('')}</div>
  <p class="small">Die Zahl auf der Taste sagt dir, welcher Finger spielt: <b>1</b> Daumen, <b>2</b> Zeigefinger, <b>3</b> Mittelfinger, <b>4</b> Ringfinger, <b>5</b> kleiner Finger.</p></div>`;
const fingerHelp=()=>`<details class="fhelp"><summary>🖐️ Welcher Finger ist welche Zahl?</summary>${fingerGuide()}</details>`;

/* Hinweis, wenn das Gerät für diese Übung quer gehalten werden muss */
function rotateStep(head,label,onBtn,redraw){
  app.innerHTML=`${head}<div class="rotate"><div class="big">📱↻</div><p>Dreh das Gerät quer, dann haben alle Tasten Platz.</p><button class="btn small" id="rskip">${label}</button></div>`;
  document.getElementById('rskip').onclick=onBtn;
  pianoRedraw=redraw; liveChip();
  window.addEventListener('resize',onPianoResize);
}
/* In einer Übung führt der Knopf zurück zur Auswahl; in «Heute üben» wird die Aufgabe übersprungen und zählt nicht */
function rotateAct(head,onDone,redraw){
  if(pianoRoute) rotateStep(head,'Andere Übung wählen',()=>go('piano'),redraw);
  else rotateStep(head,'Überspringen',()=>onDone(null),redraw);
}
/* Fenstergrösse geändert (gedreht, Adressleiste): der Fortschritt bleibt. Neu gezeichnet wird nur, wenn der
   Hinweis zum Drehen steht oder noch nichts angetippt wurde und jetzt anders viele Tasten Platz haben. */
let pianoRoute='', pianoRedraw=null, pianoBusy=false, pianoFit=0;
function onPianoResize(){clearTimeout(onPianoResize.t); onPianoResize.t=setTimeout(()=>{
  if(app.querySelector('.rotate')){if(pianoRedraw) pianoRedraw(); return;}
  if(pianoRoute&&!pianoBusy&&whiteFit()!==pianoFit) go(pianoRoute);
},400);}
function pianoPage(route){document.body.classList.add('wide'); pianoRoute=route; pianoBusy=false; pianoFit=whiteFit(); window.addEventListener('resize',onPianoResize);}
['pointerdown','click'].forEach(ev=>app.addEventListener(ev,()=>{if(!pianoRoute.startsWith('pfree')) pianoBusy=true;},true));

/* ---------- Notenlinien (Violinschlüssel) ---------- */
/* notes: [{m, d, cls}], flats: Vorzeichen als ♭ zeigen */
function staffSVG(notes,o={}){
  const gap=10, y0=78, xs=o.x0||46, dx=o.dx||40, W=o.width||Math.max(160,xs+notes.length*dx+10);
  const y=s=>y0-s*gap/2;
  let svg=`<svg class="staff" viewBox="0 0 ${W} 120" role="img" aria-label="Noten">`;
  for(let s=0;s<=8;s+=2) svg+=`<line x1="4" y1="${y(s)}" x2="${W-4}" y2="${y(s)}" class="sl"/>`;
  svg+=o.bass?bassClef(y):`<text x="6" y="${y(2)+15}" class="clef">𝄞</text>`;
  notes.forEach((n,i)=>{
    const {step:st,acc}=staffStep(n.m,o.flats), step=st+(o.bass?12:0), x=xs+i*dx, cy=y(step), cls=n.cls||'';
    ledgerSteps(step).forEach(s=>{svg+=`<line x1="${x-11}" y1="${y(s)}" x2="${x+11}" y2="${y(s)}" class="sl"/>`;});
    if(acc) svg+=`<text x="${x-20}" y="${cy+5}" class="acc ${cls}">${acc}</text>`;
    const d=n.d||1, open=d>=2, base=d>=4?4:d>=2?2:d>=1?1:.5;
    svg+=`<ellipse cx="${x}" cy="${cy}" rx="6.5" ry="4.8" transform="rotate(-20 ${x} ${cy})" class="nh ${open?'open':''} ${cls}"/>`;
    if(base<4){const up=step<4, sx=up?x+6:x-6, ey=up?cy-30:cy+30;
      svg+=`<line x1="${sx}" y1="${cy}" x2="${sx}" y2="${ey}" class="stem ${cls}"/>`;
      if(base<1) svg+=`<path d="M${sx} ${ey} q 9 ${up?8:-8} 6 ${up?18:-18}" class="flag ${cls}"/>`;}
    if([1.5,3,.75].includes(d)) svg+=`<circle cx="${x+11}" cy="${cy-(step%2?0:3)}" r="1.8" class="dot ${cls}"/>`;
    if(o.fingers&&n.f) svg+=`<text x="${x}" y="${Math.max(112,cy+18)}" class="fing ${n.cls==='cur'?'now':''}">${n.f}</text>`;
  });
  return svg+'</svg>';
}
/* Bassschlüssel gezeichnet (die Schriften setzen das Zeichen verschieden hoch): Punkte um die F-Linie */
const bassClef=y=>`<path d="M12 ${y(6)+1} a4 4 0 1 1 4 4 M12 ${y(6)+1} C11 ${y(8)-3} 30 ${y(8)-3} 29 ${y(5)} C28 ${y(2)-2} 18 ${y(1)-4} 9 ${y(0)-3}" class="bclef"/><circle cx="16" cy="${y(6)+1}" r="4" class="dot"/><circle cx="35" cy="${y(7)}" r="2.4" class="dot"/><circle cx="35" cy="${y(5)}" r="2.4" class="dot"/>`;
/* Rhythmus auf einer Linie: Notenlängen in Schlägen */
function rhythmSVG(pattern,res){
  const W=320, xs=22, beatW=(W-40)/4; let t=0, svg=`<svg class="rhy" viewBox="0 0 ${W} 70" role="img" aria-label="Rhythmus"><line x1="6" y1="45" x2="${W-6}" y2="45" class="sl"/>`;
  pattern.forEach((d,i)=>{
    const x=xs+t*beatW, cls=res?res[i]:'', open=d>=2;
    svg+=`<ellipse cx="${x}" cy="45" rx="7" ry="5" transform="rotate(-20 ${x} 45)" class="nh ${open?'open':''} ${cls}"/>`;
    if(d<4) svg+=`<line x1="${x+6.5}" y1="45" x2="${x+6.5}" y2="12" class="stem ${cls}"/>`;
    if(d<1) svg+=`<path d="M${x+6.5} 12 q 9 8 6 18" class="flag ${cls}"/>`;
    t+=d;
  });
  return svg+'</svg>';
}

/* ---------- Seiten ---------- */
function pianoHome(){
  const actTile=a=>`<button class="btn tile" data-go="p${a.id}"><span class="icon" style="background:var(--grape)">${a.icon}</span>
    <span class="tx"><span class="name">${a.name} ${a.id==='free'?'':medalBadge('piano:'+a.id)}</span><span class="meta">${a.sub}</span></span></button>`;
  const songTile=s=>{const b=Math.max(...Object.keys(SONG_MODES).map(m=>bestOf(`song:${s.id}:${m}`)));
    return `<button class="btn tile" data-go="psong:${s.id}"><span class="icon" style="background:${s.xmas?'var(--berry)':'var(--sky)'}">${s.icon}</span>
    <span class="tx"><span class="name">${s.title} ${medalFor(b)?medalFor(b).icon:''}</span><span class="meta">${b?`Bestes Ergebnis: ${b} %`:'Mit Leuchttasten, Noten oder im Takt'}</span></span></button>`;};
  if(isGrown()) return grownHome();
  app.innerHTML=`${topbar('home','🎹 Klavier')}
  ${whoHTML()}${liveBannerHTML()}${lessonsHTML()}${fingerHelp()}
  <h3 class="sec">🎄 Weihnachtslieder <span class="sub">${data.stickers.includes(XMAS_STICKER[0])?'alle gespielt ✓':'Spiel alle für einen Spezial-Sticker'}</span></h3>
  <div class="list two">${SONGS.filter(s=>s.xmas).map(songTile).join('')}</div>
  ${PIANO_LEVELS.map(l=>`<h3 class="sec">${l.icon} ${l.name} <span class="sub">${l.sub}</span></h3>
  <div class="list two">${PIANO_ACTS.filter(a=>a.level===l.n).map(actTile).join('')}${SONGS.filter(s=>s.level===l.n&&!s.xmas).map(songTile).join('')}</div>`).join('')}
  <h3 class="sec">🙌 Mit beiden Händen <span class="sub">Am besten auf dem echten Klavier</span></h3>
  <div class="list two">${PIECES.filter(p=>p.kid).map(pieceTile).join('')}</div>
  <p class="small center">Klavierklang: Salamander Grand Piano von Alexander Holm (CC BY 3.0)</p>`;
  bindWho(); bindBanner(); liveChip();
}

/* Frei spielen mit Aufnahme */
function pianoFree(shift){
  shift=+shift||0; pianoPage('pfree:'+shift);
  const n=whiteFit(), from=60+12*shift, to=whitesFrom(from,n);
  let rec=null, recStart=0, last=data.prefs.pianoRec||null, labels=data.prefs.pianoLabels!==false;
  app.innerHTML=`${topbar('piano','🎹 Frei spielen')}
  <div class="pbar"><button class="btn small" data-go="pfree:${Math.max(-1,shift-1)}" aria-label="Tiefer">◀ tiefer</button>
  <button class="btn small" id="lab">${labels?'Namen aus':'Namen an'}</button>
  <button class="btn small" id="rec">⏺ Aufnehmen</button><button class="btn small" id="play"${last?'':' disabled'}>▶ Abspielen</button>
  <button class="btn small" data-go="pfree:${Math.min(1,shift+1)}" aria-label="Höher">höher ▶</button></div>
  <div class="pstage"><p class="hint" id="hint">Spiel, was du willst! Mit ⏺ nimmst du dein Lied auf.</p></div>
  ${keyboardHTML(from,to,labels)}`;
  const kb=attachKeyboard(app,{onDown:(m,t)=>{if(rec) rec.push({m,t:t-recStart,d:.4});},onUp:m=>{if(rec){const x=[...rec].reverse().find(r=>r.m===m); if(x) x.d=Math.max(.1,pnow()-recStart-x.t);}}});
  document.getElementById('lab').onclick=()=>{data.prefs.pianoLabels=!labels; save(); go('pfree:'+shift);};
  const rb=document.getElementById('rec'), pb=document.getElementById('play'), hint=document.getElementById('hint');
  rb.onclick=()=>{
    if(!rec){rec=[]; pianoBusy=true; recStart=pnow(); rb.textContent='⏹ Stopp'; rb.classList.add('sun'); hint.textContent='Aufnahme läuft … spiel dein Lied!';}
    else{last=rec.length?rec.slice(0,400):last; data.prefs.pianoRec=last; save(); rec=null; pianoBusy=false; rb.textContent='⏺ Aufnehmen'; rb.classList.remove('sun'); pb.disabled=!last; hint.textContent=last?'Fertig! Tipp auf ▶, um es anzuhören.':'Nichts aufgenommen.';}
  };
  pb.onclick=()=>{
    if(!last) return; const t0=pianoCtx().currentTime+.1;
    last.forEach(x=>{PLAYING.add(playNote(x.m,x.d,t0+x.t)); later(()=>{const k=kb.keyEl(x.m); if(k){k.classList.add('lit'); later(()=>k.classList.remove('lit'),x.d*1000);}},(x.t+.1)*1000);});
  };
}

/* Übungen mit 10 Runden; Ergebnis als Test (Medaille) */
function pianoRounds(act,n,makeRound,lv=''){   // lv: Stufe bei Übungen mit levels
  let r=0, got=0;
  const next=ok=>{if(ok) got++; r++; if(r>=n) return testEnd('piano:'+act+(lv&&':'+lv),PA(act).name+(lv&&`, Stufe ${lv}`),lv?'p'+act:'piano',got,n,'p'+act+(lv&&':'+lv)); makeRound(r,next);};
  makeRound(0,next);
}
function logPiano(act,e,ok,a,srsKey){
  if(srsKey) data.srs[srsKey]=review(data.srs[srsKey],ok,today());
  logAnswer('piano:'+act,e,['high','echo','echo2','inter','mood'].includes(act)?'p-ear':act==='triad'?'p-chord':act.startsWith('read')?'p-read':act.startsWith('find')||act==='learn'?'p-find':'p-'+act,ok,a);
  save();
}
const WHITE_NAMES=['C','D','E','F','G','A','H'], BLACK_NAMES=['Cis','Dis','Fis','Gis','B'];

/* Tasten finden: Name sehen, Taste drücken (jede Oktave zählt) */
function findStep(act,name,head,onDone){
  const n=Math.min(whiteFit(),15); let tries=0, done=false;
  app.innerHTML=`${head}<div class="pstage"><p class="ptask">Finde: <b>${name}</b></p><p class="fb" aria-live="polite"></p></div>
  ${keyboardHTML(60,whitesFrom(60,n),false)}`;
  const fb=app.querySelector('.fb');
  const kb=attachKeyboard(app,{onDown:m=>{
    if(done) return;
    if(deName(m)===name){done=true; logPiano(act,name,tries===0,null,`piano:find|${name}`); kb.flash(m,'good');
      if(tries===0){addStars(1); starFly(app.querySelector('.ptask'));}
      fb.textContent=bravo()+` Das ist ${name}.`; later(()=>onDone(tries===0),1200);}
    else{if(tries===0) logPiano(act,name,false,deName(m),`piano:find|${name}`); tries++; kb.flash(m,'bad'); fb.textContent=`Das ist ${deName(m)}. Such weiter! ${KEY_TIPS[name]||''}`;
      if(tries>=2){kb.unmark('hintk'); for(let x=60;x<=whitesFrom(60,n);x++) if(deName(x)===name) kb.mark(x,'hintk');}}
  }});
}
function pianoFind(act){
  pianoPage('p'+act);
  // klein anfangen: weisse Tasten zuerst C D E, dann bis G, dann alle; schwarze zuerst die zwei, dann alle fünf
  const pool=r=>act==='find2'?BLACK_NAMES.slice(0,r<4?2:5):WHITE_NAMES.slice(0,r<4?3:r<7?5:7);
  let last='';
  pianoRounds(act,10,(r,next)=>{let n; do n=pick(pool(r)); while(n===last); last=n;
    findStep(act,n,topbar('piano',PA(act).icon+' '+PA(act).name)+dots(10,r),next);});
}

/* Tasten kennenlernen: eine Taste nach der anderen zeigen (leuchtet, mit Merkhilfe),
   danach jeweils eine kurze Frage ohne Namen und ohne Leuchten. Gezählt werden nur die Fragen. */
function pianoLearn(){
  pianoPage('plearn');
  const head=i=>topbar('piano','🌱 Tasten kennenlernen')+dots(LEARN_KEYS.length,i);
  let i=0, got=0;
  const kbd=()=>keyboardHTML(60,72,false);
  const label=(kb,upto)=>LEARN_KEYS.slice(0,upto).forEach(m=>{const k=kb.keyEl(m); if(k) k.querySelector('.kl').textContent=deName(m);});
  function intro(){
    const m=LEARN_KEYS[i], name=deName(m); let done=false;
    app.innerHTML=`${head(i)}<div class="pstage"><p class="ptask">Das ist <b>${name}</b></p><p class="lead small">${KEY_TIPS[name]}</p>${handLine('r',m>67?'Finger 5: Die Hand rutscht nach rechts':fiveFinger(m))}
    <p class="fb" aria-live="polite">Tipp auf die leuchtende Taste.</p></div>${kbd()}`;
    const fb=app.querySelector('.fb');
    const kb=attachKeyboard(app,{onDown:x=>{
      if(done) return;
      if(x===m){done=true; kb.unmark('hintk'); kb.flash(x,'good'); label(kb,i+1); fb.textContent=`Genau, so klingt ${name}!`; later(check,1300);}
      else fb.textContent=`Das ist ${deName(x)}. Die Taste ${name} leuchtet.`;
    }});
    label(kb,i); kb.mark(m,'hintk'); kb.finger(m,fiveFinger(m)||5);
  }
  function check(){
    const learned=LEARN_KEYS.slice(0,i+1), m=i<2?LEARN_KEYS[i]:pick(learned.slice(0,-1).concat(LEARN_KEYS[i],LEARN_KEYS[i])), name=deName(m);
    let tries=0, done=false;
    app.innerHTML=`${head(i)}<div class="pstage"><p class="ptask">Wo ist <b>${name}</b>?</p>
    <p class="fb" aria-live="polite">Diesmal ohne Leuchten. Du schaffst das!</p></div>${kbd()}`;
    const fb=app.querySelector('.fb');
    const kb=attachKeyboard(app,{onDown:x=>{
      if(done) return;
      if(deName(x)===name){done=true; kb.flash(x,'good'); logPiano('learn',name,tries===0,null,`piano:find|${name}`);
        if(tries===0){got++; addStars(1); starFly(app.querySelector('.ptask'));}
        fb.textContent=bravo()+` Das ist ${name}.`;
        later(()=>{i++; if(i>=LEARN_KEYS.length) return testEnd('piano:learn','Tasten kennenlernen','piano',got,LEARN_KEYS.length,'plearn'); intro();},1300);}
      else{if(tries===0) logPiano('learn',name,false,deName(x),`piano:find|${name}`); tries++; kb.flash(x,'bad');
        fb.textContent=`Das ist ${deName(x)}. ${KEY_TIPS[name]}`; if(tries>=2){kb.mark(m,'hintk'); kb.finger(m,fiveFinger(m)||5);}}
    }});
  }
  intro();
}

/* Noten benennen: Note sehen, Namen wählen (noch ohne Tastatur) */
function nameStep(act,m,head,onDone){
  const names=['C','D','E','F','G','A','H'], max=act==='name'?5:7;
  const wrong=shuffle(names.slice(0,max).filter(n=>n!==deName(m))).slice(0,2);
  const opts=names.filter(n=>n===deName(m)||wrong.includes(n));   // in Reihenfolge C D E …, wie auf der Tastatur
  let tries=0, done=false;
  app.innerHTML=`${head}<div class="pstage">${staffSVG([{m,d:4}],{width:160,x0:96})}<p class="ptask">Welche Note ist das?</p>
  <div class="ctrl">${opts.map(n=>`<button class="btn big opt" data-n="${n}">${n}</button>`).join('')}</div>
  <p class="fb" aria-live="polite"></p></div>`;
  loadPiano();
  const fb=app.querySelector('.fb'), key=`piano:name|${m}`;
  app.querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>{
    if(done) return; const n=b.dataset.n;
    if(n===deName(m)){done=true; b.classList.add('right'); PLAYING.add(playNote(m,.8));
      logPiano(act,deName(m),tries===0,null,key);
      if(tries===0){addStars(1); starFly(b);}
      fb.textContent=`${bravo()} Das ist ${n}.`; later(()=>onDone(tries===0),1300);}
    else{if(tries===0) logPiano(act,deName(m),false,n,key); tries++; b.classList.add('wrong'); b.disabled=true;
      fb.textContent=`Nein, nicht ${n}. ${NOTE_TIPS[m]||''}`;}
  });
}
function pianoName(){
  const pool=[60,62,64,65,67]; let last=0;
  pianoRounds('name',10,(r,next)=>{let m; do m=pick(r<4?pool.slice(0,3):pool); while(m===last); last=m;
    nameStep('name',m,topbar('piano','🔤 Noten benennen')+dots(10,r),next);});
}

/* Hoch oder tief? */
function pianoHigh(){
  pianoPage('phigh');
  pianoRounds('high',10,(r,next)=>{
    const a=60+Math.floor(Math.random()*13); let b=a;
    while(b===a) b=60+Math.floor(Math.random()*13);
    let done=false;
    app.innerHTML=`${topbar('piano','↕️ Hoch oder tief?')}${dots(10,r)}
    <div class="pstage"><p class="ptask">Ist der <b>zweite</b> Ton höher oder tiefer?</p>
    <div class="ctrl"><button class="btn round sun" id="again" aria-label="Nochmal hören">🔊</button></div>
    <div class="ctrl"><button class="btn big" id="hi">⬆️ höher</button><button class="btn big" id="lo">⬇️ tiefer</button></div>
    <p class="fb" aria-live="polite"></p></div>`;
    const play=()=>{const t=pianoCtx().currentTime+.1; PLAYING.add(playNote(a,.7,t)); PLAYING.add(playNote(b,.7,t+.9));};
    whenPiano(()=>later(play,200));
    document.getElementById('again').onclick=play;
    const ans=up=>{if(done) return; done=true; const ok=(b>a)===up; logPiano('high',`${deName(a)} → ${deName(b)}`,ok,up?'höher':'tiefer');
      const fb=app.querySelector('.fb'); fb.textContent=ok?bravo():`Der zweite Ton war ${b>a?'höher':'tiefer'}.`;
      if(ok){addStars(1); starFly(document.getElementById(up?'hi':'lo'));} else play();
      later(()=>next(ok),ok?1200:2600);};
    document.getElementById('hi').onclick=()=>ans(true);
    document.getElementById('lo').onclick=()=>ans(false);
  });
}

/* Noten lesen: Note sehen, genau diese Taste drücken */
function readStep(act,m,head,onDone){
  const n=whiteFit(), bass=act==='readb', need=act==='read'?5:bass?8:13, low=bass?48:60, five=bass===(m<57)?fiveFinger(m):0;
  if(n<need) return rotateAct(head,onDone,()=>readStep(act,m,head,onDone));
  let tries=0, done=false;
  app.innerHTML=`${head}<div class="pstage">${staffSVG([{m,d:4}],{width:160,x0:96,bass})}<p class="ptask">Welche Taste ist das?</p>${handLine(bass?'l':'r')}<p class="fb" aria-live="polite"></p></div>
  ${keyboardHTML(low,whitesFrom(low,Math.max(need,Math.min(n,15))),false)}`;
  const fb=app.querySelector('.fb'), key=`piano:read|${m}`;
  const kb=attachKeyboard(app,{onDown:x=>{
    if(done) return;
    if(x===m){done=true; logPiano(act,deName(m)+midiOctave(m),tries===0,null,key); kb.flash(x,'good');
      if(tries===0){addStars(1); starFly(app.querySelector('.staff'));}
      kb.finger(m,five,bass?'l':'r'); fb.textContent=`${bravo()} Das ist ${deName(m)}.${five?fingerText(m):''}`; later(()=>onDone(tries===0),1200);}
    else{if(tries===0) logPiano(act,deName(m)+midiOctave(m),false,deName(x)+midiOctave(x),key); tries++; kb.flash(x,'bad');
      fb.textContent=deName(x)===deName(m)?'Richtiger Name, aber andere Oktave!':`Das ist ${deName(x)}. Die Note heisst ${deName(m)}. Wo ist ${deName(m)}?`;
      if(tries>=2){kb.mark(m,'hintk'); kb.finger(m,five,bass?'l':'r');}}
  }});
  kb.expect([m]);
}
function pianoRead(act){
  pianoPage('p'+act);
  const pool=act==='read'?[60,62,64,65,67]:act==='readb'?[48,50,52,53,55,57,59,60]:[60,62,64,65,67,69,71,72,74,76,77,79,81]; let last=0;
  pianoRounds(act,10,(r,next)=>{let m; do m=pick(act!=='read2'&&r<4?pool.slice(0,3):pool); while(m===last); last=m;
    readStep(act,m,topbar('piano',PA(act).icon+' '+PA(act).name)+dots(10,r),next);});
}

/* Rhythmus: hören, dann im Takt auf die Trommel tippen */
function pianoRhythm(){
  pianoPage('prhythm');
  const bpm=80, spb=60/bpm, rounds=shuffle(RHYTHMS).slice(0,6);
  pianoRounds('rhythm',6,(r,next)=>{
    const pat=rounds[r], beats=pat.reduce((a,b)=>a+b,0);
    let phase='idle', taps=[], start=0;
    app.innerHTML=`${topbar('piano','🥁 Rhythmus klopfen')}${dots(6,r)}
    <div class="pstage">${rhythmSVG(pat)}<p class="ptask" id="pt">Hör zuerst zu.</p>
    <div class="ctrl"><button class="btn sun" id="listen">👂 Anhören</button><button class="btn" id="go" disabled>🥁 Jetzt ich</button></div>
    <button class="drum" id="drum" aria-label="Trommel">🥁</button><p class="fb" aria-live="polite"></p></div>`;
    const pt=document.getElementById('pt'), drum=document.getElementById('drum'), fb=app.querySelector('.fb');
    const times=t0=>{let t=t0; return pat.map(d=>{const x=t; t+=d*spb; return x;});};
    const countIn=t0=>{for(let i=0;i<4;i++) click(ctxAt(t0+i*spb),i===0);};
    document.getElementById('listen').onclick=()=>{
      const t0=pnow()+.2; countIn(t0); const s=t0+4*spb;
      times(s).forEach(t=>PLAYING.add(playNote(72,.15,ctxAt(t))));
      pt.textContent='1, 2, 3, 4 … und jetzt kommt der Rhythmus.';
      later(()=>{document.getElementById('go').disabled=false; pt.textContent='Jetzt du! Tipp auf «Jetzt ich».';},(4+beats)*spb*1000+400);
    };
    document.getElementById('go').onclick=()=>{
      if(phase!=='idle') return; phase='count';
      const t0=pnow()+.2; countIn(t0); start=t0+4*spb; taps=[];
      pt.textContent='1, 2, 3, 4 … dann klopf auf die Trommel!';
      later(()=>{phase='tap'; pt.textContent='Klopf jetzt!';},(4*spb-.3)*1000);
      later(()=>{
        phase='done';
        const sc=scoreTiming(times(start),taps), ok=sc.pct>=70;
        app.querySelector('.rhy').outerHTML=rhythmSVG(pat,sc.res);
        logPiano('rhythm',pat.join('-'),ok,`${sc.perfect} genau, ${sc.good} knapp, ${sc.miss} verpasst`);
        fb.textContent=ok?`${bravo()} ${sc.pct} %`:`${sc.pct} %. Grün = genau, gelb = knapp, rot = verpasst.`;
        if(ok){addStars(1); starFly(drum);}
        later(()=>next(ok),ok?1600:3000);
      },(4+beats+1)*spb*1000+300);
    };
    drum.addEventListener('pointerdown',e=>{e.preventDefault(); pop(drum); if(phase==='tap'||phase==='count'){taps.push(pnow()-.03); PLAYING.add(playNote(72,.12));}});
    // auch auf dem echten Klavier: jede Taste zählt als Klopfen
    LIVE.kb={down:(m,t)=>{pop(drum); if(phase==='tap'||phase==='count') taps.push(t);},up:()=>{}}; liveChip();
    loadPiano();
  });
}

/* Nachspielen: Töne hören und auf der Tastatur wiederholen */
/* o (Erwachsene): {lv: Stufe, seq: Runde → Töne}; dann ist der erste Ton gegeben und die Tastatur geht über eine Oktave */
function pianoEcho(o){
  const act=o?'echo2':'echo';
  if(!o) pianoPage('pecho');
  const pool=[60,62,64,65,67];
  pianoRounds(act,8,(r,next)=>{
    const seq=o?o.seq(r):Array.from({length:2+Math.min(2,Math.floor(r/3))},()=>pick(pool)), len=seq.length;
    let pos=0, tries=0, done=false;
    app.innerHTML=`${o?topbar('pecho2','🎧 Melodien nachspielen'):topbar('piano','🦜 Nachspielen')}${dots(8,r)}
    <div class="pstage"><p class="ptask">Hör gut zu und spiel die ${len} Töne nach.${o?` Der erste ist <b>${deName(seq[0])}</b>.`:''}</p>${o?'':handLine('r')}
    <div class="ctrl"><button class="btn round sun" id="again" aria-label="Nochmal hören">🔊</button></div><p class="fb" aria-live="polite"></p></div>
    ${keyboardHTML(60,o?72:67,true)}`;
    const fb=app.querySelector('.fb');
    let kb=null;
    const play=()=>{const t=pianoCtx().currentTime+.15; seq.forEach((m,i)=>{PLAYING.add(playNote(m,.5,t+i*.6)); later(()=>{const k=kb.keyEl(m); if(k&&tries>=1){k.classList.add('lit'); later(()=>k.classList.remove('lit'),450);}},(i*.6+.15)*1000);}); pos=0; if(kb) kb.expect([seq[0]]);};
    kb=attachKeyboard(app,{onDown:m=>{
      if(done) return;
      if(m===seq[pos]){pos++; kb.expect([seq[pos]||0]); if(pos===seq.length){done=true; logPiano(act,seq.map(deName).join(' '),tries===0,null); if(tries===0){addStars(1); starFly(app.querySelector('.ptask'));} fb.textContent=bravo(); later(()=>next(tries===0),1300);}}
      else{if(tries===0) logPiano(act,seq.map(deName).join(' '),false,deName(m)+' statt '+deName(seq[pos])); tries++; kb.flash(m,'bad'); pos=0;
        fb.textContent=tries>=2?`Es war: ${seq.map(deName).join(' – ')}. Probier es nochmal.`:'Fast! Hör nochmal zu, jetzt leuchten die Tasten mit.'; later(play,900);}
    }});
    if(!o) pool.forEach(m=>kb.finger(m,fiveFinger(m)));
    document.getElementById('again').onclick=play;
    whenPiano(()=>later(play,300));
  },o?o.lv:'');
}

/* Akkorde: drei Tasten gleichzeitig */
function pianoChord(){
  pianoPage('pchord');
  pianoRounds('chord',8,function chordStep(r,next){
    const n=whiteFit();
    const c=CHORDS[r%CHORDS.length], target=c.notes.map(noteMidi), help=r<CHORDS.length;
    let pressed=[], done=false, tries=0;
    if(n<9) return rotateAct(topbar('piano','🎶 Akkorde'),next,()=>chordStep(r,next));
    app.innerHTML=`${topbar('piano','🎶 Akkorde')}${dots(8,r)}
    <div class="pstage"><p class="ptask">Spiel <b>${c.name}</b>: ${c.notes.map(x=>deName(noteMidi(x))).join(' – ')}</p>
    <p class="hint">${help?'Drück die leuchtenden Tasten gleichzeitig.':'Jetzt ohne Leuchttasten!'}</p>${handLine('r','Finger 1, 3 und 5')}
    <div class="ctrl"><button class="btn small" id="again">${plain('🔊 Anhören')}</button></div><p class="fb" aria-live="polite"></p></div>
    ${keyboardHTML(60,whitesFrom(60,Math.min(n,15)),false)}`;
    const fb=app.querySelector('.fb');
    const show=()=>target.forEach((x,i)=>{kb.mark(x,'hintk'); kb.finger(x,[1,3,5][i]);});
    const kb=attachKeyboard(app,{onDown:(m,t)=>{
      if(done) return;
      pressed=pressed.filter(p=>t-p.t<.5).concat({m,t});
      if(chordOK(target,pressed)){done=true; logPiano('chord',c.name,tries===0,null); if(tries===0){addStars(1); starFly(app.querySelector('.ptask'));} fb.textContent=bravo()+' Schön!'; later(()=>next(tries===0),1300);}
      else if(!target.includes(m)){if(tries===0) logPiano('chord',c.name,false,deName(m)); tries++; kb.flash(m,'bad'); fb.textContent=`${deName(m)} gehört nicht dazu.`; if(tries>=2) show();}
    },onUp:m=>{pressed=pressed.filter(p=>p.m!==m);}});
    kb.expect(target);
    if(help) show();
    document.getElementById('again').onclick=()=>{const t=pianoCtx().currentTime+.05; target.forEach(m=>PLAYING.add(playNote(m,1.2,t)));};
  });
}

/* ---------- Lieder ---------- */
const SONG_MODES={parts:{icon:'🧩',name:'Stück für Stück',sub:'Kurze Teile hören und nachspielen, am Schluss das ganze Lied'},
  light:{icon:'💡',name:'Leuchttasten',sub:'Die nächste Taste leuchtet, die Musik wartet auf dich'},
  notes:{icon:'🎼',name:'Noten',sub:'Lies die Noten, die Musik wartet auf dich'},
  beat:{icon:'🎵',name:'Im Takt',sub:'Die Noten fallen auf die Tasten, die Band spielt mit'}};
function songMenu(id){
  const s=SG(id);
  app.innerHTML=`${topbar('piano',s.icon+' '+s.title)}
  <div class="list">
  <button class="btn tile" id="listen"><span class="icon" style="background:var(--sun)">👂</span><span class="tx"><span class="name">Anhören</span><span class="meta">So klingt das Lied</span></span></button>
  ${Object.entries(SONG_MODES).map(([m,x])=>`<button class="btn tile" data-go="psongplay:${id}:${m}"><span class="icon" style="background:var(--grape)">${x.icon}</span>
    <span class="tx"><span class="name">${x.name} ${medalBadge(`song:${id}:${m}`)}</span><span class="meta">${x.sub}${bestOf(`song:${id}:${m}`)?` · Bestes Ergebnis: ${bestOf(`song:${id}:${m}`)} %`:''}</span></span></button>`).join('')}
  </div>${fingerGuide('r')}`;
  /* Anhören: der Knopf wird während des Lieds zu «Stopp» */
  const lb=document.getElementById('listen'), lIcon=lb.querySelector('.icon'), lName=lb.querySelector('.name'), lMeta=lb.querySelector('.meta');
  let playing=0;
  const reset=()=>{clearTimeout(playing); playing=0; lIcon.textContent='👂'; lName.textContent='Anhören'; lMeta.textContent='So klingt das Lied';};
  lb.onclick=()=>{
    if(playing){stopAllNotes(); reset(); return;}
    lIcon.textContent='⏹'; lName.textContent='Stopp'; lMeta.textContent='Tippe hier, um das Lied anzuhalten';
    const notes=parseSong(s.notes), spb=60/s.tempo;
    playing=later(reset,(songLength(notes)*spb+.5)*1000);
    whenPiano(()=>{if(!playing) return; stopAllNotes(); const t0=pianoCtx().currentTime+.15;
      notes.forEach(n=>PLAYING.add(playNote(n.m,n.d*spb*.95,t0+n.t*spb)));});
  };
}
function songPlay(id,mode,small){
  const s=SG(id), notes=parseSong(s.notes), n=small?15:whiteFit(); // small: trotz wenig Platz spielen, mit schmalen Tasten
  pianoPage(`psongplay:${id}:${mode}`);
  const win=keyboardWindow(notes,n);
  const head=topbar('psong:'+id,`${SONG_MODES[mode].icon} ${s.title}`);
  if(!win) return rotateStep(head,'Trotzdem hier spielen',()=>{pianoRedraw=null; songPlay(id,mode,true);},()=>go(pianoRoute));
  const flats=/b\d/.test(s.notes);
  const finish=(pct,errors)=>{
    stopAllNotes();
    logAnswer('song:'+id,s.title,'p-song',pct>=75,errors?`${errors} Fehler (${SONG_MODES[mode].name})`:null); save();
    testEnd(`song:${id}:${mode}`,s.title,'psong:'+id,Math.round(pct),100,`psongplay:${id}:${mode}`,true);
  };
  if(mode==='beat') return songBeat(s,notes,win,head,finish);
  if(mode==='parts') return songPieces(s,notes,win,head,finish);
  // Warte-Modi: nächster Ton leuchtet (light) oder steht in den Noten (notes)
  let pos=0, errors=0, wrongHere=0;
  app.innerHTML=`${head}<div class="pstage">
    ${mode==='notes'?'<div id="sw"></div>':'<p class="ptask" id="nn"></p>'}<p class="hands" id="hl"></p>
    <div class="progress"><span id="pg"></span></div><p class="fb" aria-live="polite"></p></div>
    ${keyboardHTML(win.from,win.to,mode==='light'?'all':false)}`;
  const fb=app.querySelector('.fb');
  const show=()=>{
    kb.unmark('next'); kb.unmark('hintk'); kb.noFingers();
    document.getElementById('pg').style.width=Math.round(pos/notes.length*100)+'%';
    if(pos>=notes.length) return;
    const cur=notes[pos]; kb.expect([cur.m]); document.getElementById('hl').innerHTML=handHTML('r',cur.f);
    if(mode==='light'){kb.mark(cur.m,'next'); kb.finger(cur.m,cur.f); document.getElementById('nn').textContent=deName(cur.m);}
    else{const from=Math.max(0,pos-1), part=notes.slice(from,from+8).map((x,i)=>({...x,cls:from+i===pos?'cur':from+i<pos?'past':''}));
      document.getElementById('sw').innerHTML=staffSVG(part,{dx:36,flats,fingers:true});}
    wrongHere=0;
  };
  const kb=attachKeyboard(app,{onDown:m=>{
    if(pos>=notes.length) return;
    if(m===notes[pos].m){pos++; fb.textContent=''; show();
      if(pos>=notes.length){fb.textContent=bravo()+' Geschafft!'; later(()=>finish(Math.max(0,100-errors*100/notes.length),errors),1200);}}
    else{errors++; wrongHere++; kb.flash(m,'bad'); fb.textContent=deName(m)===deName(notes[pos].m)?`Richtiger Ton, aber zu ${m>notes[pos].m?'hoch':'tief'}. Such das andere ${deName(m)}.`:mode==='light'?'Die leuchtende Taste!':`Das ist ${deName(m)}.`;
      if(mode==='notes'&&wrongHere>=2){kb.mark(notes[pos].m,'hintk'); kb.finger(notes[pos].m,notes[pos].f);}}
  }});
  show();
}
/* Stück für Stück: die App spielt einen kurzen Teil vor (Tasten leuchten mit), das Kind spielt ihn nach
   (nächste Taste leuchtet, die Musik wartet). Nach allen Teilen einmal das ganze Lied. Ergebnis wie Leuchttasten. */
function songPieces(s,notes,win,head,finish){
  const parts=splitSong(notes,s.beats||4), spb=60/(s.tempo*.8);
  let p=0, pos=0, errors=0, played=0, phase='listen';
  app.innerHTML=`${head}<div class="pstage"><p class="ptask" id="pt"></p><p class="hands" id="hl">${handHTML('r')}</p>
    <div class="ctrl"><button class="btn small" id="again">🔊 Nochmal vorspielen</button></div>
    <div class="progress"><span id="pg"></span></div><p class="fb" aria-live="polite"></p></div>
    ${keyboardHTML(win.from,win.to,'all')}`;
  const pt=document.getElementById('pt'), fb=app.querySelector('.fb'), againB=document.getElementById('again');
  const whole=()=>p>=parts.length, cur=()=>whole()?notes:parts[p];
  const progress=()=>{document.getElementById('pg').style.width=Math.round(Math.min(p,parts.length)/(parts.length+1)*100)+'%';};
  const mark=()=>{kb.unmark('next'); kb.noFingers(); const n=phase==='play'&&cur()[pos];
    document.getElementById('hl').innerHTML=handHTML('r',n?n.f:0);
    if(n){kb.mark(n.m,'next'); kb.finger(n.m,n.f); kb.expect([n.m]);}};
  function listen(){
    phase='listen'; pos=0; mark(); stopAllNotes(); progress();
    pt.innerHTML=`Teil ${p+1} von ${parts.length}: <b>Hör zu</b> 👂`; fb.textContent='';
    const part=cur(), t0=part[0].t;
    whenPiano(()=>{const c=pianoCtx().currentTime+.2;
      part.forEach(n=>PLAYING.add(playNote(n.m,n.d*spb*.9,c+(n.t-t0)*spb)));});
    part.forEach(n=>later(()=>{const k=kb.keyEl(n.m); if(k){kb.noFingers(); kb.finger(n.m,n.f); k.classList.add('lit'); later(()=>k.classList.remove('lit'),Math.max(150,n.d*spb*800));}},200+(n.t-t0)*spb*1000));
    const end=part[part.length-1]; later(play,200+(end.t+end.d-t0)*spb*1000+300);
  }
  function play(){
    phase='play'; pos=0;
    pt.innerHTML=whole()?'<b>Jetzt das ganze Lied!</b> 🎉':`Teil ${p+1} von ${parts.length}: <b>Jetzt du!</b> 🎹`;
    fb.textContent='Spiel die leuchtende Taste.'; mark();
  }
  againB.onclick=()=>{if(!whole()&&phase==='play') listen();};
  const kb=attachKeyboard(app,{onDown:m=>{
    if(phase!=='play') return;
    const part=cur();
    if(m===part[pos].m){pos++; played++; fb.textContent=''; mark();
      if(pos>=part.length){
        phase='done'; kb.unmark('next');
        if(whole()){fb.textContent=bravo()+' Du kannst das ganze Lied!'; later(()=>finish(Math.max(0,100-errors*100/played),errors),1400);}
        else{p++; fb.textContent=bravo()+(whole()?' Alle Teile geschafft!':' Weiter zum nächsten Teil.'); progress();
          later(()=>{if(whole()){againB.hidden=true; play();} else listen();},1400);}
      }}
    else{errors++; kb.flash(m,'bad'); fb.textContent=`Das ist ${deName(m)}. Die leuchtende Taste ist ${deName(part[pos].m)}.`;}
  }});
  listen();
}
/* Im Takt: Noten fallen auf die Tasten zu, dazu spielt die Band. Jeder Treffer leuchtet sofort, Treffer am Stück zählen als Serie.
   s: {tempo, beats, up, key, style, ch}; notes: [{m, d, t, l}] (l = linke Hand); o.speed: festes Tempo (Lektionen), sonst wählbar.
   Bewertung am Schluss mit scoreSong. */
const SPEEDS=[.6,.8,1];
function songBeat(s,notes,win,head,finish,o={}){
  const sp=o.speed||SPEEDS[+(data.prefs.pianoSpeed??0)]||.6, bpm=Math.round(s.tempo*sp), spb=60/bpm, pre=s.beats===3?3:4;
  app.innerHTML=`${head}
  <div class="pbar">${o.speed?'':`<span class="small">Tempo:</span>${SPEEDS.map((x,i)=>`<button class="btn small${x===sp?' sun':''}" data-sp="${i}">${plain(['🐢 langsam','🚶 mittel','🐇 schnell'][i])}</button>`).join('')}`}
  <button class="btn small" id="band" aria-pressed="${bandOn()}">${plain('🥁 Band')} ${bandOn()?'an':'aus'}</button>
  <button class="btn small sun" id="start">▶ Start</button><span class="hands">${handHTML(notes.some(n=>n.l)?notes.some(n=>!n.l)?'b':'l':'r')}</span></div>
  <div class="lane" id="lane"><div class="hitline"></div><p class="combo" id="combo" aria-live="off"></p><p class="lanehint" id="lh">${o.hint?o.hint+'<br>':''}${liveOn()?'Spiel einen Ton zum Starten.':'Tipp auf ▶ Start.'} Triff jede Note, wenn sie die Linie berührt. Die Zahl ist der Finger.</p></div>
  ${keyboardHTML(win.from,win.to,'all')}`;
  app.querySelectorAll('[data-sp]').forEach(b=>b.onclick=()=>{data.prefs.pianoSpeed=+b.dataset.sp; save(); go(pianoRoute);});
  const lane=document.getElementById('lane'), startB=document.getElementById('start'), bandB=document.getElementById('band'), combo=document.getElementById('combo');
  const exp=notes.map(n=>({m:n.m,t:n.t*spb})), presses=[], done=new Set(); let t0=0, running=false, els=[], row=0;
  bandB.onclick=()=>{if(running) return; data.prefs.band=!bandOn(); save(); bandB.textContent=plain('🥁 Band '+(bandOn()?'an':'aus')); bandB.setAttribute('aria-pressed',bandOn());};
  const kb=attachKeyboard(app,{onDown:(m,t,key,live)=>{
    if(!running){if(live&&!startB.disabled) begin(); return;}
    const at=t-t0, i=hitNote(exp,done,m,at);
    if(i<0){
      // ein gehaltener Ton kann über das Mikrofon beim nächsten Trommelschlag nochmal auftauchen: kein Fehler
      if(LIVE.kind==='mic'&&exp.some((n,k)=>done.has(k)&&n.m===m&&at>n.t&&at<n.t+notes[k].d*spb+.35)) return;
      if(at>-.5){presses.push({m,t:at}); row=0; combo.textContent=''; kb.flash(m,'bad');} return;}
    presses.push({m,t:at}); done.add(i); row++;
    const good=Math.abs(exp[i].t-at)<=.15; els[i].classList.add(good?'perfect':'good'); kb.flash(m,'good');
    combo.textContent=row>=3?`🔥 ${row}`:good?'Genau!':at<exp[i].t?'Etwas früh':'Etwas spät'; pop(combo);
  }});
  async function begin(){
    startB.disabled=true; bandB.disabled=true;
    await loadPiano(); if(!document.contains(lane)) return;
    pianoBusy=true; let H=0, W=0, pxb=0;
    // nur Text in den Noten (Fingerzahl): Elemente darin würden in jedem Bild neu gestaltet und halbieren die Bildrate
    els=notes.map(n=>{const d=document.createElement('div');
      d.className='fnote'+(isBlack(n.m)?' blk':'')+(n.l?' lh':''); d.textContent=n.f||deName(n.m); lane.appendChild(d); return d;});
    // Noten über ihre Tasten setzen; nach dem Drehen nochmal, ohne das Lied zu unterbrechen
    const place=()=>{H=lane.clientHeight; W=lane.clientWidth; pxb=H/4; const lr=lane.getBoundingClientRect();
      els.forEach((d,i)=>{const n=notes[i], k=kb.keyEl(n.m).getBoundingClientRect();
        d.style.left=(k.left-lr.left+2)+'px'; d.style.width=(k.width-4)+'px'; d.style.height=Math.max(10,n.d*pxb-4)+'px';});};
    t0=pnow()+pre*spb+.3; running=true;
    for(let i=0;i<pre;i++) click(ctxAt(t0-pre*spb+i*spb),i===0);
    const total=songLength(notes), listening=!!LIVE.ear, band=bandOn();
    if(band){if(listening) LIVE.ear.low=BAND_LOW; playBand(bandFor(s,notes),spb,ctxAt(t0),!listening);}
    // hört das Mikrofon zu, würde der Klick stören: dann blinkt die Linie im Takt
    else if(!listening) for(let b=0;b<total;b+=1) click(ctxAt(t0+b*spb),(b-(s.up||0))%s.beats===0);
    const lh=document.getElementById('lh');
    const frame=()=>{
      const beat=(pnow()-t0)/spb;
      if(lane.clientHeight!==H||lane.clientWidth!==W) place();
      els.forEach((d,i)=>{const n=notes[i], y=H-(n.t-beat)*pxb-n.d*pxb; d.style.transform=`translateY(${y}px)`;
        if(!done.has(i)&&!d.classList.contains('miss')&&beat*spb>exp[i].t+.32){d.classList.add('miss'); row=0; combo.textContent='';}});
      lh.textContent=beat<0?Math.min(pre,Math.max(1,pre+1+Math.floor(beat))):''; lh.classList.toggle('count',beat<0);
      lane.classList.toggle('pulse',beat>-pre&&((beat%1)+1)%1<.2);
      if(LIVE.ear){let near=null; for(const n of notes) if(!near||Math.abs(n.t-beat)<Math.abs(near.t-beat)) near=n;
        const ms=[...new Set(notes.filter(n=>Math.abs(n.t-near.t)<.01).map(n=>n.m))]; if(ms.join()!==(LIVE.expect||[]).join()) kb.expect(ms);}
      if(beat<total+Math.max(.5,.4/spb)) pianoRaf=requestAnimationFrame(frame);
      else{
        running=false; if(LIVE.ear) LIVE.ear.low=0;
        const sc=scoreSong(exp,presses);
        lastTake={s,notes,presses,spb};
        finish(sc.pct,sc.miss+sc.extra);
      }
    };
    pianoRaf=requestAnimationFrame(frame);
  }
  startB.onclick=()=>{if(!running&&!startB.disabled) begin();};
}

/* Weihnachts-Sticker: alle Weihnachtslieder in einem Modus mit mindestens 75 % gespielt */
EXTRA_END.push(key=>{
  if(!key.startsWith('song:')||data.stickers.includes(XMAS_STICKER[0])) return '';
  const all=SONGS.filter(s=>s.xmas).every(s=>Object.keys(SONG_MODES).some(m=>bestOf(`song:${s.id}:${m}`)>=75));
  if(!all) return '';
  data.stickers.push(XMAS_STICKER[0]); save();
  return `<p class="newstk">Alle Weihnachtslieder gespielt! Spezial-Sticker: <span class="big">${XMAS_STICKER[0]}</span> ${XMAS_STICKER[1]}</p>`;
});

SUBJECTS.push({id:'piano',icon:'🎹',name:'Klavier',color:'var(--c-pi)',shade:'var(--c-pi-d)',
  pages:['piano','pfree','plearn','pname','pfind','pfind2','phigh','pread','pread2','prhythm','pecho','pchord','psong','psongplay','preadb','pconnect','pguide','ppiece','pscore','pinfo','pband','ploop','pstats','plesson','ptriad','pjam','pjamplay','psight','pinter','pmood','pecho2'],
  resume:(s,id)=>s==='psong'||s==='psongplay'?'psong:'+id:['ppiece','pscore','pband','ploop'].includes(s)?'ppiece:'+id:s==='pinfo'?'pinfo:'+id:s==='plesson'?'plesson:'+id:s==='pjamplay'?'pjam':['piano','pconnect','pguide','pstats'].includes(s)?null:s,
  resumeName:r=>{const [s,id]=r.split(':');
    if(s==='psong'){const x=SG(id); return x&&x.title;}
    if(s==='ppiece'){const x=PC(id); return x&&x.title;}
    if(s==='plesson'){const x=lessonOf(id); return x&&'Lektion: '+x.title;}
    if(s==='pinfo'){const x=INFOS[id]; return x&&x.title;}
    const x=PA(s.slice(1)); return x&&x.name;},
  meta:()=>{
  const n=SONGS.filter(s=>Object.keys(SONG_MODES).some(m=>bestOf(`song:${s.id}:${m}`)>=75)).length;
  return n?`${n} von ${SONGS.length} Liedern gespielt`:'Tasten, Noten und Lieder';}});
Object.assign(ROUTES,{
  piano:()=>pianoHome(), pfree:x=>pianoFree(x),
  plearn:()=>pianoLearn(), pname:()=>{pianoPage('pname'); pianoName();},
  pfind:()=>pianoFind('find'), pfind2:()=>pianoFind('find2'), phigh:()=>pianoHigh(),
  pread:()=>pianoRead('read'), pread2:()=>pianoRead('read2'), preadb:()=>pianoRead('readb'),
  prhythm:()=>pianoRhythm(), pecho:()=>pianoEcho(), pchord:()=>pianoChord(),
  psong:id=>songMenu(id), psongplay:(id,mode)=>songPlay(id,mode)
});
/* Heute üben: Tasten finden und Noten lesen aus der Wiederholung */
PRACTICE_SOURCES.push({id:'piano',share:2,
  info:()=>pickPrefix(data,'piano:',today(),PRACTICE_N),
  pick:n=>pickPrefix(data,'piano:',today(),n,shuffle).list.map(x=>{const [kind,v]=x.key.slice(6).split('|'); return {kind,v};}),
  label:t=>t.kind==='read'?'🎹 Klavier · Note → Taste':t.kind==='name'?'🎹 Klavier · Noten benennen':'🎹 Klavier · Tasten finden',
  step:(t,head,next)=>{
    const done=ok=>{livePracticeEnd(); next(ok);};
    if(t.kind==='name'){audioType('playback'); return nameStep('name',+t.v,head,done);}
    livePractice(()=>t.kind==='read'?readStep(+t.v<60?'readb':'read2',+t.v,head,done):findStep(BLACK_NAMES.includes(t.v)?'find2':'find',t.v,head,done));
  }});

/* Eltern: Lieder pro Modus, Übungen, verwechselte Tasten und Noten */
function pianoParentsHTML(){
  const rows=SONGS.map(s=>`<tr><td>${s.icon} ${s.title}</td>${Object.keys(SONG_MODES).map(m=>`<td>${bestOf(`song:${s.id}:${m}`)?medalBadge(`song:${s.id}:${m}`)+' '+bestOf(`song:${s.id}:${m}`)+' %':'–'}</td>`).join('')}</tr>`).join('');
  const acts=PIANO_ACTS.filter(a=>a.id!=='free'&&bestOf('piano:'+a.id)).map(a=>`${a.icon} ${a.name} ${medalBadge('piano:'+a.id)} ${bestOf('piano:'+a.id)} %`);
  const les=LESSONS.kid.filter(l=>bestOf('lesson:'+l.id)).map(l=>`${l.icon} ${l.title} ${bestOf('lesson:'+l.id)} %`);
  return `<h3>Lektionen</h3><p class="small">${les.length?`${les.length} von ${LESSONS.kid.length} gemacht: ${les.join(' · ')}`:'Noch keine Lektion gemacht.'}</p>
  <h3>Lieder</h3>
  <div class="tblwrap"><table class="hardtbl"><thead><tr><th>Lied</th><th>🧩 Stück&shy;weise</th><th>💡 Leucht&shy;tasten</th><th>🎼 Noten</th><th>🎵 Im Takt</th></tr></thead><tbody>${rows}</tbody></table></div>
  <h3>Wo passieren Fehler?</h3>
  ${subjectStatsHTML('piano',{answer:c=>c.k==='p-read'||c.k==='p-find'?`gedrückt: <b>${c.a}</b>`:c.k==='p-ear'?`gewählt/gespielt: <b>${c.a}</b>`:c.a})}
  ${acts.length?`<h3>Übungen</h3><p class="small">${acts.join(' · ')}</p>`:''}`;
}
PARENT_TABS.push({label:'🎹 Klavier',html:pianoParentsHTML});
