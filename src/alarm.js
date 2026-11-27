// Web Audio avoids downloaded sound files and is unlocked by a timer button gesture.
export class TurnAlarm {
 constructor(createContext=()=>{const Audio=window.AudioContext||window.webkitAudioContext;return Audio?new Audio():null;}){this.createContext=createContext;this.context=null;this.nodes=[];}
 async unlock(){try{this.context??=this.createContext();if(this.context?.state==='suspended')await this.context.resume();}catch{/* Timer remains usable if audio is unavailable. */}}
 stop(){for(const node of this.nodes){try{node.stop();}catch{}}this.nodes=[];}
 play(){this.stop();const ctx=this.context;if(!ctx||ctx.state!=='running')return;
 for(let i=0;i<3;i++){const oscillator=ctx.createOscillator(),gain=ctx.createGain(),start=ctx.currentTime+i*.32;oscillator.type='sine';oscillator.frequency.value=880;gain.gain.setValueAtTime(0,start);gain.gain.linearRampToValueAtTime(.2,start+.015);gain.gain.setValueAtTime(.2,start+.17);gain.gain.linearRampToValueAtTime(0,start+.23);oscillator.connect(gain);gain.connect(ctx.destination);oscillator.onended=()=>{oscillator.disconnect();gain.disconnect();this.nodes=this.nodes.filter(n=>n!==oscillator);};this.nodes.push(oscillator);oscillator.start(start);oscillator.stop(start+.24);}
 }
}
