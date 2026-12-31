/* Klavier: Übungen, Lieder mit beiden Händen, Rhythmen, Akkorde.
   Lieder: notes = rechte Hand, «C4/1:2» (Ton/Finger:Schläge, Viertel = 1, 1 = Daumen; ohne Angabe gilt bei gleichem Ton der Finger davor), Pause «R:1». up = Auftakt, key = Tonart (sonst C).
   ch = Akkorde pro Takt («C-G» = zwei im Takt): daraus macht lied() die linke Hand (l) und, wenn sie schwieriger ist, eine einfache Fassung mit Grundtönen (e). Nur gemeinfreie Melodien.
   Bestehende ids nicht ändern: daran hängen Ergebnisse und Wiederholung. */
/* Übungen: route = Seite in js/piano.js */
const PIANO_ACTS=[
  {id:'free',level:1,icon:'🎹',name:'Frei spielen',sub:'Probier alle Tasten aus und nimm dein Lied auf'},
  {id:'learn',level:1,icon:'🌱',name:'Tasten kennenlernen',sub:'Schritt für Schritt: welche Taste ist welcher Ton?'},
  {id:'find',level:1,icon:'👆',name:'Tasten finden',sub:'Zuerst C, D, E, dann immer mehr'},
  {id:'high',level:1,icon:'↕️',name:'Hoch oder tief?',sub:'Welcher Ton ist höher?'},
  {id:'find2',level:2,icon:'⚫',name:'Schwarze Tasten',sub:'Finde Cis, Dis, Fis, Gis und B'},
  {id:'name',level:3,icon:'🔤',name:'Noten benennen',sub:'Welche Note ist das? C, D, E, F oder G'},
  {id:'read',level:3,icon:'🎼',name:'Note → Taste',sub:'Note sehen, Taste drücken (C bis G)'},
  {id:'read2',level:3,icon:'📖',name:'Note → Taste 2',sub:'Alle Noten von C4 bis A5'},
  {id:'readb',level:3,icon:'🫲',name:'Bassschlüssel',sub:'Noten für die linke Hand (C3 bis C4)'},
  {id:'rhythm',level:4,icon:'🥁',name:'Rhythmus klopfen',sub:'Hören, dann im Takt tippen'},
  {id:'echo',level:5,icon:'🦜',name:'Nachspielen',sub:'Hör zu und spiel die Töne nach'},
  {id:'chord',level:5,icon:'🎶',name:'Akkorde',sub:'Drei Tasten gleichzeitig'}
];
/* Linke Hand aus Akkorden: Lagen, in denen die Hand fast stehen bleibt: [Bass, Mitte, oben] mit Fingern, root = Grundton allein */
const LH_ROOT={C:'C3/5',Dm:'D3/4',D:'D3/4',Em:'E3/3',F:'F3/2',G:'G3/1',Am:'A3/1',Bb:'Bb2/5'};
const LH_POS={
  C:{C:['C3/5','E3/3','G3/1'],F:['C3/5','F3/2','A3/1'],G:['B2/5','F3/2','G3/1'],Dm:['D3/5','F3/3','A3/1'],Am:['C3/5','E3/3','A3/1'],D:['D3/5','F#3/3','A3/1']},
  G:{G:['D3/5','G3/2','B3/1'],C:['E3/5','G3/3','C4/1'],D:['D3/5','F#3/3','C4/1']},
  F:{F:['C3/5','F3/2','A3/1'],C:['C3/5','E3/3','Bb3/1'],Bb:['D3/5','F3/3','Bb3/1'],Dm:['D3/5','F3/3','A3/1']},
  Am:{Am:['A2/5','E3/2','A3/1'],F:['A2/5','F3/2','A3/1'],C:['C3/5','E3/3','G3/1']}};
/* pat: grund = Grundton, quint = Bass und oberster Ton zusammen, puls = dasselbe zweimal, wechsel = nacheinander, oom = Bass und Griff im Wechsel, brech = Ton für Ton.
   Der letzte Akkord klingt immer aus. */
function lhPart(ch,pat,beats=4,key='C',up=0){
  const T=LH_POS[key]||LH_POS.C, both=(a,b)=>{const [x,f]=a.split('/'), [y,g]=b.split('/'); return `${x}+${y}/${f}${g}`;};
  const list=ch.split(' ').flatMap(b=>b.split('-').map((c,i,a)=>[c,beats/a.length]));
  return (up?`R:${up} `:'')+list.map(([c,d],i)=>{
    if(pat==='grund') return `${LH_ROOT[c]}:${d}`;
    const [b,m,t]=T[c];
    if(pat==='quint'||i===list.length-1) return `${both(b,t)}:${d}`;
    if(pat==='puls') return `${both(b,t)}:${d/2} ${both(b,t)}:${d/2}`;
    if(pat==='wechsel') return `${b}:${d/2} ${t}:${d/2}`;
    if(pat==='oom') return Array.from({length:d},(x,k)=>(d===3?k:k%2)?both(m,t):b).join(' ');
    return [b,m,t,m].slice(0,d).join(' ');
  }).join(' ');
}
const lied=(s,pat)=>({...s,l:s.l||lhPart(s.ch,pat,s.beats,s.key,s.up),...(pat==='grund'?{}:{e:s.e||lhPart(s.ch,'grund',s.beats,s.key,s.up)})});
/* Reihenfolge = Schwierigkeit */
const SONGS=[
  lied({id:'buns',title:'Hot Cross Buns',icon:'🥐',tempo:96,beats:4,style:'marsch',ch:'C C C-G C',
   notes:'E4/3 D4/2 C4/1:2 E4/3 D4/2 C4/1:2 C4:0.5 C4:0.5 C4:0.5 C4:0.5 D4/2:0.5 D4:0.5 D4:0.5 D4:0.5 E4/3 D4/2 C4/1:2'},'grund'),
  lied({id:'mary',title:'Mary Had a Little Lamb',icon:'🐑',tempo:104,beats:4,ch:'C C G C C C G C',
   notes:'E4/3 D4/2 C4/1 D4/2 E4/3 E4 E4:2 D4/2 D4 D4:2 E4/3 G4/5 G4:2 E4/3 D4/2 C4/1 D4/2 E4/3 E4 E4 E4 D4/2 D4 E4/3 D4/2 C4/1:4'},'grund'),
  lied({id:'entchen',title:'Alle meine Entchen',icon:'🦆',tempo:100,beats:4,ch:'C C F C F C G C G C',
   notes:'C4/1 D4/2 E4/3 F4/4 G4/5:2 G4:2 A4/5 A4 A4 A4 G4/5:4 A4/5 A4 A4 A4 G4/5:4 F4/4 F4 F4 F4 E4/3:2 E4:2 D4/2 D4 D4 D4 C4/1:4'},'grund'),
  lied({id:'haenschen',title:'Hänschen klein',icon:'🎒',tempo:100,beats:4,style:'marsch',ch:'C G C C C G C-G C G G C C C G C-G C',
   notes:'G4/5 E4/3 E4:2 F4/4 D4/2 D4:2 C4/1 D4/2 E4/3 F4/4 G4/5 G4 G4:2 G4 E4/3 E4:2 F4/4 D4/2 D4:2 C4/1 E4/3 G4/5 G4 C4/1:4 D4/2 D4 D4 D4 D4 E4/3 F4/4:2 E4/3 E4 E4 E4 E4 F4/4 G4/5:2 G4 E4/3 E4:2 F4/4 D4/2 D4:2 C4/1 E4/3 G4/5 G4 C4/1:4'},'grund'),
  lied({id:'summ',title:'Summ, summ, summ',icon:'🐝',tempo:84,beats:4,ch:'C G-C C-G C-G C G-C',
   notes:'G4/5 F4/4 E4/3:2 D4/2:0.5 E4/3:0.5 F4/4:0.5 D4/2:0.5 C4/1:2 E4/3:0.5 F4/4:0.5 G4/5:0.5 E4/3:0.5 D4/2:0.5 E4/3:0.5 F4/4:0.5 D4/2:0.5 E4/3:0.5 F4/4:0.5 G4/5:0.5 E4/3:0.5 D4/2:0.5 E4/3:0.5 F4/4:0.5 D4/2:0.5 G4/5 F4/4 E4/3:2 D4/2:0.5 E4/3:0.5 F4/4:0.5 D4/2:0.5 C4/1:2'},'grund'),
  lied({id:'ode',title:'Ode an die Freude',sub:'Beethoven, das Thema',icon:'🎻',tempo:100,beats:4,style:'marsch',ch:'C G C C-G C G C G-C',
   notes:'E4/3 E4 F4/4 G4/5 G4 F4/4 E4/3 D4/2 C4/1 C4 D4/2 E4/3 E4:1.5 D4/2:0.5 D4:2 E4/3 E4 F4/4 G4/5 G4 F4/4 E4/3 D4/2 C4/1 C4 D4/2 E4/3 D4/2:1.5 C4/1:0.5 C4:2'},'grund'),
  lied({id:'twinkle',title:'Twinkle, Twinkle, Little Star',icon:'⭐',tempo:100,beats:4,ch:'C F-C G-C G-C C-G C-G C-G C-G C F-C G-C G-C',
   notes:'C4/1 C4 G4/5 G4 A4/5 A4 G4/5:2 F4/4 F4 E4/3 E4 D4/2 D4 C4/1:2 G4/5 G4 F4/4 F4 E4/3 E4 D4/2:2 G4/5 G4 F4/4 F4 E4/3 E4 D4/2:2 C4/1 C4 G4/5 G4 A4/5 A4 G4/5:2 F4/4 F4 E4/3 E4 D4/2 D4 C4/1:2'},'grund'),
  lied({id:'mond',title:'Der Mond ist aufgegangen',icon:'🌛',tempo:80,beats:4,up:1,style:'ballade',ch:'G-C G-C C-F F-C C G G-C G-C C-F F-C C G-C',
   notes:'C4/1 D4/2 C4/1 F4/4 E4/3 D4/2:2 C4/1 E4/2 E4 E4 A4/5 G4/4 F4/3:2 E4/2 E4 E4/3 E4 F4/4 E4/3 D4/2:3 C4/1 D4/2 C4/1 F4/4 E4/3 D4/2:2 C4/1 E4/2 E4 E4 A4/5 G4/4 F4/3:2 E4/2 E4 E4/3 E4 F4/4 E4/3 D4/2 D4 C4/1:2'},'grund'),
  lied({id:'london',title:'London Bridge',icon:'🌉',tempo:108,beats:4,style:'marsch',ch:'C C G C C C G C',
   notes:'G4/4:1.5 A4/5:0.5 G4/4 F4/3 E4/2 F4/3 G4/4:2 D4/1 E4/2 F4/3:2 E4/2 F4/3 G4/4:2 G4:1.5 A4/5:0.5 G4/4 F4/3 E4/2 F4/3 G4/4:2 D4/1:2 G4/4:2 E4/3 C4/1:3'},'wechsel'),
  lied({id:'kuckuck',title:"Kuckuck, Kuckuck, ruft's aus dem Wald",icon:'🐦',tempo:120,beats:3,ch:'C C G C G G C C C C G C',
   notes:'G4/5 E4/3 R G4/5 E4/3 R D4/2 C4/1 D4/2 C4/1:2 R D4/2 D4 E4/3 F4/4:2 D4/2 E4/3 E4 F4/4 G4/5:2 E4/3 G4/5:2 E4/3 G4/5:2 E4/3 F4/4 E4/3 D4/2 C4/1:2 R'},'quint'),
  lied({id:'esel',title:'Der Kuckuck und der Esel',icon:'🫏',tempo:120,beats:4,up:1,style:'marsch',ch:'C G G C C G G C C C C-G C',
   notes:'G4/5 E4/3 G4/5 E4/3 G4/5 F4/4 F4 R F4/4 D4/2 F4/4 D4/2 F4/4 E4/3:2 R G4/5:0.5 F4/4:0.5 E4/3 E4 E4 E4 F4/4 F4 R F4/4:0.5 E4/3:0.5 D4/2 D4 D4 D4 E4/3 E4 R C4/1 C4 D4/2 E4/3 F4/4 G4/5:1.5 A4/5:0.5 G4/5 F4/4 E4/3 E4 D4/2 D4 C4/1:3 R'},'wechsel'),
  lied({id:'row',title:'Row, Row, Row Your Boat',icon:'🚣',tempo:150,beats:3,ch:'C C C C C C C C C C C C G G C C',
   notes:'C4/1:3 C4:3 C4:2 D4/2 E4/3:3 E4:2 D4/2 E4/3:2 F4/4 G4/5:3 R:3 C5/5 C5 C5 G4/3 G4 G4 E4/2 E4 E4 C4/1 C4 C4 G4/5:2 F4/4 E4/3:2 D4/2 C4/1:3 R:3'},'quint'),
  lied({id:'clair',title:'Au clair de la lune',icon:'🕯️',tempo:100,beats:4,style:'ballade',ch:'C C-G C-G C C C-G C-G C G Dm Dm-G G C C-G C-G C',
   notes:'C5/3 C5 C5 D5/4 E5/5:2 D5/4:2 C5/3 E5/5 D5/4 D5 C5/3:4 C5/3 C5 C5 D5/4 E5/5:2 D5/4:2 C5/3 E5/5 D5/4 D5 C5/3:4 D5/4 D5 D5 D5 A4/1:2 A4:2 D5/4 C5/3 B4/2 A4/1 G4/1:4 C5/3 C5 C5 D5/4 E5/5:2 D5/4:2 C5/3 E5/5 D5/4 D5 C5/3:4'},'quint'),
  lied({id:'jakob',title:'Bruder Jakob',icon:'🔔',tempo:108,beats:4,key:'G',
   l:Array(8).fill('G3/1:2 D3/5:2').join(' '),e:Array(8).fill('G3/1:4').join(' '),ch:'G G G G G G G G',
   notes:'G4/1 A4/2 B4/3 G4/1 G4/1 A4/2 B4/3 G4/1 B4/3 C5/4 D5/5:2 B4/3 C5/4 D5/5:2 D5/4:0.5 E5/5:0.5 D5/4:0.5 C5/3:0.5 B4/2 G4/1 D5/4:0.5 E5/5:0.5 D5/4:0.5 C5/3:0.5 B4/2 G4/1 G4/3 D4/1 G4/3:2 G4 D4/1 G4/3:2'},'glocke'),
  lied({id:'mac',title:'Old MacDonald',icon:'🚜',tempo:112,beats:4,key:'G',style:'marsch',ch:'G C-G G-D G G C-G G-D G G G G G G C-G G-D G',
   notes:'G4/3 G4 G4 D4/1 E4/2 E4 D4/1:2 B4/5 B4 A4/4 A4 G4/3:3 D4/1 G4/3 G4 G4 D4/1 E4/2 E4 D4/1:2 B4/5 B4 A4/4 A4 G4/3:3 D4/1:0.5 D4:0.5 G4/3 G4 G4 D4/1:0.5 D4:0.5 G4/3 G4 G4:2 G4:0.5 G4:0.5 G4 G4:0.5 G4:0.5 G4 G4:0.5 G4:0.5 G4:0.5 G4:0.5 G4 G4 G4/3 G4 G4 D4/1 E4/2 E4 D4/1:2 B4/5 B4 A4/4 A4 G4/3:4'},'oom'),
  lied({id:'voegel',title:'Alle Vögel sind schon da',icon:'🐤',tempo:112,beats:4,style:'marsch',ch:'C F-C F-C G-C C-F C-G C-F C-G C F-C F-C G-C',
   notes:'C4/1:1.5 E4/2:0.5 G4/3 C5/5 A4/4 C5/5:0.5 A4/4:0.5 G4/3:2 F4/2:1.5 G4/3:0.5 E4/2 C4/1 D4/2:2 C4/1:2 G4/5 G4 F4/4 F4 E4/3 G4/5:0.5 E4/3:0.5 D4/2:2 G4/5 G4 F4/4 F4 E4/3 G4/5:0.5 E4/3:0.5 D4/2:2 C4/1:1.5 E4/2:0.5 G4/3 C5/5 A4/4 C5/5:0.5 A4/4:0.5 G4/3:2 F4/2:1.5 G4/3:0.5 E4/2 C4/1 D4/2:2 C4/1:2'},'oom'),
  lied({id:'susanna',title:'Oh! Susanna',icon:'🪕',tempo:120,beats:4,up:1,style:'marsch',ch:'C C C G C C C-G C F F C G C C C-G C',
   notes:'C4/1:0.5 D4/2:0.5 E4/3 G4/4 G4:1.5 A4/5:0.5 G4/4 E4/3 C4/1:1.5 D4/2:0.5 E4/3 E4 D4/2 C4/1 D4/2:3 C4/1:0.5 D4/2:0.5 E4/3 G4/4 G4:1.5 A4/5:0.5 G4/4 E4/3 C4/1:1.5 D4/2:0.5 E4/3 E4 D4/2 D4 C4/1:4 F4/3:2 F4:2 A4/5 A4:2 A4 G4/4 G4 E4/3 C4/1 D4/2:3 C4/1:0.5 D4/2:0.5 E4/3 G4/4 G4:1.5 A4/5:0.5 G4/4 E4/3 C4/1:1.5 D4/2:0.5 E4/3 E4 D4/2 D4 C4/1:4'},'oom'),
  lied({id:'sailor',title:'Drunken Sailor',icon:'🏴‍☠️',tempo:112,beats:4,key:'Dm',style:'marsch',ch:'Dm Dm C C Dm Dm C Dm',
   notes:'A4/5 A4:0.5 A4:0.5 A4 A4:0.5 A4:0.5 A4 D4/1 F4/3 A4/5 G4/5 G4:0.5 G4:0.5 G4 G4:0.5 G4:0.5 G4 C4/1 E4/3 G4/5 A4/5 A4:0.5 A4:0.5 A4 A4:0.5 A4:0.5 A4/1 B4/2 C5/3 D5/5 C5/4 A4/3 G4/2 E4/1 D4/1:2 D4:2'},'puls'),
  lied({id:'berg',title:'In der Halle des Bergkönigs',icon:'🧌',tempo:100,beats:4,key:'Am',style:'marsch',
   l:Array(2).fill('A2/5 E3/1 A2/5 E3/1 '.repeat(3)+'C3/5 G3/1 C3/5 G3/1').join(' ')+' A2+E3/51:4',e:Array(2).fill('A2/5:4 A2:4 A2:4 C3/5:4').join(' ')+' A2/5:4',ch:'Am Am Am C Am Am Am C Am',
   notes:'A4/1:0.5 B4/2:0.5 C5/3:0.5 D5/4:0.5 E5/5:0.5 C5/3:0.5 E5/5 D#5/4:0.5 B4/1:0.5 D#5/4 D5/4:0.5 Bb4/1:0.5 D5/4 A4/1:0.5 B4/2:0.5 C5/3:0.5 D5/1:0.5 E5/2:0.5 C5/1:0.5 E5/2:0.5 A5/5:0.5 G5/4:0.5 E5/2:0.5 C5/1:0.5 E5/2:0.5 G5/4:2 A4/1:0.5 B4/2:0.5 C5/3:0.5 D5/4:0.5 E5/5:0.5 C5/3:0.5 E5/5 D#5/4:0.5 B4/1:0.5 D#5/4 D5/4:0.5 Bb4/1:0.5 D5/4 A4/1:0.5 B4/2:0.5 C5/3:0.5 D5/1:0.5 E5/2:0.5 C5/1:0.5 E5/2:0.5 A5/5:0.5 G5/4:0.5 E5/2:0.5 C5/1:0.5 E5/2:0.5 G5/4:2 A4/1:4'},'berg')
];
/* Früher vorhandene Lieder: nur noch für alte Einträge in der Fehler-Auswertung */
const GONE_SONGS={jingle:'Jingle Bells',wewish:'We Wish You a Merry Christmas',joy:'Joy to the World',stille:'Stille Nacht',stille2:'Stille Nacht',deck:'Deck the Halls'};
/* Rhythmen im 4/4-Takt: Notenlängen in Schlägen (Viertel = 1) */
const RHYTHMS=[[1,1,1,1],[2,2],[1,1,2],[2,1,1],[4],[1,0.5,0.5,1,1],[0.5,0.5,1,0.5,0.5,1],[1,1,0.5,0.5,1],[2,0.5,0.5,1],[1,2,1]];
const CHORDS=[
  // alle in Grundstellung: rechte Hand, Finger 1, 3 und 5
  {name:'C-Dur',notes:['C4','E4','G4']},{name:'F-Dur',notes:['F4','A4','C5']},{name:'G-Dur',notes:['G4','B4','D5']},
  {name:'a-Moll',notes:['A4','C5','E5']},{name:'D-Dur',notes:['D4','F#4','A4']}
];
/* Klavierklang: Salamander Grand Piano von Alexander Holm, CC BY 3.0 (Dateien in audio/piano/) */
const PIANO_SAMPLES=['C4','Ds4','Fs4','A4','C5','Ds5','Fs5','A5','C6'];

/* Merkhilfen für kleine Lernschritte: wo liegt die Taste, wo steht die Note? */
const KEY_TIPS={C:'C wohnt links von den zwei schwarzen Tasten.',D:'D steckt zwischen den zwei schwarzen Tasten.',
  E:'E ist rechts von den zwei schwarzen Tasten.',F:'F ist links von den drei schwarzen Tasten.',
  G:'G kommt nach F, wie im Alphabet: C D E F G.',A:'A kommt nach G.',H:'H ist die letzte weisse Taste vor dem nächsten C.',
  Cis:'Cis ist die linke der zwei schwarzen Tasten.',Dis:'Dis ist die rechte der zwei schwarzen Tasten.',
  Fis:'Fis ist die erste der drei schwarzen Tasten.',Gis:'Gis ist die mittlere der drei schwarzen Tasten.',B:'B ist die letzte der drei schwarzen Tasten.'};
const NOTE_TIPS={60:'C hängt unter den Linien an einer eigenen kleinen Linie.',62:'D sitzt direkt unter der untersten Linie.',
  64:'E liegt auf der untersten Linie.',65:'F liegt im untersten Zwischenraum.',67:'G liegt auf der zweiten Linie, dort ringelt sich der Notenschlüssel.',
  69:'A liegt im zweiten Zwischenraum.',71:'H liegt auf der mittleren Linie.',72:'Das hohe C liegt im dritten Zwischenraum.'};
/* Tasten kennenlernen: Reihenfolge der weissen Tasten */
const LEARN_KEYS=[60,62,64,65,67,69,71];
