import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Countdown} from '../src/timer.js';
test('deadline keeps time when background updates are delayed and stops at zero',()=>{let now=0;const t=new Countdown(60,()=>now);t.start();now=12500;assert.equal(t.seconds,48);now=90000;assert.equal(t.seconds,0);assert.equal(t.running,false);});
test('pause, resume and one-tap next turn reset correctly',()=>{let now=0;const t=new Countdown(60,()=>now);t.start();now=10000;t.pause();now=30000;assert.equal(t.seconds,50);t.start();now=35000;assert.equal(t.seconds,45);t.reset(true);assert.equal(t.seconds,60);assert.equal(t.running,true);});
test('duration changes stop the timer; expired timers can restart',()=>{let now=0;const t=new Countdown(60,()=>now);t.setDuration(5);assert.equal(t.seconds,5);assert.equal(t.running,false);t.start();now=6000;t.start();assert.equal(t.seconds,5);assert.throws(()=>t.setDuration(0));assert.throws(()=>t.setDuration(601));});
