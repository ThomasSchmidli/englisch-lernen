/* Mathe: Levels (Schulklassen) und Themen. Die Aufgaben selbst erzeugt js/mathgen.js.
   Bestehende ids nicht ändern: daran hängen Ergebnisse und Wiederholung. */
const MATH_LEVELS=[
  {n:1,icon:'🐣',name:'1. Klasse',sub:'Zahlen bis 20'},
  {n:2,icon:'🐥',name:'2. Klasse',sub:'Zahlen bis 100 und Einmaleins'},
  {n:3,icon:'🦅',name:'3. Klasse',sub:'Zahlen bis 1000'}
];
const MATH_TOPICS=[
  {id:'count',level:1,icon:'🔢',name:'Zählen',sub:'Wie viele sind es?'},
  {id:'add10',level:1,icon:'➕',name:'Plus bis 10',sub:'3 + 4'},
  {id:'sub10',level:1,icon:'➖',name:'Minus bis 10',sub:'8 − 3'},
  {id:'compare20',level:1,icon:'⚖️',name:'Vergleichen',sub:'Grösser, kleiner, gleich'},
  {id:'add20',level:1,icon:'🔟',name:'Plus bis 20',sub:'8 + 7'},
  {id:'sub20',level:1,icon:'🔻',name:'Minus bis 20',sub:'15 − 8'},
  {id:'double',level:1,icon:'👯',name:'Verdoppeln und Halbieren',sub:'Das Doppelte von 6'},
  {id:'shapes',level:1,icon:'🔺',name:'Formen',sub:'Dreieck, Kreis, Quadrat …'},
  {id:'placevalue',level:2,icon:'🧱',name:'Zehner und Einer',sub:'Welche Zahl ist das?'},
  {id:'add100',level:2,icon:'➕',name:'Plus bis 100',sub:'47 + 25'},
  {id:'sub100',level:2,icon:'➖',name:'Minus bis 100',sub:'83 − 36'},
  {id:'mul2510',level:2,icon:'✖️',name:'Einmaleins 2, 5, 10',sub:'Die leichten Reihen'},
  {id:'mul',level:2,icon:'🧮',name:'Ganzes Einmaleins',sub:'Alle Reihen bis 10 · 10'},
  {id:'div',level:2,icon:'➗',name:'Teilen',sub:'24 : 6'},
  {id:'money',level:2,icon:'💰',name:'Geld',sub:'Franken zählen'},
  {id:'clock',level:2,icon:'🕒',name:'Uhr',sub:'Ganze und halbe Stunden'},
  {id:'add1000',level:3,icon:'➕',name:'Plus bis 1000',sub:'356 + 427'},
  {id:'sub1000',level:3,icon:'➖',name:'Minus bis 1000',sub:'812 − 345'},
  {id:'mulx10',level:3,icon:'💯',name:'Mal 10 und 100',sub:'40 · 7'},
  {id:'divrest',level:3,icon:'🍰',name:'Teilen mit Rest',sub:'17 : 5'},
  {id:'numberline',level:3,icon:'📏',name:'Zahlenstrahl',sub:'Welche Zahl zeigt der Pfeil?'},
  {id:'length',level:3,icon:'📐',name:'Längen',sub:'m, cm und km'},
  {id:'clock5',level:3,icon:'⏰',name:'Uhr genau',sub:'Auf 5 Minuten genau'},
  {id:'word',level:3,icon:'📝',name:'Sachaufgaben',sub:'Rechnen mit Geschichten'}
];
/* Blitzrechnen und «Rechne auf Englisch»: welche Themen je Klasse gemischt werden */
const MATH_MIX={1:['add10','sub10','add20','sub20','double'],2:['add100','sub100','mul2510','mul','div'],3:['add1000','sub1000','mul','mulx10','div']};
