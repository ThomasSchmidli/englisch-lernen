/* Klavier: Übungen nur für Erwachsene. Tägliches Training, Akkorde greifen, Begleiten mit Band, Improvisieren, Blattspiel, Gehör.
   Inhalte in js/data-course.js (PIANO_ACTS mit level 0, JAMS, TRAINING), Logik in js/pianologic.js.
   Ergebnisse: tests['piano:<Übung>:<Stufe>'], Begleiten: tests['piano:jam:<Tonart>-<Folge>-<Begleitung>']. */

/* Bestes Ergebnis einer Übung: «triad:2» eine Stufe, «jam» das beste aller Akkordfolgen */
const actBest=x=>x==='jam'?Math.max(0,...Object.keys(data.tests).filter(k=>k.startsWith('piano:jam:')).map(bestOf)):bestOf('piano:'+x);

/* ---------- Training des Tages ---------- */
const planBest=x=>{const i=x.indexOf(':'), id=x.slice(i+1); return x.startsWith('piece:')?pieceBest(id):actBest(id);};
const planDone=x=>{const k=x.replace(/^act:/,'piano:'), d=today(); return Object.entries(data.tests).some(([t,r])=>r.date===d&&(t===k||t.startsWith(k+':')));};
const planNow=()=>dailyPlan(TRAINING,planBest,planDone,today());
function planItem(x){
  const [k,id,lv]=x.split(':'); if(k==='piece') return {go:'ppiece:'+id,name:PC(id).title};
  const a=PA(id); return {go:'p'+id+(lv?':'+lv:''),name:a.name+(lv?`: ${a.levels[lv-1]}`:'')};
}
function trainingHTML(){
  const plan=planNow(), left=plan.filter(p=>!p.done), week=weekPath(data.days,today());
  return `<div class="panel plan"><h3>Dein Training heute</h3>
  <p class="small">${left.length?`Noch etwa ${left.reduce((a,p)=>a+p.min,0)} Minuten, die Reihenfolge ist frei.`:'Alles geschafft für heute. Morgen gibt es ein neues Training.'}</p>
  ${plan.map(p=>{const i=planItem(p.x); return `<button class="planrow${p.done?' done':''}" data-go="${i.go}"><span class="pi">${p.done?'✓':p.icon}</span><span class="tx"><b>${p.name}</b><span>${i.name}</span></span><span class="small">${p.done?'gemacht':p.min+' min'}</span></button>`;}).join('')}
  <p class="week" aria-label="Diese Woche an ${week.filter(d=>d.done).length} Tagen geübt">${week.map(d=>`<span class="${d.done?'on':''}${d.today?' now':''}">${d.name}</span>`).join('')}</p>
  <p><button class="btn small" data-go="pstats">Dein Verlauf ›</button></p></div>`;
}
EXTRA_END.push(key=>{
  if(!isGrown()||!/^(piano|piece):/.test(key)) return '';
  if(key.startsWith('piece:')&&!planNow().some(p=>p.x==='piece:'+key.split(':')[1])) return '';   // dann geht es auf dem Weg weiter
  const next=planNow().find(p=>!p.done); if(!next) return '<p class="flow">Dein Training für heute ist komplett.</p>';
  const i=planItem(next.x); return `<p class="center"><button class="btn small" data-go="${i.go}">Weiter im Training: ${i.name} ›</button></p>`;
});

/* ---------- Verlauf über Wochen und Monate ---------- */
/* Ergebnisse festhalten (Übungszeit: playTick in js/piano.js) */
EXTRA_END.push((key,res)=>{
  if(dataKey===GROWNKEY){const r=lastRun&&lastRun.key===key?lastRun:{}; addHist(data.hist,today(),{p:res.pct,f:r.flow,e:r.even}); save();}
  return '';
});
const CHARTS=[['min','Übungszeit','Minuten am Klavier',' min'],['p','Ergebnisse','Durchschnitt aller Übungen und Stücke',' %'],
  ['f','Tempo','Im Vergleich zum Zieltempo der Stücke',' %'],['e','Gleichmässigkeit','Bei Tonleitern und Technikübungen',' %']];
function pianoStats(unit){
  unit=unit==='month'?'month':'week';
  const R=histRange(data.hist,today(),unit), now=R[11], word=unit==='month'?'Monat':'Woche', has=R.some(b=>b.days);
  const label=b=>unit==='month'?`${b.name} ${b.from.slice(0,4)}`:`Woche ab ${b.from.slice(8)*1}.${b.from.slice(5,7)*1}.`;
  const chart=([k,title,sub,u])=>{
    const v=R.map(b=>k==='min'?b.min:b[k]), some=v.some(x=>x), max=k==='min'?Math.max(10,...v):100, last=v.reduce((a,x,i)=>x?i:a,-1);
    return `<section class="panel chart" data-chart="${k}"><h3>${title}</h3><p class="small">${sub}</p>${some?`<p class="cval" aria-live="polite">${label(R[last])}: <b>${v[last]}${u}</b></p>
    <div class="cbars">${v.map((x,i)=>`<button type="button" class="cbar${i===last?' on':''}" data-i="${i}" aria-label="${label(R[i])}: ${x===null?'keine Angabe':x+u}"><i style="height:${x?Math.max(2,x/max*100):0}%"></i></button>`).join('')}</div>
    <div class="cax" aria-hidden="true">${R.map((b,i)=>`<span>${i%(unit==='month'?2:3)===(unit==='month'?1:2)?b.name:''}</span>`).join('')}</div>`:'<p class="small">Noch keine Werte in diesem Zeitraum.</p>'}</section>`;
  };
  const flow={}; Object.entries(data.prefs.flow||{}).forEach(([x,f])=>{const id=x.split(':')[0]; if(PC(id)&&f) flow[id]=Math.max(flow[id]||0,f);});
  const tempo=Object.entries(flow).sort((a,b)=>b[1]-a[1]);
  app.innerHTML=`${topbar('piano','Dein Verlauf')}
  <div class="kpis three"><div class="kpi"><b>${now.min}</b><span>Minuten ${unit==='month'?'diesen Monat':'diese Woche'}</span></div><div class="kpi"><b>${now.days}</b><span>${now.days===1?'Übungstag':'Übungstage'}</span></div><div class="kpi"><b>${MELODIES.filter(p=>pieceBest(p.id)>=75).length}</b><span>Stücke geschafft</span></div></div>
  <div class="tabs"><button class="btn small${unit==='week'?' sun':''}" data-go="pstats" aria-pressed="${unit==='week'}">12 Wochen</button><button class="btn small${unit==='month'?' sun':''}" data-go="pstats:month" aria-pressed="${unit==='month'}">12 Monate</button></div>
  ${has?'':'<p class="lead small">Der Verlauf beginnt mit deinem nächsten Üben.</p>'}
  <div class="charts">${CHARTS.map(chart).join('')}</div>
  ${tempo.length?`<section class="panel"><h3>Stücke im Tempo</h3><p class="small">Dein schnellster Durchgang im Vergleich zum Zieltempo</p>${tempo.map(([id,f])=>`<div class="trow"><span>${PC(id).title}</span><span class="tbar"><i style="width:${f}%"></i></span><b>${f} %</b></div>`).join('')}</section>`:''}
  ${has?`<details class="panel ctable"><summary>Werte als Tabelle</summary><table><thead><tr><th>${word}</th><th>Minuten</th><th>Tage</th><th>Ergebnis</th><th>Tempo</th><th>Gleichm.</th></tr></thead><tbody>${[...R].reverse().filter(b=>b.days).map(b=>`<tr><td>${b.name}</td><td>${b.min}</td><td>${b.days}</td>${['p','f','e'].map(k=>`<td>${b[k]===null?'–':b[k]+' %'}</td>`).join('')}</tr>`).join('')}</tbody></table></details>`:''}
  <p class="small center">Gezählt wird die Zeit, in der du spielst. Alles bleibt auf diesem Gerät und gehört zur Sicherung im Eltern-Bereich.</p>`;
  app.querySelectorAll('.chart').forEach(c=>{const [,,,u]=CHARTS.find(x=>x[0]===c.dataset.chart), k=c.dataset.chart;
    c.querySelectorAll('.cbar').forEach(b=>{const show=()=>{const r=R[b.dataset.i], x=r[k]; c.querySelectorAll('.cbar').forEach(q=>q.classList.toggle('on',q===b)); c.querySelector('.cval').innerHTML=`${label(r)}: <b>${x===null?'keine Angabe':x+u}</b>`;}; b.onclick=b.onmouseenter=b.onfocus=show;});});
}

/* ---------- Stufe wählen ---------- */
function levelMenu(id){
  const a=PA(id);
  app.innerHTML=`${topbar('piano',a.icon+' '+a.name)}<p class="lead small">${a.sub}</p>
  <div class="list">${a.levels.map((l,i)=>{const b=bestOf(`piano:${id}:${i+1}`); return `<button class="btn tile" data-go="p${id}:${i+1}"><span class="icon" style="background:var(--grape)">${i+1}</span>
    <span class="tx"><span class="name">${l} ${medalBadge(`piano:${id}:${i+1}`)}</span><span class="meta">${b?`Bestes Ergebnis: ${b} %`:'Noch nicht gespielt'}</span></span></button>`;}).join('')}</div>`;
  liveChip();
}
/* Seite einer Übung mit Stufen: ohne gültige Stufe die Auswahl */
const leveled=(id,f)=>lv=>{if(!PA(id).levels[lv-1]) return levelMenu(id); pianoPage(`p${id}:${lv}`); f(+lv);};
const levelHead=(id,lv,n,r)=>topbar('p'+id,`${PA(id).icon} ${PA(id).name}`)+dots(n,r);
/* Zufällig, aber nie zweimal dasselbe hintereinander */
const noRepeat=f=>{let last=''; return ()=>{let x; do x=f(); while(JSON.stringify(x)===last); last=JSON.stringify(x); return x;};};

/* ---------- Akkorde greifen ---------- */
const INV=['Grundstellung','1. Umkehrung','2. Umkehrung'];
const TRIADS=[null,()=>[pick([0,5,7,2,9,4]),'M',0],()=>[pick([9,4,2,0,5,7,11]),'m',0],()=>[...pick([[0,'M'],[5,'M'],[7,'M'],[9,'m'],[4,'m'],[2,'m']]),pick([1,2])],
  ()=>[...pick([[7,'7'],[0,'7'],[2,'7'],[9,'m7'],[2,'m7'],[4,'m7'],[0,'maj7'],[5,'maj7']]),0]];
const triadRun=leveled('triad',lv=>{
  const draw=noRepeat(TRIADS[lv]);
  pianoRounds('triad',8,function round(r,next,q=draw()){
    const [pc,type,inv]=q, target=chordKeys(pc,type,inv), names=chordTones(pc,type), order=names.slice(inv).concat(names.slice(0,inv)), n=Math.min(15,whiteFit()), fs=chordFs(target);
    const head=levelHead('triad',lv,8,r), name=chordDe(pc,type)+(inv?`, ${INV[inv]}`:'');
    if(n<12) return rotateAct(head,next,()=>round(r,next,q));
    let pressed=[], done=false, tries=0;
    app.innerHTML=`${head}<div class="pstage"><p class="ptask chordsym">${chordSym(pc,type)}${inv?`/${chordSym(mod12(target[0]),'M')}`:''}</p><p class="hint">${name}</p>${handLine('r')}
      <div class="ctrl"><button class="btn small" id="again">Anhören</button><button class="btn small" id="tip">Zeigen</button></div><p class="fb" aria-live="polite">${inv?`Unten liegt ${order[0]}.`:'Der Grundton liegt unten.'}</p></div>
      ${keyboardHTML(60,whitesFrom(60,n),false)}`;
    const fb=app.querySelector('.fb');
    const miss=a=>{if(tries===0) logPiano('triad',name,false,a); tries++;};
    const show=()=>{target.forEach((x,i)=>{kb.mark(x,'hintk'); kb.finger(x,fs[i]);}); fb.textContent=order.join(' – ')+`, Finger ${fs.join(', ')}.`;};
    const kb=attachKeyboard(app,{onDown:(m,t)=>{
      if(done) return;
      pressed=pressed.filter(p=>t-p.t<.5).concat({m,t});
      if(chordOK(target,pressed)){done=true; if(tries===0) logPiano('triad',name,true,null); target.forEach((x,i)=>{kb.flash(x,'good'); kb.finger(x,fs[i]);});
        fb.textContent=`Richtig: ${order.join(' – ')}.`; later(()=>next(tries===0),1500);}
      else if(!target.includes(m)){
        if(target.some(x=>mod12(x)===mod12(m))){fb.textContent=inv?`Der Ton stimmt, aber die Lage nicht: Unten liegt ${order[0]}.`:'Der Ton stimmt, aber in einer anderen Oktave.'; return;}
        miss(deName(m)); kb.flash(m,'bad'); if(tries>=2) show(); else fb.textContent=`${deName(m)} gehört nicht dazu.`;}
    },onUp:m=>{pressed=pressed.filter(p=>p.m!==m);}});
    kb.expect(target);
    document.getElementById('tip').onclick=()=>{if(!done){miss('gezeigt'); show();}};
    document.getElementById('again').onclick=()=>{const t=pianoCtx().currentTime+.05; target.forEach(m=>PLAYING.add(playNote(m,1.2,t)));};
  },lv);
});

/* ---------- Vom Blatt spielen: jedes Mal neue Noten ---------- */
const sightRun=leveled('sight',lv=>{
  const p=sightPiece(lv), first={C:'C',G:'G',F:'F',D:'D'}[p.pos], key='piano:sight:'+lv;
  scoreRun(p,{r:p.r?parsePart(p.r):[],l:p.l?parsePart(p.l):[]},p.hand,{route:'psight:'+lv,back:'psight',head:'👀 Vom Blatt spielen',key,title:`Vom Blatt, Stufe ${lv}`,blind:true,
    hint:p.hand==='l'?'Kleiner Finger auf dem tiefen C':p.hand==='r'?`Daumen auf ${first}`:'Rechts Daumen, links kleiner Finger auf C',log:['piano:sight',PA('sight').levels[lv-1],'p-read']});
});

/* ---------- Gehör ---------- */
const INTERVALS={1:['kleine Sekunde','Halbton, wie der Anfang von «Für Elise»'],2:['grosse Sekunde','Ganzton, wie «Alle meine Entchen»'],3:['kleine Terz','wie der Anfang von «Greensleeves»'],4:['grosse Terz','wie «Oh When the Saints»'],
  5:['Quarte','wie «Amazing Grace»'],6:['Tritonus','genau eine halbe Oktave, klingt schräg'],7:['Quinte','wie der Sprung in «Twinkle, Twinkle»'],8:['kleine Sexte','ein Halbton mehr als die Quinte'],
  9:['grosse Sexte','ein Ganzton mehr als die Quinte'],10:['kleine Septime','ein Ganzton weniger als die Oktave'],11:['grosse Septime','ein Halbton weniger als die Oktave'],12:['Oktave','derselbe Ton, eine Lage höher']};
const INTER_SET=[null,[2,7,12],[2,3,4,5,7,12],[1,2,3,4,5,6,7,8,9,10,11,12]];
/* Hören und auswählen. o: {id, lv, n, frage, wahl: [[Wert, Name]], make: () => {v, play}, tip: (v, gewählt) => Text} */
function earChoice(o){
  pianoRounds(o.id,o.n,(r,next)=>{
    const q=o.make(); let done=false;
    app.innerHTML=`${levelHead(o.id,o.lv,o.n,r)}<div class="pstage"><p class="ptask">${o.frage}</p>
      <div class="ctrl"><button class="btn round sun" id="again" aria-label="Nochmal hören">🔊</button></div>
      <div class="earopts">${o.wahl.map(([v,n])=>`<button class="btn" data-v="${v}">${n}</button>`).join('')}</div><p class="fb" aria-live="polite"></p></div>`;
    const play=()=>{stopAllNotes(); q.play(pianoCtx().currentTime+.1);}, name=v=>o.wahl.find(w=>String(w[0])===String(v))[1];
    whenPiano(()=>later(play,200)); document.getElementById('again').onclick=play; liveChip();
    app.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>{
      if(done) return; done=true; const ok=b.dataset.v===String(q.v); logPiano(o.id,name(q.v),ok,ok?null:name(b.dataset.v));
      b.classList.add(ok?'right':'wrong'); app.querySelector(`[data-v="${q.v}"]`).classList.add('right');
      app.querySelector('.fb').textContent=`${ok?'Richtig: ':'Es war: '}${name(q.v)}${o.tip(q.v)}`;
      if(!ok) play(); later(()=>next(ok),ok?1500:3200);
    });
  },o.lv);
}
const interRun=leveled('inter',lv=>{
  const draw=noRepeat(()=>[pick(INTER_SET[lv]),lv===3&&Math.random()<.4]);
  earChoice({id:'inter',lv,n:10,frage:'Welches Intervall ist das?',wahl:INTER_SET[lv].map(v=>[v,INTERVALS[v][0]]),tip:v=>`, ${INTERVALS[v][1]}.`,
    make:()=>{const [v,down]=draw(), low=55+Math.floor(Math.random()*10), ms=down?[low+v,low]:[low,low+v];
      return {v,play:t=>{ms.forEach((m,i)=>PLAYING.add(playNote(m,.75,t+i*.8))); ms.forEach(m=>PLAYING.add(playNote(m,1.2,t+1.8)));}};}});
});
const MOODS={M:['Dur','hell und stabil'],m:['Moll','dunkler, die Terz liegt tiefer'],'7':['Septakkord','gespannt, will sich auflösen'],dim:['vermindert','eng und unheimlich']};
const moodRun=leveled('mood',lv=>{
  const set=lv===1?['M','m']:['M','m','7','dim'];
  earChoice({id:'mood',lv,n:10,frage:lv===1?'Dur oder Moll?':'Welche Art Akkord ist das?',wahl:set.map(v=>[v,MOODS[v][0]]),tip:v=>`, ${MOODS[v][1]}.`,
    make:()=>{const v=pick(set), root=53+Math.floor(Math.random()*12), ms=CHORD_Q[v].map(x=>root+x);
      return {v,play:t=>{ms.forEach(m=>PLAYING.add(playNote(m,1.4,t))); ms.forEach((m,i)=>PLAYING.add(playNote(m,.45,t+1.6+i*.4)));}};}});
});
const ECHO_POOLS=[null,[60,62,64,65,67],[60,62,64,65,67,69,71,72],[60,63,65,66,67,70,72]];
const echo2Run=leveled('echo2',lv=>pianoEcho({lv,seq:r=>earMelody(ECHO_POOLS[lv],(lv===1?4:3)+Math.min(3,Math.floor(r/2)))}));

/* ---------- Begleiten mit Band ---------- */
const jamOf=id=>{const [k,j,p]=(id||'').split('-'), x=JAMS.find(y=>y.id===j); return x&&JAM_PATTERNS[p]&&JAM_KEYS[x.minor?'minor':'major'].includes(+k)?{j:x,key:+k,p,id}:null;};
const keyName=(j,k)=>chordDe(k,j.minor?'m':'M');
/* Akkorde einer Folge als Text; bei «gebrochen» steht dieselbe Folge */
const jamChords=(j,k)=>j.ch.map(([o,q])=>chordSym(mod12(k+o),q));
function jamMenu(){
  const s=data.prefs.jam||{}, j=JAMS.find(x=>x.id===s.j)||JAMS[0], keys=JAM_KEYS[j.minor?'minor':'major'], k=keys.includes(s.k)?s.k:keys[0], p=JAM_PATTERNS[s.p]?s.p:'lang', id=`${k}-${j.id}-${p}`;
  const chips=(name,list,cur)=>`<h3>${name}</h3><div class="chips" role="group" aria-label="${name}">${list.map(([v,t])=>`<button class="btn small${v===cur?' sun':''}" data-set="${name}" data-v="${v}" aria-pressed="${v===cur}">${t}</button>`).join('')}</div>`;
  const ch=jamChords(j,k);
  app.innerHTML=`${topbar('piano','🎸 Begleiten mit Band')}
  <div class="panel jam">${chips('Akkordfolge',JAMS.map(x=>[x.id,x.name]),j.id)}${chips('Tonart',keys.map(x=>[x,keyName(j,x)]),k)}${chips('Begleitung',Object.entries(JAM_PATTERNS).map(([v,x])=>[v,x.name]),p)}
  <div class="chordrow${ch.length>4?' many':''}">${ch.map((c,i)=>`<span title="${chordDe(mod12(k+j.ch[i][0]),j.ch[i][1])}">${c}</span>`).join('')}</div>
  <p class="small">${JAM_PATTERNS[p].sub}. ${[...new Set(j.ch.map(([o,q])=>`${chordSym(mod12(k+o),q)} = ${chordDe(mod12(k+o),q)}`))].join(', ')}.</p></div>
  <div class="list"><button class="btn tile" data-go="pjamplay:${id}:wait"><span class="icon" style="background:var(--grape)">🎼</span><span class="tx"><span class="name">Griffe lernen</span><span class="meta">Nach Noten, die Musik wartet auf dich</span></span></button>
  <button class="btn tile" data-go="pjamplay:${id}:band"><span class="icon" style="background:var(--berry)">🥁</span><span class="tx"><span class="name">Mit Band spielen ${medalBadge('piano:jam:'+id)}</span><span class="meta">Die Griffe fallen im Takt auf die Tasten</span></span></button>
  <button class="btn tile" data-go="pjamplay:${id}:solo"><span class="icon" style="background:var(--sky)">🎨</span><span class="tx"><span class="name">Improvisieren</span><span class="meta">Die Band spielt, du erfindest eine Melodie auf den farbigen Tasten</span></span></button></div>`;
  app.querySelectorAll('[data-set]').forEach(b=>b.onclick=()=>{
    const v=b.dataset.v, f={Akkordfolge:'j',Tonart:'k',Begleitung:'p'}[b.dataset.set], y=window.scrollY;
    const s={j:j.id,k,p,[f]:f==='k'?+v:v}, n=JAMS.find(x=>x.id===s.j); if(!n.minor!==!j.minor) s.k=JAM_KEYS[n.minor?'minor':'major'][0];   // Dur ↔ Moll: mit der einfachsten Tonart anfangen
    data.prefs.jam=s; save(); jamMenu(); window.scrollTo(0,y);
    const c=app.querySelector(`[data-set="${b.dataset.set}"][data-v="${v}"]`); if(c) c.focus({preventScroll:true});});
  liveChip();
}
function jamPlay(id,mode){
  const x=jamOf(id); if(!x) return go('pjam');
  const p=jamPiece(x.j,x.key,x.p), title=`${x.j.name} in ${keyName(x.j,x.key)}`, route=`pjamplay:${id}:${mode}`, key='piano:jam:'+id;
  if(mode==='solo') return jamSolo(x,p,route);
  if(mode!=='band') return scoreRun(p,p,'b',{route,back:'pjam',head:'🎸 '+title,key,title,log:['piano:jam',title,'p-chord']});
  pianoPage(route); lastRun=null; const notes=flatNotes(p.r,p.l);
  songBeat(p,notes,keysFor(notes.map(n=>n.m)),topbar('pjam','🎸 '+title),(pct,errors)=>{
    stopAllNotes(); logAnswer('piano:jam',title,'p-chord',pct>=75,errors?`${errors} Fehler`:null); save();
    testEnd(key,title,'pjam',Math.round(pct),100,route,true);
  },{hint:jamChords(x.j,x.key).join(' – ')});
}
/* Improvisieren: die Band spielt die Folge mehrmals, die passenden Töne sind farbig. Ohne Bewertung. */
function jamSolo(x,p,route){
  pianoPage(route); const scale=jamScale(x.j,x.key), n=whiteFit(), to=whitesFrom(60,n), B=p.beats, spb=60/p.tempo, once=x.j.ch.length*B, loops=x.j.ch.length>4?3:6, total=once*loops;
  app.innerHTML=`${topbar('pjam','🎨 Improvisieren')}<div class="pstage"><div class="chordrow${x.j.ch.length>4?' many':''}" id="cr">${jamChords(x.j,x.key).map(c=>`<span>${c}</span>`).join('')}</div>
    <div class="ctrl"><button class="btn sun" id="start">▶ Band starten</button></div><p class="fb" aria-live="polite">Farbige Tasten passen immer: ${scale.map(deName).join(', ')}.</p></div>${keyboardHTML(60,to,'all')}`;
  const kb=attachKeyboard(app,{}); for(let m=60;m<=to;m++) if(scale.includes(m%12)) kb.mark(m,m%12===x.key?'root':'fits');
  const b=document.getElementById('start'), fb=app.querySelector('.fb'), cells=[...document.querySelectorAll('#cr span')]; let run=0;
  const halt=()=>{run++; stopAllNotes(); b.textContent='▶ Band starten'; cells.forEach(c=>c.classList.remove('on')); if(LIVE.ear) LIVE.ear.low=0;};
  b.onclick=()=>{
    if(b.textContent.startsWith('⏹')) return halt();
    const my=++run; b.textContent='⏹ Stopp'; fb.textContent='Vier Schläge vor, dann spielst du.';
    if(LIVE.ear) LIVE.ear.low=BAND_LOW;
    const chords=Array.from({length:loops},()=>p.ch.split(' ').slice(0,x.j.ch.length)).flat().map((c,i)=>({t:i*B,d:B,...CH(c)}));
    const t0=pnow()+B*spb+.2; for(let i=0;i<B;i++) click(ctxAt(t0-(B-i)*spb),!i);
    // bewertet wird nichts: darum auch mit Mikrofon die volle Band
    playBand(bandEvents(chords,B,total,x.j.style),spb,ctxAt(t0),true);
    chords.forEach((c,i)=>later(()=>{if(run!==my) return; cells.forEach((e,k)=>e.classList.toggle('on',k===i%cells.length)); if(!i) fb.textContent='Lass dir Pausen. Der dunkel umrandete Ton ist dein Zuhause.';},(t0-pnow()+c.t*spb)*1000));
    later(()=>{if(run===my){halt(); markDay(); fb.textContent='Schön! Nochmal, oder eine andere Tonart?';}},(t0-pnow()+total*spb+.8)*1000);
  };
}

Object.assign(ROUTES,{pstats:u=>pianoStats(u),ptriad:triadRun,psight:sightRun,pinter:interRun,pmood:moodRun,pecho2:echo2Run,pjam:()=>jamMenu(),pjamplay:(id,mode)=>jamPlay(id,mode)});
