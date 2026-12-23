/* Echtes Klavier hören: Tonerkennung aus dem Mikrofon und MIDI-Nachrichten (reine Logik, geprüft von scripts/test.js).
   Idee: Beim Anschlag steigt die Lautstärke sprunghaft. Dann wird das Klangspektrum kurz nach dem Anschlag mit dem
   davor verglichen. Was neu dazugekommen ist, sind die neu gespielten Töne. So stören Töne nicht, die noch nachklingen,
   und auch derselbe Ton zweimal hintereinander wird erkannt. */
const PITCH_LO=36, PITCH_HI=96;   // C2 bis C7

/* Schnelle Fourier-Transformation (Länge = Zweierpotenz), arbeitet direkt in re/im */
function fft(re,im){
  const n=re.length;
  for(let i=1,j=0;i<n;i++){
    let b=n>>1; for(;j&b;b>>=1) j^=b; j^=b;
    if(i<j){let t=re[i]; re[i]=re[j]; re[j]=t; t=im[i]; im[i]=im[j]; im[j]=t;}
  }
  for(let len=2;len<=n;len<<=1){
    const h=len>>1, a=-2*Math.PI/len, wr=Math.cos(a), wi=Math.sin(a);
    for(let i=0;i<n;i+=len){
      let cr=1, ci=0;
      for(let k=i;k<i+h;k++){
        const xr=re[k+h]*cr-im[k+h]*ci, xi=re[k+h]*ci+im[k+h]*cr;
        re[k+h]=re[k]-xr; im[k+h]=im[k]-xi; re[k]+=xr; im[k]+=xi;
        const t=cr*wr-ci*wi; ci=cr*wi+ci*wr; cr=t;
      }
    }
  }
}
/* Betrag des Spektrums eines Ausschnitts (Hann-Fenster, mit Nullen auf nfft aufgefüllt) */
function spectrum(x,nfft){
  const re=new Float64Array(nfft), im=new Float64Array(nfft), n=x.length;
  for(let i=0;i<n;i++) re[i]=x[i]*(.5-.5*Math.cos(2*Math.PI*i/(n-1)))*2/n;
  fft(re,im);
  const out=new Float64Array(nfft/2);
  for(let i=0;i<out.length;i++) out[i]=Math.hypot(re[i],im[i]);
  return out;
}
/* Neue Töne aus dem Zuwachs des Spektrums: Tonhöhe mit der grössten Summe aus Grundton und Obertönen suchen,
   ihre Obertöne abziehen, weitersuchen. Liefert [{m, s}] (s = Stärke), stärkster zuerst. */
const HARM_W=[1,.8,.65,.5,.4,.3,.22,.16];
function pitchesFrom(diff,rate,o={}){
  const nfft=diff.length*2, d=Float64Array.from(diff), max=o.max||4, rel=o.rel||.4, out=[];
  const peak=(f,arr)=>{ // grösster Wert im Umkreis von ±35 Cent
    const a=Math.max(1,Math.floor(f*.98*nfft/rate)), b=Math.min(arr.length-1,Math.ceil(f*1.02*nfft/rate)); let v=0;
    for(let i=a;i<=b;i++) if(arr[i]>v) v=arr[i]; return v;};
  const at=(f,arr)=>{const x=f*nfft/rate, i=Math.floor(x); return i+1<arr.length?arr[i]*(1-(x-i))+arr[i+1]*(x-i):0;};
  let first=0;
  while(out.length<max){
    let top=0; for(let i=0;i<d.length;i++) if(d[i]>top) top=d[i];
    if(!top) break;
    let best=null;
    for(let m=PITCH_LO;m<=PITCH_HI;m++){
      const f=440*Math.pow(2,(m-69)/12); let s=0, n=0;
      HARM_W.forEach((w,h)=>{const fh=f*(h+1)*Math.sqrt(1+.0004*(h+1)*(h+1)); if(fh<rate/2.2){const v=at(fh,d); s+=w*Math.sqrt(v); if(v>top*.06) n++;}});
      const f0=at(f,d), f2=at(2*f,d);
      if(f0<top*(m<52?.03:.1)) continue;          // Grundton muss hörbar sein (tiefe Töne: leiser)
      if(m<52&&f0<top*.2&&f2<top*.2) continue;
      s-=.6*Math.sqrt(Math.max(at(f*1.5,d),at(f*2.5,d))); // Töne dazwischen: Kandidat liegt eine Oktave zu tief
      if(!best||s>best.s) best={m,s,n};
    }
    if(!best||best.s<=0) break;
    if(!first) first=best.s; else if(best.s<first*rel) break;
    out.push({m:best.m,s:best.s});
    const f=440*Math.pow(2,(best.m-69)/12);
    for(let h=1;h<=12;h++){const c=f*h*Math.sqrt(1+.0004*h*h)*nfft/rate, w=Math.max(4,c*.022); for(let i=Math.max(0,Math.floor(c-w));i<=Math.min(d.length-1,Math.ceil(c+w));i++) d[i]*=h===1?0:.12;}
  }
  return out;
}

const HARM_ST=[12,19,24,28,31,34,36,38,40];   // Obertöne in Halbtönen über dem Grundton
/* Akkord prüfen: Sind genau die erwarteten Töne neu dazugekommen? Blind raten ist bei Akkorden unsicher,
   mit bekanntem Ziel reicht es, Grundton für Grundton nachzusehen. Liefert {found:[m…], other:m|null}. */
function verifyNotes(diff,rate,want){
  const nfft=diff.length*2, hz=m=>440*Math.pow(2,(m-69)/12);
  const pk=(f,c=.012)=>{const a=Math.floor(f*(1-c)*nfft/rate), b=Math.ceil(f*(1+c)*nfft/rate); let v=0; for(let i=Math.max(1,a);i<=b&&i<diff.length;i++) if(diff[i]>v) v=diff[i]; return v;};
  // Stärke eines Tons: Grundton und Oktave (tiefe Töne haben einen schwachen Grundton)
  const str=m=>Math.max(pk(hz(m)),(m<55?.8:.25)*pk(2*hz(m)));
  const S=want.map(str), top=Math.max(...S);
  if(!top) return {found:[],other:null};
  const found=want.filter((m,i)=>{
    if(S[i]<top*.07) return false;
    const f=pk(hz(m)), side=Math.max(pk(hz(m-1)),pk(hz(m+1)));
    const nearWant=want.includes(m-1)||want.includes(m+1);
    if(nearWant||(m<55?S[i]>=.9*Math.max(str(m-1),str(m+1)):f>=side*.95)) return true;
    // Der Raum kann einen Grundton auslöschen: dann zählt die Oktave, wenn sie von keinem anderen Ton stammt
    const f2=pk(2*hz(m)), own=!want.some(w=>w!==m&&HARM_ST.includes(m+12-w));
    return own&&f2>top*.12&&f2>=1.2*Math.max(pk(2*hz(m-1)),pk(2*hz(m+1)));
  });
  // fremder Ton: deutlicher Grundton, der kein Oberton eines erwarteten Tons ist
  let other=null, ov=0;
  for(let m=Math.max(PITCH_LO,Math.min(...want)-13);m<=Math.max(...want)+13;m++){
    if(want.some(w=>Math.abs(w-m)<=0||HARM_ST.includes(m-w))) continue;
    const f=hz(m), v=pk(f,.008);
    if(v<top*.45||v<pk(hz(m-1),.008)||v<pk(hz(m+1),.008)||pk(2*f)<v*.04) continue;
    const c=pk(f,.028); if(c>v*1.05) continue;   // nur Flanke eines Nachbartons
    if(v>ov){ov=v; other=m;}
  }
  return {found,other};
}

/* Mindest-Zuwachs für einen Anschlag. Gemessen mit den Klavieraufnahmen in audio/piano, auch mit Raumhall und
   Rauschen: Einzeltöne C3 bis C6 95 bis 100 % richtig, keine zusätzlichen Töne. */
let FLUX_MIN=.15;
/* Zuhörer: Ton-Stücke mit push() übergeben; onNotes({notes:[m…], t}) meldet jeden Anschlag.
   t = Zeitpunkt des Anschlags in Sekunden seit Beginn (nicht erst der Erkennung).
   L.expect = erwartete Töne: bei mehreren wird der Akkord geprüft, bei einem hilft er, Oktavfehler zu vermeiden. */
function makeListener(rate,onNotes){
  const HOP=rate>30000?512:256, W=HOP*8, WL=W*2, KEEP=W*8, NF=16384, FN=HOP*2, BINS=Math.floor(7000*FN/rate);
  const ring=new Float32Array(KEEP); let total=0, hopFill=0, acc=0;
  let hist=[], flux=[], noise=0, pending=0, lastOn=-1e9, zeros=0, loud=0, blind=0;
  const L={expect:null,level:0,mutedUntil:0,sens:1};
  const slice=(from,len)=>{const x=new Float32Array(len); for(let i=0;i<len;i++){const p=from+i; if(p>=0&&p>=total-KEEP) x[i]=ring[p%KEEP];} return x;};
  const analyse=()=>{
    const s0=pending, want=L.expect&&L.expect.length?L.expect:null, chord=want&&want.length>1, w=chord?WL:W; pending=0;
    const a=spectrum(slice(s0,w),NF), b=spectrum(slice(s0-w-HOP,w),NF);
    const d=a.map((v,i)=>Math.max(0,v-b[i]*1.05));
    let notes;
    if(chord){const v=verifyNotes(d,rate,want); notes=v.other===null?v.found:[...v.found,v.other];}
    else{
      notes=pitchesFrom(d,rate,{max:1}).map(x=>x.m);
// Nur ein Oberton gehört (der Raum schluckt den Grundton, oder der Ton klang mit Pedal noch): als den erwarteten Ton werten
      if(want&&[12,19,24].includes(notes[0]-want[0])) notes=[want[0]];
    }
    if(notes.length) onNotes({notes,t:s0/rate});
  };
  const hop=()=>{
    const e=Math.sqrt(acc/HOP); acc=0; hopFill=0; L.level=e;
    noise=noise?(e<noise?noise*.8+e*.2:Math.min(noise*1.002,noise+1e-5)):e;   // Grundrauschen
    const mag=spectrum(slice(total-FN,FN),FN), ref=Math.max(noise*.12,1.2e-5)/L.sens;
    const cur=new Float32Array(BINS); for(let i=1;i<BINS;i++) cur[i]=Math.log1p(mag[i]/ref);
    let f=0;
    if(hist.length>=3){const p=hist[hist.length-2], q=hist[hist.length-3]; for(let i=1;i<BINS;i++){const v=cur[i]-Math.max(p[i],q[i]); if(v>0) f+=v;} f/=Math.sqrt(BINS)*4;}
    hist.push(cur); if(hist.length>4) hist.shift();
    const med=flux.length?flux.slice().sort((x,y)=>x-y)[flux.length>>1]:0;
    flux.push(f); if(flux.length>24) flux.shift();
    if(total<Math.max(L.mutedUntil,blind)){pending=0; return;}
    if(total>rate*.15&&!pending&&f>med*1.5+FLUX_MIN&&e>noise*1.6&&total-lastOn>rate*.09){pending=Math.max(1,total-2*HOP); lastOn=total;}
    if(pending&&total-pending>=(L.expect&&L.expect.length>1?WL:W)) analyse();
  };
  L.push=chunk=>{
    for(let i=0;i<chunk.length;i++){
      const x=chunk[i], a=Math.abs(x);
      // Aussetzer im Audiostrom (mitten im Klang nur Nullen): das Ende wäre sonst ein falscher Anschlag
      if(x===0){if(++zeros>=24&&loud>.0015) blind=total+W;} else zeros=0;
      loud=a>loud?a:x===0?loud:loud*.9995;
      ring[total%KEEP]=x; total++; acc+=x*x; if(++hopFill===HOP) hop();}
  };
  /* während die App selbst Töne spielt: nichts erkennen (Sekunden ab jetzt) */
  L.mute=s=>{L.mutedUntil=Math.max(L.mutedUntil,total+s*rate);};
  L.time=()=>total/rate;
  return L;
}

/* MIDI-Nachricht: {on:true|false, m, v} oder null (Uhr, Pedal usw.). Anschlag mit Stärke 0 heisst Loslassen. */
function parseMidi(d){
  if(!d||d.length<3) return null;
  const c=d[0]&0xf0;
  if(c===0x90&&d[2]>0) return {on:true,m:d[1],v:d[2]};
  if(c===0x80||c===0x90) return {on:false,m:d[1],v:0};
  return null;
}
