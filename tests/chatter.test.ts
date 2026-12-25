import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FILES, Friends, alreadyFits, outcome } from '../src/lib/chatter.ts';

test('what comes out is under the limit or untouched', () => {
  assert.equal(outcome('capybara', 20), 19);
  assert.equal(outcome('capybara', 500), 409);
  assert.equal(outcome('cat', 20), 14);
  assert.equal(outcome('cat', 10), 9);
  assert.ok(!alreadyFits('cake', 50));
});

test('friends answer to the size and to the video, in both languages', () => {
  for (const lang of ['pt', 'en'] as const) {
    const friends = new Friends(lang);
    const first = friends.answer('capybara', 20, 0);
    assert.equal(first.length, 2);
    assert.notDeepEqual(friends.answer('capybara', 20, 0), first);
    assert.match(friends.answer('zombie', 500, 0)[0].text, /Nitro/);
    assert.match(friends.answer('cake', 50, 0)[0].text, /Nitro Basic/);
    assert.match(friends.answer('cat', 20, 0)[1].text, /cabia|already fit/);
  }
});

test('they never run out of answers, however many videos come', () => {
  const friends = new Friends('pt');
  for (let i = 0; i < 200; i++) {
    for (const file of Object.keys(FILES) as (keyof typeof FILES)[]) {
      if (file === 'essay') continue;
      for (const target of [10, 20, 50, 500]) for (const reply of friends.answer(file, target, i % 6)) assert.ok(reply.text);
    }
  }
});
