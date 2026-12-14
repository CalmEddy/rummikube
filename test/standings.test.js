import test from 'node:test';
import assert from 'node:assert/strict';
import {standings,ratingLabel} from '../src/standings.js';
const players=['New','Regular','Idle','Behind'].map((name,id)=>({name,id}));
const stats=id=>({played:[1,10,0,2][id],points:[40,200,0,-12][id],wins:0,average:[40,20,0,-6][id]});
test('rating weighs completed games and leaves idle players unranked',()=>{
  const rows=standings(players,stats);
  assert.deepEqual(rows.map(p=>p.name),['Regular','New','Behind','Idle']);
  assert.deepEqual(rows.map(p=>ratingLabel(p.rating)),['13.3','6.7','-1.7','—']);
  assert.equal(standings(players,stats,'rating',1).at(-1).name,'Idle');
});
test('raw average and total points remain sortable',()=>{
  assert.equal(standings(players,stats,'average')[0].name,'New');
  assert.equal(standings(players,stats,'points')[0].points,200);
});
