/* Mathe: Seiten und Ablauf. Aufgaben kommen aus js/mathgen.js, Inhalte aus js/data-math.js.
   Wiederholung: Schlüssel 'math:<Aufgabe>' in data.srs; Protokoll: t='math:<Thema>', k='math-<Art>'. */
const MT=id=>MATH_TOPICS.find(t=>t.id===id);
const ML=n=>MATH_LEVELS.find(l=>l.n===+n);
const mathTopicsOf=n=>MATH_TOPICS.filter(t=>t.level===+n);

/* Antwort festhalten: Wiederholung (falls die Aufgabe einen Schlüssel hat) und Protokoll */
function mathGrade(task,ok,answer,mode){
  if(task.key){const k='math:'+task.key; data.srs[k]=review(data.srs[k],ok,today());}
  logAnswer('math:'+task.topic,task.q,'math-'+mode,ok,answer);
  save();
}

/* ---------- Bilder ---------- */
function mathVis(v,help){
  if(!v) return '';
  if(v.type==='dots'){
    let i=0;
    return `<div class="mdots">${v.groups.map(g=>`<span class="mgroup">${Array.from({length:g},()=>{i++; const gone=v.cross&&i>v.groups[0]-v.cross; return `<span class="${gone?'gone':''}">${v.e}</span>`;}).join('')}</span>`).join('<span class="plus">+</span>')}</div>`;
  }
  if(v.type==='array'){
    if(!help) return '';
    return `<div class="marray" style="grid-template-columns:repeat(${v.cols},1fr)">${'<span></span>'.repeat(v.rows*v.cols)}</div><p class="small center">${v.rows} Reihen mit je ${v.cols}</p>`;
  }
  if(v.type==='tens'){
    const bar=`<g>${Array.from({length:10},(_,k)=>`<rect x="0" y="${k*11}" width="14" height="10" rx="2"/>`).join('')}</g>`;
    const w=v.t*20+(v.e?Math.ceil(v.e/5)*16+10:0);
    return `<svg class="mtens" viewBox="0 0 ${Math.max(w,40)} 110" role="img" aria-label="${v.t} Zehner und ${v.e} Einer">
      ${Array.from({length:v.t},(_,k)=>`<g transform="translate(${k*20} 0)" class="ten">${bar}</g>`).join('')}
      ${Array.from({length:v.e},(_,k)=>`<rect class="one" x="${v.t*20+10+Math.floor(k/5)*16}" y="${55+(k%5)*11}" width="10" height="10" rx="2"/>`).join('')}
    </svg>`;
  }
  if(v.type==='money'){
    return `<div class="money">${v.parts.map(x=>x>=10?`<span class="bill b${x}">${x}</span>`:`<span class="coin c${x}">${x}<small>Fr.</small></span>`).join('')}</div>`;
  }
  if(v.type==='clock'){
    const ha=((v.h%12)+v.m/60)*30, ma=v.m*6;
    const hand=(a,len,w,c)=>`<line x1="50" y1="50" x2="${50+len*Math.sin(a*Math.PI/180)}" y2="${50-len*Math.cos(a*Math.PI/180)}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
    return `<svg class="mclock" viewBox="0 0 100 100" role="img" aria-label="Uhr">
      <circle cx="50" cy="50" r="46" class="face"/>
      ${Array.from({length:12},(_,k)=>{const a=(k+1)*30*Math.PI/180; return `<text x="${50+36*Math.sin(a)}" y="${54+36*-Math.cos(a)}" text-anchor="middle">${k+1}</text>`;}).join('')}
      ${Array.from({length:60},(_,k)=>k%5?'':`<line x1="${50+44*Math.sin(k*6*Math.PI/180)}" y1="${50-44*Math.cos(k*6*Math.PI/180)}" x2="${50+41*Math.sin(k*6*Math.PI/180)}" y2="${50-41*Math.cos(k*6*Math.PI/180)}" class="tick"/>`).join('')}
      ${hand(ha,22,5,'var(--ink)')}${hand(ma,34,3,'var(--berry)')}<circle cx="50" cy="50" r="3" fill="var(--ink)"/></svg>`;
  }
  if(v.type==='line'){
    const W=320, x=n=>10+n/v.max*(W-20), n=v.max/v.step;
    return `<svg class="mline" viewBox="0 0 ${W} 70" role="img" aria-label="Zahlenstrahl">
      <line x1="10" y1="40" x2="${W-10}" y2="40" class="axis"/>
      ${Array.from({length:n+1},(_,k)=>`<line x1="${x(k*v.step)}" y1="32" x2="${x(k*v.step)}" y2="48" class="axis"/><text x="${x(k*v.step)}" y="64" text-anchor="middle">${k*v.step}</text>`).join('')}
      ${Array.from({length:n*10+1},(_,k)=>`<line x1="${x(k*v.step/10)}" y1="36" x2="${x(k*v.step/10)}" y2="44" class="minor"/>`).join('')}
      <path d="M${x(v.v)} 30 l-7 -14 h14 z" class="arrow"/></svg>`;
  }
  if(v.type==='shape'){
    const P={triangle:'50,8 92,88 8,88',square:'15,15 85,15 85,85 15,85',rect:'5,25 95,25 95,75 5,75',
      pentagon:'50,6 94,38 77,92 23,92 6,38',hexagon:'27,8 73,8 96,50 73,92 27,92 4,50'};
    return `<svg class="mshape" viewBox="0 0 100 100" role="img" aria-label="Form">${v.shape==='circle'?'<circle cx="50" cy="50" r="42"/>':`<polygon points="${P[v.shape]}"/>`}</svg>`;
  }
  if(v.type==='ruler') return '<div class="mruler" aria-hidden="true">📏</div>';
  return '';
}

/* ---------- Ziffernblock ---------- */
function padHTML(unit){
  return `<div class="padout" aria-live="polite"><span id="pval"></span><span class="unit">${unit||''}</span></div>
  <div class="pad">${[1,2,3,4,5,6,7,8,9].map(d=>`<button class="btn pk" data-d="${d}">${d}</button>`).join('')}
  <button class="btn pk del" data-d="del" aria-label="Löschen">⌫</button><button class="btn pk" data-d="0">0</button>
  <button class="btn pk ok sun" data-d="ok" aria-label="Fertig">✓</button></div>`;
}
let padKeys=null;
function attachPad(onOk,maxLen=4){
  const out=document.getElementById('pval'); let v='';
  const press=d=>{
    if(d==='del') v=v.slice(0,-1);
    else if(d==='ok'){if(v!=='') onOk(v,()=>{v=''; out.textContent='';}); return;}
    else if(v.length<maxLen) v=(v==='0'?'':v)+d;
    out.textContent=v;
  };
  app.querySelectorAll('.pk').forEach(b=>b.onclick=()=>press(b.dataset.d));
  if(padKeys) document.removeEventListener('keydown',padKeys);
  padKeys=e=>{if(!document.body.contains(out)) return; if(/^\d$/.test(e.key)) press(e.key); else if(e.key==='Backspace') press('del'); else if(e.key==='Enter') press('ok');};
  document.addEventListener('keydown',padKeys);
}
CLEANUP.push(()=>{if(padKeys){document.removeEventListener('keydown',padKeys); padKeys=null;}});

/* ---------- Eine Aufgabe ----------
   mode 'practice': falsch → Hinweis, zweiter Versuch; danach Lösung zeigen. 'test': ein Versuch.
   onDone(ok): ok = beim ersten Versuch richtig */
function mathStep(task,head,mode,onDone){
  let tries=0, done=false;
  const choice=task.input==='choice';
  app.innerHTML=`${head}
  <div class="mathcard">${mathVis(task.vis,false)}<p class="mq${task.q.length>24?' long':''}">${task.q.replace('☐','<span class="box">?</span>')}${!choice&&/[+−·:]/.test(task.q)&&task.q.length<16?' =':''}</p>
  ${task.help&&mode==='practice'?'<button class="btn small" id="mhelp">💡 Hilfe</button><div id="mhelpbox"></div>':''}</div>
  ${choice?`<div class="grid words mchoices">${task.choices.map((c,k)=>`<button class="btn opt txt" data-k="${k}"><span class="otext">${c}</span></button>`).join('')}</div>`:padHTML(task.unit)}
  <p class="fb" aria-live="polite"></p>`;
  const fb=app.querySelector('.fb');
  const help=document.getElementById('mhelp');
  if(help) help.onclick=()=>{document.getElementById('mhelpbox').innerHTML=mathVis(task.vis,true); help.hidden=true;};
  const finish=(ok,given)=>{
    done=true; if(tries===0) mathGrade(task,ok,given,mode); // ein falscher erster Versuch ist schon aufgezeichnet
    if(ok){addStars(tries===0?1:0); if(tries===0) starFly(app.querySelector('.mq')); fb.textContent=`${pick(PRAISE)} ${task.q.includes('?')||task.q.includes('☐')?'':task.q+' = '}${task.a}`;}
    else fb.textContent=`Richtig wäre: ${task.a}${task.unit?' '+task.unit:''}`;
    setTimeout(()=>onDone(ok&&tries===0),ok?1300:2600);
  };
  const answer=(given,clear,btn)=>{
    if(done) return;
    if(mathCheck(task,given)){
      if(btn){btn.classList.add('right'); pop(btn); app.querySelectorAll('.opt').forEach(b=>b.disabled=true);}
      return finish(true,given);
    }
    if(btn){btn.classList.add('wrong'); btn.disabled=true;} else nope(app.querySelector('.padout'));
    if(mode==='practice'&&tries===0){
      tries++; mathGrade(task,false,given,mode);
      fb.textContent=task.help?'Fast! Probier es nochmal. Tipp auf 💡 für Hilfe.':'Fast! Probier es nochmal.';
      if(clear) clear();
      return;
    }
    if(mode==='practice'){done=true; fb.textContent=`Richtig wäre: ${task.a}${task.unit?' '+task.unit:''}`; app.querySelectorAll('.opt').forEach(b=>{if(b.textContent===String(task.a)) b.classList.add('right');}); setTimeout(()=>onDone(false),2600); return;}
    app.querySelectorAll('.opt').forEach(b=>{b.disabled=true; if(b.textContent===String(task.a)) b.classList.add('right');});
    finish(false,given);
  };
  if(choice) app.querySelectorAll('.opt').forEach(b=>b.onclick=()=>answer(task.choices[+b.dataset.k],null,b));
  else attachPad((v,clear)=>answer(v,clear,null),String(typeof task.a==='number'?task.a:'').length+2);
}

/* Aufgaben eines Themas: schwache Rechnungen aus der Wiederholung bevorzugen (bis 40 %) */
function mathTasks(topics,n,useWeak=true){
  const weak=useWeak?shuffle(Object.entries(data.srs).filter(([k,s])=>k.startsWith('math:')&&s.w>0&&s.l<3)
    .map(([k])=>mathFromKey(k.slice(5))).filter(x=>x&&topics.includes(x.topic))).slice(0,Math.floor(n*.4)):[];
  const out=[...weak], seen=new Set(weak.map(x=>x.q));
  let guard=0;
  while(out.length<n&&guard++<n*20){const t=mathTask(pick(topics)); if(!seen.has(t.q)){seen.add(t.q); out.push(t);}}
  return shuffle(out);
}
function mathRun(o){ // {key, title, back, again, topics, n, mode}
  const tasks=mathTasks(o.topics,o.n,o.mode==='practice'); let r=0, got=0;
  function round(){
    if(r>=tasks.length){
      if(o.mode==='practice') return mathPracticeEnd(o,got,tasks.length);
      return testEnd(o.key,o.title,o.back,got,tasks.length,o.again);
    }
    const t=tasks[r];
    const head=topbar(o.back,o.title)+dots(tasks.length,r)+(o.topics.length>1?`<p class="from">${MT(t.topic).icon} ${MT(t.topic).name}</p>`:'');
    mathStep(t,head,o.mode,ok=>{if(ok) got++; r++; round();});
  }
  round();
}
function mathPracticeEnd(o,got,n){
  markDay();
  app.innerHTML=`${topbar(o.back,'')}
  <div class="end"><div class="trophy">${got===n?'🏆':'💪'}</div><h2>${got===n?'Alles richtig!':'Gut geübt!'}</h2>
  <p>${got} von ${n} beim ersten Versuch richtig.</p>
  <div class="col"><button class="btn sun" data-go="${o.again}">Nochmal üben</button>
  <button class="btn" data-go="mtest:${o.topics[0]}">Zum Test</button>
  <button class="btn" data-go="${o.back}">Zurück</button></div></div>`;
}

/* ---------- Seiten ---------- */
function mathHome(){
  app.innerHTML=`${topbar('home','🔢 Mathe')}
  ${MATH_LEVELS.map(l=>`<h3 class="sec">${l.icon} ${l.name} <span class="sub">${l.sub}</span></h3>
  <div class="list two">${mathTopicsOf(l.n).map(t=>`<button class="btn tile" data-go="mtopic:${t.id}">
    <span class="icon" style="background:var(--grass)">${t.icon}</span>
    <span class="tx"><span class="name">${t.name} ${medalBadge('math:'+t.id)}</span><span class="meta">${t.sub}</span></span></button>`).join('')}
  <button class="btn tile" data-go="mblitz:${l.n}"><span class="icon" style="background:var(--tang)">⚡</span>
    <span class="tx"><span class="name">Blitzrechnen</span><span class="meta">${bestOf('blitz:'+l.n)?`Rekord: ${bestOf('blitz:'+l.n)} in 60 Sekunden`:'So viele wie möglich in 60 Sekunden'}</span></span></button>
  <button class="btn tile" data-go="men:${l.n}"><span class="icon" style="background:var(--sky)">🇬🇧</span>
    <span class="tx"><span class="name">Rechne auf Englisch</span><span class="meta">Sag das Ergebnis auf Englisch</span></span></button>
  <button class="btn tile ltest" data-go="mltest:${l.n}"><span class="icon" style="background:var(--sun)">📝</span>
    <span class="tx"><span class="name">Test ${l.name} ${medalBadge('mathlevel:'+l.n)}</span><span class="meta">${bestOf('mathlevel:'+l.n)?`Bestes Ergebnis: ${bestOf('mathlevel:'+l.n)} %`:'Bestehen gibt einen Spezial-Sticker!'}</span></span></button>
  </div>`).join('')}`;
}
function mathTopic(id){
  const t=MT(id), b=bestOf('math:'+id);
  app.innerHTML=`${topbar('math',t.icon+' '+t.name)}
  <div class="mathcard"><p class="mq">${t.sub}</p></div>
  <div class="list" style="margin-top:1rem">
    <button class="btn tile" data-go="mpractice:${id}"><span class="icon" style="background:var(--grass)">🌱</span>
      <span class="tx"><span class="name">Üben</span><span class="meta">10 Aufgaben, mit zweitem Versuch und Hilfe</span></span></button>
    <button class="btn tile" data-go="mtest:${id}"><span class="icon" style="background:var(--sun)">📝</span>
      <span class="tx"><span class="name">Test ${medalBadge('math:'+id)}</span><span class="meta">12 Aufgaben, ein Versuch${b?` · Bestes Ergebnis: ${b} %`:''}</span></span></button>
  </div>`;
}

/* Blitzrechnen: 60 Sekunden, so viele richtige wie möglich */
let blitzTimer=null;
CLEANUP.push(()=>{clearInterval(blitzTimer); blitzTimer=null;});
function mathBlitz(n){
  const topics=MATH_MIX[n], best=bestOf('blitz:'+n);
  app.innerHTML=`${topbar('math','⚡ Blitzrechnen')}
  <div class="end"><div class="trophy">⚡</div><h2>${ML(n).name}</h2>
  <p>Rechne so viele Aufgaben wie möglich in 60 Sekunden.${best?` Dein Rekord: ${best}.`:''}</p>
  <div class="col"><button class="btn sun" id="bgo">Los!</button></div></div>`;
  document.getElementById('bgo').onclick=()=>{
    let got=0, wrong=0, left=60, task=null;
    const next=()=>{
      task=mathTasks(topics,1,false)[0];
      if(task.input==='choice') return next();
      app.querySelector('.mq').textContent=task.q+' =';
      document.getElementById('pval').textContent='';
    };
    app.innerHTML=`${topbar('math','⚡ Blitzrechnen')}
    <div class="blitzbar"><span id="btime">60 s</span><span id="bscore">✓ 0</span></div>
    <div class="mathcard"><p class="mq"></p></div>${padHTML()}<p class="fb" aria-live="polite"></p>`;
    next();
    attachPad((v,clear)=>{
      const ok=mathCheck(task,v); mathGrade(task,ok,v,'blitz');
      if(ok){got++; document.getElementById('bscore').textContent='✓ '+got; pop(document.getElementById('bscore'));}
      else{wrong++; nope(app.querySelector('.padout')); app.querySelector('.fb').textContent=`${task.q} = ${task.a}`;}
      clear(); next();
    },5);
    blitzTimer=setInterval(()=>{
      left--; const el=document.getElementById('btime'); if(el) el.textContent=left+' s';
      if(left>0) return;
      clearInterval(blitzTimer); blitzTimer=null;
      const rec=got>best;
      if(rec) data.tests['blitz:'+n]={best:got,last:got,date:today()};
      addStars(Math.min(5,Math.floor(got/5))); markDay();
      app.innerHTML=`${topbar('math','')}
      <div class="end"><div class="trophy">${rec?'🏆':'⚡'}</div><h2>${got} richtig!</h2>
      <p>${rec?(best?`Neuer Rekord! Vorher: ${best}.`:'Dein erster Rekord!'):`Dein Rekord bleibt ${best}.`} ${wrong?`${wrong} waren falsch.`:''}</p>
      <div class="col"><button class="btn sun" data-go="mblitz:${n}">Nochmal</button><button class="btn" data-go="math">Zurück</button></div></div>`;
    },1000);
  };
}

/* Rechne auf Englisch: das Ergebnis auf Englisch sagen (ohne Mikrofon: englisches Zahlwort wählen) */
function mathEnglish(n){
  const topics=MATH_MIX[n].filter(id=>id!=='add1000'&&id!=='sub1000');
  const tasks=mathTasks(topics,8,false).filter(t=>typeof t.a==='number'&&t.a<=100); let r=0, got=0;
  function round(){
    if(r>=tasks.length) return testEnd('mathen:'+n,'Rechne auf Englisch','math',got,tasks.length,'men:'+n);
    const task=tasks[r]; let tries=0, done=false;
    const head=topbar('math','🇬🇧 Rechne auf Englisch')+dots(tasks.length,r);
    const finish=ok=>{
      done=true; mathGrade(task,ok,'','en');
      const fb=app.querySelector('.fb');
      fb.textContent=ok?`${pick(PRAISE)} ${task.q} = ${numberWords(task.a)}`:`${task.q} = ${task.a} – auf Englisch: «${numberWords(task.a)}»`;
      if(ok){got++; addStars(1); starFly(app.querySelector('.mq'));}
      speak(numberWords(task.a));
      setTimeout(()=>{r++; round();},ok?2000:3200);
    };
    if(canSpeak()){
      app.innerHTML=`${head}<div class="mathcard"><p class="mq">${task.q} =</p><p class="de">Sag das Ergebnis auf Englisch!</p></div>
      <div class="ctrl"><button class="btn mic sun" id="emic" aria-label="Antworten">🎤</button><button class="btn round" id="me" hidden aria-label="Meine Aufnahme anhören">🎧</button></div>
      <p class="hint" id="hint">Tipp aufs Mikrofon und sag die Zahl.</p><p class="fb" aria-live="polite"></p>
      <button class="btn small skip" id="dunno">Weiss ich nicht</button>`;
      document.getElementById('dunno').onclick=()=>{if(!done) finish(false);};
      attachMic({btn:document.getElementById('emic'),me:document.getElementById('me'),hint:document.getElementById('hint'),target:null,pool:null,sentence:false,
        idle:'Tipp aufs Mikrofon und sag die Zahl.',isDone:()=>done,
        onResult:res=>{
          const fb=app.querySelector('.fb');
          if(res.error){fb.textContent=res.error==='not-allowed'?'Das Mikrofon ist nicht freigegeben.':micErrorText(res.error); return;}
          const heard=parseNumber(res.alts[0]); countSpeak(heard===task.a);
          if(heard===task.a) return finish(true);
          if(++tries>=2) return finish(false);
          fb.textContent=`Ich habe «${res.alts[0]}» verstanden. Probier es nochmal!`;
        }});
    }else{
      const opts=shuffle([task.a,...numChoices(Math.random,task.a,5).filter(x=>x!==task.a).slice(0,3)]);
      app.innerHTML=`${head}<div class="mathcard"><p class="mq">${task.q} =</p><p class="de">Welches englische Wort ist richtig?</p></div>
      <div class="grid words">${opts.map(o=>`<button class="btn opt txt" data-v="${o}"><span class="otext">${numberWords(o)}</span></button>`).join('')}</div>
      <p class="fb" aria-live="polite"></p>`;
      app.querySelectorAll('.opt').forEach(b=>b.onclick=()=>{
        if(done) return;
        app.querySelectorAll('.opt').forEach(x=>{x.disabled=true; if(+x.dataset.v===task.a) x.classList.add('right');});
        if(+b.dataset.v!==task.a) b.classList.add('wrong');
        finish(+b.dataset.v===task.a);
      });
    }
  }
  round();
}

SUBJECTS.push({id:'math',icon:'🔢',name:'Mathe',color:'var(--c-ma)',shade:'var(--c-ma-d)',
  pages:['math','mtopic','mpractice','mtest','mltest','mblitz','men'],
  resume:(s,id)=>['mtopic','mpractice','mtest'].includes(s)?'mtopic:'+id:null,
  resumeName:r=>{const x=MT(r.split(':')[1]); return x&&x.name;},
  meta:()=>{
  const n=Object.keys(data.srs).filter(k=>k.startsWith('math:')).length;
  return n?`${n} Rechnungen geübt`:'Plus, Minus, Einmaleins, Uhr, Geld';}});
Object.assign(ROUTES,{
  math:()=>mathHome(),
  mtopic:id=>mathTopic(id),
  mpractice:id=>mathRun({key:'math:'+id,title:MT(id).name,back:'mtopic:'+id,again:'mpractice:'+id,topics:[id],n:10,mode:'practice'}),
  mtest:id=>mathRun({key:'math:'+id,title:'Test: '+MT(id).name,back:'mtopic:'+id,again:'mtest:'+id,topics:[id],n:12,mode:'test'}),
  mltest:n=>mathRun({key:'mathlevel:'+n,title:'Test '+ML(n).name,back:'math',again:'mltest:'+n,topics:mathTopicsOf(n).map(t=>t.id),n:12,mode:'test'}),
  mblitz:n=>mathBlitz(+n),
  men:n=>mathEnglish(+n)
});
/* Heute üben: Rechnungen aus der Wiederholung */
PRACTICE_SOURCES.push({id:'math',share:4,
  info:()=>pickPrefix(data,'math:',today(),PRACTICE_N),
  pick:n=>pickPrefix(data,'math:',today(),n,shuffle).list.map(x=>mathFromKey(x.key.slice(5))).filter(Boolean),
  label:t=>`🔢 Mathe · ${MT(t.topic)?MT(t.topic).name:''}`,
  step:(t,head,next)=>mathStep(t,head,'practice',next)});

/* Eltern: Einmaleins-Tafel (grün sitzt, gelb unsicher, rot bereitet Mühe), Ergebnisse, Fehler */
function mathParentsHTML(){
  const cell=(a,b)=>{
    const s=data.srs['math:mul|'+Math.min(a,b)+'x'+Math.max(a,b)];
    const cls=!s?'none':s.l>=3?'good':s.l===0&&s.w>0?'bad':'mid';
    return `<span class="mt ${cls}" title="${a} · ${b} = ${a*b}${s?` · Stufe ${s.l}, ${s.w||0}× falsch`:''}">${a*b}</span>`;
  };
  const tests=MATH_TOPICS.filter(t=>bestOf('math:'+t.id)).map(t=>`${t.icon} ${t.name} ${medalBadge('math:'+t.id)} ${bestOf('math:'+t.id)} %`);
  return `<h3>Einmaleins-Tafel</h3>
  <div class="mtable"><span class="mt head">·</span>${[1,2,3,4,5,6,7,8,9,10].map(b=>`<span class="mt head">${b}</span>`).join('')}
  ${[1,2,3,4,5,6,7,8,9,10].map(a=>`<span class="mt head">${a}</span>${[1,2,3,4,5,6,7,8,9,10].map(b=>cell(a,b)).join('')}`).join('')}</div>
  <p class="small"><span class="lg-good">■</span> sitzt <span class="lg-mid">■</span> unsicher <span class="lg-bad">■</span> zuletzt falsch <span class="lg-none">■</span> noch nicht geübt</p>
  <h3>Wo passieren Fehler?</h3>
  ${subjectStatsHTML('math',{answer:c=>`gerechnet: <b>${c.a}</b>`})}
  <h3>Ergebnisse</h3>
  <p class="small">${MATH_LEVELS.map(l=>`${l.icon} Test ${l.name}: ${bestOf('mathlevel:'+l.n)?medalBadge('mathlevel:'+l.n)+' '+bestOf('mathlevel:'+l.n)+' %':'–'} · Blitzrechnen-Rekord: ${bestOf('blitz:'+l.n)||'–'}`).join('<br>')}</p>
  ${tests.length?`<p class="small">${tests.join(' · ')}</p>`:''}`;
}
PARENT_TABS.push({label:'🔢 Mathe',html:mathParentsHTML});
