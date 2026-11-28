const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../js/christmas.js'), 'utf8');

function runSeasonalLayer({ homepage, reducedMotion = false } = {}) {
  const elements = [];
  const classNames = [];
  const node = (tag) => ({
    tag, className: '', children: [], style: { setProperty() {}, cssText: '' },
    setAttribute() {}, addEventListener() {}, remove() {},
    append(...children) { this.children.push(...children); },
  });
  const document = {
    documentElement: { classList: { toggle(name, value) { classNames.push([name, value]); } } },
    body: { append(element) { elements.push(element); } },
    hidden: false,
    querySelectorAll() { return []; },
    querySelector(selector) {
      if (selector === 'main.homepage') return homepage ? {} : null;
      // The homepage intentionally has no Christmas ribbon.
      return null;
    },
    createElement: node,
    createElementNS(namespace, tag) { return { ...node(tag), namespaceURI: namespace }; },
    addEventListener() {},
  };
  const matchMedia = query => ({
    matches: query.includes('reduced-motion') && reducedMotion,
    addEventListener() {},
  });
  vm.runInNewContext(source, {
    window: { KRL_CONFIG: { christmasEnabled: true, adventYear: 2026 }, matchMedia },
    document, navigator: { connection: { saveData: false } },
    sessionStorage: { getItem() { return null; }, setItem() {} },
    setTimeout() { return 1; }, clearTimeout() {},
  });
  return { elements, classNames };
}

test('homepage without removed ribbon still receives snow and sleigh', () => {
  const { elements } = runSeasonalLayer({ homepage: true });
  assert.equal(elements.filter(element => element.className === 'christmas-snow').length, 1);
  assert.equal(elements.filter(element => element.className === 'christmas-flight').length, 1);
  const snow = elements.find(element => element.className === 'christmas-snow');
  assert.equal(snow.children.length, 36);
});

test('sleigh is a homepage welcome, snow remains on subpages', () => {
  const { elements } = runSeasonalLayer({ homepage: false });
  assert.ok(elements.some(element => element.className === 'christmas-snow'));
  assert.ok(!elements.some(element => element.className === 'christmas-flight'));
});

test('reduced-motion preference suppresses flying decorations', () => {
  const { elements } = runSeasonalLayer({ homepage: true, reducedMotion: true });
  assert.ok(!elements.some(element => element.className === 'christmas-snow'));
  assert.ok(!elements.some(element => element.className === 'christmas-flight'));
});
