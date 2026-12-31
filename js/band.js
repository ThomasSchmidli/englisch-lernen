/* Begleitband zum Mitspielen: Schlagzeug, Bass und Akkorde, alles im Browser erzeugt (Muster in js/pianologic.js: bandEvents).
   Ausnahme von der Regel, dass die App nicht zuhört, während sie spielt: hört das Mikrofon oder der USB-Ton mit, spielt die Band
   ohne Akkorde und mit einem tiefen Bass ohne Obertöne, und der Zuhörer blendet diesen Bereich aus (LIVE.ear.low).
   So erkennt die App das Klavier trotzdem. */
const bandOn=()=>data.prefs.band!==false;
let bandNoise=null;
function noiseBuf(ctx){
  if(!bandNoise){bandNoise=ctx.createBuffer(1,ctx.sampleRate*.4,ctx.sampleRate); const x=bandNoise.getChannelData(0); for(let i=0;i<x.length;i++) x[i]=Math.random()*2-1;}
  return bandNoise;
}
const BAND_LOW=130;   // Hz: darunter spielt der Bass, darüber hört die App zu
/* events aus bandEvents ab Zeitpunkt t0 (Audio-Zeit) spielen; full: mit Akkorden. Liefert {stop} */
function playBand(events,spb,t0,full){
  const ctx=pianoCtx(), bus=ctx.createGain(); bus.gain.value=full?.55:.4; bus.connect(pout);
  const env=(t,v,len)=>{const g=ctx.createGain(); g.gain.setValueAtTime(.0001,t); g.gain.linearRampToValueAtTime(v,t+.004); g.gain.exponentialRampToValueAtTime(.0008,t+len); g.connect(bus); return g;};
  const osc=(t,f,v,len,type='sine')=>{const o=ctx.createOscillator(); o.type=type; o.frequency.value=f; o.connect(env(t,v,len)); o.start(t); o.stop(t+len+.05); return o;};
  const hiss=(t,f,v,len)=>{const s=ctx.createBufferSource(), h=ctx.createBiquadFilter(); s.buffer=noiseBuf(ctx); h.type='highpass'; h.frequency.value=f; s.connect(h); h.connect(env(t,v,len)); s.start(t); s.stop(t+len+.05);};
  events.forEach(e=>{
    const t=t0+e.t*spb;
    if(e.k==='kick'){const o=osc(t,130,e.v*.9,.28); o.frequency.setValueAtTime(130,t); o.frequency.exponentialRampToValueAtTime(45,t+.09);}
    else if(e.k==='snare') hiss(t,1800,e.v*.45,.14);
    else if(e.k==='hat') hiss(t,7000,e.v*.3,.05);
    else if(e.k==='bass'){let m=e.m; if(!full) while(midiFreq(m)>BAND_LOW*.85) m-=12; osc(t,midiFreq(m),e.v*.6,Math.max(.15,e.d*spb),full?'triangle':'sine');}
    else if(e.k==='chord'&&full) e.ms.forEach(m=>osc(t,midiFreq(m),e.v*.16,Math.max(.12,e.d*spb),'triangle'));
  });
  const h={stop:()=>{try{bus.gain.value=0; bus.disconnect();}catch(x){}}}; PLAYING.add(h); return h;
}
/* Band zu Noten: s = {beats, up, key, style, ch}. ch: feste Akkorde pro Takt («C C F C», «C-G» = zwei im Takt), sonst sucht harmonize sie */
const CH=x=>{const min=/m$/.test(x), r=((noteMidi(x.replace('m','')+'4')%12)+12)%12; return {root:r,ms:chordMidi({pcs:[0,min?3:4,7].map(i=>(r+i)%12)})};};
function bandFor(s,notes){
  const total=Math.ceil(songLength(notes)), up=s.up||0;
  const chords=s.ch?s.ch.split(' ').flatMap((bar,i)=>bar.split('-').map((c,k,a)=>({t:up+(i+k/a.length)*s.beats,d:s.beats/a.length,...CH(c)}))):harmonize(notes,s.beats,s.key||'C',up,total);
  return bandEvents(chords,s.beats,total,s.style||(s.beats===3?'walzer':'pop'),up);
}
/* «Dein Auftritt»: was gerade gespielt wurde, nochmal hören, mit voller Band */
let lastTake=null, lastHold=null;
function playTake(btn){
  if(!lastTake) return;
  if(btn._on){stopAllNotes(); clearTimeout(btn._on); btn._on=0; btn.textContent='▶ Dein Auftritt mit Band'; return;}
  const {s,notes,presses,spb}=lastTake; btn.textContent='⏹ Stopp';
  btn._on=later(()=>{btn._on=0; btn.textContent='▶ Dein Auftritt mit Band';},(songLength(notes)*spb+1)*1000);
  whenPiano(()=>{if(!btn._on) return; const t0=pianoCtx().currentTime+.2; playBand(bandFor(s,notes),spb,t0,true);
    // auf den Schlag gerückte Töne klingen besser; daneben gespielte bleiben, wo sie waren
    presses.forEach(p=>{const i=hitNote(notes.map(n=>({m:n.m,t:n.t*spb})),new Set(),p.m,p.t,.15), n=notes[i], t=n?(n.t*spb+p.t)/2:p.t;
      PLAYING.add(playNote(p.m,n?Math.max(.2,n.d*spb*.95):.4,t0+Math.max(0,t)));});});
}
/* Lange Töne gehalten? Nur ein Hinweis, zählt nicht zum Ergebnis; ab drei langen Tönen */
const holdHTML=()=>{const h=lastHold; return !h||h.n<3?'':`<p class="holdinfo">${plain('⏳ ')}${h.ok===h.n?'Alle langen Töne schön gehalten.':`Lange Töne: ${h.ok} von ${h.n} gehalten. Lass die Taste unten, bis der nächste Ton kommt.`}</p>`;};
const takeHTML=()=>holdHTML()+playTakeHTML();
const playTakeHTML=()=>lastTake&&lastTake.presses.length>2?'<p class="center"><button class="btn small" data-take>▶ Dein Auftritt mit Band</button></p>':'';
app.addEventListener('click',e=>{const b=e.target.closest('[data-take]'); if(b) playTake(b);});
EXTRA_END.push(key=>/^song:.*:beat$|^piece:.*:m[rb]$|^piano:jam:/.test(key)?takeHTML():'');
