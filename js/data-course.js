/* Klavier: Stücke, der Weg für Kinder und Erwachsene, Training, Texte. Lieder mit beiden Händen auch in js/data-piano.js.
   Stücke: r = rechte Hand, l = linke Hand. Schreibweise wie bei den Liedern, dazu Akkorde mit «+» und Fingersatz mit «/»:
   «C4+E4+G4/135:4» = C-Dur mit den Fingern 1, 3 und 5, vier Schläge. up = Auftakt in Schlägen, beats = Schläge pro Takt.
   style = Begleitband (pop, marsch, walzer, ballade, swing; ohne style kein «Mit Band»), key = Tonart, ch = feste Akkorde pro Takt («C-G» = zwei Akkorde im Takt), tech = Technik (die App misst die Gleichmässigkeit).
   Nur gemeinfreie Musik oder eigene Übungen. Bestehende ids nicht ändern: daran hängen Ergebnisse. */
const prelude=bars=>({ // Bach: jeder Takt zweimal dieselbe Figur, zwei Töne links, dann dreimal gebrochen rechts; b[5] = Fingersatz
  l:bars.map(b=>`${b[0]}/${b[5][0]}:0.25 ${b[1]}/${b[5][1]}:0.25 R:1.5 `.repeat(2)).join(''),
  r:bars.map(b=>('R:0.5 '+`${b[2]}/${b[5][2]}:0.25 ${b[3]}/${b[5][3]}:0.25 ${b[4]}/${b[5][4]}:0.25 `.repeat(2)).repeat(2)).join('')});
/* Zwei Töne links, einen Dreivierteltakt lang, mit Fingersatz */
const two=x=>x+{'C3+G3':'/51','D3+A3':'/51','F3+C4':'/51','F3+A3':'/31','G3+B3':'/31'}[x]+':3';
const BLUES='C5/5:0.5 Bb4/4:0.5 G4/3 F4/2:0.5 Eb4/1:0.5 C4/1';
const shuffle5=(a,b,c)=>`${a}+${b}/52 ${a}+${c}/51 ${a}+${b}/52 ${a}+${c}/51`;
const BL={C:shuffle5('C3','G3','A3'),F:shuffle5('F3','C4','D4'),G:shuffle5('G3','D4','E4')};
/* Hanon-Muster stufenweise aufwärts: st = Stufen über dem Anfangston, f = Fingersatz der rechten Hand (links gespiegelt) */
const hanon=(st,f,oct,left)=>{const N='CDEFGAB', at=k=>N[k%7]+(oct+Math.floor(k/7));
  return [0,1,2,3,4,5,6].map(b=>st.map((x,i)=>`${at(b+x)}/${left?6-f[i]:f[i]}:0.5`).join(' ')).join(' ')+` ${at(7)}/${left?5:1}:4`;};
const eighths=x=>x.split(' ').map(n=>n+':0.5').join(' ');
const ALB={C:'C3/5 G3/1 E3/3 G3/1',F:'C3/5 A3/1 F3/2 A3/1',G:'B2/5 G3/1 D3/3 G3/1'};
const PIECES=[
  {id:'funf',kid:true,style:'pop',title:'Fünf Finger',icon:'🖐️',sub:'C bis G, jeder Finger hat seine Taste',tempo:80,beats:4,
   r:'C4/1 D4/2 E4/3 F4/4 G4/5 F4/4 E4/3 D4/2 C4/1:4',l:'C3/5 D3/4 E3/3 F3/2 G3/1 F3/2 E3/3 D3/4 C3/5:4'},

  {id:'cdur',tech:true,style:'pop',title:'Tonleiter C-Dur',icon:'🪜',sub:'Daumen untersetzen nach dem dritten Finger',tempo:80,beats:4,
   r:'C4/1 D4/2 E4/3 F4/1 G4/2 A4/3 B4/4 C5/5 B4/4 A4/3 G4/2 F4/1 E4/3 D4/2 C4/1:2',l:'C3/5 D3/4 E3/3 F3/2 G3/1 A3/3 B3/2 C4/1 B3/2 A3/3 G3/1 F3/2 E3/3 D3/4 C3/5:2'},
  {id:'gdur',tech:true,style:'pop',key:'G',title:'Tonleiter G-Dur',icon:'🪜',sub:'Mit Fis',tempo:80,beats:4,
   r:'G4/1 A4/2 B4/3 C5/1 D5/2 E5/3 F#5/4 G5/5 F#5/4 E5/3 D5/2 C5/1 B4/3 A4/2 G4/1:2',l:'G3/5 A3/4 B3/3 C4/2 D4/1 E4/3 F#4/2 G4/1 F#4/2 E4/3 D4/1 C4/2 B3/3 A3/4 G3/5:2'},
  {id:'fdur',tech:true,style:'pop',key:'F',title:'Tonleiter F-Dur',icon:'🪜',sub:'Mit B, rechts anderer Fingersatz',tempo:80,beats:4,
   r:'F4/1 G4/2 A4/3 Bb4/4 C5/1 D5/2 E5/3 F5/4 E5/3 D5/2 C5/1 Bb4/4 A4/3 G4/2 F4/1:2',l:'F3/5 G3/4 A3/3 Bb3/2 C4/1 D4/3 E4/2 F4/1 E4/2 D4/3 C4/1 Bb3/2 A3/3 G3/4 F3/5:2'},
  {id:'amoll',tech:true,style:'pop',key:'Am',title:'Tonleiter a-Moll',icon:'🪜',sub:'Nur weisse Tasten, ab A',tempo:80,beats:4,
   r:'A4/1 B4/2 C5/3 D5/1 E5/2 F5/3 G5/4 A5/5 G5/4 F5/3 E5/2 D5/1 C5/3 B4/2 A4/1:2',l:'A3/5 B3/4 C4/3 D4/2 E4/1 F4/3 G4/2 A4/1 G4/2 F4/3 E4/1 D4/2 C4/3 B3/4 A3/5:2'},
  {id:'kadenz',style:'ballade',title:'Kadenz in C-Dur',icon:'🎶',sub:'Die drei wichtigsten Akkorde: C, F, G',tempo:60,beats:4,
   r:'C4+E4+G4/135:4 C4+F4+A4/135:4 B3+D4+G4/125:4 C4+E4+G4/135:4',l:'C3/5:4 F3/2:4 G3/1:4 C3/5:4'},
  {id:'vier',style:'pop',title:'Vier Akkorde für viele Popsongs',icon:'🎤',sub:'C, G, a-Moll, F: zuerst lang, dann im Puls',tempo:72,beats:4,
   r:'C4+E4+G4/135:4 B3+D4+G4/125:4 C4+E4+A4/125:4 C4+F4+A4/135:4 '+['C4+E4+G4/135','B3+D4+G4/125','C4+E4+A4/125','C4+F4+A4/135'].map(c=>(c+' ').repeat(4)).join('')+'C4+E4+G4/135:4',
   l:'C3/5:4 G3/1:4 A3/1:4 F3/2:4 C3/5:4 G3/1:4 A3/1:4 F3/2:4 C3/5:4'},
  {id:'grace',style:'walzer',title:'Amazing Grace',icon:'🕊️',sub:'Langsam und singend, 3/4-Takt',tempo:76,beats:3,up:1,
   r:'G4/1 C5/3:2 E5/5:0.5 C5/3:0.5 E5/5:2 D5/4 C5/3:2 A4/2 G4/1:2 G4 C5/3:2 E5/5:0.5 C5/3:0.5 E5/4:2 D5/3 G5/5:3 R:2 E5/3 G5/5:2 E5/3:0.5 C5/1:0.5 E5/5:2 D5/4 C5/3:2 A4/2 G4/1:2 G4 C5/3:2 E5/5:0.5 C5/3:0.5 E5/5:2 D5/4 C5/3:3',
   l:'R:1 '+['C3+G3','C3+G3','F3+A3','C3+G3','C3+G3','C3+G3','G3+B3','G3+B3','C3+G3','C3+G3','F3+A3','C3+G3','C3+G3'].map(two).join(' ')+' C3+G3/51:2 B2+G3/51 C3+G3/51:3'},
  {id:'saints',style:'swing',title:'When the Saints Go Marching In',icon:'🎺',sub:'Auftakt mit drei Tönen',tempo:120,beats:4,up:3,
   r:'C4/1 E4/3 F4/4 G4/5:4 R C4/1 E4/3 F4/4 G4/5:4 R C4/1 E4/3 F4/4 G4/5:2 E4/3:2 C4/1:2 E4/3:2 D4/2:4 R E4/3 E4 D4/2 C4/1:4 E4/3:2 G4/5:2 G4 F4/4:3 R:2 E4/3 F4/4 G4/5:2 E4/3:2 C4/1:2 D4/2:2 C4/1:4',
   l:'R:3 C3/5:4 C3:4 C3:4 C3:4 C3:4 C3:4 G3/1:4 G3:4 C3/5:4 C3:4 F3/2:4 F3:4 C3/5:4 C3:2 G3/1:2 C3/5:4'},
  lied({id:'clementine',style:'walzer',key:'F',up:1,title:'Oh My Darling, Clementine',icon:'⛏️',sub:'Goldgräberlied im 3/4-Takt, links Bass und Griff',tempo:112,beats:3,ch:'F F F C C F C F',
   r:'F4/2:0.5 F4:0.5 F4 C4/1 A4/4:0.5 A4:0.5 A4 F4/2 F4:0.5 A4/4:0.5 C5/5 C5 Bb4/4:0.5 A4/3:0.5 G4/2:2 G4:0.5 A4/3:0.5 Bb4/4 Bb4 A4/3:0.5 G4/2:0.5 A4/4 F4/2 F4:0.5 A4/4:0.5 G4/3 C4/1 E4/2:0.5 G4/4:0.5 F4/3:3'},'oom'),
  lied({id:'auld',style:'ballade',key:'F',up:1,title:'Auld Lang Syne',icon:'🥂',sub:'Schottisches Lied zum Abschied, mit weitem Bogen',tempo:88,beats:4,ch:'F C F Bb F C Bb-C F F C F Bb F C Bb-C F',
   r:'C4/1 F4/2:1.5 F4:0.5 F4 A4/4 G4/3:1.5 F4/2:0.5 G4/3 A4/4 F4/2:1.5 F4:0.5 A4/3 C5/4 D5/5:3 D5 C5/4:1.5 A4/2:0.5 A4 F4/1 G4/3:1.5 F4/2:0.5 G4/3 A4/5 F4/3:1.5 D4/2:0.5 D4 C4/1 F4/3:3 D5/5 C5/4:1.5 A4/2:0.5 A4 F4/1 G4/2:1.5 F4/1:0.5 G4/2 D5/5 C5/4:1.5 A4/2:0.5 A4 C5/4 D5/5:3 D5 C5/4:1.5 A4/2:0.5 A4 F4/1 G4/3:1.5 F4/2:0.5 G4/3 A4/5 F4/3:1.5 D4/2:0.5 D4 C4/1 F4/3:3 R'},'wechsel'),
  lied({id:'largo',style:'ballade',title:'Largo aus der Neuen Welt',icon:'🌾',sub:'Dvořák, 9. Sinfonie: ruhig, links gebrochene Akkorde',tempo:66,beats:4,ch:'C Am G-C G C Am G C',
   r:'E4/3:1.5 G4/5:0.5 G4:2 E4/3:1.5 D4/2:0.5 C4/1:2 D4/2:1.5 E4/3:0.5 G4/5:1.5 E4/3:0.5 D4/2:4 E4/3:1.5 G4/5:0.5 G4:2 E4/3:1.5 D4/2:0.5 C4/1:2 D4/2 E4/3 D4/2:1.5 C4/1:0.5 C4:4'},'brech'),
  lied({id:'schwan',style:'ballade',key:'Am',title:'Schwanensee',icon:'🦢',sub:'Tschaikowsky, das Thema des Schwans, hier in a-Moll',tempo:80,beats:4,ch:'Am Am Am-F Am Am Am Am-F Am',
   r:'E5/5:2 A4/1:0.5 B4/2:0.5 C5/3:0.5 D5/4:0.5 E5/5:1.5 C5/3:0.5 E5/5:1.5 C5/3:0.5 E5/5:1.5 A4/1:0.5 C5/4:0.5 A4/2:0.5 F4/1:0.5 C5/5:0.5 A4/1:2.5 D5/4:0.5 C5/3:0.5 B4/2:0.5 E5/5:2 A4/1:0.5 B4/2:0.5 C5/3:0.5 D5/4:0.5 E5/5:1.5 C5/3:0.5 E5/5:1.5 C5/3:0.5 E5/5:1.5 A4/1:0.5 C5/4:0.5 A4/2:0.5 F4/1:0.5 C5/5:0.5 A4/3:4'},'brech'),
  lied({id:'entertainer',style:'marsch',up:1,title:'The Entertainer',icon:'🎩',sub:'Joplin, Ragtime: links der Schritt, rechts dazwischen',tempo:112,beats:4,ch:'C C C-G C C C D G C C C-G C',
   r:'D4/1:0.5 D#4/2:0.5 E4/1:0.5 C5/5 E4/1:0.5 C5/5 E4/1:0.5 C5/5:3 C5/1:0.5 D5/2:0.5 D#5/3:0.5 E5/4:0.5 C5/1:0.5 D5/2:0.5 E5/4 B4/1:0.5 D5/3 C5/2:3 D4/1:0.5 D#4/2:0.5 E4/1:0.5 C5/5 E4/1:0.5 C5/5 E4/1:0.5 C5/5:3.5 A4/3:0.5 G4/2:0.5 F#4/1:0.5 A4/2:0.5 C5/3:0.5 E5/5 D5/4:0.5 C5/3:0.5 A4/1:0.5 D5/4:3 D4/1:0.5 D#4/2:0.5 E4/1:0.5 C5/5 E4/1:0.5 C5/5 E4/1:0.5 C5/5:3 C5/1:0.5 D5/2:0.5 D#5/3:0.5 E5/4:0.5 C5/1:0.5 D5/2:0.5 E5/4 B4/1:0.5 D5/3 C5/2:3 R'},'oom'),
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
  {id:'ddur',tech:true,style:'pop',key:'D',title:'Tonleiter D-Dur',icon:'🪜',sub:'Mit Fis und Cis',tempo:80,beats:4,
   r:'D4/1 E4/2 F#4/3 G4/1 A4/2 B4/3 C#5/4 D5/5 C#5/4 B4/3 A4/2 G4/1 F#4/3 E4/2 D4/1:2',l:'D3/5 E3/4 F#3/3 G3/2 A3/1 B3/3 C#4/2 D4/1 C#4/2 B3/3 A3/1 G3/2 F#3/3 E3/4 D3/5:2'},
  {id:'bdur',tech:true,style:'pop',key:'Bb',title:'Tonleiter B-Dur',icon:'🪜',sub:'Mit B und Es, der Daumen kommt auf C und F',tempo:80,beats:4,
   r:'Bb3/2 C4/1 D4/2 Eb4/3 F4/1 G4/2 A4/3 Bb4/4 A4/3 G4/2 F4/1 Eb4/3 D4/2 C4/1 Bb3/2:2',l:'Bb2/3 C3/2 D3/1 Eb3/4 F3/3 G3/2 A3/1 Bb3/2 A3/1 G3/2 F3/3 Eb3/4 D3/1 C3/2 Bb2/3:2'},
  {id:'emoll',tech:true,style:'pop',key:'Em',title:'Tonleiter e-Moll',icon:'🪜',sub:'Mit Fis',tempo:80,beats:4,
   r:'E4/1 F#4/2 G4/3 A4/1 B4/2 C5/3 D5/4 E5/5 D5/4 C5/3 B4/2 A4/1 G4/3 F#4/2 E4/1:2',l:'E3/5 F#3/4 G3/3 A3/2 B3/1 C4/3 D4/2 E4/1 D4/2 C4/3 B3/1 A3/2 G3/3 F#3/4 E3/5:2'},
  {id:'dharm',tech:true,style:'pop',key:'Dm',title:'Tonleiter d-Moll harmonisch',icon:'🪜',sub:'B und Cis: der grosse Schritt klingt orientalisch',tempo:80,beats:4,
   r:'D4/1 E4/2 F4/3 G4/1 A4/2 Bb4/3 C#5/4 D5/5 C#5/4 Bb4/3 A4/2 G4/1 F4/3 E4/2 D4/1:2',l:'D3/5 E3/4 F3/3 G3/2 A3/1 Bb3/3 C#4/2 D4/1 C#4/2 Bb3/3 A3/1 G3/2 F3/3 E3/4 D3/5:2'},
  {id:'chrom',tech:true,title:'Chromatische Tonleiter',icon:'🌈',sub:'Alle zwölf Töne: schwarze Tasten mit dem dritten Finger',tempo:80,beats:4,
   r:eighths('C4/1 C#4/3 D4/1 D#4/3 E4/1 F4/2 F#4/3 G4/1 G#4/3 A4/1 A#4/3 B4/1 C5/2 B4/1 A#4/3 A4/1 G#4/3 G4/1 F#4/3 F4/2 E4/1 D#4/3 D4/1 C#4/3')+' C4/1:4',
   l:eighths('C3/1 C#3/3 D3/1 D#3/3 E3/2 F3/1 F#3/3 G3/1 G#3/3 A3/1 A#3/3 B3/2 C4/1 B3/2 A#3/3 A3/1 G#3/3 G3/1 F#3/3 F3/1 E3/2 D#3/3 D3/1 C#3/3')+' C3/1:4'},
  {id:'arp',tech:true,style:'pop',ch:'C C F F G G C C',title:'Gebrochene Dreiklänge',icon:'🏔️',sub:'C, F und G über eine Oktave, die Hand öffnet sich',tempo:80,beats:4,
   r:'C4/1 E4/2 G4/3 C5/5 G4/3 E4/2 C4/1:2 F4/1 A4/2 C5/3 F5/5 C5/3 A4/2 F4/1:2 G4/1 B4/2 D5/3 G5/5 D5/3 B4/2 G4/1:2 C4/1 E4/2 G4/3 C5/5 G4/3 E4/2 C4/1:2',
   l:'C3/5 E3/4 G3/2 C4/1 G3/2 E3/4 C3/5:2 F3/5 A3/4 C4/2 F4/1 C4/2 A3/4 F3/5:2 G3/5 B3/4 D4/2 G4/1 D4/2 B3/4 G3/5:2 C3/5 E3/4 G3/2 C4/1 G3/2 E3/4 C3/5:2'},
  {id:'hanon1',tech:true,title:'Hanon Nr. 1',icon:'🏋️',sub:'Fingerkraft: dasselbe Muster auf jeder Stufe, aufwärts',tempo:76,beats:4,
   r:hanon([0,2,3,4,5,4,3,2],[1,2,3,4,5,4,3,2],4),l:hanon([0,2,3,4,5,4,3,2],[1,2,3,4,5,4,3,2],3,true)},
  {id:'hanon2',tech:true,title:'Hanon Nr. 2',icon:'🏋️',sub:'Für den vierten und fünften Finger, aufwärts',tempo:76,beats:4,
   r:hanon([0,2,5,4,3,4,3,2],[1,2,5,4,3,4,3,2],4),l:hanon([0,2,5,4,3,4,3,2],[1,3,5,4,3,4,3,2],3,true)},
  {id:'alberti',style:'pop',ch:'C C F C G C G C',title:'Alberti-Bass',icon:'🎡',sub:'Links kreist die Begleitung wie bei Mozart, rechts singt',tempo:84,beats:4,
   r:'E4/3:2 G4/5:2 E4/3:3 C4/1 F4/4 E4/3 F4/4:2 E4/3:4 D4/2:2 F4/4:2 E4/3 F4/4 G4/5:2 F4/4 E4/3 D4/2:2 C4/1:4',
   l:[...'CCFCGCG'].map(c=>eighths(ALB[c]+' '+ALB[c])).join(' ')+' C3/5:4'},
  {id:'synk',style:'pop',ch:'C G C G C G C C',title:'Gegen den Schlag',icon:'🪩',sub:'Links läuft der Puls, rechts kommt dazwischen',tempo:88,beats:4,
   r:'C4/1:1.5 E4/3:1.5 G4/5 D4/2:1.5 F4/4:1.5 G4/5 R:0.5 E4/3 G4/5 E4/3 C4/1:0.5 D4/2:0.5 E4/3 D4/2:2.5 C4/1:1.5 E4/3:1.5 G4/5 D4/2:1.5 F4/4:1.5 G4/5 R:0.5 E4/3 G4/5 E4/3 C4/1:0.5 C4:4',
   l:[1,2,1,2,1,2,1].map(k=>k===1?'C3/5 G3/1 E3/3 G3/1':'D3/4 G3/1 F3/2 G3/1').join(' ')+' C3/5:4'},
  {id:'wiegen',style:'walzer',title:'Guten Abend, gut Nacht',icon:'🌜',sub:'Brahms, Wiegenlied, links zwei Töne pro Takt',tempo:80,beats:3,up:1,
   r:'E4/3:0.5 E4:0.5 G4/5:1.5 E4/3:0.5 E4 G4/5:2 E4/1:0.5 G4/2:0.5 C5/5 B4/4:1.5 A4/3:0.5 A4 G4/2 D4/1:0.5 E4/2:0.5 F4/3 D4/1 D4:0.5 E4/2:0.5 F4/3:2 D4/1:0.5 F4/2:0.5 B4/4:0.5 A4/3:0.5 G4/2 B4/4 C5/5:2 C4/1:0.5 C4:0.5 C5/5:2 A4/4:0.5 F4/2:0.5 G4/3:2 E4/2:0.5 C4/1:0.5 F4/3 G4/4 A4/5 G4/4:2 C4/1:0.5 C4:0.5 C5/5:2 A4/4:0.5 F4/2:0.5 G4/3:2 E4/2:0.5 C4/1:0.5 F4/4 E4/3 D4/2 C4/1:3',
   l:'R:1 '+['C3+G3','C3+G3','C3+G3'].map(two).join(' ')+' C3+A3/51 C3+G3/52:2 '+['G3+B3','G3+B3','G3+B3','C3+G3','F3+A3','C3+G3','F3+A3','C3+G3','F3+A3','C3+G3','G3+B3','C3+G3'].map(two).join(' ')},
  {id:'scar',style:'walzer',ch:'Dm Dm C Dm Dm Dm G Dm Dm F Dm C Dm C C Dm',title:'Scarborough Fair',icon:'🌾',sub:'Altes englisches Lied, dorisch: nur weisse Tasten ab D',tempo:100,beats:3,
   r:'D4/1:2 D4 A4/5:2 A4 E4/2:1.5 F4/3:0.5 E4/2 D4/1:3 R A4/2 C5/4 D5/5:2 C5/4 A4/2 B4/3 G4/1 A4/2:2 D5/5 D5:2 D5 C5/4:2 A4/2 A4/5 G4/4 F4/3 E4/2:3 D4/1:2 A4/5 G4/4:2 F4/3 E4/2 D4/1 C4/2 D4/1:3',
   l:['D3+A3','D3+A3','C3+G3','D3+A3','D3+A3','D3+A3'].map(two).join(' ')+' D3+A3/51 G3+B3/31:2 '+['D3+A3','D3+A3','F3+C4','D3+A3','C3+G3','D3+A3','C3+G3','C3+G3','D3+A3'].map(two).join(' ')},
  {id:'morgen',title:'Morgenstimmung',icon:'🌅',sub:'Grieg, aus «Peer Gynt»: das Thema wandert eine Oktave höher',tempo:84,beats:3,
   r:[4,5].map(o=>`G${o}/5:0.5 E${o}/3:0.5 D${o}/2:0.5 C${o}/1:0.5 D${o}/2:0.5 E${o}/3:0.5 G${o}/5:0.5 E${o}/3:0.5 D${o}/2:0.5 C${o}/1:0.5 D${o}/2:0.25 E${o}/3:0.25 D${o}/2:0.25 E${o}/3:0.25 G${o}/4:0.5 E${o}/2:0.5 G${o}/4:0.5 A${o}/5:0.5 E${o}/2:0.5 A${o}/5:0.5 G${o}/4:0.5 E${o}/3:0.5 D${o}/2:0.5 C${o}/1:1.5`).join(' '),
   l:['C3+G3/51:3','C3+G3/51:3','C3+A3/51:3','C3+G3/51:3'].join(' ')+' '+['C3+G3/51:3','C3+G3/51:3','C3+A3/51:3','C3+G3/51:3'].join(' ')},
  {id:'kanon',style:'ballade',ch:Array(3).fill('C-G Am-Em F-C F-G').join(' ')+' C',title:'Kanon in C',icon:'💍',sub:'Pachelbel, vereinfacht (im Original in D-Dur)',tempo:72,beats:4,
   r:'E5/4:2 D5/3:2 C5/2:2 B4/1:2 A4/3:2 G4/2:2 A4/3:2 B4/4:2 C5/5:2 B4/4:2 A4/3:2 G4/2:2 F4/1:2 E4/3:2 F4/4:2 D4/2:2 C5/1 E5/3 G5/5 F5/4 E5/3 C5/1 E5/4 D5/3 C5/2 A4/1 C5/2 G5/5 F5/3 A5/5 G5/4 F5/3 E5/2:4',
   l:Array(3).fill('C4/1:2 G3/2:2 A3/1:2 E3/3:2 F3/2:2 C3/5:2 F3/3:2 G3/2:2').join(' ')+' C3/5:4'},
  {id:'gym',title:'Gymnopédie Nr. 1',icon:'🕯️',sub:'Satie, der Anfang: Bass, Akkord, viel Ruhe',tempo:66,beats:3,
   r:'R:12 R F#5/3 A5/5 G5/4 F#5/3 C#5/2 B4/1 C#5/2 D5/3 A4/2:3 F#4/1:3 F#4:3 F#4:3 F#4:3',
   l:Array(6).fill('G2/5 B3+D4+F#4/531:2 D3/5 A3+C#4+F#4/531:2').join(' ')},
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
    'Lerne Stücke zuerst ohne Pedal. Mit viel Pedal hört auch die App über das Mikrofon schlechter.']},
  symbole:{title:'Akkordsymbole lesen',icon:'🔣',body:[
    'In Songbüchern steht über der Melodie nur ein Kürzel. Der Grossbuchstabe allein ist Dur: «C» = C-Dur. Mit kleinem m ist es Moll: «Am» = a-Moll.',
    'Achtung, Songbücher schreiben meist englisch: «B» ist unser H, «B♭» ist unser B. So stehen die Symbole auch in dieser App.',
    '«G7» heisst: zum Dreiklang kommt die kleine Septime dazu, bei G also das F. «Cmaj7» hat die grosse Septime, bei C das H.',
    '«C/E» heisst: C-Dur, aber mit E als tiefstem Ton. Links spielst du dann E statt C.']},
  blatt:{title:'So liest du flüssiger',icon:'👀',body:[
    'Vor dem ersten Ton: Wo liegt die Hand? Welche Vorzeichen gibt es? Wo ist der höchste und der tiefste Ton?',
    'Lies Abstände statt einzelner Namen: Linie zum nächsten Zwischenraum = Nachbartaste, Linie zu Linie = eine Taste dazwischen.',
    'Schau auf die Noten, nicht auf die Hände. Die Finger bleiben über ihren Tasten.',
    'Jeden Tag ein paar neue Zeilen bringen mehr als eine Zeile auswendig. Darum erfindet die App jedes Mal neue.']},
  impro:{title:'Improvisieren: so fängst du an',icon:'🎨',body:[
    'Schalte unter «Begleiten» die Band ein und nimm nur die farbigen Tasten. Mit diesen fünf oder sechs Tönen klingt kaum etwas falsch.',
    'Fang mit drei Tönen an. Ein guter Rhythmus zählt mehr als viele Töne.',
    'Spiel eine Frage und dann eine Antwort. Dazwischen darf Pause sein.',
    'Wiederhole, was dir gefällt: So wird aus einem Zufall eine Melodie.']}
};

/* Übungen nur für Erwachsene (Anzeige in js/piano-grown.js), level 0 = nicht beim Kind. levels: Stufen, Ergebnis tests['piano:<id>:<n>'] */
PIANO_ACTS.push(
  {id:'triad',level:0,icon:'🧱',name:'Akkorde greifen',sub:'Dur, Moll, Umkehrungen, Septakkorde',levels:['Dur','Moll','Umkehrungen','Septakkorde']},
  {id:'jam',level:0,icon:'🎸',name:'Begleiten mit Band',sub:'Akkordfolge, Tonart und Begleitung wählen, auch zum Improvisieren'},
  {id:'sight',level:0,icon:'👀',name:'Vom Blatt spielen',sub:'Jedes Mal neue Noten',levels:['Rechte Hand, Lage auf C','Linke Hand, Lage auf C','Rechte Hand, neue Lagen und Achtel','Hände wechseln sich ab','Beide Hände zusammen']},
  {id:'inter',level:0,icon:'📏',name:'Intervalle hören',sub:'Wie weit liegen zwei Töne auseinander?',levels:['Sekunde, Quinte, Oktave','Dazu Terzen und Quarte','Alle, auch abwärts']},
  {id:'mood',level:0,icon:'🌗',name:'Akkorde hören',sub:'Klingt es nach Dur oder Moll?',levels:['Dur oder Moll','Dazu Septakkord und vermindert']},
  {id:'echo2',level:0,icon:'🎧',name:'Melodien nachspielen',sub:'Nach Gehör, der erste Ton ist gegeben',levels:['Fünf Töne','Eine Oktave','Mit schwarzen Tasten']}
);
/* Akkordfolgen zum Begleiten: [Halbtöne über dem Grundton, Art], minor = Moll-Tonart, solo = Tonvorrat zum Improvisieren.
   Ergebnis tests['piano:jam:<Tonart>-<id>-<Begleitung>'] */
const JAM_KEYS={major:[0,7,5,2,9,4],minor:[9,4,2,7,0]};
const JAMS=[
  {id:'pop',name:'Pop-Ballade',icon:'🎤',style:'pop',beats:4,tempo:76,ch:[[0,'M'],[7,'M'],[9,'m'],[5,'M']]},
  {id:'fuenf',name:'Fünfziger',icon:'🕺',style:'pop',beats:4,tempo:88,ch:[[0,'M'],[9,'m'],[5,'M'],[7,'M']]},
  {id:'volk',name:'Volkslied im Walzer',icon:'🪗',style:'walzer',beats:3,tempo:108,ch:[[0,'M'],[5,'M'],[7,'M'],[0,'M']]},
  {id:'moll',name:'Moll-Pop',icon:'🌧️',style:'pop',beats:4,tempo:80,minor:true,ch:[[0,'m'],[8,'M'],[3,'M'],[10,'M']]},
  {id:'anda',name:'Andalusisch',icon:'💃',style:'pop',beats:4,tempo:88,minor:true,ch:[[0,'m'],[10,'M'],[8,'M'],[7,'M']]},
  {id:'jazz',name:'Jazz: II – V – I',icon:'🎷',style:'swing',beats:4,tempo:100,ch:[[2,'m7'],[7,'7'],[0,'maj7'],[0,'maj7']]},
  {id:'blues',name:'Zwölf-Takt-Blues',icon:'🚂',style:'swing',beats:4,tempo:96,blues:true,ch:[[0,'7'],[0,'7'],[0,'7'],[0,'7'],[5,'7'],[5,'7'],[0,'7'],[0,'7'],[7,'7'],[5,'7'],[0,'7'],[0,'7']]}
];
const JAM_PATTERNS={lang:{name:'Lang halten',sub:'Ein Akkord pro Takt'},puls:{name:'Im Puls',sub:'Ein Akkord pro Schlag'},wechsel:{name:'Bass und Akkord',sub:'Links und rechts im Wechsel'},brech:{name:'Gebrochen',sub:'Rechts Ton für Ton'}};

/* Der Weg: Etappen mit Lektionen, Übungen und Melodien in sinnvoller Reihenfolge. Eine Melodie kommt erst, wenn ihre Töne und Hände dran waren,
   und kehrt später mit beiden Händen zurück. lesson = Lektion, act = Übung, info = Text, tune:<id>:<Ziel> = Melodie (r rechts, l links, b beide Hände).
   side:true = läuft neben dem Weg her und wird nie als Nächstes vorgeschlagen. Jede Lektion kommt genau einmal vor, in der Reihenfolge von LESSONS. */
const KID_PATH=[
  {name:'Erste Töne',icon:'🐣',sub:'C, D und E',items:['lesson:k1','lesson:k2','tune:buns:r','act:free']},
  {name:'Fünf Finger',icon:'🖐️',sub:'Lieder mit der rechten Hand',items:['lesson:k3','act:learn','act:find','tune:mary:r','lesson:k4','tune:entchen:r','act:high','lesson:k5','tune:haenschen:r','tune:summ:r']},
  {name:'Noten lesen',icon:'🎼',sub:'Aus Punkten wird Musik',items:['lesson:k6','act:name','act:read','lesson:k7','tune:ode:r','tune:twinkle:r','tune:mond:r']},
  {name:'Die linke Hand',icon:'🫲',sub:'Links lernt dieselben Lieder',items:['lesson:k8','act:readb','tune:buns:l','tune:mary:l','lesson:k9','act:rhythm','tune:entchen:l']},
  {name:'Beide Hände',icon:'🙌',sub:'Deine Lieder, jetzt zu zweit',items:['lesson:k10','tune:funf:b','tune:buns:b','tune:mary:b','tune:entchen:b','lesson:k11','tune:twinkle:b','tune:haenschen:b','tune:summ:b','tune:ode:b','tune:mond:b','lesson:k12']},
  {name:'Links wird lebendig',icon:'🎶',sub:'Zwei Töne, Wechsel und Dreivierteltakt',items:['act:chord','tune:london:b','tune:kuckuck:b','tune:esel:b','act:read2','tune:row:b','tune:clair:b','act:echo']},
  {name:'Grosse Lieder',icon:'🎪',sub:'Schwarze Tasten, Griffe, die ganze Tastatur',items:['tune:jakob:b','tune:mac:b','act:find2','tune:voegel:b','tune:sailor:b','tune:susanna:b','tune:berg:b']}
];
const COURSE=[
  {name:'Ankommen',icon:'🪑',sub:'Sitz, Finger, erste Melodie',items:['info:haltung','lesson:e1','act:learn','act:find','tune:mary:r','info:ueben']},
  {name:'Noten lesen',icon:'🎼',sub:'Violinschlüssel, rechte Hand',items:['act:name','lesson:e2','act:read','tune:ode:r','tune:twinkle:r','info:blatt','act:read2']},
  {name:'Die linke Hand',icon:'🫲',sub:'Bassschlüssel und Rhythmus',items:['info:bass','lesson:e3','act:readb','act:rhythm','tune:mary:l','tune:ode:l']},
  {name:'Beide Hände',icon:'🙌',sub:'Melodie rechts, lange Töne links',items:['lesson:e4','tune:funf:b','tune:mary:b','tune:ode:b','tune:twinkle:b','tune:mond:b']},
  {name:'Akkorde',icon:'🧱',sub:'C, F, G und a-Moll greifen',items:['info:akkorde','lesson:e5','act:chord','tune:kadenz:b','tune:london:b','tune:clair:b','lesson:e6','tune:vier:b','info:pedal']},
  {name:'Walzer und Swing',icon:'🎺',sub:'Dreivierteltakt, Auftakt, Jazz',items:['lesson:e8','tune:grace:b','tune:clementine:b','tune:wiegen:b','lesson:e11','tune:saints:b']},
  {name:'Mehr als fünf Töne',icon:'🪜',sub:'Daumen untersetzen, weite Melodien',items:['lesson:e7','tune:cdur:b','tune:voegel:b','tune:susanna:b','act:find2','tune:gdur:b','tune:fdur:b','tune:auld:b']},
  {name:'Moll und alte Weisen',icon:'🌿',sub:'Dunkle Farben, schwarze Tasten',items:['tune:amoll:b','lesson:e9','tune:greensleeves:b','tune:sailor:b','lesson:e17','tune:scar:b','tune:schwan:b']},
  {name:'Begleiten und Improvisieren',icon:'🎸',sub:'Umkehrungen, Muster, Band',items:['info:symbole','lesson:e13','act:triad','lesson:e14','tune:alberti:b','tune:largo:b','tune:synk:b','lesson:e15','act:jam','info:impro','lesson:e10','tune:blues:b']},
  {name:'Grosse Stücke',icon:'📖',sub:'Von Pachelbel bis Joplin',items:['lesson:e16','tune:kanon:b','tune:morgen:b','tune:berg:b','tune:menuett:b','lesson:e18','tune:gym:b','tune:prelude:b','lesson:e12','tune:elise:b','tune:entertainer:b']},
  {name:'Technik',icon:'🏋️',sub:'Läuft nebenher: Tonleitern, Hanon, Gleichmässigkeit',side:true,items:['tune:hanon1:b','tune:arp:b','tune:ddur:b','tune:emoll:b','tune:hanon2:b','tune:bdur:b','tune:dharm:b','tune:chrom:b']},
  {name:'Lesen und Gehör',icon:'👂',sub:'Läuft nebenher: vom Blatt, hören, nachspielen',side:true,items:['act:sight','act:high','act:echo','act:inter','act:mood','act:echo2','act:free']}
];
/* Tägliches Training: aus jedem Bereich das Nächste, das noch nicht sitzt (js/pianologic.js: dailyPlan). min = ungefähre Minuten */
const TRAINING=[
  {name:'Aufwärmen',icon:'🏋️',min:2,items:['piece:funf','piece:cdur','piece:gdur','piece:hanon1','piece:fdur','piece:amoll','piece:arp','piece:ddur','piece:emoll','piece:hanon2','piece:bdur','piece:dharm','piece:chrom']},
  {name:'Noten',icon:'👀',min:3,items:['act:read','act:sight:1','act:readb','act:sight:2','act:sight:3','act:sight:4','act:sight:5']},
  {name:'Akkorde',icon:'🎸',min:3,items:['act:chord','act:triad:1','act:jam','act:triad:2','act:triad:3','act:triad:4']},
  {name:'Gehör',icon:'👂',min:2,items:['act:echo','act:mood:1','act:inter:1','act:echo2:1','act:inter:2','act:echo2:2','act:mood:2','act:inter:3','act:echo2:3']},
  {name:'Stück',icon:'📖',min:5,items:['piece:mary','piece:ode','piece:twinkle','piece:mond','piece:london','piece:clair','piece:grace','piece:clementine','piece:wiegen','piece:saints','piece:voegel','piece:susanna','piece:auld','piece:greensleeves','piece:sailor','piece:scar','piece:schwan','piece:alberti','piece:largo','piece:synk','piece:blues','piece:kanon','piece:morgen','piece:berg','piece:menuett','piece:gym','piece:prelude','piece:elise','piece:entertainer']}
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
