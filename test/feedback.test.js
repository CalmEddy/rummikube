import test from 'node:test';
import assert from 'node:assert/strict';
import {feedbackUrl} from '../src/feedback.js';
import pkg from '../package.json' with {type:'json'};
const {version}=pkg;
test('prefill only edition and package version',()=>{
  for(const edition of ['Free','Premium']){
    const url=feedbackUrl(edition,'https://docs.google.com/forms/d/e/abc/viewform?usp=pp_url&entry.123=APP_VERSION&other=ignore');
    assert.deepEqual([...url.searchParams],[['entry.123',edition+' v'+version]]);
  }
});
test('missing link hides button and non-responder links are rejected',()=>{
  assert.equal(feedbackUrl('Free',''),null);
  assert.throws(()=>feedbackUrl('Free','https://docs.google.com/forms/d/abc/edit?entry.123=APP_VERSION'));
});
