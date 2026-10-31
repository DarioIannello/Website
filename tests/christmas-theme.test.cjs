const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const project = path.resolve(__dirname, '..');
const script = fs.readFileSync(path.join(project, 'js/modern.js'), 'utf8');
const start = script.indexOf('const CHRISTMAS_ENABLED = true;');
const end = script.indexOf('  // Keyboard users can jump past', start);
assert.ok(start > -1 && end > start, 'The Christmas toggle should stay near the top of modern.js');
const initialization = script.slice(start, end);

function fakeElement() {
  const classes = new Set();
  const children = [];
  const attrs = new Map();
  return {
    classes, children, attrs,
    style: { setProperty: () => {} },
    classList: { add: value => classes.add(value) },
    append: (...nodes) => children.push(...nodes),
    prepend: (...nodes) => children.unshift(...nodes),
    setAttribute: (name, value) => attrs.set(name, value),
  };
}

function simulate(enabled, reducedMotion = false, saveData = false) {
  const doc = fakeElement();
  const header = fakeElement();
  const league = fakeElement();
  const feature = fakeElement();
  const community = fakeElement();
  const hero = fakeElement();
  const intro = fakeElement();
  const matches = new Map([
    ['.navbar .logo', [header]],
    ['.LigenContainer > div > a', [league]],
    ['.home-lmu-visual, .home-endurance-visual, .icons-hero-badge, .e-hero-logo', [feature]],
    ['.home-quote-visual', [community]],
    ['.wdl-hero, .lmu-hero', [hero]],
  ]);
  const document = {
    documentElement: doc,
    body: fakeElement(),
    querySelectorAll: selector => matches.get(selector) || [],
    querySelector: selector => selector === '.hero-intro' ? intro : null,
    createElement: fakeElement,
    createDocumentFragment: fakeElement,
  };
  const window = { matchMedia: query => ({ matches: query.includes('prefers-reduced-motion') ? reducedMotion : false }) };
  const navigator = { connection: { saveData } };
  const source = initialization.replace('const CHRISTMAS_ENABLED = true;', `const CHRISTMAS_ENABLED = ${enabled};`);
  vm.runInNewContext(`(() => { ${source} })()`, { document, window, navigator });
  return { document, doc, intro, targets: [header, league, feature, community, hero] };
}

test('enabled: all logo decorations and subtle snow are added', () => {
  const { document, doc, intro, targets } = simulate(true);
  assert.equal(doc.classes.has('christmas-on'), true);
  assert.equal(intro.children.length, 1);
  assert.ok(targets.every(target => target.children.length === 1));
  const snow = document.body.children.find(child => child.className === 'christmas-snow');
  assert.ok(snow, 'Snow container should be present');
  assert.equal(snow.children[0].children.length, 32);
});

test('disabled: no hats, snow or winter labels are created', () => {
  const { document, doc, intro, targets } = simulate(false);
  assert.equal(doc.classes.has('christmas-on'), false);
  assert.equal(document.body.children.length, 0);
  assert.equal(intro.children.length, 0);
  assert.ok(targets.every(target => target.children.length === 0));
});

test('reduced motion and data saver: hats remain, snowfall is skipped', () => {
  for (const options of [[true, false], [false, true]]) {
    const { document, doc, targets } = simulate(true, ...options);
    assert.equal(doc.classes.has('christmas-on'), true);
    assert.ok(targets.every(target => target.children.length === 1));
    assert.equal(document.body.children.length, 0);
  }
});

test('SVG hat is a valid local asset and reduced-motion CSS exists', () => {
  const css = fs.readFileSync(path.join(project, 'css/modern.css'), 'utf8');
  const svg = fs.readFileSync(path.join(project, 'resources/pictures/general/christmas-hat.svg'), 'utf8');
  assert.match(svg, /<svg[^>]*xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
  assert.match(css, /\.christmas-hat\s*\{/);
  assert.match(css, /prefers-reduced-motion: reduce/);
  assert.match(css, /christmas-snow\s*\{\s*display: none/);
});
