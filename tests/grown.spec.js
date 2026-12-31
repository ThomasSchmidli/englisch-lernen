// Bedienungs-Tests: Übungen für Erwachsene (Training, Akkorde, Blattspiel, Gehör, Begleiten mit Band).
const {test,expect}=require('@playwright/test');
test.beforeEach(async({page},info)=>{
  info.pageErrors=[]; page.on('pageerror',e=>info.pageErrors.push(String(e)));
  page.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|net::ERR|decode/i.test(m.text())) info.pageErrors.push(m.text());});
  await page.route(/cdn\.jsdelivr\.net|huggingface\.co/,r=>r.abort());
  await page.clock.install();
  await page.setViewportSize({width:1024,height:768});
  await page.goto('/'); await expect(page.locator('.hello')).toBeVisible();
  await page.evaluate(()=>{window.pnow=()=>performance.now()/1000; window.whenPiano=f=>f(); loadPiano=()=>Promise.resolve(); liveOpts.who='grown';
    window.hit=(...ms)=>ms.forEach(m=>{LIVE.kb.down(m,pnow()); LIVE.kb.up(m);});
    window.chord=ms=>{ms.forEach(m=>LIVE.kb.down(m,pnow())); ms.forEach(m=>LIVE.kb.up(m));}; go('piano');});
});
test.afterEach(async({},info)=>{expect(info.pageErrors,'JavaScript-Fehler auf der Seite').toEqual([]);});

test('Training: fünf Bereiche, abhaken, weiter zum nächsten, nichts davon beim Kind',async({page})=>{
  await expect(page.locator('.planrow')).toHaveCount(5); await expect(page.locator('.plan')).toContainText('15 Minuten');
  await page.locator('.planrow').first().click(); await expect(page.locator('body')).toHaveAttribute('data-page','ppiece');
  await page.evaluate(()=>{go('pscore:funf:r'); const p=pieceParts(PC('funf')); p.r.forEach(e=>hit(...e.ms));});
  await page.clock.runFor(1200);
  await expect(page.locator('.end')).toContainText('Weiter im Training: Note → Taste');
  await page.evaluate(()=>go('piano')); await expect(page.locator('.planrow.done')).toHaveCount(1); await expect(page.locator('.plan')).toContainText('13 Minuten');
  await expect(page.locator('.week .on')).toHaveCount(1);
  await page.locator('[data-who="kid"]').click(); await expect(page.locator('.plan')).toHaveCount(0); await expect(page.locator('[data-go="pjam"],[data-go="psight"]')).toHaveCount(0);
});

test('Akkorde greifen: jede Stufe, falsche Lage zählt nicht, Zeigen zählt als Fehler',async({page})=>{
  await page.evaluate(()=>go('ptriad')); await expect(page.locator('.list .tile')).toHaveCount(4);
  for(let lv=1;lv<=4;lv++){
    await page.evaluate(l=>go('ptriad:'+l),lv);
    for(let i=0;i<8;i++){
      const want=await page.evaluate(()=>LIVE.expect||null);
      const ms=want||await page.evaluate(()=>window.lastExpect);
      if(lv===1&&i===0){await page.evaluate(m=>hit(m+12),ms[0]>65?ms[0]-24:ms[0]); await expect(page.locator('.fb')).toContainText('andere'); }
      if(lv===1&&i===1) await page.locator('#tip').click();
      await page.evaluate(m=>chord(m),ms); await expect(page.locator('.fb')).toContainText('Richtig'); await page.clock.runFor(1600);
    }
    await expect(page.locator('.end')).toContainText(lv===1?'7 von 8':'8 von 8');
  }
  expect(await page.evaluate(()=>[1,2,3,4].map(n=>bestOf('piano:triad:'+n)))).toEqual([88,100,100,100]);
});

test('Vom Blatt spielen: alle Stufen, ohne Fingersatz und Hilfe, jedes Mal neu',async({page})=>{
  for(let lv=1;lv<=5;lv++){
    await page.evaluate(l=>{go('psight:'+l);},lv); await expect(page.locator('#names')).toHaveCount(0); await expect(page.locator('.score .fing,.kf,.key.next')).toHaveCount(0);
    const a=await page.locator('.score').innerHTML(); await page.evaluate(l=>go('psight:'+l),lv); expect(await page.locator('.score').innerHTML()).not.toBe(a);
    if(lv===1) await page.evaluate(()=>hit(61));
    await page.evaluate(()=>{for(let i=0;i<80&&LIVE.expect&&!/Geschafft/.test(document.querySelector('.fb').textContent);i++) hit(...LIVE.expect);});
    await page.clock.runFor(1200); await expect(page.locator('.end')).toContainText(lv===1?/9\d %/:/100 %/);
  }
});

test('Gehör: Intervalle, Akkordarten, Melodien nachspielen',async({page})=>{
  for(const [r,n] of [['pinter:3',10],['pmood:1',10],['pmood:2',10]]){
    await page.evaluate(r=>{window.heard=[]; const f=playNote; if(!window.spy){spy=true; playNote=(m,...a)=>{heard.push(m); return f(m,...a);};} go(r);},r);
    for(let i=0;i<n;i++){
      await page.evaluate(()=>{heard.length=0;}); await page.clock.runFor(250);
      await page.evaluate(r=>{const u=[...new Set(heard)].sort((a,b)=>a-b), v=r[1]==='i'?u[1]-u[0]:Object.keys(MOODS).find(q=>CHORD_Q[q].join()===u.map(m=>m-u[0]).join()); document.querySelector(`[data-v="${v}"]`).click();},r);
      await expect(page.locator('.fb')).toContainText('Richtig'); await page.clock.runFor(1500);
    }
    await expect(page.locator('.end'),r).toContainText('10 von 10');
  }
  await page.evaluate(()=>{window.seqs=[]; const f=earMelody; earMelody=(...a)=>{const x=f(...a); seqs.push(x); return x;}; go('pecho2:3');});
  for(let i=0;i<8;i++){await page.clock.runFor(100); await page.evaluate(()=>hit(...seqs[seqs.length-1])); await page.clock.runFor(1400);}
  await expect(page.locator('.end')).toContainText('8 von 8');
});

test('Begleiten: auswählen, Griffe lernen, mit Band, improvisieren',async({page})=>{
  await page.evaluate(()=>go('pjam')); await expect(page.locator('.chordrow')).toHaveText(/C\s*G\s*Am\s*F/);
  await page.locator('[data-v="moll"]').click(); await expect(page.locator('.chordrow')).toHaveText(/Am\s*F\s*C\s*G/);
  await page.locator('[data-v="pop"]').click(); await page.locator('[data-set="Tonart"][data-v="5"]').click(); await expect(page.locator('.chordrow')).toHaveText(/F\s*C\s*Dm\s*B♭/);
  await page.locator('[data-v="wechsel"]').click(); await page.locator('[data-go$=":wait"]').click();
  await expect(page.locator('.score .sym').first()).toHaveText('F');
  await page.evaluate(()=>{for(const s of joinHands(jamPiece(JAMS[0],5,'wechsel').r,jamPiece(JAMS[0],5,'wechsel').l)) hit(...s.ms);});
  await page.clock.runFor(1200); await expect(page.locator('.end')).toContainText('100 %');
  expect(await page.evaluate(()=>[bestOf('piano:jam:5-pop-wechsel'),actBest('jam')])).toEqual([100,100]);
  // mit Band: jeden Schritt im Takt
  await page.evaluate(()=>{data.prefs.pianoSpeed=2; go('pjamplay:0-jazz-lang:band'); window.uhr=0; window.real=pnow; pnow=()=>uhr;}); await expect(page.locator('.lanehint')).toContainText('Dm7 – G7 – Cmaj7');
  await page.locator('#start').click(); await page.clock.runFor(100);
  await page.evaluate(()=>{const p=jamPiece(JAMS.find(j=>j.id==='jazz'),0,'lang'); joinHands(p.r,p.l).forEach(s=>{uhr=2.7+s.t*.6; chord(s.ms);}); uhr+=6;});
  await page.clock.runFor(100);
  await expect(page.locator('.end')).toContainText('100 %'); await expect(page.locator('[data-take]')).toHaveCount(1); await page.evaluate(()=>{pnow=real;});
  // improvisieren: Akkorde leuchten mit, Stopp räumt auf
  await page.evaluate(()=>go('pjamplay:0-blues-lang:solo')); await expect(page.locator('.key.fits')).not.toHaveCount(0);
  await page.locator('#start').click(); await page.clock.runFor(3200); await expect(page.locator('.chordrow .on')).toHaveCount(1);
  await page.locator('#start').click(); await expect(page.locator('.chordrow .on')).toHaveCount(0); await expect(page.locator('#start')).toHaveText('▶ Band starten');
  // unbekannte Auswahl führt zurück
  await page.evaluate(()=>go('pjamplay:1-xx-lang:band')); await expect(page.locator('body')).toHaveAttribute('data-page','pjam');
});

test('Technik: Gleichmässigkeit nach der Tonleiter',async({page})=>{
  await page.evaluate(()=>{let t=0; const p=pieceParts(PC('ddur')); window.pnow=()=>t; go('pscore:ddur:r'); p.r.forEach(e=>{t=e.t*.75+1; hit(...e.ms);});});
  await page.clock.runFor(1200);
  await expect(page.locator('.end')).toContainText('Gleichmässigkeit: 100 %'); await expect(page.locator('.end')).toContainText('Dein Tempo: 100 %');
});

test('Takte als Schleife: Auswahl, schneller nach fehlerfreiem Durchgang, langsamer nach Fehlern',async({page})=>{
  await page.evaluate(()=>go('ppiece:kanon')); await page.locator('.freeprac summary').click(); await page.locator('[data-go="ploop:kanon"]').click();
  await page.locator('.chips .btn',{hasText:'Beide Hände'}).click(); await expect(page.locator('.chips .sun')).toHaveText(['Beide Hände','2 Takte']);
  await page.locator('.bars-pick .btn',{hasText:'Takte 3–4'}).click(); await expect(page.locator('#goal')).toHaveText('50 %');
  await page.evaluate(()=>{window.uhr=0; window.pnow=()=>uhr; const p=PC('kanon'), x=pieceParts(p); window.st=joinHands(x.r,x.l).filter(s=>[3,4].includes(barOf(p,s.t)));
    window.lap=(pct,bad)=>{const a=uhr+5; st.forEach((s,i)=>{uhr=a+(s.t-st[0].t)*60/p.tempo/pct*100; if(bad&&!i) hit(st[0].ms[0]+1); chord(s.ms);});};});
  const lap=async(...a)=>{await page.evaluate(a=>lap(...a),a); await page.clock.runFor(700);};
  await lap(60); await expect(page.locator('#goal')).toHaveText('60 %'); await expect(page.locator('.fb')).toContainText('fehlerfrei');
  await lap(40); await expect(page.locator('#goal')).toHaveText('60 %'); await expect(page.locator('.fb')).toContainText('langsamer');
  await lap(80,true); await expect(page.locator('#goal')).toHaveText('60 %'); await lap(80,true); await expect(page.locator('#goal')).toHaveText('50 %');
  await page.locator('.top .btn').first().click(); await expect(page.locator('.bars-pick .btn',{hasText:'Takte 3–4'})).toContainText('50 %');
  // nach einem Stück mit Fehlern: Hinweis auf die Stelle
  await page.evaluate(()=>{go('pscore:kanon:r'); const p=PC('kanon'), x=joinHands(pieceParts(p).r,null); x.forEach(s=>{uhr+=1; if(barOf(p,s.t)===5) hit(s.ms[0]+1); hit(...s.ms);});});
  await page.clock.runFor(1300); await page.locator('.end .btn',{hasText:'Takte 4–5'}).click(); await expect(page.locator('.top h2')).toContainText('Takte 4–5');
});

test('Verlauf: Übungszeit und Ergebnisse, nur für Erwachsene, ruhige Gestaltung ohne Emoji im Titel',async({page})=>{
  await expect(page.locator('.top h2')).toHaveText('Klavier');
  await page.evaluate(()=>go('pstats')); await expect(page.locator('.lead')).toContainText('nächsten Üben');
  await page.evaluate(()=>{const real=Date.now; let ms=real(); Date.now=()=>ms; go('pscore:ddur:r'); let t=0; window.pnow=()=>t; pieceParts(PC('ddur')).r.forEach(e=>{ms+=20000; t=e.t+1; hit(...e.ms);}); Date.now=real;});
  await page.clock.runFor(1200); await page.evaluate(()=>go('piano')); await page.locator('[data-go="pstats"]').click();
  await expect(page.locator('.chart')).toHaveCount(4); await expect(page.locator('[data-chart="p"] .cval')).toContainText('100 %'); await expect(page.locator('[data-chart="e"] .cval')).toContainText('100 %');
  expect(+await page.locator('.kpi b').first().textContent()).toBeGreaterThan(3);
  await page.locator('[data-chart="min"] .cbar').first().click(); await expect(page.locator('[data-chart="min"] .cval')).toContainText('0 min');
  await page.locator('[data-go="pstats:month"]').click(); await expect(page.locator('.tabs .sun')).toHaveText('12 Monate');
  await page.reload(); expect(await page.evaluate(()=>[Object.keys(data.hist).length,Object.keys(loadData(GROWNKEY).hist).length])).toEqual([0,1]);
  await page.evaluate(()=>{liveOpts.who='kid'; go('piano');}); await expect(page.locator('.top h2')).toHaveText('🎹 Klavier'); await expect(page.locator('body')).not.toHaveClass(/grown/);
});
