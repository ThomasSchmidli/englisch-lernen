// Bedienungs-Tests: echtes Klavier (MIDI und Mikrofon vorgetäuscht), Kurs für Erwachsene, Stücke mit beiden Händen.
const {test,expect}=require('@playwright/test');

test.beforeEach(async({page},info)=>{
  info.pageErrors=[];
  page.on('pageerror',e=>info.pageErrors.push(String(e)));
  page.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|net::ERR|decode/i.test(m.text())) info.pageErrors.push(m.text());});
  await page.route(/cdn\.jsdelivr\.net|huggingface\.co/,r=>r.abort());
  await page.clock.install();
  // MIDI-Klavier: window.midi(status, note, stärke) schickt eine Nachricht
  await page.addInitScript(()=>{
    const input={name:'P-145BT',state:'connected',onmidimessage:null}, acc={inputs:new Map(),onstatechange:null};
    window.plug=on=>{on?acc.inputs.set('1',input):acc.inputs.delete('1'); if(acc.onstatechange) acc.onstatechange({});};
    acc.inputs.set('1',input);
    navigator.requestMIDIAccess=async()=>acc;
    window.midi=(a,b,c)=>input.onmidimessage&&input.onmidimessage({data:new Uint8Array([a,b,c])});
    window.tap=m=>{midi(0x90,m,80); midi(0x80,m,0);};
  });
});
test.afterEach(async({},info)=>{expect(info.pageErrors,'JavaScript-Fehler auf der Seite').toEqual([]);});
const start=async page=>{
  await page.goto('/'); await expect(page.locator('.hello')).toBeVisible();
  await page.evaluate(()=>{window.pnow=()=>performance.now()/1000;});
};
const midiOn=async page=>{
  await page.evaluate(()=>go('pconnect')); await page.locator('#cmidi').click();
  await expect(page.locator('#lst')).toContainText('P-145BT');
};
const tap=(page,...ms)=>page.evaluate(l=>l.forEach(m=>tap(m)),ms);
const saved=(page,k='englisch-lernen-v1')=>page.evaluate(x=>JSON.parse(localStorage.getItem(x)),k);

test('E-Piano über MIDI: verbinden, Probe, abstecken, Lied spielen',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await start(page); await midiOn(page);
  await tap(page,62); await expect(page.locator('#cn')).toContainText('D');
  await tap(page,60); await expect(page.locator('#ch')).toContainText('mittlere C');
  await page.evaluate(()=>plug(false)); await expect(page.locator('#lst')).toContainText('Warte');
  await page.evaluate(()=>plug(true)); await expect(page.locator('#lst')).toContainText('Verbunden');
  // hochkant auf dem Handy: mit echtem Klavier hat jedes Lied Platz
  await page.evaluate(()=>go('psongplay:jakob:light'));
  await expect(page.locator('.rotate')).toHaveCount(0);
  await expect(page.locator('.livechip.on')).toBeVisible();
  const notes=await page.evaluate(()=>parseSong(SG('jakob').notes).map(n=>n.m));
  await tap(page,notes[0]-12); await expect(page.locator('.fb')).toContainText('zu tief');
  await tap(page,...notes); await page.clock.runFor(1500);
  await expect(page.locator('.end')).toContainText('97 %');
});

test('E-Piano über das Mikrofon: Töne kommen an, App hört sich nicht selbst, aus auf anderen Seiten',async({page})=>{
  await start(page);
  await page.evaluate(()=>{
    window.stopped=0; window.keep=navigator.mediaDevices;   // sonst verwirft WebKit das vorgetäuschte getUserMedia
    const track={label:'iPad Mikrofon',readyState:'live',stop(){window.stopped++;},getSettings:()=>({deviceId:'a'})};
    navigator.mediaDevices.getUserMedia=async c=>{window.asked=c.audio; return {getTracks:()=>[track],getAudioTracks:()=>[track]};};
    const ctx=pianoCtx(); ctx.createMediaStreamSource=()=>ctx.createGain();
    // Klavierähnlichen Ton erzeugen und dem Zuhörer geben
    window.sing=(ms,quiet=.5)=>{const r=LIVE.rate, n=Math.round(r*.7), y=new Float32Array(Math.round(r*quiet)+n);
      ms.forEach(m=>{const f=midiFreq(m); for(let i=0;i<n;i++){const s=i/r; let v=0; for(let h=1;h<=7;h++) v+=Math.sin(2*Math.PI*f*h*s)*Math.pow(.62,h-1)*Math.exp(-s*(2+h)); y[Math.round(r*quiet)+i]+=v*.2*Math.min(1,s/.004);}});
      for(let i=0;i<y.length;i++) y[i]+=(Math.random()-.5)*.001;
      for(let i=0;i<y.length;i+=1024) LIVE.ear.push(y.subarray(i,i+1024));};
    go('pconnect');
  });
  await page.locator('#cmic').click();
  await expect(page.locator('#lst')).toContainText('iPad Mikrofon');
  expect(await page.evaluate(()=>asked.echoCancellation===false&&asked.noiseSuppression===false&&asked.autoGainControl===false)).toBe(true);
  await page.evaluate(()=>sing([60])); await expect(page.locator('#cn')).toContainText('C');
  await expect(page.locator('#ch')).toContainText('mittlere C');
  // Akkord prüfen
  await page.evaluate(()=>go('pchord'));
  await page.evaluate(()=>sing(CHORDS[0].notes.map(noteMidi)));
  await expect(page.locator('.fb')).toContainText('Schön');
  // während die App vorspielt, zählt nichts
  await page.evaluate(()=>{go('pscore:kadenz:r'); playNote(72,2); sing([60,64,67],.2);});
  expect(await page.evaluate(()=>document.querySelector('#pg').style.width)).toBe('0%');
  await page.evaluate(()=>{LIVE.ear.mutedUntil=0; sing([60,64,67]);});
  expect(await page.evaluate(()=>document.querySelector('#pg').style.width)).toBe('25%');
  // andere Fächer brauchen das Mikrofon selbst
  await page.evaluate(()=>go('english'));
  expect(await page.evaluate(()=>[stopped,LIVE.kind])).toEqual([1,'']);
  await page.evaluate(()=>go('piano')); await page.locator('#relive').click();
  await expect(page.locator('.tile.live.on')).toBeVisible();
});

test('Mikrofon verweigert: verständliche Meldung',async({page})=>{
  await start(page);
  await page.evaluate(()=>{navigator.mediaDevices.getUserMedia=async()=>{throw new DOMException('x','NotAllowedError');}; go('pconnect');});
  await page.locator('#cmic').click();
  await expect(page.locator('#cerr')).toContainText('Safari');
  await expect(page.locator('#lst')).toContainText('Noch nicht');
});

test('Erwachsene: Kurs, eigener Spielstand, Stück mit beiden Händen und Tempo',async({page})=>{
  await page.setViewportSize({width:1024,height:768});
  await start(page); await midiOn(page);
  await page.evaluate(()=>{addStars(3); go('piano');});
  await page.locator('[data-who="grown"]').click();
  await expect(page.locator('.tile.today')).toContainText('Sitz und Hände');
  await expect(page.locator('.stars')).toBeHidden();
  await page.locator('.unit [data-go="pinfo:haltung"]').click(); await page.locator('#ok').click();
  await expect(page.locator('.unit [data-go="pinfo:haltung"]')).toContainText('✓');
  await expect(page.locator('.tile.today')).toContainText('Erste Töne im Takt');
  await page.locator('[data-unit^="Akkorde"] summary').click(); await expect(page.locator('.unit[open]')).toHaveCount(1);
  await page.locator('[data-go="ppiece:kadenz:b"]').click(); await page.locator('.freeprac summary').click();
  await page.locator('[data-go="pscore:kadenz:b"]').click();
  await expect(page.locator('.score .curbox')).toHaveCount(1);
  const steps=await page.evaluate(()=>{const p=pieceParts(PC('kadenz')); return joinHands(p.r,p.l).map(s=>s.ms);});
  await tap(page,61); await expect(page.locator('.fb')).toContainText('Das ist Cis');
  await tap(page,steps[0][0]); await expect(page.locator('.fb')).toContainText('es fehlt noch');
  await tap(page,...steps[0].slice(1));
  for(const s of steps.slice(1)){await page.clock.runFor(8000); await tap(page,...s);}
  await page.clock.runFor(1300);
  await expect(page.locator('.end')).toContainText('75 %');
  await expect(page.locator('.flow')).toContainText('50 %');
  // zurück zur Startseite: wieder der Spielstand des Kindes
  await page.evaluate(()=>go('home'));
  await expect(page.locator('.stars')).toHaveText('⭐ 3');
  const kid=await saved(page), grown=await saved(page,'englisch-lernen-v1-erwachsen');
  expect(Object.keys(kid.tests)).toEqual([]); expect(grown.tests['piece:kadenz:b'].best).toBe(75); expect(kid.stars).toBe(3);
  // Sicherung enthält beide
  await page.evaluate(()=>go('parents'));
  const code=await page.evaluate(()=>JSON.parse(decodeURIComponent(escape(atob(document.getElementById('code').value)))));
  expect(code.grown.tests['piece:kadenz:b'].best).toBe(75);
});

for(const part of [0,1]) test(`Alle Stücke in allen Händen lassen sich durchspielen (${part+1} von 2)`,async({page})=>{
  await page.setViewportSize({width:1024,height:768});
  await start(page); await midiOn(page);
  const ids=(await page.evaluate(()=>MELODIES.map(p=>p.id))).filter((x,i)=>i%2===part);
  for(const id of ids) for(const h of ['r','l','b']){
    await page.evaluate(([id,h])=>{go(`pscore:${id}:${h}`); const p=pieceParts(PC(id)); joinHands(h==='l'?null:p.r,h==='r'?null:p.l).forEach(s=>s.ms.forEach(m=>tap(m)));},[id,h]);
    await page.clock.runFor(1200);
    await expect(page.locator('.end'),`${id} ${h}`).toContainText('100 %');
  }
});

for(const [w,h] of [[320,568],[390,844],[844,390],[768,1024],[1180,820]]) test(`Klavier-Seiten passen auf ${w}×${h}`,async({page})=>{
  await page.setViewportSize({width:w,height:h});
  await start(page); await midiOn(page);
  for(const who of ['kid','grown']) for(const r of ['piano','plesson:k6','plesson:k10','plesson:e4','pband:twinkle:b','ptunes','ppiece:mac:b','pway:mac:b','pway:mond:r','pway:berg:e','pway:elise:b','pway:chrom:l','pconnect','pguide','pinfo:bass','ppiece:elise','pscore:elise:b','pscore:menuett:l','pscore:vier:r','psongplay:jakob:notes','preadb','pchord',...(who==='grown'?['pscore:gym:b','pscore:hanon1:b','ptriad','ptriad:4','psight:5','pinter:3','pmood:2','pecho2:3','pjam','pjamplay:0-pop-puls:wait','pjamplay:2-blues-wechsel:band','pjamplay:9-moll-lang:solo','pjamplay:0-blues-lang:solo']:[])]){
    await page.evaluate(([who,r])=>{liveOpts.who=who; go(r);},[who,r]);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),r).toBeLessThanOrEqual(0);
    // Noten und Knöpfe dürfen nicht hinter der Tastatur liegen
    if(/^(plesson|pway)/.test(r)) expect(await page.evaluate(()=>{const k=document.querySelector('.kb').getBoundingClientRect().top; return Math.max(...[...document.querySelectorAll('.tutor,.staff,.lbar .btn')].map(e=>e.getBoundingClientRect().bottom))-k;}),r).toBeLessThanOrEqual(1);
    if(/^(pscore|psight|pjamplay.*wait)/.test(r)&&(h>=700||w>800)) expect(await page.evaluate(()=>{const k=document.querySelector('.kb').getBoundingClientRect().top; return Math.max(...[...document.querySelectorAll('.score-bar .btn,.score,.fb')].map(e=>e.getBoundingClientRect().bottom))-k;}),r).toBeLessThanOrEqual(0);
  }
});
