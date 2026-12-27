/* Aufgenommene Stimmen (js/voice.js): Aufnahme statt Computerstimme, langsam, ohne Namen, Ersatz durch die Gerätestimme */
const {test,expect}=require('@playwright/test');
let errors;
test.beforeEach(async({page})=>{
  errors=[]; page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
    window.__played=[]; window.__device=[];
    HTMLMediaElement.prototype.play=function(){if(this.src.startsWith('blob:')) window.__played.push(this.playbackRate); return Promise.resolve();};
    if('speechSynthesis' in window) speechSynthesis.speak=u=>window.__device.push(u.text);
  });
  await page.goto('/');
});
test.afterEach(()=>expect(errors).toEqual([]));

test('Wörter und Sätze kommen aus der Aufnahme, langsam mit kleinerem Tempo',async({page})=>{
  await page.evaluate(async()=>{await voicePack('en'); speak('dog');});
  await expect.poll(()=>page.evaluate(()=>window.__played)).toEqual([1]);
  await page.evaluate(()=>speak('dog',true));
  await expect.poll(()=>page.evaluate(()=>window.__played)).toEqual([1,.7]);
  expect(await page.evaluate(()=>window.__device)).toEqual([]);
});
test('Aufnahmen lassen sich abspielen und sind nicht leer',async({page})=>{
  const bad=await page.evaluate(async()=>{
    const ctx=new OfflineAudioContext(1,24000,24000), bad=[];
    for(const lang of ['en','de']){const buf=await voicePack(lang), all=Object.entries(VOICE[lang]);
      for(let i=0;i<all.length;i+=lang==='de'?1:7){const [t,[at,len]]=all[i];
        try{const b=await ctx.decodeAudioData(buf.slice(at,at+len)), x=b.getChannelData(0); let m=0; for(const v of x) m=Math.max(m,Math.abs(v)); if(b.duration<.3||m<.2) bad.push([t,b.duration,m]);}catch(e){bad.push([t,String(e)]);}}}
    return bad;});
  expect(bad).toEqual([]);
});
test('Texte ohne Aufnahme und ein nicht erreichbares Stimmen-Paket: die Gerätestimme liest',async({page,browserName})=>{
  test.skip(!await page.evaluate(()=>'speechSynthesis' in window),'keine Gerätestimme');
  await page.evaluate(()=>speak('This is not recorded.'));
  await expect.poll(()=>page.evaluate(()=>window.__device)).toEqual(['This is not recorded.']);
  await page.route('**/audio/stimme/**',r=>r.abort());
  await page.evaluate(()=>{VO.packs={}; speak('dog');});
  await expect.poll(()=>page.evaluate(()=>window.__device)).toEqual(['This is not recorded.','dog']);
});
test('Gespräch: der Name wird gezeigt, aber nicht vorgelesen',async({page})=>{
  expect(await page.evaluate(()=>[spokenLine('Nice to meet you, {name}! How are you?',{name:'mia'}),spokenLine('Oh, your {body}! Let me see.',{body:'tummy'})]))
    .toEqual(['Nice to meet you! How are you?','Oh, your tummy! Let me see.']);
});
test('Pia spricht in der Lektion, 🔊 wiederholt, Verlassen stoppt',async({page})=>{
  await page.evaluate(async()=>{await voicePack('de'); go('plesson:k1');});
  await expect.poll(()=>page.evaluate(()=>window.__played.length)).toBe(1);
  await page.click('#talk'); await expect.poll(()=>page.evaluate(()=>window.__played.length)).toBe(2);
  const s=await page.evaluate(()=>VO.seq); await page.evaluate(()=>go('home')); expect(await page.evaluate(()=>VO.seq)).toBeGreaterThan(s);
});
test('Über das Mikrofon hört die App weg, solange Pia spricht, mit USB nicht',async({page})=>{
  const muted=name=>page.evaluate(async name=>{await voicePack('de'); go('plesson:k1'); const m=[]; LIVE.kind='mic'; LIVE.name=name;
    LIVE.ear={mute:s=>m.push(s),mutedUntil:0,time:()=>0}; tutorSay('Und hinunter.',null,true); await new Promise(r=>setTimeout(r,400)); LIVE.kind=''; LIVE.ear=null; return m.length;},name);
  expect(await muted('iPad Mikrofon')).toBeGreaterThan(0); expect(await muted('Digital Piano USB')).toBe(0);
});
test('Nach dem Satz und im Hintergrund bleibt kein Player zurück (Sperrbildschirm)',async({page})=>{
  const src=()=>page.evaluate(()=>VO.el.hasAttribute('src'));
  await page.evaluate(async()=>{await voicePack('en'); speak('dog');}); await expect.poll(src).toBe(true);
  await page.evaluate(()=>VO.el.dispatchEvent(new Event('ended'))); expect(await src()).toBe(false);
  await page.evaluate(()=>speak('cat')); await expect.poll(src).toBe(true);
  await page.evaluate(()=>{Object.defineProperty(document,'visibilityState',{value:'hidden',configurable:true}); document.dispatchEvent(new Event('visibilitychange'));});
  expect(await src()).toBe(false); expect(await page.evaluate(()=>window.__device)).toEqual([]);
});
