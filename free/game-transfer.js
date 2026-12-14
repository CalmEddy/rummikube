import {strToU8, strFromU8, zlibSync, unzlibSync} from 'fflate';
import {validateScorebook} from '../src/validate.js';

export const format = 'tile-tally-game-v1';
const base = 'https://calmeddy.github.io/rummikube/free/#game=';
const limit = 1500;

export function singleGame(data, game) {
  const players = game.players.map(id=>({id,name:data.players.find(p=>p.id===id).name}));
  return {format, players, games:[game]};
}

export function readGame(raw) {
  const {players,games}=validateScorebook(raw);
  if(raw.format!==format || games.length!==1 || games[0].players.length!==players.length)
    throw Error('Expected one game and its players.');
  const game=games[0];
  if(typeof game.created!=='string' || game.rounds.some(r=>r.participants!=null && !Array.isArray(r.participants)))
    throw Error('Invalid game.');
  return singleGame(raw,game);
}

export function gameLink(snapshot) {
  const bytes=strToU8(JSON.stringify(snapshot));
  if(bytes.length>256*1024)return null;
  const packed=zlibSync(bytes,{level:9});
  if(packed.length>limit)return null;
  const link=base+btoa(String.fromCharCode(...packed)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  return link.length<=limit?link:null;
}

export function decodeGame(encoded) {
  if(!/^[A-Za-z0-9_-]{1,1500}$/.test(encoded))throw Error('Invalid QR code.');
  const binary=atob(encoded.replace(/-/g,'+').replace(/_/g,'/'));
  const packed=Uint8Array.from(binary,c=>c.charCodeAt(0));
  const bytes=unzlibSync(packed,{out:new Uint8Array(256*1024)});
  // fflate inflates zlib without checking its trailing Adler-32 checksum.
  let a=1, b=0;
  for(const byte of bytes){
    a=(a+byte)%65521;
    b=(b+a)%65521;
  }
  if(new DataView(packed.buffer).getUint32(packed.length-4)!==b*65536+a)
    throw Error('Damaged game link.');
  return readGame(JSON.parse(strFromU8(bytes)));
}

export function addGame(data,snapshot) {
  const {players,games:[game]}=readGame(snapshot);
  if(data.games.some(g=>g.id===game.id))throw Error('This game is already in this scorebook. Choose another scorebook to keep a separate copy.');
  const added=players.filter(p=>!data.players.some(existing=>existing.id===p.id));
  return {players:[...data.players,...added],games:[...data.games,game]};
}
