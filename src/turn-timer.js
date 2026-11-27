import {Countdown} from './timer.js';
import {TurnAlarm} from './alarm.js';
const alarm=new TurnAlarm();
let soundEnabled=false;
try{soundEnabled=localStorage.getItem('tile-tally-turn-alarm')==='on';}catch{}
let duration=60;
try{const saved=Number(localStorage.getItem('tile-tally-turn-seconds'));if(Number.isInteger(saved)&&saved>=5&&saved<=600)duration=saved;}catch{}
const timer=new Countdown(duration);
const panel=document.createElement('section');
panel.className='turn-timer';panel.setAttribute('aria-label','Player turn timer');
panel.innerHTML=`<div class="timer-heading"><strong>Turn timer</strong><button type="button" class="alarm-toggle" id="timer-alarm" aria-label="Audible alarm" aria-pressed="${soundEnabled}">Alarm ${soundEnabled?'on':'off'}</button><span id="timer-status" role="status" aria-live="polite">Ready</span></div><div class="timer-controls"><output class="timer-clock" aria-label="Time remaining" aria-live="off">1:00</output><button type="button" class="secondary" id="timer-toggle">Start</button><button type="button" class="primary" id="timer-reset" title="Start a fresh turn immediately">↻ Next turn</button><label class="timer-duration">Seconds<input type="number" id="timer-duration" aria-label="Turn length in seconds" min="5" max="600" step="1" value="${duration}"></label></div>`;
document.body.append(panel);
const clock=panel.querySelector('output'),toggle=panel.querySelector('#timer-toggle'),status=panel.querySelector('#timer-status'),input=panel.querySelector('#timer-duration');
const soundButton=panel.querySelector('#timer-alarm');
soundButton.onclick=()=>{soundEnabled=!soundEnabled;soundButton.setAttribute('aria-pressed',String(soundEnabled));soundButton.textContent=soundEnabled?'Alarm on':'Alarm off';try{localStorage.setItem('tile-tally-turn-alarm',soundEnabled?'on':'off');}catch{}if(soundEnabled)alarm.unlock();else alarm.stop();};
let expired=false;
function paint(){const seconds=timer.seconds;clock.value=`${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`;toggle.textContent=timer.running?'Pause':seconds===0?'Start again':timer.remaining()<timer.duration*1000?'Resume':'Start';panel.classList.toggle('timer-urgent',seconds>0&&seconds<=10);panel.classList.toggle('timer-expired',seconds===0);if(seconds===0&&!expired){expired=true;status.textContent='Time’s up!';if(soundEnabled)alarm.play();}else if(seconds>0){const text=timer.running?'Turn in progress':timer.remaining()<timer.duration*1000?'Paused':'Ready';if(status.textContent!==text)status.textContent=text;}}
toggle.onclick=()=>{if(soundEnabled)alarm.unlock();alarm.stop();if(timer.running)timer.pause();else{timer.start();expired=false;}paint();};
panel.querySelector('#timer-reset').onclick=()=>{if(soundEnabled)alarm.unlock();alarm.stop();timer.reset(true);expired=false;paint();};
input.onchange=()=>{try{timer.setDuration(Number(input.value));alarm.stop();input.setCustomValidity('');expired=false;try{localStorage.setItem('tile-tally-turn-seconds',String(timer.duration));}catch{}paint();}catch(e){input.setCustomValidity(e.message);input.reportValidity();}};
input.oninput=()=>input.setCustomValidity('');
setInterval(paint,200);
document.addEventListener('visibilitychange',paint);
paint();
