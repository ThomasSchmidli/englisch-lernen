/* Automatische Tests für js/logic.js. Aufruf: node scripts/test.js */
const fs=require('fs'), path=require('path'), vm=require('vm'), assert=require('assert');
const root=path.join(__dirname,'..');
const ctx={}; vm.createContext(ctx);
for(const f of ['js/data.js','js/data-math.js','js/data-piano.js','js/data-course.js','js/data-lessons.js','js/logic.js','js/mathgen.js','js/pianologic.js','js/pitch.js']) vm.runInContext(fs.readFileSync(path.join(root,f),'utf8'),ctx,{filename:f});
const run=code=>vm.runInContext(code,ctx);
const L=run('({barOf,barRanges,loopNext,addHist,histRange,JAMS,JAM_KEYS,JAM_PATTERNS,TRAINING,CHORD_Q,chordSym,chordDe,chordTones,chordKeys,chordFs,nearChord,jamPiece,jamScale,sightPiece,earMelody,evenPct,dailyPlan,fiveFinger,handOf,LESSONS,harmonize,bandEvents,hitNote,cutBars,holdStats,tunesDue,PIECES,COURSE,INFOS,P145_FUNCS,P145_VOICES,parsePart,joinHands,flowPct,makeListener,parseMidi,addDay,weekPath,pickPrefix,mixDaily,MATH_TOPICS,MATH_LEVELS,MATH_GEN,MATH_MIX,mathTask,mathList,mathFromKey,mathCheck,numberWords,parseNumber,clockText,SONGS,PIANO_ACTS,MELODIES,PC,KID_PATH,easyLeft,waySections,buildWay,wayOf,wayBest,barCount,pathNext,WAY,WAY_KID,WAY_GROWN,PIANO_STICKER,RHYTHMS,CHORDS,noteMidi,deName,isBlack,parseSong,songLength,staffStep,ledgerSteps,scoreTiming,scoreSong,chordOK,keyboardWindow,MATH_LEVEL_STICKERS,XMAS_STICKER,addLog,errorStats,lastMistake,LOG_MAX,KINDS,packOpen,practicePick,DIALOGS,wordMatch,dialogMatch,fillSlots,THEMES,LEVELS,STICKER_PACKS,LEVEL_STICKERS,buySticker,levelReward,norm,heardOK,editDist,resample,addDays,normalize,fresh,review,nextStreak,streakValue,medalFor,testResult})');

let failed=0, passed=0;
// Objekte aus dem vm-Kontext haben andere Prototypen: als JSON vergleichen
const eq=(a,b)=>assert.deepStrictEqual(JSON.parse(JSON.stringify(a)),b);
function test(name,fn){
  try{fn(); passed++;}
  catch(e){failed++; console.error(`✗ ${name}\n  ${e.message.split('\n').join('\n  ')}`);}
}

/* Sprachvergleich: was die Erkennung schreibt, muss zum Ziel passen (oder eben nicht) */
const yes=[
  ['dog','Dog.',false],['dog','== Dog',false],['ice cream','Ice cream!',false],
  ['one','1',false],['twenty','20.',false],['eight','ate',false],['two','too',false],
  ['grey','gray',false],['mum','Mom',false],['T-shirt','t shirt',false],
  ["It's three o'clock.","It's 3 o'clock.",true],["It's three o'clock.","Its 3 o'clock",true],
  ["It's nine o'clock.","it is 9:00",true],["It's one o'clock.","It's one o clock.",true],
  ['I am happy.',"I'm happy.",true],['What is your name?',"What's your name?",true],
  ['Where is Mum?','Where is mom?',true],['I can ride a bike.','I can write a bike.',true],
  ["I don't like rain.",'I do not like rain.',true],['Can I have an apple, please?','can I have an apple please',true],
];
const no=[
  ['cow','banana',false],['cat','cut',false],['duck','frog',false],
  ['I can run.','I can swim.',true],["It's three o'clock.","It's five o'clock.",true],
  ['I like apples.',"I don't like carrots.",true],['Where is the cat?','Where is my ball?',true],
  ['I have a dog.','I have a cat.',true],['Monday','Sunday',false],
];
for(const [t,h,s] of yes) test(`«${h}» passt zu «${t}»`,()=>assert.ok(L.heardOK(t,[h],s)));
for(const [t,h,s] of no) test(`«${h}» passt nicht zu «${t}»`,()=>assert.ok(!L.heardOK(t,[h],s)));
test('mehrere Alternativen: eine reicht',()=>assert.ok(L.heardOK('dog',['dock','Dog'],false)));
test('norm entfernt Satzzeichen und Grossschreibung',()=>assert.strictEqual(L.norm('  Hello, WORLD!! '),'hello world'));
test('editDist',()=>{assert.strictEqual(L.editDist('cow','cau'),2); assert.strictEqual(L.editDist('',''),0); assert.strictEqual(L.editDist('dog','dog'),0);});
test('resample halbiert die Länge',()=>{const y=L.resample(new Float32Array(32000).fill(.5),32000,16000); assert.strictEqual(y.length,16000); assert.ok(Math.abs(y[100]-.5)<1e-6);});

/* Datum */
test('addDays über Monats- und Jahresende',()=>{
  assert.strictEqual(L.addDays('2026-01-31',1),'2026-02-01');
  assert.strictEqual(L.addDays('2026-12-31',1),'2027-01-01');
  assert.strictEqual(L.addDays('2028-03-01',-1),'2028-02-29');
});

/* Wiederholung */
test('richtig: Stufe steigt, Abstände 1, 2, 4, 7, 14 Tage',()=>{
  let s; const gaps=[];
  for(let i=0;i<6;i++){const day=L.addDays('2026-10-10',i); s=L.review(s,true,day);
    gaps.push(Math.round((new Date(s.d+'T12:00')-new Date(day+'T12:00'))/864e5));}
  assert.deepStrictEqual(gaps,[1,2,4,7,14,14]);
  assert.strictEqual(s.l,5);
});
test('höchstens eine Stufe pro Tag',()=>{
  const day='2026-10-10'; let s=L.review({l:2,d:day,w:0},true,day);
  for(let i=0;i<4;i++) s=L.review(s,true,day);
  assert.deepStrictEqual([s.l,s.d],[3,'2026-10-14']);
  s=L.review(s,false,day); s=L.review(s,true,day);       // falsch, dann richtig: bleibt unten und kommt morgen
  assert.deepStrictEqual([s.l,s.d,s.w],[0,'2026-10-11',1]);
  assert.strictEqual(L.review(s,true,'2026-10-11').l,1);
});
test('falsch: zurück auf Stufe 0, morgen wieder, Fehler gezählt',()=>{
  let s={l:4,d:'2026-10-20',w:1};
  s=L.review(s,false,'2026-10-10');
  assert.deepStrictEqual([s.l,s.d,s.w],[0,'2026-10-11',2]);
});
test('alte Einträge ohne Fehlerzähler',()=>assert.strictEqual(L.review({l:2,d:'2026-10-10'},false,'2026-10-10').w,1));

/* Serie */
test('Serie: gestern geübt → +1, Lücke → 1, gleicher Tag → gleich',()=>{
  eq(L.nextStreak({n:3,last:'2026-10-09'},'2026-10-10'),{n:4,last:'2026-10-10'});
  eq(L.nextStreak({n:3,last:'2026-10-07'},'2026-10-10'),{n:1,last:'2026-10-10'});
  eq(L.nextStreak({n:3,last:'2026-10-10'},'2026-10-10'),{n:3,last:'2026-10-10'});
  assert.strictEqual(L.streakValue({n:3,last:'2026-10-08'},'2026-10-10'),0);
  assert.strictEqual(L.streakValue({n:3,last:'2026-10-09'},'2026-10-10'),3);
});

/* Spielstand */
test('Spielstand aus Version 1 wird übernommen',()=>{
  const x=L.normalize({stars:7,known:{animals:['dog']}},'2026-10-10');
  assert.strictEqual(x.stars,7);
  eq(x.srs['animals|dog'],{l:1,d:'2026-10-10'});
  eq(x.tests,{});
});
test('ungültige Sicherungen werden abgelehnt',()=>{
  for(const bad of [null,'x',{},{stars:'5'},{foo:1}]) assert.strictEqual(L.normalize(bad),null);
});
test('neuer Spielstand hat alle Felder',()=>assert.deepStrictEqual(Object.keys(L.fresh()).sort(),['bonus','days','earned','hist','known','log','prefs','resume','speak','srs','stars','stickers','streak','tests']));


/* Wochenweg */
test('alte Spielstände: Übungstage aus der Serie',()=>{
  eq(L.normalize({stars:1,known:{},streak:{n:3,last:'2026-12-05'}}).days,['2026-12-03','2026-12-04','2026-12-05']);
  eq(L.normalize({stars:1,known:{}}).days,[]);
  eq(L.normalize({stars:1,known:{},days:['2026-12-01']}).days,['2026-12-01']);
});
test('addDay: ohne Doppel, sortiert, höchstens 14',()=>{
  eq(L.addDay(['2026-12-01'],'2026-12-01'),['2026-12-01']);
  let d=[]; for(let i=0;i<20;i++) d=L.addDay(d,L.addDays('2026-11-01',i));
  assert.strictEqual(d.length,14); assert.strictEqual(d[13],'2026-11-20');
});
test('weekPath: Montag bis Sonntag, heute und Zukunft',()=>{
  const w=L.weekPath(['2026-11-30','2026-12-02','2026-11-29'],'2026-12-03'); // Donnerstag
  eq(w.map(x=>x.name),['Mo','Di','Mi','Do','Fr','Sa','So']);
  assert.strictEqual(w[0].d,'2026-11-30'); assert.strictEqual(w[6].d,'2026-12-06');
  eq(w.map(x=>x.done),[true,false,true,false,false,false,false]);
  assert.ok(w[3].today&&!w[3].future&&w[4].future);
  assert.strictEqual(L.weekPath([],'2026-12-06')[6].today,true);  // Sonntag
  assert.strictEqual(L.weekPath([],'2026-11-30')[0].today,true);  // Montag
});

/* Tests und Medaillen */
test('Medaillen',()=>{
  assert.strictEqual(L.medalFor(100).icon,'🥇'); assert.strictEqual(L.medalFor(90).icon,'🥇');
  assert.strictEqual(L.medalFor(89).icon,'🥈'); assert.strictEqual(L.medalFor(75).icon,'🥈');
  assert.strictEqual(L.medalFor(50).icon,'🥉'); assert.strictEqual(L.medalFor(49),null);
});
test('Test-Auswertung: Prozent, bestanden, bestes Ergebnis',()=>{
  const r=L.testResult(9,12,0);
  assert.deepStrictEqual([r.pct,r.passed,r.best,r.medal.icon,r.bonus],[75,true,75,'🥈',3]);
  assert.strictEqual(L.testResult(6,12,0).passed,false);
  assert.strictEqual(L.testResult(0,0,0).pct,0);
});
test('Extra-Sterne nur für eine bessere Medaille',()=>{
  assert.strictEqual(L.testResult(12,12,80).bonus,2);  // Silber → Gold: 5 − 3
  assert.strictEqual(L.testResult(10,12,90).bonus,0);  // schlechter als bisher
  assert.strictEqual(L.testResult(10,12,0).best,83);
  assert.strictEqual(L.testResult(5,12,90).best,90);
});

/* Sticker */
test('alter Spielstand: keine Sticker, verdiente Sterne = vorhandene',()=>{
  const x=L.normalize({stars:12,known:{}});
  eq(x.stickers,[]); assert.strictEqual(x.earned,12);
});
test('Sticker kaufen: Sterne werden abgezogen, nur einmal, nicht ohne genug Sterne',()=>{
  const d=L.fresh(); d.stars=12;
  assert.ok(L.buySticker(d,'🦊',5)); assert.strictEqual(d.stars,7);
  assert.ok(!L.buySticker(d,'🦊',5)); assert.strictEqual(d.stars,7);
  assert.ok(!L.buySticker(d,'🐉',8)); assert.strictEqual(d.stars,7);
  eq(d.stickers,['🦊']);
});
test('Spezial-Sticker nur für bestandene Level-Tests und nur einmal',()=>{
  const d=L.fresh();
  assert.strictEqual(L.levelReward(d,1,false,L.LEVEL_STICKERS),null);
  assert.strictEqual(L.levelReward(d,1,true,L.LEVEL_STICKERS),'🦄');
  assert.strictEqual(L.levelReward(d,1,true,L.LEVEL_STICKERS),null);
  eq(d.stickers,['🦄']);
});
test('Sticker-Packs: teurer werdend, späte Packs erst nach Level-Tests',()=>{
  const costs=L.STICKER_PACKS.map(p=>p.cost);
  eq(costs,[...costs].sort((a,b)=>a-b));
  const total=L.STICKER_PACKS.reduce((n,p)=>n+p.cost*p.items.length,0);
  assert.ok(total>=2000,`alle Sticker kosten nur ${total} Sterne`);
  const d=L.fresh();
  for(const p of L.STICKER_PACKS) if(p.need) assert.ok(L.LEVELS.some(l=>l.n===p.need),`${p.name}: Level ${p.need} fehlt`);
  const late=L.STICKER_PACKS.find(p=>p.need);
  assert.ok(!L.packOpen(d,late));
  d.tests['level:'+late.need]={best:74}; assert.ok(!L.packOpen(d,late));
  d.tests['level:'+late.need]={best:75}; assert.ok(L.packOpen(d,late));
  assert.ok(L.packOpen(d,L.STICKER_PACKS[0]));
});
test('Sticker sind eindeutig und jedes Level hat einen Spezial-Sticker',()=>{
  const all=[...L.STICKER_PACKS.flatMap(p=>p.items.map(i=>i[0])),...Object.values(L.LEVEL_STICKERS).map(x=>x[0]),
    ...Object.values(L.MATH_LEVEL_STICKERS).map(x=>x[0]),L.XMAS_STICKER[0],L.PIANO_STICKER[0]];
  assert.strictEqual(new Set(all).size,all.length,'doppelter Sticker');
  for(const l of L.LEVELS) assert.ok(L.LEVEL_STICKERS[l.n],`Level ${l.n} ohne Spezial-Sticker`);
});

/* Rückmeldung pro Wort */
test('wordMatch markiert fehlende Wörter',()=>{
  eq(L.wordMatch('I can ride a bike.','I can write a bike').map(x=>x.ok),[true,true,false,true,true]);
  eq(L.wordMatch("It's three o'clock.","It's 3 o'clock").map(x=>x.ok),[true,true,true]);
  eq(L.wordMatch('Where is Mum?','where is mom').map(x=>x.ok),[true,true,true]);
});

/* Gespräche */
const dm=(h,a)=>JSON.parse(JSON.stringify(L.dialogMatch(h,a)));
test('Antwortmuster mit freien Teilen',()=>{
  eq(dm('My name is Lena.',['my name is {name}']),{ok:true,slots:{name:'lena'}});
  eq(dm("I'm 8 years old.",['{number}']),{ok:true,slots:{number:'eight'}});
  eq(dm('Can I have an apple, please?',['{food}']),{ok:true,slots:{food:'apple'}});
  eq(dm('I like dogs.',['{animal}']),{ok:true,slots:{animal:'dogs'}});
  eq(dm('My favourite colour is grey.',['{color}']),{ok:true,slots:{color:'grey'}});
  eq(dm("It's raining.",['{weather}']),{ok:true,slots:{weather:'raining'}});
  eq(dm('I want to play football',['i want to {any}']),{ok:true,slots:{any:'play football'}});
  eq(dm('My head hurts.',['{body}']),{ok:true,slots:{body:'head'}});
  eq(dm('I am from Switzerland.',['{country}']),{ok:true,slots:{country:'switzerland'}});
});
test('falsche Antworten passen nicht',()=>{
  assert.ok(!L.dialogMatch('banana',['{color}']).ok);
  assert.ok(!L.dialogMatch('I like cars',['{animal}']).ok);
  assert.ok(!L.dialogMatch('',['my name is {name}']).ok);
  assert.ok(!L.dialogMatch('blue',['{number}']).ok);
});
test('Figur verwendet das Gesagte, sonst einen Ersatz',()=>{
  assert.strictEqual(L.fillSlots('Nice to meet you, {name}!',{name:'anna lena'}),'Nice to meet you, Anna Lena!');
  assert.strictEqual(L.fillSlots('{color}! Nice!',{color:'blue'}),'Blue! Nice!');
  assert.strictEqual(L.fillSlots('Oh, it is {weather}!',{}),'Oh, it is nice!');
  assert.strictEqual(L.fillSlots('Goodbye, {name}!',{}),'Goodbye, friend!');
  assert.strictEqual(L.fillSlots('Oh, {country}! Cool!',{country:'switzerland'}),'Oh, Switzerland! Cool!');
});
test('jede Beispielantwort passt zu ihren Mustern, Platzhalter sind gültig',()=>{
  for(const d of L.DIALOGS) for(const t of d.turns){
    assert.ok(L.dialogMatch(t.example,t.answers).ok,`${d.id}: «${t.example}» passt nicht zu ${t.answers.join(' / ')}`);
    L.fillSlots(t.say,{});
  }
});

/* Heute üben: nur Gelerntes */
test('Heute üben nimmt nur gelernte Einträge, fällige zuerst',()=>{
  const d=L.fresh(), day='2026-10-10';
  d.known={animals:['dog','cat','cow'],colors:['red']};
  d.srs={'animals|dog':{l:3,d:'2026-10-20'},'animals|cat':{l:0,d:'2026-10-09'},'colors|red':{l:2,d:'2026-10-10'},
         'animals|pig':{l:0,d:'2026-10-01'}}; // pig falsch beantwortet, aber nie gelernt
  const p=L.practicePick(L.THEMES,d,day,10);
  assert.strictEqual(p.learned,4);
  assert.strictEqual(p.due,3); // cat, red, cow (cow ohne Eintrag gilt als heute fällig)
  const ens=p.list.map(x=>x.it.en);
  assert.ok(!ens.includes('pig'),'nie gelerntes Wort dabei');
  eq(ens.slice(0,3).sort(),['cat','cow','red']);
  assert.strictEqual(ens[3],'dog');
  assert.strictEqual(ens[0],'cat'); // tiefste Stufe zuerst
});
test('Heute üben ohne Gelerntes ist leer, Anzahl wird begrenzt',()=>{
  assert.strictEqual(L.practicePick(L.THEMES,L.fresh(),'2026-10-10',10).list.length,0);
  const d=L.fresh(); d.known={animals:L.THEMES.find(t=>t.id==='animals').items.map(i=>i.en)};
  assert.strictEqual(L.practicePick(L.THEMES,d,'2026-10-10',10).list.length,10);
});

/* Fehler-Auswertung */
test('Protokoll wird auf die letzten Einträge begrenzt',()=>{
  const log=[]; for(let i=0;i<L.LOG_MAX+20;i++) L.addLog(log,{i});
  assert.strictEqual(log.length,L.LOG_MAX); assert.strictEqual(log[0].i,20);
});
test('Fehler nach Übungsart, Thema, Verwechslung und Tag',()=>{
  const day='2026-10-10', y='2026-10-09';
  const log=[
    {d:y,t:'animals',e:'cow',k:'hear',ok:0,a:'pig'},{d:day,t:'animals',e:'cow',k:'hear',ok:0,a:'Pig'},
    {d:day,t:'animals',e:'cow',k:'hear',ok:1},{d:day,t:'animals',e:'dog',k:'say',ok:0,a:'Doc'},
    {d:day,t:'colors',e:'red',k:'read',ok:1},{d:'2026-01-01',t:'colors',e:'blue',k:'read',ok:0,a:'green'}];
  const s=L.errorStats(log,day,7);
  assert.strictEqual(s.total,6); assert.strictEqual(s.wrong,4);
  eq(s.kinds.hear,{n:3,wrong:2}); eq(s.themes.colors,{n:2,wrong:1});
  assert.strictEqual(s.confusions[0].e,'cow'); assert.strictEqual(s.confusions[0].n,2); // pig/Pig zusammengezählt
  assert.strictEqual(s.days.length,7); assert.strictEqual(s.days[6].d,day);
  eq(s.days[6],{d:day,n:4,wrong:2}); eq(s.days[5],{d:y,n:1,wrong:1});
  assert.strictEqual(L.lastMistake(log,'animals','cow').a,'Pig');
  assert.strictEqual(L.lastMistake(log,'colors','red'),null);
});
test('jede Übungsart hat eine Bezeichnung',()=>{
  for(const k of ['hear','read','translate','build','say','speak','story','dialog']) assert.ok(L.KINDS[k],k);
});

/* Heute üben über alle Fächer */
test('pickPrefix: nur Einträge des Fachs, fällige zuerst',()=>{
  const d=L.fresh(), day='2026-12-05';
  d.srs={'math:mul|3x7':{l:0,d:'2026-12-04'},'math:mul|2x5':{l:3,d:'2026-12-20'},'piano:read|60':{l:1,d:'2026-12-05'},'animals|dog':{l:1,d:'2026-12-01'}};
  const p=L.pickPrefix(d,'math:',day,10);
  eq([p.total,p.due],[2,1]); eq(p.list.map(x=>x.key),['math:mul|3x7','math:mul|2x5']);
});
test('mixDaily: Anteile, dann reihum auffüllen',()=>{
  eq(L.mixDaily([[1,2,3,4,5,6,7],['a','b'],['x']],[6,4,2],10),[1,2,3,4,5,6,'a','b','x',7]);
  eq(L.mixDaily([[],['a','b','c'],[]],[6,4,2],10),['a','b','c']);
  eq(L.mixDaily([[1,2,3],[4,5,6],[7,8,9]],[1,1,1],5),[1,4,7,2,5]);
});

/* Mathe */
let seed=1; const rnd=()=>{seed=(seed*16807)%2147483647; return (seed-1)/2147483646;};
test('Mathe: jedes Thema hat einen Erzeuger und ein Level',()=>{
  for(const t of L.MATH_TOPICS){assert.ok(L.MATH_GEN[t.id],t.id); assert.ok(L.MATH_LEVELS.some(l=>l.n===t.level),t.id);}
  for(const l of L.MATH_LEVELS){assert.ok(L.MATH_LEVEL_STICKERS[l.n],'Sticker Klasse '+l.n); for(const id of L.MATH_MIX[l.n]) assert.ok(L.MATH_GEN[id],id);}
});
test('Mathe: 300 Aufgaben pro Thema sind richtig, im Zahlenraum und lösbar',()=>{
  const LIMIT={1:20,2:100,3:1000};
  for(const t of L.MATH_TOPICS) for(let i=0;i<300;i++){
    const x=L.mathTask(t.id,rnd), where=`${t.id}: ${x.q} = ${x.a}`;
    if(x.input==='choice'){assert.ok(x.choices.includes(x.a),where+' (Lösung fehlt in der Auswahl)'); assert.strictEqual(new Set(x.choices).size,x.choices.length,where+' (doppelte Auswahl)');}
    else {assert.ok(Number.isInteger(x.a)&&x.a>=0,where); if(!['length','word'].includes(t.id)) assert.ok(x.a<=LIMIT[t.level]||t.id==='mulx10',where+' (zu gross)');}
    assert.ok(L.mathCheck(x,x.a),where);
    const m=x.q.match(/^(\d+) ([+−·:]) (\d+)$/);
    if(m&&x.input==='pad'){const a=+m[1],b=+m[3]; const r={'+':a+b,'−':a-b,'·':a*b,':':a/b}[m[2]]; assert.strictEqual(r,x.a,where);}
    if(x.key){const y=L.mathFromKey(x.key); assert.ok(y,where+' (Schlüssel)'); assert.strictEqual(y.a,x.a,where+' (aus Schlüssel)');}
  }
});
test('Mathe: Einmaleins-Schlüssel sind symmetrisch (3·7 und 7·3 gleich)',()=>{
  let found=0; for(let i=0;i<500;i++){const x=L.mathTask('mul',rnd); const [a,b]=x.key.split('|')[1].split('x').map(Number); assert.ok(a<=b,x.key); found++;}
  assert.ok(found);
});
test('Uhr in Schweizer Kindersprache',()=>{
  eq([L.clockText(3,0),L.clockText(3,30),L.clockText(12,30),L.clockText(7,15),L.clockText(7,45),L.clockText(9,5)],['3 Uhr','halb 4','halb 1','Viertel nach 7','Viertel vor 8','9:05']);
});
test('Englische Zahlen: schreiben und verstehen',()=>{
  eq([0,7,13,20,56,99,100,342].map(L.numberWords),['zero','seven','thirteen','twenty','fifty-six','ninety-nine','one hundred','three hundred and forty-two']);
  for(let n=0;n<=1000;n+=7) assert.strictEqual(L.parseNumber(L.numberWords(n)),n,L.numberWords(n));
  eq([L.parseNumber('Fifty six.'),L.parseNumber('56'),L.parseNumber('It is twenty-one!'),L.parseNumber('ate'),L.parseNumber('banana')],[56,56,21,8,null]);
});

/* Klavier */
test('Noten: MIDI, deutsche Namen, schwarze Tasten',()=>{
  eq(['C4','A4','F#4','Bb4','C5','B4'].map(L.noteMidi),[60,69,66,70,72,71]);
  eq([60,61,70,71].map(L.deName),['C','Cis','B','H']);
  eq([60,61,63,64].map(L.isBlack),[false,true,true,false]);
});
test('Notenlinien: Position und Hilfslinien',()=>{
  eq(L.staffStep(64),{step:0,acc:''});   // E4 unterste Linie
  eq(L.staffStep(60),{step:-2,acc:''});  // C4 mit Hilfslinie
  eq(L.staffStep(77),{step:8,acc:''});   // F5 oberste Linie
  eq(L.staffStep(66),{step:1,acc:'♯'}); eq(L.staffStep(70,true),{step:4,acc:'♭'});
  eq(L.ledgerSteps(-2),[-2]); eq(L.ledgerSteps(10),[10]); eq(L.ledgerSteps(4),[]);
});
test('Lieder: lesbar, Töne gültig, passen auf 2 Oktaven, linke Hand mit Akkorden pro Takt',()=>{
  const ids=new Set();
  for(const s of L.SONGS){
    assert.ok(!ids.has(s.id),'doppelt '+s.id); ids.add(s.id);
    const n=L.parseSong(s.notes);
    assert.ok(n.length>=8&&n.every(x=>Number.isInteger(x.m)),s.id);
    assert.ok(L.keyboardWindow(n,15),s.id+' passt nicht auf 15 weisse Tasten');
    assert.strictEqual(s.ch.split(' ').length,L.barCount(L.PC(s.id)),s.id+': ein Akkord-Eintrag pro Takt'); assert.ok(s.l,s.id);
    // ganze Takte (Auftakt erlaubt): Länge ist ein Vielfaches des Takts bis auf einen Auftakt
    assert.ok(L.songLength(n)>=s.beats*2,s.id);
  }
  eq(L.parseSong('C4 D4:2 R:1 E4:0.5').map(x=>[x.m,x.d,x.t]),[[60,1,0],[62,2,1],[64,0.5,4]]);
});
test('Rhythmus: Treffer, Toleranz, Extra-Tipps',()=>{
  const e=[0,0.5,1,1.5];
  let r=L.scoreTiming(e,[0.02,0.5,1.2,1.5]); eq([r.perfect,r.good,r.miss,r.pct],[3,1,0,90]);
  r=L.scoreTiming(e,[0,0.5,1,1.5,0.75]); assert.strictEqual(r.extra,1); assert.ok(r.pct<100);
  r=L.scoreTiming(e,[]); eq([r.miss,r.pct],[4,0]);
  for(const p of L.RHYTHMS) assert.strictEqual(p.reduce((a,b)=>a+b,0),4,'Rhythmus muss 4 Schläge dauern: '+p);
});
test('Lied im Takt: richtige Taste zur richtigen Zeit',()=>{
  const e=[{m:60,t:0},{m:62,t:1},{m:64,t:2}];
  let r=L.scoreSong(e,[{m:60,t:0.05},{m:62,t:1.2},{m:64,t:2}]); eq([r.perfect,r.good,r.miss,r.extra,r.pct],[2,1,0,0,90]);
  r=L.scoreSong(e,[{m:60,t:0},{m:61,t:1},{m:64,t:2}]); eq([r.miss,r.extra],[1,1]);   // falsche Taste
  r=L.scoreSong(e,[{m:60,t:0},{m:62,t:1.6},{m:64,t:2}]); assert.strictEqual(r.miss,1); // zu spät
  assert.strictEqual(L.scoreSong(e,[]).pct,0);
});
test('Akkorde: gleichzeitig gedrückt',()=>{
  assert.ok(L.chordOK([60,64,67],[{m:60,t:1},{m:64,t:1.1},{m:67,t:1.2}]));
  assert.ok(!L.chordOK([60,64,67],[{m:60,t:1},{m:64,t:1.1},{m:67,t:2}]));
  assert.ok(!L.chordOK([60,64,67],[{m:60,t:1},{m:64,t:1.1}]));
  for(const c of L.CHORDS) assert.ok(c.notes.every(n=>L.noteMidi(n)),c.name);
});
test('Tastatur-Ausschnitt für ein Lied',()=>{
  eq(L.keyboardWindow([{m:60},{m:67}],8),{from:60,to:72});
  assert.strictEqual(L.keyboardWindow([{m:60},{m:84}],8),null);
});

/* Inhalte passen zu den Levels */
test('jedes Thema gehört zu einem Level, jedes Level hat Themen',()=>{
  const ns=L.LEVELS.map(l=>l.n);
  for(const t of L.THEMES) assert.ok(ns.includes(t.level),`Thema ${t.id} hat kein gültiges Level`);
  for(const n of ns) assert.ok(L.THEMES.some(t=>t.level===n),`Level ${n} ist leer`);
});

/* ---------- Echtes Klavier ---------- */
/* Klavierähnlicher Ton: Obertöne, die verschieden schnell verklingen, dazu leises Rauschen */
const RATE=48000;
function synth(events,secs,vol=.2){
  const y=new Float32Array(Math.round(secs*RATE)); let seed=7; const rnd=()=>(seed=seed*16807%2147483647)/2147483647-.5;
  for(const {m,t,d=.5} of events){
    const f=440*Math.pow(2,(m-69)/12), a=Math.round(t*RATE);
    for(let i=a;i<y.length;i++){const s=(i-a)/RATE; let v=0; if(s>d+.3) break;
      for(let h=1;h<=8&&f*h<9000;h++) v+=Math.sin(2*Math.PI*f*h*s)*Math.pow(.62,h-1)*Math.exp(-s*(1.2+.5*h));
      y[i]+=v*vol*Math.min(1,s/.004)*(s>d?Math.exp(-(s-d)*25):1);}
  }
  for(let i=0;i<y.length;i++) y[i]+=rnd()*.002;
  return y;
}
function hear(events,secs,expect,rate=RATE,vol){
  const out=[], l=L.makeListener(rate,x=>out.push(x)); l.expect=expect||null;
  const y=synth(events,secs,vol); for(let i=0;i<y.length;i+=1024) l.push(y.subarray(i,i+1024));
  return out;
}
test('Zuhören: jeder Ton von C3 bis C6 wird erkannt, mit Zeitpunkt',()=>{
  for(let m=48;m<=84;m++){const r=hear([{m,t:.4}],1.2); eq(r.map(x=>x.notes),[[m]]); assert.ok(Math.abs(r[0].t-.4)<.04,`${m}: ${r[0].t}`);}
});
test('Zuhören: Melodie mit Wiederholungen und nachklingenden Tönen, laut und leise',()=>{
  const ms=[64,64,65,67,67,65,64,62,60,60,62,64];
  for(const vol of [.3,.02]) eq(hear(ms.map((m,i)=>({m,t:.4+i*.35,d:i&&ms[i+1]!==m?.5:.25})),5.2,null,RATE,vol).map(x=>x.notes[0]),ms);
});
test('Zuhören: Loslassen wird erkannt, gehaltene Töne werden nie als losgelassen gemeldet',()=>{
  const ms=[60,64,67,65,62,72,69], ev=ms.map((m,i)=>({m,t:.4+i*1.5,d:i%2?.35:1.45})), ups=[], l=L.makeListener(RATE,()=>{}); l.onUp=u=>ups.push(u);
  const y=synth(ev,11.2); for(let i=0;i<y.length;i+=1024){const t=i/RATE; l.expect=[(ev.slice().reverse().find(e=>t>e.t-.3)||ev[0]).m]; l.push(y.subarray(i,i+1024));}
  for(const [i,e] of ev.entries()){const u=ups.find(x=>x.m===e.m); if(i%2) assert.ok(u&&Math.abs(u.t-e.t-.35)<.15,e.m+': '+(u&&u.t-e.t)); else assert.ok(!u||u.t-e.t>1.2,e.m+' gehalten: '+(u&&u.t-e.t));}
});
test('Lange Töne: nur sicher zu früh losgelassene zählen als kurz',()=>{
  const notes=[{m:60,t:0,d:2},{m:62,t:2,d:1},{m:64,t:3,d:4},{m:60,t:7,d:2}], played=[{i:0,t:0},{i:1,t:1},{i:2,t:1.5},{i:3,t:3.5}];
  eq(L.holdStats(notes,played,[{m:60,t:.3},{m:62,t:1.1},{m:64,t:3.4}],.5),{n:3,ok:2});
  eq(L.holdStats(notes,played,[],.5),{n:3,ok:3});
});
test('Lieder auffrischen: geschaffte Lieder kommen zurück, in der höchsten Stufe, nicht am selben Tag',()=>{
  const d={tests:{'piece:buns:r':{best:90,date:'2026-05-01'},'piece:buns:b':{best:80,date:'2026-05-03'},'piece:mary:r':{best:60,date:'2026-05-01'},'piece:ode:r':{best:100,date:'2026-05-09'},'song:twinkle:light':{best:80,date:'2026-04-01'}},srs:{'tune|twinkle':{l:3,d:'2026-06-01'}}};
  const due=day=>L.tunesDue(d,L.MELODIES,day).map(x=>x.p.id+':'+x.h);
  eq(due('2026-05-03'),[]); eq(due('2026-05-10'),['buns:b']); eq(due('2026-05-11'),['buns:b','ode:r']); eq(due('2026-06-01'),['buns:b','ode:r','twinkle:r']);
});
// Gebunden gespielte Nachbartöne: der alte Ton klingt in den neuen hinein (früher einen Halbton daneben oder überhört)
const legato=(base,cents=0)=>{const ms=[0,2,4,5,7,5,4,2,0,1,0,4,2,5,0].map(x=>base+x); return {ms,r:hear(ms.map((m,i)=>({m:m+cents/100,t:.4+i*.4,d:.52})),6.8)};};
test('Zuhören: gebunden gespielte Nachbartöne, kein Halbton daneben',()=>{
  for(const base of [43,48,53,60,67]){const {ms,r}=legato(base), n=r.map(x=>x.notes[0]), at=i=>r.filter(x=>Math.abs(x.t-.4-i*.4)<.08).map(x=>x.notes[0]);
    ms.forEach((m,i)=>assert.ok(at(i).every(x=>x===m),`${base}: gespielt ${m}, gehört ${at(i)}`)); assert.ok(n.length>=(base<48?12:14),`${base}: nur ${n.length} von 15`);}
});
test('Zuhören: leicht anders gestimmtes Klavier wird gelernt, ohne Halbton-Sprung',()=>{
  for(const c of [18,-18,40,-40]){const {ms,r}=legato(60,c); r.forEach(x=>{const i=Math.round((x.t-.4)/.4); assert.strictEqual(x.notes[0],ms[i],c+' Cent');}); if(Math.abs(c)<20) assert.ok(r.length>=8,`${c} Cent: ${r.length} von 15`);}
});
test('Zuhören: gleicher Ton mit Pedal zählt, wenn er erwartet wird',()=>{
  for(const m of [55,60,67,72]) eq(hear([0,1,2,3].map(k=>({m,t:.4+k*.4,d:1})),2.4,[m]).map(x=>x.notes[0]),[m,m,m,m]);
  eq(hear([{m:62,t:.4}],1.2,[60]).map(x=>x.notes),[[62]]);   // falscher Ton bleibt falsch
});
test('Zuhören: Akkord wird geprüft, falscher Akkord nicht angenommen',()=>{
  const all=(ms,want)=>[...new Set(hear(ms.map(m=>({m,t:.4,d:1})),1.4,want).flatMap(x=>x.notes))].sort((a,b)=>a-b);
  eq(all([60,64,67],[60,64,67]),[60,64,67]); eq(all([48,60,64,67],[48,60,64,67]),[48,60,64,67]);
  assert.ok(!all([60,63,67],[60,64,67]).includes(64)); assert.ok(!all([60,67],[60,64,67]).includes(64));
});
test('Zuhören: gemeinsame Töne zweier Griffe zählen, auch wenn sie noch klingen',()=>{
  // C-Dur-Griff, dann Bass dazu: einmal mit neu angeschlagenem, einmal mit liegendem Griff, einmal losgelassen
  const run=(ms2,want2,d=1.05)=>{const y=synth([...[60,64,67].map(m=>({m,t:.4,d})),...ms2.map(m=>({m,t:1.4,d:.9}))],2.6), out=[], l=L.makeListener(RATE,x=>out.push(x));
    for(let i=0;i+1024<=y.length;i+=1024){l.expect=i/RATE<1.3?[60,64,67]:want2; l.push(y.subarray(i,i+1024));}
    return [...new Set(out.filter(x=>x.t>1.3).flatMap(x=>x.notes))].sort((a,b)=>a-b);};
  eq(run([48,60,64,67],[48,60,64,67]),[48,60,64,67]);
  eq(run([48],[48,60,64,67],2),[48,60,64,67]);
  assert.ok(!run([48],[48,60,64,67],.7).includes(64),'losgelassene Töne zählen nicht');
  assert.ok(!run([48],[48,60,65,69]).some(m=>m===65||m===69),'nicht gespielte Töne dürfen nicht zählen');
});
test('Takte als Schleife: Taktnummern, Stellen, nächstes Tempo',()=>{
  eq([0,1,3.9,4,5].map(t=>L.barOf({beats:4,up:1},t)),[1,1,1,1,2]);
  const p={beats:3}, st=[0,1,2,3,6,9,12].map(t=>({t})); eq(L.barRanges(p,st,2),[[1,2],[3,4],[5,5]]);
  eq(L.loopNext(50,0,0,60),{goal:60,fails:0,ok:true,reached:50}); eq(L.loopNext(100,0,0,100).goal,100);
  const slow=L.loopNext(80,1,0,60); eq([slow.goal,slow.ok,slow.slow],[80,false,true]);
  eq([L.loopNext(70,0,2,90).goal,L.loopNext(70,0,2,90).fails,L.loopNext(70,1,1,90).goal,L.loopNext(30,1,1,90).goal],[70,1,60,30]);
  eq(L.flowPct([{t:0},{t:2}],[0,2],60,1),100); eq(L.flowPct([{t:0},{t:2}],[0,2],60),null);
});
test('Verlauf: Zeit und Ergebnisse pro Woche und Monat',()=>{
  const h={}; L.addHist(h,'2026-12-28',{s:600,p:80}); L.addHist(h,'2026-12-30',{s:300,p:90,f:70}); L.addHist(h,'2026-12-27',{s:120,e:60});
  const w=L.histRange(h,'2026-12-30','week'), m=L.histRange(h,'2027-01-02','month');
  eq(w.length,12); eq(w[11],{from:'2026-12-28',name:'28.12.',min:15,days:2,p:85,f:70,e:null}); eq([w[10].min,w[10].e],[2,60]);
  eq([m[11].name,m[11].days,m[10].name,m[10].min,m[0].from],['Jan',0,'Dez',17,'2026-02-01']);
  for(let i=0;i<900;i++) L.addHist(h,L.addDays('2020-01-01',i),{s:1}); eq(Object.keys(h).length,800); assert.ok(h['2026-12-30']);
  eq(L.normalize({stars:1}).hist,{}); assert.ok(L.normalize({stars:1,hist:h}).hist===h);
});
test('Zuhören: Stille und Rauschen ergeben keine Töne; stumm während die App spielt',()=>{
  eq(hear([],3),[]);
  const out=[], l=L.makeListener(RATE,x=>out.push(x)); l.mute(1);
  const y=synth([{m:60,t:.4},{m:64,t:1.6}],2.4); for(let i=0;i<y.length;i+=1024) l.push(y.subarray(i,i+1024));
  eq(out.map(x=>x.notes),[[64]]);
});
/* Störungen: Stimme (gleitende Tonhöhe, schwillt an) und Klopfen der Tasten */
function disturb(y,kind,vol){
  let seed=11; const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
  if(kind==='voice') for(let t=.1;t<y.length/RATE-.4;){
    const f0=170+rnd()*140, gl=(rnd()-.5)*.5, len=.12+rnd()*.25, a=Math.round(t*RATE), n=Math.round(len*RATE); let ph=0;
    for(let i=0;i<n;i++){ph+=2*Math.PI*f0*(1+gl*i/n+.03*Math.sin(i/n*9))/RATE; let v=0; for(let h=1;h<=10;h++) v+=Math.sin(ph*h)/(1+Math.abs(f0*h-700)/350); y[a+i]+=v*vol*Math.sin(Math.PI*i/n);}
    t+=len+.03+rnd()*.25;
  } else for(let t=.3;t<y.length/RATE-.1;t+=.21+rnd()*.2){
    const a=Math.round(t*RATE); let n=0; for(let i=0;i<.05*RATE;i++){n=.8*n+.2*(rnd()-.5)*4; y[a+i]+=vol*n*Math.exp(-i/(.009*RATE));}}
  return y;
}
const listen=(y,expect)=>{const out=[], l=L.makeListener(RATE,x=>out.push(...x.notes)); l.expect=expect; for(let i=0;i+1024<=y.length;i+=1024) l.push(y.subarray(i,i+1024)); return out;};
test('Zuhören: Reden und Tastenklopfen ergeben fast keine Töne',()=>{
  for(const k of ['voice','thump']) for(const ex of [null,[64],[60,64,67]]){const n=listen(disturb(synth([],20),k,.08),ex).length; assert.ok(n<=4,`${k} ${ex}: ${n}`);}
});
test('Zuhören: der erwartete Ton wird auch erkannt, wenn jemand redet oder die Tasten klopfen',()=>{
  for(const k of ['voice','thump']){let ok=0; const ms=[60,62,64,65,67,69,71,72];
    ms.forEach((m,i)=>{if(listen(disturb(synth([{m,t:.8,d:.7}],1.8),k,.03),[m]).includes(m)) ok++;}); assert.ok(ok>=7,`${k}: ${ok} von 8`);}
});
test('Zuhören: Aussetzer im Audiostrom ergeben keine zusätzlichen Töne',()=>{
  const y=synth([{m:60,t:.4,d:1.2},{m:64,t:1.9,d:.6}],2.8), out=[], l=L.makeListener(RATE,x=>out.push(x.notes[0]));
  for(const t of [.8,1.1,1.4]) y.fill(0,Math.round(t*RATE),Math.round(t*RATE)+700);
  for(let i=0;i<y.length;i+=1024) l.push(y.subarray(i,i+1024));
  eq(out,[60,64]);
});
test('MIDI: Anschlag, Loslassen, anderes',()=>{
  eq(L.parseMidi([0x90,60,80]),{on:true,m:60,v:80}); eq(L.parseMidi([0x93,60,0]),{on:false,m:60,v:0});
  eq(L.parseMidi([0x80,60,64]),{on:false,m:60,v:0}); assert.strictEqual(L.parseMidi([0xfe]),null); assert.strictEqual(L.parseMidi([0xb0,64,127]),null);
});
const lenOf=s=>s.trim().split(/\s+/).reduce((a,t)=>a+(+(t.split(':')[1]||1)),0);
for(const p of L.MELODIES) test(`Melodie «${p.title}»: beide Hände gleich lang, ganze Takte, spielbar`,()=>{
  const r=p.r;
  assert.ok(Math.abs(lenOf(r)-lenOf(p.l))<1e-9,`${lenOf(r)} / ${lenOf(p.l)}`);
  const bars=(lenOf(r)-(p.up||0))/p.beats; assert.ok(p.id==='elise'||Math.abs(bars-Math.round(bars))<1e-9,'Takte '+bars);
  for(const part of [r,p.l]) for(const e of L.parsePart(part)){
    assert.ok(e.ms.every(m=>m>=36&&m<=96),JSON.stringify(e)); assert.ok(Math.max(...e.ms)-Math.min(...e.ms)<=12);
    assert.ok(!e.fs.length||e.fs.length===e.ms.length&&e.fs.every(f=>f>=1&&f<=5),JSON.stringify(e));
  }
});
/* Fingersatz spielbar? Jeder Ton hat einen Finger; bei Nachbartönen läuft die Hand mit, gekreuzt wird nur über den Daumen */
const playable=(part,left,name)=>{
  const P=L.parsePart(part), dir=left?-1:1;
  P.forEach((e,i)=>{
    const at=`${name}, ${left?'links':'rechts'}, Schlag ${e.t}: ${e.ms.map(L.deName).join('+')} mit ${e.fs.join('')||'nichts'}`;
    assert.strictEqual(e.fs.length,e.ms.length,at); assert.ok(e.fs.every(f=>f>=1&&f<=5),at);
    e.fs.forEach((f,j)=>j&&assert.ok((f-e.fs[j-1])*dir>0,'Griff verdreht: '+at));   // Töne von tief nach hoch
    const q=P[i-1]; if(!q||q.ms.length>1||e.ms.length>1||e.t-q.t-q.d>.01) return;
    const dm=(e.ms[0]-q.ms[0])*dir, df=e.fs[0]-q.fs[0];
    if(!dm||Math.abs(dm)>2) return;
    // Rutschen (gleicher Finger) geht, Übergreifen nur, wenn der Daumen beteiligt ist
    assert.ok(!df||df*dm>0||e.fs[0]===1||q.fs[0]===1,at);
  });
};
test('Fingersatz: jede Taste in Liedern und Stücken hat Hand und Finger, und er ist spielbar',()=>{
  for(const s of L.SONGS){playable(s.notes,false,s.title); assert.ok(L.parseSong(s.notes).every(n=>n.f>=1&&n.f<=5),s.id);}
  for(const p of L.MELODIES){if(p.r) playable(p.r,false,p.title); playable(p.l,true,p.title);}
  eq(L.parseSong('C4/1 C4:2 D4/2 R C4').map(n=>n.f),[1,1,2,0]);
  eq(L.parsePart('C4/1 C4 D4/2').map(e=>[e.fs[0],e.same]),[[1,false],[1,true],[2,false]]);
});
test('Lektionen: Finger überall, wo die Taste gezeigt wird',()=>{
  for(const l of [...L.LESSONS.kid,...L.LESSONS.grown]) for(const s of l.steps){
    for(const h of ['r','l']) if(s[h]&&s.demo!==false) playable(s[h],h==='l',l.id);
    if(s.do&&!s.any) s.do.forEach(m=>assert.ok((s.keys||{})[m]||L.fiveFinger(m),`${l.id}: ${m}`));
  }
  eq([48,55,57,60].map(L.handOf),['l','l','r','r']);
});
test('Hände verbinden, Fluss',()=>{
  const st=L.joinHands(L.parsePart('C4/1 D4 E4+G4/13:2'),L.parsePart('C3/5:2 G3:2'));
  eq(st.map(s=>[s.t,s.ms]),[[0,[48,60]],[1,[62]],[2,[55,64,67]]]);
  const steps=[0,1,2,3,4].map(t=>({t}));
  assert.strictEqual(L.flowPct(steps,[0,1,2,3,4],60),100); assert.strictEqual(L.flowPct(steps,[0,2,4,6,8],60),50);
  assert.strictEqual(L.flowPct(steps.slice(0,3),[0,1,2],60),null);
});
test('Band: Akkorde passen zu bekannten Liedern',()=>{
  const roots=(id,key)=>{const s=L.SONGS.find(x=>x.id===id); return L.harmonize(L.parseSong(s.notes),s.beats,key||'C',s.up||0).map(c=>L.deName(c.root)).join(' ');};
  assert.ok(roots('twinkle').startsWith('C C F C F C G C')); assert.ok(/G C$|C$/.test(roots('clair'))); assert.ok(/C$/.test(roots('entchen')));
  const s=L.SONGS.find(x=>x.id==='mond'); assert.strictEqual(L.harmonize(L.parseSong(s.notes),4,'C',1)[0].t,1);
});
test('Band: Schläge im Lied, Bass tief, jeder Stil',()=>{
  const n=L.parseSong('C4 D4 E4:2 G4 F4 E4:2');
  for(const [st,b] of [['pop',4],['marsch',4],['ballade',4],['swing',4],['walzer',3]]){const ev=L.bandEvents(L.harmonize(n,b),b,8,st);
    assert.ok(ev.length>6,st); assert.ok(ev.every(e=>e.t>=0&&e.t<8)); assert.ok(ev.some(e=>e.k==='bass')&&ev.some(e=>e.k==='chord')); assert.ok(ev.filter(e=>e.k==='bass').every(e=>e.m<=54),st);}
});
test('Im Takt: Treffer sofort finden, Takte ausschneiden',()=>{
  const n=[{m:60,t:0},{m:60,t:1},{m:62,t:2}];
  assert.strictEqual(L.hitNote(n,new Set(),60,.9),1); assert.strictEqual(L.hitNote(n,new Set([1]),60,.9),-1); assert.strictEqual(L.hitNote(n,new Set(),61,0),-1);
  const p=L.parsePart('G4 C4:2 D4 E4:2 F4'); eq(L.cutBars(p,{beats:3,up:1},0,1).map(e=>e.t),[0,1,3]); eq(L.cutBars(p,{beats:3,up:1},1,2).map(e=>e.t),[0,2]);
});
for(const [who,set] of Object.entries(L.LESSONS)) for(const l of set) test(`Lektion ${l.id} «${l.title}»: Schritte vollständig, Takte ganz`,()=>{
  assert.ok(l.goal&&(l.icon||who==='grown')&&l.steps.length>=4);
  for(const s of l.steps){
    if(s.find){assert.ok(s.find.every(x=>'CDEFGAH'.includes(x))); continue;} if(s.read) continue;
    assert.ok(s.say&&!/ß/.test(s.say)); assert.ok(who==='grown'||s.say.length<=130,s.say);
    if(s.do) continue;
    const p=s.piece?L.PC(s.piece):s.song?L.SONGS.find(x=>x.id===s.song):null;
    if(s.piece||s.song){assert.ok(p,JSON.stringify(s)); const n=L.parsePart(p.r||p.notes||L.SONGS.find(x=>x.id===p.song).notes);
      const cut=L.cutBars(n,p,...s.bars); assert.ok(cut.length,JSON.stringify(s)); assert.ok(s.bars[1]<=(L.songLength(n)-(p.up||0))/p.beats+.6,JSON.stringify(s));}
    else{const len=[s.r,s.l].filter(Boolean).map(lenOf); assert.ok(len[0]===Math.round(len[0]),s.say+len); if(len[1]) assert.strictEqual(len[0],len[1],s.say);}
  }
});
test('Der Weg: alle Verweise gibt es, jede Lektion einmal und in Reihenfolge, jede Melodie bis zu beiden Händen',()=>{
  for(const [who,path] of [['kid',L.KID_PATH],['grown',L.COURSE]]){
    const all=path.flatMap(u=>u.items); assert.strictEqual(new Set(all).size,all.length,'doppelt');
    for(const x of all){const [k,id,g]=x.split(':');
      assert.ok(k==='lesson'?L.LESSONS[who].some(l=>l.id===id):k==='info'?L.INFOS[id]:k==='act'?L.PIANO_ACTS.some(a=>a.id===id):k==='tune'&&L.PC(id)&&'rlb'.includes(g),x);}
    eq(all.filter(x=>x.startsWith('lesson:')).map(x=>x.slice(7)),JSON.parse(JSON.stringify(L.LESSONS[who].map(l=>l.id))));
    // rechts und links kommen vor beiden Händen
    all.forEach((x,i)=>{const [k,id,g]=x.split(':'); if(k==='tune'&&g!=='b') assert.ok(all.indexOf(`tune:${id}:b`)>i,x+' ohne späteres Ziel beide Hände');});
  }
  const kid=L.KID_PATH.flatMap(u=>u.items), grown=L.COURSE.flatMap(u=>u.items);
  for(const p of L.MELODIES) assert.ok((p.kid?kid:grown).includes(`tune:${p.id}:b`),p.id+' fehlt auf dem Weg');
  const ids=L.MELODIES.map(p=>p.id); assert.strictEqual(new Set(ids).size,ids.length);
  assert.ok(!/ß/.test(JSON.stringify([L.MELODIES,L.COURSE,L.KID_PATH,L.INFOS,L.P145_FUNCS,L.WAY,L.WAY_KID,L.WAY_GROWN])));
  assert.ok(!/Weihnacht|Stille Nacht|Jingle/.test(JSON.stringify([L.MELODIES,L.COURSE,L.KID_PATH,L.LESSONS])));
});
test('Fremde Melodien stimmen Ton für Ton mit der geprüften Quelle überein (scripts/melodien.js)',()=>{
  const line=r=>{let t=0; return L.parsePart(r).map(e=>{const g=Math.round((e.t-t)*1000)/1000; t=e.t+e.d; return (g>0?'R:'+g+' ':'')+e.ms.join('+')+(e.d===1?'':':'+e.d);}).join(' ');};
  const own=['funf','cdur','gdur','fdur','amoll','kadenz','vier','ddur','bdur','emoll','dharm','chrom','arp','alberti','synk','blues'];   // eigene Übungen
  const ref=require('./melodien.js');
  for(const p of L.MELODIES){ if(own.includes(p.id)) continue; assert.ok(ref[p.id],p.id+': keine geprüfte Quelle'); assert.strictEqual(line(p.r),ref[p.id][1],p.id+' ('+ref[p.id][0]+')'); }
});
for(const p of L.MELODIES) test(`Aufbau «${p.title}»: jede Stufe führt durch das ganze Stück`,()=>{
  const n=L.barCount(p), way=L.wayOf(p); assert.ok(['r','l','b'].every(h=>way.includes(h)));
  for(const h of way.filter(h=>h!=='mb')) for(const kid of [true,false]){
    const st=L.buildWay(p,h,kid); assert.ok(st.length&&st.every(s=>s.say&&s.bars[0]<s.bars[1]&&s.bars[1]<=n),h);
    eq([...st[st.length-1].bars],[0,n]);
    const part={r:h==='l'?[]:L.parsePart(p.r),l:h==='r'?[]:L.parsePart(p.l)};
    assert.ok(st.every(s=>L.joinHands(L.cutBars(part.r,p,...s.bars),L.cutBars(part.l,p,...s.bars)).length),h+' leerer Teil');
  }
  const e=L.easyLeft(p); if(e){assert.ok(e.every(x=>x.ms.length===1&&x.fs.length===1)); assert.ok(e.length<L.parsePart(p.l).length||L.parsePart(p.l).some(x=>x.ms.length>1));}
});
test('Weg: nächster Schritt, Ausgelassenes kommt später, Nebenher nie',()=>{
  const U=[{items:['lesson:a','tune:x:r','lesson:b','tune:x:b']},{side:true,items:['act:y']}], nx=(...d)=>L.pathNext(U,x=>d.includes(x));
  assert.strictEqual(nx(),'lesson:a'); assert.strictEqual(nx('lesson:a'),'tune:x:r'); assert.strictEqual(nx('lesson:a','lesson:b'),'tune:x:b');
  assert.strictEqual(nx('lesson:a','lesson:b','tune:x:b'),'tune:x:r'); assert.strictEqual(nx('lesson:a','lesson:b','tune:x:b','tune:x:r'),null);
});
test('Stufen: beide Hände zählen auch für die Stufen davor, alte Lied-Ergebnisse für rechts',()=>{
  const p=L.PC('twinkle'), b=t=>k=>t[k]||0;
  assert.strictEqual(L.wayBest(p,'r',b({'song:twinkle:notes':80})),80); assert.strictEqual(L.wayBest(p,'l',b({'song:twinkle:notes':80})),0);
  assert.strictEqual(L.wayBest(p,'l',b({'piece:twinkle:b':90})),90); assert.strictEqual(L.wayBest(p,'b',b({'piece:twinkle:r':90})),0);
});
test('Spielstand: Ergebnisse der früheren zweihändigen Fassungen gehören jetzt zum Lied',()=>{
  const x=L.normalize({stars:1,known:{},tests:{'piece:ode2:b':{best:90},'piece:ode:b':{best:50},'piece:twinkle2:r':{best:70},'song:jingle:beat':{best:80}},
    prefs:{flow:{'ode2:b':88},loop:{'entchen2:r:0-1':70}},log:[{t:'piano:ode2'},{t:'song:stille'}],stickers:['🎅']},'2026-12-31');
  eq(x.tests,{'piece:ode:b':{best:90},'piece:twinkle:r':{best:70},'song:jingle:beat':{best:80}});
  eq(x.prefs,{flow:{'ode:b':88},loop:{'entchen:r:0-1':70}}); eq(x.log.map(e=>e.t),['piano:ode','song:stille']); eq(x.stickers,['🎅']);
});

test('Akkorde: Namen, Symbole und Schreibweise',()=>{
  eq([[9,'m'],[10,'M'],[11,'m'],[6,'M'],[3,'M']].map(x=>[L.chordSym(...x),L.chordDe(...x)]),[['Am','a-Moll'],['B♭','B-Dur'],['Bm','h-Moll'],['F♯','Fis-Dur'],['E♭','Es-Dur']]);
  eq(L.chordTones(3,'M'),['Es','G','B']); eq(L.chordTones(2,'7'),['D','Fis','A','C']); eq(L.chordTones(7,'M'),['G','H','D']); eq(L.chordTones(5,'m'),['F','As','C']); eq(L.chordTones(0,'dim'),['C','Es','Ges']);
  eq(L.chordKeys(0,'M'),[60,64,67]); eq(L.chordKeys(0,'M',1),[64,67,72]); eq(L.chordKeys(9,'m',1),[60,64,69]); eq(L.chordKeys(7,'7'),[67,71,74,77]);
  // geschriebene Töne und Tasten sind dieselben, auch auf 12 weissen Tasten
  const pc=n=>({H:11,B:10,Es:3,As:8})[n]??(({C:0,D:2,E:4,F:5,G:7,A:9})[n[0]]??11)+(/is$/.test(n)?1:/es$/.test(n)?-1:0);
  for(const q of ['M','m','7','m7','maj7']) for(const r of [0,2,4,5,7,9,11]){eq(L.chordTones(r,q).map(n=>(pc(n)+12)%12),JSON.parse(JSON.stringify(L.chordKeys(r,q).map(m=>m%12))));
    for(const i of [0,1,2]) if(i<2||q.length<2){const k=L.chordKeys(r,q,i); assert.ok(k[0]>=60&&k[0]<=71&&(q.length>1||k[2]<=80),k+'');}}
});
for(const j of L.JAMS) test(`Begleiten «${j.name}»: jede Tonart und Begleitung greifbar`,()=>{
  for(const key of L.JAM_KEYS[j.minor?'minor':'major']) for(const pt of Object.keys(L.JAM_PATTERNS)){
    const p=L.jamPiece(j,key,pt), at=`${key} ${pt}`, len=(j.ch.length>4?13:9)*j.beats;
    assert.strictEqual(p.sym.length*j.beats,len,at); assert.strictEqual(p.ch.split(' ').length,p.sym.length);
    for(const [h,left] of [[p.r,false],[p.l,true]]){
      assert.ok(Math.max(...h.map(e=>e.t+e.d))===len,at);
      h.forEach((e,i)=>{assert.ok(e.fs.length===e.ms.length&&e.ms.every((m,k)=>(m>=43&&m<=81)&&(!k||m>e.ms[k-1])),at+JSON.stringify(e)); assert.ok(Math.max(...e.ms)-Math.min(...e.ms)<=10,at); if(i) assert.ok(e.t>=h[i-1].t+h[i-1].d-1e-9,at);});
    }
    assert.ok(Math.min(...p.r.flatMap(e=>e.ms))>Math.max(...p.l.flatMap(e=>e.ms)),'Hände kreuzen sich nicht '+at);
    // Dreiklänge wechseln ohne Sprung
    if(pt==='lang') p.r.forEach((e,i)=>i&&assert.ok(Math.abs(e.ms[0]-p.r[i-1].ms[0])<=5,at));
  }
  eq(L.jamScale(L.JAMS[0],0),[0,2,4,7,9]);
});
test('Vom Blatt spielen: acht ganze Takte, spielbare Lage, immer neu',()=>{
  for(let lv=1;lv<=5;lv++){const seen=new Set();
    for(let i=0;i<200;i++){const p=L.sightPiece(lv); seen.add(p.r+p.l);
      for(const h of [p.r,p.l].filter(Boolean)){assert.ok(Math.abs(lenOf(h)-32)<1e-9,h); const ms=L.parsePart(h).flatMap(e=>e.ms); assert.ok(Math.max(...ms)-Math.min(...ms)<=7,h);}
      assert.ok(lv===2?!p.r:p.r); assert.ok(lv===1||lv===3?!p.l:p.l); assert.ok(/^.4:4$/.test(p.hand==='l'||lv===4?'C4:4':p.r.split(' ').pop()));
      if(lv===5) L.joinHands(L.parsePart(p.r),L.parsePart(p.l)).forEach(s=>s.l&&assert.ok([0,3,4,5,7,8,9].includes((s.r.ms[0]-s.l.ms[0])%12),JSON.stringify(s)));}
    assert.ok(seen.size>150,lv+' '+seen.size);}
});
test('Gehör: Melodien bleiben im Tonvorrat; Gleichmässigkeit',()=>{
  for(let i=0;i<100;i++){const m=L.earMelody([60,62,64,65,67],6); assert.strictEqual(m.length,6); assert.ok(m.every((x,k)=>[60,62,64,65,67].includes(x)&&(!k||x!==m[k-1])));}
  const st=Array.from({length:12},(x,t)=>({t})), at=f=>st.map((s,i)=>i*.5+(f(i)||0));
  assert.strictEqual(L.evenPct(st,at(()=>0)),100); assert.ok(L.evenPct(st,at(i=>i%2*.1))<70); assert.strictEqual(L.evenPct(st.slice(0,6),at(()=>0)),null);
});
test('Training: alle Verweise gibt es, Reihenfolge und Auffrischung',()=>{
  for(const a of L.TRAINING) for(const x of a.items){const [k,id,lv]=x.split(':'); if(k==='piece'){assert.ok(L.PC(id),x); continue;}
    const act=L.PIANO_ACTS.find(p=>p.id===id); assert.ok(act&&(lv?act.levels[lv-1]:!act.levels),x);}
  const A=[{name:'a',items:['x','y','z']}], plan=(best,done,day)=>{const p=L.dailyPlan(A,x=>best[x]||0,x=>done.includes(x),day)[0]; return [p.x,p.done];};
  eq(plan({},[],'2026-12-30'),['x',false]); eq(plan({x:90},['x'],'2026-12-30'),['x',true]);
  const days=['2026-12-28','2026-12-29','2026-12-30'].map(d=>plan({x:90},[],d)[0]); eq(days.sort(),['x','y','y']);
  assert.ok(['x','y','z'].includes(plan({x:90,y:90,z:90},[],'2026-12-30')[0]));
});

/* Mathe: jede Übung und jeder Test hat die volle Zahl Aufgaben */
for(const t of L.MATH_TOPICS) test(`Mathe «${t.name}»: 10 und 12 Aufgaben, möglichst verschieden`,()=>{
  for(const n of [10,12]) for(let k=0;k<20;k++){
    const sig=L.mathList([t.id],n).map(x=>x.q+'|'+x.a), kinds=new Set(sig).size;
    assert.strictEqual(sig.length,n);
    assert.ok(kinds>=(t.id==='shapes'?5:n),`nur ${kinds} verschiedene`);
    sig.forEach((x,i)=>assert.ok(!i||x!==sig[i-1],'zweimal dieselbe nacheinander'));
  }
});
test('Mathe: Rechne auf Englisch hat in jeder Klasse 8 Aufgaben bis 100',()=>{
  for(const n in L.MATH_MIX) for(let k=0;k<30;k++){
    const l=L.mathList(L.MATH_MIX[n].filter(id=>id!=='add1000'&&id!=='sub1000'),8,[],x=>typeof x.a==='number'&&x.a<=100);
    assert.strictEqual(l.length,8); assert.ok(l.every(x=>x.a<=100));
  }
});

/* sw.js: Netz zuerst, bei langsamem oder fehlendem Netz der Zwischenspeicher */
const later=[];
async function swTest(name,fn){try{await fn(); passed++;}catch(e){failed++; console.error(`✗ ${name}\n  ${e.message}`);}}
function loadSW(net){
  const store=new Map(), on={}, puts=[]; let now=0; const timers=[];
  const c={console,URL,Request:class{constructor(u,o){this.url=u; Object.assign(this,o);}},location:{origin:'https://x'},
    Date:{now:()=>now},setTimeout:(f,ms)=>timers.push([now+ms,f]),
    caches:{open:async()=>({put:async(r,v)=>{puts.push(r.url);},match:async()=>undefined}),match:async r=>store.get(r.url||r)},fetch:net};
  c.self={addEventListener:(k,f)=>{on[k]=f;}}; vm.createContext(c);
  vm.runInContext(fs.readFileSync(path.join(root,'sw.js'),'utf8'),c);
  const get=(url,mode)=>{let p; on.fetch({request:{method:'GET',url,mode},respondWith:x=>{p=x;}}); return p;};
  const run=async ms=>{now+=ms; for(const t of timers.splice(0)) t[0]<=now?t[1]():timers.push(t); await new Promise(r=>setImmediate(r));};
  return {store,puts,get,run};
}
const answer=b=>({ok:true,b,clone(){return this;}});
later.push(()=>swTest('sw: schnelles Netz gewinnt und wird gespeichert',async()=>{
  const s=loadSW(async()=>answer('neu')); s.store.set('https://x/a.js',answer('alt'));
  assert.strictEqual((await s.get('https://x/a.js')).b,'neu'); await s.run(0); assert.deepStrictEqual(s.puts,['https://x/a.js']);
}),()=>swTest('sw: ohne Netz aus dem Zwischenspeicher',async()=>{
  const s=loadSW(async()=>{throw new Error('offline');}); s.store.set('https://x/a.js',answer('alt'));
  assert.strictEqual((await s.get('https://x/a.js')).b,'alt');
}),()=>swTest('sw: langsames Netz: ganzer Start aus dem Zwischenspeicher, späte Antwort nicht gespeichert',async()=>{
  let come; const s=loadSW(()=>new Promise(r=>{come=()=>r(answer('neu'));}));
  s.store.set('https://x/',answer('alt')); s.store.set('https://x/a.js',answer('alt.js'));
  const p=s.get('https://x/','navigate'); await s.run(3000); assert.strictEqual((await p).b,'alt');
  come(); await s.run(0); assert.deepStrictEqual(s.puts,[]);
  assert.strictEqual((await s.get('https://x/a.js')).b,'alt.js');     // sofort, ohne nochmal zu warten
}),()=>swTest('sw: langsames Netz ohne Zwischenspeicher wartet auf das Netz',async()=>{
  let come; const s=loadSW(()=>new Promise(r=>{come=()=>r(answer('neu'));}));
  const p=s.get('https://x/b.js'); await s.run(7000); come(); assert.strictEqual((await p).b,'neu');
}));
(async()=>{
for(const f of later) await f();
console.log(failed?`✗ ${failed} von ${passed+failed} Tests fehlgeschlagen`:`✓ ${passed} Tests bestanden`);
process.exit(failed?1:0);
})();
