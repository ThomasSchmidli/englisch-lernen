// Bedienungs-Tests für Abläufe zwischen den Seiten: verlassen, abbrechen, drehen, Mikrofon wechseln, sichern.
const {test,expect}=require('@playwright/test');

test.beforeEach(async({page},info)=>{
  info.pageErrors=[];
  page.on('pageerror',e=>info.pageErrors.push(String(e)));
  page.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|net::ERR|decode/i.test(m.text())) info.pageErrors.push(m.text());});
  await page.route(/cdn\.jsdelivr\.net|huggingface\.co/,r=>r.abort());
  await page.clock.install();
  // Ton-Art von Safari nachstellen
  await page.addInitScript(()=>{let t='auto'; Object.defineProperty(navigator,'audioSession',{configurable:true,value:{get type(){return t;},set type(v){t=v;}}});});
});
test.afterEach(async({},info)=>{expect(info.pageErrors,'JavaScript-Fehler auf der Seite').toEqual([]);});

const start=async(page,state)=>{
  if(state) await page.addInitScript(s=>{if(!localStorage.getItem('englisch-lernen-v1')) localStorage.setItem('englisch-lernen-v1',JSON.stringify(s));},state);
  await page.goto('/'); await expect(page.locator('.hello')).toBeVisible();
  await page.evaluate(()=>{window.pnow=()=>performance.now()/1000;});
};
const wait=(page,ms)=>page.clock.runFor(ms);
const saved=(page,k='englisch-lernen-v1')=>page.evaluate(x=>JSON.parse(localStorage.getItem(x)),k);

test('Zurück direkt nach einer Antwort: die alte Übung kommt nicht wieder',async({page})=>{
  await start(page);
  for(const r of ['quiz:animals','ttest:animals','mpractice:clock','men:1','storyq:','memory:animals','build:','plearn','pfind']){
    await page.evaluate(r=>{
      if(r==='storyq:') r+=STORIES[0].id; if(r==='build:') r+=THEMES.find(t=>t.kind==='sentences').id;
      micOpts.input='parent'; go(r);
      for(let k=0;k<12;k++) document.querySelectorAll('.opt:not([disabled]),.wtile,.mcard:not(.up)').forEach(b=>b.click());
      const kb=document.querySelector('.kb'); if(kb) for(let m=60;m<72;m++) LIVE.kb.down(m,pnow());
      go('home');
    },r);
    await wait(page,6000);
    await expect(page.locator('.subj-grid'),r).toHaveCount(1);
  }
});

test('Mathe-Test mit Uhr und Formen: 12 Aufgaben, Zurück fragt mitten im Test nach',async({page})=>{
  await start(page);
  for(const id of ['clock','shapes','count','money']){
    await page.evaluate(i=>go('mtest:'+i),id);
    await expect(page.locator('.dots span')).toHaveCount(12);
  }
  await page.evaluate(()=>go('mtest:clock'));
  await page.locator('.mchoices .opt').first().click(); await wait(page,3000);
  const back=page.locator('.top [data-go]');
  await back.click(); await expect(back).toHaveText('Aufhören?');
  await expect(page.locator('.mclock')).toBeVisible();
  // weiterspielen: beim nächsten Mal wird wieder gefragt
  await page.locator('.mchoices .opt').first().click(); await wait(page,3000);
  await expect(back).toContainText('Zurück');
  await back.click(); await back.click();
  await expect(page.locator('[data-go="mtest:clock"]')).toBeVisible();
  expect((await saved(page)).tests['math:clock']).toBeUndefined();
  // ohne Antwort und beim Üben ohne Nachfrage
  await page.evaluate(()=>go('ttest:animals')); await back.click();
  await expect(page.locator('[data-go="quiz:animals"]')).toBeVisible();
});

test('Drehen: Fortschritt im Stück bleibt, Hinweis zum Drehen verschwindet, trotzdem spielen',async({page})=>{
  await page.setViewportSize({width:1024,height:768}); await start(page);
  await page.evaluate(()=>go('pscore:elise:b'));
  for(let i=0;i<4;i++) await page.locator('#skip').click();
  const pg=()=>page.evaluate(()=>document.getElementById('pg').style.width), was=await pg();
  expect(was).not.toBe('0%');
  for(const s of [{width:1024,height:700},{width:600,height:900}]){await page.setViewportSize(s); await wait(page,1000); expect(await pg()).toBe(was);}
  // Lied: hochkant Hinweis, quer die Tastatur
  await page.setViewportSize({width:375,height:740}); await wait(page,1000);
  await page.evaluate(()=>go('psongplay:stille:light')); await expect(page.locator('.rotate')).toBeVisible();
  await page.setViewportSize({width:740,height:375}); await wait(page,1000); await expect(page.locator('.kb')).toBeVisible();
  await page.setViewportSize({width:375,height:740}); await wait(page,1000); await expect(page.locator('.rotate')).toBeVisible();
  await page.locator('#rskip').click();
  await expect(page.locator('.key.next')).toHaveCount(1);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(0);
  // Übung: zurück zur Auswahl statt falsche Antwort
  await page.evaluate(()=>go('pread2')); await page.locator('#rskip').click();
  await expect(page.locator('[data-go="pread2"]')).toBeVisible();
  expect((await saved(page)).tests['piano:read2']).toBeUndefined();
});

test('Im Takt: nach dem Drehen fallen die Noten weiter auf ihre Tasten',async({page})=>{
  await page.setViewportSize({width:1024,height:768}); await start(page);
  await page.evaluate(()=>go('psongplay:entchen:beat')); await page.locator('#start').click();
  await expect(page.locator('.fnote').first()).toBeAttached(); await wait(page,500);
  await page.setViewportSize({width:740,height:700}); await wait(page,1000);
  expect(await page.locator('.fnote').count()).toBe(await page.evaluate(()=>parseSong(SG('entchen').notes).length));   // läuft weiter
  expect(await page.evaluate(()=>{const n=parseSong(SG('entchen').notes);
    return Math.max(...[...document.querySelectorAll('.fnote')].map((d,i)=>Math.abs(d.getBoundingClientRect().left-2-document.querySelector(`.key[data-m="${n[i].m}"]`).getBoundingClientRect().left)));})).toBeLessThan(3);
});

test('Heute üben: Klavier-Aufgabe hört zu, danach ist das Mikrofon für Englisch frei',async({page})=>{
  await page.setViewportSize({width:1024,height:768});
  await start(page,{stars:0,known:{},srs:{'piano:find|G':{l:1,d:'2026-01-01'},'math:add|5+3':{l:4,d:'2026-01-01'}}});
  await page.evaluate(()=>{
    window.stopped=0; window.keep=navigator.mediaDevices;
    const track={label:'Mikrofon',readyState:'live',stop(){window.stopped++;},getSettings:()=>({})};
    navigator.mediaDevices.getUserMedia=async()=>{window.typeAsked=navigator.audioSession.type; return {getTracks:()=>[track],getAudioTracks:()=>[track]};};
    const ctx=pianoCtx(); ctx.createMediaStreamSource=()=>ctx.createGain();
    window.shuffle=x=>x.slice(); go('pconnect');
  });
  await page.locator('#cmic').click(); await expect(page.locator('#lst')).toContainText('Mikrofon');
  await page.evaluate(()=>{window.dailyList=()=>{const s=PRACTICE_SOURCES.find(x=>x.id==='piano'), m=PRACTICE_SOURCES.find(x=>x.id==='math');
    return [{kind:'find',v:'G',src:s},{...mathFromKey('add|5+3'),src:m}];}; go('practice');});
  await expect(page.locator('.livechip.on')).toBeVisible();        // von selbst wieder verbunden
  expect(await page.evaluate(()=>[typeAsked,stopped])).toEqual(['play-and-record',1]);
  await page.evaluate(()=>liveDown(67)); await wait(page,1300);
  await expect(page.locator('.mq')).toContainText('5 + 3');
  expect(await page.evaluate(()=>[LIVE.kind,stopped,navigator.audioSession.type])).toEqual(['',2,'auto']);
  // Aufnahme für Englisch stellt die Ton-Art selbst richtig und danach zurück
  await page.evaluate(()=>{audioType('playback'); navigator.mediaDevices.getUserMedia=async()=>{window.typeAsked=navigator.audioSession.type; throw new DOMException('x','NotAllowedError');};
    recCtx={resume:async()=>{}}; return recordVoice().result;});
  expect(await page.evaluate(()=>[typeAsked,navigator.audioSession.type])).toEqual(['play-and-record','auto']);
});

test('Rechne auf Englisch: ohne Mikrofon geht es mit Auswählen weiter',async({page})=>{
  await start(page);
  await page.evaluate(()=>{window.hearLocal=()=>({result:Promise.resolve({error:'not-allowed'}),stop(){}}); go('men:3');});
  await expect(page.locator('.dots span')).toHaveCount(8);
  await expect(page.locator('#emic')).toBeEnabled(); await page.locator('#emic').click();
  await expect(page.locator('.grid.words .opt')).toHaveCount(4);
});

test('Alles übersprungen gibt kein Ergebnis',async({page})=>{
  await start(page,{stars:0,known:{},tests:{'theme:animals':{best:80,last:80,date:'2026-01-01'}}});
  await page.evaluate(()=>testEnd('theme:animals','Test','theme:animals',0,0));
  await expect(page.locator('.end')).toContainText('ohne Ergebnis');
  expect((await saved(page)).tests['theme:animals'].last).toBe(80);
});

test('Sichern: Erinnerung, später, erledigt; Löschen nimmt auch den Stand der Erwachsenen',async({page})=>{
  await start(page,{stars:40,earned:40,known:{animals:['dog']}});
  await expect(page.locator('.saveask')).toBeVisible();
  await page.locator('#savelater').click(); await expect(page.locator('.saveask')).toHaveCount(0);
  await page.evaluate(()=>go('home')); await expect(page.locator('.saveask')).toHaveCount(0);
  await page.evaluate(()=>{data.prefs.saveAsk=today(); go('home');});
  await page.locator('.saveask [data-go]').click();
  await expect(page.locator('#dl')).toBeVisible();
  const dl=page.waitForEvent('download'); await page.locator('#dl').click(); await dl;
  await page.evaluate(()=>go('home')); await expect(page.locator('.saveask')).toHaveCount(0);
  await page.evaluate(()=>{localStorage.setItem(GROWNKEY,JSON.stringify({...fresh(),stars:5})); go('parents');});
  await page.locator('summary',{hasText:'löschen'}).click();
  await expect(page.locator('.panel')).toContainText('Fortschritt der Erwachsenen');
  await page.locator('#reset').click(); await page.locator('#reset').click();
  expect(await saved(page,'englisch-lernen-v1-erwachsen')).toBeNull();
});
