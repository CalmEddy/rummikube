import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {singleGame,readGame,addGame,gameLink,decodeGame} from '../free/game-transfer.js';

const players=[{id:'a',name:'Zoë'},{id:'b',name:'李'},{id:'c',name:'Other'}];
const game={id:'g',players:['a','b'],turnOrder:['b','a'],title:'Friday',status:'finished',
  created:'2026-12-14',rounds:[{id:'r',participants:['a','b'],scores:{a:8,b:-8},
    scoring:{mode:'normal',winner:'a',racks:{a:{tiles:0,jokers:0},b:{tiles:8,jokers:0}}}}]};
const snapshot=singleGame({players,games:[game,{id:'private'}]},game);
test('QR and JSON preserve one game, its roster and scoring details',()=>{
  const code=gameLink(snapshot).split('#game=')[1];
  const expected={...snapshot,players:players.slice(0,2),games:[game]};
  assert.deepEqual(decodeGame(code),expected);
  assert.deepEqual(readGame(JSON.parse(JSON.stringify(snapshot))),expected);
  assert.throws(()=>decodeGame(code.slice(0,-5)));
  assert.throws(()=>readGame({...snapshot,players}));
  assert.throws(()=>readGame({...snapshot,games:[game,{...game,id:'two'}]}));
});
test('keep local names and history and reject duplicate game IDs',()=>{
  const data={players:[{id:'a',name:'Local'}],games:[{id:'old'}]};
  const next=addGame(data,snapshot);
  assert.equal(next.players[0].name,'Local');
  assert.equal(next.players.length,2);
  assert.equal(next.games.length,2);
  assert.equal(data.games.length,1);
  assert.throws(()=>addGame(next,snapshot),/already/);
});
test('large games still support file import when QR capacity is exceeded',()=>{
  const rounds=Array.from({length:150},()=>({...game.rounds[0],id:randomUUID()}));
  const large=singleGame({players},{...game,rounds});
  assert.equal(gameLink(large),null);
  assert.equal(readGame(large).games[0].rounds.length,150);
});
