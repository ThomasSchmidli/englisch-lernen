/* Echtes Klavier (z. B. Yamaha P-145BT) verbinden: über das Mikrofon oder, wo der Browser es kann, über MIDI.
   Safari auf iPad und iPhone kennt kein MIDI, darum ist dort das Mikrofon der normale Weg (Erkennung in js/pitch.js).
   Was gespielt wird, geht an die Tastatur, die gerade auf der Seite ist (attachKeyboard in js/piano.js meldet sich bei LIVE.kb an).
   Einstellungen pro Gerät unter eigenem Schlüssel: who 'kid'|'grown', input ''|'mic'|'midi', dev = gewähltes Mikrofon. */
const LIVEKEY='englisch-lernen-klavier';
let liveOpts={who:'kid',input:'',dev:''};
try{Object.assign(liveOpts,JSON.parse(localStorage.getItem(LIVEKEY)||'{}'));}catch(e){}
function saveLive(){try{localStorage.setItem(LIVEKEY,JSON.stringify(liveOpts));}catch(e){}}

const LIVE={kind:'',name:'',kb:null,busy:false,ear:null,stream:null,nodes:[],midi:null,ups:new Map(),watch:new Set(),soundEnd:0};
const liveOn=()=>!!LIVE.kind;
const canMic=()=>!!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia);
const canMidi=()=>typeof navigator.requestMIDIAccess==='function';
const liveChanged=()=>{LIVE.watch.forEach(f=>f()); liveChip();};

/* Ein Ton vom echten Klavier. ago: wie lange der Anschlag schon her ist (Sekunden) */
function liveDown(m,ago=0){
  clearTimeout(LIVE.ups.get(m)); LIVE.ups.delete(m);
  if(LIVE.kb) LIVE.kb.down(m,pnow()-ago);
}
function liveUp(m){if(LIVE.kb) LIVE.kb.up(m);}
/* Erwartete Töne: helfen der Erkennung bei Akkorden und Oktaven */
function liveExpect(ms){LIVE.expect=ms&&ms.length?ms:null; if(LIVE.ear) LIVE.ear.expect=LIVE.expect;}
/* Die App spielt selbst bis in s Sekunden: so lange nicht zuhören, sonst hört sie sich selbst */
function liveSound(s){if(LIVE.ear) LIVE.ear.mute(s+.15);}
function liveQuiet(){if(LIVE.ear) LIVE.ear.mutedUntil=Math.min(LIVE.ear.mutedUntil,(LIVE.ear.time()+.5)*LIVE.rate);}

/* ---------- Mikrofon ---------- */
const MIC_DELAY=.03;   // Weg vom Mikrofon bis zur App
let micSeq=0;          // nur der letzte Start zählt
/* Klavier per USB-Kabel: iPad und iPhone zeigen es als Mikrofon. Es ist viel sicherer als das Mikrofon im Gerät
   (kein Reden, kein Tastenklopfen), darum nimmt die App es von selbst, ausser jemand hat ein anderes gewählt. */
const USB_NAME=/yamaha|digital piano|p-?1\d\d|usb|piano/i, INNER=/ipad|iphone|macbook|built-?in|integriert|intern/i;
const isUsb=l=>USB_NAME.test(l||'')&&!INNER.test(l||'');
const usbOn=()=>LIVE.kind==='mic'&&isUsb(LIVE.name);
async function usbDevice(){
  try{return (await navigator.mediaDevices.enumerateDevices()).find(d=>d.kind==='audioinput'&&d.deviceId&&isUsb(d.label))||null;}catch(e){return null;}
}
async function micStart(){
  if(!canMic()) throw new Error('nomic');
  liveStop();
  const my=++micSeq, stale=()=>!onPiano||my!==micSeq;
  const ctx=pianoCtx(); audioType('play-and-record');
  // Alle Sprach-Filter aus: sie würden Klaviertöne als Geräusch wegfiltern
  const audio={echoCancellation:false,noiseSuppression:false,autoGainControl:false,channelCount:1};
  if(liveOpts.dev) audio.deviceId={ideal:liveOpts.dev};
  let stream;
  try{stream=await navigator.mediaDevices.getUserMedia({audio});}
  catch(e){audioType(onPiano?'playback':'auto'); throw e;}
  // Kabel eingesteckt, aber das Gerät hat sein eigenes Mikrofon gewählt: aufs Klavier wechseln
  if(!liveOpts.dev&&!isUsb((stream.getAudioTracks()[0]||{}).label)){
    const u=await usbDevice();
    if(u) try{const s2=await navigator.mediaDevices.getUserMedia({audio:{...audio,deviceId:{exact:u.deviceId}}}); stream.getTracks().forEach(t=>t.stop()); stream=s2;}catch(e){}
  }
  // inzwischen woanders hin gewechselt: Mikrofon gleich wieder freigeben
  const drop=()=>{stream.getTracks().forEach(t=>t.stop()); if(!onPiano) audioType('auto');};
  if(stale()) return drop();
  // eigener Audio-Thread, sonst (ältere Geräte) auf der Seite selbst
  let proc=null;
  if(ctx.audioWorklet&&window.AudioWorkletNode) try{
    if(!LIVE.worklet){await ctx.audioWorklet.addModule('js/ear-worklet.js'); LIVE.worklet=true;}
    proc=new AudioWorkletNode(ctx,'ear',{numberOfInputs:1,numberOfOutputs:1,channelCount:1,channelCountMode:'explicit'});
  }catch(e){}
  if(stale()) return drop();
  const wk=!!proc; if(!wk) proc=ctx.createScriptProcessor(1024,1,1);
  const src=ctx.createMediaStreamSource(stream), zero=ctx.createGain();
  zero.gain.value=0; src.connect(proc); proc.connect(zero); zero.connect(ctx.destination);
  LIVE.rate=ctx.sampleRate;
  const ear=makeListener(ctx.sampleRate,({notes,t})=>{
    const ago=ear.time()-t+MIC_DELAY;
    notes.forEach(m=>{liveDown(m,ago); LIVE.ups.set(m,setTimeout(()=>{LIVE.ups.delete(m); liveUp(m);},500));});
  });
  if(wk) proc.port.onmessage=e=>ear.push(e.data); else proc.onaudioprocess=e=>ear.push(e.inputBuffer.getChannelData(0));
  const track=stream.getAudioTracks()[0];
  track.onended=()=>{if(LIVE.stream===stream){liveStop(); liveChanged();}};
  Object.assign(LIVE,{kind:'mic',name:track.label||'Mikrofon',ear,stream,nodes:[src,proc,zero],used:true});
  ear.expect=LIVE.expect||null;
  liveOpts.input='mic'; saveLive(); keepAwake(); liveChanged();
}

/* ---------- MIDI (Chrome, Edge, Firefox; nicht in Safari) ---------- */
async function midiStart(){
  if(!canMidi()) throw new Error('nomidi');
  const acc=await navigator.requestMIDIAccess();
  liveStop();
  LIVE.midi=acc;
  const bind=()=>{
    const ins=[...acc.inputs.values()].filter(i=>i.state!=='disconnected'&&!/midi through/i.test(i.name||''));
    ins.forEach(i=>{i.onmidimessage=e=>{const x=parseMidi(e.data); if(x) x.on?liveDown(x.m):liveUp(x.m);};});
    LIVE.kind=ins.length?'midi':''; LIVE.name=ins.map(i=>i.name).join(', ');
    if(ins.length) keepAwake();
    liveChanged();
    return ins.length;
  };
  acc.onstatechange=()=>{if(LIVE.midi===acc) bind();};
  liveOpts.input='midi'; saveLive();
  if(!bind()) throw new Error('nodevice');
}

/* Kabel ein- oder ausgesteckt, während die App zuhört: neu wählen */
if(navigator.mediaDevices&&navigator.mediaDevices.addEventListener) navigator.mediaDevices.addEventListener('devicechange',async()=>{
  if(!onPiano||LIVE.kind!=='mic'||liveOpts.dev) return;
  const u=await usbDevice(); if(LIVE.kind==='mic'&&!!u!==usbOn()) micStart().catch(()=>{});
});

function liveStop(){
  LIVE.nodes.forEach(n=>{try{n.disconnect();}catch(e){}});
  const p=LIVE.nodes[1]; if(p){if(p.port) p.port.onmessage=null; else p.onaudioprocess=null;}
  if(LIVE.stream){LIVE.stream.getTracks().forEach(t=>t.stop()); audioType('playback');}
  if(LIVE.midi){LIVE.midi.onstatechange=null; LIVE.midi.inputs.forEach(i=>{i.onmidimessage=null;});}
  LIVE.ups.forEach(clearTimeout); LIVE.ups.clear();
  Object.assign(LIVE,{kind:'',name:'',ear:null,stream:null,nodes:[],midi:null});
}
const liveError=e=>{
  const n=e&&(e.name||''), m=e&&e.message;
  return n==='NotAllowedError'||n==='SecurityError'?'Der Zugriff ist nicht erlaubt. iPad und iPhone: Einstellungen → Apps → Safari → Mikrofon → «Erlauben», dann nochmal probieren.'
    :m==='nodevice'?'Kein Klavier gefunden. Ist es eingeschaltet und das USB-Kabel eingesteckt? Sobald es da ist, verbindet sich die App von selbst.'
    :n==='NotFoundError'||m==='nomic'?'Dieses Gerät hat kein Mikrofon, das die App benutzen kann.'
    :'Das Verbinden hat nicht geklappt. Probier es nochmal.';};

/* Bildschirm anlassen, solange am Klavier gespielt wird (die Hände sind nicht am Gerät) */
let wakeLock=null;
async function keepAwake(){try{if(navigator.wakeLock&&!wakeLock){wakeLock=await navigator.wakeLock.request('screen'); wakeLock.onrelease=()=>{wakeLock=null;};}}catch(e){}}
function letSleep(){if(wakeLock){wakeLock.release().catch(()=>{}); wakeLock=null;}}

/* Mikrofon nur auf den Klavier-Seiten: sonst zuhören aus (Englisch braucht es selbst) */
let onPiano=false;
ON_GO.push((s,sub)=>{
  const piano=!!sub&&sub.id==='piano';
  if(piano&&!onPiano&&pctx) audioType(LIVE.stream?'play-and-record':'playback');
  if(!piano){if(LIVE.stream) liveStop(); audioType('auto'); if(onPiano) letSleep();}
  if(piano&&liveOn()) keepAwake();
  onPiano=piano; liveDraw=null; LIVE.kb=null; LIVE.watch.clear(); liveExpect(null);
});
/* Klavier-Aufgabe in «Heute üben»: für diese eine Aufgabe zuhören, danach das Mikrofon wieder freigeben
   (Englisch braucht es selbst). Von selbst nur, wenn es seit dem Öffnen schon verbunden war; sonst über das Zeichen oben.
   draw zeichnet die Aufgabe; steht dort nur der Hinweis «Gerät drehen», braucht es ihn mit echtem Klavier nicht mehr. */
let liveDraw=null;
function livePractice(draw){
  onPiano=true; audioType('playback');
  liveDraw=()=>{if(app.querySelector('.rotate')) draw();};
  draw(); liveChip();
  if(!liveOn()&&LIVE.used&&liveOpts.input==='mic') micStart().then(()=>{if(liveOn()&&liveDraw) liveDraw();}).catch(liveChip);
}
function livePracticeEnd(){
  liveDraw=null; LIVE.kb=null; liveExpect(null); onPiano=false;
  if(LIVE.stream) liveStop();
  audioType('auto'); letSleep();
}
/* Nach dem Wechsel in eine andere App ist das Mikrofon oft tot: neu verbinden */
document.addEventListener('visibilitychange',()=>{
  if(!onPiano) return;
  // im Hintergrund nicht als «spielt Musik» gelten (Sperrbildschirm)
  if(pctx&&!LIVE.stream) audioType(document.visibilityState==='visible'?'playback':'auto');
  if(document.visibilityState!=='visible') return;
  if(LIVE.stream){const t=LIVE.stream.getAudioTracks()[0]; pianoCtx(); if(!t||t.readyState==='ended'||t.muted) micStart().catch(()=>{liveStop(); liveChanged();});}
  if(liveOn()) keepAwake();
});

/* Kleines Zeichen oben: verbunden oder nicht, Tippen öffnet die Verbindung */
function liveChip(){
  const top=app.querySelector('.top'); if(!top||!onPiano) return;
  let c=top.querySelector('.livechip');
  if(!liveOn()&&!liveOpts.input){if(c) c.remove(); return;}
  if(!c){c=document.createElement('button'); c.className='livechip'; top.insertBefore(c,top.lastElementChild);
    // in «Heute üben» direkt verbinden, sonst wäre die Runde weg
    if(!liveDraw) c.dataset.go='pconnect';
    else c.onclick=async()=>{if(liveOn()) return; const n=pageNo;
      try{await (liveOpts.input==='midi'?midiStart():micStart()); if(liveOn()&&liveDraw) liveDraw();}
      catch(e){const fb=app.querySelector('.fb'); if(n===pageNo&&liveDraw&&fb) fb.textContent=liveError(e);}};}
  c.classList.toggle('on',liveOn());
  c.textContent=LIVE.kind==='midi'||usbOn()?'🎹':liveOn()?'🎤':'🔌';
  c.setAttribute('aria-label',liveOn()?'E-Piano verbunden':'E-Piano nicht verbunden');
}

/* Hinweis auf der Klavier-Startseite */
function liveBannerHTML(){
  if(liveOn()) return `<button class="btn tile live on" data-go="pconnect"><span class="icon" style="background:var(--grass)">${LIVE.kind==='midi'||usbOn()?'🎹':'🎤'}</span>
    <span class="tx"><span class="name">E-Piano verbunden</span><span class="meta">Spiel auf deinem Klavier, die App ${LIVE.kind==='midi'?'liest mit':usbOn()?'hört über das USB-Kabel zu':'hört über das Mikrofon zu. Mit USB-Kabel geht es noch sicherer.'}</span></span></button>`;
  return `<button class="btn tile live" ${liveOpts.input?'id="relive"':'data-go="pconnect"'}><span class="icon" style="background:var(--sun)">🔌</span>
    <span class="tx"><span class="name">${liveOpts.input?'E-Piano wieder verbinden':'E-Piano verbinden'}</span><span class="meta">${liveOpts.input?'Einmal tippen, dann geht es los':'Alle Übungen und Lieder auf dem echten Klavier spielen'}</span></span></button>`;
}
function bindBanner(){
  const b=document.getElementById('relive'); if(!b) return;
  b.onclick=async()=>{b.disabled=true;
    try{await (liveOpts.input==='midi'?midiStart():micStart()); if(document.body.dataset.page==='piano') go('piano');}
    catch(e){if(document.body.dataset.page==='piano') go('pconnect:'+(liveOpts.input||'mic'));}};
}

/* Seite «E-Piano verbinden» mit Probe */
function pianoConnect(auto){
  pianoPage('pconnect');
  const ios=/iPhone|iPad/.test(navigator.userAgent)||(/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1);
  app.innerHTML=`${topbar('piano','🔌 E-Piano verbinden')}
  <div class="panel live-panel">
    <p class="lstate" id="lst" role="status"></p>
    <div class="row">
      ${canMic()?'<button class="btn sun" id="cmic">🎤 Die App hört zu</button>':''}
      ${canMidi()?'<button class="btn" id="cmidi">🎹 Per USB (MIDI)</button>':''}
      <button class="btn" id="coff" hidden>Trennen</button>
    </div>
    <p class="err" id="cerr" role="alert"></p>
    <div id="ctest" hidden>
      <div class="meter" id="cmw"><span id="cm"></span></div>
      <p class="ptask" id="cn">Spiel das mittlere C.</p>
      <p class="small" id="cu"></p>
      <p class="small" id="ch">Es ist das vierte C von links, ungefähr in der Mitte der Tastatur.</p>
      <label class="small" id="cdl" hidden>Mikrofon: <select id="cd"></select></label>
    </div>
    <details class="more" open><summary>So klappt es am besten</summary>
      <ul class="tips">
        <li><b>Am sichersten: USB-Kabel.</b> Stecker Typ B hinten am Klavier (Buchse USB TO HOST), das andere Ende ins Gerät: ${ios?'bei USB-C direkt, bei Lightning mit dem «Lightning auf USB»-Adapter':'USB-C oder USB-A'}. Dann oben auf «Die App hört zu» tippen. Die App nimmt das Klavier von selbst, Reden und Geräusche stören nicht.</li>
        <li><b>Ohne Kabel:</b> ${ios?'iPad oder iPhone':'Gerät'} auf den Notenhalter stellen, Klavier auf mittlere Lautstärke oder lauter, Klang «Grand Piano» (Knopf GRAND PIANO/FUNCTION kurz drücken). Mit Kopfhörern am Klavier hört das Mikrofon nichts.</li>
        <li><b>Reden</b> stört nur noch wenig. Laute Musik im Zimmer aber schon.</li>
        <li><b>Bluetooth</b> überträgt beim P-145BT nur Musik vom Gerät zum Klavier, nicht was du spielst. Für «Im Takt» besser ausschalten: der Ton kommt sonst verspätet.</li>
        ${ios?'<li>Safari kann kein MIDI, darum hört die App hier über das Mikrofon oder den USB-Ton zu.</li>':''}
        <li>Nichts wird aufgenommen oder verschickt, die Erkennung läuft auf dem Gerät.</li>
      </ul></details>
    <button class="btn" data-go="pguide">📋 Spickzettel zum P-145BT</button>
  </div>
  ${keyboardHTML(48,72,true)}`;
  const $=id=>document.getElementById(id), err=$('cerr');
  attachKeyboard(app,{onDown:(m,t,key,live)=>{
    if(!live) return;
    $('cn').innerHTML=`Gehört: <b>${deName(m)}</b>`;
    $('ch').textContent=m===60?'Genau, das ist das mittlere C. Alles bereit! 🎉'
      :m%12===0?'Ein C, aber eine andere Oktave. Das mittlere C ist das vierte von links.'
      :Math.abs(m-60)<=2?'Fast das mittlere C. Hast du wirklich C gespielt? Dann ist am Klavier «Transpose» verstellt: aus- und einschalten.'
      :'Die App hört dich. Findest du das mittlere C?';
  }});
  const show=()=>{
    if(!$('lst')) return;
    $('lst').textContent=liveOn()?`✓ Verbunden: ${LIVE.name}`:LIVE.midi?'Warte auf das Klavier …':'Noch nicht verbunden.';
    $('lst').classList.toggle('ok',liveOn()); $('ctest').hidden=!liveOn(); $('coff').hidden=!liveOn();
    if($('cmic')) $('cmic').hidden=LIVE.kind==='mic'; if($('cmidi')) $('cmidi').hidden=LIVE.kind==='midi';
    $('cmw').hidden=LIVE.kind!=='mic';
    $('cu').textContent=usbOn()?'Über das USB-Kabel: Geräusche im Zimmer stören nicht.':LIVE.kind==='mic'?'Über das Mikrofon des Geräts. Mit USB-Kabel ist die Erkennung sicherer.':'';
    if(LIVE.kind==='mic') navigator.mediaDevices.enumerateDevices().then(l=>{
      const ins=l.filter(d=>d.kind==='audioinput'&&d.deviceId); if(!$('cd')||ins.length<2) return;
      const cur=LIVE.stream&&LIVE.stream.getAudioTracks()[0].getSettings().deviceId;
      $('cd').replaceChildren(...ins.map((d,i)=>{const o=new Option(d.label||`Mikrofon ${i+1}`,d.deviceId); o.selected=d.deviceId===cur; return o;}));
      $('cdl').hidden=false;
      $('cd').onchange=()=>{liveOpts.dev=$('cd').value; saveLive(); run(micStart);};
    }).catch(()=>{});
  };
  const run=async f=>{err.textContent=''; try{await f();}catch(e){if(document.contains(err)) err.textContent=liveError(e);} show();};
  if($('cmic')) $('cmic').onclick=()=>run(micStart);
  if($('cmidi')) $('cmidi').onclick=()=>run(midiStart);
  $('coff').onclick=()=>{liveStop(); liveOpts.input=''; saveLive(); liveChanged(); show();};
  LIVE.watch.add(show); show();
  if(auto&&!liveOn()) err.textContent='Das Klavier ist nicht verbunden. Tipp nochmal auf den Knopf.';
  const meter=()=>{const b=$('cm'); if(!b) return; if(LIVE.ear) b.style.width=Math.min(100,Math.round(Math.sqrt(LIVE.ear.level)*160))+'%'; later(meter,80);};
  meter();
}
