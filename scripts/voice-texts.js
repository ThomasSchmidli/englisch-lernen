/* Alle Texte, die als Aufnahme in der App liegen: en (Emma) und de (Pia). Wird von scripts/check.js geprüft und von
   scripts/stimmen.py aufgenommen. Aufruf: node scripts/voice-texts.js → JSON */
const fs=require('fs'), path=require('path'), vm=require('vm');
const root=path.join(__dirname,'..');
function voiceTexts(){
  const ctx={}; vm.createContext(ctx);
  for(const f of ['js/data.js','js/data-math.js','js/data-lessons.js','js/logic.js','js/mathgen.js']) vm.runInContext(fs.readFileSync(path.join(root,f),'utf8'),ctx);
  return JSON.parse(vm.runInContext(`(()=>{
    const en=new Set(), de=new Set(Object.values(TUTOR));
    THEMES.forEach(t=>t.items.forEach(i=>en.add(i.en)));
    STORIES.forEach(s=>{s.pages.forEach(p=>en.add(p.en)); s.questions.forEach(q=>{en.add(q.q); en.add(q.options[q.a||0]);});});
    DIALOGS.forEach(d=>d.turns.forEach(t=>{
      en.add(t.example); const slot=(t.say.match(/\\{(color|weather|body|country)\\}/)||[])[1];
      en.add(spokenLine(t.say,{})); if(slot) slotWords(slot).forEach(w=>en.add(spokenLine(t.say,{[slot]:w})));
    }));
    for(let n=0;n<=100;n++) en.add(numberWords(n));
    Object.values(WAY_KID).forEach(w=>Object.values(w).forEach(t=>de.add(t)));
    LESSONS.kid.forEach(l=>l.steps.forEach(s=>s.say&&de.add(s.say)));
    return JSON.stringify({en:[...en],de:[...de]});
  })()`,ctx));
}
module.exports={voiceTexts};
if(require.main===module) console.log(JSON.stringify(voiceTexts(),null,1));
