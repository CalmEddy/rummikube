import {validateScorebook} from '../src/validate.js';

const key = 'tile-tally-free-v1';
let snapshot = localStorage.getItem(key);
function initialLibrary() {
  if (snapshot) return JSON.parse(snapshot);
  let data = {players: [], games: []};
  try {
    const legacy = localStorage.getItem('tile-tally-v1');
    if (legacy) data = validateScorebook(JSON.parse(legacy));
  } catch {
    alert('Could not read your previous scores. The original data is unchanged.');
  }
  return {active: 0, books: [{name: 'My scorebook', data}]};
}
export const library = initialLibrary();

export function commit(next) {
  if (localStorage.getItem(key) !== snapshot)
    throw Error('Another tab changed your scorebooks. Export your edits before reloading.');
  const json = JSON.stringify(next);
  try {
    localStorage.setItem(key, json);
  } catch {
    throw Error('Browser storage is full or unavailable. Export your scores before leaving.');
  }
  snapshot = json;
  Object.assign(library, next);
}

function backup(book) {
  return JSON.stringify({scorebookName: book.name, ...book.data}, null, 2);
}

function filename(book) {
  return book.name.replace(/[^\p{L}\p{N}_-]+/gu,'-') + '.json';
}

async function send(book) {
  try {
    const file = new File([backup(book)], filename(book), {type:'application/json'});
    const payload = {files:[file]};
    if (navigator.share && navigator.canShare?.(payload)) {
      await navigator.share(payload);
      return 'Check your chosen app for delivery.';
    }
  } catch (error) {
    if (error.name === 'AbortError') return 'Sharing canceled.';
  }
  download(book);
  return 'File sharing unavailable. Attach the downloaded JSON file to a message or email.';
}

function fingerprint(data) {
  return JSON.stringify(data, (_,value) =>
    value && typeof value === 'object' && !Array.isArray(value)
      ? Object.fromEntries(Object.keys(value).sort().map(key=>[key,value[key]]))
      : value);
}

function download(book) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([backup(book)], {type:'application/json'}));
  link.download = filename(book);
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href), 3000);
}

export function manageBooks(modal, refresh, importGame) {
  const d = modal('books', [
    '<span class="eyebrow">ON THIS DEVICE</span><h2>Scorebooks</h2>',
    '<div class="book-tools"><label>Current scorebook<select id="library"></select></label>',
    '<button class="primary" id="send">Send scorebook</button>',
    '<span>Send a separate copy with all players and sessions. Later edits stay on this device.</span>',
    '<span role="status" id="send-status"></span>',
    '<div class="book-actions"><button class="secondary" id="create">New book</button>',
    '<button class="secondary" id="export">Save backup</button></div>',
    '<details><summary>Copy backup text</summary><textarea readonly aria-label="Backup text"></textarea></details>',
    '<hr><strong>Import game or scorebook</strong>',
    '<span>Choose a game file to add one session, or a backup to create a separate scorebook.</span>',
    '<input aria-label="Choose backup" type="file" accept=".json,application/json">',
    '<details id="paste"><summary>Paste JSON</summary><textarea aria-label="Paste JSON"></textarea>',
    '<button class="secondary" id="review">Review backup</button></details>',
    '<form hidden><strong id="counts"></strong><p id="duplicate" role="status"></p><label>Scorebook name<input name="title" maxlength="80" required></label>',
    '<button class="primary" type="submit"></button></form>',
    '<span role="alert" class="form-error"></span></div>'
  ].join(''));
  const find = selector=>d.querySelector(selector);
  const {books,active} = library;
  const select = find('#library');
  books.forEach((book,i)=>select.add(new Option(book.name,i,false,i===active)));
  const error = find('[role=alert]');
  const form = find('form');
  const title = form.elements.title;
  const file = find('[type=file]');
  const paste = find('#paste textarea');
  let pending;
  function open(next) {
    try { commit(next); }
    catch(e) { error.textContent=e.message; select.value=active; return; }
    d.close();
    refresh();
  }
  select.onchange=()=>open({books,active:Number(select.value)});
  const button = find('#send');
  button.onclick=async()=>{
    const status=find('#send-status');
    status.textContent='';
    button.disabled=true;
    try { status.textContent=await send(books[active]); }
    catch { status.textContent='Could not download. Use Copy backup text instead.'; }
    finally { button.disabled=false; }
  };
  find('#export').onclick=()=>download(books[active]);
  const copy = find('textarea[readonly]');
  copy.value=backup(books[active]);
  copy.onfocus=()=>copy.select();

  const taken = name=>books.some(book=>book.name.toLowerCase()===name.toLowerCase());
  function preview(data, name, importing) {
    pending=data;
    error.textContent='';
    const base=name.trim().slice(0,70)||'Imported scorebook';
    title.value=base;
    for(let i=2;taken(title.value);i++) title.value=base+' ('+i+')';
    const count=(n,label)=>n+' '+label+(n===1?'':'s');
    find('#counts').textContent=count(data.players.length,'player')+' · '+count(data.games.length,'session');
    const signature=importing && fingerprint(data);
    const match=importing && books.find(book=>fingerprint(book.data)===signature);
    find('#duplicate').textContent=match
      ? '“'+match.name+'” already has these players and sessions. Import another copy?'
      : '';
    find('[type=submit]').textContent=match?'Import another copy':importing?'Import & open':'Create & open';
    form.hidden=false;
    title.focus();
    title.select();
  }
  function reset() {
    form.hidden=true;
    pending=null;
    error.textContent='';
  }
  function review(text,name) {
    try {
      const raw=JSON.parse(text);
      if(raw.format)return importGame(raw);
      const {players,games}=validateScorebook(raw);
      preview({players,games},typeof raw.scorebookName==='string'?raw.scorebookName:name,true);
    } catch {
      reset();
      error.textContent='Invalid backup. Choose a Tile & Tally JSON file or paste the full backup.';
    }
  }
  find('#create').onclick=()=>preview({players:[],games:[]},'New scorebook',false);
  file.onchange=async()=>{
    const chosen=file.files[0];
    if(!chosen)return;
    reset();
    file.value='';
    paste.value='';
    find('#paste').open=false;
    try { review(await chosen.text(),chosen.name.replace(/\.json$/i,'')); }
    catch { error.textContent='Could not read this file.'; }
  };
  paste.oninput=reset;
  find('#review').onclick=()=>review(paste.value,'Imported scorebook');
  form.onsubmit=e=>{
    e.preventDefault();
    if(!pending)return;
    const name=title.value.trim();
    if(!name||taken(name)){
      error.textContent='Enter a unique scorebook name.';
      return;
    }
    open({active:books.length,books:[...books,{name,data:pending}]});
  };
}
