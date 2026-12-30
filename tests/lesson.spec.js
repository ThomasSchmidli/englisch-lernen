// Bedienungs-Tests: geführte Lektionen, Begleitband, USB-Klavier von selbst wählen.
const {test,expect}=require('@playwright/test');
test.beforeEach(async({page},info)=>{
  info.pageErrors=[];
  page.on('pageerror',e=>info.pageErrors.push(String(e)));
  page.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|net::ERR|decode/i.test(m.text())) info.pageErrors.push(m.text());});
  await page.route(/cdn\.jsdelivr\.net|huggingface\.co/,r=>r.abort());
  await page.clock.install();
});
test.afterEach(async({},info)=>{expect(info.pageErrors,'JavaScript-Fehler auf der Seite').toEqual([]);});
const start=async(page,who='kid')=>{
  await page.goto('/'); await expect(page.locator('.hello')).toBeVisible();
  await page.evaluate(who=>{window.pnow=()=>performance.now()/1000; window.whenPiano=f=>{const n=pageNo; if(n===pageNo) f();}; loadPiano=()=>Promise.resolve(); liveOpts.who=who;},who);
};
/* Einen Schritt lösen wie jemand, der alles richtig spielt */
const solve=page=>page.evaluate(()=>{
  const q=document.querySelector('#q'), hit=m=>LIVE.kb.down(m,pnow(),null);
  if(document.querySelector('#n')){document.querySelector('#n').click(); return 'weiter';}
  if(document.querySelector('.lane')){const b=document.querySelector('#start'); if(!b.disabled) b.click(); return 'band';}
  const L=lessonOf(pianoRoute.split(':')[1]);
  const marks=[...document.querySelectorAll('.key.next')].map(k=>+k.dataset.m);
  if(marks.length){marks.forEach(hit); return 'marke';}
  if(LIVE.expect){LIVE.expect.slice().forEach(hit); return 'erwartet';}
  if(q&&q.querySelector('.ptask b')){const n=q.querySelector('b').textContent; for(let m=60;m<72;m++) if(deName(m)===n) hit(m); return 'suchen';}
  const any=L.steps.find(s=>s.any&&document.querySelector('.tutor p').textContent===s.say); if(any) hit(any.do[0]);
  return 'warten';
});
const run=async(page,id)=>{
  await page.evaluate(id=>go('plesson:'+id),id);
  for(let k=0;k<700;k++){
    if(await page.locator('.end [data-go^="plesson"]').count()) return;
    const was=await solve(page);
    await page.clock.runFor(was==='band'?4000:was==='warten'?1500:350);
  }
  throw new Error('Lektion '+id+' endet nicht: '+await page.evaluate(()=>app.innerText.slice(0,200)));
};
for(const [who,ids] of [['kid',['k1','k2','k3','k4']],['kid',['k5','k6','k7','k8']],['kid',['k9','k10','k11','k12']],['grown',['e1','e2','e3','e4']],['grown',['e5','e6','e7','e8']],['grown',['e9','e10','e11','e12']],['grown',['e13','e14','e15']],['grown',['e16','e17','e18']]])
test(`Lektionen ${ids[0]} bis ${ids[ids.length-1]} lassen sich durchspielen`,async({page})=>{
  test.setTimeout(180000);
  await start(page,who);
  for(const id of ids){await run(page,id); await expect(page.locator('.end h2'),id).toBeVisible(); expect(await page.evaluate(id=>'lesson:'+id in data.tests,id)).toBe(true);}
});

test('Lektion: Karte auf der Startseite, unterbrechen und weitermachen, nach Fehlern nochmal langsamer',async({page})=>{
  await start(page); await page.evaluate(()=>go('piano'));
  await expect(page.locator('.tile.today')).toContainText('Lektion 1: Deine ersten drei Töne');
  await expect(page.locator('.lstep')).toHaveCount(12);
  await page.locator('.tile.today').click();
  await expect(page.locator('.tutor')).toContainText('Pia');
  await page.evaluate(()=>LIVE.kb.down(62,pnow())); await expect(page.locator('.fb')).toContainText('Das ist D');
  await page.evaluate(()=>LIVE.kb.down(60,pnow())); await page.clock.runFor(1000);
  await expect(page.locator('.tutor')).toContainText('anderes C');
  await page.evaluate(()=>go('piano')); await expect(page.locator('.tile.today')).toContainText('Weiter: Deine ersten');
  await page.locator('.tile.today').click(); await expect(page.locator('.tutor')).toContainText('anderes C');
  // bis zum ersten Spielschritt, dann absichtlich falsch
  for(let k=0;k<4;k++) await page.locator('#next').click();
  await expect(page.locator('.tutor')).toContainText('Treppe'); await page.clock.runFor(12000);
  await expect(page.locator('.fb')).toContainText('Jetzt du');
  await page.evaluate(()=>{for(const m of [60,62,64]){LIVE.kb.down(67,pnow()); LIVE.kb.down(m,pnow());}});
  await expect(page.locator('.fb')).toContainText('langsamer');
  await page.clock.runFor(9000); await expect(page.locator('.fb')).toContainText('Jetzt du');
});

test('Im Takt mit Band: Treffer sofort sichtbar, Serie, eigener Auftritt',async({page})=>{
  await start(page);
  await page.evaluate(()=>{window.bands=[]; const f=playBand; playBand=(...a)=>{bands.push(a[3]); return f(...a);}; data.prefs.pianoSpeed=2; go('psongplay:entchen:beat');});
  // eigene Uhr: sonst verschiebt eine ausgelastete Maschine die Töne; Lied beginnt nach 4 Schlägen und 0,3 s
  await page.evaluate(()=>{window.uhr=0; pnow=()=>uhr;});
  await page.locator('#start').click(); await page.clock.runFor(100);
  const n=await page.evaluate(()=>parseSong(SG('entchen').notes).map(x=>({m:x.m,t:x.t*.6})));
  for(const x of n){await page.evaluate(x=>{uhr=2.7+x.t; LIVE.kb.down(x.m,uhr); LIVE.kb.up(x.m);},x); await page.clock.runFor(40);
    if(x===n[4]){await expect(page.locator('.combo')).toContainText('🔥 5'); await expect(page.locator('.fnote.perfect,.fnote.good')).toHaveCount(5);}}
  await page.evaluate(()=>{uhr+=6;}); await page.clock.runFor(100);
  await expect(page.locator('.end')).toContainText('100 %');
  await page.locator('[data-take]').click(); await expect(page.locator('[data-take]')).toHaveText('⏹ Stopp');
  expect(await page.evaluate(()=>bands)).toEqual([true,true]);
  // ausschalten
  await page.evaluate(()=>{bands=[]; go('psongplay:entchen:beat');}); await page.locator('#band').click(); await expect(page.locator('#band')).toContainText('aus');
  await page.locator('#start').click(); await page.clock.runFor(100); expect(await page.evaluate(()=>bands)).toEqual([]);
});

test('USB-Klavier: wird von selbst statt des eingebauten Mikrofons genommen, Band dann ohne Akkorde',async({page})=>{
  await start(page);
  await page.evaluate(()=>{
    window.keep=navigator.mediaDevices; window.asked=[]; window.stops=0;
    const mk=(label,id)=>({label,readyState:'live',stop(){stops++;},getSettings:()=>({deviceId:id})});
    navigator.mediaDevices.enumerateDevices=async()=>[{kind:'audioinput',deviceId:'a',label:'iPad Mikrofon'},{kind:'audioinput',deviceId:'u',label:'Digital Piano'}];
    navigator.mediaDevices.getUserMedia=async c=>{const u=c.audio.deviceId&&c.audio.deviceId.exact==='u'; asked.push(u?'u':'a'); const t=mk(u?'Digital Piano':'iPad Mikrofon',u?'u':'a'); return {getTracks:()=>[t],getAudioTracks:()=>[t]};};
    const ctx=pianoCtx(); ctx.createMediaStreamSource=()=>ctx.createGain(); go('pconnect');
  });
  await page.locator('#cmic').click();
  await expect(page.locator('#lst')).toContainText('Digital Piano'); await expect(page.locator('#cu')).toContainText('USB-Kabel');
  expect(await page.evaluate(()=>[asked,stops])).toEqual([['a','u'],1]);
  await page.evaluate(()=>{window.full=null; const f=playBand; playBand=(...a)=>{full=a[3]; return f(...a);}; go('pband:funf:r');});
  await page.locator('#start').click(); await page.clock.runFor(200);
  expect(await page.evaluate(()=>[full,LIVE.ear.low])).toEqual([false,130]);
  await page.evaluate(()=>go('piano')); expect(await page.evaluate(()=>LIVE.ear.low)).toBe(0);
  await expect(page.locator('.tile.live')).toContainText('USB-Kabel');
});
