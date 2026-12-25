/* Echtes Klavier hören: Tonerkennung aus dem Mikrofon und MIDI-Nachrichten (reine Logik, geprüft von scripts/test.js).
   Idee: Beim Anschlag steigt die Lautstärke sprunghaft. Dann wird das Klangspektrum kurz nach dem Anschlag mit dem
   davor verglichen. Was neu dazugekommen ist, sind die neu gespielten Töne. So stören Töne nicht, die noch nachklingen,
   und auch derselbe Ton zweimal hintereinander wird erkannt. */
const PITCH_LO=36, PITCH_HI=96;   // C2 bis C7

/* Betrag des Spektrums eines Ausschnitts (Hann-Fenster, mit Nullen auf nfft aufgefüllt).
   Reelle Werte paarweise in eine halb so lange Transformation gepackt, Tabellen nur einmal berechnet: läuft pro Ton-Stück. */
const FFT_TAB=new Map(), HANN=new Map();
function fftTab(n){
  let t=FFT_TAB.get(n); if(t) return t;
  const c=new Float64Array(n/2), s=new Float64Array(n/2), rev=new Uint32Array(n);
  for(let i=0;i<n/2;i++){c[i]=Math.cos(2*Math.PI*i/n); s[i]=-Math.sin(2*Math.PI*i/n);}
  for(let i=1,j=0;i<n;i++){let b=n>>1; for(;j&b;b>>=1) j^=b; j^=b; rev[i]=j;}
  t={c,s,rev,re:new Float64Array(n),im:new Float64Array(n)}; FFT_TAB.set(n,t); return t;
}
function hann(n){let w=HANN.get(n); if(!w){w=new Float64Array(n); for(let i=0;i<n;i++) w[i]=(.5-.5*Math.cos(2*Math.PI*i/(n-1)))*2/n; HANN.set(n,w);} return w;}
function spectrum(x,nfft){
  const N=nfft/2, T=fftTab(N), big=fftTab(nfft), {re,im,rev}=T, w=hann(x.length), n=x.length;
  re.fill(0); im.fill(0);
  for(let i=0;i<n;i++){const j=rev[i>>1]; if(i&1) im[j]=x[i]*w[i]; else re[j]=x[i]*w[i];}
  for(let len=2;len<=N;len<<=1){
    const h=len>>1, st=N/len;
    for(let i=0;i<N;i+=len) for(let k=0;k<h;k++){
      const cr=T.c[k*st], ci=T.s[k*st], p=i+k, q=p+h, xr=re[q]*cr-im[q]*ci, xi=re[q]*ci+im[q]*cr;
      re[q]=re[p]-xr; im[q]=im[p]-xi; re[p]+=xr; im[p]+=xi;
    }
  }
  const out=new Float64Array(N); out[0]=Math.abs(re[0]+im[0]);
  for(let k=1;k<N;k++){
    const a=re[k], b=im[k], c=re[N-k], d=im[N-k], er=(a+c)/2, ei=(b-d)/2, or=(b+d)/2, oi=(c-a)/2, wr=big.c[k], wi=big.s[k];
    const r=er+or*wr-oi*wi, m=ei+or*wi+oi*wr; out[k]=Math.sqrt(r*r+m*m);
  }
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

/* Klingt es wie ein Klavierton? Ein Klavier trifft genau den Halbton, die Tonhöhe steht still und der Ton klingt aus.
   Eine Stimme gleitet, liegt zwischen den Halbtönen und schwillt an; das Klopfen der Tasten hat gar keine Tonhöhe.
   a, a2 = Spektrum gleich nach dem Anschlag und kurz darauf, d = Zuwachs. Liefert Kennzahlen (Cent, Verhältnisse). */
const HARM_F=(m,h)=>440*Math.pow(2,(m-69)/12)*h*Math.sqrt(1+.0004*h*h);
function pianoLike(m,a,a2,d,rate,want){
  const nfft=d.length*2, bin=nfft/rate;
  const top=(arr,f)=>{const lo=Math.max(1,Math.floor(f*.965*bin)), hi=Math.min(arr.length-2,Math.ceil(f*1.035*bin)); let k=lo; for(let i=lo;i<=hi;i++) if(arr[i]>arr[k]) k=i;
    const p=arr[k-1],q=arr[k],r=arr[k+1], x=q>p&&q>=r?k+.5*(p-r)/(p-2*q+r||1):k; return {v:q,c:1200*Math.log2(x/bin/f)};};
  let w=0, tune=0, drift=0, v1=0, v2=0, n=0;
  for(let h=1;h<=6;h++){
    const f=HARM_F(m,h); if(f>rate/2.3) break;
    const x=top(d,f), y=top(a2,f), z=top(a,f);
    if(h>1&&x.v<v1*.05) continue;
    w+=x.v; tune+=x.v*x.c; drift+=x.v*Math.abs(y.c-z.c); v1+=z.v; v2+=y.v; n++;
  }
  if(!w) return null;
  // Anteil des Zuwachses, der auf den Obertönen der Töne liegt
  const set=want||[m], near=f=>set.some(q=>{const f0=HARM_F(q,1), h=Math.round(f/f0); return h>=1&&Math.abs(f-HARM_F(q,h))<Math.max(18,f*.012);});
  let on=0, all=0; for(let i=Math.floor(90*bin);i<4000*bin&&i<d.length;i+=2){const e=d[i]*d[i]; if(!e) continue; all+=e; if(near(i/bin)) on+=e;}
  return {tune:tune/w,drift:drift/w,keep:v2/(v1||1),share:all?on/all:0,n,w};
}
/* Zuhörer: Ton-Stücke mit push() übergeben; onNotes({notes:[m…], t}) meldet jeden Anschlag.
   t = Zeitpunkt des Anschlags in Sekunden seit Beginn (nicht erst der Erkennung).
   L.expect = erwartete Töne: bei mehreren wird der Akkord geprüft, bei einem hilft er, Oktavfehler zu vermeiden.
   Zwei Wege zu einem Anschlag: das ganze Klangbild steigt sprunghaft, oder die Obertöne eines erwarteten Tons steigen
   (so geht er auch nicht unter, wenn jemand redet). Danach entscheidet pianoLike: der erwartete Ton braucht wenig
   Beweise, ein falscher Ton viele. Sonst würde Reden als falsche Taste zählen. */
let FLUX_MIN=.15;
function makeListener(rate,onNotes){
  const HOP=rate>30000?512:256, W=HOP*8, WL=W*2, KEEP=W*8, NF=16384, FN=HOP*2, BINS=Math.floor(7000*FN/rate), SKIP=HOP*2;
  const ring=new Float32Array(KEEP); let total=0, hopFill=0, acc=0;
  let hist=[], flux=[], noise=0, pend=[], lastOn=-1e9, zeros=0, loud=0, blind=0, last=new Map(), trk=[], trkKey='', trkAt=-1e9;
  const L={expect:null,level:0,mutedUntil:0,sens:1,low:0};   // low: unter dieser Frequenz nicht zuhören (Bass der Begleitband)
  const slice=(from,len)=>{const x=new Float32Array(len); for(let i=0;i<len;i++){const p=from+i; if(p>=0&&p>=total-KEEP) x[i]=ring[p%KEEP];} return x;};
  const wantNow=()=>L.expect&&L.expect.length?L.expect:null;
  const span=()=>SKIP+(wantNow()&&L.expect.length>1?WL:W)+HOP*4;
  const analyse=(s0,src)=>{
    const want=wantNow(), chord=want&&want.length>1, w=chord?WL:W, p=s0+SKIP;
    const a=spectrum(slice(p,w),NF), a2=spectrum(slice(p+HOP*4,w),NF), b=spectrum(slice(s0-w-HOP,w),NF);
    const lowBin=L.low*NF/rate, d=a.map((v,i)=>i<lowBin?0:Math.max(0,v-b[i]*1.05));
    let notes;
    if(chord){const v=verifyNotes(d,rate,want); notes=v.other===null?v.found:[...v.found,v.other];}
    else{
      notes=pitchesFrom(d,rate,{max:1}).map(x=>x.m);
      // Nur ein Oberton gehört (der Raum schluckt den Grundton, oder der Ton klang mit Pedal noch): als den erwarteten Ton werten
      if(want&&[12,19,24].includes(notes[0]-want[0])) notes=[want[0]];
    }
    const like=m=>{
      const q=pianoLike(m,a,a2,d,rate,chord?want:null); if(!q) return false;
      return accept(q,!!want&&want.includes(m),chord);
    };
    notes=notes.filter(like);
    // Etwas anderes war lauter (eine Stimme) und ist kein Klavierton: gezielt nach dem erwarteten Ton sehen
    if(!notes.length&&want&&!chord&&like(want[0])) notes=[want[0]];
    notes=notes.filter(m=>{const t=last.get(m); if(t!==undefined&&s0-t<rate*.12) return false; last.set(m,s0); return true;});
    if(notes.length) onNotes({notes,t:s0/rate});
    return notes.length;
  };
  const queue=(s0,src)=>{if(!pend.length||s0-pend[pend.length-1].s0>=rate*.045) pend.push({s0,src});};
  /* Stärke der erwarteten Töne verfolgen (Goertzel auf Grundton und zwei Obertönen, je höchstens 5 Töne) */
  const track=()=>{
    const want=wantNow(); if(!want){trk=[]; trkKey=''; return;}
    const key=want.join(); if(key!==trkKey){trkKey=key; trk=want.slice(0,5).map(m=>({m,v:[]}));}
    const x=slice(total-W,W);
    const wd=hann(W); for(let i=0;i<W;i++) x[i]*=wd[i];
    trk.forEach(k=>{
      let v=0;
      for(let h=1;h<=3;h++){const c=2*Math.cos(2*Math.PI*HARM_F(k.m,h)/rate); let p=0,q=0; for(let i=0;i<W;i++){const s=x[i]+c*p-q; q=p; p=s;} v+=Math.sqrt(Math.max(0,p*p+q*q-c*p*q));}
      k.v.push(v); if(k.v.length>18) k.v.shift();
      if(k.v.length<14) return;
      const base=Math.min(...k.v.slice(-14,-3)), up=v/Math.max(base,noise*.02,1e-6);
      if(up>2.2&&v>=k.v[k.v.length-2]&&v>noise*.08&&total-trkAt>rate*.09&&(last.get(k.m)===undefined||total-last.get(k.m)>rate*.2)){
        // Beginn des Anstiegs: dort, wo die Stärke zuletzt noch tief war
        let j=k.v.length-1; while(j>0&&k.v[j]>base+(v-base)*.12) j--;
        trkAt=total; queue(Math.max(1,total-(k.v.length-1-j)*HOP-HOP*2),'t');
      }
    });
  };
  const hop=()=>{
    const e=Math.sqrt(acc/HOP); acc=0; hopFill=0; L.level=e;
    noise=noise?(e<noise?noise*.8+e*.2:Math.min(noise*1.002,noise+1e-5)):e;   // Grundrauschen
    const mag=spectrum(slice(total-FN,FN),FN), ref=Math.max(noise*.12,1.2e-5)/L.sens;
    const cur=new Float32Array(BINS); for(let i=1;i<BINS;i++) cur[i]=Math.log1p(mag[i]/ref);
    let f=0;
    if(hist.length>=3){const p=hist[hist.length-2], q=hist[hist.length-3]; for(let i=1+Math.ceil(L.low*FN/rate);i<BINS;i++){const v=cur[i]-Math.max(p[i],q[i]); if(v>0) f+=v;} f/=Math.sqrt(BINS)*4;}
    hist.push(cur); if(hist.length>4) hist.shift();
    const med=flux.length?flux.slice().sort((x,y)=>x-y)[flux.length>>1]:0;
    flux.push(f); if(flux.length>24) flux.shift();
    if(total<Math.max(L.mutedUntil,blind)){pend=[]; trk=[]; trkKey=''; return;}
    if(total>rate*.15&&f>med*1.5+FLUX_MIN&&e>noise*1.6&&total-lastOn>rate*.045){lastOn=total; queue(Math.max(1,total-2*HOP),'f');}
    if(total>rate*.15) track();
    while(pend.length&&total-pend[0].s0>=span()){const x=pend.shift(); analyse(x.s0,x.src);}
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
/* Grenzen aus Messungen mit Klavieraufnahmen, Sprache, Raumhall und Tastenklopfen */
const accept=(q,expected,chord)=>{
  const tune=Math.abs(q.tune), k=q.keep>1?1/q.keep:q.keep;
  const off=tune+q.drift;
  if(expected) return tune<15&&q.drift<15&&k>(chord?.12:.45)&&(q.share>.6?off<24:q.share>(chord?.4:.25)&&off<13);
  if(q.n<2||q.keep>1.25||q.keep<.5) return false;
  return q.share>.93?tune<12&&off<25:q.share>.78&&tune<11&&off<14;
};

/* MIDI-Nachricht: {on:true|false, m, v} oder null (Uhr, Pedal usw.). Anschlag mit Stärke 0 heisst Loslassen. */
function parseMidi(d){
  if(!d||d.length<3) return null;
  const c=d[0]&0xf0;
  if(c===0x90&&d[2]>0) return {on:true,m:d[1],v:d[2]};
  if(c===0x80||c===0x90) return {on:false,m:d[1],v:0};
  return null;
}
