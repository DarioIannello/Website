const test = require('node:test');
const assert = require('node:assert/strict');
const { calendarState, readOpened, questionFor } = require('../js/advent-core.js');

for (const [iso, expected] of [
  ['2026-11-30T12:00:00Z', 0], ['2026-12-01T12:00:00Z', 1],
  ['2026-12-02T12:00:00Z', 2], ['2026-12-10T12:00:00Z', 10],
  ['2026-12-24T12:00:00Z', 24], ['2027-01-01T12:00:00Z', 24],
  ['2025-12-24T12:00:00Z', 0], ['2026-11-30T22:59:59Z', 0],
  ['2026-11-30T23:00:00Z', 1], ['2026-12-01T22:59:59Z', 1],
  ['2026-12-01T23:00:00Z', 2], ['2026-12-31T23:00:00Z', 24],
]) {
  test('Berlin date: ' + iso + ' unlocks ' + expected, () => {
    assert.equal(calendarState(new Date(iso), 2026).unlocked, expected);
  });
}
test('a different advent year does not leak the previous calendar', () => {
  assert.equal(calendarState(new Date('2027-11-30T22:59:59Z'), 2027).unlocked, 0);
  assert.equal(calendarState(new Date('2027-11-30T23:00:00Z'), 2027).unlocked, 1);
  assert.throws(() => calendarState(new Date(), NaN), RangeError);
});
test('opened UI state tolerates corrupt storage and rejects invalid door values', () => {
  for (const value of [null, '{', '{}', 'null', '"1"']) assert.equal(readOpened(value).size, 0);
  assert.deepEqual([...readOpened('[0,1,1,24,25,"2",2.5,null]')], [1,24]);
});
test('missing, empty and malformed questions remain placeholders', () => {
  assert.equal(questionFor(undefined, 1).ready, false);
  assert.equal(questionFor([{ day: 1, question: ' ', options: [] }], 1).ready, false);
  assert.equal(questionFor([{ day: 1, question: 'Q', options: ['A'] }], 1).ready, false);
  assert.equal(questionFor([{ day: 1, question: 'Q', options: null }], 1).ready, false);
});
test('both public question types normalize content without any answer key', () => {
  const entry = questionFor([{ day: 1, question: ' Q ', options: [' A ', '', 1, 'B'] }], 1);
  assert.deepEqual(entry, { question: 'Q', options: ['A','B'], type: 'multiple-choice', ready: true });
  assert.equal(questionFor([{ day: 2, question: 'Q', type: 'free-text' }], 2).ready, true);
});
test('all 24 editable entries are unique empty placeholders with no solutions', () => {
  const fs = require('node:fs');
  const vm = require('node:vm');
  const path = require('node:path');
  const context = {};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../data/advent-questions.js'), 'utf8'), context);
  const questions = context.ADVENT_QUESTIONS;
  assert.equal(questions.length, 24);
  assert.equal(new Set(questions.map(item => item.day)).size, 24);
  for (const item of questions) {
    assert.ok(item.day >= 1 && item.day <= 24);
    assert.equal(item.question, '');
    assert.equal(item.options.length, 0);
    assert.deepEqual(Object.keys(item).sort(), ['day','options','question','type']);
  }
});
