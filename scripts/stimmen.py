"""Nimmt die Stimmen der App auf: Emma (Englisch, Kokoro 82M) und Pia (Deutsch, Qwen3-TTS Base mit scripts/stimme/pia-vorlage.wav).
Nur nötig, wenn Texte neu oder geändert sind (scripts/check.js meldet fehlende). Läuft auf einem Mac mit Apple-Chip:

  python3.12 -m venv env && env/bin/pip install mlx-audio "misaki[en]" soundfile
  swiftc scripts/stimme/hoer.swift -o hoer            # Gegenlesen mit der Spracherkennung des Macs
  env/bin/python scripts/stimmen.py ARBEITSORDNER hoer [en|de]

Fertige Aufnahmen liegen als WAV im Arbeitsordner und werden nur neu gemacht, wenn sie fehlen (ohne den alten Ordner also alle).
Es entsteht: audio/stimme/<sprache>.bin (MP3-Stücke hintereinander) und js/data-voice.js (wo welches liegt)."""
import torch
if not hasattr(torch.jit,"script"): torch.jit.script=lambda f=None,*a,**k:f   # neuere torch-Versionen
import sys,os,re,io,json,hashlib,subprocess,numpy as np,soundfile as sf
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'); WORK,HOER=sys.argv[1],os.path.abspath(sys.argv[2]); LANGS=sys.argv[3:] or ['en','de']
TEXTS=json.loads(subprocess.check_output(['node',ROOT+'/scripts/voice-texts.js']))
REF="Hallo, ich bin Pia! Siehst du die zwei schwarzen Tasten? Links davon wohnt das C. Spiel es! Jetzt laufen wir die Treppe hinauf."
# Aussprache: sonst werden Tonnamen und «Band» englisch gesprochen
SAY={'C':'Zeh','D':'Deh','E':'Eh','F':'Eff','G':'Geh','A':'Ah','Band':'Bänd','2':'zwei','3':'drei','4':'vier'}
spoken_de=lambda t:re.sub(r'\b(C|D|E|F|G|A|Band|2|3|4)\b',lambda m:SAY[m[0]],t)
def spoken_en(t): t=t[0].upper()+t[1:]; return t if re.search(r'[.!?…]$',t) else t+'.'
wav=lambda lang,t:f'{WORK}/{lang}-{hashlib.sha1(t.encode()).hexdigest()[:12]}.wav'
def norm(t):
    t=t.lower().replace('ß','ss')
    for a,b in (('zeh','c'),('deh','d'),('eff','f'),('geh','g'),('eh','e'),('ah','a'),('bänd','band'),('2','zwei'),('3','drei'),('4','vier')): t=re.sub(rf'\b{a}\b',b,t)
    return re.sub(r'[^a-zäöü]','',t)
def dist(a,b):
    p=list(range(len(b)+1))
    for i,x in enumerate(a):
        q=[i+1]
        for j,y in enumerate(b): q.append(min(q[j]+1,p[j+1]+1,p[j]+(x!=y)))
        p=q
    return p[-1]/max(1,len(b))
def trim(x,sr):
    i=np.flatnonzero(np.abs(x)>.024*np.abs(x).max()); return x[max(0,i[0]-int(.04*sr)):i[-1]+int(.15*sr)]
def pitch(x,sr):
    n=int(.04*sr); v=[]
    for i in range(0,len(x)-n,n//2):
        s=x[i:i+n]
        if np.sqrt((s**2).mean())<.03: continue
        s=s-s.mean(); a=np.correlate(s,s,'full')[n-1:]; a=a/a[0]/(1-np.arange(n)/n*.9); lo,hi=sr//450,sr//110; k=lo+int(np.argmax(a[lo:hi]))
        c=[j for j in range(lo+1,k+1) if a[j]>.88*a[k] and a[j]>=a[j-1] and a[j]>=a[j+1]]; k=c[0] if c else k
        if a[k]>.6: v.append(sr/k)
    return float(np.median(v)) if len(v)>3 else 220.
def level(x):   # gleich laut: nach Lautheit der gesprochenen Teile, ohne zu übersteuern
    a=np.abs(x); r=np.sqrt((x[a>.05*a.max()]**2).mean()); return x*min(.16/r,.95/a.max())
def record(lang):
    todo=[t for t in TEXTS[lang] if not os.path.exists(wav(lang,t))]
    if not todo: return
    import mlx.core as mx
    from mlx_audio.tts.utils import load_model
    m=load_model('mlx-community/Kokoro-82M-bf16' if lang=='en' else 'mlx-community/Qwen3-TTS-12Hz-1.7B-Base-8bit'); sr=m.sample_rate
    def take(t,seed,**k):
        mx.random.seed(seed); x=np.concatenate([np.array(r.audio).reshape(-1) for r in m.generate(t,**k)]); return level(trim(x,sr))
    for t in todo:
        if lang=='en': sf.write(wav(lang,t),take(spoken_en(t),1,voice='bf_emma',lang_code='b',speed=1.0),sr); continue
        c=[]
        for s in range(1,4):
            f=f'{WORK}/versuch-{s}.wav'; x=take(spoken_de(t),s,ref_audio=ROOT+'/scripts/stimme/pia-vorlage.wav',ref_text=REF,lang_code='german',max_tokens=300,temperature=.7)
            sf.write(f,x,sr); c.append((x,pitch(x,sr),f))
        heard=[l.split('\t',1)[1] for l in subprocess.check_output([HOER,'de_DE']+[f for *_,f in c],text=True).splitlines()]
        med=np.median([len(x) for x,*_ in c])
        cost=[3*dist(norm(h),norm(t))+abs(12*np.log2(p/225))/12+abs(len(x)/med-1) for h,(x,p,_) in zip(heard,c)]
        i=int(np.argmin(cost)); d=dist(norm(heard[i]),norm(t)); sf.write(wav(lang,t),c[i][0],sr)
        print('PRÜFEN' if d>.12 else 'ok',int(c[i][1]),t,'→',heard[i],flush=True)
def pack():
    out={}
    for lang in ('en','de'):
        blob=b''; ix={}
        for t in TEXTS[lang]:
            x,sr=sf.read(wav(lang,t)); b=io.BytesIO(); sf.write(b,x,sr,format='MP3',subtype='MPEG_LAYER_III',compression_level=.8,bitrate_mode='CONSTANT'); b=b.getvalue()
            ix[t]=[len(blob),len(b)]; blob+=b
        open(f'{ROOT}/audio/stimme/{lang}.bin','wb').write(blob); out[lang]=ix; print(lang,len(ix),'Aufnahmen',round(len(blob)/1e6,2),'MB')
    open(ROOT+'/js/data-voice.js','w').write('/* Von scripts/stimmen.py erzeugt, nicht von Hand ändern: Text → [Anfang, Länge] in audio/stimme/<sprache>.bin */\nconst VOICE='+json.dumps(out,ensure_ascii=False,separators=(',',':')).replace('],','],\n')+';\n')
os.makedirs(WORK,exist_ok=True)
for l in LANGS: record(l)
if all(os.path.exists(wav(l,t)) for l in TEXTS for t in TEXTS[l]): pack()
else: print('Noch nicht vollständig, die App bleibt unverändert.')
