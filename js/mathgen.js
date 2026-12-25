/* Mathe: Aufgaben erzeugen (reine Logik, ohne Anzeige; geprüft von scripts/test.js).
   Eine Aufgabe: {topic, key (für die Wiederholung, sonst null), q (Text), a (Lösung), input ('pad'|'choice'),
   choices (bei choice), vis (Bild: {type, …}), say (Vorlesetext)}. rnd ist ersetzbar für Tests. */
const MATH_ROWS_EASY=[2,5,10];
const ri=(rnd,a,b)=>a+Math.floor(rnd()*(b-a+1));          // ganze Zahl a..b
const pickR=(rnd,arr)=>arr[Math.floor(rnd()*arr.length)];
const shuffleR=(rnd,arr)=>{arr=arr.slice(); for(let i=arr.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1)); [arr[i],arr[j]]=[arr[j],arr[i]];} return arr;};
const mulKey=(a,b)=>'mul|'+Math.min(a,b)+'x'+Math.max(a,b);
/* Auswahl mit Ablenkern in der Nähe der Lösung */
function numChoices(rnd,a,spread,min=0){
  const set=new Set([a]);
  let guard=0;
  while(set.size<4&&guard++<100){const v=a+ri(rnd,-spread,spread); if(v>=min&&v!==a) set.add(v);}
  for(let v=a+1;set.size<4;v++) set.add(v);
  return shuffleR(rnd,[...set]);
}
const EMOJIS=['🍎','⭐','🐞','🎈','🍓','🐟','🌸','🚗'];

/* Uhrzeit als Schweizer Kindersprache: 3:00 → «3 Uhr», 3:30 → «halb 4», 3:15 → «Viertel nach 3» */
function clockText(h,m){
  const h12=((h-1)%12)+1, next=(h12%12)+1;
  if(m===0) return `${h12} Uhr`;
  if(m===30) return `halb ${next}`;
  if(m===15) return `Viertel nach ${h12}`;
  if(m===45) return `Viertel vor ${next}`;
  return `${h12}:${String(m).padStart(2,'0')}`;
}

const MATH_GEN={
  // 1. Klasse
  count:rnd=>{const n=ri(rnd,3,20), e=pickR(rnd,EMOJIS); return {key:null,q:'Wie viele sind es?',a:n,input:'pad',vis:{type:'dots',groups:[n],e}};},
  add10:rnd=>{const a=ri(rnd,1,9), b=ri(rnd,1,10-a); return {key:`add|${a}+${b}`,q:`${a} + ${b}`,a:a+b,input:'pad',vis:{type:'dots',groups:[a,b],e:pickR(rnd,EMOJIS)}};},
  sub10:rnd=>{const a=ri(rnd,2,10), b=ri(rnd,1,a-1); return {key:`sub|${a}-${b}`,q:`${a} − ${b}`,a:a-b,input:'pad',vis:{type:'dots',groups:[a],cross:b,e:pickR(rnd,EMOJIS)}};},
  shapes:rnd=>{const s=pickR(rnd,MATH_SHAPES); return {key:null,q:'Wie heisst diese Form?',a:s.name,input:'choice',choices:shuffleR(rnd,[s.name,...shuffleR(rnd,MATH_SHAPES.filter(x=>x!==s)).slice(0,3).map(x=>x.name)]),vis:{type:'shape',shape:s.id}};},
  compare20:rnd=>{const a=ri(rnd,0,20), b=rnd()<.2?a:ri(rnd,0,20); return {key:null,q:`${a} ☐ ${b}`,a:a<b?'<':a>b?'>':'=',input:'choice',choices:['<','=','>'],vis:null};},
  add20:rnd=>{const a=ri(rnd,2,15), b=ri(rnd,1,20-a); return {key:`add|${a}+${b}`,q:`${a} + ${b}`,a:a+b,input:'pad',vis:null};},
  sub20:rnd=>{const a=ri(rnd,5,20), b=ri(rnd,1,a-1); return {key:`sub|${a}-${b}`,q:`${a} − ${b}`,a:a-b,input:'pad',vis:null};},
  double:rnd=>{
    if(rnd()<.5){const n=ri(rnd,1,10); return {key:`dbl|${n}`,q:`Das Doppelte von ${n}`,a:2*n,input:'pad',vis:{type:'dots',groups:[n,n],e:'🔵'}};}
    const n=2*ri(rnd,1,10); return {key:`half|${n}`,q:`Die Hälfte von ${n}`,a:n/2,input:'pad',vis:{type:'dots',groups:[n],e:'🟠'}};
  },
  // 2. Klasse
  placevalue:rnd=>{const t=ri(rnd,1,9), e=ri(rnd,0,9); return {key:null,q:'Welche Zahl ist das?',a:10*t+e,input:'pad',vis:{type:'tens',h:0,t,e}};},
  add100:rnd=>{
    const k=ri(rnd,0,2); let a,b;
    if(k===0){a=ri(rnd,11,89); b=ri(rnd,1,9);} else if(k===1){a=ri(rnd,11,69); b=10*ri(rnd,1,Math.floor((99-a)/10)||1);} else {a=ri(rnd,11,60); b=ri(rnd,11,99-a);}
    if(a+b>100) b=100-a;
    return {key:null,q:`${a} + ${b}`,a:a+b,input:'pad',vis:null};
  },
  sub100:rnd=>{
    const k=ri(rnd,0,2); let a,b;
    if(k===0){a=ri(rnd,21,99); b=ri(rnd,1,9);} else if(k===1){a=ri(rnd,30,99); b=10*ri(rnd,1,Math.floor(a/10)-1);} else {a=ri(rnd,40,99); b=ri(rnd,11,a-10);}
    return {key:null,q:`${a} − ${b}`,a:a-b,input:'pad',vis:null};
  },
  mul2510:rnd=>{const r=pickR(rnd,MATH_ROWS_EASY), n=ri(rnd,1,10); return {key:mulKey(n,r),q:`${n} · ${r}`,a:n*r,input:'pad',vis:{type:'array',rows:n,cols:r},help:true};},
  mul:rnd=>{const a=ri(rnd,2,10), b=ri(rnd,2,10); return {key:mulKey(a,b),q:`${a} · ${b}`,a:a*b,input:'pad',vis:{type:'array',rows:a,cols:b},help:true};},
  div:rnd=>{const a=ri(rnd,2,10), b=ri(rnd,1,10); return {key:`div|${a*b}:${a}`,q:`${a*b} : ${a}`,a:b,input:'pad',vis:null};},
  money:rnd=>{
    const vals=[1,2,5,10,20,50]; let parts=[], sum=0; const k=ri(rnd,2,5);
    for(let i=0;i<k;i++){const v=pickR(rnd,sum>40?[1,2,5,10]:vals); if(sum+v<=100){parts.push(v); sum+=v;}}
    parts.sort((x,y)=>y-x);
    return {key:null,q:'Wie viele Franken sind das?',a:sum,input:'pad',unit:'Fr.',vis:{type:'money',parts}};
  },
  clock:rnd=>{const h=ri(rnd,1,12), m=rnd()<.5?0:30; const a=clockText(h,m);
    const others=new Set([a]); while(others.size<4){others.add(clockText(ri(rnd,1,12),pickR(rnd,[0,30])));}
    return {key:null,q:'Wie spät ist es?',a,input:'choice',choices:shuffleR(rnd,[...others]),vis:{type:'clock',h,m}};},
  // 3. Klasse
  add1000:rnd=>{const k=ri(rnd,0,1); const a=k?100*ri(rnd,1,8):ri(rnd,101,899), b=k?100*ri(rnd,1,9-a/100):ri(rnd,11,999-a);
    return {key:null,q:`${a} + ${b}`,a:a+b,input:'pad',vis:null};},
  sub1000:rnd=>{const a=ri(rnd,200,999), b=rnd()<.4?100*ri(rnd,1,Math.floor(a/100)):ri(rnd,11,a-50);
    return {key:null,q:`${a} − ${b}`,a:a-b,input:'pad',vis:null};},
  mulx10:rnd=>{const a=ri(rnd,2,9), b=ri(rnd,2,9), z=pickR(rnd,[10,100]); const sw=rnd()<.5;
    const x=sw?a*z:a, y=sw?b:b*(z===100?1:10); return {key:null,q:`${x} · ${y}`,a:x*y,input:'pad',vis:null};},
  divrest:rnd=>{const d=ri(rnd,2,9), q=ri(rnd,1,9), r=ri(rnd,0,d-1), n=d*q+r; const a=`${q} Rest ${r}`;
    const set=new Set([a]); while(set.size<4){set.add(`${Math.max(0,q+ri(rnd,-1,1))} Rest ${ri(rnd,0,d-1)}`);}
    return {key:null,q:`${n} : ${d}`,a,input:'choice',choices:shuffleR(rnd,[...set]),vis:null};},
  length:rnd=>{const k=ri(rnd,0,2);
    if(k===0){const m=ri(rnd,1,9); return {key:null,q:`${m} m = ? cm`,a:m*100,input:'pad',unit:'cm',vis:{type:'ruler'}};}
    if(k===1){const m=ri(rnd,1,9); return {key:null,q:`${m*100} cm = ? m`,a:m,input:'pad',unit:'m',vis:{type:'ruler'}};}
    const km=ri(rnd,1,5); return {key:null,q:`${km} km = ? m`,a:km*1000,input:'pad',unit:'m',vis:{type:'ruler'}};},
  clock5:rnd=>{const h=ri(rnd,1,12), m=5*ri(rnd,0,11); const a=clockText(h,m);
    const set=new Set([a]); while(set.size<4){set.add(clockText(ri(rnd,1,12),5*ri(rnd,0,11)));}
    return {key:null,q:'Wie spät ist es?',a,input:'choice',choices:shuffleR(rnd,[...set]),vis:{type:'clock',h,m}};},
  numberline:rnd=>{const big=rnd()<.5, step=big?100:10, max=big?1000:100, v=step*ri(rnd,1,9)+(big?10*ri(rnd,0,9):ri(rnd,0,9));
    return {key:null,q:'Welche Zahl zeigt der Pfeil?',a:v,input:'pad',vis:{type:'line',max,step,v}};},
  word:rnd=>{const t=pickR(rnd,MATH_WORD_TASKS); return t(rnd);}
};
const MATH_SHAPES=[{id:'triangle',name:'Dreieck'},{id:'square',name:'Quadrat'},{id:'rect',name:'Rechteck'},
  {id:'circle',name:'Kreis'},{id:'pentagon',name:'Fünfeck'},{id:'hexagon',name:'Sechseck'}];
/* Sachaufgaben mit Schweizer Alltag */
const MATH_WORD_TASKS=[
  rnd=>{const a=ri(rnd,8,30), b=ri(rnd,2,a-2); return {key:null,q:`Lena hat ${a} Glacen. Sie verschenkt ${b}. Wie viele hat sie noch?`,a:a-b,input:'pad',vis:null};},
  rnd=>{const a=ri(rnd,3,9), b=ri(rnd,3,9); return {key:null,q:`In einem Zug hat es ${a} Wagen. In jedem Wagen sitzen ${b} Kinder. Wie viele Kinder sind es?`,a:a*b,input:'pad',vis:null};},
  rnd=>{const p=ri(rnd,2,6), n=ri(rnd,2,8); return {key:null,q:`Ein Gipfeli kostet ${p} Franken. Tim kauft ${n} Gipfeli. Wie viel muss er bezahlen?`,a:p*n,input:'pad',unit:'Fr.',vis:null};},
  rnd=>{const k=ri(rnd,2,6), e=k*ri(rnd,2,6); return {key:null,q:`${e} Äpfel werden auf ${k} Kinder verteilt. Wie viele bekommt jedes Kind?`,a:e/k,input:'pad',vis:null};},
  rnd=>{const a=ri(rnd,120,480), b=ri(rnd,50,300); return {key:null,q:`Auf dem Pausenplatz sind ${a} Kinder. Dann kommen ${b} dazu. Wie viele sind es jetzt?`,a:a+b,input:'pad',vis:null};},
  rnd=>{const s=ri(rnd,20,90), e=ri(rnd,5,s-5); return {key:null,q:`Mia hat ${s} Franken. Ein Buch kostet ${e} Franken. Wie viel bleibt ihr?`,a:s-e,input:'pad',unit:'Fr.',vis:null};}
];
/* Eine Aufgabe aus einem Wiederholungs-Schlüssel neu bauen (für «Heute üben» und schwache Rechnungen) */
function mathFromKey(key){
  let m;
  if((m=key.match(/^add\|(\d+)\+(\d+)$/))) {const a=+m[1],b=+m[2]; return {topic:a+b<=10?'add10':'add20',key,q:`${a} + ${b}`,a:a+b,input:'pad',vis:null};}
  if((m=key.match(/^sub\|(\d+)-(\d+)$/))) {const a=+m[1],b=+m[2]; return {topic:a<=10?'sub10':'sub20',key,q:`${a} − ${b}`,a:a-b,input:'pad',vis:null};}
  if((m=key.match(/^mul\|(\d+)x(\d+)$/))) {const a=+m[1],b=+m[2]; return {topic:'mul',key,q:`${a} · ${b}`,a:a*b,input:'pad',vis:{type:'array',rows:a,cols:b},help:true};}
  if((m=key.match(/^div\|(\d+):(\d+)$/))) {const n=+m[1],a=+m[2]; return {topic:'div',key,q:`${n} : ${a}`,a:n/a,input:'pad',vis:null};}
  if((m=key.match(/^dbl\|(\d+)$/))) return {topic:'double',key,q:`Das Doppelte von ${m[1]}`,a:2*m[1],input:'pad',vis:null};
  if((m=key.match(/^half\|(\d+)$/))) return {topic:'double',key,q:`Die Hälfte von ${m[1]}`,a:m[1]/2,input:'pad',vis:null};
  return null;
}
function mathTask(topic,rnd=Math.random){const t=MATH_GEN[topic](rnd); return {topic,...t};}
/* n Aufgaben aus den Themen. Verschieden heisst: anderer Text oder andere Lösung (bei Uhr, Geld, Formen … ist der Text
   immer gleich). Gibt es zu wenige verschiedene (6 Formen), kommen sie ein zweites Mal, aber nicht direkt nacheinander.
   start: schon gewählte Aufgaben, fits: nur Aufgaben, die passen */
const mathSig=t=>t.q+'|'+t.a;
function mathList(topics,n,start=[],fits=()=>true,rnd=Math.random){
  const out=[...start], used={};
  out.forEach(t=>{used[mathSig(t)]=1;});
  for(let max=1;out.length<n&&max<=n;max++)
    for(let miss=0;out.length<n&&miss<200;){
      const t=mathTask(pickR(rnd,topics),rnd), k=mathSig(t);
      if(!fits(t)||(used[k]||0)>=max){miss++; continue;}
      used[k]=(used[k]||0)+1; out.push(t); miss=0;
    }
  let list=shuffleR(rnd,out);
  const twice=l=>l.some((t,i)=>i&&mathSig(t)===mathSig(l[i-1]));
  for(let i=0;i<100&&twice(list);i++) list=shuffleR(rnd,out);
  return list;
}
/* Antwort prüfen: Zahlen als Zahl vergleichen, sonst als Text */
function mathCheck(task,value){
  if(typeof task.a==='number') return String(value).trim()!==''&&+value===task.a;
  return String(value)===String(task.a);
}

/* Englische Zahlwörter (für «Rechne auf Englisch»): Zahl → Wörter und gesprochenen Text → Zahl */
const EN_ONES=['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen'];
const EN_TENS=['','','twenty','thirty','forty','fifty','sixty','seventy','eighty','ninety'];
function numberWords(n){
  if(n<20) return EN_ONES[n];
  if(n<100) return EN_TENS[Math.floor(n/10)]+(n%10?'-'+EN_ONES[n%10]:'');
  if(n<1000) return EN_ONES[Math.floor(n/100)]+' hundred'+(n%100?' and '+numberWords(n%100):'');
  return 'one thousand';
}
function parseNumber(text){
  const t=String(text).toLowerCase().replace(/[,.!?]/g,' ').trim();
  const d=t.match(/-?\d+/); if(d) return +d[0];
  const SOUND={won:'one',to:'two',too:'two',for:'four',ate:'eight',tree:'three',free:'three'};
  const words=t.replace(/-/g,' ').split(/\s+/).map(w=>SOUND[w]||w);
  let total=0, cur=0, found=false;
  for(const w of words){
    const o=EN_ONES.indexOf(w), te=EN_TENS.indexOf(w);
    if(o>=0){cur+=o; found=true;}
    else if(te>=2){cur+=10*te; found=true;}
    else if(w==='hundred'){cur=(cur||1)*100; found=true;}
    else if(w==='thousand'){total+=(cur||1)*1000; cur=0; found=true;}
  }
  return found?total+cur:null;
}
