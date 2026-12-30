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
    const [head,d]=tok.split(':'), [n,f]=head.split('/'), dur=d?+d:1, prev=out[out.length-1];
    if(n!=='R'){const m=noteMidi(n); out.push({m,d:dur,t,f:f?+f:prev&&prev.m===m?prev.f:0});}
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
    if(ns!=='R'){
      const ms=ns.split('+').map(noteMidi), prev=out[out.length-1], same=!!prev&&prev.ms.join()===ms.join()&&(!fs||fs===prev.fs.join(''));
      out.push({ms,fs:fs?[...fs].map(Number):same?prev.fs:[],same,d:dur,t});   // same: wie davor, die Noten zeigen den Finger nur einmal
    }
    t+=dur;
  }
  return out;
}
/* Hand und Finger, wenn nichts anderes dasteht: Fünffingerlage rechts ab dem mittleren C, links ab dem C darunter */
const fiveFinger=m=>({60:1,62:2,64:3,65:4,67:5,48:5,50:4,52:3,53:2,55:1})[m]||0;
const handOf=m=>m<57?'l':'r';
const FINGER_NAMES=['','Daumen','Zeigefinger','Mittelfinger','Ringfinger','kleiner Finger'];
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

/* ---------- Begleitband ---------- */
/* Akkorde zu einer Melodie finden: pro halbem Takt (4/4) oder ganzem Takt (3/4) der Akkord, der am besten passt.
   key: 'C', 'F', 'G' … oder mit m für Moll ('Am'). Liefert [{t, d, root, ms}] (root = Grundton als Tonklasse, ms = Dreiklang). */
function harmonize(notes,beats,key='C',up=0,total=songLength(notes)){
  const minor=/m$/.test(key), k=((noteMidi(key.replace('m','')+'4')%12)+12)%12;
  // [Stufe, Moll?, Vorliebe]
  const cands=(minor?[[0,1,.35],[7,0,.15],[5,1,.05],[3,0,0],[8,0,0],[10,0,0]]:[[0,0,.35],[7,0,.15],[5,0,.1],[9,1,-.25],[2,1,-.35]])
    .map(([s,m,b])=>({root:(k+s)%12,pcs:[0,m?3:4,7].map(x=>(k+s+x)%12),b}));
  const len=beats===4?2:beats, out=[]; let prev=null;
  for(let t=up;t<total-1e-6;t+=len){
    const end=Math.min(t+len,total), last=end>=total-1e-6;
    const inside=notes.filter(n=>n.t<end-1e-6&&n.t+n.d>t+1e-6);
    let best=null;
    for(const c of cands){
      let s=c.b+(prev&&prev.root===c.root?.2:0)+(last&&c===cands[0]?1:0);
      inside.forEach(n=>{const d=Math.min(end,n.t+n.d)-Math.max(t,n.t), w=d*(Math.abs(n.t-t)<1e-6?1.5:1); s+=c.pcs.includes(((n.m%12)+12)%12)?w:-.6*w;});
      if(!best||s>best.s) best={s,c};
    }
    prev=best.c;
    out.push({t,d:end-t,root:best.c.root,ms:chordMidi(best.c)});
  }
  return out;
}
/* Dreiklang in enger Lage unter dem mittleren C, damit die Band die Melodie nicht verdeckt */
const chordMidi=c=>c.pcs.map(p=>p+48).map(m=>m>=58?m-12:m).sort((a,b)=>a-b);
/* Was die Band spielt: [{t (Schläge), k: kick|snare|hat|bass|chord, m|ms, d, v}]. style: pop, marsch, walzer, ballade, swing */
function bandEvents(chords,beats,total,style='pop',up=0){
  const ev=[], add=(t,k,v,x={})=>{if(t<total-1e-6) ev.push({t,k,v,...x});};
  const at=t=>chords.find(c=>t>=c.t-1e-6&&t<c.t+c.d-1e-6)||chords[chords.length-1];
  for(let bar=up;bar<total-1e-6;bar+=beats){
    for(let b=0;b<beats;b++){
      const t=bar+b; if(t>=total-1e-6) break; const c=at(t), start=chords.some(x=>Math.abs(x.t-t)<1e-6), bass=c.root+(c.root>=9?24:36);
      if(beats===3||style==='walzer'){
        add(t,b?'hat':'kick',b?.5:.9); if(!b||start) add(t,'bass',.9,{m:bass,d:.9}); if(b) add(t,'chord',.6,{ms:c.ms,d:.6});
      }else if(style==='ballade'){
        if(b===0) add(t,'kick',.6); if(b===2) add(t,'snare',.3); add(t,'hat',.3);
        if(start){add(t,'bass',.9,{m:bass,d:Math.min(2,c.d)}); add(t,'chord',.6,{ms:c.ms,d:Math.min(2,c.d)*.95});}
      }else if(style==='swing'){
        add(t,b%2?'snare':'kick',b%2?.4:.7); add(t,'hat',.6); if(b%2) add(t+2/3,'hat',.4);
        add(t,'bass',.9,{m:bass+[0,4,7,9][b%4],d:.9}); if(b%2) add(t,'chord',.45,{ms:c.ms,d:.3});
      }else{
        add(t,b%2?'snare':'kick',b%2?.6:.9); add(t,'hat',.5); if(style==='pop') add(t+.5,'hat',.3);
        if(start||b===0) add(t,'bass',.9,{m:bass,d:.9}); else if(b%2===0||style==='marsch') add(t,'bass',.7,{m:bass+(style==='marsch'&&b%2?-5:0),d:.8});
        if(b%2||style==='pop') add(t+(b%2?0:.5),'chord',.5,{ms:c.ms,d:.4});
      }
    }
  }
  return ev.sort((a,b)=>a.t-b.t);
}
/* Beim Spielen im Takt sofort sagen, ob ein Ton sitzt: Nummer der passenden, noch offenen Note oder -1 */
function hitNote(notes,done,m,t,good=.3){
  let best=-1, bd=good;
  notes.forEach((n,i)=>{const d=Math.abs(n.t-t); if(!done.has(i)&&n.m===m&&d<=bd){bd=d; best=i;}});
  return best;
}
/* Takte a bis b (ohne b) aus einer Stimme schneiden, Zeit ab 0; der Auftakt gehört zu Takt 0 */
function cutBars(part,p,a,b){
  const up=p.up||0, from=a?up+a*p.beats:0, to=up+b*p.beats;
  return part.filter(e=>e.t>=from-1e-6&&e.t<to-1e-6).map(e=>({...e,t:e.t-from}));
}
