const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { gzipSync } = require('node:zlib');
const root = path.resolve(__dirname, '..');

test('the reusable React provider server-renders children without accessing browser globals', async () => {
  const { build } = require('esbuild');
  const { createRequire } = require('node:module');
  const vm = require('node:vm');
  const { outputFiles } = await build({
    absWorkingDir: root,
    entryPoints: ['src/scroll/SmoothScrollProvider.jsx'],
    bundle: true,
    platform: 'node',
    format: 'cjs',
    jsx: 'automatic',
    external: ['react', 'react/*', 'lenis', 'lenis/*'],
    write: false,
    logLevel: 'silent',
  });
  const compiled = { exports: {} };
  vm.runInNewContext(outputFiles[0].text, {
    module: compiled,
    exports: compiled.exports,
    require: createRequire(path.join(root, 'package.json')),
  });
  const React = require('react');
  const { renderToString } = require('react-dom/server');
  assert.equal(typeof globalThis.window, 'undefined');
  assert.equal(renderToString(React.createElement(compiled.exports.SmoothScrollProvider, null,
    React.createElement('main', null, 'KRL'))), '<main>KRL</main>');
});

test('the checked-in production bundle matches its digest and stays within the size budget', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'data/scroll-build.json')));
  const bundle = fs.readFileSync(path.join(root, 'js/scroll-provider.js'));
  assert.equal(createHash('sha256').update(bundle).digest('hex'), manifest.sha256);
  assert.equal(bundle.length, manifest.jsBytes);
  assert.equal(gzipSync(bundle).length, manifest.jsGzipBytes);
  assert.ok(manifest.jsGzipBytes < 100_000);
  assert.equal(manifest.dependencies.lenis, JSON.parse(fs.readFileSync(path.join(root, 'node_modules/lenis/package.json'))).version);
});

test('every public HTML document mounts exactly one shared provider without wrapping the content', () => {
  const html = [path.join(root, 'index.html')];
  function collect(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const file = path.join(dir, entry.name);
      if (entry.isDirectory()) collect(file);
      else if (entry.name.endsWith('.html')) html.push(file);
    }
  }
  collect(path.join(root, 'pages'));
  for (const file of html) {
    const text = fs.readFileSync(file, 'utf8');
    assert.equal((text.match(/id="krl-scroll-root"/g) || []).length, 1, file);
    assert.equal((text.match(/src="\/js\/scroll-provider\.js"/g) || []).length, 1, file);
    assert.equal((text.match(/href="\/css\/scroll-provider\.css"/g) || []).length, 1, file);
    assert.ok(text.indexOf('id="krl-scroll-root"') > text.lastIndexOf('</main>'), file);
  }
});
