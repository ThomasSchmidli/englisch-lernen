/* Geführte Lektionen: erklären, vormachen, nachspielen, mit der Band spielen. Die App führt von Schritt zu Schritt,
   weiter geht es meist durch Spielen (die Hände bleiben am Klavier). Inhalte in js/data-lessons.js.
   Ergebnis: tests['lesson:<id>']; angefangene Lektion in prefs.lesson {id, i, pts}. */
const LESSON_DONE=60;
const lessonSet=()=>LESSONS[isGrown()?'grown':'kid'];
const lessonOf=id=>[...LESSONS.kid,...LESSONS.grown].find(l=>l.id===id);
const lessonDone=l=>bestOf('lesson:'+l.id)>=LESSON_DONE;
const nextLesson=()=>lessonSet().find(l=>!lessonDone(l));

/* ---------- Startseite: grosse Karte und Lektionen-Weg ---------- */
function lessonsHTML(){
  const all=lessonSet(), next=nextLesson(), n=all.filter(lessonDone).length, cur=next||all[all.length-1], half=data.prefs.lesson&&data.prefs.lesson.id===cur.id&&data.prefs.lesson.i>0;
  return `<button class="btn tile today" data-go="plesson:${cur.id}"><span class="icon">▶</span><span class="tx"><span class="name">${half?'Weiter: ':`Lektion ${all.indexOf(cur)+1}: `}${cur.title}</span>
    <span class="meta">${next?cur.goal:'Alle Lektionen geschafft! Spiel sie, so oft du willst.'} · ${n} von ${all.length} geschafft</span></span></button>
  <div class="lpath">${all.map((l,i)=>`<button class="lstep${lessonDone(l)?' done':l===next?' now':''}" data-go="plesson:${l.id}" aria-label="Lektion ${i+1}: ${l.title}${lessonDone(l)?', geschafft':''}"><b>${lessonDone(l)?'✓':isGrown()?i+1:l.icon}</b><span>${l.title}</span></button>`).join('')}</div>`;
}

/* ---------- Vorlesen auf Deutsch (für Kinder, die noch nicht gut lesen) ---------- */
const deVoice=()=>speechOK&&(speechSynthesis.getVoices().find(v=>/^de[-_]CH/i.test(v.lang))||speechSynthesis.getVoices().find(v=>/^de/i.test(v.lang)));
const tutorTalks=()=>!isGrown()&&data.prefs.tutorVoice!==false;
/* Text vorlesen, danach (oder nach einer Lesezeit) weiter mit then */
function tutorSay(text,then,force){
  let done=false; const once=()=>{if(!done){done=true; if(then) then();}};
  if(!force&&!tutorTalks()) return void later(once,Math.min(3500,900+text.length*28));
  const n=pageNo, end=()=>{if(n===pageNo){liveQuiet(); once();}};
  // Über das Mikrofon klingt Pia manchmal wie ein Ton: so lange nicht zuhören (USB und MIDI hören sie nicht)
  const start=s=>{if(LIVE.kind==='mic'&&!usbOn()) liveSound(s);};
  playVoice('de',text,{start,end,device:()=>{if(speechOK) try{speechSynthesis.cancel(); const u=new SpeechSynthesisUtterance(text), v=deVoice(); if(v) u.voice=v; u.lang='de-DE'; u.rate=.95;
    u.onend=end; speechSynthesis.speak(u);}catch(e){}}});
  later(once,1500+text.length*95);
}
CLEANUP.push(()=>{if(document.body.dataset.page==='plesson') stopVoice();});

/* ---------- Notenmaterial eines Schritts ---------- */
const SONG_FING={60:1,62:2,64:3,65:4,67:5,69:5};
function lessonMaterial(st){
  const p=st.piece?PC(st.piece):st.song?SG(st.song):null, hand=st.hand||(st.r&&st.l?'b':st.l?'l':'r');
  const base=p?{...p,r:p.r||(p.song?SG(p.song).notes:p.notes),l:p.l||''}:{r:st.r||'',l:st.l||'',beats:st.beats||4,tempo:80};
  let r=base.r?parsePart(base.r):[], l=base.l?parsePart(base.l):[], up=base.up||0;
  if(st.bars){r=cutBars(r,base,...st.bars); l=cutBars(l,base,...st.bars); up=st.bars[0]?0:up;}
  // Lieder stehen ohne Fingersatz da: in der Lage C bis G (mit A für den kleinen Finger) ist er klar
  if(p&&r.every(e=>!e.fs.length&&e.ms.length===1&&SONG_FING[e.ms[0]])) r=r.map(e=>({...e,fs:[SONG_FING[e.ms[0]]]}));
  const m={r:hand==='l'?[]:r,l:hand==='r'?[]:l,beats:base.beats,up,tempo:st.tempo||base.tempo,key:base.key,style:st.band||base.style,hand,src:{r:base.r,l:base.l,beats:base.beats,up}};
  // feste Akkorde mitschneiden
  if(base.ch&&st.bars) m.ch=base.ch.split(' ').slice(...st.bars).join(' ');
  m.steps=joinHands(m.r,m.l); m.all=m.steps.flatMap(s=>s.ms);
  return m;
}

/* ---------- Ablauf ---------- */
function pianoLesson(id){
  const L=lessonOf(id); if(!L) return go('piano');
  const set=LESSONS.kid.includes(L)?LESSONS.kid:LESSONS.grown, no=set.indexOf(L), kid=set===LESSONS.kid;
  pianoPage('plesson:'+id);
  const steps=[...L.steps];
  // Aufwärmen mit dem Letzten aus der vorigen Lektion
  const prev=no&&set[no-1].steps.slice().reverse().find(s=>s.r||s.l||s.piece||s.song);
  if(prev&&lessonDone(set[no-1])) steps.unshift({...prev,...(prev.piece||prev.song?{bars:[prev.bars[0],Math.min(prev.bars[1],prev.bars[0]+4)]}:{}),band:null,demo:false,play:true,
    say:kid?TUTOR.warm:'Zum Aufwärmen: das Stück vom letzten Mal.'});
  const saved=data.prefs.lesson, st0=saved&&saved.id===id&&saved.n===steps.length?saved:{i:0,pts:[]};
  let i=st0.i, pts=st0.pts.slice(), seq=0;
  const on=(f,ms)=>{const s=seq; later(()=>{if(s===seq) f();},ms);};
  const guard=f=>{const s=seq; return (...a)=>{if(s===seq) f(...a);};};
  const head=()=>topbar('piano',`${kid?L.icon:'🎹'} ${L.title}`)+dots(steps.length,i);
  const bubble=(text,x='')=>`<div class="tutor${kid?'':' plain'}">${kid?'<span class="pia" aria-hidden="true">🐱</span>':''}<p>${text}</p>${kid?'<button class="btn small" id="talk" aria-label="Vorlesen">🔊</button>':''}${x}</div>`;
  const skipBtn='<button class="btn small" id="next">Weiter ›</button>';
  function next(p){
    seq++; stopAllNotes(); if(kid) stopVoice();
    if(p!==undefined&&p!==null) pts.push(p);
    i++; data.prefs.lesson={id,i,pts,n:steps.length}; save();
    if(i>=steps.length) return end();
    step();
  }
  function end(){
    data.prefs.lesson=null; const pct=pts.length?Math.round(pts.reduce((a,b)=>a+b,0)/pts.length):0;
    logAnswer('piano:lesson',L.title,'p-song',pct>=LESSON_DONE,null);
    testEnd('lesson:'+id,`Lektion ${no+1}: ${L.title}`,'piano',pct,100,'plesson:'+id,true);
  }
  function praise(el){if(kid){addStars(1); starFly(el||app.querySelector('.tutor'));}}
  const bindTalk=text=>{const b=document.getElementById('talk'); if(b) b.onclick=()=>{data.prefs.tutorVoice=true; tutorSay(text,null,true);};};
  const finger=(kb,m,f)=>{const k=kb.keyEl(m); if(k&&f){const s=document.createElement('i'); s.className='kf'; s.textContent=f; k.appendChild(s);}};
  const noFingers=()=>app.querySelectorAll('.kf').forEach(x=>x.remove());
  function step(){
    seq++; const st=steps[i];
    if(st.find||st.read) return ask(st);
    if(st.r||st.l||st.piece||st.song) return phrase(st);
    explain(st);
  }

  /* Erklären: weiter geht es, wenn die gezeigten Tasten gespielt sind */
  function explain(st){
    const ks=[...Object.keys(st.keys||{}).map(Number),...st.do], {from,to}=keysFor(ks.length?ks:[60],12), got=new Set(); let done=false;
    const lo=st.any?48:from, hi=st.any?72:to;
    app.innerHTML=`${head()}<div class="pstage">${bubble(st.say)}${st.note?staffSVG([{m:st.note,d:4,cls:'cur'}],{width:160,x0:96,bass:st.bass}):''}
      <div class="lbar"><p class="fb" aria-live="polite"></p>${skipBtn}</div></div>${keyboardHTML(lo,hi,!st.any)}`;
    const fb=app.querySelector('.fb');
    const kb=attachKeyboard(app,{onDown:m=>{
      if(done) return; const ok=st.any?st.do.some(x=>deName(x)===deName(m)):st.do.includes(m);
      if(!ok){fb.textContent=`Das ist ${deName(m)}${st.do.some(x=>deName(x)===deName(m))?', aber eine andere Oktave':''}. Such ${st.do.map(deName).join(' + ')}.`; kb.flash(m,'bad'); return;}
      got.add(st.any?st.do[0]:m); kb.flash(m,'good');
      if(st.any||st.do.every(x=>got.has(x))){done=true; kb.unmark('next'); fb.textContent=kid?pick(PRAISE):'Genau.'; on(()=>next(),900);}
      else fb.textContent='Noch: '+st.do.filter(x=>!got.has(x)).map(deName).join(', ');
    }});
    Object.entries(st.keys||{}).forEach(([m,f])=>finger(kb,+m,f));
    if(!st.any){st.do.forEach(m=>kb.mark(m,'next')); kb.expect(st.do);}
    document.getElementById('next').onclick=()=>next();
    bindTalk(st.say); if(tutorTalks()) on(()=>tutorSay(st.say),250);
  }

  /* Fragen: Taste suchen oder Note lesen, mehrere hintereinander */
  function ask(st){
    const list=st.find||st.read, read=!!st.read; let k=0, ok=0, tries=0, wait=false;
    const {from,to}=read?keysFor(list,8):{from:60,to:72};
    app.innerHTML=`${head()}<div class="pstage">${bubble(st.say||(read?(kid?TUTOR.read:'Lies die Note und spiel sie.'):(kid?TUTOR.find:'Finde die Taste ohne Hilfe.')))}
      <div id="q"></div><div class="lbar"><p class="fb" aria-live="polite"></p>${skipBtn}</div></div>${keyboardHTML(from,to,false)}`;
    const fb=app.querySelector('.fb'), q=document.getElementById('q');
    const show=()=>{tries=0; wait=false; fb.textContent=''; kb.unmark('hintk');
      q.innerHTML=read?staffSVG([{m:list[k],d:4}],{width:160,x0:96,bass:st.bass}):`<p class="ptask">Wo ist <b>${list[k]}</b>?</p>`;
      if(read) kb.expect([list[k]]);};
    const kb=attachKeyboard(app,{onDown:m=>{
      if(wait) return; const want=list[k], name=read?deName(want):want, good=read?m===want:deName(m)===name;
      if(tries===0) logPiano(read?(st.bass?'readb':'read'):'find',read?name+midiOctave(want):name,good,good?null:deName(m),read?`piano:read|${want}`:`piano:find|${name}`);
      if(good){wait=true; if(!tries) ok++; kb.flash(m,'good'); fb.textContent=`${kid?pick(PRAISE):'Richtig.'} Das ist ${name}.`; k++;
        on(()=>k<list.length?show():(praise(q),next(Math.round(ok/list.length*100))),1000);}
      else{tries++; kb.flash(m,'bad'); fb.textContent=read&&deName(m)===name?'Richtiger Name, aber andere Oktave!':`Das ist ${deName(m)}. ${read?NOTE_TIPS[want]||`Gesucht ist ${name}.`:KEY_TIPS[name]||''}`;
        if(tries>=2) for(let x=from;x<=to;x++) if(read?x===want:deName(x)===name) kb.mark(x,'hintk');}
    }});
    document.getElementById('next').onclick=()=>next(Math.round(ok/list.length*100));
    const t=app.querySelector('.tutor p').textContent; bindTalk(t); if(tutorTalks()) on(()=>tutorSay(t),250);
    show();
  }

  /* Musik: vormachen, nachspielen (die App wartet), bei vielen Fehlern nochmal langsam, danach mit der Band */
  function phrase(st){
    const M=lessonMaterial(st), SHOW=9, {from,to}=keysFor(M.all), blind=st.demo===false&&st.play!==true;
    let round=0, pos=0, errors=0, got=new Set(), missed=0, miss=0, page=0, phase='wait', best=0, lastAt=0;
    if(st.play===false) return withBand(st,M);
    app.innerHTML=`${head()}<div class="pstage">${bubble(st.say)}<div id="sw"></div>
      <div class="lbar"><p class="fb" aria-live="polite"></p><button class="btn small" id="again">👂 Vorspielen</button>${skipBtn}</div></div>${keyboardHTML(from,to,true)}`;
    const fb=app.querySelector('.fb'), sw=document.getElementById('sw');
    const draw=()=>{
      while(pos>=page+SHOW-1&&page+SHOW<M.steps.length) page=Math.min(pos,Math.max(0,M.steps.length-SHOW));
      if(pos<page) page=0;
      sw.innerHTML=scoreSVG(M.steps.slice(page,page+SHOW),pos-page,M.src,M.hand,got);
      kb.unmark('next'); kb.unmark('hintk'); noFingers();
      if(phase!=='play'||pos>=M.steps.length) return;
      const s=M.steps[pos];
      s.ms.filter(m=>!got.has(m)).forEach(m=>{if(!blind) kb.mark(m,'next'); else if(miss>=2) kb.mark(m,'hintk');});
      if(!blind) ['r','l'].forEach(h=>s[h]&&s[h].fs.forEach((f,j)=>finger(kb,s[h].ms[j],f)));
      kb.expect(s.ms);
    };
    function demo(){
      seq++; phase='demo'; pos=0; page=0; got=new Set(); stopAllNotes(); draw(); fb.textContent=kid?'Hör zu 👂':'Hör zu.';
      const spb=60/(M.tempo*(round?.6:.8)), t0=M.steps[0].t;
      whenPiano(guard(()=>{const c=pianoCtx().currentTime+.2;
        M.steps.forEach((s,j)=>{['r','l'].forEach(h=>s[h]&&s[h].ms.forEach(m=>PLAYING.add(playNote(m,s[h].d*spb*.92,c+(s.t-t0)*spb))));
          on(()=>{pos=j; draw(); s.ms.forEach(m=>{const k=kb.keyEl(m); if(k){k.classList.add('lit'); later(()=>k.classList.remove('lit'),Math.max(150,(s.r||s.l).d*spb*800));}});},200+(s.t-t0)*spb*1000);});
        const e=M.steps[M.steps.length-1]; on(play,200+(e.t+Math.max(e.r?e.r.d:0,e.l?e.l.d:0)-t0)*spb*1000+150);}));
    }
    function play(){
      seq++; phase='play'; pos=0; page=0; errors=0; miss=0; got=new Set(); draw();
      fb.textContent=blind?(kid?'Lies und spiel!':'Jetzt ab Noten.'):kid?'Jetzt du! Ich warte auf dich.':'Jetzt du. Die App wartet auf jeden Ton.';
    }
    function finished(){
      phase='done'; seq++; const pct=Math.max(0,Math.round(100-errors*100/M.steps.length)); best=Math.max(best,pct);
      if(pct<70&&round<2){round++; fb.textContent=kid?'Fast! Hör nochmal zu, ich spiele es langsamer.':'Noch unsicher. Nochmal, etwas langsamer.'; return on(demo,1800);}
      fb.textContent=kid?pick(PRAISE):pct===100?'Fehlerfrei.':'Gut.'; praise(sw);
      on(()=>st.band?withBand(st,M,best):next(best),1300);
    }
    const kb=attachKeyboard(app,{onDown:(m,t)=>{
      if(phase!=='play') return; const want=M.steps[pos].ms;
      if(want.includes(m)){got.add(m);
        if(want.every(x=>got.has(x))){lastAt=t; pos++; got=new Set(); miss=0; missed=0; fb.textContent=''; if(pos>=M.steps.length){draw(); return finished();}}
        return draw();}
      if(pos&&M.steps[pos-1].ms.includes(m)&&t-lastAt<.3) return;   // letzter Ton klingt noch nach
      if(LIVE.kind==='mic'&&want.length>1&&!missed){missed=1; return;}   // ein fremder Ton im Akkord kann ein Hörfehler sein
      errors++; miss++; kb.flash(m,'bad'); fb.textContent=`Das ist ${deName(m)}${want.some(x=>deName(x)===deName(m))?', aber in einer anderen Oktave':''}. Gesucht: ${want.map(deName).join(' + ')}.`;
      if(blind&&miss===2) draw();
    }});
    document.getElementById('again').onclick=demo;
    document.getElementById('next').onclick=()=>st.band?(stopAllNotes(),withBand(st,M,best)):next(best);
    draw(); bindTalk(st.say); tutorSay(st.say,guard(()=>{if(phase==='wait') (blind||st.demo===false?play:demo)();}));
    if(blind||st.demo===false){phase='play'; draw();}   // wer schon anfängt, muss nicht warten
  }

  /* Im Takt mit der Band; danach wählen: weiter, nochmal, schneller, eigenen Auftritt hören */
  function withBand(st,M,before,speed=kid?.85:.9){
    seq++; const notes=flatNotes(M.r,M.l);
    songBeat({...M},notes,keysFor(M.all),head(),guard(pct=>{
      stopAllNotes(); LIVE.kb=null; pct=Math.round(pct); const score=Math.max(pct,before||0);
      app.innerHTML=`${head()}<div class="end"><div class="trophy">${pct>=90?'🤩':pct>=75?'🎉':pct>=50?'👏':'💪'}</div>
        <h2>${pct>=90?'Das groovt!':pct>=75?'Stark gespielt!':pct>=50?'Gut dabei!':'Der Anfang ist gemacht!'}</h2>
        <p>${pct} % der Töne im Takt.${pct<50?' Probier es ruhig nochmal, etwas langsamer.':''}</p>${takeHTML()}
        <div class="col"><button class="btn sun" id="n">Weiter</button><button class="btn" id="a">${pct<50?'🐢 Nochmal, langsamer':'🔁 Nochmal'}</button>
        ${pct>=75&&speed<1.1?'<button class="btn" id="f">🐇 Nochmal, schneller</button>':''}</div></div>`;
      liveChip(); if(pct>=50) praise(app.querySelector('.trophy'));
      document.getElementById('n').onclick=()=>next(score);
      document.getElementById('a').onclick=()=>{stopAllNotes(); withBand(st,M,score,pct<50?Math.max(.55,speed-.15):speed);};
      const f=document.getElementById('f'); if(f) f.onclick=()=>{stopAllNotes(); withBand(st,M,score,speed+.15);};
    }),{speed,hint:st.play===false?st.say:kid?'Und jetzt mit der Band!':'Jetzt mit der Band.'});
    if(st.play===false&&tutorTalks()) on(()=>tutorSay(st.say),250);
  }
  if(i>=steps.length) i=0;
  step();
}
EXTRA_END.push(key=>{
  if(!key.startsWith('lesson:')) return '';
  const n=nextLesson(); return n?`<p class="center"><button class="btn sun" data-go="plesson:${n.id}">${n.id===key.slice(7)?'Gleich nochmal':'Nächste Lektion'}: ${n.title} ›</button></p>`:'<p class="newstk">Du hast alle Lektionen geschafft! 🏆</p>';
});
ROUTES.plesson=id=>pianoLesson(id);
