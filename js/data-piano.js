/* Klavier: Levels, Übungen, Lieder, Rhythmen, Akkorde.
   Lieder: Noten «C4:1» (Ton:Schläge, Viertel = 1), Pause «R:1». Nur gemeinfreie Melodien (Volks-, Kinder-, Weihnachtslieder).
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
  {id:'find',level:1,icon:'👆',name:'Tasten finden',sub:'Finde C, D, E, F, G, A und H'},
  {id:'high',level:1,icon:'↕️',name:'Hoch oder tief?',sub:'Welcher Ton ist höher?'},
  {id:'find2',level:2,icon:'⚫',name:'Schwarze Tasten',sub:'Finde Cis, Dis, Fis, Gis und B'},
  {id:'read',level:3,icon:'🎼',name:'Noten lesen',sub:'Note sehen, Taste drücken (C bis G)'},
  {id:'read2',level:3,icon:'📖',name:'Noten lesen 2',sub:'Alle Noten von C4 bis A5'},
  {id:'rhythm',level:4,icon:'🥁',name:'Rhythmus klopfen',sub:'Hören, dann im Takt tippen'},
  {id:'echo',level:5,icon:'🦜',name:'Nachspielen',sub:'Hör zu und spiel die Töne nach'},
  {id:'chord',level:5,icon:'🎶',name:'Akkorde',sub:'Drei Tasten gleichzeitig'}
];
const SONGS=[
  {id:'entchen',level:2,title:'Alle meine Entchen',icon:'🦆',tempo:100,beats:4,
   notes:'C4 D4 E4 F4 G4:2 G4:2 A4 A4 A4 A4 G4:4 A4 A4 A4 A4 G4:4 F4 F4 F4 F4 E4:2 E4:2 D4 D4 D4 D4 C4:4'},
  {id:'haenschen',level:2,title:'Hänschen klein',icon:'🎒',tempo:100,beats:4,
   notes:'G4 E4 E4:2 F4 D4 D4:2 C4 D4 E4 F4 G4 G4 G4:2 G4 E4 E4:2 F4 D4 D4:2 C4 E4 G4 G4 C4:4'},
  {id:'twinkle',level:2,title:'Twinkle, Twinkle, Little Star',icon:'⭐',tempo:100,beats:4,
   notes:'C4 C4 G4 G4 A4 A4 G4:2 F4 F4 E4 E4 D4 D4 C4:2 G4 G4 F4 F4 E4 E4 D4:2 G4 G4 F4 F4 E4 E4 D4:2 C4 C4 G4 G4 A4 A4 G4:2 F4 F4 E4 E4 D4 D4 C4:2'},
  {id:'ode',level:3,title:'Ode an die Freude',icon:'🎻',tempo:100,beats:4,
   notes:'E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 E4:1.5 D4:0.5 D4:2 E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 D4:1.5 C4:0.5 C4:2'},
  {id:'jingle',level:3,xmas:true,title:'Jingle Bells',icon:'🔔',tempo:120,beats:4,
   notes:'E4 E4 E4:2 E4 E4 E4:2 E4 G4 C4:1.5 D4:0.5 E4:4 F4 F4 F4:1.5 F4:0.5 F4 E4 E4 E4:0.5 E4:0.5 E4 D4 D4 E4 D4:2 G4:2 E4 E4 E4:2 E4 E4 E4:2 E4 G4 C4:1.5 D4:0.5 E4:4 F4 F4 F4 F4 F4 E4 E4 E4:0.5 E4:0.5 G4 G4 F4 D4 C4:4'},
  {id:'wewish',level:4,xmas:true,title:'We Wish You a Merry Christmas',icon:'🎁',tempo:110,beats:3,
   notes:'G4 C5 C5:0.5 D5:0.5 C5:0.5 B4:0.5 A4 A4 A4 D5 D5:0.5 E5:0.5 D5:0.5 C5:0.5 B4 G4 G4 E5 E5:0.5 F5:0.5 E5:0.5 D5:0.5 C5 A4 G4:0.5 G4:0.5 A4 D5 B4 C5:2'},
  {id:'joy',level:4,xmas:true,title:'Joy to the World',icon:'🌟',tempo:90,beats:4,
   notes:'C5 B4:0.75 A4:0.25 G4:1.5 F4:0.5 E4 D4 C4:1.5 G4:0.5 A4:1.5 A4:0.5 B4:1.5 B4:0.5 C5:3'},
  {id:'stille',level:4,xmas:true,title:'Stille Nacht',icon:'🌙',tempo:80,beats:3,
   notes:'G4:1.5 A4:0.5 G4 E4:3 G4:1.5 A4:0.5 G4 E4:3 D5:2 D5 B4:3 C5:2 C5 G4:3 A4:2 A4 C5:1.5 B4:0.5 A4 G4:1.5 A4:0.5 G4 E4:3 A4:2 A4 C5:1.5 B4:0.5 A4 G4:1.5 A4:0.5 G4 E4:3 D5:2 D5 F5:1.5 D5:0.5 B4 C5:3 E5:3 C5 G4 E4 G4:1.5 F4:0.5 D4 C4:3'},
  {id:'deck',level:5,xmas:true,title:'Deck the Halls',icon:'🎄',tempo:110,beats:4,
   notes:'C5:1.5 Bb4:0.5 A4 G4 F4 G4 A4 F4 G4:0.5 A4:0.5 Bb4:0.5 G4:0.5 A4:1.5 G4:0.5 F4 E4 F4:2 C5:1.5 Bb4:0.5 A4 G4 F4 G4 A4 F4 G4:0.5 A4:0.5 Bb4:0.5 G4:0.5 A4:1.5 G4:0.5 F4 E4 F4:2'}
];
/* Rhythmen im 4/4-Takt: Notenlängen in Schlägen (Viertel = 1) */
const RHYTHMS=[[1,1,1,1],[2,2],[1,1,2],[2,1,1],[4],[1,0.5,0.5,1,1],[0.5,0.5,1,0.5,0.5,1],[1,1,0.5,0.5,1],[2,0.5,0.5,1],[1,2,1]];
const CHORDS=[
  {name:'C-Dur',notes:['C4','E4','G4']},{name:'F-Dur',notes:['F4','A4','C5']},{name:'G-Dur',notes:['G4','B4','D5']},
  {name:'a-Moll',notes:['A4','C5','E5']},{name:'D-Dur',notes:['D4','F#4','A4']}
];
/* Klavierklang: Salamander Grand Piano von Alexander Holm, CC BY 3.0 (Dateien in audio/piano/) */
const PIANO_SAMPLES=['C4','Ds4','Fs4','A4','C5','Ds5','Fs5','A5','C6'];
