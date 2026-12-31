/* Geführte Lektionen: erklären, vormachen, nachspielen, mit der Band spielen. Die App führt von Schritt zu Schritt,
   weiter geht es meist durch Spielen (die Hände bleiben am Klavier). Inhalte in js/data-lessons.js.
   Denselben Ablauf (runSteps) nutzt der Aufbau jeder Melodie (pieceWay): Schritte aus buildWay in js/pianologic.js, Ergebnis tests['piece:<id>:<r|l|e|b>'].
   Ergebnis: tests['lesson:<id>']; angefangene Lektion in prefs.lesson {id, i, pts}. */
const LESSON_DONE=60;
const lessonSet=()=>LESSONS[isGrown()?'grown':'kid'];
const lessonOf=id=>[...LESSONS.kid,...LESSONS.grown].find(l=>l.id===id);
const lessonDone=l=>bestOf('lesson:'+l.id)>=LESSON_DONE;

/* ---------- Der Weg: Karte «als Nächstes» und Etappen (KID_PATH, COURSE in js/data-course.js) ---------- */
const pathUnits=()=>isGrown()?COURSE:KID_PATH;
const GOALS={r:'rechte Hand',l:'linke Hand',b:'beide Hände'};
/* Ein Eintrag des Wegs: Ziel, Anzeige und ob er geschafft ist */
function pathItem(x){
  const [k,id,goal]=x.split(':');
  if(k==='lesson'){const l=lessonOf(id); return {go:'plesson:'+id,icon:l.icon||'▶',name:l.title,sub:`Lektion ${lessonSet().indexOf(l)+1} · ${l.goal}`,done:lessonDone(l),cls:'les'};}
  if(k==='info'){const i=INFOS[id]; return {go:'pinfo:'+id,icon:i.icon,name:i.title,sub:'Kurz lesen',done:!!data.prefs['read_'+id]};}
  if(k==='act'){const a=PA(id), n=a.levels?a.levels.filter((l,i)=>actBest(`${id}:${i+1}`)>=75).length:0;
    return {go:'p'+id,icon:a.icon,name:a.name,sub:a.levels?`${a.sub} · ${n} von ${a.levels.length} Stufen`:a.sub,done:a.levels?n===a.levels.length:actBest(id)>=75,free:id==='free'};}
  const p=PC(id); return {go:`ppiece:${id}:${goal}`,icon:p.icon,name:p.title,sub:`Ziel: ${GOALS[goal]}`,done:wayBest(p,goal,bestOf)>=WAY_OK};
}
const nextStep=()=>pathNext(pathUnits(),x=>pathItem(x).done);
function pathHTML(){
  const units=pathUnits().map(u=>({...u,list:u.items.map(pathItem)})), nx=nextStep(), n=nx&&pathItem(nx);
  const half=n&&data.prefs.lesson&&n.go==='plesson:'+data.prefs.lesson.id&&data.prefs.lesson.i>0;
  const here=nx?pathUnits().find(u=>!u.side&&u.items.includes(nx)).name:'', open=data.prefs.unit===undefined?here:data.prefs.unit;
  const main=units.filter(u=>!u.side).flatMap(u=>u.list).filter(x=>!x.free), done=main.filter(x=>x.done).length;
  return `<button class="btn tile today" data-go="${n?n.go:'ptunes'}"><span class="icon">${n?'▶':'🏆'}</span><span class="tx"><span class="name">${n?(half?'Weiter: ':'')+n.name:'Der ganze Weg ist geschafft!'}</span>
    <span class="meta">${n?n.sub:'Spiel deine Lieder, so oft du willst.'}</span></span></button>
  <div class="progress pathbar" role="img" aria-label="${done} von ${main.length} Schritten geschafft"><span style="width:${Math.round(done/main.length*100)}%"></span></div>${refreshHTML()}
  <h2 class="part">Dein Weg <span class="sub">${done} von ${main.length} Schritten</span></h2>
  ${units.map((u,i)=>`<details class="unit${u.name===here?' here':''}" data-unit="${u.name}"${open===u.name?' open':''}><summary><span class="ui">${u.icon}</span><span class="tx"><b>${u.side?'':(i+1)+'. '}${u.name}</b><span class="small">${u.sub}</span></span><span class="un">${u.list.filter(x=>x.done&&!x.free).length}/${u.list.filter(x=>!x.free).length}</span></summary>
  <div class="list two">${u.list.map((x,k)=>`<button class="btn tile${u.items[k]===nx?' nextup':''}" data-go="${x.go}"><span class="icon" style="background:${x.done?'var(--grass)':x.cls?'var(--sun)':'var(--soft)'}">${x.done?'✓':x.icon}</span>
    <span class="tx"><span class="name">${x.name}</span><span class="meta">${x.sub}</span></span></button>`).join('')}</div></details>`).join('')}`;
}
/* der zuletzt geöffnete Bereich bleibt offen, wenn man aus einer Übung zurückkommt; ohne eigene Wahl ist es die aktuelle Etappe */
function bindPath(){
  app.querySelectorAll('.unit').forEach(d=>d.querySelector('summary').onclick=()=>{data.prefs.unit=d.open?'':d.dataset.unit; save(); if(!d.open) app.querySelectorAll('.unit[open]').forEach(x=>{if(x!==d) x.open=false;});});
}
/* Knopf zum nächsten Schritt auf dem Weg (Ergebnis-Bildschirm); ist er in einer anderen Etappe, öffnet sie sich beim Zurückgehen */
function nextBtn(key){
  const nx=nextStep(); if(!nx) return '<p class="newstk">Du hast den ganzen Weg geschafft! 🏆</p>';
  const n=pathItem(nx); if(data.prefs.unit!==undefined){delete data.prefs.unit; save();}
  return `<p class="center"><button class="btn sun" data-go="${n.go}">${key==='lesson:'+n.go.slice(8)?'Gleich nochmal':nx.startsWith('lesson:')?'Nächste Lektion':'Weiter auf dem Weg'}: ${n.name}${nx.startsWith('tune:')?`, ${GOALS[nx.split(':')[2]]}`:''} ›</button></p>`;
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
CLEANUP.push(()=>{if(['plesson','pway','prefresh'].includes(document.body.dataset.page)) stopVoice();});

/* ---------- Notenmaterial eines Schritts ---------- */
function lessonMaterial(st){
  const p=st.piece?PC(st.piece):st.song?SG(st.song):null, hand=st.hand||(st.r&&st.l?'b':st.l?'l':'r');
  const base=p?{...p,r:p.r||p.notes,l:p.l||''}:{r:st.r||'',l:st.l||'',beats:st.beats||4,tempo:80};
  let r=base.r?parsePart(base.r):[], l=st.easy&&easyLeft(p)||(base.l?parsePart(base.l):[]), up=base.up||0;
  if(st.bars){r=cutBars(r,base,...st.bars); l=cutBars(l,base,...st.bars); up=st.bars[0]?0:up;}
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
  const steps=[...L.steps];
  // Aufwärmen mit dem Letzten aus der vorigen Lektion
  const prev=no&&set[no-1].steps.slice().reverse().find(s=>s.r||s.l||s.piece||s.song);
  if(prev&&lessonDone(set[no-1])) steps.unshift({...prev,...(prev.piece||prev.song?{bars:[prev.bars[0],Math.min(prev.bars[1],prev.bars[0]+4)]}:{}),band:null,demo:false,play:true,
    say:kid?TUTOR.warm:'Zum Aufwärmen: das Stück vom letzten Mal.'});
  runSteps({id,steps,kid,route:'plesson:'+id,back:'piano',title:`${kid?L.icon:'🎹'} ${L.title}`,pref:'lesson',
    end:pct=>{logAnswer('piano:lesson',L.title,'p-song',pct>=LESSON_DONE,null); testEnd('lesson:'+id,`Lektion ${no+1}: ${L.title}`,'piano',pct,100,'plesson:'+id,true);}});
}
/* Eine Stufe im Aufbau einer Melodie: h = r, l, e (zusammen, links einfach) oder b */
function pieceWay(id,h){
  const p=PC(id); if(!p||!WAY[h]||h==='mb'||!wayOf(p).includes(h)) return go(p?'ppiece:'+id:'piano');
  const key=`piece:${id}:${h}`, route=`pway:${id}:${h}`;
  lastRun=null;
  runSteps({id:id+':'+h,steps:buildWay(p,h,!isGrown()),kid:!isGrown(),route,back:'ppiece:'+id,title:`${WAY[h].icon} ${p.title}`,pref:'way',
    end:pct=>{logAnswer('piano:'+id,`${p.title} (${WAY[h].name})`,'p-song',pct>=WAY_OK,null); testEnd(key,`${p.title}: ${WAY[h].name}`,'ppiece:'+id,pct,100,route,true);}});
}
/* Auffrischen: ein gelerntes Lied noch einmal ganz spielen, in der höchsten geschafften Stufe */
const refreshList=()=>tunesDue(data,isGrown()?MELODIES:kidTunes(),today(),WAY_OK);
function tuneRefresh(id){
  const p=PC(id), h=p&&['b','e','l','r'].find(h=>wayOf(p).includes(h)&&wayBest(p,h,bestOf)>=WAY_OK), kid=!isGrown(); if(!h) return go(p?'ppiece:'+id:'piano');
  const key=`piece:${id}:${h}`, route='prefresh:'+id, st={piece:id,hand:h==='e'?'b':h,...(h==='e'?{easy:true}:{}),bars:[0,barCount(p)],demo:false,...(kid?{play:true}:{}),say:kid?TUTOR.warm:'Einmal durchspielen, damit es sitzen bleibt.'};
  lastRun=null;
  runSteps({id:'neu:'+id,steps:[st],kid,route,back:'piano',title:`🔄 ${p.title}`,pref:'way',
    end:pct=>{logAnswer('piano:'+id,`${p.title} (${WAY[h].name})`,'p-song',pct>=WAY_OK,null); testEnd(key,`${p.title}: ${WAY[h].name}`,'piano',pct,100,route,true);}});
}
/* Jedes Spielen einer Melodie plant das nächste Auffrischen; zählt als gewusst, wenn es fällig war */
EXTRA_END.push((key,res)=>{
  const m=key.match(/^(?:piece|song):([^:]+):/); if(!m||!PC(m[1])) return '';
  const k='tune|'+m[1], s=data.srs[k], ok=res.pct>=WAY_OK;
  if(!s?ok:s.d<=today()||!ok){data.srs[k]=review(s,ok,today()); save();}
  return '';
});
const agoText=d=>{const n=Math.round((Date.parse(today())-Date.parse(d))/864e5); return d<'2001'||n>60?'vor langer Zeit':n===1?'gestern':n<14?`vor ${n} Tagen`:`vor ${Math.round(n/7)} Wochen`;};
const refreshHTML=()=>{const x=refreshList()[0]; return x?`<button class="btn tile" data-go="prefresh:${x.p.id}"><span class="icon" style="background:var(--grass)">🔄</span><span class="tx"><span class="name">Auffrischen: ${x.p.title}</span><span class="meta">Zuletzt gespielt ${agoText(x.last)}</span></span></button>`:'';};
/* o: {id, steps, kid, route, back, title, pref: Name der Einstellung für «unterbrochen», end(pct)} */
function runSteps({id,steps,kid,route,back,title,pref,end:finish}){
  pianoPage(route);
  const saved=data.prefs[pref], st0=saved&&saved.id===id&&saved.n===steps.length?saved:{i:0,pts:[]};
  let i=st0.i, pts=st0.pts.slice(), seq=0;
  const on=(f,ms)=>{const s=seq; later(()=>{if(s===seq) f();},ms);};
  const guard=f=>{const s=seq; return (...a)=>{if(s===seq) f(...a);};};
  const head=()=>topbar(back,title)+dots(steps.length,i);
  const bubble=(text,x='')=>`<div class="tutor${kid?'':' plain'}">${kid?'<span class="pia" aria-hidden="true">🐱</span>':''}<p>${text}</p>${kid?'<button class="btn small" id="talk" aria-label="Vorlesen">🔊</button>':''}${x}</div>`;
  const skipBtn='<button class="btn small" id="next">Weiter ›</button>';
  function next(p){
    seq++; stopAllNotes(); if(kid) stopVoice();
    if(p!==undefined&&p!==null) pts.push(p);
    i++; data.prefs[pref]={id,i,pts,n:steps.length}; save();
    if(i>=steps.length) return end();
    step();
  }
  function end(){
    data.prefs[pref]=null; finish(pts.length?Math.round(pts.reduce((a,b)=>a+b,0)/pts.length):0);
  }
  function praise(el){if(kid){addStars(1); starFly(el||app.querySelector('.tutor'));}}
  const bindTalk=text=>{const b=document.getElementById('talk'); if(b) b.onclick=()=>{data.prefs.tutorVoice=true; tutorSay(text,null,true);};};
  function step(){
    seq++; const st=steps[i];
    if(st.find||st.read) return ask(st);
    if(st.r||st.l||st.piece||st.song) return phrase(st);
    explain(st);
  }

  /* Erklären: weiter geht es, wenn die gezeigten Tasten gespielt sind */
  function explain(st){
    const ks=[...Object.keys(st.keys||{}).map(Number),...st.do], {from,to}=keysFor(ks.length?ks:[60],12), got=new Set(); let done=false;
    // ohne eigene Angabe (Noten kennenlernen): Finger aus der Fünffingerlage
    const keys=Object.entries(st.keys||(st.any?{}:Object.fromEntries(st.do.map(m=>[m,fiveFinger(m)])))), hs=new Set(keys.map(([m])=>handOf(+m)));
    const lo=st.any?48:from, hi=st.any?72:to;
    app.innerHTML=`${head()}<div class="pstage">${bubble(st.say)}${st.note?staffSVG([{m:st.note,d:4,cls:'cur'}],{width:160,x0:96,bass:st.bass}):''}
      ${hs.size?handLine(hs.size>1?'b':[...hs][0]):''}<div class="lbar"><p class="fb" aria-live="polite"></p>${skipBtn}</div></div>${keyboardHTML(lo,hi,!st.any)}`;
    const fb=app.querySelector('.fb');
    const kb=attachKeyboard(app,{onDown:m=>{
      if(done) return; const ok=st.any?st.do.some(x=>deName(x)===deName(m)):st.do.includes(m);
      if(!ok){fb.textContent=`Das ist ${deName(m)}${st.do.some(x=>deName(x)===deName(m))?', aber eine andere Oktave':''}. Such ${st.do.map(deName).join(' + ')}.`; kb.flash(m,'bad'); return;}
      got.add(st.any?st.do[0]:m); kb.flash(m,'good');
      if(st.any||st.do.every(x=>got.has(x))){done=true; kb.unmark('next'); fb.textContent=kid?pick(PRAISE):'Genau.'; on(()=>next(),900);}
      else fb.textContent='Noch: '+st.do.filter(x=>!got.has(x)).map(deName).join(', ');
    }});
    keys.forEach(([m,f])=>kb.finger(+m,f,handOf(+m)));
    if(!st.any){st.do.forEach(m=>kb.mark(m,'next')); kb.expect(st.do);}
    document.getElementById('next').onclick=()=>next();
    bindTalk(st.say); if(tutorTalks()) on(()=>tutorSay(st.say),250);
  }

  /* Fragen: Taste suchen oder Note lesen, mehrere hintereinander */
  function ask(st){
    const list=st.find||st.read, read=!!st.read; let k=0, ok=0, tries=0, wait=false;
    const {from,to}=read?keysFor(list,8):{from:60,to:72};
    app.innerHTML=`${head()}<div class="pstage">${bubble(st.say||(read?(kid?TUTOR.read:'Lies die Note und spiel sie.'):(kid?TUTOR.find:'Finde die Taste ohne Hilfe.')))}
      <div id="q"></div>${read?handLine(st.bass?'l':'r'):''}<div class="lbar"><p class="fb" aria-live="polite"></p>${skipBtn}</div></div>${keyboardHTML(from,to,false)}`;
    const fb=app.querySelector('.fb'), q=document.getElementById('q');
    const show=()=>{tries=0; wait=false; fb.textContent=''; kb.unmark('hintk'); kb.noFingers();
      q.innerHTML=read?staffSVG([{m:list[k],d:4}],{width:160,x0:96,bass:st.bass}):`<p class="ptask">Wo ist <b>${list[k]}</b>?</p>`;
      if(read) kb.expect([list[k]]);};
    const kb=attachKeyboard(app,{onDown:m=>{
      if(wait) return; const want=list[k], name=read?deName(want):want, good=read?m===want:deName(m)===name;
      if(tries===0) logPiano(read?(st.bass?'readb':'read'):'find',read?name+midiOctave(want):name,good,good?null:deName(m),read?`piano:read|${want}`:`piano:find|${name}`);
      if(good){wait=true; if(!tries) ok++; kb.flash(m,'good'); fb.textContent=`${kid?pick(PRAISE):'Richtig.'} Das ist ${name}.`; k++;
        on(()=>k<list.length?show():(praise(q),next(Math.round(ok/list.length*100))),1000);}
      else{tries++; kb.flash(m,'bad'); fb.textContent=read&&deName(m)===name?'Richtiger Name, aber andere Oktave!':`Das ist ${deName(m)}. ${read?NOTE_TIPS[want]||`Gesucht ist ${name}.`:KEY_TIPS[name]||''}`;
        if(read&&tries>=2) kb.finger(want,fiveFinger(want),handOf(want));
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
    app.innerHTML=`${head()}<div class="pstage">${bubble(st.say)}<div id="sw"></div>${handLine(M.hand)}
      <div class="lbar"><p class="fb" aria-live="polite"></p><button class="btn small" id="again">👂 Vorspielen</button>${skipBtn}</div></div>${keyboardHTML(from,to,true)}`;
    const fb=app.querySelector('.fb'), sw=document.getElementById('sw');
    const draw=()=>{
      while(pos>=page+SHOW-1&&page+SHOW<M.steps.length) page=Math.min(pos,Math.max(0,M.steps.length-SHOW));
      if(pos<page) page=0;
      sw.innerHTML=scoreSVG(M.steps.slice(page,page+SHOW),pos-page,M.src,M.hand,got);
      kb.unmark('next'); kb.unmark('hintk'); kb.noFingers();
      if(pos>=M.steps.length||phase!=='play'&&phase!=='demo') return;
      const s=M.steps[pos]; if(!blind||miss>=2) stepFingers(kb,s); if(phase==='demo') return;
      s.ms.filter(m=>!got.has(m)).forEach(m=>{if(!blind) kb.mark(m,'next'); else if(miss>=2) kb.mark(m,'hintk');});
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
        <div class="col"><button class="btn sun" id="n">Weiter</button><button class="btn" id="a">${plain(pct<50?'🐢 Nochmal, langsamer':'🔁 Nochmal')}</button>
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
EXTRA_END.push(key=>key.startsWith('lesson:')?nextBtn(key):'');
/* Nach einer Melodie: die nächste Stufe, bis das Ziel auf dem Weg erreicht ist, dann weiter auf dem Weg */
EXTRA_END.push(key=>{
  const m=key.match(/^(?:piece|song):([^:]+):(.+)$/), p=m&&PC(m[1]); if(!p) return '';
  const x=nextStep(), open=x&&x.startsWith(`tune:${p.id}:`)?x.split(':')[2]:null, way=wayOf(p), ok=h=>wayBest(p,h,bestOf)>=WAY_OK;
  // von einem offenen Ziel aus: die erste Stufe bis dahin, die noch fehlt
  const until=open?way.indexOf(open):-1, h=way.find((h,i)=>i<=until&&!ok(h)&&(open==='b'||h===open));
  if(h) return `<p class="center"><button class="btn sun" data-go="${wayGo(p.id,h)}">${key===`piece:${p.id}:${h}`?'Gleich nochmal':'Nächste Stufe'}: ${WAY[h].name} ›</button></p>`;
  return isGrown()&&planNow().some(q=>q.x==='piece:'+p.id)?'':nextBtn(key);
});
Object.assign(ROUTES,{plesson:id=>pianoLesson(id),pway:(id,h)=>pieceWay(id,h),prefresh:id=>tuneRefresh(id)});
