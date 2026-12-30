/* Klavier: Levels, Übungen, Lieder, Rhythmen, Akkorde.
   Lieder: Noten «C4/1:2» (Ton/Finger:Schläge, Viertel = 1; rechte Hand, 1 = Daumen; ohne Angabe gilt bei gleichem Ton der Finger davor), Pause «R:1». up = Auftakt, key = Tonart für die Band (sonst C). Nur gemeinfreie Melodien (Volks-, Kinder-, Weihnachtslieder).
   Bestehende ids nicht ändern: daran hängen Ergebnisse und Wiederholung. */
const PIANO_LEVELS=[
  {n:1,icon:'🎹',name:'Klavier 1',sub:'Tasten kennen'},
  {n:2,icon:'💡',name:'Klavier 2',sub:'Erste Lieder'},
  {n:3,icon:'🎼',name:'Klavier 3',sub:'Noten lesen'},
  {n:4,icon:'🥁',name:'Klavier 4',sub:'Rhythmus'},
  {n:5,icon:'🌟',name:'Klavier 5',sub:'Gehör und Akkorde'}
];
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
const SONGS=[
  {id:'entchen',level:2,title:'Alle meine Entchen',icon:'🦆',tempo:100,beats:4,
   notes:'C4/1 D4/2 E4/3 F4/4 G4/5:2 G4:2 A4/5 A4 A4 A4 G4/5:4 A4/5 A4 A4 A4 G4/5:4 F4/4 F4 F4 F4 E4/3:2 E4:2 D4/2 D4 D4 D4 C4/1:4'},
  {id:'haenschen',level:2,title:'Hänschen klein',icon:'🎒',tempo:100,beats:4,
   notes:'G4/5 E4/3 E4:2 F4/4 D4/2 D4:2 C4/1 D4/2 E4/3 F4/4 G4/5 G4 G4:2 G4 E4/3 E4:2 F4/4 D4/2 D4:2 C4/1 E4/3 G4/5 G4 C4/1:4'},
  {id:'twinkle',level:2,title:'Twinkle, Twinkle, Little Star',icon:'⭐',tempo:100,beats:4,
   notes:'C4/1 C4 G4/5 G4 A4/5 A4 G4/5:2 F4/4 F4 E4/3 E4 D4/2 D4 C4/1:2 G4/5 G4 F4/4 F4 E4/3 E4 D4/2:2 G4/5 G4 F4/4 F4 E4/3 E4 D4/2:2 C4/1 C4 G4/5 G4 A4/5 A4 G4/5:2 F4/4 F4 E4/3 E4 D4/2 D4 C4/1:2'},
  {id:'ode',level:3,title:'Ode an die Freude',icon:'🎻',tempo:100,beats:4,
   notes:'E4/3 E4 F4/4 G4/5 G4 F4/4 E4/3 D4/2 C4/1 C4 D4/2 E4/3 E4:1.5 D4/2:0.5 D4:2 E4/3 E4 F4/4 G4/5 G4 F4/4 E4/3 D4/2 C4/1 C4 D4/2 E4/3 D4/2:1.5 C4/1:0.5 C4:2'},
  {id:'jingle',level:3,xmas:true,title:'Jingle Bells',icon:'🔔',tempo:120,beats:4,
   notes:'E4/3 E4 E4:2 E4 E4 E4:2 E4 G4/5 C4/1:1.5 D4/2:0.5 E4/3:4 F4/4 F4 F4:1.5 F4:0.5 F4 E4/3 E4 E4:0.5 E4:0.5 E4 D4/2 D4 E4/3 D4/2:2 G4/5:2 E4/3 E4 E4:2 E4 E4 E4:2 E4 G4/5 C4/1:1.5 D4/2:0.5 E4/3:4 F4/4 F4 F4 F4 F4 E4/3 E4 E4:0.5 E4:0.5 G4/5 G4 F4/4 D4/2 C4/1:4'},
  {id:'wewish',level:4,xmas:true,title:'We Wish You a Merry Christmas',icon:'🎁',tempo:110,beats:3,up:1,
   notes:'G4/1 C5/4 C5:0.5 D5/5:0.5 C5/4:0.5 B4/3:0.5 A4/2 A4 A4 D5/4 D5:0.5 E5/5:0.5 D5/4:0.5 C5/3:0.5 B4/2 G4/1 G4 E5/4 E5:0.5 F5/5:0.5 E5/4:0.5 D5/3:0.5 C5/2 A4/1 G4/1:0.5 G4:0.5 A4/2 D5/5 B4/3 C5/4:2'},
  {id:'joy',level:4,xmas:true,title:'Joy to the World',icon:'🌟',tempo:90,beats:4,
   notes:'C5/5 B4/4:0.75 A4/3:0.25 G4/2:1.5 F4/1:0.5 E4/3 D4/2 C4/1:1.5 G4/2:0.5 A4/3:1.5 A4:0.5 B4/4:1.5 B4:0.5 C5/5:3'},
  {id:'stille',level:4,xmas:true,title:'Stille Nacht',icon:'🌙',tempo:80,beats:3,
   notes:'G4/3:1.5 A4/4:0.5 G4/3 E4/1:3 G4/3:1.5 A4/4:0.5 G4/3 E4/1:3 D5/5:2 D5 B4/3:3 C5/4:2 C5 G4/1:3 A4/3:2 A4 C5/5:1.5 B4/4:0.5 A4/3 G4/2:1.5 A4/3:0.5 G4/2 E4/1:3 A4/3:2 A4 C5/5:1.5 B4/4:0.5 A4/3 G4/2:1.5 A4/3:0.5 G4/2 E4/1:3 D5/3:2 D5 F5/5:1.5 D5/3:0.5 B4/1 C5/2:3 E5/4:3 C5/5 G4/3 E4/1 G4/5:1.5 F4/4:0.5 D4/2 C4/1:3'},
  {id:'deck',level:5,xmas:true,title:'Deck the Halls',icon:'🎄',tempo:110,beats:4,key:'F',
   notes:'C5/5:1.5 Bb4/4:0.5 A4/3 G4/2 F4/1 G4/2 A4/3 F4/1 G4/3:0.5 A4/4:0.5 Bb4/5:0.5 G4/3:0.5 A4/4:1.5 G4/3:0.5 F4/2 E4/1 F4/2:2 C5/5:1.5 Bb4/4:0.5 A4/3 G4/2 F4/1 G4/2 A4/3 F4/1 G4/3:0.5 A4/4:0.5 Bb4/5:0.5 G4/3:0.5 A4/4:1.5 G4/3:0.5 F4/2 E4/1 F4/2:2'}
];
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
