/* Spielstand absichern, Lieder auffrischen, lange Töne, Platz auf dem Handy quer. */
const {test,expect}=require('@playwright/test');
const KEY='englisch-lernen-v1';
let errors;
test.beforeEach(async({page})=>{errors=[]; page.on('pageerror',e=>errors.push(e.message));});
test.afterEach(()=>expect(errors).toEqual([]));
const stars=page=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).stars,KEY);

test('Beschädigter Spielstand: Kopie wird geladen, der kaputte bleibt liegen, die Eltern erfahren es',async({page})=>{
  await page.goto('/'); await page.evaluate(()=>{data.stars=42; save();}); await page.reload();   // Laden legt die Kopie an
  await page.evaluate(k=>localStorage.setItem(k,'{"stars":42,"kno'),KEY); await page.reload();
  await expect(page.locator('.top .stars, .stars').first()).toContainText('42');
  await expect(page.locator('#loadnote')).toContainText('beschädigt');
  expect(await page.evaluate(k=>localStorage.getItem(k+'-kaputt'),KEY)).toBe('{"stars":42,"kno');
  await page.click('#loadnote button'); await expect(page.locator('#loadnote')).toHaveCount(0);
  // Löschen räumt auch die Kopien weg
  await page.evaluate(()=>go('parents')); await page.locator('summary',{hasText:'Fortschritt löschen'}).click(); await page.click('#reset'); await page.click('#reset');
  expect(await page.evaluate(()=>Object.keys(localStorage).filter(k=>/kopie|kaputt/.test(k)))).toEqual([]);
});
test('Zwei Fenster: das zweite macht mit dem neuen Stand weiter, statt ihn zu überschreiben',async({page,context})=>{
  await page.goto('/'); const b=await context.newPage(); await b.goto('/');
  await page.evaluate(()=>{data.stars=50; save();});
  await expect(b.locator('.stars').first()).toContainText('50');
  await b.evaluate(()=>save()); expect(await stars(page)).toBe(50);
});
test('Speichern geht nicht: Hinweis für die Eltern, verschwindet, sobald es wieder geht',async({page})=>{
  await page.goto('/');
  await page.evaluate(()=>{window.orig=Storage.prototype.setItem; Storage.prototype.setItem=()=>{throw new DOMException('voll','QuotaExceededError');}; save();});
  await expect(page.locator('#savewarn')).toContainText('nicht speichern');
  await page.evaluate(()=>{Storage.prototype.setItem=window.orig; save();}); await expect(page.locator('#savewarn')).toHaveCount(0);
});
test('Gelerntes Lied kommt zum Auffrischen zurück und verschwindet nach dem Spielen',async({page})=>{
  await page.goto('/');
  await page.evaluate(()=>{data.tests['piece:buns:r']={best:90,last:90,date:addDays(today(),-5)}; save(); go('piano');});
  const t=page.locator('[data-go="prefresh:buns"]'); await expect(t).toContainText('vor 5 Tagen'); await t.click();
  await expect(page.locator('.tutor')).toContainText('Das kennst du schon');
  await page.evaluate(async()=>{const s=lessonMaterial({piece:'buns',hand:'r',bars:[0,barCount(PC('buns'))]}).steps;
    for(const x of s) for(const m of x.ms) LIVE.kb.down(m,pnow());});
  await expect(page.locator('.end')).toContainText('100 %',{timeout:8000});
  const srs=await page.evaluate(()=>data.srs['tune|buns']); expect(srs.l).toBe(1); expect(srs.d>await page.evaluate(()=>today())).toBe(true);
  await page.evaluate(()=>go('piano')); await expect(page.locator('[data-go^="prefresh"]')).toHaveCount(0);
});
test('Wochenweg auf der Startseite: Wochentage ohne eigenen Rahmen, weiss auf Farbe',async({page})=>{
  await page.goto('/'); const s=await page.locator('.week .wn').first().evaluate(e=>{const c=getComputedStyle(e); return [c.borderTopWidth,c.color];});
  expect(s).toEqual(['0px','rgb(255, 255, 255)']);
});
for(const [w,h] of [[667,375],[844,390],[1024,768]]) test(`Klavierseiten ${w}×${h}: nichts liegt hinter der Tastatur`,async({page})=>{
  await page.setViewportSize({width:w,height:h}); await page.goto('/');
  for(const r of ['plearn','pread','preadb','pecho','pchord','pway:kuckuck:b','pway:mac:b','plesson:k6']){
    await page.evaluate(r=>{go('piano'); go(r);},r); await page.waitForSelector('.kb');
    const gap=await page.evaluate(()=>{const top=document.querySelector('.kb').getBoundingClientRect().top;
      return Math.min(...[...document.querySelectorAll('.pstage p,.pstage button,.pstage svg')].filter(e=>e.getClientRects().length&&(e.tagName!=='P'||e.textContent.trim())).map(e=>top-e.getBoundingClientRect().bottom));});
    expect(gap,r).toBeGreaterThan(-3);
  }
});
