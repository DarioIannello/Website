const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, '../js/site-config.js'), 'utf8');

function configure(enabled, withDocument = true, unlockAll = false) {
  const classes = new Set();
  const context = { document: withDocument ? { documentElement: {
    classList: { add: name => classes.add(name) },
  } } : undefined };
  vm.runInNewContext(source.replace('const CHRISTMAS_ENABLED = true;',
    'const CHRISTMAS_ENABLED = ' + enabled + ';').replace(/const ADVENT_UNLOCK_ALL = (?:true|false);/,
    'const ADVENT_UNLOCK_ALL = ' + unlockAll + ';'), context);
  return { classes, config: context.KRL_CONFIG };
}
test('enabled: the central config marks the page seasonal before paint', () => {
  const { classes, config } = configure(true);
  assert.ok(classes.has('christmas-on'));
  assert.equal(config.christmasEnabled, true);
  assert.equal(config.adventYear, 2026);
  assert.equal(config.adventTimeZone, 'Europe/Berlin');
  assert.equal(config.adventUnlockAll, false);
  assert.equal('adventAnswerFormUrl' in config, false);
});
test('the central demo boolean can explicitly unlock the Advent calendar', () => {
  assert.equal(configure(true, true, true).config.adventUnlockAll, true);
});
test('disabled: only the non-seasonal JS capability class remains', () => {
  const { classes, config } = configure(false);
  assert.deepEqual([...classes], ['js']);
  assert.equal(config.christmasEnabled, false);
});
test('configuration cannot accidentally be mutated by another script', () => {
  assert.equal(Object.isFrozen(configure(true).config), true);
});
test('the same configuration can be inspected without a DOM', () => {
  assert.equal(configure(true, false).config.adventYear, 2026);
});
test('the original KRL logos no longer receive decorative wreath wrappers', () => {
  const js = fs.readFileSync(path.join(__dirname, '../js/christmas.js'), 'utf8');
  const css = fs.readFileSync(path.join(__dirname, '../css/christmas.css'), 'utf8');
  const svg = fs.readFileSync(path.join(__dirname, '../resources/illustrations/winter.svg'), 'utf8');
  assert.doesNotMatch(js, /christmas-logo|logo-trim/);
  assert.doesNotMatch(css, /christmas-logo|logo-trim/);
  assert.doesNotMatch(svg, /<symbol id="logo-/);
});
