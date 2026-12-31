/* Inhalte der App: Levels, Themen, Wörter und Sätze.
   Neue Themen einfach in THEMES ergänzen (kind: "words" oder "sentences", level: 1–4). */
const LEVELS=[
  {n:1,icon:'🌱',name:'Level 1',sub:'Erste Wörter'},
  {n:2,icon:'🌿',name:'Level 2',sub:'Mein Alltag'},
  {n:3,icon:'🌳',name:'Level 3',sub:'Die Welt um mich'},
  {n:4,icon:'🏆',name:'Level 4',sub:'Reden und fragen'},
  {n:5,icon:'🚀',name:'Level 5',sub:'Mehr sagen'},
  {n:6,icon:'🌍',name:'Level 6',sub:'Unterwegs in der Welt'},
  {n:7,icon:'💎',name:'Level 7',sub:'Englisch-Profi'}
];

/* Sticker-Album: Sticker mit Sternen freischalten (cost). Packs mit need öffnen sich erst nach bestandenem
   Test dieses Levels. Spezial-Sticker gibt es für bestandene Level-Tests.
   Bestehende Emojis nicht ändern: daran hängt der Spielstand. */
const STICKER_PACKS=[
  {name:'Tierfreunde',cost:10,items:[['🦊','Fuchs'],['🐼','Panda'],['🐨','Koala'],['🦔','Igel'],['🐙','Krake'],['🦋','Schmetterling'],['🐢','Schildkröte'],['🦉','Eule']]},
  {name:'Unterwegs',cost:15,items:[['🏎️','Rennauto'],['🚂','Dampflok'],['🛸','Ufo'],['🚤','Schnellboot'],['🛶','Kanu'],['🏍️','Motorrad'],['🪂','Fallschirm'],['🚡','Gondel']]},
  {name:'Leckereien',cost:20,items:[['🍩','Donut'],['🧁','Cupcake'],['🍉','Wassermelone'],['🥨','Brezel'],['🍿','Popcorn'],['🍭','Lolli'],['🥞','Pfannkuchen'],['🍪','Guetzli']]},
  {name:'Zahlenwelt',cost:25,items:[['🔢','Zahlen'],['➕','Plus'],['➗','Geteilt'],['🧮','Abakus'],['📐','Geodreieck'],['🎲','Würfel'],['💯','Hundert'],['🔷','Raute']]},
  {name:'Fantasie',cost:30,items:[['🧚','Fee'],['🦖','Dino'],['🧜‍♀️','Meerjungfrau'],['🤖','Roboter'],['👽','Ausserirdischer'],['🧙','Zauberer'],['🐲','Drache'],['👻','Gespenst']]},
  {name:'Musik',cost:35,items:[['🎵','Note'],['🎶','Noten'],['🎼','Notenblatt'],['🎹','Klavier'],['🥁','Trommel'],['🎺','Trompete'],['🪇','Rassel'],['🎧','Kopfhörer']]},
  {name:'Unter Wasser',cost:40,need:4,items:[['🐳','Wal'],['🐬','Delfin'],['🦈','Hai'],['🐠','Tropenfisch'],['🪼','Qualle'],['🦭','Robbe'],['🐚','Muschel'],['🦑','Tintenfisch']]},
  {name:'Sport',cost:50,need:5,items:[['🏄','Surfen'],['🧗','Klettern'],['🤸','Turnen'],['🏇','Reiten'],['🛹','Skateboard'],['🥋','Judo'],['🏹','Bogenschiessen'],['🥇','Goldmedaille']]},
  {name:'Weltraum',cost:60,need:6,items:[['🌠','Sternschnuppe'],['🌌','Milchstrasse'],['🪐','Saturn'],['🛰️','Satellit'],['☄️','Komet'],['🌑','Neumond'],['🔭','Teleskop'],['🧑‍🚀','Astronautin']]},
  {name:'Schatzkiste',cost:80,need:7,items:[['💎','Diamant'],['🏆','Pokal'],['🪙','Münze'],['💰','Goldsack'],['🔮','Kristallkugel'],['🗝️','Alter Schlüssel'],['📜','Schatzkarte'],['⚜️','Lilie']]}
];
const LEVEL_STICKERS={1:['🦄','Einhorn'],2:['🌈','Regenbogen'],3:['🐉','Glücksdrache'],4:['👑','Krone'],
  5:['🦚','Pfau'],6:['🗽','Freiheitsstatue'],7:['🏰','Schloss']};
/* Spezial-Sticker für Mathe (bestandener Klassen-Test) und Klavier (fünf Lieder mit beiden Händen). Den Samichlaus gab es früher für Weihnachtslieder: wer ihn hat, behält ihn */
const MATH_LEVEL_STICKERS={1:['🐣','Küken'],2:['🧠','Kluger Kopf'],3:['🚀','Rakete']};
const XMAS_STICKER=['🎅','Samichlaus'], PIANO_STICKER=['🎤','Bühnenstar'], PIANO_STICKER_N=5;
const NUM_EN=['one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen','twenty'];
const NUM_DE=['eins','zwei','drei','vier','fünf','sechs','sieben','acht','neun','zehn','elf','zwölf','dreizehn','vierzehn','fünfzehn','sechzehn','siebzehn','achtzehn','neunzehn','zwanzig'];
const W=(en,de,e)=>({en,de,e});
const S=(en,de,e)=>({en,de,e,s:true});

const THEMES=[
  {id:'animals',level:1,kind:'words',name:'Tiere',icon:'🐾',color:'var(--grass)',items:[
    W('dog','Hund','🐶'),W('cat','Katze','🐱'),W('bird','Vogel','🐦'),W('fish','Fisch','🐟'),
    W('horse','Pferd','🐴'),W('cow','Kuh','🐮'),W('pig','Schwein','🐷'),W('rabbit','Hase','🐰'),
    W('mouse','Maus','🐭'),W('lion','Löwe','🦁'),W('elephant','Elefant','🐘'),W('monkey','Affe','🐵'),
    W('duck','Ente','🦆'),W('frog','Frosch','🐸'),W('sheep','Schaf','🐑'),W('goat','Ziege','🐐'),
    W('chicken','Huhn','🐔'),W('bee','Biene','🐝'),W('snail','Schnecke','🐌')
  ]},
  {id:'colors',level:1,kind:'words',name:'Farben',icon:'🎨',color:'var(--berry)',items:[
    {en:'red',de:'rot',c:'#E53935'},{en:'blue',de:'blau',c:'#1E88E5'},{en:'green',de:'grün',c:'#43A047'},
    {en:'yellow',de:'gelb',c:'#FDD835'},{en:'orange',de:'orange',c:'#FB8C00'},{en:'purple',de:'violett',c:'#8E24AA'},
    {en:'pink',de:'rosa',c:'#F48FB1'},{en:'brown',de:'braun',c:'#795548'},{en:'black',de:'schwarz',c:'#212121'},
    {en:'white',de:'weiss',c:'#FFFFFF'},{en:'grey',de:'grau',c:'#9E9E9E'}
  ]},
  {id:'numbers',level:1,kind:'words',name:'Zahlen 1–20',icon:'🔢',color:'var(--sky)',items:NUM_EN.map((en,i)=>({en,de:NUM_DE[i],n:i+1}))},
  {id:'family',level:1,kind:'words',name:'Familie',icon:'🏠',color:'var(--tang)',items:[
    W('mother','Mutter','👩'),W('father','Vater','👨'),W('sister','Schwester','👧'),W('brother','Bruder','👦'),
    W('baby','Baby','👶'),W('grandma','Grossmutter','👵'),W('grandpa','Grossvater','👴'),W('family','Familie','👨‍👩‍👧')
  ]},
  {id:'body',level:2,kind:'words',name:'Körper',icon:'✋',color:'var(--grape)',items:[
    W('eye','Auge','👁️'),W('ear','Ohr','👂'),W('nose','Nase','👃'),W('mouth','Mund','👄'),
    W('hand','Hand','✋'),W('arm','Arm','💪'),W('leg','Bein','🦵'),W('foot','Fuss','🦶'),W('tooth','Zahn','🦷'),
    W('finger','Finger','👆'),W('tongue','Zunge','👅')
  ]},
  {id:'clothes',level:2,kind:'words',name:'Kleider',icon:'👕',color:'var(--sky)',items:[
    W('T-shirt','T-Shirt','👕'),W('trousers','Hose','👖'),W('dress','Kleid','👗'),W('shoes','Schuhe','👟'),
    W('socks','Socken','🧦'),W('jacket','Jacke','🧥'),W('cap','Kappe','🧢'),W('scarf','Schal','🧣'),W('gloves','Handschuhe','🧤'),
    W('hat','Hut','👒'),W('boots','Stiefel','👢'),W('swimsuit','Badeanzug','🩱')
  ]},
  {id:'food',level:2,kind:'words',name:'Essen & Trinken',icon:'🍎',color:'var(--berry)',items:[
    W('apple','Apfel','🍎'),W('banana','Banane','🍌'),W('strawberry','Erdbeere','🍓'),W('carrot','Karotte','🥕'),
    W('bread','Brot','🍞'),W('cheese','Käse','🧀'),W('egg','Ei','🥚'),W('pizza','Pizza','🍕'),
    W('cake','Kuchen','🍰'),W('ice cream','Glace','🍦'),W('milk','Milch','🥛'),W('water','Wasser','💧'),
    W('orange','Orange','🍊'),W('tomato','Tomate','🍅'),W('potato','Kartoffel','🥔'),W('chocolate','Schokolade','🍫'),W('sandwich','Sandwich','🥪')
  ]},
  {id:'school',level:3,kind:'words',name:'Schule',icon:'🎒',color:'var(--grass)',items:[
    W('school','Schule','🏫'),W('teacher','Lehrerin','👩‍🏫'),W('book','Buch','📕'),W('pencil','Bleistift','✏️'),
    W('crayon','Farbstift','🖍️'),W('scissors','Schere','✂️'),W('ruler','Lineal','📏'),W('school bag','Schultasche','🎒'),W('clock','Uhr','🕒'),
    W('computer','Computer','💻'),W('notebook','Heft','📓'),W('glue','Leim','🧴')
  ]},
  {id:'toys',level:2,kind:'words',name:'Spielsachen',icon:'🧸',color:'var(--tang)',items:[
    W('ball','Ball','⚽'),W('teddy bear','Teddybär','🧸'),W('car','Auto','🚗'),W('bike','Velo','🚲'),
    W('kite','Drachen','🪁'),W('puzzle','Puzzle','🧩'),W('balloon','Ballon','🎈'),W('robot','Roboter','🤖'),W('dice','Würfel','🎲'),
    W('doll','Puppe','🪆'),W('yo-yo','Jo-Jo','🪀'),W('blocks','Bauklötze','🧱')
  ]},
  {id:'shapes',level:1,kind:'words',name:'Formen',icon:'🔺',color:'var(--grape)',items:[
    W('circle','Kreis','⚪'),W('square','Quadrat','🟥'),W('triangle','Dreieck','🔺'),W('star','Stern','⭐'),
    W('heart','Herz','❤️'),W('diamond','Raute','🔷'),W('moon','Mond','🌙')
  ]},
  {id:'house',level:2,kind:'words',name:'Zuhause',icon:'🏡',color:'var(--tang)',items:[
    W('house','Haus','🏠'),W('door','Tür','🚪'),W('window','Fenster','🪟'),W('bed','Bett','🛏️'),
    W('chair','Stuhl','🪑'),W('sofa','Sofa','🛋️'),W('bath','Badewanne','🛁'),W('toilet','WC','🚽'),
    W('lamp','Lampe','💡'),W('key','Schlüssel','🔑')
  ]},
  {id:'transport',level:2,kind:'words',name:'Unterwegs',icon:'🚌',color:'var(--sky)',items:[
    W('bus','Bus','🚌'),W('train','Zug','🚆'),W('plane','Flugzeug','✈️'),W('boat','Schiff','⛵'),
    W('tractor','Traktor','🚜'),W('helicopter','Helikopter','🚁'),W('rocket','Rakete','🚀'),W('taxi','Taxi','🚕'),
    W('scooter','Trottinett','🛴'),W('fire engine','Feuerwehrauto','🚒')
  ]},
  {id:'weather',level:3,kind:'words',name:'Wetter',icon:'🌦️',color:'var(--sky)',items:[
    W('sun','Sonne','☀️'),W('rain','Regen','🌧️'),W('snow','Schnee','❄️'),W('wind','Wind','💨'),
    W('cloud','Wolke','☁️'),W('rainbow','Regenbogen','🌈'),W('lightning','Blitz','⚡'),W('umbrella','Regenschirm','☂️'),
    W('snowman','Schneemann','⛄')
  ]},
  {id:'days',level:3,kind:'words',name:'Wochentage',icon:'📅',color:'var(--grape)',items:[
    {en:'Monday',de:'Montag',t:'Mo'},{en:'Tuesday',de:'Dienstag',t:'Di'},{en:'Wednesday',de:'Mittwoch',t:'Mi'},
    {en:'Thursday',de:'Donnerstag',t:'Do'},{en:'Friday',de:'Freitag',t:'Fr'},{en:'Saturday',de:'Samstag',t:'Sa'},
    {en:'Sunday',de:'Sonntag',t:'So'}
  ]},
  {id:'feelings',level:3,kind:'words',name:'Gefühle',icon:'😊',color:'var(--sun)',items:[
    W('happy','fröhlich','😊'),W('sad','traurig','😢'),W('angry','wütend','😠'),W('scared','ängstlich','😨'),
    W('tired','müde','😴'),W('surprised','überrascht','😲'),W('sick','krank','🤒'),W('silly','albern','🤪')
  ]},
  {id:'zoo',level:3,kind:'words',name:'Im Zoo',icon:'🦒',color:'var(--grass)',items:[
    W('giraffe','Giraffe','🦒'),W('zebra','Zebra','🦓'),W('tiger','Tiger','🐯'),W('bear','Bär','🐻'),
    W('penguin','Pinguin','🐧'),W('crocodile','Krokodil','🐊'),W('snake','Schlange','🐍'),W('kangaroo','Känguru','🦘'),
    W('hippo','Nilpferd','🦛'),W('parrot','Papagei','🦜')
  ]},
  {id:'nature',level:3,kind:'words',name:'Natur',icon:'🌳',color:'var(--grass)',items:[
    W('tree','Baum','🌳'),W('flower','Blume','🌸'),W('mountain','Berg','⛰️'),W('lake','See','🏞️'),
    W('sea','Meer','🌊'),W('leaf','Blatt','🍃'),W('stone','Stein','🪨'),W('beach','Strand','🏖️'),
    W('mushroom','Pilz','🍄'),W('fire','Feuer','🔥')
  ]},
  {id:'sports',level:3,kind:'words',name:'Sport',icon:'⚽',color:'var(--berry)',items:[
    W('football','Fussball','⚽'),W('tennis','Tennis','🎾'),W('basketball','Basketball','🏀'),W('skiing','Skifahren','⛷️'),
    W('swimming','Schwimmen','🏊'),W('cycling','Velofahren','🚴'),W('ice hockey','Eishockey','🏒'),W('volleyball','Volleyball','🏐')
  ]},
  {id:'months',level:4,kind:'words',name:'Monate',icon:'🗓️',color:'var(--tang)',items:[
    {en:'January',de:'Januar',t:'Jan'},{en:'February',de:'Februar',t:'Feb'},{en:'March',de:'März',t:'Mär'},
    {en:'April',de:'April',t:'Apr'},{en:'May',de:'Mai',t:'Mai'},{en:'June',de:'Juni',t:'Jun'},
    {en:'July',de:'Juli',t:'Jul'},{en:'August',de:'August',t:'Aug'},{en:'September',de:'September',t:'Sep'},
    {en:'October',de:'Oktober',t:'Okt'},{en:'November',de:'November',t:'Nov'},{en:'December',de:'Dezember',t:'Dez'}
  ]},

  {id:'s-hello',level:1,kind:'sentences',name:'Hallo & wie geht\'s?',icon:'👋',color:'var(--sun)',items:[
    S('Hello!','Hallo!','👋'),S('Good morning!','Guten Morgen!','🌅'),S('Good night!','Gute Nacht!','🌙'),
    S('Thank you!','Danke!','🙏'),S('I am happy.','Ich bin fröhlich.','😊'),S('I am sad.','Ich bin traurig.','😢'),
    S('I am tired.','Ich bin müde.','😴'),S('I am hungry.','Ich habe Hunger.','😋')
  ]},
  {id:'s-like',level:2,kind:'sentences',name:'I like …',icon:'❤️',color:'var(--berry)',items:[
    S('I like apples.','Ich mag Äpfel.','❤️🍎'),S('I like dogs.','Ich mag Hunde.','❤️🐶'),
    S('I like pizza.','Ich mag Pizza.','❤️🍕'),S('I like ice cream.','Ich mag Glace.','❤️🍦'),
    S('I like football.','Ich mag Fussball.','❤️⚽'),S('I don\'t like carrots.','Ich mag keine Karotten.','👎🥕'),
    S('I don\'t like spiders.','Ich mag keine Spinnen.','👎🕷️'),S('I don\'t like rain.','Ich mag keinen Regen.','👎🌧️')
  ]},
  {id:'s-have',level:2,kind:'sentences',name:'I have …',icon:'🤲',color:'var(--grass)',items:[
    S('I have a dog.','Ich habe einen Hund.','🐶'),S('I have a cat.','Ich habe eine Katze.','🐱'),
    S('I have a bike.','Ich habe ein Velo.','🚲'),S('I have a sister.','Ich habe eine Schwester.','👧'),
    S('I have two brothers.','Ich habe zwei Brüder.','👦👦'),S('I have three balloons.','Ich habe drei Ballone.','🎈🎈🎈'),
    S('I have a teddy bear.','Ich habe einen Teddybär.','🧸')
  ]},
  {id:'s-is',level:3,kind:'sentences',name:'The … is …',icon:'🔍',color:'var(--sky)',items:[
    S('The apple is red.','Der Apfel ist rot.','🍎'),S('The banana is yellow.','Die Banane ist gelb.','🍌'),
    S('The frog is green.','Der Frosch ist grün.','🐸'),S('The elephant is big.','Der Elefant ist gross.','🐘'),
    S('The mouse is small.','Die Maus ist klein.','🐭'),S('The ice cream is cold.','Die Glace ist kalt.','🍦❄️'),
    S('The sun is hot.','Die Sonne ist heiss.','☀️🔥')
  ]},
  {id:'s-can',level:3,kind:'sentences',name:'I can …',icon:'💪',color:'var(--tang)',items:[
    S('I can run.','Ich kann rennen.','🏃'),S('I can swim.','Ich kann schwimmen.','🏊'),
    S('I can sing.','Ich kann singen.','🎤'),S('I can dance.','Ich kann tanzen.','💃'),
    S('I can read.','Ich kann lesen.','📖'),S('I can draw.','Ich kann zeichnen.','🎨'),
    S('I can ride a bike.','Ich kann Velo fahren.','🚴'),S('I can climb.','Ich kann klettern.','🧗')
  ]},
  {id:'s-time',level:4,kind:'sentences',name:'Wie spät ist es?',icon:'🕒',color:'var(--grass)',items:[
    S('It\'s one o\'clock.','Es ist ein Uhr.','🕐'),S('It\'s three o\'clock.','Es ist drei Uhr.','🕒'),
    S('It\'s five o\'clock.','Es ist fünf Uhr.','🕔'),S('It\'s six o\'clock.','Es ist sechs Uhr.','🕕'),
    S('It\'s eight o\'clock.','Es ist acht Uhr.','🕗'),S('It\'s nine o\'clock.','Es ist neun Uhr.','🕘'),
    S('It\'s twelve o\'clock.','Es ist zwölf Uhr.','🕛')
  ]},
  {id:'s-ask',level:4,kind:'sentences',name:'Fragen',icon:'❓',color:'var(--berry)',items:[
    S('Where is the cat?','Wo ist die Katze?','❓🐱'),S('Where is my ball?','Wo ist mein Ball?','❓⚽'),
    S('Where is Mum?','Wo ist Mama?','❓👩'),S('What is your name?','Wie heisst du?','📛❓'),
    S('How old are you?','Wie alt bist du?','🎂❓'),S('Can I have an apple, please?','Kann ich bitte einen Apfel haben?','🙋🍎'),
    S('Can I have some water, please?','Kann ich bitte Wasser haben?','🙋💧'),S('Can I have an ice cream, please?','Kann ich bitte eine Glace haben?','🙋🍦')
  ]},
  {id:'s-meet',level:4,kind:'sentences',name:'Kennenlernen',icon:'🤝',color:'var(--grape)',items:[
    S('My name is Tom.','Ich heisse Tom.','📛👦'),S('I am eight years old.','Ich bin acht Jahre alt.','🎂'),
    S('Nice to meet you!','Freut mich!','🤝'),S('Where do you live?','Wo wohnst du?','🏠❓'),
    S('I live in Switzerland.','Ich wohne in der Schweiz.','🇨🇭'),S('Do you have a pet?','Hast du ein Haustier?','🐾❓'),
    S('Yes, I have a dog.','Ja, ich habe einen Hund.','✅🐶'),S('See you tomorrow!','Bis morgen!','👋🌅')
  ]},
  {id:'s-day',level:3,kind:'sentences',name:'Mein Tag',icon:'⏰',color:'var(--sun)',items:[
    S('I wake up.','Ich wache auf.','⏰'),S('I brush my teeth.','Ich putze meine Zähne.','🪥'),
    S('I eat breakfast.','Ich esse Frühstück.','🥣'),S('I go to school.','Ich gehe in die Schule.','🏫'),
    S('I play with my friends.','Ich spiele mit meinen Freunden.','👫⚽'),S('I do my homework.','Ich mache meine Hausaufgaben.','📝'),
    S('I take a bath.','Ich nehme ein Bad.','🛁'),S('I go to bed.','Ich gehe ins Bett.','🛏️')
  ]},
  {id:'s-weather',level:4,kind:'sentences',name:'Wie ist das Wetter?',icon:'🌈',color:'var(--sky)',items:[
    S('It is sunny.','Es ist sonnig.','☀️'),S('It is raining.','Es regnet.','🌧️'),
    S('It is snowing.','Es schneit.','❄️'),S('It is windy.','Es ist windig.','💨'),
    S('It is cloudy.','Es ist bewölkt.','☁️'),S('It is cold.','Es ist kalt.','🥶'),
    S('It is hot.','Es ist heiss.','🥵'),S("What's the weather like?",'Wie ist das Wetter?','❓🌦️')
  ]},

  /* Level 5 */
  {id:'jobs',level:5,kind:'words',name:'Berufe',icon:'🧑‍🚒',color:'var(--tang)',items:[
    W('doctor','Ärztin','👩‍⚕️'),W('farmer','Bauer','🧑‍🌾'),W('cook','Koch','🧑‍🍳'),W('firefighter','Feuerwehrfrau','🧑‍🚒'),
    W('police officer','Polizist','👮'),W('pilot','Pilot','🧑‍✈️'),W('astronaut','Astronautin','🧑‍🚀'),W('artist','Künstlerin','🧑‍🎨'),
    W('singer','Sänger','🧑‍🎤'),W('mechanic','Mechanikerin','🧑‍🔧')
  ]},
  {id:'opposites',level:5,kind:'words',name:'Gegensätze',icon:'↔️',color:'var(--grape)',items:[
    W('hot','heiss','🔥'),W('cold','kalt','🧊'),W('fast','schnell','🐆'),W('slow','langsam','🐢'),
    W('day','Tag','🌞'),W('night','Nacht','🌃'),W('up','oben','⬆️'),W('down','unten','⬇️'),
    W('loud','laut','📢'),W('quiet','leise','🤫'),W('open','offen','🔓'),W('closed','geschlossen','🔒')
  ]},
  {id:'s-doing',level:5,kind:'sentences',name:'Was machst du gerade?',icon:'🏃',color:'var(--grass)',items:[
    S('I am running.','Ich renne gerade.','🏃'),S('I am eating.','Ich esse gerade.','🍽️'),
    S('I am sleeping.','Ich schlafe gerade.','😴'),S('I am reading a book.','Ich lese gerade ein Buch.','📖'),
    S('I am drawing a picture.','Ich zeichne gerade ein Bild.','✏️🖼️'),S('I am singing a song.','Ich singe gerade ein Lied.','🎵'),
    S('I am cooking.','Ich koche gerade.','🍳'),S('What are you doing?','Was machst du gerade?','❓🤷')
  ]},
  {id:'s-want',level:5,kind:'sentences',name:'Ich will, ich brauche',icon:'🙋',color:'var(--sky)',items:[
    S('I want a drink.','Ich will etwas trinken.','🥤'),S('I want to play.','Ich will spielen.','🎮'),
    S('I need help.','Ich brauche Hilfe.','🆘'),S('I need a pencil.','Ich brauche einen Bleistift.','✏️'),
    S('I want to go home.','Ich will nach Hause gehen.','🏠'),S('I am thirsty.','Ich habe Durst.','💧'),
    S('I am cold.','Mir ist kalt.','🥶'),S('Can you help me, please?','Kannst du mir bitte helfen?','🙏')
  ]},

  /* Level 6 */
  {id:'town',level:6,kind:'words',name:'In der Stadt',icon:'🏙️',color:'var(--sky)',items:[
    W('shop','Laden','🏪'),W('hospital','Spital','🏥'),W('station','Bahnhof','🚉'),W('library','Bibliothek','📚'),
    W('bank','Bank','🏦'),W('church','Kirche','⛪'),W('castle','Schloss','🏰'),W('playground','Spielplatz','🛝'),
    W('museum','Museum','🏛️'),W('cinema','Kino','🎬'),W('restaurant','Restaurant','🍽️'),W('post office','Post','🏤')
  ]},
  {id:'countries',level:6,kind:'words',name:'Länder',icon:'🗺️',color:'var(--berry)',items:[
    W('Switzerland','Schweiz','🇨🇭'),W('Germany','Deutschland','🇩🇪'),W('France','Frankreich','🇫🇷'),W('Italy','Italien','🇮🇹'),
    W('Britain','Grossbritannien','🇬🇧'),W('America','Amerika','🇺🇸'),W('Spain','Spanien','🇪🇸'),W('Japan','Japan','🇯🇵'),
    W('China','China','🇨🇳'),W('Brazil','Brasilien','🇧🇷')
  ]},
  {id:'s-way',level:6,kind:'sentences',name:'Den Weg zeigen',icon:'🧭',color:'var(--grass)',items:[
    S('Go straight on.','Geh geradeaus.','⬆️'),S('Turn left.','Bieg links ab.','⬅️'),
    S('Turn right.','Bieg rechts ab.','➡️'),S('Where is the station?','Wo ist der Bahnhof?','🚉❓'),
    S('It is near the park.','Es ist beim Park.','🌳📍'),S('Stop here.','Halt hier an.','🛑'),
    S('Cross the street.','Überquere die Strasse.','🚸'),S('It is not far.','Es ist nicht weit.','👣')
  ]},
  {id:'s-past',level:6,kind:'sentences',name:'Gestern',icon:'⏪',color:'var(--tang)',items:[
    S('Yesterday I played football.','Gestern habe ich Fussball gespielt.','⚽'),S('I went to the zoo.','Ich bin in den Zoo gegangen.','🦁'),
    S('I ate a pizza.','Ich habe eine Pizza gegessen.','🍕'),S('I saw a rainbow.','Ich habe einen Regenbogen gesehen.','🌈'),
    S('I was very happy.','Ich war sehr fröhlich.','😊'),S('We watched a film.','Wir haben einen Film geschaut.','🎬'),
    S('I visited my grandma.','Ich habe meine Grossmutter besucht.','👵'),S('It was sunny.','Es war sonnig.','☀️')
  ]},

  /* Level 7 */
  {id:'music',level:7,kind:'words',name:'Musik',icon:'🎸',color:'var(--berry)',items:[
    W('guitar','Gitarre','🎸'),W('piano','Klavier','🎹'),W('drum','Trommel','🥁'),W('violin','Geige','🎻'),
    W('trumpet','Trompete','🎺'),W('saxophone','Saxofon','🎷'),W('accordion','Handorgel','🪗'),W('banjo','Banjo','🪕')
  ]},
  {id:'space',level:7,kind:'words',name:'Weltall',icon:'🪐',color:'var(--grape)',items:[
    W('earth','Erde','🌍'),W('moon','Mond','🌕'),W('star','Stern','🌟'),W('planet','Planet','🪐'),
    W('rocket','Rakete','🚀'),W('comet','Komet','☄️'),W('telescope','Teleskop','🔭'),W('satellite','Satellit','🛰️'),
    W('alien','Ausserirdischer','👽')
  ]},
  {id:'s-future',level:7,kind:'sentences',name:'Morgen',icon:'⏩',color:'var(--sky)',items:[
    S('Tomorrow I will go swimming.','Morgen gehe ich schwimmen.','🏊'),S('I will be a doctor.','Ich werde Ärztin.','👩‍⚕️'),
    S('We will go on holiday.','Wir werden in die Ferien fahren.','✈️🏖️'),S('It will rain tomorrow.','Morgen wird es regnen.','🌧️'),
    S('I will call my friend.','Ich werde meine Freundin anrufen.','📞'),S('We will have a party.','Wir werden ein Fest feiern.','🎉'),
    S('I will learn to ski.','Ich werde Skifahren lernen.','⛷️'),S('I will read a new book.','Ich werde ein neues Buch lesen.','📚')
  ]},
  {id:'s-compare',level:7,kind:'sentences',name:'Vergleichen',icon:'⚖️',color:'var(--tang)',items:[
    S('An elephant is bigger than a mouse.','Ein Elefant ist grösser als eine Maus.','🐘🐭'),
    S('A cheetah is faster than a snail.','Ein Gepard ist schneller als eine Schnecke.','🐆🐌'),
    S('The sun is hotter than the moon.','Die Sonne ist heisser als der Mond.','☀️🌙'),
    S('My brother is taller than me.','Mein Bruder ist grösser als ich.','👦📏'),
    S('Winter is colder than summer.','Der Winter ist kälter als der Sommer.','❄️🌞'),
    S('A plane is faster than a car.','Ein Flugzeug ist schneller als ein Auto.','✈️🚗'),
    S('The blue whale is the biggest animal.','Der Blauwal ist das grösste Tier.','🐋'),
    S('This is the best day ever!','Das ist der beste Tag überhaupt!','🥳')
  ]}
];

/* Geschichten: Seiten mit Bild, englischem Satz und deutscher Hilfe, danach Verständnisfragen.
   a = Index der richtigen Antwort in options. Bestehende ids nicht ändern (Ergebnis hängt daran). */
const P=(en,de,e)=>({en,de,e});
const Q=(q,de,options,a=0)=>({q,de,options,a});
const STORIES=[
  {id:'zoo-day',level:3,title:'Tom im Zoo',icon:'🦁',pages:[
    P('This is Tom. Tom is eight years old.','Das ist Tom. Tom ist acht Jahre alt.','👦'),
    P('Today Tom goes to the zoo with his dad.','Heute geht Tom mit seinem Papa in den Zoo.','👨👦🚌'),
    P('Tom sees a big elephant.','Tom sieht einen grossen Elefanten.','🐘'),
    P('The monkeys are funny. Tom laughs.','Die Affen sind lustig. Tom lacht.','🐒😂'),
    P('Tom is hungry. He eats an ice cream.','Tom hat Hunger. Er isst eine Glace.','🍦'),
    P('What a great day!','Was für ein toller Tag!','🌅😊')
  ],questions:[
    Q('How old is Tom?','Wie alt ist Tom?',['eight','six','ten']),
    Q('Who goes to the zoo with Tom?','Wer geht mit Tom in den Zoo?',['his dad','his sister','his teacher']),
    Q('What does Tom see?','Was sieht Tom?',['an elephant','a tiger','a penguin']),
    Q('What does Tom eat?','Was isst Tom?',['an ice cream','a pizza','an apple'])
  ]},
  {id:'birthday',level:3,title:'Lenas Geburtstag',icon:'🎂',pages:[
    P("Today is Lena's birthday.",'Heute hat Lena Geburtstag.','🎂👧'),
    P('She is nine years old.','Sie ist neun Jahre alt.','🎈'),
    P('Her friends come to the party.','Ihre Freunde kommen zum Fest.','👧👦🎉'),
    P('They play games and dance.','Sie spielen und tanzen.','🎲💃'),
    P('Grandma brings a big chocolate cake.','Grossmutter bringt einen grossen Schokoladenkuchen.','👵🍰'),
    P('Lena gets a red bike. She is very happy.','Lena bekommt ein rotes Velo. Sie ist sehr fröhlich.','🚲😊')
  ],questions:[
    Q('How old is Lena?','Wie alt ist Lena?',['nine','eight','seven']),
    Q('Who brings the cake?','Wer bringt den Kuchen?',['Grandma','Mum','Tom']),
    Q('What colour is the bike?','Welche Farbe hat das Velo?',['red','blue','green']),
    Q('How is Lena?','Wie geht es Lena?',['happy','sad','tired'])
  ]},
  {id:'snow-day',level:4,title:'Ein Tag im Schnee',icon:'⛄',pages:[
    P('It is winter. It is very cold.','Es ist Winter. Es ist sehr kalt.','❄️🥶'),
    P('Max puts on his scarf and gloves.','Max zieht seinen Schal und seine Handschuhe an.','🧣🧤'),
    P('He goes outside with his sister Mia.','Er geht mit seiner Schwester Mia nach draussen.','👦👧'),
    P('They build a big snowman.','Sie bauen einen grossen Schneemann.','⛄'),
    P('The snowman has a carrot nose.','Der Schneemann hat eine Karottennase.','🥕⛄'),
    P('Then they drink hot chocolate at home.','Dann trinken sie zu Hause heisse Schokolade.','☕🏠')
  ],questions:[
    Q('What is the weather like?','Wie ist das Wetter?',['cold','hot','windy']),
    Q('Who is Mia?','Wer ist Mia?',['his sister','his mum','his friend']),
    Q('What do they build?','Was bauen sie?',['a snowman','a house','a car']),
    Q("What is the snowman's nose?",'Was ist die Nase des Schneemanns?',['a carrot','a banana','a stone'])
  ]},
  {id:'where-luna',level:4,title:'Wo ist Luna?',icon:'🐱',pages:[
    P('Emma has a little cat. Her name is Luna.','Emma hat eine kleine Katze. Sie heisst Luna.','👧🐱'),
    P('One morning Luna is not there.','Eines Morgens ist Luna nicht da.','🌅❓'),
    P('Emma looks under the bed. No Luna!','Emma schaut unter das Bett. Keine Luna!','🛏️❌'),
    P('She looks in the garden. No Luna!','Sie schaut im Garten. Keine Luna!','🌳❌'),
    P('Then Emma hears a sound: Meow!','Dann hört Emma ein Geräusch: Miau!','👂🐱'),
    P('Luna is in the box with the toys!','Luna ist in der Kiste mit den Spielsachen!','📦🧸🐱')
  ],questions:[
    Q('What is Luna?','Was ist Luna?',['a cat','a dog','a rabbit']),
    Q('Where does Emma look first?','Wo schaut Emma zuerst?',['under the bed','in the kitchen','in the car']),
    Q('What does Emma hear?','Was hört Emma?',['Meow!','Woof!','Quack!']),
    Q('Where is Luna?','Wo ist Luna?',['in the box','on the bed','in the tree'])
  ]},
  {id:'beach-holiday',level:5,title:'Ferien am Meer',icon:'🏖️',pages:[
    P('It is summer. Ben and his family are on holiday.','Es ist Sommer. Ben und seine Familie sind in den Ferien.','☀️👨‍👩‍👦'),
    P('They go to the beach every day.','Sie gehen jeden Tag an den Strand.','🏖️'),
    P('Ben swims in the sea with his dad.','Ben schwimmt mit seinem Papa im Meer.','🏊🌊'),
    P('His mum reads a book under an umbrella.','Seine Mama liest ein Buch unter einem Sonnenschirm.','👩📖⛱️'),
    P('Ben finds a little crab. It is red.','Ben findet eine kleine Krabbe. Sie ist rot.','🦀'),
    P('In the evening they eat fish and ice cream.','Am Abend essen sie Fisch und Glace.','🐟🍦')
  ],questions:[
    Q('What season is it?','Welche Jahreszeit ist es?',['summer','winter','autumn']),
    Q('Who swims with Ben?','Wer schwimmt mit Ben?',['his dad','his mum','his sister']),
    Q('What does Ben find?','Was findet Ben?',['a crab','a fish','a ball']),
    Q('What colour is the crab?','Welche Farbe hat die Krabbe?',['red','green','blue'])
  ]},
  {id:'moon-trip',level:7,title:'Reise zum Mond',icon:'🚀',pages:[
    P('Anna wants to be an astronaut.','Anna will Astronautin werden.','👧🧑‍🚀'),
    P('One night she builds a rocket in the garden.','Eines Nachts baut sie eine Rakete im Garten.','🌙🚀'),
    P('Three, two, one … the rocket flies to the moon!','Drei, zwei, eins … die Rakete fliegt zum Mond!','🚀🌕'),
    P('On the moon she meets a friendly alien.','Auf dem Mond trifft sie einen freundlichen Ausserirdischen.','👽👋'),
    P('They play football with a small stone.','Sie spielen Fussball mit einem kleinen Stein.','⚽🪨'),
    P('Then Anna flies home. What a great dream!','Dann fliegt Anna nach Hause. Was für ein toller Traum!','🏠😴')
  ],questions:[
    Q('What does Anna want to be?','Was will Anna werden?',['an astronaut','a doctor','a teacher']),
    Q('Where does she build the rocket?','Wo baut sie die Rakete?',['in the garden','in the kitchen','at school']),
    Q('Who does she meet on the moon?','Wen trifft sie auf dem Mond?',['an alien','a dog','her grandma']),
    Q('What do they play?','Was spielen sie?',['football','tennis','hide and seek'])
  ]}
];

/* Gespräche: eine Figur sagt etwas (say, de), das Kind antwortet frei.
   answers: mögliche Antworten (Kleinschreibung, ohne Satzzeichen) mit Platzhaltern
   {name} {number} {color} {animal} {food} {weather} {any}; was dort gesagt wird, kann die Figur
   später verwenden ({name} im Satz der Figur). example: Beispielantwort als Hilfe. */
const T_=(say,de,answers,example,hint)=>({say,de,answers,example,hint});
const DIALOGS=[
  {id:'hello',level:1,title:'Hallo, Leo!',icon:'🦁',who:'Leo',face:'🦁',turns:[
    T_("Hello! I am Leo. What's your name?",'Hallo! Ich bin Leo. Wie heisst du?',['my name is {name}','i am {name}','{name}'],'My name is Mia.','Ich heisse …'),
    T_('Nice to meet you, {name}! How are you?','Freut mich, {name}! Wie geht es dir?',['fine','good','great','happy','ok','okay','tired','sad','not bad'],'I am fine, thank you.','Mir geht es gut.'),
    T_('How old are you?','Wie alt bist du?',['{number}'],'I am eight.','Ich bin … Jahre alt.'),
    T_('Wow! Goodbye, {name}!','Toll! Tschüss, {name}!',['goodbye','bye','see you'],'Goodbye!','Tschüss!')
  ]},
  {id:'favourites',level:2,title:'Was magst du?',icon:'🐼',who:'Pia',face:'🐼',turns:[
    T_("Hi! I'm Pia. What is your favourite colour?",'Hallo! Ich bin Pia. Was ist deine Lieblingsfarbe?',['{color}'],'My favourite colour is blue.','Meine Lieblingsfarbe ist …'),
    T_('{color}! Nice! What is your favourite animal?','{color}! Schön! Was ist dein Lieblingstier?',['{animal}'],'I like dogs.','Ich mag …'),
    T_('Cool! Do you like pizza?','Cool! Magst du Pizza?',['yes','no','i do','i like pizza',"i don't"],'Yes, I do!','Ja! / Nein.'),
    T_('What food do you like?','Welches Essen magst du?',['{food}'],'I like apples.','Ich mag …'),
    T_('Yummy! Bye bye!','Lecker! Tschüss!',['goodbye','bye','see you'],'Bye bye!','Tschüss!')
  ]},
  {id:'shop',level:3,title:'Im Laden',icon:'🛒',who:'Herr Brown',face:'👨‍🦳',turns:[
    T_('Hello! Can I help you?','Hallo! Kann ich dir helfen?',['{food}'],'Can I have an apple, please?','Kann ich bitte … haben?'),
    T_('Here you are. Anything else?','Bitte schön. Sonst noch etwas?',['no','yes','{food}','nothing'],'No, thank you.','Nein, danke.'),
    T_("That's two francs, please.",'Das macht zwei Franken, bitte.',['here you are','here','thank you','thanks','okay'],'Here you are.','Bitte schön.'),
    T_('Thank you! Have a nice day!','Danke! Einen schönen Tag!',['thank you','thanks','bye','goodbye','you too'],'Thank you! Goodbye!','Danke! Tschüss!')
  ]},
  {id:'weather-talk',level:4,title:'Was machen wir heute?',icon:'🌦️',who:'Sam',face:'🧒',turns:[
    T_("Good morning! What's the weather like today?",'Guten Morgen! Wie ist das Wetter heute?',['{weather}'],'It is sunny.','Es ist …'),
    T_('Oh, it is {weather}! What do you want to do today?','Oh, es ist {weather}! Was willst du heute machen?',['i want to {any}',"i'd like to {any}",'play {any}','go {any}','{any}'],'I want to play football.','Ich will …'),
    T_('That sounds great! Can I come too?','Das klingt super! Darf ich mitkommen?',['yes','sure','of course','okay','no'],'Yes, of course!','Ja, klar!'),
    T_('Yay! See you later!','Juhu! Bis später!',['see you','bye','goodbye','later'],'See you later!','Bis später!')
  ]},
  {id:'doctor',level:5,title:'Beim Arzt',icon:'🩺',who:'Dr. Lee',face:'👩‍⚕️',turns:[
    T_("Hello! What's the matter?",'Hallo! Was fehlt dir?',['{body}','i am sick','i feel sick','i have a cold','i am ill'],'My head hurts.','Mein … tut weh.'),
    T_('Oh, your {body}! Let me see. How old are you?','Oh, dein … ! Lass mich schauen. Wie alt bist du?',['{number}'],'I am eight.','Ich bin … Jahre alt.'),
    T_('Do you eat fruit and vegetables?','Isst du Früchte und Gemüse?',['yes','no','sometimes','i do',"i don't",'{food}'],'Yes, I do!','Ja!'),
    T_('Good! Drink some water and go to bed early.','Gut! Trink etwas Wasser und geh früh ins Bett.',['okay','ok','thank you','thanks','yes','i will'],'Okay, thank you!','Okay, danke!'),
    T_('Get well soon! Goodbye!','Gute Besserung! Auf Wiedersehen!',['goodbye','bye','thank you','thanks'],'Thank you! Goodbye!','Danke! Tschüss!')
  ]},
  {id:'directions',level:6,title:'Wo ist der Bahnhof?',icon:'🧭',who:'Kim',face:'👩‍🦰',turns:[
    T_('Excuse me! Where is the station, please?','Entschuldigung! Wo ist bitte der Bahnhof?',['straight','left','right','over there','near','next to','it is {any}'],'Go straight on and turn left.','Geh geradeaus und dann links.'),
    T_('Thank you! Is it far?','Danke! Ist es weit?',['no','yes','not far','near','{number} minutes','close'],'No, it is not far.','Nein, es ist nicht weit.'),
    T_('Great! Where are you from?','Super! Woher kommst du?',['{country}'],'I am from Switzerland.','Ich komme aus …'),
    T_('Oh, {country}! Cool! Have a nice day!','Oh, {country}! Cool! Einen schönen Tag!',['you too','thank you','thanks','bye','goodbye'],'You too! Bye!','Dir auch! Tschüss!')
  ]}
];
