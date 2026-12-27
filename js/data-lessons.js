/* Geführte Klavier-Lektionen für Kinder und Erwachsene (Ablauf in js/piano-lesson.js). Eine Lektion dauert etwa 5 bis 10 Minuten.
   Schritte:
   {say:'Text', keys:{60:1}, do:[60]}  erklären; keys: Tasten mit Fingernummer zeigen; do: diese Tasten spielen, dann geht es weiter
                                      (any:true = jede Oktave zählt)
   {find:['C','D']}                    Tasten suchen, ohne Hilfe
   {read:[60,62], bass:true}           Note sehen, Taste spielen
   {r:'C4/1 D4/2', l:'…', say:'…'}     vormachen, nachspielen; demo:false = selbst ab Noten; band:'pop' = danach im Takt mit Begleitband;
                                      play:false = direkt mit der Band
   {piece:'ode2', bars:[0,4], hand:'r'} dasselbe mit Takten aus einem Stück; song:'entchen' aus einem Lied
   note:60 zeigt eine Note dazu. {read…} und {find…} zählen nach Fehlern, Spielschritte ebenso. Bestehende ids nicht ändern: daran hängen Ergebnisse. */
/* Was Pia sonst noch sagt. Neue oder geänderte Kindertexte (auch say) müssen aufgenommen werden: scripts/stimmen.py */
const TUTOR={warm:'Zuerst wärmen wir die Finger auf. Das kennst du schon!',read:'Welche Note ist das? Spiel sie!',find:'Findest du die Taste ganz allein?'};
const LESSONS={
kid:[
  {id:'k1',icon:'🐣',title:'Deine ersten drei Töne',goal:'C, D und E finden und spielen',steps:[
    {say:'Hallo, ich bin Pia! Siehst du die zwei schwarzen Tasten? Links davon wohnt das C. Spiel es!',keys:{60:1},do:[60]},
    {say:'Super! Dieses C liegt in der Mitte vom Klavier. Es gibt aber noch mehr. Spiel ein anderes C!',do:[48,72],any:true},
    {say:'Neben dem C wohnt das D, genau zwischen den schwarzen Tasten. Nimm den Finger 2.',keys:{60:1,62:2},do:[62]},
    {say:'Und dann kommt das E, mit dem Finger 3.',keys:{60:1,62:2,64:3},do:[64]},
    {find:['C','E','D','C']},
    {r:'C4/1 D4/2 E4/3:2',say:'Jetzt laufen wir die Treppe hinauf.'},
    {r:'E4/3 D4/2 C4/1:2',say:'Und wieder hinunter.'},
    {r:'C4/1 D4/2 E4/3:2 E4/3 D4/2 C4/1:2 C4/1 D4/2 E4/3:2 E4/3 D4/2 C4/1:2',say:'Jetzt beides zusammen, und die Band spielt mit!',band:'pop',tempo:90}]},
  {id:'k2',icon:'🥐',title:'Dein erstes Lied',goal:'Ein ganzes Lied mit drei Tönen',steps:[
    {find:['E','C','D']},
    {r:'E4/3 D4/2 C4/1:2',say:'So fängt das Lied an. Hör gut zu.'},
    {r:'C4/1:0.5 C4:0.5 C4:0.5 C4:0.5 D4/2:0.5 D4:0.5 D4:0.5 D4:0.5',say:'Jetzt viermal C und viermal D, schön schnell.',tempo:70},
    {r:'E4/3 D4/2 C4/1:2 E4/3 D4/2 C4/1:2 C4/1:0.5 C4:0.5 C4:0.5 C4:0.5 D4/2:0.5 D4:0.5 D4:0.5 D4:0.5 E4/3 D4/2 C4/1:2',say:'Das ganze Lied! Es kommt aus England.',band:'marsch',tempo:80}]},
  {id:'k3',icon:'🖐️',title:'Fünf Finger',goal:'Jeder Finger hat seine Taste',steps:[
    {say:'Heute bekommt jeder Finger eine Taste. Nach dem E kommt das F. Spiel es mit Finger 4.',keys:{60:1,62:2,64:3,65:4},do:[65]},
    {say:'Und der kleine Finger bekommt das G.',keys:{60:1,62:2,64:3,65:4,67:5},do:[67]},
    {find:['F','C','G','E','D']},
    {r:'C4/1 E4/3 G4/5:2',say:'Jetzt hüpfen wir!'},
    {r:'G4/5 F4/4 E4/3 D4/2 C4/1:4',say:'Und die Rutschbahn hinunter.'},
    {r:'C4/1 E4/3 G4/5:2 C4/1 E4/3 G4/5:2 G4/5 F4/4 E4/3 D4/2 C4/1:4',say:'Alles zusammen mit der Band!',band:'pop',tempo:92}]},
  {id:'k4',icon:'🦆',title:'Alle meine Entchen',goal:'Dein erstes grosses Lied',steps:[
    {song:'entchen',bars:[0,2],say:'Das kennst du sicher! Der Anfang geht die Treppe hinauf.'},
    {say:'Jetzt brauchen wir das A. Es wohnt rechts neben dem G. Der kleine Finger macht einen Schritt nach rechts.',keys:{67:4,69:5},do:[69]},
    {song:'entchen',bars:[2,4],say:'Köpfchen in das Wasser! Viermal A, dann G.'},
    {song:'entchen',bars:[6,10],say:'Und so hört das Lied auf.'},
    {song:'entchen',bars:[0,10],say:'Bereit? Die Band wartet auf dich!',band:'pop',tempo:92,demo:false,play:false}]},
  {id:'k5',icon:'⏳',title:'Lang und kurz',goal:'Töne halten und zählen',steps:[
    {r:'C4/1 C4 C4 C4 C4:4',say:'Vier kurze Töne, dann ein langer. Beim langen zählst du: eins, zwei, drei, vier.'},
    {r:'G4/5:2 E4/3:2 G4/5:2 E4/3:2',say:'Kuckuck! Halte jeden Ton, bis du auf zwei gezählt hast.'},
    {song:'haenschen',bars:[0,4],say:'Hänschen klein: kurz, kurz, lang!'},
    {song:'haenschen',bars:[4,8],say:'Und so geht es weiter.'},
    {song:'haenschen',bars:[0,8],say:'Das ganze Lied mit der Band.',band:'marsch',tempo:88,demo:false,play:false}]},
  {id:'k6',icon:'🎼',title:'Noten sind Bilder',goal:'C, D und E in den Noten lesen',steps:[
    {say:'Musik kann man aufschreiben! Diese Note ist das C. Sie hat eine eigene kleine Linie.',note:60,do:[60]},
    {say:'Das D hängt unter der untersten Linie.',note:62,do:[62]},
    {say:'Das E sitzt auf der untersten Linie.',note:64,do:[64]},
    {read:[60,64,62,60,64]},
    {r:'C4 D4 E4 D4 C4:4',say:'Diesmal mache ich nichts vor. Lies die Noten und spiel!',demo:false},
    {r:'E4 E4 D4 D4 C4:4',say:'Und noch einmal ab Noten.',demo:false},
    {r:'C4 D4 E4 D4 C4:4 E4 E4 D4 D4 C4:4',say:'Jetzt spielst du es mit der Band!',band:'pop',tempo:88,demo:false,play:false}]},
  {id:'k7',icon:'🎻',title:'Ode an die Freude',goal:'Ein Lied von Beethoven',steps:[
    {say:'Das F sitzt im untersten Zwischenraum.',note:65,do:[65]},
    {say:'Das G liegt auf der zweiten Linie.',note:67,do:[67]},
    {read:[65,67,64,65,60,67]},
    {piece:'ode2',bars:[0,2],hand:'r',say:'Ein sehr berühmtes Lied! Hör zu.'},
    {piece:'ode2',bars:[2,4],hand:'r',say:'Hier kommt ein langer und dann ein ganz kurzer Ton.'},
    {piece:'ode2',bars:[0,4],hand:'r',say:'Bravo! Jetzt mit der Band.',band:'marsch',tempo:92,demo:false,play:false}]},
  {id:'k8',icon:'🫲',title:'Die linke Hand',goal:'Links kann das auch',steps:[
    {say:'Jetzt ist die linke Hand dran! Der kleine Finger kommt auf das tiefe C.',keys:{48:5},do:[48]},
    {say:'Links ist der Daumen ganz rechts, auf dem G.',keys:{48:5,50:4,52:3,53:2,55:1},do:[55]},
    {l:'C3/5 D3/4 E3/3 F3/2 G3/1:4',say:'Die Treppe hinauf, mit links.'},
    {l:'G3/1 F3/2 E3/3 D3/4 C3/5:4',say:'Und hinunter.'},
    {l:'C3/5:2 G3/1:2 C3/5:2 G3/1:2',say:'Jetzt klingt es wie ein Bär, der tanzt.'},
    {l:'C3/5:2 G3/1:2 C3/5:2 G3/1:2 C3/5 D3/4 E3/3 F3/2 G3/1:2 C3/5:2',say:'Der Bär tanzt mit der Band!',band:'pop',tempo:92}]},
  {id:'k9',icon:'🏓',title:'Ping-Pong',goal:'Die Hände wechseln sich ab',steps:[
    {say:'Leg beide Hände hin: links auf das tiefe C, rechts auf das mittlere C.',keys:{48:5,60:1},do:[48,60]},
    {r:'C4/1 D4/2 E4/3 R R:4',l:'R:4 C3/5 D3/4 E3/3 R',say:'Rechts spielt vor, links antwortet.'},
    {r:'G4/5 E4/3 C4/1 R R:4',l:'R:4 G3/1 E3/3 C3/5 R',say:'Und jetzt hinunter.'},
    {r:'C4/1 D4/2 E4/3 R R:4 G4/5 E4/3 C4/1 R R:4',l:'R:4 C3/5 D3/4 E3/3 R R:4 G3/1 E3/3 C3/5 R',say:'Ping-Pong mit der Band!',band:'pop',tempo:88}]},
  {id:'k10',icon:'🙌',title:'Beide Hände zusammen',goal:'Links hält, rechts spielt',steps:[
    {say:'Spiel beide C genau zusammen.',keys:{48:5,60:1},do:[48,60]},
    {r:'C4/1 D4/2 E4/3 F4/4',l:'C3/5:4',say:'Links bleibt liegen, rechts läuft.'},
    {piece:'entchen2',bars:[0,2],hand:'b',say:'Das sind die Entchen, mit beiden Händen!'},
    {piece:'entchen2',bars:[2,4],hand:'b',say:'Links wechselt vom F zum C.'},
    {piece:'entchen2',bars:[0,4],hand:'b',say:'Jetzt mit der Band. Links nur einmal pro Takt.',band:'pop',tempo:84}]},
  {id:'k11',icon:'⭐',title:'Sternenlied',goal:'Twinkle, Twinkle spielen',steps:[
    {piece:'twinkle2',bars:[0,2],hand:'r',say:'Funkel, funkel, kleiner Stern! Zuerst rechts.'},
    {piece:'twinkle2',bars:[2,4],hand:'r',say:'Und die Treppe hinunter.'},
    {piece:'twinkle2',bars:[0,4],hand:'l',say:'Jetzt die linke Hand allein.'},
    {piece:'twinkle2',bars:[0,4],hand:'b',say:'Beide zusammen. Ganz langsam, ich warte auf dich.'},
    {piece:'twinkle2',bars:[0,4],hand:'b',say:'Und mit der Band!',band:'pop',tempo:80,demo:false,play:false}]},
  {id:'k12',icon:'🎪',title:'Dein Konzert',goal:'Drei Lieder für deine Familie',steps:[
    {say:'Heute gibst du ein Konzert! Hol dein Publikum. Spiel ein C, wenn alle da sind.',do:[60],any:true},
    {song:'entchen',bars:[0,10],say:'Lied Nummer eins: Alle meine Entchen!',band:'pop',tempo:96,demo:false,play:false},
    {piece:'ode2',bars:[0,8],hand:'r',say:'Lied Nummer zwei: Ode an die Freude!',band:'marsch',tempo:92,demo:false,play:false},
    {song:'twinkle',bars:[0,12],say:'Und zum Schluss: Funkel, funkel, kleiner Stern!',band:'pop',tempo:92,demo:false,play:false}]}
],
grown:[
  {id:'e1',icon:'1',title:'Erste Töne im Takt',goal:'Fünffingerlage rechts, erste Melodie mit Band',steps:[
    {say:'Leg den rechten Daumen aufs mittlere C: links neben den zwei schwarzen Tasten, das vierte C von links. Die Hand ist rund, das Handgelenk locker.',keys:{60:1},do:[60]},
    {say:'Jeder Finger hat seine Taste: C, D, E, F, G. Spiel das G mit dem kleinen Finger.',keys:{60:1,62:2,64:3,65:4,67:5},do:[67]},
    {r:'C4/1 D4/2 E4/3 F4/4 G4/5:4',say:'Gleichmässig und verbunden: Lass eine Taste erst los, wenn die nächste klingt.'},
    {r:'E4/3 D4/2 C4/1:2 E4/3 D4/2 C4/1:2',say:'Der Anfang von «Hot Cross Buns».'},
    {r:'E4/3 D4/2 C4/1:2 E4/3 D4/2 C4/1:2 C4/1:0.5 C4:0.5 C4:0.5 C4:0.5 D4/2:0.5 D4:0.5 D4:0.5 D4:0.5 E4/3 D4/2 C4/1:2',say:'Das ganze Stück. Danach spielt die Band mit.',band:'pop',tempo:92}]},
  {id:'e2',icon:'2',title:'Noten lesen',goal:'C bis G im Violinschlüssel, Ode an die Freude',steps:[
    {say:'Das mittlere C hat eine eigene Hilfslinie unter dem System.',note:60,do:[60]},
    {say:'Das G liegt auf der zweiten Linie von unten. Um sie windet sich der Violinschlüssel. Von diesen beiden Tönen aus zählst du die anderen ab.',note:67,do:[67]},
    {read:[60,67,64,62,65,67,62]},
    {piece:'ode2',bars:[0,2],hand:'r',say:'Lies mit: Die Noten steigen und fallen wie die Melodie.'},
    {piece:'ode2',bars:[2,4],hand:'r',say:'Punktierte Viertel: anderthalb Schläge, dann ein halber.'},
    {piece:'ode2',bars:[4,8],hand:'r',say:'Zweiter Teil, diesmal ohne Vorspielen.',demo:false},
    {piece:'ode2',bars:[0,8],hand:'r',say:'Alle acht Takte mit Band.',band:'marsch',tempo:96,demo:false,play:false}]},
  {id:'e3',icon:'3',title:'Die linke Hand',goal:'Bassschlüssel C bis G',steps:[
    {say:'Links liegt der kleine Finger auf dem tiefen C, der Daumen auf dem G.',keys:{48:5,50:4,52:3,53:2,55:1},do:[48]},
    {say:'Im Bassschlüssel umschliessen zwei Punkte die Linie des F.',note:53,bass:true,do:[53]},
    {read:[53,48,55,52,53,50],bass:true},
    {l:'C3/5 D3/4 E3/3 F3/2 G3/1 F3/2 E3/3 D3/4 C3/5:4',say:'Einmal hin und zurück, gleich laut mit allen Fingern.'},
    {l:'C3/5:2 G3/1:2 F3/2:2 G3/1:2 C3/5:2 E3/3:2 G3/1:2 C3/5:2',say:'Eine Basslinie aus Grundtönen.'},
    {l:'C3/5:2 G3/1:2 F3/2:2 G3/1:2 C3/5:2 E3/3:2 G3/1:2 C3/5:2',say:'Jetzt bist du der Bass in der Band.',band:'pop',tempo:92,demo:false,play:false}]},
  {id:'e4',icon:'4',title:'Beide Hände',goal:'Melodie rechts, lange Töne links',steps:[
    {say:'Beide C genau gleichzeitig. Hör, ob es wie ein einziger Ton klingt.',keys:{48:5,60:1},do:[48,60]},
    {piece:'ode2',bars:[0,2],hand:'b',say:'Links nur ein Ton pro Takt. Das Tempo ist egal, die App wartet.'},
    {piece:'ode2',bars:[2,4],hand:'b',say:'Im letzten Takt wechselt links auf den dritten Schlag.'},
    {piece:'ode2',bars:[0,4],hand:'b',say:'Vier Takte am Stück.',demo:false},
    {piece:'ode2',bars:[0,4],hand:'b',say:'Und mit Band. Lieber einen Ton auslassen als den Puls verlieren.',band:'marsch',tempo:80,demo:false,play:false}]},
  {id:'e5',icon:'5',title:'Drei Akkorde',goal:'C, F und G greifen und wechseln',steps:[
    {say:'C-Dur besteht aus C, E und G. Finger 1, 3 und 5, alle drei zusammen.',keys:{60:1,64:3,67:5},do:[60,64,67]},
    {say:'F-Dur: Der Daumen bleibt auf dem C, dazu F und A.',keys:{60:1,65:3,69:5},do:[60,65,69]},
    {say:'G-Dur: Das G bleibt liegen, Daumen auf H, Zeigefinger auf D.',keys:{59:1,62:2,67:5},do:[59,62,67]},
    {piece:'kadenz',bars:[0,4],hand:'r',say:'Die drei Akkorde nacheinander. Such die gemeinsamen Töne.'},
    {piece:'kadenz',bars:[0,4],hand:'b',say:'Links spielt jeweils den Grundton.'},
    {piece:'kadenz',bars:[0,4],hand:'b',say:'Mit Band: vier Schläge Zeit für jeden Wechsel.',band:'ballade',tempo:84,demo:false,play:false}]},
  {id:'e6',icon:'6',title:'Songs begleiten',goal:'Vier Akkorde, unzählige Popsongs',steps:[
    {say:'Neu ist a-Moll: C, E und A.',keys:{60:1,64:2,69:5},do:[60,64,69]},
    {piece:'vier',bars:[0,4],hand:'r',say:'C, G, a-Moll, F: Mit dieser Folge begleitest du sehr viele Popsongs.'},
    {piece:'vier',bars:[0,4],hand:'b',say:'Dazu links der Grundton.'},
    {piece:'vier',bars:[4,9],hand:'r',say:'Jetzt ein Akkord pro Schlag, locker aus dem Handgelenk.'},
    {piece:'vier',bars:[0,9],hand:'b',say:'Zuerst lang, dann im Puls, mit der ganzen Band.',band:'pop',tempo:84,demo:false,play:false}]},
  {id:'e7',icon:'7',title:'Daumen untersetzen',goal:'Die Tonleiter C-Dur',steps:[
    {say:'Eine Oktave hat acht Töne, die Hand nur fünf Finger. Nach dem dritten Finger geht darum der Daumen unter der Hand durch aufs F.',keys:{60:1,62:2,64:3,65:1},do:[65]},
    {r:'C4/1 D4/2 E4/3 F4/1 G4/2:4',say:'Nur diese Stelle. Der Ellbogen bleibt ruhig.'},
    {r:'C5/5 B4/4 A4/3 G4/2 F4/1 E4/3 D4/2 C4/1',say:'Hinunter: Nach dem Daumen steigt der dritte Finger drüber.'},
    {piece:'cdur',bars:[0,4],hand:'r',say:'Die ganze Tonleiter hin und zurück.'},
    {piece:'cdur',bars:[0,4],hand:'r',say:'Gleichmässig im Puls der Band.',band:'pop',tempo:84,demo:false,play:false}]},
  {id:'e8',icon:'8',title:'Im Dreivierteltakt',goal:'Stille Nacht mit beiden Händen',steps:[
    {piece:'stille2',bars:[0,4],hand:'r',say:'Zähl eins, zwei, drei. Die Eins hat das Gewicht.'},
    {piece:'stille2',bars:[0,8],hand:'l',say:'Links zwei Töne zusammen, einen Takt lang gehalten.'},
    {piece:'stille2',bars:[4,8],hand:'r',say:'Hier geht es höher hinauf.'},
    {piece:'stille2',bars:[0,8],hand:'b',say:'Beide Hände, in Ruhe.',demo:false},
    {piece:'stille2',bars:[0,8],hand:'b',say:'Und als Walzer mit Band.',band:'walzer',tempo:84,demo:false,play:false}]},
  {id:'e9',icon:'9',title:'Moll und schwarze Tasten',goal:'Greensleeves',steps:[
    {say:'a-Moll: A, C und E. Eine kleine Terz unten, darum klingt es dunkler als Dur.',keys:{57:1,60:3,64:5},do:[57,60,64]},
    {say:'Gis ist die mittlere der drei schwarzen Tasten. Es zieht zum A zurück.',keys:{68:2,69:3},do:[68]},
    {piece:'greensleeves',bars:[0,4],hand:'r',say:'Die erste Zeile beginnt mit einem Auftakt.'},
    {piece:'greensleeves',bars:[4,8],hand:'r',say:'Zweite Zeile, mit Gis.'},
    {piece:'greensleeves',bars:[0,8],hand:'l',say:'Links ein Ton pro Takt.'},
    {piece:'greensleeves',bars:[0,8],hand:'r',say:'Die Melodie mit der Band.',band:'walzer',tempo:96,demo:false,play:false}]},
  {id:'e10',icon:'10',title:'Blues',goal:'Shuffle links, Ruf rechts',steps:[
    {say:'Der Blues lebt vom B. Es ist die letzte der drei schwarzen Tasten.',keys:{70:4,72:5},do:[70]},
    {r:'C5/5:0.5 Bb4/4:0.5 G4/3 F4/2:0.5 Eb4/1:0.5 C4/1',say:'Der Ruf: fünf Töne der Blues-Tonleiter.'},
    {l:'C3+G3/51 C3+A3/51 C3+G3/51 C3+A3/51',say:'Links wechselt nur ein Finger, das C bleibt.'},
    {piece:'blues',bars:[0,4],hand:'l',say:'Vier Takte lang gleichmässig durchhalten.',demo:false},
    {piece:'blues',bars:[0,4],hand:'r',say:'Und jetzt rufst du, die Band antwortet.',band:'swing',tempo:100}]},
  {id:'e11',icon:'11',title:'When the Saints',goal:'Ein Jazz-Klassiker mit beiden Händen',steps:[
    {piece:'saints',bars:[0,4],hand:'r',say:'Drei Töne Auftakt, dann kommt die Eins.'},
    {piece:'saints',bars:[4,8],hand:'r',say:'Hier wird der Rhythmus dichter.'},
    {piece:'saints',bars:[0,8],hand:'b',say:'Links legt lange Grundtöne darunter.',demo:false},
    {piece:'saints',bars:[8,14],hand:'r',say:'Der Schluss.'},
    {piece:'saints',bars:[0,14],hand:'r',say:'Die ganze Melodie swingt mit der Band.',band:'swing',tempo:120,demo:false,play:false}]},
  {id:'e12',icon:'12',title:'Für Elise',goal:'Der berühmte Anfang',steps:[
    {say:'E und Dis im Wechsel, mit den Fingern 5 und 4. Nur die Finger bewegen sich.',keys:{75:4,76:5},do:[76]},
    {piece:'elise',bars:[0,2],hand:'r',say:'Das Motiv, das alle kennen.'},
    {piece:'elise',bars:[2,4],hand:'r',say:'Zwei Antworten mit der rechten Hand.'},
    {piece:'elise',bars:[0,4],hand:'l',say:'Links gebrochene Akkorde: a-Moll und E-Dur.'},
    {piece:'elise',bars:[0,4],hand:'b',say:'Die Hände geben sich die Töne weiter. Nimm dir Zeit.'}]}
]};
