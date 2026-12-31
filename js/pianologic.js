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
function flowPct(steps,times,tempo,min=3){
  const v=[];
  for(let i=1;i<steps.length;i++){const beats=steps[i].t-steps[i-1].t, s=times[i]-times[i-1]; if(s>0) v.push(beats*60/s/tempo);}
  if(v.length<min) return null;
  v.sort((a,b)=>a-b); return Math.min(100,Math.round(v[v.length>>1]*100));
}

/* Takte als Schleife üben. barOf: Taktnummer ab 1, der Auftakt gehört zum ersten Takt */
const barOf=(p,t)=>Math.max(1,Math.floor((t-(p.up||0))/p.beats+1e-6)+1);
const barRanges=(p,steps,n)=>{const last=Math.max(...steps.map(s=>barOf(p,s.t))), out=[];
  for(let a=1;a<=last;a+=n){const b=Math.min(last,a+n-1); if(steps.some(s=>barOf(p,s.t)>=a&&barOf(p,s.t)<=b)) out.push([a,b]);} return out;};
/* Nächstes Zieltempo in %: fehlerfrei und schnell genug = 10 % schneller, zweimal hintereinander mit Fehlern = 10 % langsamer */
const LOOP_START=50, LOOP_MIN=30;
function loopNext(goal,fails,errors,flow){
  if(errors) return fails>=1?{goal:Math.max(LOOP_MIN,goal-10),fails:0,ok:false}:{goal,fails:fails+1,ok:false};
  if(flow!==null&&flow<goal-5) return {goal,fails:0,ok:false,slow:true};
  return {goal:Math.min(100,goal+10),fails:0,ok:true,reached:goal};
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
/* Lange Töne (ab 2 Schlägen): lange genug gehalten? played = gespielte Töne {i: Nummer in notes, t}, ups = losgelassen {m,t}, Zeiten in Sekunden.
   Nur ein sicher zu frühes Loslassen zählt; ohne Meldung gilt der Ton als gehalten. */
const HOLD_OK=.6;
function holdStats(notes,played,ups,spb){
  const long=played.filter(p=>notes[p.i].d>=2);
  const ok=long.filter(p=>{const u=ups.filter(x=>x.m===notes[p.i].m&&x.t>p.t+.05).sort((a,b)=>a.t-b.t)[0]; return !u||u.t-p.t>=notes[p.i].d*spb*HOLD_OK;});
  return {n:long.length,ok:ok.length};
}
/* Gelernte Lieder auffrischen: {p, h: höchste geschaffte Stufe, d: fällig am}, am längsten Fällige zuerst.
   Wiederholung in srs['tune|<id>']; Lieder von früher ohne Eintrag sind zwei Tage nach dem letzten Spielen dran. */
function tunesDue(d,tunes,day,ok=75){
  const T=d.tests, best=k=>T[k]?T[k].best:0;
  return tunes.map(p=>{
    const h=['b','e','l','r'].find(h=>wayOf(p).includes(h)&&wayBest(p,h,best)>=ok); if(!h) return null;
    const last=Object.entries(T).filter(([k])=>k.startsWith(`piece:${p.id}:`)||k.startsWith(`song:${p.id}:`)).map(([,r])=>r.date||'').sort().pop()||'2000-01-01';
    const s=d.srs['tune|'+p.id]; return {p,h,last,d:s?s.d:addDays(last,2)};
  }).filter(x=>x&&x.d<=day&&x.last<day).sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:0);
}
/* Takte a bis b (ohne b) aus einer Stimme schneiden, Zeit ab 0; der Auftakt gehört zu Takt 0 */
function cutBars(part,p,a,b){
  const up=p.up||0, from=a?up+a*p.beats:0, to=up+b*p.beats;
  return part.filter(e=>e.t>=from-1e-6&&e.t<to-1e-6).map(e=>({...e,t:e.t-from}));
}

/* ---------- Übungen für Erwachsene: Akkorde, Begleiten, Blattspiel, Training ---------- */
const CHORD_Q={M:[0,4,7],m:[0,3,7],'7':[0,4,7,10],m7:[0,3,7,10],maj7:[0,4,7,11],dim:[0,3,6]};
const ROOTS_DUR=['C','Db','D','Eb','E','F','F#','G','Ab','A','Bb','B'], ROOTS_MOLL=['C','C#','D','Eb','E','F','F#','G','G#','A','Bb','B'];
const mod12=x=>((x%12)+12)%12;
const rootName=(pc,q)=>(/^(m|m7|dim)$/.test(q)?ROOTS_MOLL:ROOTS_DUR)[mod12(pc)];
/* Deutscher Name eines geschriebenen Tons: B → H, Bb → B, Eb → Es, F# → Fis */
const deSpell=n=>n==='B'?'H':n==='Bb'?'B':n==='Eb'?'Es':n==='Ab'?'As':n[0].replace('B','H')+(n[1]==='#'?'is':n[1]==='b'?'es':'');
/* Akkordsymbol wie im Songbuch: Am, B♭7 … */
const chordSym=(pc,q)=>rootName(pc,q).replace('#','♯').replace('b','♭')+{M:'',m:'m','7':'7',m7:'m7',maj7:'maj7',dim:'dim'}[q];
const chordDe=(pc,q)=>{const n=deSpell(rootName(pc,q)); return {M:`${n}-Dur`,m:`${n.toLowerCase()}-Moll`,'7':`${n}-Dur mit kleiner Septime`,m7:`${n.toLowerCase()}-Moll mit kleiner Septime`,maj7:`${n}-Dur mit grosser Septime`,dim:`${n} vermindert`}[q];};
/* Akkordtöne richtig geschrieben: jeder zweite Buchstabe (Es-Dur = Es G B, nicht Dis G B) */
function chordTones(pc,q){
  const L='CDEFGAB', r=L.indexOf(rootName(pc,q)[0]);
  return CHORD_Q[q].map((x,i)=>{const l=L[(r+2*i)%7], d=mod12(pc+x-NOTE_STEPS[l]+6)-6; return deSpell(l+(d===1?'#':d===-1?'b':''));});
}
/* Fingersatz der rechten Hand für einen Akkord (Töne von tief nach hoch) */
const chordFs=ms=>ms.length===4?[1,2,3,5]:ms[2]-ms[1]>=5?[1,2,5]:[1,3,5];
/* Akkord ab dem tiefsten Ton: inv = Umkehrung (0 Grundstellung), tiefster Ton zwischen C4 und H4 */
function chordKeys(pc,q,inv=0){
  const iv=CHORD_Q[q], up=iv.slice(inv).concat(iv.slice(0,inv).map(x=>x+12)), low=60+mod12(pc+up[0]);
  return up.map(x=>low+x-up[0]);
}
/* Nächste Lage eines Dreiklangs: so wenig Bewegung wie möglich, die Hand bleibt um das mittlere C */
function nearChord(pcs,prev){
  let best=null;
  for(let i=0;i<3;i++) for(let low=57;low<=69;low++){
    if(mod12(low)!==mod12(pcs[i])) continue;
    const ms=[low]; for(let k=1;k<3;k++) ms.push(ms[k-1]+mod12(pcs[(i+k)%3]-ms[k-1]));
    const s=Math.abs(low-61)*(prev?.3:1)+(prev?ms.reduce((a,m,k)=>a+Math.abs(m-prev[k]),0):0);
    if(!best||s<best.s) best={s,ms};
  }
  return best.ms;
}
/* Akkordfolge als Stück für beide Hände: Folge j (aus JAMS) in Tonart key (0 = C), pattern aus JAM_PATTERNS.
   Septakkorde: links der Grundton, rechts die anderen drei Töne. Zum Schluss ein langer Akkord auf der Tonika. */
function jamPiece(j,key,pattern){
  const list=j.ch.length>4?j.ch:[...j.ch,...j.ch], B=j.beats, r=[], l=[], sym=[]; let prev=null;
  const put=(part,ms,fs,t,d)=>{const q=part[part.length-1]; part.push({ms,fs,d,t,same:!!q&&q.ms.join()===ms.join()});};
  [...list,[0,j.minor?'m':'M']].forEach(([o,q],bar,all)=>{
    const root=mod12(key+o), iv=CHORD_Q[q], ms=nearChord((iv.length>3?iv.slice(1):iv).map(x=>root+x),prev), fs=chordFs(ms), t=bar*B, last=bar===all.length-1;
    const low=root<7?48+root:36+root, lf=[low<=48?5:low<=50?4:low<=52?3:2]; prev=ms;
    sym.push({t,s:chordSym(root,q),root,q});
    if(last||pattern==='lang'){put(r,ms,fs,t,B); put(l,[low],lf,t,B); return;}
    if(pattern==='puls'){for(let b=0;b<B;b++) put(r,ms,fs,t+b,1); if(B===4){put(l,[low],lf,t,2); put(l,[low],lf,t+2,2);} else put(l,[low],lf,t,B); return;}
    if(pattern==='wechsel'){for(let b=0;b<B;b++) if(B===3?b===0:b%2===0) put(l,[low],lf,t+b,1); else put(r,ms,fs,t+b,1); return;}
    (B===4?[0,1,2,1,0,1,2,1]:[0,1,2,1,2,1]).forEach((k,i)=>put(r,[ms[k]],[fs[k]],t+i/2,.5)); put(l,[low],lf,t,B);
  });
  return {r,l,sym,beats:B,tempo:j.tempo,style:j.style,flats:(j.minor?[2,7,0]:[5]).includes(key),
    ch:sym.map(x=>rootName(x.root,x.q)+(/^m7?$/.test(x.q)?'m':'')).join(' ')};
}
/* Töne, mit denen Improvisieren leicht gut klingt: Pentatonik, im Blues und in Moll die Blues-Tonleiter */
const jamScale=(j,key)=>(j.minor||j.blues?[0,3,5,6,7,10]:[0,2,4,7,9]).map(x=>mod12(key+x));

/* Neue Noten zum Blattspiel, acht Takte im 4/4-Takt. Stufen wie bei PIANO_ACTS «sight». Ohne Fingersatz, sonst liest man nur die Zahlen. */
function sightPiece(level,rnd=Math.random){
  const any=a=>a[Math.floor(rnd()*a.length)];
  const easy=[[2,2],[2,1,1],[1,1,2],[1,1,1,1]], bars=level===3?[...easy.slice(1),[1,.5,.5,2],[1,1,.5,.5,1],[1.5,.5,2],[.5,.5,.5,.5,1,1]]:easy;
  const POS={C:'C4 D4 E4 F4 G4',G:'G4 A4 B4 C5 D5',F:'F4 G4 A4 Bb4 C5',D:'D4 E4 F#4 G4 A4'};
  const low='C3 D3 E3 F3 G3'.split(' '), pos=level===3?any(['G','F','D']):'C', high=POS[pos].split(' ');
  let k=any([0,2,4]);
  const step=()=>{const x=rnd(), d=x<.12?0:x<.8?1:2, s=k===0?1:k===4?-1:rnd()<.5?1:-1; k=Math.max(0,Math.min(4,k+d*s)); return k;};
  const r=[], l=[]; let first=true;
  for(let b=0;b<8;b++){
    const left=level===2||level===4&&b%2===1, notes=left?low:high, tok=[], ks=[];
    if(b===7) {tok.push(notes[0]+':4'); ks.push(0);}
    else for(const d of any(bars)){const x=first?k:step(); first=false; ks.push(x); tok.push(notes[x]+':'+d);}
    // beide Hände: links ein langer Ton, der zum ersten Ton rechts passt
    if(level===5){r.push(...tok); l.push(low[b===7?0:any([[0,3],[4],[0],[3],[0,4]][ks[0]])]+':4');}
    else {(left?l:r).push(...tok); if(level===4) (left?r:l).push('R:4');}
  }
  return {r:r.join(' '),l:l.join(' '),beats:4,tempo:level===3?72:66,hand:level===2?'l':level>=4?'b':'r',pos};
}
/* Melodie zum Nachspielen nach Gehör: Töne aus pool, meist in Schritten */
function earMelody(pool,len,rnd=Math.random){
  let k=Math.floor(rnd()*pool.length); const out=[pool[k]];
  while(out.length<len){const d=(rnd()<.7?1:2)*(rnd()<.5?1:-1); k=k+d<0||k+d>=pool.length?k-d:k+d; out.push(pool[k]);}
  return out;
}
/* Wie gleichmässig? Mittlere Abweichung vom eigenen Tempo, 100 = wie ein Metronom. null bei weniger als 8 Abständen */
function evenPct(steps,times){
  const v=[];
  for(let i=1;i<steps.length;i++){const b=steps[i].t-steps[i-1].t, s=times[i]-times[i-1]; if(s>0) v.push(s/b);}
  if(v.length<8) return null;
  const m=[...v].sort((a,b)=>a-b)[v.length>>1];
  return Math.max(0,Math.round(100-250*v.reduce((a,x)=>a+Math.min(1,Math.abs(x/m-1)),0)/v.length));
}
/* Training des Tages: pro Bereich ein Eintrag. Heute schon Gemachtes bleibt stehen; sonst das Erste, das noch nicht sitzt,
   an jedem dritten Tag zur Auffrischung eines, das schon geschafft ist. best(x) = Ergebnis in %, done(x) = heute gemacht */
function dailyPlan(areas,best,done,day){
  const n=Math.round(Date.parse(day+'T12:00:00Z')/864e5);
  return areas.map((a,i)=>{
    const now=a.items.find(done); if(now) return {...a,x:now,done:true};
    const ok=a.items.filter(x=>best(x)>=75), next=a.items.find(x=>best(x)<75);
    return {...a,x:next&&!(ok.length&&(n+i)%3===0)?next:ok[n%ok.length],done:false};
  });
}

/* ---------- Melodien: Aufbau zum Spielen mit beiden Händen, der Weg ---------- */
/* Alle Melodien (Lieder und Stücke) in einer Form: r = rechte, l = linke Hand */
const MELODIES=[...SONGS.map(s=>({...s,r:s.notes,kid:true,song:true})),...PIECES];
const PC=id=>MELODIES.find(p=>p.id===id);
const barCount=p=>Math.ceil((songLength(parsePart(p.r).concat(parsePart(p.l)))-(p.up||0))/p.beats-1e-6);
/* Einfache linke Hand: pro Takt (oder Akkord) nur der erste tiefe Ton, lang gehalten. null, wenn die linke Hand schon so einfach ist.
   Bei Technikstücken spielen beide Hände dasselbe, da hilft das nicht. */
function easyLeft(p){
  if(p.tech) return null;
  if(p.e) return parsePart(p.e);
  const l=parsePart(p.l), up=p.up||0, out=[], end=songLength(l);
  const cuts=p.ch?p.ch.split(' ').flatMap((b,i)=>b.split('-').map((c,k,a)=>up+(i+k/a.length)*p.beats)):Array.from({length:barCount(p)},(x,i)=>up+i*p.beats);
  cuts.forEach((t0,i)=>{const t1=i+1<cuts.length?cuts[i+1]:end, e=l.find(e=>e.t>=t0-1e-6&&e.t<t1-1e-6); if(!e) return;
    const q=out[out.length-1]; out.push({ms:[e.ms[0]],fs:[e.fs[0]],d:t1-e.t,t:e.t,same:!!q&&q.ms[0]===e.ms[0]&&q.fs[0]===e.fs[0]});});
  return l.length<=out.length*1.25&&l.every(e=>e.ms.length===1)?null:out;
}
/* Teile zum Lernen: 4 Takte, bei mehr als max Anschlägen 2 Takte (sehr volle: 1); was sich wiederholt, kommt nur einmal. [[von, bis], …] */
function waySections(p,part,max=p.kid?10:16){
  const n=barCount(p), count=(a,b)=>joinHands(cutBars(part.r,p,a,b),cutBars(part.l,p,a,b)).length, out=[], seen=new Set();
  const all=size=>{const r=[]; for(let a=0;a<n;a+=size) r.push([a,Math.min(n,a+size)]); return r;};
  // zwei Takte gehören meist zusammen; nur ein sehr voller Teil wird nochmals halbiert
  const list=all(4).every(x=>count(...x)<=max)?all(4):all(2).flatMap(([a,b])=>b-a>1&&count(a,b)>max*1.6?[[a,a+1],[a+1,b]]:[[a,b]]), z=list[list.length-1];
  if(list.length>1&&count(...z)<3){list.pop(); list[list.length-1]=[list[list.length-1][0],n];}   // ein zu kurzer Rest gehört zum letzten Teil
  for(const [a,b] of list){
    if(!count(a,b)) continue;
    // der Auftakt des ersten Teils zählt beim Vergleich nicht
    const up=a?0:p.up||0, sig=JSON.stringify(['r','l'].map(h=>cutBars(part[h],p,a,b).filter(e=>e.t>=up-1e-6).map(e=>[e.ms,e.d,Math.round((e.t-up)*1000)])));
    if(!seen.has(sig)){seen.add(sig); out.push([a,b]);}
  }
  return out;
}
/* Stufen des Aufbaus: r rechts, l links, e zusammen mit einfacher linker Hand, b beide Hände, mb mit Band */
const WAY={r:{icon:'🫱',name:'Rechte Hand',sub:'Die Melodie in kleinen Teilen'},l:{icon:'🫲',name:'Linke Hand',sub:'Die Begleitung allein'},
  e:{icon:'🤝',name:'Zusammen, links einfach',sub:'Links nur ein langer Ton'},b:{icon:'🙌',name:'Beide Hände',sub:'Alles, wie es in den Noten steht'},
  mb:{icon:'🥁',name:'Mit der Band',sub:'Beide Hände im Takt'}};
const wayOf=p=>['r','l',...(easyLeft(p)?['e']:[]),'b',...(p.style||p.song?['mb']:[])];
/* Welche Ergebnisse zählen für eine Stufe? Wer beide Hände kann, hat auch die Stufen davor */
const wayKeys=(p,h)=>[...(h==='mb'?['mb']:h==='r'?['r','mr','b','mb']:[...new Set([h,'b','mb'])]).map(x=>`piece:${p.id}:${x}`),
  ...(h==='r'&&p.song?['parts','light','notes','beat'].map(m=>`song:${p.id}:${m}`):[])];
const wayBest=(p,h,best)=>Math.max(0,...wayKeys(p,h).map(best));
const WAY_OK=75;
/* Schritte einer Stufe für den Lektions-Ablauf (js/piano-lesson.js): Teile vormachen und nachspielen, dann alles am Stück */
function buildWay(p,h,kid){
  const T=(kid?WAY_KID:WAY_GROWN)[h], full={r:parsePart(p.r),l:parsePart(p.l)};
  const part={r:h==='l'?[]:full.r,l:h==='r'?[]:h==='e'?easyLeft(p)||full.l:full.l}, n=barCount(p), secs=waySections(p,part), hand=h==='e'?'b':h;
  const base={piece:p.id,hand,...(h==='e'?{easy:true}:{})}, whole=secs.length===1&&secs[0][0]===0&&secs[0][1]===n;
  const steps=secs.map((bars,i)=>({...base,bars,say:i===0?T.first:bars[1]===n?T.last:T.more}));
  const band=p.style||(p.beats===3?'walzer':'pop');
  // Kinder: rechts gleich mit der Band; sonst nochmals alles, die Tasten leuchten weiter. Erwachsene: ab Noten
  if(kid&&h==='r'&&(p.song||p.style)) steps.push({...base,bars:[0,n],say:T.all,band,demo:false,play:false});
  else if(!whole||!kid) steps.push({...base,bars:[0,n],say:T.all,demo:false,...(kid?{play:true}:{})});
  return steps;
}
/* Der nächste Schritt auf dem Weg: ab der letzten geschafften Lektion das Erste, das noch offen ist; dann, was vorne ausgelassen wurde.
   So bleibt niemand an einem Lied hängen, das er überspringen möchte. done(x) = geschafft */
function pathNext(units,done){
  const all=units.filter(u=>!u.side).flatMap(u=>u.items).filter(x=>x!=='act:free'), at=all.reduce((a,x,i)=>x.startsWith('lesson:')&&done(x)?i:a,-1);
  return all.slice(at+1).find(x=>!done(x))||all.find(x=>!done(x))||null;
}
