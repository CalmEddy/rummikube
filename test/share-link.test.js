import {test} from 'node:test';
import assert from 'node:assert/strict';
import {makeShareLink,parseInvitation} from '../src/share-link.js';
const code='00000000-0000-4000-8000-000000000001';
test('QR links preserve Pages path and encode scorebook invitation and game in fragment',()=>{const url=new URL(makeShareLink('https://calmeddy.github.io/rummikube/',code,'game-1'));assert.equal(url.pathname,'/rummikube/');assert.equal(url.search,'');assert.deepEqual(parseInvitation(url.hash),{code,game:'game-1'});});
test('auth callbacks are not confused with invitations',()=>{assert.equal(parseInvitation('#access_token=test&refresh_token=test'),null);});
test('invalid invite codes and game identifiers are rejected',()=>{assert.throws(()=>parseInvitation('#join=bad'));assert.throws(()=>parseInvitation('#join='+code+'&game=%22%3E'));assert.throws(()=>makeShareLink('https://example.com/','bad'));});
