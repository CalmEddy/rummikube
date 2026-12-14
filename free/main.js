import {addFeedback} from '../src/feedback.js';
import {standings,ratingLabel} from '../src/standings.js';
import {shareGame,receiveGame,checkGameLink} from './game-dialog.js';
import {showHelp} from './help.js';
import '../src/style.css';
import './books.css';
import {library,commit,manageBooks} from './books.js';
let state=library.books[library.active].data, view='overview', selected=null;
const history=()=>state;
import {setTurnPlayers,currentTurnPlayer} from '../src/turn-timer.js';
import {uid,total,statistics,roundsWon,calculateRound} from '../src/model.js';
let playerLayout=localStorage.getItem('tile-tally-player-layout')||'table',sortColumn='rating',sortDirection=-1;
const visiblePlayers=()=>state.players.filter(p=>!p.deleted);
const playerStats=id=>({...statistics(history(),id),roundsWon:roundsWon(history(),id)});
const app=document.querySelector('#app');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const name=id=>state.players.find(p=>p.id===id)?.name||'Unknown player';
const initials=id=>name(id).split(/\s+/).map(n=>n[0]).join('').slice(0,2).toUpperCase();
const signed=n=>n>0?`+${n}`:n;
const date=g=>new Date(g.created).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'});
const avatar=id=>`<span class="avatar color${Math.max(0,state.players.findIndex(p=>p.id===id))%5}">${esc(initials(id))}</span>`;
function save(){
 try { commit(library); } catch(e) { alert(e.message); }
 render();
}
const icon=(type)=>({overview:'◫',sessions:'▦',players:'♧',stats:'▥'}[type]);
function render(){
 const finished=state.games.filter(g=>g.status==='finished');
 app.innerHTML=`<aside class="sidebar"><a class="brand" href="#" data-view="overview"><span class="brand-icon">t<span>•</span></span>tile & tally<span class="brand-dot">.</span></a><nav>${[['overview','Overview'],['sessions','Game sessions'],['players','Players'],['stats','Statistics']].map(([v,n])=>`<button class="nav-item ${view===v?'active':''}" data-view="${v}"><span>${icon(v)}</span>${n}${v==='sessions'?`<small>${state.games.length}</small>`:''}</button>`).join('')}</nav><div class="sidebar-bottom"><div class="mini-tiles"><i>1</i><i>2</i><i>3</i></div><span class="local-dot">●</span> Stored in this browser</div></aside><main><section class="book-strip"><div><span class="eyebrow">ON THIS DEVICE</span><strong>${esc(library.books[library.active].name)}</strong></div><button class="secondary" id="books">Scorebooks ▾</button></section><div class="page-title"><h1>${{overview:'Overview',sessions:'Games',players:'Players',stats:'Statistics'}[view]}</h1><div class="page-actions"><button type="button" class="secondary" id="get-help">Get help</button><button class="primary" id="new-game"><span>＋</span> New game</button></div></div>${view==='overview'?overview(finished):view==='sessions'?sessions():view==='players'?players():stats()}</main><dialog id="modal"></dialog><dialog id="help-dialog" aria-labelledby="help-title"></dialog>`;
 bind();addFeedback('Free');document.querySelector('#books').onclick=()=>manageBooks(modal,()=>{
   state=library.books[library.active].data;
   selected=null;
   view='overview';
   render();
 },raw=>receiveGame(modal,raw,openImportedGame));
 const currentGame=view==='sessions'?state.games.find(g=>g.id===selected):null;
 setTurnPlayers(currentGame?turnGameKey(currentGame):null,currentGame?turnOrder(currentGame).map(id=>({id,name:name(id)})):[]);
}
function overview(finished){
 const all=history(),top=standings(visiblePlayers(),playerStats).filter(p=>p.played).slice(0,3);
 return `<section class="summary-grid"><article class="metric"><span>Games completed</span><strong>${all.games.filter(g=>g.status==='finished').length}</strong></article><article class="metric"><span>Players</span><strong>${visiblePlayers().length}</strong></article><article class="metric"><span>Rounds recorded</span><strong>${all.games.reduce((s,g)=>s+g.rounds.length,0)}</strong></article></section><button class="primary start-game-button" id="start-game">＋ Start a game</button><div class="lower-grid"><section><div class="section-heading"><h2>Recent sessions</h2><button class="text-btn" data-view="sessions">View all →</button></div><div class="session-list">${state.games.length?[...state.games].reverse().slice(0,3).map(gameCard).join(''):'<p class="empty-card">No sessions yet.</p>'}</div></section><section><div class="section-heading"><h2>Current standings</h2><button class="text-btn" data-view="stats">Statistics →</button></div><div class="table-card">${top.length?top.map((p,i)=>`<div class="player-line"><span class="rank">${i+1}</span>${avatar(p.id)}<strong>${esc(p.name)}</strong><span class="player-points">${ratingLabel(p.rating)} <small>rating</small></span></div>`).join('') :'<p>Finish a game to see standings.</p>'}</div></section></div>`;
}

function gameCard(g){let sorted=[...g.players].sort((a,b)=>total(g,b)-total(g,a));return `<button class="game-card" data-game="${g.id}"><div class="game-card-top"><span class="session-icon">▦</span><div><strong>${esc(g.title)}</strong><small>${date(g)} · ${g.players.length} players · ${g.rounds.length} rounds</small></div><span class="status ${g.status}">${g.status==='active'?'In progress':'Completed'}</span></div><div class="game-card-bottom"><span>${sorted.slice(0,3).map(id=>avatar(id)).join('')}</span><span>${g.rounds.length?`${esc(name(sorted[0]))} ${g.status==='active'?'leads':'on top'} · <b>${signed(total(g,sorted[0]))}</b>`:'Ready for the first round'} →</span></div></button>`;}
function sessions(){if(selected){const g=state.games.find(g=>g.id===selected);if(g)return scorecard(g);}return `<div class="section-heading"><h2>All sessions <span class="count">${state.games.length}</span></h2><select id="filter" aria-label="Filter sessions"><option value="all">All sessions</option><option value="active">In progress</option><option value="finished">Completed</option></select></div><div class="sessions-grid" id="sessions-list">${state.games.length?[...state.games].reverse().map(gameCard).join(''):'<div class="empty-card wide"><div class="empty-symbol">▦</div><p>No sessions yet.</p></div>'}</div>`;}
function turnGameKey(g){return library.active+'-'+g.id;}
function turnOrder(g){return (g.turnOrder||g.players).filter(id=>g.players.includes(id)&&!(g.inactivePlayers||[]).includes(id));}
function scorecard(g){const ranked=[...g.players].sort((a,b)=>total(g,b)-total(g,a));return `<button class="text-btn back" id="back">← All sessions</button><section class="score-panel"><div class="section-heading"><div><span class="eyebrow">${date(g)} · ${g.status==='active'?'IN PROGRESS':'COMPLETED'}</span><h2>${esc(g.title)}</h2></div><div class="game-tools"><button class="secondary" id="share-game">Share game</button><button class="secondary" id="manage-game-players">Players & turn order</button><button class="secondary" id="rename-game">Rename</button></div></div><p class="hint">Enter remaining rack values; round scores are calculated automatically. Highest total wins. Tap any round to edit it.</p><div class="score-scroll"><table><thead><tr><th>Round</th>${ranked.map(id=>`<th>${avatar(id)}<span>${esc(name(id))}${(g.inactivePlayers||[]).includes(id)?' (left)':''}</span></th>`).join('')}<th></th></tr></thead><tbody>${g.rounds.map((r,i)=>`<tr class="round-row" data-round="${r.id}"><td><button class="round-edit" data-round="${r.id}">Round ${i+1} ✎</button></td>${ranked.map(id=>`<td class="${r.scores[id]>0?'positive':r.scores[id]<0?'negative':''}">${signed(r.scores[id])}</td>`).join('')}<td><button class="delete-round" data-delete-round="${r.id}" aria-label="Delete round ${i+1}">×</button></td></tr>`).join('')}<tr class="total-row"><th>Total</th>${ranked.map(id=>`<td>${signed(total(g,id))}</td>`).join('')}<td></td></tr></tbody></table></div>${!g.rounds.length?'<div class="round-empty">A fresh start. Add your first round below.</div>':''}<div class="score-actions"><button class="primary" id="add-round">＋ Add round</button><button class="secondary" id="finish-game">${g.status==='active'?'Finish session':'Reopen session'}</button><button class="danger-text" id="delete-game">Delete session</button></div><p class="hint">${g.status==='finished'?'This session counts toward lifetime statistics. Editing a score updates statistics automatically.':'Finish the session to include it in lifetime statistics.'}</p></section>`;}
const statColumns=[['name','Player'],['rating','Rating'],['played','Games'],['wins','Games won'],['roundsWon','Rounds won'],['rate','Win rate'],['points','Points'],['average','Average'],['best','Best game']];
function sortedPlayers(){return standings(visiblePlayers(),playerStats,sortColumn,sortDirection);}
function playerActions(p){return `<button class="text-btn" data-edit-player="${p.id}">Edit</button><button class="danger-text" data-delete-player="${p.id}">Delete</button>`;}
function statisticsTable(actions=false){return `<section class="score-panel"><div class="score-scroll"><table class="leaderboard"><thead><tr>${statColumns.map(([key,label])=>`<th aria-sort="${sortColumn===key?(sortDirection===1?'ascending':'descending'):'none'}"><button class="sort-header" data-sort="${key}">${label}${sortColumn===key?(sortDirection===1?' ↑':' ↓'):' ↕'}</button></th>`).join('')}${actions?'<th>Actions</th>':''}</tr></thead><tbody>${sortedPlayers().map(p=>`<tr><td>${avatar(p.id)}<strong>${esc(p.name)}</strong></td><td>${ratingLabel(p.rating)}</td><td>${p.played}</td><td>${p.wins}</td><td>${p.roundsWon}</td><td>${p.rate}%</td><td>${signed(p.points)}</td><td>${signed(p.average)}</td><td>${signed(p.best)}</td>${actions?`<td>${playerActions(p)}</td>`:''}</tr>`).join('')}</tbody></table></div>${!visiblePlayers().length?'<p class="round-empty">No players yet.</p>':''}</section>`;}
function players(){return `<div class="section-heading"><h2>${visiblePlayers().length} players</h2><div class="game-tools"><button class="secondary" data-layout="table" aria-pressed="${playerLayout==='table'}">Table</button><button class="secondary" data-layout="cards" aria-pressed="${playerLayout==='cards'}">Cards</button><button class="secondary" id="add-player">＋ Add player</button></div></div>${playerLayout==='table'?statisticsTable(true):`<div class="players-grid">${sortedPlayers().map(p=>`<article class="profile-card">${avatar(p.id)}<h2>${esc(p.name)}</h2><div class="profile-stats"><div><strong>${p.wins}</strong><span>Games won</span></div><div><strong>${p.roundsWon}</strong><span>Rounds won</span></div><div><strong>${signed(p.points)}</strong><span>Points</span></div></div>${playerActions(p)}</article>`).join('')}</div>`}`;}
function stats(){return `<div class="section-heading"><h2>This scorebook</h2><span class="hint">Completed games · click a column to sort</span></div><p class="hint">Rating divides total points by completed games plus five. This keeps early results closer to zero. Average shows actual points per game.</p>${statisticsTable()}`;}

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
 const g=state.games.find(g=>g.id===selected);if(g){document.querySelector('#share-game').onclick=()=>shareGame(modal,state,g);document.getElementById('manage-game-players').onclick=()=>manageGamePlayers(g);document.getElementById('add-round')?.addEventListener('click',()=>roundModal(g));document.querySelectorAll('.round-edit').forEach(b=>b.onclick=()=>roundModal(g,g.rounds.find(r=>r.id===b.dataset.round)));document.querySelectorAll('[data-delete-round]').forEach(b=>b.onclick=()=>{if(confirm('Delete this round? Player totals and statistics will update.')){g.rounds=g.rounds.filter(r=>r.id!==b.dataset.deleteRound);save();}});document.getElementById('finish-game').onclick=()=>{if(g.status==='active'&&!g.rounds.length){alert('Add at least one round before finishing.');return;}g.status=g.status==='active'?'finished':'active';save();};document.getElementById('delete-game').onclick=()=>{if(confirm('Permanently delete this session and its scores?')){state.games=state.games.filter(x=>x.id!==g.id);selected=null;save();}};document.getElementById('rename-game').onclick=()=>{const d=modal('rename', `<h2>Rename session</h2><form><label>Session name<input name="title" required maxlength="60" value="${esc(g.title)}"></label><button class="primary">Save name</button></form>`);d.querySelector('form').onsubmit=e=>{e.preventDefault();const n=new FormData(e.target).get('title').trim();if(n){g.title=n;d.close();save();}};};}
}
render();

function openImportedGame(id) {
  state=library.books[library.active].data;
  selected=id;
  view='sessions';
  render();
}
window.addEventListener('hashchange',()=>checkGameLink(modal,openImportedGame));
checkGameLink(modal,openImportedGame);
