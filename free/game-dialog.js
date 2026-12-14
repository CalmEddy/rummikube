import QRCode from 'qrcode';
import {singleGame,gameLink,readGame,decodeGame,addGame} from './game-transfer.js';
import {library,commit} from './books.js';

export function shareGame(modal,data,game) {
  const snapshot=singleGame(data,game);
  const d=modal('transfer',[
    '<h2>Share game</h2><strong id="game-name"></strong>',
    '<div id="game-code"><canvas aria-label="Game QR code"></canvas></div>',
    '<p id="scan">Scan with a phone camera and open the link to import this game. Anyone with the code can see the players and scores.</p>',
    '<button class="primary" id="download-game">Download game (JSON)</button>',
    '<p>Send the file to another player. They can open Scorebooks and choose the file under Import game or scorebook.</p>'
  ].join(''));
  d.querySelector('#game-name').textContent=game.title;
  d.querySelector('#download-game').onclick=()=>{
    const link=document.createElement('a');
    link.href=URL.createObjectURL(new Blob([JSON.stringify(snapshot,null,2)],{type:'application/json'}));
    link.download=(game.title.replace(/[^\p{L}\p{N}_-]+/gu,'-')||'game')+'.game.json';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),3000);
  };
  function fallback(message){
    d.querySelector('#game-code').hidden=true;
    d.querySelector('#scan').textContent=message+' Download the game file instead.';
  }
  try {
    const url=gameLink(snapshot);
    if(!url)return fallback('This game is too large for a QR code.');
    QRCode.toCanvas(d.querySelector('canvas'),url,{scale:6,margin:4,errorCorrectionLevel:'M'})
      .catch(()=>fallback('Could not create a QR code.'));
  } catch { fallback('Could not create a QR code.'); }
}

export function receiveGame(modal,raw,opened) {
  const snapshot=readGame(raw);
  const game=snapshot.games[0];
  const d=modal('transfer',[
    '<h2>Import game</h2><strong id="game-name"></strong><p id="details"></p>',
    '<label>Destination scorebook<select id="destination"></select></label>',
    '<p id="roster"></p><p role="alert" class="form-error"></p>',
    '<button class="primary" id="confirm-game">Import game</button>',
    '<button class="secondary" id="cancel-game">Cancel</button>'
  ].join(''));
  const find=s=>d.querySelector(s);
  find('#game-name').textContent=game.title;
  find('#details').textContent=[new Date(game.created).toLocaleDateString(),game.status==='active'?'In progress':'Finished',
    game.rounds.length+(game.rounds.length===1?' round':' rounds')].join(' · ');
  const select=find('select'), button=find('#confirm-game'), error=find('[role=alert]');
  library.books.forEach((book,i)=>select.add(new Option(book.name,i,false,i===library.active)));
  function preview(){
    const data=library.books[Number(select.value)].data;
    find('#roster').textContent=snapshot.players.map(p=>{
      const local=data.players.find(other=>other.id===p.id);
      return local?local.name:p.name+' (new)';
    }).join(', ');
    try { addGame(data,snapshot); button.disabled=false; error.textContent=''; }
    catch(e){ button.disabled=true; error.textContent=e.message; }
  }
  select.onchange=preview;
  preview();
  find('#cancel-game').onclick=()=>d.close();
  button.onclick=()=>{
    const active=Number(select.value);
    try {
      const books=library.books.slice();
      books[active]={...books[active],data:addGame(books[active].data,snapshot)};
      commit({active,books});
    } catch(e){ error.textContent=e.message; return; }
    d.close();
    opened(game.id);
  };
}

export function checkGameLink(modal,opened) {
  if(!location.hash.startsWith('#game='))return;
  const code=location.hash.slice(6);
  window.history.replaceState(null,'',location.pathname+location.search);
  try { receiveGame(modal,decodeGame(code),opened); }
  catch { modal('transfer','<h2>Unable to import game</h2><p>Scan the code again or ask the sender for the game file. Your scores are unchanged.</p>'); }
}
