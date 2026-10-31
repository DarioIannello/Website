const test = require('node:test');
const assert = require('node:assert/strict');
const { calendarState, readOpened, questionFor, answerFormUrl } = require('../js/advent-core.js');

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
test('optional preview switch unlocks every door without changing the real date', () => {
  const normal = calendarState(new Date('2026-11-30T12:00:00Z'), 2026);
  const preview = calendarState(new Date('2026-11-30T12:00:00Z'), 2026, 'Europe/Berlin', true);
  assert.equal(normal.unlocked, 0);
  assert.equal(preview.unlocked, 24);
  assert.equal(preview.stamp, normal.stamp);
});
test('opened UI state tolerates corrupt storage and rejects invalid door values', () => {
  for (const value of [null, '{', '{}', 'null', '"1"']) assert.equal(readOpened(value).size, 0);
  assert.deepEqual([...readOpened('[0,1,1,24,25,"2",2.5,null]')], [1,24]);
});
test('missing, empty and malformed questions remain placeholders', () => {
  assert.equal(questionFor(undefined, 1).ready, false);
  assert.equal(questionFor([{ day: 1, question: ' ' }], 1).ready, false);
  assert.equal(questionFor([{ day: 1, question: null }], 1).ready, false);
  assert.equal(questionFor([{ day: 1, question: 123 }], 1).ready, false);
});
test('one question alone makes a door ready, without answer fields', () => {
  const entry = questionFor([{ day: 1, question: ' Frage zur KRL? ' }], 1);
  assert.deepEqual(entry, { question: 'Frage zur KRL?', ready: true });
  assert.equal('options' in entry, false);
  assert.equal('answer' in entry, false);
});
test('only safe HTTPS links are accepted for separate answer forms', () => {
  assert.equal(answerFormUrl(' https://forms.gle/Beispiel '), 'https://forms.gle/Beispiel');
  assert.equal(answerFormUrl('http://forms.gle/Beispiel'), '');
  assert.equal(answerFormUrl('javascript:alert(1)'), '');
  assert.equal(answerFormUrl(''), '');
  assert.equal(answerFormUrl('https://user:password@example.com/'), '');
});
test('calendar shows a question and optional external link, never local answer inputs', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const ui = fs.readFileSync(path.join(__dirname, '../js/advent-calendar.js'), 'utf8');
  assert.match(ui, /advent-question-text/);
  assert.match(ui, /advent-answer-link/);
  assert.doesNotMatch(ui, /advent-answer-form|advent-submit|createElement\("textarea"\)/);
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
    assert.deepEqual(Object.keys(item).sort(), ['day','question']);
  }
});
