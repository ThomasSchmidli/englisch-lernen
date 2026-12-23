/* Klavier: reine Logik ohne Anzeige (geprüft von scripts/test.js).
   Noten intern als MIDI-Nummer (C4 = 60). Schreibweise in Liedern: «C4», «F#4», «Bb4», Pause «R».
   Anzeige mit deutschen Namen: C D E F G A H, Cis Dis Fis Gis, B (= englisch Bb). */
const NOTE_STEPS={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
const DE_NAMES=['C','Cis','D','Dis','E','F','Fis','G','Gis','A','B','H'];
const WHITE_PCS=[0,2,4,5,7,9,11];

function noteMidi(n){
  const m=String(n).match(/^([A-G])(#|b)?(\d)$/);
  if(!m) return null;
  return 12*(+m[3]+1)+NOTE_STEPS[m[1]]+(m[2]==='#'?1:m[2]==='b'?-1:0);
}
const midiOctave=m=>Math.floor(m/12)-1;
const isBlack=m=>!WHITE_PCS.includes(((m%12)+12)%12);
const deName=m=>DE_NAMES[((m%12)+12)%12];
const midiFreq=m=>440*Math.pow(2,(m-69)/12);

/* Lied aus Text: «E4:1 E4:1 E4:2 R:1 …» (Dauer in Schlägen, Viertel = 1). Liefert [{m, d, t}] mit Startschlag t. */
function parseSong(str){
  let t=0; const out=[];
  for(const tok of str.trim().split(/\s+/)){
    const [n,d]=tok.split(':'); const dur=d?+d:1;
    if(n!=='R') out.push({m:noteMidi(n),d:dur,t});
    t+=dur;
  }
  return out;
}
const songLength=notes=>notes.reduce((x,n)=>Math.max(x,n.t+n.d),0);

/* Position im Violinschlüssel: Schritte über der untersten Linie (E4 = 0, F4 = 1, G4 = 2 …).
   Schwarze Tasten werden als Nachbar mit Vorzeichen gezeigt (♯ oder ♭). */
function staffStep(m,flat){
  const pc=((m%12)+12)%12, oct=midiOctave(m);
  let letter, acc='';
  if(!isBlack(m)) letter='CDEFGAB'[WHITE_PCS.indexOf(pc)];
  else if(flat){letter='CDEFGAB'[WHITE_PCS.indexOf(pc+1)]; acc='♭';}
  else {letter='CDEFGAB'[WHITE_PCS.indexOf(pc-1)]; acc='♯';}
  const diat=7*oct+'CDEFGAB'.indexOf(letter);
  return {step:diat-(7*4+2),acc};   // E4: 7*4+2 = 30
}
/* Hilfslinien: unter der untersten (step ≤ -2) und über der obersten Linie (step ≥ 10) */
function ledgerSteps(step){
  const out=[];
  for(let s=-2;s>=step;s-=2) out.push(s);
  for(let s=10;s<=step;s+=2) out.push(s);
  return out;
}

/* Rhythmus und Lied im Takt bewerten: erwartete Zeitpunkte (Sekunden) gegen getippte Zeitpunkte.
   Jeder Tipp zählt für höchstens einen erwarteten Schlag. perfect/good: Toleranz in Sekunden. */
function scoreTiming(expected,taps,perfect=.12,good=.25){
  const used=new Set(); let p=0,g=0;
  const res=expected.map(e=>{
    let best=-1, bd=1e9;
    taps.forEach((t,i)=>{if(!used.has(i)){const d=Math.abs(t-e); if(d<bd){bd=d; best=i;}}});
    if(best>=0&&bd<=good){used.add(best); if(bd<=perfect){p++; return 'perfect';} g++; return 'good';}
    return 'miss';
  });
  const extra=taps.length-used.size;
  const pct=expected.length?Math.max(0,Math.round((p+.6*g-.25*extra)/expected.length*100)):0;
  return {res,perfect:p,good:g,miss:res.filter(x=>x==='miss').length,extra,pct:Math.min(100,pct)};
}
/* Akkord: wurden alle Töne gleichzeitig gedrückt? (Tastenzeiten in Sekunden, Fenster 0,35 s) */
function chordOK(target,pressed,win=.35){
  if(!target.every(m=>pressed.some(p=>p.m===m))) return false;
  const ts=target.map(m=>Math.max(...pressed.filter(p=>p.m===m).map(p=>p.t)));
  return Math.max(...ts)-Math.min(...ts)<=win;
}
/* Tastatur-Ausschnitt so wählen, dass ein Lied hineinpasst: Start bei C oder F, Länge in weissen Tasten */
function keyboardWindow(notes,whiteKeys){
  const lo=Math.min(...notes.map(n=>n.m)), hi=Math.max(...notes.map(n=>n.m));
  for(let start=lo;start>=lo-12;start--){
    if(isBlack(start)) continue;
    let w=0, m=start; while(w<whiteKeys){if(!isBlack(m)) w++; m++;}
    if(m-1>=hi) return {from:start,to:m-1};
  }
  return null;
}
/* Lied im Takt bewerten: erwartete Noten [{m, t}] gegen gespielte [{m, t}] (Sekunden).
   Ein Ton zählt nur auf der richtigen Taste und höchstens einmal; falsche Tasten zählen als Fehler. */
function scoreSong(expected,presses,perfect=.15,good=.3){
  const used=new Set(); let p=0,g=0;
  const res=expected.map(e=>{
    let best=-1, bd=1e9;
    presses.forEach((x,i)=>{if(!used.has(i)&&x.m===e.m){const d=Math.abs(x.t-e.t); if(d<bd){bd=d; best=i;}}});
    if(best>=0&&bd<=good){used.add(best); if(bd<=perfect){p++; return 'perfect';} g++; return 'good';}
    return 'miss';
  });
  const extra=presses.length-used.size;
  const pct=expected.length?Math.max(0,Math.min(100,Math.round((p+.7*g-.2*extra)/expected.length*100))):0;
  return {res,perfect:p,good:g,miss:res.filter(x=>x==='miss').length,extra,pct};
}

/* Lied in kurze Teile zum Nachspielen teilen: ganze Takte zusammennehmen, höchstens maxNotes Töne pro Teil
   (ein einzelner längerer Takt bleibt ganz); ein zu kurzer letzter Teil (unter 3 Tönen) kommt zum vorherigen. */
function splitSong(notes,beats,maxNotes=8){
  const bars=[];
  notes.forEach(n=>{const b=Math.floor(n.t/beats+1e-9); if(!bars.length||bars[bars.length-1].b!==b) bars.push({b,notes:[]}); bars[bars.length-1].notes.push(n);});
  const parts=[]; let cur=[];
  for(const bar of bars){
    if(cur.length&&cur.length+bar.notes.length>maxNotes){parts.push(cur); cur=[];}
    cur=cur.concat(bar.notes);
  }
  if(cur.length){if(cur.length<3&&parts.length) parts[parts.length-1]=parts[parts.length-1].concat(cur); else parts.push(cur);}
  return parts;
}

/* Stimme einer Hand (Schreibweise in js/data-course.js): [{ms:[Töne], fs:[Finger], d, t}] */
function parsePart(str){
  let t=0; const out=[];
  for(const tok of str.trim().split(/\s+/)){
    const [head,d]=tok.split(':'), [ns,fs]=head.split('/'), dur=d?+d:1;
    if(ns!=='R') out.push({ms:ns.split('+').map(noteMidi),fs:fs?[...fs].map(Number):[],d:dur,t});
    t+=dur;
  }
  return out;
}
/* Beide Hände zu Schritten verbinden: alles, was gleichzeitig beginnt, ist ein Schritt {t, r, l, ms} (ms ohne Doppelte) */
function joinHands(r,l){
  const at=new Map(), k=t=>Math.round(t*1000);
  for(const [h,part] of [['r',r||[]],['l',l||[]]]) for(const e of part){
    if(!at.has(k(e.t))) at.set(k(e.t),{t:e.t,r:null,l:null,ms:[]});
    const s=at.get(k(e.t)); s[h]=e; s.ms=[...new Set([...s.ms,...e.ms])].sort((a,b)=>a-b);
  }
  return [...at.values()].sort((a,b)=>a.t-b.t);
}
/* Wie nahe am Zieltempo wurde gespielt? times: Sekunden pro Schritt. Median der Tempi zwischen den Schritten, in % (höchstens 100).
   So zählen einzelne Denkpausen nicht zu stark. null bei weniger als 4 Schritten. */
function flowPct(steps,times,tempo){
  const v=[];
  for(let i=1;i<steps.length;i++){const beats=steps[i].t-steps[i-1].t, s=times[i]-times[i-1]; if(s>0) v.push(beats*60/s/tempo);}
  if(v.length<3) return null;
  v.sort((a,b)=>a-b); return Math.min(100,Math.round(v[v.length>>1]*100));
}
