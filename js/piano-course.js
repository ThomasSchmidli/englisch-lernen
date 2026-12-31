/* Klavier: Startseite für Erwachsene, Seite einer Melodie mit Aufbau, Notenbild, Spickzettel zum P-145BT (weitere Übungen für Erwachsene: js/piano-grown.js).
   Inhalte in js/data-course.js. Ergebnis einer Melodie: tests['piece:<id>:<r|l|e|b|mr|mb>']. */
const HANDS={r:{icon:'🫱',name:'Rechte Hand'},l:{icon:'🫲',name:'Linke Hand'},b:{icon:'🙌',name:'Beide Hände'}};
const isGrown=()=>liveOpts.who==='grown';
const pieceParts=p=>({r:parsePart(p.r),l:parsePart(p.l)});
/* Klavier-Seiten im Modus «Erwachsene» benutzen den eigenen Spielstand (vor dem Zeichnen jeder Seite) */
ON_GO.push((s,sub)=>useProfile(!!sub&&sub.id==='piano'&&isGrown()));

/* ---------- Startseite: Kind oder Erwachsene ---------- */
function whoHTML(){return `<div class="who" role="group" aria-label="Wer übt?">
  <button class="btn small${isGrown()?'':' sun'}" data-who="kid" aria-pressed="${!isGrown()}">🧒 Kind</button>
  <button class="btn small${isGrown()?' sun':''}" data-who="grown" aria-pressed="${isGrown()}">🧑 Erwachsene</button></div>`;}
function bindWho(){app.querySelectorAll('[data-who]').forEach(b=>b.onclick=()=>{liveOpts.who=b.dataset.who; saveLive(); go('piano');});}
/* Geschafft heisst: mit beiden Händen */
const pieceBest=id=>wayBest(PC(id),'b',bestOf);
const wayGo=(id,h)=>h==='mb'?`pband:${id}:b`:`pway:${id}:${h}`;
/* Kachel einer Melodie mit einem Punkt pro Stufe */
function tuneTile(p){
  const way=wayOf(p), ok=way.map(h=>wayBest(p,h,bestOf)>=WAY_OK), n=ok.filter(Boolean).length;
  return `<button class="btn tile" data-go="ppiece:${p.id}"><span class="icon" style="background:${pieceBest(p.id)>=WAY_OK?'var(--grass)':'var(--sky)'}">${p.icon}</span>
  <span class="tx"><span class="name">${p.title} ${medalBadge(`piece:${p.id}:b`)}</span><span class="meta">${p.sub||''}</span><span class="pdots" role="img" aria-label="${n} von ${way.length} Stufen geschafft">${ok.map(x=>`<i class="${x?'on':''}"></i>`).join('')}</span></span></button>`;
}
/* Alle Melodien: beim Kind die Lieder in der Reihenfolge des Wegs, bei Erwachsenen alles */
const kidTunes=()=>{const at=p=>KID_PATH.flatMap(u=>u.items).findIndex(x=>x.startsWith(`tune:${p.id}:`)); return MELODIES.filter(p=>p.kid).sort((a,b)=>at(a)-at(b));};
function tunesPage(){
  const grown=isGrown(), all=grown?MELODIES:kidTunes(), tech=all.filter(p=>p.tech), songs=all.filter(p=>p.song||p.kid), rest=all.filter(p=>!p.tech&&!songs.includes(p));
  const sec=(t,l,sub='')=>l.length?`<h3 class="sec">${t} <span class="sub">${sub}</span></h3><div class="list two">${l.map(tuneTile).join('')}</div>`:'';
  app.innerHTML=`${topbar('piano',grown?'🎵 Alle Stücke':'🎵 Alle Lieder')}<p class="lead small">Jede Melodie führt in Stufen zum Spielen mit beiden Händen. Die Punkte zeigen, wie weit du bist.</p>
  ${sec('Lieder',songs,'vom Leichten zum Schwierigen')}${sec('Stücke',rest)}${sec('Technik',tech)}`;
  liveChip();
}
const tunesTile=()=>`<h3 class="sec">Frei wählen</h3><div class="list two"><button class="btn tile" data-go="ptunes"><span class="icon" style="background:var(--sky)">🎵</span><span class="tx"><span class="name">${isGrown()?'Alle Stücke':'Alle Lieder'}</span><span class="meta">${(isGrown()?MELODIES:kidTunes()).length} Melodien, alle bis zu beiden Händen</span></span></button>
  <button class="btn tile" data-go="pfree"><span class="icon" style="background:var(--grape)">🎹</span><span class="tx"><span class="name">Frei spielen</span><span class="meta">Ausprobieren und aufnehmen</span></span></button></div>`;
function grownHome(){
  app.innerHTML=`${topbar('home','🎹 Klavier')}
  ${whoHTML()}${liveBannerHTML()}${pathHTML()}${trainingHTML()}${tunesTile()}${fingerHelp()}
  <h3 class="sec">P-145BT</h3>
  <div class="list"><button class="btn tile" data-go="pguide"><span class="icon" style="background:var(--sun)">📋</span><span class="tx"><span class="name">Spickzettel</span><span class="meta">Klänge, Metronom, Duo und mehr</span></span></button></div>
  <p class="small center">Dein Fortschritt ist vom Spielstand des Kindes getrennt. Klavierklang: Salamander Grand Piano von Alexander Holm (CC BY 3.0)</p>`;
  bindWho(); bindBanner(); bindPath(); liveChip();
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

/* ---------- Seite einer Melodie: Aufbau in Stufen, darunter freies Üben. goal: Ziel auf dem Weg (r, l, b) ---------- */
function pieceMenu(id,goal){
  const p=PC(id); if(!p) return go('piano');
  const parts=pieceParts(p), spb=60/p.tempo, way=wayOf(p), best=h=>wayBest(p,h,bestOf), end=GOALS[goal]?way.indexOf(goal):way.length-1;
  // vorgeschlagen wird die erste offene Stufe bis zum Ziel; ist das Ziel erreicht, die nächste danach
  const need=way.filter((h,i)=>i<=end&&(goal!=='l'||h==='l')), nx=need.find(h=>best(h)<WAY_OK)||way.find(h=>best(h)<WAY_OK);
  const tile=(to,icon,name,sub,k,col='var(--grape)')=>`<button class="btn tile" data-go="${to}"><span class="icon" style="background:${col}">${icon}</span><span class="tx"><span class="name">${name} ${k?medalBadge(k):''}</span><span class="meta">${sub}${k&&bestOf(k)?` · ${bestOf(k)} %`:''}</span></span></button>`;
  app.innerHTML=`${topbar('piano',p.icon+' '+p.title)}${p.sub?`<p class="lead small">${p.sub}</p>`:''}
  <div class="list"><button class="btn tile" id="listen"><span class="icon" style="background:var(--sun)">👂</span><span class="tx"><span class="name">Anhören</span><span class="meta">So klingt es mit beiden Händen</span></span></button></div>
  <h3 class="sec">Schritt für Schritt zu beiden Händen <span class="sub">${GOALS[goal]?`Dein Ziel jetzt: ${GOALS[goal]}`:''}</span></h3>
  <ol class="ladder">${way.map((h,i)=>{const b=best(h), ok=b>=WAY_OK; return `<li><button class="btn tile${h===nx?' nextup':''}" data-go="${wayGo(id,h)}"><span class="icon" style="background:${ok?'var(--grass)':h===nx?'var(--sun)':'var(--soft)'}">${ok?'✓':i+1}</span>
    <span class="tx"><span class="name">${plain(WAY[h].icon+' '+WAY[h].name)}</span><span class="meta">${WAY[h].sub}${b?` · bestes Ergebnis ${b} %`:''}</span></span></button></li>`;}).join('')}</ol>
  <details class="unit freeprac"><summary><span class="ui">🎯</span><span class="tx"><b>Frei üben</b><span class="small">Einzelne Takte, ganz nach Noten, mit Band</span></span></summary><div class="list two">
  ${tile(`ploop:${id}`,'🔁','Takte üben','Schwierige Stellen als Schleife, immer etwas schneller','','var(--grass)')}
  ${p.song?tile(`psongplay:${id}:light`,'💡',SONG_MODES.light.name,SONG_MODES.light.sub,`song:${id}:light`):''}
  ${Object.entries(HANDS).map(([h,x])=>tile(`pscore:${id}:${h}`,'🎼',`Nach Noten: ${x.name}`,'Am Stück, die Musik wartet auf dich'+(flowOf(id,h)?` · Tempo ${flowOf(id,h)} %`:''))).join('')}
  ${way.includes('mb')?tile(`pband:${id}:r`,'🥁','Mit Band, rechte Hand','Im Takt, die Noten fallen auf die Tasten',`piece:${id}:mr`,'var(--berry)'):''}</div></details>${fingerGuide()}`;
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
  const p=PC(id), key=`piece:${id}:${hand}`; if(!p) return go('piano');
  scoreRun(p,pieceParts(p),hand,{route:`pscore:${id}:${hand}`,back:'ppiece:'+id,head:`${HANDS[hand].icon} ${p.title}`,key,title:p.title,
    log:['piano:'+id,`${p.title} (${HANDS[hand].name})`,'p-song'],done:flow=>{if(flow){const f=data.prefs.flow=data.prefs.flow||{}; f[id+':'+hand]=Math.max(f[id+':'+hand]||0,flow);}}});
}
/* ---------- Takte als Schleife: arg «Hand-erster Takt-Anzahl», ohne Takt die Auswahl ---------- */
function pieceLoop(id,arg){
  if(!PC(id)) return go('piano');
  const p=PC(id), parts=pieceParts(p), [h0,a0,n0]=(arg||'').split('-'), hand=HANDS[h0]?h0:'r', a=+a0, n=+n0||2, z=a+n-1;
  const steps=joinHands(hand==='l'?null:parts.r,hand==='r'?null:parts.l), best=data.prefs.loop||{}, k=(x,y)=>`${id}:${hand}:${x}-${y}`;
  const keep=s=>barOf(p,s.t)>=a&&barOf(p,s.t)<=z, name=(x,y)=>x===y?`Takt ${x}`:`Takte ${x}–${y}`;
  if(!a||steps.filter(keep).length<2){
    const chip=(to,txt,on)=>`<button class="btn small${on?' sun':''}" data-go="ploop:${id}:${to}" aria-pressed="${on}">${txt}</button>`;
    app.innerHTML=`${topbar('ppiece:'+id,'🔁 Takte üben')}<p class="lead small">${p.title}: Wähl eine Stelle. Sie beginnt langsam und wird nach jedem fehlerfreien Durchgang etwas schneller.</p>
    <div class="panel jam"><h3>Hand</h3><div class="chips">${Object.entries(HANDS).map(([h,x])=>chip(`${h}-0-${n}`,x.name,h===hand)).join('')}</div>
    <h3>Länge</h3><div class="chips">${[1,2,4].map(m=>chip(`${hand}-0-${m}`,m===1?'1 Takt':m+' Takte',m===n)).join('')}</div>
    <h3>Stelle</h3><div class="bars-pick">${barRanges(p,steps,n).filter(([x,y])=>steps.filter(s=>barOf(p,s.t)>=x&&barOf(p,s.t)<=y).length>1).map(([x,y])=>`<button class="btn small" data-go="ploop:${id}:${hand}-${x}-${n}">${name(x,y)}${best[k(x,y)]?`<span class="small">${best[k(x,y)]} %</span>`:''}</button>`).join('')}</div>
    <p class="small">Die Prozentzahl ist das schnellste fehlerfreie Tempo im Vergleich zum Zieltempo.</p></div>`;
    liveChip(); return;
  }
  const last=Math.min(z,Math.max(...steps.map(s=>barOf(p,s.t)))), key=k(a,last);
  let goal=best[key]?Math.max(LOOP_START,Math.min(100,best[key]-10)):LOOP_START, fails=0, rounds=0;
  const line=()=>`<span class="beat" style="animation-duration:${(60/(p.tempo*goal/100)).toFixed(2)}s" aria-hidden="true"></span>Ziel: <b id="goal">${goal} %</b> (♩ = ${Math.round(p.tempo*goal/100)})`;
  scoreRun(p,parts,hand,{route:`ploop:${id}:${arg}`,back:`ploop:${id}:${hand}-0-${n}`,head:`${p.title}, ${name(a,last)}`,keep,speed:()=>goal/100,hint:`<span id="lgoal">${line()}</span>`,
    round:(errors,flow)=>{
      const r=loopNext(goal,fails,errors,flow), was=goal; goal=r.goal; fails=r.fails; rounds++;
      if(r.ok){const l=data.prefs.loop=data.prefs.loop||{}; l[key]=Math.max(l[key]||0,r.reached);}
      markDay(); document.getElementById('lgoal').innerHTML=line();
      return `Durchgang ${rounds}: `+(r.ok?(was===100?'fehlerfrei im Zieltempo. Diese Stelle sitzt.':`fehlerfrei. Jetzt mit ${goal} %.`)
        :r.slow?`fehlerfrei, aber noch langsamer als ${goal} %. Der Punkt oben zeigt das Tempo.`
        :goal<was?`${errors} Fehler. Wir gehen zurück auf ${goal} %.`:`${errors} Fehler. Nochmals gleich schnell.`);
    }});
}
/* p: {beats, up, tempo, tech, flats, sym}, parts: {r, l}. o.blind: Blattspiel, ohne Hilfe und Fingersatz; o.hint: Zeile dazu */
function scoreRun(p,parts,hand,o){
  pianoPage(o.route); lastRun=null;
  const steps=joinHands(hand==='l'?null:parts.r,hand==='r'?null:parts.l).filter(o.keep||(()=>true)), all=steps.flatMap(s=>s.ms);
  const SHOW=9;
  const {from,to}=keysFor(all);
  const head=topbar(o.back,o.head);
  let pos=0, errors=0, got=new Set(), missed=0, miss=0, skipped=0, times=[], bad={};
  const wrong=()=>{const b=barOf(p,steps[pos].t); bad[b]=(bad[b]||0)+1;};   // Fehler pro Takt
  app.innerHTML=`${head}<div class="pbar score-bar"><button class="btn small" id="hear">${plain('🔊 Vorspielen')}</button>${o.blind?'':'<button class="btn small" id="names">Hilfe an</button>'}<button class="btn small" id="skip" aria-label="Schritt überspringen">Weiter ›</button><span class="hands">${handHTML(hand,o.hint)}</span></div>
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
    if(pos>=steps.length){fb.textContent=o.round?'':'Geschafft!'; later(finish,o.round?500:1100);}
  };
  function finish(){
    stopAllNotes();
    if(o.round){   // Schleife: gleich nochmals von vorne
      const txt=o.round(errors+skipped,skipped?null:flowPct(steps,times,p.tempo,1));
      pos=page=errors=skipped=0; times=[]; got=new Set(); draw(); fb.textContent=txt; return;
    }
    const flow=skipped?null:flowPct(steps,times,p.tempo);
    if(o.done) o.done(flow);
    lastRun={key:o.key,flow,tempo:p.tempo,even:p.tech&&!skipped?evenPct(steps,times):null,hard:+(Object.entries(bad).sort((a,b)=>b[1]-a[1])[0]||[0])[0],hand};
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
    errors++; miss++; wrong(); kb.flash(m,'bad');
    fb.textContent=want.some(x=>deName(x)===deName(m))?`${deName(m)} stimmt, aber in einer anderen Oktave.`:`Das ist ${deName(m)}. Gesucht: ${want.map(deName).join(' + ')}.`;
    if(!help&&miss===2) draw();
  }});
  const names=()=>{if(!o.blind) $('names').textContent=plain(help?'💡 Hilfe aus':'💡 Hilfe an');};
  if(!o.blind) $('names').onclick=()=>{help=!help; data.prefs.scoreHelp=help; save(); names(); draw();};
  $('hear').onclick=()=>{
    stopAllNotes(); const spb=60/(p.tempo*(o.speed?o.speed():.75)), part=steps.slice(pos,page+SHOW); if(!part.length) return;
    whenPiano(()=>{const t0=pianoCtx().currentTime+.1;
      part.forEach(s=>['r','l'].forEach(h=>s[h]&&s[h].ms.forEach(m=>PLAYING.add(playNote(m,s[h].d*spb*.95,t0+(s.t-part[0].t)*spb)))));});
  };
  $('skip').onclick=()=>{if(pos>=steps.length) return; skipped++; wrong(); advance(pnow());};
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
  if(!PC(id)) return go('piano');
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
  const loop=key.startsWith('piece:')&&lastRun.hard?`<p class="center"><button class="btn small" data-go="ploop:${key.split(':')[1]}:${lastRun.hand}-${Math.max(1,lastRun.hard-1)}-2">Schwierige Stelle üben: ${lastRun.hard>1?`Takte ${lastRun.hard-1}–${lastRun.hard}`:'ab Takt 1'} ›</button></p>`:'';
  return (flow?`<p class="flow">Dein Tempo: <b>${flow} %</b> vom Ziel (♩ = ${tempo}). ${flow>=90?'Das fliesst!':flow>=60?'Schon gut im Fluss.':'Ruhig langsam: zuerst sicher, dann schneller.'}</p>`:'')
    +(even!==null?`<p class="flow">Gleichmässigkeit: <b>${even} %</b>. ${even>=90?'Wie ein Metronom!':even>=75?'Schön ruhig.':'Spiel langsamer und hör auf gleiche Abstände, besonders beim Daumen.'}</p>`:'')+loop;
});

Object.assign(ROUTES,{
  pconnect:a=>pianoConnect(a), pguide:()=>pianoGuide(), pinfo:id=>pianoInfo(id),
  ptunes:()=>tunesPage(), ppiece:(id,g)=>pieceMenu(id,g), pscore:(id,h)=>pieceScore(id,h), pband:(id,h)=>pieceBand(id,h), ploop:(id,a)=>pieceLoop(id,a)
});
