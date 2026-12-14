import {addFeedback} from './feedback.js';
import {standings,ratingLabel} from './standings.js';
import {showHelp} from './help.js';
import './fonts.css';
import './style.css';
import {sendPhoneCode,verifyPhoneCode} from './phone-auth.js';
import QRCode from 'qrcode';
import {makeShareLink,parseInvitation} from './share-link.js';
import {combinedHistory} from './player-directory.js';
import {createSessionRecovery} from './session-recovery.js';
import {setTurnPlayers,currentTurnPlayer} from './turn-timer.js';
import {cloud,listBooks,openBook,persistBook} from './cloud.js';
import {uid,total,statistics,roundsWon,calculateRound} from './model.js';
const INVITE_KEY='tile-tally-pending-invite';
let pendingInvite=null,invitationPrompted=false,inviteError='';
try{const incoming=parseInvitation(location.hash);if(incoming){const previous=JSON.parse(localStorage.getItem(INVITE_KEY));pendingInvite={...incoming,created:Date.now(),accepted:Boolean(previous?.accepted&&previous.code===incoming.code&&previous.game===incoming.game)};localStorage.setItem(INVITE_KEY,JSON.stringify(pendingInvite));window.history.replaceState(null,'',location.pathname+location.search);}else{const saved=JSON.parse(localStorage.getItem(INVITE_KEY));if(saved&&Date.now()-saved.created<86400000&&parseInvitation('#'+new URLSearchParams({join:saved.code,...(saved.game?{game:saved.game}:{})}).toString())){pendingInvite=saved;}}}catch{inviteError='This invitation is invalid. Ask the host for a new QR code.';}
const KEY='tile-tally-v1';
let state={players:[],games:[]}, view='overview', selected=null;
let playerLayout=localStorage.getItem('tile-tally-player-layout')||'table',sortColumn='rating',sortDirection=-1;
const visiblePlayers=()=>state.players.filter(p=>!p.deleted);
const history=()=>cloud.book?combinedHistory(cloud.catalog,cloud.book.id,state):state;
const playerStats=id=>({...statistics(history(),id),roundsWon:roundsWon(history(),id)});
try { const saved=JSON.parse(localStorage.getItem(KEY)); if(saved && Array.isArray(saved.players)&&Array.isArray(saved.games)) state=saved; } catch {}
const app=document.querySelector('#app');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const name=id=>state.players.find(p=>p.id===id)?.name||'Unknown player';
const initials=id=>name(id).split(/\s+/).map(n=>n[0]).join('').slice(0,2).toUpperCase();
const signed=n=>n>0?`+${n}`:n;
const date=g=>new Date(g.created).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'});
const avatar=id=>`<span class="avatar color${Math.max(0,state.players.findIndex(p=>p.id===id))%5}">${esc(initials(id))}</span>`;
async function save(){
 if(cloud.book){if(cloud.busy)return;cloud.busy=true;cloud.pending=true;cloud.error='';render();try{await persistBook(state);cloud.pending=false;}catch(e){cloud.error=e.message+' Your unsaved changes remain visible: export a backup before refreshing.';}finally{cloud.busy=false;render();}return;}
 try{localStorage.setItem(KEY,JSON.stringify(state));}catch{alert('Your browser could not save this change. Export a backup before leaving.');}render();
}
const icon=(type)=>({overview:'◫',sessions:'▦',players:'♧',stats:'▥'}[type]);
function render(){
 const finished=state.games.filter(g=>g.status==='finished');
 app.innerHTML=`<aside class="sidebar"><a class="brand" href="#" data-view="overview"><span class="brand-icon">t<span>•</span></span>tile & tally<span class="brand-dot">.</span></a><nav>${[['overview','Overview'],['sessions','Game sessions'],['players','Players'],['stats','Statistics']].map(([v,n])=>`<button class="nav-item ${view===v?'active':''}" data-view="${v}"><span>${icon(v)}</span>${n}${v==='sessions'?`<small>${state.games.length}</small>`:''}</button>`).join('')}</nav><div class="sidebar-bottom"><div class="mini-tiles"><i>1</i><i>2</i><i>3</i></div><span class="local-dot">●</span> ${cloud.book?'Shared scorebook':'Saved on this device'} <button class="export-link" id="export">Export backup</button><label class="export-link import-label">Import backup<input type="file" id="import" accept="application/json" hidden></label></div></aside><main>${cloudBar()}<div class="page-title"><h1>${{overview:'Overview',sessions:'Games',players:'Players',stats:'Statistics'}[view]}</h1><div class="page-actions"><button type="button" class="secondary" id="get-help">Get help</button><button class="primary" id="new-game"><span>＋</span> New game</button></div></div>${view==='overview'?overview(finished):view==='sessions'?sessions():view==='players'?players():stats()}<div class="mobile-backup"><span>● ${cloud.book?'Shared scorebook':'Saved on this device'}</span><button id="mobile-export">Export backup</button><button id="mobile-import">Import backup</button></div></main><dialog id="modal"></dialog><dialog id="help-dialog" aria-labelledby="help-title"></dialog>`;
 bind();bindCloud();addFeedback('Premium');
 const currentGame=view==='sessions'?state.games.find(g=>g.id===selected):null;
 setTurnPlayers(currentGame?turnGameKey(currentGame):null,currentGame?turnOrder(currentGame).map(id=>({id,name:name(id)})):[]);
 if(cloud.busy){app.querySelector('main').inert=true;app.querySelector('.sidebar').inert=true;}
}
function overview(finished){
 const all=history(),top=standings(visiblePlayers(),playerStats).filter(p=>p.played).slice(0,3);
 return `<section class="summary-grid"><article class="metric"><span>Games completed</span><strong>${all.games.filter(g=>g.status==='finished').length}</strong></article><article class="metric"><span>Players</span><strong>${visiblePlayers().length}</strong></article><article class="metric"><span>Rounds recorded</span><strong>${all.games.reduce((s,g)=>s+g.rounds.length,0)}</strong></article></section><button class="primary start-game-button" id="start-game">＋ Start a game</button><div class="lower-grid"><section><div class="section-heading"><h2>Recent sessions</h2><button class="text-btn" data-view="sessions">View all →</button></div><div class="session-list">${state.games.length?[...state.games].reverse().slice(0,3).map(gameCard).join(''):'<p class="empty-card">No sessions yet.</p>'}</div></section><section><div class="section-heading"><h2>Current standings</h2><button class="text-btn" data-view="stats">Statistics →</button></div><div class="table-card">${top.length?top.map((p,i)=>`<div class="player-line"><span class="rank">${i+1}</span>${avatar(p.id)}<strong>${esc(p.name)}</strong><span class="player-points">${ratingLabel(p.rating)} <small>rating</small></span></div>`).join('') :'<p>Finish a game to see standings.</p>'}</div></section></div>`;
}

function gameCard(g){let sorted=[...g.players].sort((a,b)=>total(g,b)-total(g,a));return `<button class="game-card" data-game="${g.id}"><div class="game-card-top"><span class="session-icon">▦</span><div><strong>${esc(g.title)}</strong><small>${date(g)} · ${g.players.length} players · ${g.rounds.length} rounds</small></div><span class="status ${g.status}">${g.status==='active'?'In progress':'Completed'}</span></div><div class="game-card-bottom"><span>${sorted.slice(0,3).map(id=>avatar(id)).join('')}</span><span>${g.rounds.length?`${esc(name(sorted[0]))} ${g.status==='active'?'leads':'on top'} · <b>${signed(total(g,sorted[0]))}</b>`:'Ready for the first round'} →</span></div></button>`;}
function sessions(){if(selected){const g=state.games.find(g=>g.id===selected);if(g)return scorecard(g);}return `<div class="section-heading"><h2>All sessions <span class="count">${state.games.length}</span></h2><select id="filter" aria-label="Filter sessions"><option value="all">All sessions</option><option value="active">In progress</option><option value="finished">Completed</option></select></div><div class="sessions-grid" id="sessions-list">${state.games.length?[...state.games].reverse().map(gameCard).join(''):'<div class="empty-card wide"><div class="empty-symbol">▦</div><p>No sessions yet.</p></div>'}</div>`;}
function turnGameKey(g){return (cloud.book?.id||'device')+'-'+g.id;}
function turnOrder(g){return (g.turnOrder||g.players).filter(id=>g.players.includes(id)&&!(g.inactivePlayers||[]).includes(id));}
function scorecard(g){const ranked=[...g.players].sort((a,b)=>total(g,b)-total(g,a));return `<button class="text-btn back" id="back">← All sessions</button><section class="score-panel"><div class="section-heading"><div><span class="eyebrow">${date(g)} · ${g.status==='active'?'IN PROGRESS':'COMPLETED'}</span><h2>${esc(g.title)}</h2></div><div class="game-tools"><button class="secondary" id="share-game">Share QR</button><button class="secondary" id="manage-game-players">Players & turn order</button><button class="secondary" id="rename-game">Rename</button></div></div><p class="hint">Enter remaining rack values; round scores are calculated automatically. Highest total wins. Tap any round to edit it.</p><div class="score-scroll"><table><thead><tr><th>Round</th>${ranked.map(id=>`<th>${avatar(id)}<span>${esc(name(id))}${(g.inactivePlayers||[]).includes(id)?' (left)':''}</span></th>`).join('')}<th></th></tr></thead><tbody>${g.rounds.map((r,i)=>`<tr class="round-row" data-round="${r.id}"><td><button class="round-edit" data-round="${r.id}">Round ${i+1} ✎</button></td>${ranked.map(id=>`<td class="${r.scores[id]>0?'positive':r.scores[id]<0?'negative':''}">${signed(r.scores[id])}</td>`).join('')}<td><button class="delete-round" data-delete-round="${r.id}" aria-label="Delete round ${i+1}">×</button></td></tr>`).join('')}<tr class="total-row"><th>Total</th>${ranked.map(id=>`<td>${signed(total(g,id))}</td>`).join('')}<td></td></tr></tbody></table></div>${!g.rounds.length?'<div class="round-empty">A fresh start. Add your first round below.</div>':''}<div class="score-actions"><button class="primary" id="add-round">＋ Add round</button><button class="secondary" id="finish-game">${g.status==='active'?'Finish session':'Reopen session'}</button><button class="danger-text" id="delete-game">Delete session</button></div><p class="hint">${g.status==='finished'?'This session counts toward lifetime statistics. Editing a score updates statistics automatically.':'Finish the session to include it in lifetime statistics.'}</p></section>`;}
const statColumns=[['name','Player'],['rating','Rating'],['played','Games'],['wins','Games won'],['roundsWon','Rounds won'],['rate','Win rate'],['points','Points'],['average','Average'],['best','Best game']];
function sortedPlayers(){return standings(visiblePlayers(),playerStats,sortColumn,sortDirection);}
function playerActions(p){return `<button class="text-btn" data-edit-player="${p.id}">Edit</button><button class="danger-text" data-delete-player="${p.id}">Delete</button>`;}
function statisticsTable(actions=false){return `<section class="score-panel"><div class="score-scroll"><table class="leaderboard"><thead><tr>${statColumns.map(([key,label])=>`<th aria-sort="${sortColumn===key?(sortDirection===1?'ascending':'descending'):'none'}"><button class="sort-header" data-sort="${key}">${label}${sortColumn===key?(sortDirection===1?' ↑':' ↓'):' ↕'}</button></th>`).join('')}${actions?'<th>Actions</th>':''}</tr></thead><tbody>${sortedPlayers().map(p=>`<tr><td>${avatar(p.id)}<strong>${esc(p.name)}</strong></td><td>${ratingLabel(p.rating)}</td><td>${p.played}</td><td>${p.wins}</td><td>${p.roundsWon}</td><td>${p.rate}%</td><td>${signed(p.points)}</td><td>${signed(p.average)}</td><td>${signed(p.best)}</td>${actions?`<td>${playerActions(p)}</td>`:''}</tr>`).join('')}</tbody></table></div>${!visiblePlayers().length?'<p class="round-empty">No players yet.</p>':''}</section>`;}
function players(){return `<div class="section-heading"><h2>${visiblePlayers().length} players</h2><div class="game-tools"><button class="secondary" data-layout="table" aria-pressed="${playerLayout==='table'}">Table</button><button class="secondary" data-layout="cards" aria-pressed="${playerLayout==='cards'}">Cards</button><button class="secondary" id="add-player">＋ Add player</button></div></div>${playerLayout==='table'?statisticsTable(true):`<div class="players-grid">${sortedPlayers().map(p=>`<article class="profile-card">${avatar(p.id)}<h2>${esc(p.name)}</h2><div class="profile-stats"><div><strong>${p.wins}</strong><span>Games won</span></div><div><strong>${p.roundsWon}</strong><span>Rounds won</span></div><div><strong>${signed(p.points)}</strong><span>Points</span></div></div>${playerActions(p)}</article>`).join('')}</div>`}`;}
function stats(){return `<div class="section-heading"><h2>All scorebooks</h2><span class="hint">Completed games · click a column to sort</span></div><p class="hint">Rating divides total points by completed games plus five. This keeps early results closer to zero. Average shows actual points per game.</p>${statisticsTable()}`;}

function modal(topic, content){
 const d=document.querySelector('#modal');
 d.innerHTML=`<button class="close" aria-label="Close dialog">×</button>${content}<button type="button" class="secondary dialog-help">Get help</button>`;
 d.querySelector('.close').onclick=()=>d.close();
 d.querySelector('.dialog-help').onclick=()=>showHelp(topic, d.querySelector('[name="mode"]')?.value);
 d.onclick=e=>{if(e.target===d)d.close();};
 d.showModal();
 return d;
}
function playerModal(id){const p=state.players.find(p=>p.id===id);const d=modal('players', `<span class="eyebrow">THE MORE, THE MERRIER</span><h2>${p?'Edit player':'Save a seat.'}</h2><p>Use this player in every game session.</p><form><label>Player name<input name="name" required maxlength="30" value="${esc(p?.name||'')}" placeholder="e.g. Alex" autocomplete="off"></label><button class="primary">${p?'Save changes':'Add player'}</button></form>`);d.querySelector('form').onsubmit=e=>{e.preventDefault();const n=new FormData(e.target).get('name').trim();if(!n)return;if(state.players.some(x=>x.id!==id&&x.name.toLowerCase()===n.toLowerCase())){alert('A player with that name already exists.');return;}if(p)p.name=n;else state.players.push({id:uid(),name:n});d.close();save();};}
function newGame(){const d=modal('newGame', `<span class="eyebrow">LET’S PLAY</span><h2>Around the table.</h2><p>Choose 2–6 players for your next game.</p><form><label>Session name<input name="title" required maxlength="60" value="Game night" autocomplete="off"></label><label class="label-title">Who’s playing?</label><div class="player-options">${visiblePlayers().map(p=>`<label class="player-option"><input type="checkbox" name="players" value="${p.id}">${avatar(p.id)}${esc(p.name)}</label>`).join('')}</div><div class="inline-add"><input id="quick-name" aria-label="New player name" placeholder="New player’s name" maxlength="30"><button type="button" class="secondary" id="quick-add">＋ Add</button></div><p class="form-error" role="alert"></p><button class="primary full">Start game →</button></form>`);
 d.querySelector('#quick-add').onclick=()=>{const input=d.querySelector('#quick-name'),n=input.value.trim();if(!n)return;const existing=state.players.find(p=>p.name.toLowerCase()===n.toLowerCase());if(existing){d.querySelector(`input[value="${existing.id}"]`).checked=true;input.value='';return;}const p={id:uid(),name:n};state.players.push(p);d.querySelector('.player-options').insertAdjacentHTML('beforeend',`<label class="player-option"><input type="checkbox" name="players" checked value="${p.id}">${avatar(p.id)}${esc(n)}</label>`);input.value='';input.focus();};
 d.querySelector('form').onsubmit=e=>{e.preventDefault();const f=new FormData(e.target),ids=f.getAll('players'),title=f.get('title').trim();if(ids.length<2||ids.length>6||!title){d.querySelector('.form-error').textContent='Enter a name and choose between 2 and 6 players.';return;}const g={id:uid(),title,players:ids,created:new Date().toISOString(),status:'active',rounds:[]};state.games.push(g);selected=g.id;view='sessions';d.close();save();};}
function manageGamePlayers(g){
 const d=modal('roster', `<h2>Players & turn order</h2><p>Use the arrows to set playing order. Uncheck a player to remove them from future turns; their past scores stay in the table. Renaming updates their player profile.</p><form><div id="game-player-list"></div><label>Add existing player<select id="existing-player"><option value="">Choose a player</option>${visiblePlayers().filter(p=>!g.players.includes(p.id)).map(p=>`<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select></label><button type="button" class="secondary" id="add-existing">Add selected player</button><label>Or add a new player<input id="new-game-player" maxlength="30" placeholder="Player name"></label><button type="button" class="secondary" id="add-new-player">Add new player</button><p class="form-error" role="alert"></p><button class="primary full">Save players & order</button></form>`);
 const list=d.querySelector('#game-player-list');
 function row(id,n,active){const el=document.createElement('div');el.className='game-player-row';el.dataset.id=id;el.innerHTML=`<label class="playing-check"><input type="checkbox" aria-label="${esc(n)} playing" ${active?'checked':''}> Playing</label><input class="player-name-edit" aria-label="Player name" value="${esc(n)}" maxlength="30" required><div><button type="button" class="secondary move-up" aria-label="Move ${esc(n)} earlier">↑</button><button type="button" class="secondary move-down" aria-label="Move ${esc(n)} later">↓</button></div>`;el.querySelector('.move-up').onclick=()=>{if(el.previousElementSibling)list.insertBefore(el,el.previousElementSibling);};el.querySelector('.move-down').onclick=()=>{if(el.nextElementSibling)list.insertBefore(el.nextElementSibling,el);};list.append(el);}
 [...turnOrder(g),...g.players.filter(id=>!turnOrder(g).includes(id))].forEach(id=>row(id,name(id),!(g.inactivePlayers||[]).includes(id)));
 d.querySelector('#add-existing').onclick=()=>{const select=d.querySelector('#existing-player'),id=select.value;if(!id)return;if(![...list.children].some(el=>el.dataset.id===id))row(id,name(id),true);select.value='';};
 d.querySelector('#add-new-player').onclick=()=>{const input=d.querySelector('#new-game-player'),n=input.value.trim();if(!n)return;row(uid(),n,true);input.value='';};
 d.querySelector('form').onsubmit=e=>{e.preventDefault();const rows=[...list.children],active=rows.filter(el=>el.querySelector('[type=checkbox]').checked).map(el=>el.dataset.id),entries=rows.map(el=>({id:el.dataset.id,name:el.querySelector('.player-name-edit').value.trim()}));const error=d.querySelector('.form-error');if(active.length<2||active.length>6){error.textContent='Choose 2–6 active players.';return;}
 const profiles=new Map(state.players.map(p=>[p.id,p]));
 const editedNames=new Map(entries.map(p=>[p.id,p.name]));
 const otherPlayers=visiblePlayers().filter(p=>!editedNames.has(p.id));
 const finalNames=[...otherPlayers,...entries];
 const normalizeName=value=>value.trim().toLowerCase();
 for(const entry of entries){
  const original=profiles.get(entry.id);
  if(original&&entry.name===original.name.trim())continue;
  if(!entry.name){error.textContent='Enter a name for each new or renamed player.';return;}
  if(finalNames.some(p=>p.id!==entry.id&&normalizeName(p.name)===normalizeName(entry.name))){
   error.textContent=`“${entry.name}” is already in use. Choose a different name or add the existing player.`;
   return;
  }
 }
 const oldPlayers=[...g.players];for(const r of g.rounds)r.participants ||= [...oldPlayers];
 for(const p of entries){const existing=profiles.get(p.id);if(!existing)state.players.push(p);else if(p.name!==existing.name.trim())existing.name=p.name;if(!g.players.includes(p.id)){g.players.push(p.id);for(const r of g.rounds)r.scores[p.id]=0;}}
 g.turnOrder=active;g.inactivePlayers=g.players.filter(id=>!active.includes(id));d.close();save();};
}
function roundModal(g,r){
 const participants=r?(r.participants||g.players):turnOrder(g);
 const mode=r?.scoring?.mode || (r?'manual':'normal');
 const d=modal('round', `<span class="eyebrow">${r?'EDIT SCORE':'ONE ROUND AT A TIME'}</span><h2>${r?'Edit round '+(g.rounds.indexOf(r)+1):'Round '+(g.rounds.length+1)}</h2><form><label>Round ending<select name="mode"><option value="normal">A player went out</option><option value="blocked">Pool empty — no one can play</option><option value="manual">Manual scores / house rules</option></select></label><label id="winner-label">Who went out?<select name="winner"><option value="">Choose a player</option>${participants.map(id=>`<option value="${id}">${esc(name(id))}</option>`).join('')}</select></label><p class="hint" id="entry-help"></p><label class="round-layout-toggle"><input type="checkbox" name="tableEntry" aria-controls="round-entry-table"> Table entry</label><div class="round-entry-cards">${participants.map(id=>`<div class="rack-entry">${avatar(id)}<strong>${esc(name(id))}</strong><label><span class="tile-label">Numbered tile total</span><span class="stepper"><button type="button" data-step="-1" data-field="tiles-${id}" aria-label="Decrease ${esc(name(id))} score">−</button><input aria-label="${esc(name(id))} tile total" name="tiles-${id}" type="number" step="1" min="0" max="9999" required value="${r?.scoring?.racks?.[id]?.tiles??(r?.scores[id]??0)}"><button type="button" data-step="1" data-field="tiles-${id}" aria-label="Increase ${esc(name(id))} score">+</button></span></label><label class="joker-label">Jokers<span class="stepper joker-stepper"><button type="button" data-step="-1" data-field="jokers-${id}" aria-label="Decrease ${esc(name(id))} jokers">−</button><input aria-label="${esc(name(id))} jokers" name="jokers-${id}" type="number" step="1" min="0" max="2" required value="${r?.scoring?.racks?.[id]?.jokers??0}"><button type="button" data-step="1" data-field="jokers-${id}" aria-label="Increase ${esc(name(id))} jokers">+</button></span></label></div>`).join('')}</div><div id="round-entry-table" class="round-entry-scroll" hidden><table aria-label="Round scores"><thead><tr><th scope="col">Player</th><th scope="col" class="round-tile-heading">Numbered tile total</th><th scope="col" class="round-joker-column">Jokers</th></tr></thead><tbody></tbody></table></div><p class="form-error" role="alert"></p><button class="primary full">Save ${r?'changes':'round'} →</button></form>`);
 const form=d.querySelector('form'),modeInput=form.elements.mode,winnerInput=form.elements.winner;
 const toggle=form.elements.tableEntry;
 const cards=form.querySelector('.round-entry-cards');
 const table=form.querySelector('#round-entry-table');
 const body=table.querySelector('tbody');
 const entries=[...cards.children].map(card=>{
  const fields=[...card.children];
  const row=body.insertRow();
  const player=document.createElement('th');
  player.scope='row';
  row.append(player);
  const tiles=row.insertCell();
  const jokers=row.insertCell();
  jokers.className='round-joker-column';
  return {card,fields,player,tiles,jokers};
 });

 function updateLayout(){
  const tableEntry=toggle.checked;
  cards.hidden=tableEntry;
  table.hidden=!tableEntry;
  for(const {card,fields,player,tiles,jokers} of entries){
   if(tableEntry){
    const [avatar, name, tileField, jokerField]=fields;
    player.append(avatar,name);
    tiles.append(tileField);
    jokers.append(jokerField);
   }else{
    card.append(...fields);
   }
  }
 }
 toggle.checked=localStorage.getItem('tile-tally-round-layout')==='table';
 toggle.onchange=()=>{
  updateLayout();
  localStorage.setItem('tile-tally-round-layout',toggle.checked?'table':'cards');
 };
 updateLayout();
 modeInput.value=mode;winnerInput.value=r?.scoring?.winner||(!r?currentTurnPlayer(turnGameKey(g)):'')||'';
 function update(){const manual=modeInput.value==='manual',normal=modeInput.value==='normal';d.querySelector('#winner-label').hidden=!normal;d.querySelector('#entry-help').textContent=manual?'Counting tiles? Count 1 point per numbered tile and 30 per joker. Enter each player’s final score.':normal?'Add up each opponent’s numbered tiles. Enter jokers separately at 30 points each.':'Enter everyone’s numbered-tile totals and joker counts. The lowest rack wins. Tied for lowest? Switch to manual scores.';
 participants.forEach(id=>{const input=form.elements['tiles-'+id],joker=form.elements['jokers-'+id],won=normal&&winnerInput.value===id;input.min=manual?'-99999':'0';input.disabled=won;joker.disabled=manual||won;if(won){input.value=0;joker.value=0;}d.querySelectorAll('.tile-label')[participants.indexOf(id)].textContent=manual?'Signed score':'Numbered tile total';input.setAttribute('aria-label',name(id)+(manual?' score':' tile total'));});d.querySelectorAll('.joker-label, .round-joker-column').forEach(el=>el.hidden=manual);
 table.querySelector('.round-tile-heading').textContent=manual?'Signed score':'Numbered tile total';}
 function updateSteppers(){d.querySelectorAll('[data-step]').forEach(button=>{const input=form.elements[button.dataset.field],value=Number(input.value)||0;button.disabled=input.disabled||(Number(button.dataset.step)<0?value<=Number(input.min):value>=Number(input.max));});}
 d.querySelectorAll('[data-step]').forEach(button=>button.onclick=()=>{const input=form.elements[button.dataset.field];if(input.disabled)return;const value=Number(input.value)||0;input.value=Math.max(Number(input.min),Math.min(Number(input.max),value+Number(button.dataset.step)));input.dispatchEvent(new Event('input',{bubbles:true}));});
 d.querySelectorAll('input[type=number]').forEach(input=>{input.addEventListener('input',updateSteppers);input.addEventListener('focus',()=>input.select());});
 modeInput.onchange=()=>{update();updateSteppers();};winnerInput.onchange=()=>{update();updateSteppers();};update();updateSteppers();
 form.onsubmit=e=>{e.preventDefault();const racks=Object.fromEntries(participants.map(id=>[id,{tiles:Number(form.elements['tiles-'+id].value),jokers:Number(form.elements['jokers-'+id].value)}]));try{let scores,scoring;if(modeInput.value==='manual'){scores=Object.fromEntries(participants.map(id=>[id,racks[id].tiles]));if(Object.values(scores).some(n=>!Number.isSafeInteger(n)))throw Error('Enter whole-number scores.');}else{const result=calculateRound(participants,racks,winnerInput.value,modeInput.value==='blocked');scores=result.scores;scoring={mode:modeInput.value,racks,winner:result.winner};}scores={...Object.fromEntries(g.players.map(id=>[id,0])),...scores};if(r){r.scores=scores;if(scoring)r.scoring=scoring;else delete r.scoring;}else g.rounds.push({id:uid(),scores,participants:[...participants],...(scoring?{scoring}:{})});d.close();save();}catch(err){d.querySelector('.form-error').textContent=err.message;}};
}

function bind(){
 document.getElementById('get-help').onclick=()=>showHelp(view==='sessions'&&selected?'scorecard':view);
 document.querySelectorAll('[data-layout]').forEach(b=>b.onclick=()=>{playerLayout=b.dataset.layout;localStorage.setItem('tile-tally-player-layout',playerLayout);render();});
 document.querySelectorAll('[data-sort]').forEach(b=>b.onclick=()=>{if(sortColumn===b.dataset.sort)sortDirection*=-1;else{sortColumn=b.dataset.sort;sortDirection=sortColumn==='name'?1:-1;}render();});
 document.querySelectorAll('[data-delete-player]').forEach(b=>b.onclick=()=>{const p=state.players.find(p=>p.id===b.dataset.deletePlayer);if(confirm('Delete '+p.name+' from the player directory? Existing scores and games are preserved. They will no longer appear in player lists or new game selection.')){p.deleted=true;save();}});
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=e=>{e.preventDefault();view=b.dataset.view;selected=null;render();});['new-game','start-game','first-game'].forEach(id=>{const b=document.getElementById(id);if(b)b.onclick=newGame;});document.getElementById('add-player')?.addEventListener('click',()=>playerModal());document.querySelectorAll('[data-edit-player]').forEach(b=>b.onclick=()=>playerModal(b.dataset.editPlayer));document.querySelectorAll('[data-game]').forEach(b=>b.onclick=()=>{selected=b.dataset.game;view='sessions';render();});document.getElementById('back')?.addEventListener('click',()=>{selected=null;render();});document.getElementById('filter')?.addEventListener('change',e=>{document.querySelectorAll('[data-game]').forEach(b=>{b.hidden=e.target.value!=='all'&&state.games.find(g=>g.id===b.dataset.game).status!==e.target.value;});});
 const g=state.games.find(g=>g.id===selected);if(g){document.getElementById('share-game').onclick=()=>shareModal(g);document.getElementById('manage-game-players').onclick=()=>manageGamePlayers(g);document.getElementById('add-round')?.addEventListener('click',()=>roundModal(g));document.querySelectorAll('.round-edit').forEach(b=>b.onclick=()=>roundModal(g,g.rounds.find(r=>r.id===b.dataset.round)));document.querySelectorAll('[data-delete-round]').forEach(b=>b.onclick=()=>{if(confirm('Delete this round? Player totals and statistics will update.')){g.rounds=g.rounds.filter(r=>r.id!==b.dataset.deleteRound);save();}});document.getElementById('finish-game').onclick=()=>{if(g.status==='active'&&!g.rounds.length){alert('Add at least one round before finishing.');return;}g.status=g.status==='active'?'finished':'active';save();};document.getElementById('delete-game').onclick=()=>{if(confirm('Permanently delete this session and its scores?')){state.games=state.games.filter(x=>x.id!==g.id);selected=null;save();}};document.getElementById('rename-game').onclick=()=>{const d=modal('rename', `<h2>Rename session</h2><form><label>Session name<input name="title" required maxlength="60" value="${esc(g.title)}"></label><button class="primary">Save name</button></form>`);d.querySelector('form').onsubmit=e=>{e.preventDefault();const n=new FormData(e.target).get('title').trim();if(n){g.title=n;d.close();save();}};};}
 document.getElementById('mobile-export').onclick=()=>document.getElementById('export').click();document.getElementById('mobile-import').onclick=()=>document.getElementById('import').click();document.getElementById('export').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='tile-and-tally-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};document.getElementById('import').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const s=JSON.parse(await f.text());if(!Array.isArray(s.players)||!Array.isArray(s.games)||!s.players.every(p=>typeof p.id==='string'&&/^[a-zA-Z0-9_-]+$/.test(p.id)&&typeof p.name==='string')||new Set(s.players.map(p=>p.id)).size!==s.players.length||!s.games.every(g=>typeof g.id==='string'&&/^[a-zA-Z0-9_-]+$/.test(g.id)&&typeof g.title==='string'&&['active','finished'].includes(g.status)&&!isNaN(Date.parse(g.created))&&Array.isArray(g.players)&&g.players.length>=2&&new Set(g.players).size===g.players.length&&g.players.every(id=>s.players.some(p=>p.id===id))&&Array.isArray(g.rounds)&&g.rounds.every(r=>typeof r.id==='string'&&/^[a-zA-Z0-9_-]+$/.test(r.id)&&r.scores&&g.players.every(id=>Number.isSafeInteger(r.scores[id])))))throw Error();if(confirm('Replace all current players and sessions with this backup? Export first if you want to keep your existing data.')){state=s;selected=null;save();}}catch{alert('This file is not a valid Tile & Tally backup.');}};
}
async function shareModal(game){
 if(!cloud.book){modal('invite', `<h2>Share this game</h2><p>Open a shared scorebook first. Device-only games cannot be joined from another phone.</p><button class="primary" id="share-connect">Scorebooks & sharing</button>`).querySelector('#share-connect').onclick=accountModal;return;}
 let link;try{link=makeShareLink(new URL(import.meta.env.BASE_URL,location.origin).href,cloud.book.invite_code,game?.id);}catch(e){alert(e.message);return;}
 const d=modal('invite', `<h2>Share ${game?'game':'scorebook'}</h2><p>${esc(cloud.book.name)}${game?' · '+esc(game.title):''}</p><div class="qr-container" role="status">Generating QR code…</div><p>Scan with your phone’s camera. Sign in to join and edit this scorebook. The invitation grants access to all its sessions, not just this game.</p><label>Invitation link<input aria-label="Invitation link" readonly value="${esc(link)}"></label><button class="primary" id="copy-invite">Copy link</button><p class="share-status" role="status"></p>`);
 d.querySelector('#copy-invite').onclick=async()=>{try{await navigator.clipboard.writeText(link);d.querySelector('.share-status').textContent='Link copied.';}catch{d.querySelector('input').select();d.querySelector('.share-status').textContent='Select and copy the link above.';}};
 try{const data=await QRCode.toDataURL(link,{width:320,margin:4,errorCorrectionLevel:'M',color:{dark:'#163d30',light:'#ffffff'}});const img=document.createElement('img');img.src=data;img.alt='Scan to join '+cloud.book.name;img.width=320;img.height=320;d.querySelector('.qr-container').replaceChildren(img);}catch{d.querySelector('.qr-container').textContent='QR code unavailable. Use the invitation link below.';}
}
function handleInvitation(){
 if(inviteError){cloud.error=inviteError;inviteError='';render();return;}
 if(!pendingInvite||cloud.busy||document.querySelector('dialog[open]'))return;
 if(pendingInvite.accepted&&cloud.session){joinInvitation();return;}
 if(invitationPrompted)return;invitationPrompted=true;
 const d=modal('invite', `<h2>Join shared game</h2><p>This invitation lets you view and edit the shared scorebook and all its game sessions.</p><button class="primary" id="accept-invite">${cloud.session?'Join scorebook':'Sign in to join'}</button><button class="secondary" id="decline-invite">Not now</button>`);
 d.querySelector('#decline-invite').onclick=()=>{pendingInvite=null;localStorage.removeItem(INVITE_KEY);d.close();};
 d.querySelector('#accept-invite').onclick=()=>{pendingInvite.accepted=true;localStorage.setItem(INVITE_KEY,JSON.stringify(pendingInvite));d.close();if(cloud.session)joinInvitation();else accountModal();};
}
async function joinInvitation(){
 if(!pendingInvite||cloud.busy)return;
 if(cloud.pending){cloud.error='Export or save your unsaved edits before joining another scorebook.';render();return;}
 const invitation=pendingInvite;
 await runCloud(async()=>{
  const {data,error}=await cloud.client.rpc('join_scorebook',{code:invitation.code});if(error)throw error;
  state=await openBook(data);selected=invitation.game&&state.games.some(g=>g.id===invitation.game)?invitation.game:null;view='sessions';
  pendingInvite=null;inviteError='';cloud.error='';localStorage.removeItem(INVITE_KEY);window.history.replaceState(null,'',location.pathname+location.search);
 });
 if(pendingInvite){pendingInvite.accepted=false;localStorage.setItem(INVITE_KEY,JSON.stringify(pendingInvite));invitationPrompted=false;}
}
function cloudBar(){return `<section class="cloud-bar" aria-label="Shared scorebook"><div><strong>${cloud.book?esc(cloud.book.name):'Shared scorebooks'}</strong><p role="status">${cloud.busy?'Connecting…':cloud.pending?'Unsaved changes — retry or export before refreshing.':cloud.book?'Connected · changes save to Supabase':cloud.session?'Signed in as '+esc((cloud.session.user.email||cloud.session.user.phone||'your account'))+' · choose or create a scorebook':'Use a shared scorebook to sync players and statistics.'}</p>${cloud.error?`<p class="form-error" role="alert">${esc(cloud.error)}</p>`:''}</div><div class="cloud-actions">${pendingInvite?'<button class="secondary" id="resume-invite">Join invitation</button>':''}${cloud.pending?'<button class="secondary" id="retry-cloud">Retry save</button>':''}<button class="secondary" id="account">${cloud.session?'Scorebooks & sharing':'Sign in / sync'}</button>${cloud.book?'<button class="secondary" id="refresh-cloud">Refresh</button>':''}</div></section>`;}
function bindCloud(){document.getElementById('resume-invite')?.addEventListener('click',()=>{invitationPrompted=false;handleInvitation();});document.getElementById('account').onclick=accountModal;document.getElementById('retry-cloud')?.addEventListener('click',save);document.getElementById('refresh-cloud')?.addEventListener('click',()=>refreshCloud());}
async function runCloud(task){cloud.busy=true;cloud.error='';render();try{await task();}catch(e){cloud.error=e.message;}finally{cloud.busy=false;render();}}
async function refreshCloud(){if(cloud.pending&&!confirm('Discard unsaved changes and load the shared version? Export a backup first to keep them.'))return;await runCloud(async()=>{state=await openBook(cloud.book.id);cloud.pending=false;selected=null;});}
function localState(){try{return JSON.parse(localStorage.getItem(KEY))||{players:[],games:[]};}catch{return {players:[],games:[]};}}
function phoneModal(link){
 const originalUser=cloud.session?.user.id;
 const d=modal('phone', `<h2>${link?'Link your phone':'Sign in by SMS'}</h2><p>${link?'Verify your phone to add SMS sign-in to this account. Your scorebooks stay with this account.':'Enter your phone number, then the code sent by text message.'}</p><form id="phone-form"><label>Phone number<input name="phone" type="tel" autocomplete="tel" placeholder="+13175551234" required></label>${link?'':'<label class="phone-create"><input type="checkbox" name="create"> Create a new account (new players only)</label>'}<button class="primary" id="send-sms">Send text message</button></form><form id="sms-code-form" hidden><label>SMS code<input name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" required></label><button class="primary">Verify ${link?'phone':'& sign in'}</button></form><p class="auth-status" role="status"></p><button class="text-btn" id="phone-back">Back</button>`);
 let phone=null,nextSend=0,sending=false;
 const status=d.querySelector('.auth-status'),send=d.querySelector('#send-sms'),phoneForm=d.querySelector('#phone-form');
 const cooldown=setInterval(()=>{const left=Math.max(0,Math.ceil((nextSend-Date.now())/1000));send.disabled=sending||left>0;send.textContent=left?'Resend in '+left+'s':phone?'Resend text message':'Send text message';},1000);
 d.addEventListener('close',()=>clearInterval(cooldown),{once:true});
 d.querySelector('#phone-back').onclick=()=>{d.close();accountModal();};
 phoneForm.onsubmit=async e=>{e.preventDefault();if(sending||Date.now()<nextSend)return;sending=true;send.disabled=true;try{phone=await sendPhoneCode(cloud.client.auth,phoneForm.elements.phone.value,{link,createAccount:Boolean(phoneForm.elements.create?.checked)});nextSend=Date.now()+60000;phoneForm.elements.phone.readOnly=true;if(phoneForm.elements.create)phoneForm.elements.create.disabled=true;d.querySelector('#sms-code-form').hidden=false;status.textContent='Code sent. Check your text messages.';}catch(e){status.textContent=e.message;send.disabled=false;}finally{sending=false;}};
 d.querySelector('#sms-code-form').onsubmit=async e=>{e.preventDefault();const button=e.target.querySelector('button');button.disabled=true;try{await verifyPhoneCode(cloud.client.auth,phone,e.target.elements.code.value,link);const {data,error}=await cloud.client.auth.getSession();if(error)throw error;if(!data.session)throw Error('No session returned. Try signing in again.');if(link&&data.session.user.id!==originalUser)throw Error('Account mismatch. Sign back into your original account.');cloud.session=data.session;d.close();if(link){render();accountModal();}else{await runCloud(()=>restoreSignedInUser(data.session));if(pendingInvite)handleInvitation();else accountModal();}}catch(e){status.textContent=e.message;button.disabled=false;}};
}
function accountModal(){
 if(!cloud.client){modal('sharing', `<h2>Connect Supabase</h2><p>${esc(cloud.configurationError||'Shared storage is not configured for this deployment yet. Your device data is still available.')}</p><p>Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to GitHub Actions repository variables, apply the SQL migration, then redeploy. See the repository README for steps. Never use a service-role key.</p>`);return;}
 if(!cloud.session){const d=modal('sharing', `<h2>Take your table with you.</h2><p>We’ll email you a secure sign-in link. Open it to return to Tile & Tally. You’ll stay signed in on this browser until you sign out or your session expires.</p><button class="primary full" type="button" id="sms-login">Sign in by text message</button><p class="hint">Already using email? Sign in below first, then link your phone to keep your scorebooks.</p><form id="email-form"><label>Email<input type="email" name="email" autocomplete="email" required></label><button class="primary">Email me a sign-in link</button></form><p role="status" class="auth-status"></p>`);d.querySelector('#sms-login').onclick=()=>phoneModal(false);d.querySelector('#email-form').onsubmit=async e=>{e.preventDefault();const button=e.target.querySelector('button');button.disabled=true;try{const email=new FormData(e.target).get('email').trim();const {error}=await cloud.client.auth.signInWithOtp({email,options:{emailRedirectTo:new URL(import.meta.env.BASE_URL,window.location.origin).href}});if(error)throw error;d.querySelector('.auth-status').textContent='Check your email and open the newest sign-in link. It should return here. If it opens another app, the Supabase project administrator must add this app’s URL to Authentication → URL Configuration → Redirect URLs.';}catch(e){d.querySelector('.auth-status').textContent=e.message;}finally{button.disabled=false;}};return;}

 const d=modal('sharing', `<h2>Your scorebooks</h2><p>Signed in as ${esc((cloud.session.user.email||cloud.session.user.phone||'your account'))}. Members of a scorebook can view and edit all its players and sessions.</p><button class="secondary" id="link-phone">${cloud.session.user.phone?'Change linked phone':'Link phone for SMS sign-in'}</button><label>Open scorebook<select id="book-choice"><option value="">Choose a scorebook</option>${cloud.books.map(b=>`<option value="${b.id}">${esc(b.name)}</option>`).join('')}</select></label><button class="secondary" id="open-book">Open</button><form id="create-book"><label>New scorebook name<input name="name" maxlength="80" required placeholder="Friday game night"></label><button class="primary">Create shared scorebook</button></form><form id="join-book"><label>Invite code<input name="code" required placeholder="Paste an invite code"></label><button class="secondary">Join scorebook</button></form>${cloud.book?`<button class="secondary" id="share-scorebook">Share QR code</button><details><summary>Invite someone</summary><p>Share this code privately. Anyone with the code and a signed-in account can join and edit this scorebook.</p><input aria-label="Invite code" readonly value="${esc(cloud.book.invite_code)}"></details><button class="secondary" id="upload-local">Import this device’s saved data</button>`:''}<p class="form-error" role="alert"></p><div class="score-actions"><button class="secondary" id="use-local">Use device data</button><button class="secondary" id="sign-out">Sign out</button></div>`);
 d.querySelector('#link-phone').onclick=()=>phoneModal(true);
 d.querySelector('#share-scorebook')?.addEventListener('click',()=>shareModal(state.games.find(g=>g.id===selected)));
 const error=e=>d.querySelector('.form-error').textContent=e.message;
 async function switchTo(id){if(cloud.pending&&!confirm('Discard unsaved changes? Export a backup first to keep them.'))return;d.close();await runCloud(async()=>{state=await openBook(id);cloud.pending=false;selected=null;await listBooks();});}
 d.querySelector('#open-book').onclick=()=>{const id=d.querySelector('#book-choice').value;if(id)switchTo(id);};
 for(const [form,rpc,parameter] of [['create-book','create_scorebook','book_name'],['join-book','join_scorebook','code']])d.querySelector('#'+form).onsubmit=async e=>{e.preventDefault();const button=e.target.querySelector('button');button.disabled=true;try{const value=new FormData(e.target).get(form==='create-book'?'name':'code').trim();const {data,error:err}=await cloud.client.rpc(rpc,{[parameter]:value});if(err)throw err;await switchTo(data);}catch(e){error(e);}finally{button.disabled=false;}};
 d.querySelector('#upload-local')?.addEventListener('click',async()=>{const local=localState();if(!confirm('Replace this shared scorebook with this device’s saved players and sessions? All members will see the replacement. Export the shared book first if needed.'))return;d.close();state=local;selected=null;await save();});
 d.querySelector('#use-local').onclick=()=>{if(cloud.pending&&!confirm('Leave unsaved shared changes? Export a backup first.'))return;cloud.book=null;cloud.pending=false;state=localState();selected=null;d.close();render();};
 d.querySelector('#sign-out').onclick=async()=>{if(cloud.pending&&!confirm('Sign out with unsaved changes? Export a backup first.'))return;const {error:err}=await cloud.client.auth.signOut({scope:'local'});if(err){error(err);return;}cloud.session=null;cloud.book=null;cloud.books=[];cloud.catalog=[];cloud.pending=false;state=localState();selected=null;d.close();render();};
}
async function restoreSignedInUser(session){
 const previousUser=cloud.session?.user.id;
 cloud.session=session;
 if(!session)return;
 if(previousUser&&previousUser!==session.user.id){cloud.book=null;cloud.pending=false;state=localState();selected=null;}
 await listBooks();
 const remembered=localStorage.getItem('tile-tally-book-'+session.user.id);
 const bookId=remembered&&cloud.books.some(b=>b.id===remembered)?remembered:cloud.books.length===1?cloud.books[0].id:null;
 if(bookId&&!cloud.pending)state=await openBook(bookId);
}
async function initializeCloud(){if(!cloud.client)return;
 // Schedule async work outside Supabase's auth callback to avoid its session lock.
 cloud.client.auth.onAuthStateChange((event,session)=>{
  if(event==='SIGNED_OUT'&&cloud.pending){cloud.session=null;cloud.error='Your session ended. Export unsaved changes before signing in again.';render();return;}
  if(event==='SIGNED_OUT'){cloud.session=null;cloud.book=null;cloud.books=[];cloud.catalog=[];cloud.pending=false;state=localState();selected=null;render();return;}
  if(event==='TOKEN_REFRESHED'){cloud.session=session;return;}
  if(event==='SIGNED_IN'&&session&&cloud.session?.user.id!==session.user.id){
   setTimeout(()=>resumeCloud(),0);
  }
 });
 await runCloud(async()=>{
  const callback=new URLSearchParams(location.hash.slice(1));
  if(callback.has('error_description')||callback.has('error')){const message=callback.get('error_description')||callback.get('error');window.history.replaceState(null,'',location.pathname);throw Error('Sign-in link failed: '+message+'. Request a new link.');}
  const session=await recoverSession();
  await restoreSignedInUser(session);
 });
 handleInvitation();
}
const recoverSession=cloud.client?createSessionRecovery(cloud.client.auth):null;
let resuming=false,resumeRetry=null,resumeAttempts=0;
function queueResume(){clearTimeout(resumeRetry);resumeRetry=setTimeout(resumeCloud,Math.min(30000,1000*2**Math.min(resumeAttempts++,5)));}
async function resumeCloud(){
 if(!recoverSession||document.visibilityState!=='visible')return;
 if(resuming)return;
 // Never rerender an open score editor or interrupt a save.
 if(cloud.busy||document.querySelector('dialog[open]')){queueResume();return;}
 resuming=true;cloud.busy=true;clearTimeout(resumeRetry);
 app.querySelector('main').inert=true;app.querySelector('.sidebar').inert=true;
 try{
  const session=await recoverSession();
  if(!session){if(cloud.session){cloud.session=null;cloud.error='Your saved session has ended. Sign in again to reconnect.';render();}return;}
  if(cloud.pending){cloud.session=session;return;}
  await restoreSignedInUser(session);
  cloud.error='';resumeAttempts=0;render();
 }catch(e){cloud.error='Could not reconnect yet. Your scores are unchanged; retrying automatically. '+e.message;render();queueResume();}
 finally{resuming=false;cloud.busy=false;render();handleInvitation();}
}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')resumeCloud();});
window.addEventListener('focus',resumeCloud);
window.addEventListener('pageshow',resumeCloud);
window.addEventListener('online',()=>{resumeAttempts=0;resumeCloud();});
// Refresh idle views only: never discard edits in an open dialog or pending save.
setInterval(()=>{if(cloud.book&&!cloud.busy&&!cloud.pending&&!document.querySelector('dialog[open]')&&document.visibilityState==='visible'){resumeCloud();}},30000);
render();
initializeCloud().then(()=>{if(cloud.error)queueResume();});
