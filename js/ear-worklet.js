/* Läuft im Audio-Thread: sammelt den Mikrofon-Ton in Stücken zu 1024 Werten und schickt sie an die Seite.
   So geht nichts verloren, auch wenn die Seite gerade Noten zeichnet. */
class Ear extends AudioWorkletProcessor{
  constructor(){super(); this.b=new Float32Array(1024); this.n=0;}
  process(inputs){
    const x=inputs[0]&&inputs[0][0]; if(!x) return true;
    for(let i=0;i<x.length;i++){this.b[this.n++]=x[i]; if(this.n===1024){this.port.postMessage(this.b); this.b=new Float32Array(1024); this.n=0;}}
    return true;
  }
}
registerProcessor('ear',Ear);
