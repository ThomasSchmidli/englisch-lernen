/* Klavier mit beiden Händen und Kurs für Erwachsene.
   Stücke: r = rechte Hand, l = linke Hand. Schreibweise wie bei den Liedern, dazu Akkorde mit «+» und Fingersatz mit «/»:
   «C4+E4+G4/135:4» = C-Dur mit den Fingern 1, 3 und 5, vier Schläge. up = Auftakt in Schlägen, beats = Schläge pro Takt.
   style = Begleitband (pop, marsch, walzer, ballade, swing; ohne style kein «Mit Band»), key = Tonart, ch = feste Akkorde pro Takt.
   Nur gemeinfreie Musik oder eigene Übungen. Bestehende ids nicht ändern: daran hängen Ergebnisse. */
const prelude=bars=>({ // Bach: jeder Takt zweimal dieselbe Figur, zwei Töne links, dann dreimal gebrochen rechts; b[5] = Fingersatz
  l:bars.map(b=>`${b[0]}/${b[5][0]}:0.25 ${b[1]}/${b[5][1]}:0.25 R:1.5 `.repeat(2)).join(''),
  r:bars.map(b=>('R:0.5 '+`${b[2]}/${b[5][2]}:0.25 ${b[3]}/${b[5][3]}:0.25 ${b[4]}/${b[5][4]}:0.25 `.repeat(2)).repeat(2)).join('')});
/* Zwei Töne links, einen Dreivierteltakt lang, mit Fingersatz */
const two=x=>x+{'C3+G3':'/51','F3+A3':'/31','G3+B3':'/31'}[x]+':3';
const BLUES='C5/5:0.5 Bb4/4:0.5 G4/3 F4/2:0.5 Eb4/1:0.5 C4/1';
const shuffle5=(a,b,c)=>`${a}+${b}/52 ${a}+${c}/51 ${a}+${b}/52 ${a}+${c}/51`;
const BL={C:shuffle5('C3','G3','A3'),F:shuffle5('F3','C4','D4'),G:shuffle5('G3','D4','E4')};
const PIECES=[
  {id:'funf',kid:true,style:'pop',title:'Fünf Finger',icon:'🖐️',sub:'C bis G, jeder Finger hat seine Taste',tempo:80,beats:4,
   r:'C4/1 D4/2 E4/3 F4/4 G4/5 F4/4 E4/3 D4/2 C4/1:4',l:'C3/5 D3/4 E3/3 F3/2 G3/1 F3/2 E3/3 D3/4 C3/5:4'},
  {id:'entchen2',kid:true,style:'pop',title:'Alle meine Entchen',icon:'🦆',sub:'Links ein Ton pro Takt',tempo:90,beats:4,song:'entchen',
   l:'C3/5:4 C3:4 F3/2:4 C3/5:4 F3/2:4 C3/5:4 G3/1:4 C3/5:4 G3/1:4 C3/5:4'},
  {id:'twinkle2',kid:true,style:'pop',title:'Twinkle, Twinkle, Little Star',icon:'⭐',sub:'Links zwei Töne pro Takt',tempo:90,beats:4,song:'twinkle',
   l:'C3/5:4 F3/2:2 C3/5:2 G3/1:2 C3/5:2 G3/1:2 C3/5:2 C3:2 G3/1:2 C3/5:2 G3/1:2 C3/5:2 G3/1:2 C3/5:2 G3/1:2 C3/5:4 F3/2:2 C3/5:2 G3/1:2 C3/5:2 G3/1:2 C3/5:2'},
  {id:'ode2',kid:true,style:'marsch',title:'Ode an die Freude',icon:'🎻',sub:'Beethoven, links lange Töne',tempo:96,beats:4,
   r:'E4/3 E4 F4/4 G4/5 G4 F4/4 E4/3 D4/2 C4/1 C4 D4/2 E4/3 E4/3:1.5 D4/2:0.5 D4:2 E4/3 E4 F4/4 G4/5 G4 F4/4 E4/3 D4/2 C4/1 C4 D4/2 E4/3 D4/2:1.5 C4/1:0.5 C4:2',
   l:'C3/5:4 G3/1:4 C3/5:4 C3:2 G3/1:2 C3/5:4 G3/1:4 C3/5:4 G3/1:2 C3/5:2'},
  {id:'stille2',kid:true,style:'walzer',title:'Stille Nacht',icon:'🌙',sub:'Gruber, links zwei Töne zusammen',tempo:76,beats:3,song:'stille',
   l:['C3+G3','C3+G3','C3+G3','C3+G3','G3+B3','G3+B3','C3+G3','C3+G3','F3+A3','F3+A3','C3+G3','C3+G3','F3+A3','F3+A3','C3+G3','C3+G3','G3+B3','G3+B3','C3+G3','C3+G3','C3+G3','G3+B3','C3+G3'].map(two).join(' ')},

  {id:'cdur',title:'Tonleiter C-Dur',icon:'🪜',sub:'Daumen untersetzen nach dem dritten Finger',tempo:80,beats:4,
   r:'C4/1 D4/2 E4/3 F4/1 G4/2 A4/3 B4/4 C5/5 B4/4 A4/3 G4/2 F4/1 E4/3 D4/2 C4/1:2',l:'C3/5 D3/4 E3/3 F3/2 G3/1 A3/3 B3/2 C4/1 B3/2 A3/3 G3/1 F3/2 E3/3 D3/4 C3/5:2'},
  {id:'gdur',title:'Tonleiter G-Dur',icon:'🪜',sub:'Mit Fis',tempo:80,beats:4,
   r:'G4/1 A4/2 B4/3 C5/1 D5/2 E5/3 F#5/4 G5/5 F#5/4 E5/3 D5/2 C5/1 B4/3 A4/2 G4/1:2',l:'G3/5 A3/4 B3/3 C4/2 D4/1 E4/3 F#4/2 G4/1 F#4/2 E4/3 D4/1 C4/2 B3/3 A3/4 G3/5:2'},
  {id:'fdur',title:'Tonleiter F-Dur',icon:'🪜',sub:'Mit B, rechts anderer Fingersatz',tempo:80,beats:4,
   r:'F4/1 G4/2 A4/3 Bb4/4 C5/1 D5/2 E5/3 F5/4 E5/3 D5/2 C5/1 Bb4/4 A4/3 G4/2 F4/1:2',l:'F3/5 G3/4 A3/3 Bb3/2 C4/1 D4/3 E4/2 F4/1 E4/2 D4/3 C4/1 Bb3/2 A3/3 G3/4 F3/5:2'},
  {id:'amoll',title:'Tonleiter a-Moll',icon:'🪜',sub:'Nur weisse Tasten, ab A',tempo:80,beats:4,
   r:'A4/1 B4/2 C5/3 D5/1 E5/2 F5/3 G5/4 A5/5 G5/4 F5/3 E5/2 D5/1 C5/3 B4/2 A4/1:2',l:'A3/5 B3/4 C4/3 D4/2 E4/1 F4/3 G4/2 A4/1 G4/2 F4/3 E4/1 D4/2 C4/3 B3/4 A3/5:2'},
  {id:'kadenz',style:'ballade',title:'Kadenz in C-Dur',icon:'🎶',sub:'Die drei wichtigsten Akkorde: C, F, G',tempo:60,beats:4,
   r:'C4+E4+G4/135:4 C4+F4+A4/135:4 B3+D4+G4/125:4 C4+E4+G4/135:4',l:'C3/5:4 F3/2:4 G3/1:4 C3/5:4'},
  {id:'vier',style:'pop',title:'Vier Akkorde für viele Popsongs',icon:'🎤',sub:'C, G, a-Moll, F: zuerst lang, dann im Puls',tempo:72,beats:4,
   r:'C4+E4+G4/135:4 B3+D4+G4/125:4 C4+E4+A4/125:4 C4+F4+A4/135:4 '+['C4+E4+G4/135','B3+D4+G4/125','C4+E4+A4/125','C4+F4+A4/135'].map(c=>(c+' ').repeat(4)).join('')+'C4+E4+G4/135:4',
   l:'C3/5:4 G3/1:4 A3/1:4 F3/2:4 C3/5:4 G3/1:4 A3/1:4 F3/2:4 C3/5:4'},
  {id:'grace',style:'walzer',title:'Amazing Grace',icon:'🕊️',sub:'Langsam und singend, 3/4-Takt',tempo:76,beats:3,up:1,
   r:'G4/1 C5/3:2 E5/5:0.5 C5/3:0.5 E5/5:2 D5/4 C5/3:2 A4/2 G4/1:2 G4 C5/3:2 E5/5:0.5 C5/3:0.5 E5/4:2 D5/3 G5/5:3 R:2 E5/3 G5/5:2 E5/3:0.5 C5/1:0.5 E5/5:2 D5/4 C5/3:2 A4/2 G4/1:2 G4 C5/3:2 E5/5:0.5 C5/3:0.5 E5/5:2 D5/4 C5/3:3',
   l:'R:1 '+['C3+G3','C3+G3','F3+A3','C3+G3','C3+G3','C3+G3','G3+B3','G3+B3','C3+G3','C3+G3','F3+A3','C3+G3','C3+G3','G3+B3','C3+G3'].map(two).join(' ')},
  {id:'saints',style:'swing',title:'When the Saints Go Marching In',icon:'🎺',sub:'Auftakt mit drei Tönen',tempo:120,beats:4,up:3,
   r:'C4/1 E4/3 F4/4 G4/5:4 R C4/1 E4/3 F4/4 G4/5:4 R C4/1 E4/3 F4/4 G4/5:2 E4/3:2 C4/1:2 E4/3:2 D4/2:4 R E4/3 E4 D4/2 C4/1:3 C4 E4/3:2 G4/5 G4 F4/4:2 E4/3 F4/4 G4/5:2 E4/3:2 C4/1:2 D4/2:2 C4/1:4',
   l:'R:3 C3/5:4 C3:4 C3:4 C3:4 C3:4 C3:4 G3/1:4 G3:4 C3/5:4 C3:4 F3/2:4 C3/5:4 C3:2 G3/1:2 C3/5:4'},
  {id:'greensleeves',style:'walzer',key:'Am',title:'Greensleeves',icon:'🌿',sub:'Altes englisches Lied in a-Moll',tempo:100,beats:3,up:1,
   r:'A4/1 C5/2:2 D5/3 E5/4:1.5 F5/5:0.5 E5/4 D5/3:2 B4/2 G4/1:1.5 A4/2:0.5 B4/3 C5/4:2 A4/2 A4/3:1.5 G#4/2:0.5 A4/3 B4/4:2 G#4/2 E4/1:2 A4/1 C5/2:2 D5/3 E5/4:1.5 F5/5:0.5 E5/4 D5/3:2 B4/2 G4/1:1.5 A4/2:0.5 B4/3 C5/4:1.5 B4/3:0.5 A4/1 G#4/3:1.5 F#4/2:0.5 G#4/3 A4/1:3',
   l:'R:1 A3/1:3 C3/5:3 G3/1:3 E3/3:3 A3/1:3 F3/2:3 E3/3:3 E3:3 A3/1:3 C3/5:3 G3/1:3 E3/3:3 A3/1:3 E3/3:3 A3/1:3'},
  {id:'menuett',style:'walzer',key:'G',title:'Menuett in G-Dur',icon:'🎩',sub:'Petzold (früher Bach zugeschrieben), Takt 1 bis 8',tempo:100,beats:3,
   r:'D5/5 G4/1:0.5 A4/2:0.5 B4/3:0.5 C5/4:0.5 D5/5 G4/1 G4 E5/3 C5/1:0.5 D5/2:0.5 E5/3:0.5 F#5/4:0.5 G5/5 G4/1 G4 C5/4 D5/5:0.5 C5/4:0.5 B4/3:0.5 A4/2:0.5 B4/3 C5/4:0.5 B4/3:0.5 A4/2:0.5 G4/1:0.5 F#4/2 G4/1:0.5 A4/2:0.5 B4/3:0.5 G4/1:0.5 A4/2:3',
   l:'G3+B3+D4/531:2 A3/4 B3/3:3 C4/2:3 B3/3:3 A3/4:3 G3/5:3 D4/1 B3/3 G3/5 D4/1 D3/5:0.5 C4/1:0.5 B3/2:0.5 A3/3:0.5'},
  {id:'elise',title:'Für Elise',icon:'🌹',sub:'Beethoven, der berühmte Anfang',tempo:60,beats:1.5,up:0.5,
   r:'E5/5:0.25 D#5/4:0.25 E5/5:0.25 D#5/4:0.25 E5/5:0.25 B4/2:0.25 D5/4:0.25 C5/3:0.25 A4/1:0.5 R:0.25 C4/1:0.25 E4/2:0.25 A4/5:0.25 B4/5:0.5 R:0.25 E4/1:0.25 G#4/3:0.25 B4/4:0.25 C5/5:0.5 R:0.25 E4/1:0.25 E5/5:0.25 D#5/4:0.25 E5/5:0.25 D#5/4:0.25 E5/5:0.25 B4/2:0.25 D5/4:0.25 C5/3:0.25 A4/1:0.5 R:0.25 C4/1:0.25 E4/2:0.25 A4/5:0.25 B4/5:0.5 R:0.25 E4/1:0.25 C5/4:0.25 B4/3:0.25 A4/2:0.75',
   l:'R:0.5 R:1.5 A2/5:0.25 E3/2:0.25 A3/1:0.25 R:0.75 E2/5:0.25 E3/2:0.25 G#3/1:0.25 R:0.75 A2/5:0.25 E3/2:0.25 A3/1:0.25 R:0.75 R:1.5 A2/5:0.25 E3/2:0.25 A3/1:0.25 R:0.75 E2/5:0.25 E3/2:0.25 G#3/1:0.25 R:0.75 A2/5:0.25 E3/2:0.25 A3/1:0.25'},
  {id:'prelude',title:'Präludium in C-Dur',icon:'🌊',sub:'Bach, Wohltemperiertes Klavier I, Takt 1 bis 11',tempo:60,beats:4,
   ...prelude([['C4','E4','G4','C5','E5','53135'],['C4','D4','A4','D5','F5','54135'],['B3','D4','G4','D5','F5','53145'],['C4','E4','G4','C5','E5','53135'],['C4','E4','A4','E5','A5','53135'],['C4','D4','F#4','A4','D5','54125'],['B3','D4','G4','D5','G5','53135'],['B3','C4','E4','G4','C5','54125'],['A3','C4','E4','G4','C5','53125'],['D3','A3','D4','F#4','C5','52125'],['G3','B3','D4','G4','B4','53135']])},
  {id:'blues',style:'swing',ch:'C C C C F F C C G F C C',title:'Blues in C',icon:'🎷',sub:'Zwölf Takte: links die Begleitung, rechts ein Ruf mit Pause',tempo:100,beats:4,
   r:Array(5).fill(BLUES+' R:4').join(' ')+' '+BLUES+' C4+E4+G4/135:4',
   l:[...'CCCCFFCCGFC'].map(x=>BL[x]).join(' ')+' C3+G3/51:4'}
];

/* Kurze Texte zum Lesen */
const INFOS={
  haltung:{title:'Sitz und Hände',icon:'🪑',body:[
    'Setz dich auf die vordere Hälfte des Stuhls, die Füsse flach am Boden. Die Unterarme sind etwa waagrecht, wenn die Finger auf den Tasten liegen.',
    'Halte die Hand rund, als läge ein kleiner Ball darin. Die Finger spielen mit der Kuppe, der Daumen mit der Seite.',
    'Fingersatz: 1 = Daumen, 2 = Zeigefinger, 3 = Mittelfinger, 4 = Ringfinger, 5 = kleiner Finger. Das gilt für beide Hände.',
    'Schultern und Handgelenke bleiben locker. Wenn etwas schmerzt oder zieht: Pause machen und langsamer spielen.']},
  ueben:{title:'So übst du wirksam',icon:'🧭',body:[
    'Lieber jeden Tag 15 Minuten als einmal pro Woche zwei Stunden.',
    'Zuerst jede Hand allein, dann beide zusammen. Beim Zusammenspielen halbes Tempo.',
    'Schwierige Stellen herausnehmen: zwei Takte fünfmal richtig, dann weiter.',
    'Nach jedem Stück zeigt die App, wie nahe du am Zieltempo bist. Tempo kommt nach Sicherheit, nicht umgekehrt.']},
  bass:{title:'Der Bassschlüssel',icon:'🎼',body:[
    'Die linke Hand liest meist im Bassschlüssel. Seine zwei Punkte umschliessen die Linie des F unter dem mittleren C.',
    'Das mittlere C liegt genau zwischen den beiden Systemen: eine Hilfslinie unter dem Violinschlüssel, eine Hilfslinie über dem Bassschlüssel.',
    'Linien im Bassschlüssel von unten: G, H, D, F, A. Zwischenräume: A, C, E, G.']},
  akkorde:{title:'Akkorde verstehen',icon:'🧱',body:[
    'Ein Dreiklang entsteht aus jedem zweiten Ton der Tonleiter: C – E – G. Vom Grundton vier Halbtöne, dann drei: das ist Dur. Zuerst drei, dann vier: das ist Moll.',
    'Umkehrungen haben dieselben Töne in anderer Reihenfolge. So muss die Hand zwischen zwei Akkorden kaum springen: Bei C → G bleibt das G liegen.',
    'Mit C, F und G begleitest du die meisten Volkslieder, mit a-Moll dazu sehr viele Popsongs.']},
  pedal:{title:'Das Pedal',icon:'🦶',body:[
    'Der mitgelieferte Fussschalter kommt in die Buchse SUSTAIN. Klavier dazu ausschalten und beim Einschalten nicht aufs Pedal treten, sonst wirkt es umgekehrt.',
    'Treten: Töne klingen weiter. Beim Akkordwechsel zuerst den neuen Akkord spielen, dann das Pedal kurz heben und gleich wieder treten. So bleibt nichts Altes liegen.',
    'Lerne Stücke zuerst ohne Pedal. Mit viel Pedal hört auch die App über das Mikrofon schlechter.']}
};

/* Kurs für Erwachsene: act = Übung aus PIANO_ACTS, piece = Stück, info = Text */
const COURSE=[
  {name:'Ankommen',icon:'1',sub:'Sitz, Finger, Tasten',items:['info:haltung','act:learn','act:find','piece:funf','info:ueben']},
  {name:'Noten lesen',icon:'2',sub:'Violinschlüssel und erste Melodie',items:['act:name','act:read','piece:ode2','act:read2']},
  {name:'Die linke Hand',icon:'3',sub:'Bassschlüssel, beide Hände',items:['info:bass','act:readb','piece:twinkle2','act:rhythm']},
  {name:'Akkorde',icon:'4',sub:'Begleiten nach Gefühl',items:['info:akkorde','act:chord','piece:kadenz','piece:vier','info:pedal']},
  {name:'Technik',icon:'5',sub:'Tonleitern und schwarze Tasten',items:['act:find2','piece:cdur','piece:gdur','piece:fdur','piece:amoll']},
  {name:'Repertoire',icon:'6',sub:'Stücke mit beiden Händen',items:['piece:saints','piece:grace','piece:stille2','piece:greensleeves','piece:blues','piece:menuett','piece:prelude','piece:elise']},
  {name:'Gehör',icon:'7',sub:'Hören und nachspielen',items:['act:high','act:echo','act:free']}
];

/* Spickzettel P-145BT: Funktionen nach Bedienungsanleitung P-145 (Yamaha, Seiten 9 bis 12).
   Mit gedrücktem Knopf GRAND PIANO/FUNCTION die Taste m drücken (MIDI; mittleres C = 60, bei Yamaha «C3»). */
const P145_VOICES=[[24,'Grand Piano 1','🎹'],[25,'Grand Piano 2','✨'],[26,'E-Piano 1','⚡'],[27,'E-Piano 2','🎛️'],[28,'Pfeifenorgel 1','⛪'],[29,'Pfeifenorgel 2','⛪'],[33,'Streicher','🎻']];
const P145_FUNCS=[
  {icon:'⏱️',name:'Metronom an und aus',m:72,where:'das C rechts vom mittleren C',text:'Startet mit Tempo 120.'},
  {icon:'🔢',name:'Metronom-Tempo',m:73,to:82,where:'die Tasten rechts neben dem Metronom-C',text:'Von Cis bis B liegen der Reihe nach die Ziffern 1 bis 9 und 0. Für Tempo 95 also 9 und 5 drücken. Das H danach stellt auf 120 zurück.'},
  {icon:'👥',name:'Duo: zu zweit spielen',m:59,where:'das H direkt links vom mittleren C',text:'Teilt die Tastatur: links und rechts haben die gleichen Töne. Gut, wenn ein Kind und ein Erwachsener nebeneinander sitzen. Vor den Übungen hier wieder ausschalten.'},
  {icon:'👆',name:'Anschlag',m:58,where:'das B links vom mittleren C',text:'Weich, mittel, hart, immer gleich laut: jedes Drücken schaltet weiter. Für kleine Kinder ist «weich» angenehm.'},
  {icon:'🔊',name:'Sound Boost',m:99,where:'das Dis in der obersten ganzen Oktave',text:'Macht den Klang lauter und klarer. Hilft auch der App beim Zuhören.'},
  {icon:'🌙',name:'Nicht von selbst ausschalten',m:23,where:'die zweite weisse Taste ganz links (H)',text:'Normal geht das Klavier nach etwa 30 Minuten ohne Spielen aus.'}
];
