/* Klavier: Startseite für Erwachsene, Stücke mit beiden Händen, Spickzettel zum P-145BT (weitere Übungen für Erwachsene: js/piano-grown.js).
   Inhalte in js/data-course.js. Ergebnis eines Stücks: tests['piece:<id>:<r|l|b>']. */
const PC=id=>PIECES.find(p=>p.id===id);
const HANDS={r:{icon:'🫱',name:'Rechte Hand'},l:{icon:'🫲',name:'Linke Hand'},b:{icon:'🙌',name:'Beide Hände'}};
const isGrown=()=>liveOpts.who==='grown';
const pieceParts=p=>({r:parsePart(p.r||SG(p.song).notes),l:parsePart(p.l)});
/* Klavier-Seiten im Modus «Erwachsene» benutzen den eigenen Spielstand (vor dem Zeichnen jeder Seite) */
ON_GO.push((s,sub)=>useProfile(!!sub&&sub.id==='piano'&&isGrown()));

/* ---------- Startseite: Kind oder Erwachsene ---------- */
function whoHTML(){return `<div class="who" role="group" aria-label="Wer übt?">
  <button class="btn small${isGrown()?'':' sun'}" data-who="kid" aria-pressed="${!isGrown()}">🧒 Kind</button>
  <button class="btn small${isGrown()?' sun':''}" data-who="grown" aria-pressed="${isGrown()}">🧑 Erwachsene</button></div>`;}
function bindWho(){app.querySelectorAll('[data-who]').forEach(b=>b.onclick=()=>{liveOpts.who=b.dataset.who; saveLive(); go('piano');});}
const pieceBest=id=>Math.max(...Object.keys(HANDS).map(h=>bestOf(`piece:${id}:${h}`)));
function pieceTile(p){
  const done=Object.keys(HANDS).filter(h=>bestOf(`piece:${p.id}:${h}`)>=75).map(h=>HANDS[h].name);
  return `<button class="btn tile" data-go="ppiece:${p.id}"><span class="icon" style="background:var(--tang)">${p.icon}</span>
  <span class="tx"><span class="name">${p.title} ${medalBadge(`piece:${p.id}:b`)}</span><span class="meta">${done.length?'Geschafft: '+done.join(', '):p.sub}</span></span></button>`;
}
/* Ein Kurs-Eintrag: Ziel, Anzeige und ob er geschafft ist */
function courseItem(x){
  const [k,id]=x.split(':');
  if(k==='info'){const i=INFOS[id]; return {go:'pinfo:'+id,icon:i.icon,name:i.title,sub:'Kurz lesen',done:!!data.prefs['read_'+id]};}
  if(k==='act'){const a=PA(id), n=a.levels?a.levels.filter((l,i)=>actBest(`${id}:${i+1}`)>=75).length:0;
    return {go:'p'+id,icon:a.icon,name:a.name,sub:a.levels?`${a.sub} · ${n} von ${a.levels.length} Stufen`:a.sub,done:a.levels?n===a.levels.length:actBest(id)>=75,free:id==='free'};}
  const p=PC(id); return {go:'ppiece:'+id,icon:p.icon,name:p.title,sub:p.sub,done:pieceBest(id)>=75};
}
function grownHome(){
  const units=COURSE.map(u=>({...u,list:u.items.map(courseItem)}));
  app.innerHTML=`${topbar('home','🎹 Klavier')}
  ${whoHTML()}${liveBannerHTML()}${lessonsHTML()}${trainingHTML()}${fingerHelp()}
  <h2 class="part">Vertiefen und frei üben</h2>
  ${units.map(u=>`<details class="unit" data-unit="${u.name}"${data.prefs.unit===u.name?' open':''}><summary><span class="ui">${u.icon}</span><span class="tx"><b>${u.name}</b><span class="small">${u.sub}</span></span><span class="un">${u.list.filter(x=>x.done).length}/${u.list.filter(x=>!x.free).length}</span></summary>
  <div class="list two">${u.list.map(x=>`<button class="btn tile" data-go="${x.go}"><span class="icon" style="background:${x.done?'var(--grass)':'var(--soft)'}">${x.done?'✓':x.icon}</span>
    <span class="tx"><span class="name">${x.name}</span><span class="meta">${x.sub}</span></span></button>`).join('')}</div></details>`).join('')}
  <h3 class="sec">🎵 Melodien <span class="sub">Rechte Hand, auch im Takt mit fallenden Noten</span></h3>
  <div class="list two">${SONGS.map(s=>`<button class="btn tile" data-go="psong:${s.id}"><span class="icon" style="background:var(--sky)">${s.icon}</span><span class="tx"><span class="name">${s.title}</span></span></button>`).join('')}</div>
  <h3 class="sec">📋 P-145BT</h3>
  <div class="list"><button class="btn tile" data-go="pguide"><span class="icon" style="background:var(--sun)">📋</span><span class="tx"><span class="name">Spickzettel</span><span class="meta">Klänge, Metronom, Duo und mehr</span></span></button></div>
  <p class="small center">Dein Fortschritt ist vom Spielstand des Kindes getrennt. Klavierklang: Salamander Grand Piano von Alexander Holm (CC BY 3.0)</p>`;
  bindWho(); bindBanner(); liveChip();
  // der zuletzt geöffnete Bereich bleibt offen, wenn man aus einer Übung zurückkommt
  app.querySelectorAll('.unit').forEach(d=>d.querySelector('summary').onclick=()=>{data.prefs.unit=d.open?'':d.dataset.unit; save(); if(!d.open) app.querySelectorAll('.unit[open]').forEach(x=>{if(x!==d) x.open=false;});});
}
function pianoInfo(id){
  const i=INFOS[id];
  app.innerHTML=`${topbar('piano',i.icon+' '+i.title)}<div class="panel info">${i.body.map(x=>`<p>${x}</p>`).join('')}
  <button class="btn sun" id="ok">Verstanden</button></div>`;
  document.getElementById('ok').onclick=()=>{data.prefs['read_'+id]=1; markDay(); go('piano');};
}

/* ---------- Spickzettel: Funktionen des P-145BT auf der 88er-Tastatur zeigen ---------- */
function pianoGuide(){
  const whites=[]; for(let m=21;m<=108;m++) if(!isBlack(m)) whites.push(m);
  const map=(a,b=a)=>`<svg class="k88" viewBox="0 0 520 44" aria-hidden="true">${whites.map((m,i)=>`<rect x="${i*10}" y="0" width="10" height="44" class="w${m>=a&&m<=b?' hit':m===60?' mid':''}"/>`).join('')}
    ${whites.map((m,i)=>isBlack(m+1)&&m<108?`<rect x="${i*10+7}" y="0" width="6" height="27" class="b${m+1>=a&&m+1<=b?' hit':''}"/>`:'').join('')}</svg>`;
  app.innerHTML=`${topbar('piano','📋 Spickzettel P-145BT')}
  <div class="panel guide"><p>Halte am Klavier den Knopf <b>GRAND PIANO/FUNCTION</b> gedrückt und drück dazu die gezeigte Taste. Nur der Knopf allein: zurück zum normalen Flügel.</p>
  <p class="small">Das mittlere C ist blau markiert. Yamaha nennt es «C3», in Noten-Büchern und in dieser App heisst es C4.</p>
  ${P145_FUNCS.map(f=>`<h3>${f.icon} ${f.name}</h3>${map(f.m,f.to)}<p><b>${f.where[0].toUpperCase()+f.where.slice(1)}.</b> ${f.text}</p>`).join('')}
  <h3>🎼 Klänge</h3><p>Alle Klänge liegen in der untersten ganzen Oktave, ab dem ersten C von links. Zwei Tasten zusammen mischen zwei Klänge.</p>
  ${P145_VOICES.map(([m,n,i])=>`<div class="voice"><span>${i} <b>${deName(m)}</b> ${n}</span>${map(m)}</div>`).join('')}
  <p class="small">Nach der Bedienungsanleitung des P-145. Zum Üben mit der App am besten «Grand Piano 1» wählen, ohne Transponieren.</p></div>`;
}

/* ---------- Stück: Auswahl ---------- */
function pieceMenu(id){
  const p=PC(id), parts=pieceParts(p), spb=60/p.tempo;
  app.innerHTML=`${topbar('piano',p.icon+' '+p.title)}<p class="lead small">${p.sub}</p>
  <div class="list"><button class="btn tile" id="listen"><span class="icon" style="background:var(--sun)">👂</span><span class="tx"><span class="name">Anhören</span><span class="meta">Beide Hände im Zieltempo</span></span></button>
  ${Object.entries(HANDS).map(([h,x])=>`<button class="btn tile" data-go="pscore:${id}:${h}"><span class="icon" style="background:var(--grape)">${x.icon}</span>
    <span class="tx"><span class="name">${x.name} ${medalBadge(`piece:${id}:${h}`)}</span><span class="meta">${bestOf(`piece:${id}:${h}`)?`Bestes Ergebnis: ${bestOf(`piece:${id}:${h}`)} %`:'Noten lesen, die Musik wartet auf dich'}${flowOf(id,h)?` · Tempo ${flowOf(id,h)} %`:''}</span></span></button>`).join('')}
  ${p.style?['r','b'].map(h=>`<button class="btn tile" data-go="pband:${id}:${h}"><span class="icon" style="background:var(--berry)">🥁</span>
    <span class="tx"><span class="name">Mit Band, ${HANDS[h].name.toLowerCase()} ${medalBadge(`piece:${id}:m${h}`)}</span><span class="meta">Im Takt spielen, die Noten fallen auf die Tasten</span></span></button>`).join(''):''}</div>${fingerGuide()}`;
  liveChip();
  const b=document.getElementById('listen'), nm=b.querySelector('.name'); let on=0;
  const reset=()=>{clearTimeout(on); on=0; nm.textContent='Anhören';};
  b.onclick=()=>{
    if(on){stopAllNotes(); reset(); return;}
    nm.textContent='Stopp';
    const all=[...parts.r,...parts.l]; on=later(reset,(songLength(all)*spb+.6)*1000);
    whenPiano(()=>{if(!on) return; const t0=pianoCtx().currentTime+.15;
      all.forEach(e=>e.ms.forEach(m=>PLAYING.add(playNote(m,e.d*spb*.95,t0+e.t*spb))));});
  };
}
const flowOf=(id,h)=>(data.prefs.flow||{})[id+':'+h];

/* ---------- Notenbild mit zwei Systemen ---------- */
/* steps: Ausschnitt aus joinHands, cur: Nummer des aktuellen Schritts im Ausschnitt, hand: r, l oder b */
function scoreSVG(steps,cur,p,hand,got){
  const gap=10, dx=46, xs=62, both=hand==='b', W=xs+9*dx;
  const yT=68, yB=hand==='l'?68:178, H=both?232:122;   // unterste Linie je System
  const flats=p.flats||/b\d/.test((p.r||'')+p.l), sy=p.sym?22:0;   // sy: Platz für Akkordsymbole
  let s=`<svg class="staff score" viewBox="0 ${-sy} ${W} ${H+sy}" role="img" aria-label="Noten">`;
  const sys=(y0,bass)=>{const y=k=>y0-k*gap/2; let o='';
    for(let k=0;k<=8;k+=2) o+=`<line x1="4" y1="${y(k)}" x2="${W-4}" y2="${y(k)}" class="sl"/>`;
    return o+(bass?bassClef(y):`<text x="6" y="${y(2)+15}" class="clef">𝄞</text>`);};
  if(hand!=='l') s+=sys(yT,false); if(hand!=='r') s+=sys(yB,true);
  if(both) s+=`<line x1="4" y1="${yT-40}" x2="4" y2="${yB}" class="sl"/>`;
  const top=(hand==='l'?yB:yT)-40, bot=hand==='r'?yT:yB;
  if(cur>=0) s+=`<rect x="${xs+cur*dx-19}" y="${top-24}" width="38" height="${bot-top+48}" rx="9" class="curbox"/>`;
  const bar=t=>Math.floor((t-(p.up||0))/p.beats+1e-6);
  steps.forEach((st,i)=>{
    const x=xs+i*dx;
    if(p.sym){const c=p.sym.find(c=>Math.abs(c.t-st.t)<1e-6); if(c) s+=`<text x="${x}" y="-4" class="sym">${c.s}</text>`;}
    if(i&&bar(st.t)!==bar(steps[i-1].t)) s+=`<line x1="${x-dx/2-1}" y1="${top}" x2="${x-dx/2-1}" y2="${bot}" class="sl"/>`;
    for(const h of ['r','l']){
      const e=st[h]; if(!e||(hand!=='b'&&hand!==h)) continue;
      const bass=h==='l', y0=bass?yB:yT, y=k=>y0-k*gap/2, d=e.d, open=d>=2;
      const pos=e.ms.map(m=>{const q=staffStep(m,flats); return {m,step:q.step+(bass?12:0),acc:q.acc};});
      const lo=Math.min(...pos.map(q=>q.step)), hi=Math.max(...pos.map(q=>q.step));
      pos.forEach(q=>{
        const cls=i<cur?'past':i===cur?(got&&got.has(q.m)?'ok':'cur'):'', cy=y(q.step);
        ledgerSteps(q.step).forEach(k=>{s+=`<line x1="${x-11}" y1="${y(k)}" x2="${x+11}" y2="${y(k)}" class="sl"/>`;});
        if(q.acc) s+=`<text x="${x-19}" y="${cy+5}" class="acc ${cls}">${q.acc}</text>`;
        s+=`<ellipse cx="${x}" cy="${cy}" rx="6.5" ry="4.8" transform="rotate(-20 ${x} ${cy})" class="nh ${open?'open':''} ${cls}"/>`;
        if([1.5,3,.75].includes(d)) s+=`<circle cx="${x+11}" cy="${cy-(q.step%2?0:3)}" r="1.8" class="dot ${cls}"/>`;
      });
      const cls=i<cur?'past':i===cur?'cur':'';
      if(d<4){
        const up=(lo+hi)/2<4, sx=up?x+6:x-6, y1=up?y(lo):y(hi), y2=up?y(hi)-28:y(lo)+28;
        s+=`<line x1="${sx}" y1="${y1}" x2="${sx}" y2="${y2}" class="stem ${cls}"/>`;
        for(let f=0;f<(d<.5?2:d<1?1:0);f++){const yy=y2+(up?f*7:-f*7); s+=`<path d="M${sx} ${yy} q 9 ${up?8:-8} 6 ${up?17:-17}" class="flag ${cls}"/>`;}
      }
      if(e.fs.length&&(!e.same||i===cur||!i)) s+=`<text x="${x}" y="${bass?Math.max(yB+16,y(lo)+(y(lo)>yB-20?34:0)):Math.min(yT-48,y(hi)-(hi<4?36:12))}" class="fing ${h}${i===cur?' now':''}">${e.fs.join(' ')}</text>`;
    }
  });
  return s+'</svg>';
}

/* ---------- Stück spielen: die Musik wartet, bis alle Töne des Schritts gespielt sind ---------- */
function pieceScore(id,hand){
  const p=PC(id), key=`piece:${id}:${hand}`;
  scoreRun(p,pieceParts(p),hand,{route:`pscore:${id}:${hand}`,back:'ppiece:'+id,head:`${HANDS[hand].icon} ${p.title}`,key,title:p.title,
    log:['piano:'+id,`${p.title} (${HANDS[hand].name})`,'p-song'],done:flow=>{if(flow){const f=data.prefs.flow=data.prefs.flow||{}; f[id+':'+hand]=Math.max(f[id+':'+hand]||0,flow);}}});
}
/* p: {beats, up, tempo, tech, flats, sym}, parts: {r, l}. o.blind: Blattspiel, ohne Hilfe und Fingersatz; o.hint: Zeile dazu */
function scoreRun(p,parts,hand,o){
  pianoPage(o.route); lastRun=null;
  const steps=joinHands(hand==='l'?null:parts.r,hand==='r'?null:parts.l), all=steps.flatMap(s=>s.ms);
  const SHOW=9;
  const {from,to}=keysFor(all);
  const head=topbar(o.back,o.head);
  let pos=0, errors=0, got=new Set(), missed=0, miss=0, skipped=0, times=[];
  app.innerHTML=`${head}<div class="pbar score-bar"><button class="btn small" id="hear">🔊 Vorspielen</button>${o.blind?'':'<button class="btn small" id="names">💡 Hilfe an</button>'}<button class="btn small" id="skip" aria-label="Schritt überspringen">Weiter ›</button><span class="hands">${handHTML(hand,o.hint)}</span></div>
    <div class="pstage"><div id="sw"></div>
    <div class="progress"><span id="pg"></span></div><p class="fb" aria-live="polite">${liveOn()?'Spiel den markierten Schritt.':'Am besten mit verbundenem E-Piano. Tippen geht auch.'}</p></div>
    ${keyboardHTML(from,to,!o.blind)}`;
  const $=x=>document.getElementById(x), fb=app.querySelector('.fb');
  let help=!o.blind&&data.prefs.scoreHelp!==false, page=0;
  const draw=()=>{
    // Ausschnitt springt seitenweise, damit die Noten beim Lesen ruhig stehen
    while(pos>=page+SHOW-1&&page+SHOW<steps.length) page=Math.min(pos,Math.max(0,steps.length-SHOW));
    $('sw').innerHTML=scoreSVG(steps.slice(page,page+SHOW),pos-page,p,hand,got);
    $('pg').style.width=Math.round(pos/steps.length*100)+'%';
    kb.unmark('next'); kb.unmark('hintk'); kb.noFingers(); if(pos>=steps.length) return;
    const left=steps[pos].ms.filter(m=>!got.has(m));
    if(help) left.forEach(m=>kb.mark(m,'next')); else if(miss>=2) left.forEach(m=>kb.mark(m,'hintk'));
    if(help||miss>=2) stepFingers(kb,steps[pos]);
    kb.expect(steps[pos].ms);
  };
  const advance=t=>{
    times[pos]=t; pos++; got=new Set(); miss=0; missed=0; draw();
    if(pos>=steps.length){fb.textContent='Geschafft!'; later(finish,1100);}
  };
  function finish(){
    stopAllNotes();
    const flow=skipped?null:flowPct(steps,times,p.tempo);
    if(o.done) o.done(flow);
    lastRun={key:o.key,flow,tempo:p.tempo,even:p.tech&&!skipped?evenPct(steps,times):null};
    const pct=Math.round(Math.max(0,100-(errors+skipped)*100/steps.length));
    logAnswer(...o.log,pct>=75,errors?`${errors} Fehler`:null); save();
    testEnd(o.key,o.title,o.back,pct,100,o.route,true);
  }
  const kb=attachKeyboard(app,{onDown:(m,t)=>{
    if(pos>=steps.length) return;
    const want=steps[pos].ms;
    if(want.includes(m)){
      got.add(m);
      if(want.every(x=>got.has(x))){fb.textContent=''; advance(t);} else {fb.textContent=`${deName(m)} stimmt, es fehlt noch: ${want.filter(x=>!got.has(x)).map(deName).join(', ')}`; draw();}
      return;
    }
    if(pos&&steps[pos-1].ms.includes(m)&&t-times[pos-1]<.25) return;   // letzter Akkord klingt noch nach
    // Bei Akkorden über das Mikrofon einmal nachsehen: der erste fremde Ton kann ein Hörfehler sein
    if(LIVE.kind==='mic'&&want.length>1&&!missed){missed=1; return;}
    errors++; miss++; kb.flash(m,'bad');
    fb.textContent=want.some(x=>deName(x)===deName(m))?`${deName(m)} stimmt, aber in einer anderen Oktave.`:`Das ist ${deName(m)}. Gesucht: ${want.map(deName).join(' + ')}.`;
    if(!help&&miss===2) draw();
  }});
  const names=()=>{if(!o.blind) $('names').textContent=help?'💡 Hilfe aus':'💡 Hilfe an';};
  if(!o.blind) $('names').onclick=()=>{help=!help; data.prefs.scoreHelp=help; save(); names(); draw();};
  $('hear').onclick=()=>{
    stopAllNotes(); const spb=60/(p.tempo*.75), part=steps.slice(pos,page+SHOW); if(!part.length) return;
    whenPiano(()=>{const t0=pianoCtx().currentTime+.1;
      part.forEach(s=>['r','l'].forEach(h=>s[h]&&s[h].ms.forEach(m=>PLAYING.add(playNote(m,s[h].d*spb*.95,t0+(s.t-part[0].t)*spb)))));});
  };
  $('skip').onclick=()=>{if(pos>=steps.length) return; skipped++; advance(pnow());};
  names(); draw();
}
/* Fingernummern eines Schritts auf die Tasten setzen */
const stepFingers=(kb,s)=>['r','l'].forEach(h=>s[h]&&s[h].fs.forEach((f,j)=>kb.finger(s[h].ms[j],f,h)));
/* Tastatur: so viele Tasten wie nötig, ab einem C oder F */
function keysFor(ms,min=10){
  let from=Math.min(...ms); while(![0,5].includes(from%12)) from--;
  let to=Math.max(...ms); while(isBlack(to)||whiteCount(from,to)<min) to++;
  return {from,to};
}
/* Stimmen zu einzelnen Tönen für «Im Takt» (l = linke Hand) */
const flatNotes=(r,l)=>[...(r||[]).flatMap(e=>e.ms.map((m,i)=>({m,d:e.d,t:e.t,f:e.fs[i]}))),...(l||[]).flatMap(e=>e.ms.map((m,i)=>({m,d:e.d,t:e.t,f:e.fs[i],l:true})))].sort((a,b)=>a.t-b.t);
function pieceBand(id,hand){
  const p=PC(id), parts=pieceParts(p), notes=flatNotes(parts.r,hand==='b'?parts.l:null);
  pianoPage(`pband:${id}:${hand}`); lastRun=null;
  songBeat(p,notes,keysFor(notes.map(n=>n.m)),topbar('ppiece:'+id,`🥁 ${p.title}`),(pct,errors)=>{
    stopAllNotes(); logAnswer('piano:'+id,`${p.title} (mit Band)`,'p-song',pct>=75,errors?`${errors} Fehler`:null); save();
    testEnd(`piece:${id}:m${hand}`,p.title,'ppiece:'+id,Math.round(pct),100,`pband:${id}:${hand}`,true);
  });
}
const whiteCount=(a,b)=>{let n=0; for(let m=a;m<=b;m++) if(!isBlack(m)) n++; return n;};
let lastRun=null;   // letzter Durchgang nach Noten: {key, flow (Tempo in %), tempo (Ziel), even (Gleichmässigkeit)}
EXTRA_END.push(key=>{
  if(!lastRun||lastRun.key!==key) return '';
  const {flow,tempo,even}=lastRun;
  return (flow?`<p class="flow">Dein Tempo: <b>${flow} %</b> vom Ziel (♩ = ${tempo}). ${flow>=90?'Das fliesst!':flow>=60?'Schon gut im Fluss.':'Ruhig langsam: zuerst sicher, dann schneller.'}</p>`:'')
    +(even!==null?`<p class="flow">Gleichmässigkeit: <b>${even} %</b>. ${even>=90?'Wie ein Metronom!':even>=75?'Schön ruhig.':'Spiel langsamer und hör auf gleiche Abstände, besonders beim Daumen.'}</p>`:'');
});

Object.assign(ROUTES,{
  pconnect:a=>pianoConnect(a), pguide:()=>pianoGuide(), pinfo:id=>pianoInfo(id),
  ppiece:id=>pieceMenu(id), pscore:(id,h)=>pieceScore(id,h), pband:(id,h)=>pieceBand(id,h)
});
