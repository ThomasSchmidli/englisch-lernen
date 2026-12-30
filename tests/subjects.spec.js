// Bedienungs-Tests für Mathe, Klavier, gemeinsames «Heute üben» und den Eltern-Bereich der Fächer.
const {test,expect}=require('@playwright/test');

test.beforeEach(async({page},info)=>{
  info.pageErrors=[];
  page.on('pageerror',e=>info.pageErrors.push(String(e)));
  page.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|net::ERR|decode/i.test(m.text())) info.pageErrors.push(m.text());});
  await page.route(/cdn\.jsdelivr\.net|huggingface\.co/,r=>r.abort());
  await page.clock.install();
  // Die Audio-Uhr steht in Playwright still: Klavier-Zeit an die (gesteuerte) Seitenuhr binden
  await page.addInitScript(()=>{window.__fakeClock=true;});
});
test.afterEach(async({},info)=>{expect(info.pageErrors,'JavaScript-Fehler auf der Seite').toEqual([]);});

const start=async(page,state)=>{
  if(state) await page.addInitScript(s=>localStorage.setItem('englisch-lernen-v1',JSON.stringify(s)),state);
  await page.goto('/');
  await expect(page.locator('.hello')).toBeVisible();
  await page.evaluate(()=>{window.pnow=()=>performance.now()/1000;});
};
const wait=(page,ms=3000)=>page.clock.runFor(ms);

/* ---------- Mathe ---------- */
/* Lösung einer angezeigten Rechnung ausrechnen (für Plus/Minus/Mal/Geteilt) */
const solve=q=>{
  let m=q.match(/Doppelte von (\d+)/); if(m) return 2*m[1];
  m=q.match(/Hälfte von (\d+)/); if(m) return m[1]/2;
  m=q.match(/(\d+) ([+−·:]) (\d+)/); const a=+m[1], b=+m[3]; return {'+':a+b,'−':a-b,'·':a*b,':':a/b}[m[2]];
};
async function typeAnswer(page,v){
  for(const d of String(v)) await page.locator(`.pk[data-d="${d}"]`).click();
  await page.locator('.pk[data-d="ok"]').click();
}

test('Mathe: Startseite mit drei Klassen und allen Themen',async({page})=>{
  await start(page);
  await page.locator('.tile.subject[data-go="math"]').click();
  const n=await page.evaluate(()=>({levels:MATH_LEVELS.length,topics:MATH_TOPICS.length}));
  await expect(page.locator('h3.sec')).toHaveCount(n.levels);
  await expect(page.locator('[data-go^="mtopic:"]')).toHaveCount(n.topics);
  await expect(page.locator('[data-go^="mblitz:"]')).toHaveCount(n.levels);
  await expect(page.locator('[data-go^="mltest:"]')).toHaveCount(n.levels);
});

test('Mathe: jedes Thema lässt sich öffnen und zeigt eine Aufgabe',async({page})=>{
  await start(page);
  const ids=await page.evaluate(()=>MATH_TOPICS.map(t=>t.id));
  for(const id of ids){
    await page.evaluate(i=>go('mpractice:'+i),id);
    await expect(page.locator('.mq')).toBeVisible();
    await expect(page.locator('.pad, .mchoices')).toHaveCount(1);
  }
});

test('Mathe-Test: 12 richtige Antworten ergeben Gold, Ergebnis gespeichert',async({page})=>{
  await start(page);
  await page.evaluate(()=>go('mtest:add20'));
  for(let i=0;i<12;i++){
    const q=await page.locator('.mq').textContent();
    await typeAnswer(page,solve(q));
    await expect(page.locator('.fb')).toContainText('=');
    await wait(page,1500);
  }
  await expect(page.locator('.end')).toContainText('12 von 12');
  const d=await page.evaluate(()=>JSON.parse(localStorage.getItem('englisch-lernen-v1')));
  expect(d.tests['math:add20'].best).toBe(100);
  expect(Object.keys(d.srs).filter(k=>k.startsWith('math:add|')).length).toBeGreaterThan(0);
});

test('Mathe üben: falsch, Hinweis, zweiter Versuch; Auswahl-Aufgaben',async({page})=>{
  await start(page);
  await page.evaluate(()=>go('mpractice:mul'));
  const q=await page.locator('.mq').textContent();
  await typeAnswer(page,solve(q)+1);
  await expect(page.locator('.fb')).toContainText('nochmal');
  await page.locator('#mhelp').click();
  await expect(page.locator('.marray')).toBeVisible();
  await typeAnswer(page,solve(q));
  await expect(page.locator('.fb')).toContainText(String(solve(q)));
  // Auswahl: Uhr
  await page.evaluate(()=>go('mtest:clock'));
  await expect(page.locator('.mclock')).toBeVisible();
  await page.locator('.mchoices .opt').first().click();
  await expect(page.locator('.mchoices .opt.right')).toHaveCount(1);
});

test('Klassen-Test bestanden gibt den Mathe-Spezial-Sticker',async({page})=>{
  await start(page);
  await page.evaluate(()=>{
    // alle Aufgaben richtig: Lösung direkt eingeben
    window.__auto=true;
    go('mltest:1');
  });
  for(let i=0;i<12;i++){
    await page.evaluate(()=>{
      const opts=[...document.querySelectorAll('.mchoices .opt')];
      if(opts.length){ // Auswahl: richtige über den Ablauf finden (Vergleichen und Formen)
        const q=document.querySelector('.mq').textContent;
        let a;
        const m=q.match(/(\d+) \? (\d+)/); if(m) a=+m[1]<+m[2]?'<':+m[1]>+m[2]?'>':'=';
        else{const shape=document.querySelector('.mshape polygon,.mshape circle'); const pts=shape.getAttribute('points');
          a=!pts?'Kreis':{3:'Dreieck',5:'Fünfeck',6:'Sechseck'}[pts.split(' ').length]||(pts.startsWith('15,')?'Quadrat':'Rechteck');}
        opts.find(o=>o.textContent===a).click(); return;
      }
      const q=document.querySelector('.mq').textContent;
      let v;
      const m=q.match(/(\d+) ([+−·:]) (\d+)/);
      if(m){const a=+m[1],b=+m[3]; v={'+':a+b,'−':a-b,'·':a*b,':':a/b}[m[2]];}
      else if(/Doppelte von (\d+)/.test(q)) v=2*+q.match(/Doppelte von (\d+)/)[1];
      else if(/Hälfte von (\d+)/.test(q)) v=+q.match(/Hälfte von (\d+)/)[1]/2;
      else v=document.querySelectorAll('.mgroup span').length; // Zählen
      for(const d of String(v)) document.querySelector(`.pk[data-d="${d}"]`).click();
      document.querySelector('.pk[data-d="ok"]').click();
    });
    await wait(page,1500);
  }
  await expect(page.locator('.end')).toContainText('12 von 12');
  await expect(page.locator('.newstk')).toContainText('🐣');
});

test('Blitzrechnen: 60 Sekunden, Rekord wird gespeichert',async({page})=>{
  await start(page);
  await page.evaluate(()=>go('mblitz:1'));
  await page.locator('#bgo').click();
  for(let i=0;i<5;i++){
    const q=await page.locator('.mq').textContent();
    await typeAnswer(page,solve(q));
  }
  await expect(page.locator('#bscore')).toContainText('5');
  await wait(page,61000);
  await expect(page.locator('.end h2')).toContainText('5 richtig');
  const d=await page.evaluate(()=>JSON.parse(localStorage.getItem('englisch-lernen-v1')));
  expect(d.tests['blitz:1'].best).toBe(5);
});

test('Rechne auf Englisch: gesprochene Zahl wird verstanden',async({page})=>{
  await start(page);
  await page.evaluate(()=>{window.hearLocal=()=>{const q=document.querySelector('.mq').textContent; const m=q.match(/(\d+) ([+−·:]) (\d+)/);
    const a=+m[1],b=+m[3], v={'+':a+b,'−':a-b,'·':a*b,':':a/b}[m[2]]; return {result:Promise.resolve({alts:[numberWords(v)],ok:null}),stop(){}};};});
  await page.evaluate(()=>go('men:2'));
  for(let i=0;i<8&&!(await page.locator('.end').count());i++){
    await expect(page.locator('#emic')).toBeEnabled();
    await page.locator('#emic').click();
    await expect(page.locator('.fb')).toContainText('=');
    await wait(page,2200);
  }
  await expect(page.locator('.end')).toContainText('richtig (100 %)');
});

/* ---------- Klavier ---------- */
/* Eine Taste wie mit dem Finger drücken (weisse Tasten unten, damit keine schwarze darüber liegt) */
async function press(page,m,up=true){
  const k=page.locator(`.key[data-m="${m}"]`); const b=await k.boundingBox();
  const black=await k.evaluate(e=>e.classList.contains('black'));
  await page.mouse.move(b.x+b.width/2,b.y+b.height*(black?.5:.85));
  await page.mouse.down(); if(up) await page.mouse.up();
}
const noteOfStaff=page=>page.evaluate(()=>{
  const e=document.querySelector('.staff ellipse'); const step=Math.round((78-+e.getAttribute('cy'))/5);
  const whites=[]; for(let m=55;m<=96;m++) if(!isBlack(m)) whites.push(m);
  return whites[whites.indexOf(64)+step];
});

test('Klavier: Startseite mit Weihnachtsliedern, Levels und Übungen',async({page})=>{
  await start(page);
  await page.locator('.tile.subject[data-go="piano"]').click();
  await expect(page.locator('h3.sec').first()).toContainText('Weihnachtslieder');
  const n=await page.evaluate(()=>({x:SONGS.filter(s=>s.xmas).length,songs:SONGS.length,acts:PIANO_ACTS.filter(a=>a.level).length}));
  expect(n.x).toBeGreaterThanOrEqual(5);
  await expect(page.locator('[data-go^="psong:"]')).toHaveCount(n.songs);
  await expect(page.locator('[data-go^="p"][data-go*="find"], [data-go^="pfree"], [data-go^="plearn"], [data-go^="pname"], [data-go^="phigh"], [data-go^="pread"], [data-go^="prhythm"], [data-go^="pecho"], [data-go^="pchord"]')).toHaveCount(n.acts);
});

test('Frei spielen: Tasten, Aufnahme und Abspielen',async({page})=>{
  await page.setViewportSize({width:1024,height:768});
  await start(page);
  await page.evaluate(()=>go('pfree'));
  await expect(page.locator('.key.white')).toHaveCount(15);
  await page.locator('#rec').click();
  await press(page,60,false);
  await expect(page.locator('.key[data-m="60"]')).toHaveClass(/down/);
  await page.mouse.up();
  await press(page,64); await press(page,67);
  await page.locator('#rec').click();
  await expect(page.locator('#play')).toBeEnabled();
  await page.locator('#play').click();
  await wait(page,1000);
  const d=await page.evaluate(()=>JSON.parse(localStorage.getItem('englisch-lernen-v1')));
  expect(d.prefs.pianoRec.map(x=>x.m)).toEqual([60,64,67]);
});

test('Tasten finden und Noten lesen: richtige Taste, falsche Taste',async({page})=>{
  await page.setViewportSize({width:1024,height:768});
  await start(page);
  await page.evaluate(()=>go('pfind'));
  for(let i=0;i<10;i++){
    const name=await page.locator('.ptask b').textContent();
    const m=await page.evaluate(n=>{for(let x=60;x<72;x++) if(deName(x)===n) return x;},name);
    if(i===0){await press(page,m===60?62:60); await expect(page.locator('.fb')).toContainText('Such weiter');}
    await press(page,m);
    await wait(page,1300);
  }
  await expect(page.locator('.end')).toContainText('9 von 10');
  await page.evaluate(()=>go('pread2'));
  for(let i=0;i<10;i++){
    const m=await noteOfStaff(page);
    await press(page,m);
    await wait(page,1300);
  }
  await expect(page.locator('.end')).toContainText('10 von 10');
});

test('Tasten kennenlernen: Taste leuchtet, dann Frage ohne Leuchten; Noten benennen',async({page})=>{
  await page.setViewportSize({width:1024,height:768});
  await start(page);
  await page.evaluate(()=>go('plearn'));
  const keys=await page.evaluate(()=>LEARN_KEYS);
  for(let i=0;i<keys.length;i++){
    await expect(page.locator('.ptask b')).toHaveText(await page.evaluate(m=>deName(m),keys[i]));
    await expect(page.locator(`.key[data-m="${keys[i]}"]`)).toHaveClass(/hintk/);
    await press(page,keys[i]); await wait(page,1400);
    await expect(page.locator('.ptask')).toContainText('Wo ist');
    await expect(page.locator('.key.hintk')).toHaveCount(0);
    const name=await page.locator('.ptask b').textContent();
    const m=await page.evaluate(n=>LEARN_KEYS.find(x=>deName(x)===n),name);
    if(i===3){await press(page,m===60?62:60); await expect(page.locator('.fb')).toContainText('Das ist');}
    await press(page,m); await wait(page,1400);
  }
  await expect(page.locator('.end')).toContainText('6 von 7');
  await page.evaluate(()=>go('pname'));
  for(let i=0;i<10;i++){
    await expect(page.locator('[data-n]')).toHaveCount(3);
    const m=await noteOfStaff(page), n=await page.evaluate(m=>deName(m),m);
    if(i===0){const w=await page.locator('[data-n]').evaluateAll((b,n)=>b.map(x=>x.dataset.n).find(x=>x!==n),n);
      await page.locator(`[data-n="${w}"]`).click(); await expect(page.locator('.fb')).toContainText('Nein');}
    await page.locator(`[data-n="${n}"]`).click(); await wait(page,1400);
  }
  await expect(page.locator('.end')).toContainText('9 von 10');
});

test('Lied Stück für Stück: Teil hören, nachspielen, am Schluss das ganze Lied',async({page})=>{
  await page.setViewportSize({width:1024,height:768});
  await start(page);
  await page.evaluate(()=>go('psongplay:entchen:parts'));
  const parts=await page.evaluate(()=>{const s=SG('entchen'); return splitSong(parseSong(s.notes),s.beats||4).map(p=>p.map(n=>n.m));});
  for(let i=0;i<parts.length;i++){
    await expect(page.locator('#pt')).toContainText('Hör zu');
    await page.locator(`.key[data-m="${parts[i][0]}"]`).waitFor();
    await wait(page,8000);
    await expect(page.locator('#pt')).toContainText('Jetzt du');
    if(i===0){await press(page,parts[0][0]+2); await expect(page.locator('.fb')).toContainText('leuchtende Taste');}
    for(const m of parts[i]){await expect(page.locator(`.key[data-m="${m}"]`)).toHaveClass(/next/); await press(page,m);}
    await wait(page,1500);
  }
  await expect(page.locator('#pt')).toContainText('ganze Lied');
  for(const m of parts.flat()) await press(page,m);
  await wait(page,1500);
  await expect(page.locator('.end')).toBeVisible();
  const d=await page.evaluate(()=>JSON.parse(localStorage.getItem('englisch-lernen-v1')));
  expect(d.tests['song:entchen:parts'].best).toBeGreaterThanOrEqual(95);
});

test('Lied anhören lässt sich stoppen',async({page})=>{
  await start(page);
  await page.evaluate(()=>go('psong:jingle'));
  await page.locator('#listen').click();
  await expect(page.locator('#listen .name')).toHaveText('Stopp');
  await page.locator('#listen').click();
  await expect(page.locator('#listen .name')).toHaveText('Anhören');
  expect(await page.evaluate(()=>PLAYING.size)).toBe(0);
  await page.locator('#listen').click();
  await wait(page,60000);   // nach dem Lied wieder «Anhören»
  await expect(page.locator('#listen .name')).toHaveText('Anhören');
});

test('Lied mit Leuchttasten: Weihnachts-Sticker, wenn alle Weihnachtslieder gespielt sind',async({page})=>{
  await page.setViewportSize({width:1024,height:768});
  const tests={}; for(const id of ['wewish','joy','stille','deck']) tests[`song:${id}:light`]={best:80};
  await start(page,{stars:0,known:{},tests});
  await page.evaluate(()=>go('psongplay:jingle:light'));
  const notes=await page.evaluate(()=>parseSong(SG('jingle').notes).map(n=>n.m));
  for(const m of notes){
    await expect(page.locator(`.key[data-m="${m}"]`)).toHaveClass(/next/);
    await press(page,m);
  }
  await wait(page,1500);
  await expect(page.locator('.end')).toContainText('100 %');
  await expect(page.locator('.newstk')).toContainText('🎅');
});

test('Lied mit Noten: falsche Taste zählt als Fehler',async({page})=>{
  await page.setViewportSize({width:1024,height:768});
  await start(page);
  await page.evaluate(()=>go('psongplay:entchen:notes'));
  await expect(page.locator('.staff .cur').first()).toBeVisible();
  const notes=await page.evaluate(()=>parseSong(SG('entchen').notes).map(n=>n.m));
  await press(page,notes[0]+2);
  await expect(page.locator('.fb')).toContainText('Das ist');
  for(const m of notes) await press(page,m);
  await wait(page,1500);
  await expect(page.locator('.end')).toContainText('%');
  const d=await page.evaluate(()=>JSON.parse(localStorage.getItem('englisch-lernen-v1')));
  expect(d.tests['song:entchen:notes'].best).toBe(96);
});

test('Lied im Takt: Noten fallen, richtig gespielte Töne werden gezählt',async({page})=>{
  await page.setViewportSize({width:1024,height:768});
  await start(page);
  await page.evaluate(()=>go('psongplay:entchen:beat'));
  await page.locator('#start').click();
  await expect(page.locator('#lh.count')).toHaveText(/^[1-4]$/);
  const plan=await page.evaluate(()=>{const s=SG('entchen'), spb=60/Math.round(s.tempo*.6); return {spb,notes:parseSong(s.notes).map(n=>({m:n.m,t:n.t*spb}))};});
  // Start = jetzt + Einzählen (4 Schläge) + 0,3 s; jede Note zu ihrer Zeit spielen
  const base=await page.evaluate(()=>pnow()), t0=base+4*plan.spb+.3;
  for(const n of plan.notes){
    const now=await page.evaluate(()=>pnow());
    const ms=Math.round((t0+n.t-now)*1000); if(ms>0) await wait(page,ms);
    await press(page,n.m);
  }
  await wait(page,4000);
  await expect(page.locator('.end')).toBeVisible();
  const best=await page.evaluate(()=>JSON.parse(localStorage.getItem('englisch-lernen-v1')).tests['song:entchen:beat'].best);
  expect(best).toBeGreaterThanOrEqual(75);
});

test('Hoch oder tief, Nachspielen, Rhythmus und Akkorde laufen durch',async({page})=>{
  await page.setViewportSize({width:1024,height:768});
  await start(page);
  await page.evaluate(()=>go('phigh'));
  for(let i=0;i<10;i++){await page.locator('#hi').click(); await wait(page,2700);}
  await expect(page.locator('.end')).toBeVisible();
  // Akkorde: drei Finger gleichzeitig
  await page.evaluate(()=>go('pchord'));
  await page.evaluate(()=>{
    const c=CHORDS[0];
    c.notes.forEach((n,i)=>{const k=document.querySelector(`.key[data-m="${noteMidi(n)}"]`).getBoundingClientRect();
      document.querySelector('.kb').dispatchEvent(new PointerEvent('pointerdown',{pointerId:10+i,bubbles:true,clientX:k.left+k.width/2,clientY:k.top+k.height*.85}));});
  });
  await expect(page.locator('.fb')).toContainText('Schön');
  // Rhythmus: Ablauf bis zur Bewertung
  await page.evaluate(()=>go('prhythm'));
  await page.locator('#listen').click(); await wait(page,8000);
  await expect(page.locator('#go')).toBeEnabled();
  await page.locator('#go').click(); await wait(page,3200);
  for(let i=0;i<4;i++){await page.locator('#drum').dispatchEvent('pointerdown'); await wait(page,750);}
  await wait(page,1200); // Bewertung ist sichtbar, bevor die nächste Runde kommt
  await expect(page.locator('.rhy .perfect, .rhy .good, .rhy .miss').first()).toBeVisible();
  // Nachspielen: falsche Taste gibt Hinweis
  await page.evaluate(()=>go('pecho'));
  await wait(page,500);
  await expect(page.locator('.key.white')).toHaveCount(5);   // C bis G
  for(const m of [60,62,64,65,67,60,62,64,65,67]) await press(page,m);
  await expect(page.locator('.fb')).not.toBeEmpty();      // «Fast!» oder Lob, je nach Tonfolge
});

test('Klavier hochkant auf dem Handy: Hinweis zum Drehen bei grossen Liedern',async({page})=>{
  await page.setViewportSize({width:375,height:740});
  await start(page);
  await page.evaluate(()=>go('psongplay:stille:light'));
  await expect(page.locator('.rotate')).toBeVisible();
  await page.evaluate(()=>go('psongplay:entchen:light'));
  await expect(page.locator('.key.white')).toHaveCount(8);
});

/* ---------- Fächer zusammen ---------- */
test('Heute üben mischt Englisch, Mathe und Klavier',async({page})=>{
  await page.setViewportSize({width:1024,height:768});
  await start(page,{stars:0,known:{animals:['dog','cat','cow']},
    srs:{'math:mul|3x7':{l:1,d:'2026-01-01'},'math:add|5+3':{l:1,d:'2026-01-01'},'piano:read|64':{l:1,d:'2026-01-01'},'piano:find|G':{l:1,d:'2026-01-01'}}});
  await expect(page.locator('[data-go="practice"]')).toContainText('Aufgaben warten');
  await page.locator('[data-go="practice"]').click();
  await expect(page.locator('.dots span')).toHaveCount(7);
  const seen=new Set();
  for(let i=0;i<7;i++){
    const from=await page.locator('.from').textContent(); seen.add(['🇬🇧','🔢','🎹'].find(x=>from.includes(x)));
    if(await page.locator('.pad').count()){ await typeAnswer(page,solve(await page.locator('.mq').textContent())); await wait(page,1500); }
    else if(await page.locator('.staff').count()){ await press(page,await noteOfStaff(page)); await wait(page,1400); }
    else if(await page.locator('.ptask b').count()){ const n=await page.locator('.ptask b').textContent(); await press(page,await page.evaluate(x=>{for(let m=60;m<72;m++) if(deName(m)===x) return m;},n)); await wait(page,1400); }
    else { while(!(await page.locator('.opt.right').count())) await page.locator('.opt:not([disabled])').first().click(); await wait(page,3000); }
  }
  await expect(page.locator('.end')).toBeVisible();
  expect([...seen].sort()).toEqual(['🇬🇧','🎹','🔢'].sort());
});

test('Eltern: Reiter für Mathe (Einmaleins-Tafel) und Klavier (Lieder)',async({page})=>{
  await start(page,{stars:0,known:{},srs:{'math:mul|3x7':{l:0,d:'2026-01-01',w:2},'math:mul|2x5':{l:4,d:'2030-01-01'}},
    log:[{d:'2026-12-05',t:'math:mul',e:'3 · 7',k:'math-test',ok:0,a:'24'},{d:'2026-12-05',t:'piano:read2',e:'E4',k:'p-read',ok:0,a:'F4'},{d:'2026-12-05',t:'piano:read2',e:'G4',k:'p-read',ok:1}]});
  await page.locator('[data-go="parents"]').click();
  await page.locator('[data-tab="1"]').click();
  await expect(page.locator('.mtable .mt.bad')).toHaveCount(2);   // 3·7 und 7·3
  await expect(page.locator('.mtable .mt.good')).toHaveCount(2);  // 2·5 und 5·2
  await expect(page.locator('#tabbody .hard')).toContainText('gerechnet: 24');
  await page.locator('[data-tab="2"]').click();
  await expect(page.locator('#tabbody .hardtbl')).toContainText('Stille Nacht');
  await expect(page.locator('#tabbody .hard')).toContainText('gedrückt: F4');
});

test('Handy-Breite: Mathe und Klavier ohne seitliches Scrollen',async({page})=>{
  await page.setViewportSize({width:360,height:740});
  await start(page);
  for(const r of ['math','mtopic:clock','mpractice:money','mpractice:numberline','mpractice:placevalue','piano','pfind','pread','psong:stille','parents']){
    await page.evaluate(x=>go(x),r);
    const w=await page.evaluate(()=>document.documentElement.scrollWidth);
    expect(w,r).toBeLessThanOrEqual(360);
  }
});

test('Klavier: Hand und Finger stehen auf den Tasten, in den Noten und bei den fallenden Noten',async({page})=>{
  await start(page);
  await page.evaluate(()=>go('psong:entchen')); await expect(page.locator('.fguide .handpic')).toHaveCount(1);
  await page.evaluate(()=>go('psongplay:entchen:light'));
  await expect(page.locator('.key[data-m="60"] .kf.r')).toHaveText('1'); await expect(page.locator('#hl')).toContainText('Finger 1 (Daumen)');
  await page.evaluate(()=>LIVE.kb.down(60,pnow()));
  await expect(page.locator('.kf')).toHaveCount(1); await expect(page.locator('.key[data-m="62"] .kf')).toHaveText('2');
  await page.evaluate(()=>go('psongplay:ode:notes')); await expect(page.locator('.staff .fing.now')).toHaveText('3'); await expect(page.locator('.kf')).toHaveCount(0);
  await page.evaluate(()=>go('pscore:ode2:b'));
  await expect(page.locator('.key[data-m="48"] .kf.l')).toHaveText('5'); await expect(page.locator('.key[data-m="64"] .kf.r')).toHaveText('3');
  await expect(page.locator('.hands')).toContainText('Linke Hand');
  // fallende Noten: Finger als reiner Text (Elemente darin bremsen jedes Bild)
  await page.evaluate(()=>{loadPiano=()=>Promise.resolve(); go('psongplay:entchen:beat'); document.getElementById('start').click();}); await wait(page,300);
  await expect(page.locator('.fnote').first()).toHaveText('1'); await expect(page.locator('.fnote *')).toHaveCount(0);
  await page.evaluate(()=>go('pchord')); await expect(page.locator('.kf')).toHaveText(['1','3','5']);
  await page.evaluate(()=>go('preadb')); await expect(page.locator('.hands')).toHaveText(/Linke Hand/); await expect(page.locator('.kf')).toHaveCount(0);
});
