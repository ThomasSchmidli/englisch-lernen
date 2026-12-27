/* Vorlesen mit aufgenommenen Stimmen: Emma (Englisch) und Pia (Deutsch). Aufnahmen in audio/stimme/<sprache>.bin, Verzeichnis VOICE in
   js/data-voice.js, erzeugt von scripts/stimmen.py. Fehlt eine Aufnahme oder geht das Abspielen nicht, liest die Stimme des Geräts.
   Gespielt wird über ein einziges Audio-Element: Safari erlaubt Ton ohne Antippen nur, wenn genau dieses Element beim Antippen schon lief. */
const VO={el:null,packs:{},seq:0,url:null,free:false};
const SILENCE='data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQIAAAAAAA==';
const VOICE_WAIT=1500;   // so lange auf die Aufnahmen warten, wenn sie noch laden
const hasVoice=(lang,text)=>!!(VOICE[lang]&&Object.hasOwn(VOICE[lang],text));
function voicePack(lang){
  return VO.packs[lang]||(VO.packs[lang]=fetch(`audio/stimme/${lang}.bin`).then(r=>{if(!r.ok) throw new Error('Stimme '+r.status); return r.arrayBuffer();})
    .catch(e=>{delete VO.packs[lang]; throw e;}));
}
function voiceEl(){if(!VO.el){VO.el=new Audio(); VO.el.preload='auto';} return VO.el;}
/* Beim Antippen das Audio-Element freischalten */
function voiceUnlock(){
  if(VO.free) return; const a=voiceEl(); if(!a.paused) return;
  a.onended=null; a.src=SILENCE; a.play().then(()=>{VO.free=true;}).catch(()=>{});
}
['click','touchend','keydown'].forEach(t=>addEventListener(t,voiceUnlock,true));
function stopVoice(){
  VO.seq++; if(VO.el&&!VO.el.paused) VO.el.pause();
  if('speechSynthesis' in window) speechSynthesis.cancel();
}
/* Text vorlesen: Aufnahme, sonst device() (Stimme des Geräts); start(Sekunden): wenn es losgeht, end: wenn fertig gesprochen */
function playVoice(lang,text,{rate=1,start,end,device}={}){
  stopVoice(); const s=VO.seq, mine=()=>s===VO.seq;
  if(!hasVoice(lang,text)) return device();
  const wait=new Promise((_,no)=>setTimeout(()=>no(new Error('Stimme lädt noch')),VOICE_WAIT));
  Promise.race([voicePack(lang),wait]).then(buf=>{
    if(!mine()) return;
    const [at,len]=VOICE[lang][text], a=voiceEl();
    if(VO.url) URL.revokeObjectURL(VO.url);
    VO.url=URL.createObjectURL(new Blob([buf.slice(at,at+len)],{type:'audio/mpeg'}));
    a.src=VO.url; a.defaultPlaybackRate=a.playbackRate=rate; a.preservesPitch=a.webkitPreservesPitch=true;
    a.onended=()=>{if(mine()&&end) end();};
    return a.play().then(()=>{VO.free=true; if(mine()&&start) start(a.duration||len/5000);});
  }).catch(()=>{if(mine()) device();});
}
/* Aufnahmen gleich nach dem Start holen, damit das erste Wort nicht warten muss */
addEventListener('load',()=>setTimeout(()=>['en','de'].forEach(l=>voicePack(l).catch(()=>{})),300));
