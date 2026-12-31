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
function spectrum(x,nfft,phase){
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
  const out=new Float64Array(N); let cr=null, ci=null;
  if(phase){out.re=cr=new Float64Array(N); out.im=ci=new Float64Array(N); out.n=n;}   // Phase auf die Mitte des Fensters bezogen (für fitTone)
  out[0]=Math.abs(re[0]+im[0]);
  for(let k=1;k<N;k++){
    const a=re[k], b=im[k], c=re[N-k], d=im[N-k], er=(a+c)/2, ei=(b-d)/2, or=(b+d)/2, oi=(c-a)/2, wr=big.c[k], wi=big.s[k];
    const r=er+or*wr-oi*wi, m=ei+or*wi+oi*wr; out[k]=Math.sqrt(r*r+m*m);
    if(phase){const q=Math.PI*k*(n-1)/nfft, c0=Math.cos(q), s0=Math.sin(q); cr[k]=r*c0-m*s0; ci[k]=r*s0+m*c0;}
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

/* Gemeinsame Töne zweier Griffe: wird ein klingender Ton nochmals (leise) angeschlagen oder liegen gelassen, kommt im Spektrum
   nichts dazu. Er zählt, wenn er schon als angeschlagen gehört wurde (last), vorher als eigener Ton klang und jetzt nicht verklingt wie ein losgelassener.
   a, a2 = Spektrum nach dem Anschlag und etwas später, b = davor. */
function heldNotes(a,a2,b,rate,want,found){
  const bin=a.length*2/rate, pk=(x,f,c=.01)=>{let v=0; for(let i=Math.max(1,Math.floor(f*(1-c)*bin));i<=Math.ceil(f*(1+c)*bin)&&i<x.length;i++) if(x[i]>v) v=x[i]; return v;};
  const top=x=>Math.max(...want.map(m=>pk(x,HARM_F(m,1)))), ta=top(a2), tb=top(b);
  return want.filter(m=>{
    if(found.includes(m)) return false;
    let now=0, was=0, n=0;
    for(let h=1;h<=4;h++){
      const f=HARM_F(m,h);
      // nur Obertöne, die kein anderer Ton des Griffs mitbringt
      if(want.some(w=>w!==m&&[1,2,3,4,5,6,7,8].some(k=>Math.abs(HARM_F(w,k)/f-1)<.02))) continue;
      const p=pk(a2,f), q=pk(b,f), side=x=>Math.max(pk(x,f*.9439,.006),pk(x,f*1.0595,.006));
      if(q<tb*HELD.min||p<ta*HELD.min||p<side(a2)||q<side(b)) continue;
      now+=p; was+=q; n++;
    }
    return n>0&&now>was*HELD.keep;
  });
}
const HELD={min:.04,keep:.6};   // Mindeststärke neben dem lautesten Ton; so viel muss vom alten Klang noch da sein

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
/* Tonhöhe genau bestimmen, auch wenn der vorige Ton noch klingt. Zieht man das alte Spektrum einfach ab, verschiebt sich bei
   Nachbartönen die Spitze um bis zu einen halben Halbton (gebunden gespielt, tiefe Lage) und die App hört eine Taste daneben.
   Darum werden pro Oberton alter und neuer Ton gemeinsam angepasst (kleinste Quadrate; ein Ton hat im Hann-Fenster eine bekannte Form).
   a = Spektrum mit Phase, old = Spitzen des Spektrums davor. Liefert {c: Abweichung in Cent, g: erklärte Stärke, e: erklärter Anteil}. */
const LOBE=Float64Array.from({length:16*256+1},(_,i)=>{const y=i/256; return i===0?1:i===256?.5:Math.sin(Math.PI*y)/(Math.PI*y*(1-y*y));});
const lobe=x=>{const y=Math.abs(x)*256, i=y|0; return i>=4096?0:LOBE[i]+(LOBE[i+1]-LOBE[i])*(y-i);};
function peaksOf(b,rate,floor){
  const bin=b.length*2/rate, out=[], end=Math.min(b.length-1,Math.floor(5000*bin));
  for(let i=Math.floor(50*bin);i<end;i++) if(b[i]>floor&&b[i]>=b[i-1]&&b[i]>b[i+1]) out.push((i+.5*(b[i-1]-b[i+1])/(b[i-1]-2*b[i]+b[i+1]||1))/bin);
  return out;
}
const CENTS=[-42,-35,-28,-21,-14,-7,0,7,14,21,28,35,42];
function fitTone(m,a,old,rate){
  const bin=a.length*2/rate, u=rate/a.n, tot=CENTS.map(()=>0), all=CENTS.map(()=>0), bands=[];
  for(let h=1;h<=8;h++){
    const f=HARM_F(m,h); if(f>rate/2.3||f>5000) break;
    const lo=Math.max(1,Math.floor((f*.975-1.6*u)*bin)), hi=Math.min(a.length-1,Math.ceil((f*1.025+1.6*u)*bin)), n=hi-lo+1;
    const near=old.filter(p=>p>f*.975-3*u&&p<f*1.025+3*u).map(p=>{const v=new Float64Array(n); for(let i=0;i<n;i++) v[i]=lobe(((lo+i)/bin-p)/u); return {p,v};});
    bands.push({f,lo,hi,n,near});
  }
  const run=ci=>{
    for(const {f,lo,hi,n,near} of bands){
      const c=CENTS[ci], fc=f*Math.pow(2,c/1200), v=new Float64Array(n); for(let i=0;i<n;i++) v[i]=lobe(((lo+i)/bin-fc)/u);
      // alte Spitzen, die nicht mit dem neuen Ton zusammenfallen, zuerst aus allem herausrechnen (Gram-Schmidt)
      const re=a.re.slice(lo,hi+1), im=a.im.slice(lo,hi+1), base=[];
      for(const o of near){if(Math.abs(o.p-fc)<.45*u) continue; const w=o.v.slice(); for(const q of base){let d=0; for(let i=0;i<n;i++) d+=w[i]*q[i]; for(let i=0;i<n;i++) w[i]-=d*q[i];}
        let l=0; for(const x of w) l+=x*x; if(l<.02) continue; l=Math.sqrt(l); for(let i=0;i<n;i++) w[i]/=l; base.push(w);}
      for(const q of base){let r=0,s=0,d=0; for(let i=0;i<n;i++){r+=re[i]*q[i]; s+=im[i]*q[i]; d+=v[i]*q[i];} for(let i=0;i<n;i++){re[i]-=r*q[i]; im[i]-=s*q[i]; v[i]-=d*q[i];}}
      let l=0, r=0, s=0; for(let i=0;i<n;i++){l+=v[i]*v[i]; r+=re[i]*v[i]; s+=im[i]*v[i];}
      if(l<.05) continue; tot[ci]+=(r*r+s*s)/l; for(let i=0;i<n;i++) all[ci]+=re[i]*re[i]+im[i]*im[i];
    }
  };
  // zuerst grob, dann neben dem besten Wert fein
  let k=0; for(let i=0;i<CENTS.length;i+=2) run(i); tot.forEach((v,i)=>{if(v>tot[k]) k=i;}); [k-1,k+1].forEach(i=>{if(CENTS[i]!==undefined) run(i);});
  k=0; tot.forEach((v,i)=>{if(v>tot[k]) k=i;});
  let c=CENTS[k]; if(k&&k<CENTS.length-1){const p=tot[k-1],q=tot[k],r=tot[k+1]; c+=7*.5*(p-r)/(p-2*q+r||1);}
  return {c,g:tot[k],e:tot[k]/(all[k]||1),edge:!k||k===CENTS.length-1};
}
/* Zuhörer: Ton-Stücke mit push() übergeben; onNotes({notes:[m…], t}) meldet jeden Anschlag.
   t = Zeitpunkt des Anschlags in Sekunden seit Beginn (nicht erst der Erkennung).
   L.expect = erwartete Töne: bei mehreren wird der Akkord geprüft, bei einem hilft er, Oktavfehler zu vermeiden.
   Zwei Wege zu einem Anschlag: das ganze Klangbild steigt sprunghaft, oder die Obertöne eines erwarteten Tons steigen
   (so geht er auch nicht unter, wenn jemand redet). Danach entscheidet pianoLike: der erwartete Ton braucht wenig
   Beweise, ein falscher Ton viele. Sonst würde Reden als falsche Taste zählen. */
const TUNINGS=[18,-18], TUNE_MAX=28;   // Cent; mehr ist kein gestimmtes Klavier, und ab 50 läge die App eine Taste daneben
let FLUX_MIN=.15;
function makeListener(rate,onNotes){
  const HOP=rate>30000?512:256, W=HOP*8, WL=W*2, KEEP=W*8, NF=16384, FN=HOP*2, BINS=Math.floor(7000*FN/rate), SKIP=HOP*2;
  const ring=new Float32Array(KEEP); let total=0, hopFill=0, acc=0;
  let hist=[], flux=[], noise=0, pend=[], slow=[], lastOn=-1e9, zeros=0, loud=0, blind=0, last=new Map(), trk=[], trkKey='', trkAt=-1e9;
  const L={expect:null,level:0,mutedUntil:0,sens:1,low:0,tune:0,onUp:null};   // low: unter dieser Frequenz nicht zuhören (Bass der Begleitband)
  const slice=(from,len)=>{const x=new Float32Array(len); for(let i=0;i<len;i++){const p=from+i; if(p>=0&&p>=total-KEEP) x[i]=ring[p%KEEP];} return x;};
  const wantNow=()=>L.expect&&L.expect.length?L.expect:null;
  const span=long=>SKIP+(long||(wantNow()&&L.expect.length>1)?WL:W)+HOP*4;
  /* Einzelner Ton: zuerst mit kurzem Fenster. Ist nicht eindeutig, welche Taste es war (tiefe Lage, Nachbartöne klingen noch),
     hört die App ein doppelt so langes Stück an, statt zu raten. */
  const single=(s0,want,long)=>{
    const w=long?WL:W, p=s0+SKIP, a=spectrum(slice(p,w),NF,true), a2=spectrum(slice(p+HOP*4,w),NF,true), b=spectrum(slice(s0-w-HOP,w),NF,true);
    const lowBin=L.low*NF/rate, d=a.map((v,i)=>i<lowBin?0:Math.max(0,v-b[i]*1.05)), floor=Math.max(...a)*.02;
    // cents: so viel klingt das Klavier höher als 440 Hz. Alle Frequenzen rechnen dafür mit einer angepassten Abtastrate.
    const look=(cents,strict)=>{
      const R=rate*Math.pow(2,-cents/1200), old=peaksOf(b,R,floor), memo=new Map();
      const fit=m=>{let x=memo.get(m); if(!x) memo.set(m,x=fitTone(m,a,old,R)); return x;};
      let m=(pitchesFrom(d,R,{max:1})[0]||{}).m;
      // Nur ein Oberton gehört (der Raum schluckt den Grundton, oder der Ton klang mit Pedal noch): als den erwarteten Ton werten
      if(want&&!strict&&[12,19,24].includes(m-want[0])) m=want[0];
      else if(m) m=[m-1,m,m+1].reduce((x,y)=>fit(y).g>fit(x).g?y:x);   // liegt er in Wahrheit eine Taste daneben?
      const check=m=>{
        const x=fit(m), q=pianoLike(m,a,a2,d,R); if(!q) return false;
        q.tune=x.edge?99:x.c; q.drift=x.edge?99:Math.abs(x.c-fitTone(m,a2,old,R).c); q.e=x.e; q.mar=x.g/(Math.max(fit(m-1).g,fit(m+1).g)||1e-12);
        q.rise=x.g/(fitTone(m,b,old,R).g||1e-12);   // klang er vorher schon so stark, wurde er nicht neu angeschlagen
        if(strict) return m>=55&&acceptOne(q,false,long)&&Math.abs(q.tune)<9&&q.drift<3&&x.c;
        if(!acceptOne(q,!!want&&want[0]===m,long)) return false;
        if(m>=55&&q.e>.9&&q.drift<3) learn(cents+x.c);
        return true;
      };
      if(strict){const c=m?check(m):false; return c===false?null:cents+c;}
      if(m&&check(m)) return [m];
      // Etwas anderes war lauter (eine Stimme) und ist kein Klavierton: gezielt nach dem erwarteten Ton sehen
      return long&&want&&m!==want[0]&&check(want[0])?[want[0]]:[];
    };
    const r=look(L.tune);
    // Kein Ton gefunden: vielleicht ist das Klavier etwas anders gestimmt
    if(!r.length&&long) for(const c of TUNINGS){if(Math.abs(c-L.tune)<12) continue; const x=look(c,true); if(x!==null){learn(x); break;}}
    return r;
  };
  /* Stimmung lernen: erst wenn mehrere Anschläge übereinstimmen, damit Reden sie nicht verstellt */
  let seen=[];
  const learn=c=>{
    seen.push(c); if(seen.length>8) seen.shift();
    const near=seen.filter(x=>Math.abs(x-c)<7); if(near.length<5) return;
    const t=Math.max(-TUNE_MAX,Math.min(TUNE_MAX,near.reduce((x,y)=>x+y,0)/near.length)); if(Math.abs(t-L.tune)>3) L.tune=t;
  };
  const analyse=(s0,long)=>{
    const want=wantNow(), chord=want&&want.length>1;
    let notes;
    if(!chord){
      notes=single(s0,want,long);
      if(!notes.length&&!long){slow.push(s0); return 0;}
    }else{
      const p=s0+SKIP, a=spectrum(slice(p,WL),NF), a2=spectrum(slice(p+HOP*4,WL),NF), b=spectrum(slice(s0-WL-HOP,WL),NF);
      // Kurz vorher losgelassen und gleich wieder angeschlagen: dafür zählt, was unmittelbar vor dem Anschlag noch klang
      const c=spectrum(slice(s0-W-HOP,W),NF); for(let i=0;i<b.length;i++) if(c[i]<b[i]) b[i]=c[i];
      const R=rate*Math.pow(2,-L.tune/1200), lowBin=L.low*NF/rate, d=a.map((v,i)=>i<lowBin?0:Math.max(0,v-b[i]*1.05)), v=verifyNotes(d,R,want);
      notes=(v.other===null?v.found:[...v.found,v.other]).filter(m=>{const q=pianoLike(m,a,a2,d,R,want); return q&&accept(q,want.includes(m),true);});
      // Mindestens ein Ton ist neu angeschlagen: dann zählen auch die, die aus dem Griff davor schon klingen und nicht losgelassen wurden
      if(notes.some(m=>want.includes(m))) notes.push(...heldNotes(a,a2,b,R,want,notes).filter(m=>s0-last.get(m)<rate*6));
    }
    notes=notes.filter(m=>{const t=last.get(m); if(t!==undefined&&s0-t<rate*.12) return false; last.set(m,s0); if(L.onUp) sounding.set(m,{s0,v:[]}); return true;});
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
      for(let h=1;h<=3;h++){const c=2*Math.cos(2*Math.PI*HARM_F(k.m,h)*Math.pow(2,L.tune/1200)/rate); let p=0,q=0; for(let i=0;i<W;i++){const s=x[i]+c*p-q; q=p; p=s;} v+=Math.sqrt(Math.max(0,p*p+q*q-c*p*q));}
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
  /* Loslassen hören: der Dämpfer lässt die Obertöne eines Tons viel schneller fallen als das natürliche Ausklingen.
     Meldet L.onUp({m,t}); ist es nicht eindeutig (andere Töne decken ihn zu), kommt nichts. */
  let sounding=new Map();
  const follow=()=>{
    if(!L.onUp||!sounding.size) return;
    const x=slice(total-W,W), wd=hann(W); for(let i=0;i<W;i++) x[i]*=wd[i];
    sounding.forEach((k,m)=>{
      if(total-k.s0>rate*8) return sounding.delete(m);
      const now=[]; for(let h=1;h<=UP.h;h++){const f=HARM_F(m,h); if(f<L.low*1.3){now.push(-99); continue;} const c=2*Math.cos(2*Math.PI*f*Math.pow(2,L.tune/1200)/rate); let p=0,q=0; for(let i=0;i<W;i++){const s=x[i]+c*p-q; q=p; p=s;} now.push(10*Math.log10(Math.max(1e-14,p*p+q*q-c*p*q)));}
      k.v.push(now); if(k.v.length>UP.back+UP.stay+1) k.v.shift();
      if(total-k.s0<W+HOP*UP.back||k.v.length<=UP.back+UP.stay) return;
      const old=k.v[0], top=Math.max(...old); let w=0, d=0;
      old.forEach((a,h)=>{if(a<top-UP.floor||a<-90) return; const g=Math.pow(10,(a-top)/20); w+=g; if(k.v.slice(-UP.stay).every(v=>v[h]<a-UP.drop)) d+=g;});
      if(d>w*UP.part){sounding.delete(m); L.onUp({m,t:(total-W/2-HOP*(UP.stay+1))/rate});}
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
    if(total<Math.max(L.mutedUntil,blind)){pend=[]; slow=[]; trk=[]; trkKey=''; return;}
    if(total>rate*.15&&f>med*1.5+FLUX_MIN&&e>noise*1.6&&total-lastOn>rate*.045){lastOn=total; queue(Math.max(1,total-2*HOP),'f');}
    if(total>rate*.15) track();
    follow();
    while(pend.length&&total-pend[0].s0>=span())analyse(pend.shift().s0);
    while(slow.length&&total-slow[0]>=span(true)) analyse(slow.shift(),true);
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
const UP={h:5,back:14,stay:4,drop:12,floor:26,part:.8};   // Obertöne, Vergleich mit so vielen Stücken früher, so viele tief, so viel dB, Anteil
/* Grenzen aus Messungen mit Klavieraufnahmen, Sprache, Raumhall und Tastenklopfen.
   e = wie gut ein Klavierton auf dieser Taste den Klang erklärt, mar = wie viel besser als die Nachbartasten,
   rise = wie viel stärker als vor dem Anschlag */
const acceptOne=(q,expected,long)=>{
  const tune=Math.abs(q.tune), k=q.keep>1?1/q.keep:q.keep;
  if(expected) return tune<18&&q.drift<15&&k>.45&&q.rise>1.3&&q.mar>(long?1.08:1.25)&&(q.e>.85?tune+q.drift<26:q.share>.25&&tune+q.drift<13);
  if(q.keep>1.25||q.keep<.5||q.share<.6||q.rise<2||tune>15||q.drift>5) return false;
  return long?q.e>.88&&q.mar>1.1&&tune<13&&q.drift<4:q.e>.94&&q.mar>1.3;
};
/* Akkorde */
const accept=(q,expected)=>{
  const tune=Math.abs(q.tune), k=q.keep>1?1/q.keep:q.keep, off=tune+q.drift;
  if(expected) return tune<15&&q.drift<15&&k>.12&&(q.share>.6?off<24:q.share>.4&&off<13);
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
