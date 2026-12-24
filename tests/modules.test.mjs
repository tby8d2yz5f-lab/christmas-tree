import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

import { prefersMobileProfile } from '../js/tree-stage.js';
import { revokeObjectUrl, prepareImage } from '../js/photo-utils.js';
import { Fireworks } from '../js/fireworks.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (relative) => readFile(resolve(ROOT, relative), 'utf8');

test('stage and fireworks modules load without a browser globals polyfill', () => {
  assert.equal(typeof Fireworks, 'function');
  assert.equal(prefersMobileProfile(), false, 'server-side default is the full profile');
});

test('prefersMobileProfile treats coarse pointers and narrow screens as mobile', () => {
  const original = globalThis.window;
  try {
    globalThis.window = {
      innerWidth: 1280,
      innerHeight: 800,
      matchMedia: () => ({ matches: false }),
    };
    assert.equal(prefersMobileProfile(), false);
    globalThis.window = {
      innerWidth: 1280,
      innerHeight: 800,
      matchMedia: () => ({ matches: true }),
    };
    assert.equal(prefersMobileProfile(), true, 'coarse pointer lowers the budget');
    globalThis.window = {
      innerWidth: 390,
      innerHeight: 844,
      matchMedia: () => ({ matches: false }),
    };
    assert.equal(prefersMobileProfile(), true, 'narrow phone lowers the budget');
  } finally {
    if (original === undefined) delete globalThis.window;
    else globalThis.window = original;
  }
});

test('photo intake rejects empty input and revoking an invalid URL never throws', async () => {
  await assert.rejects(() => prepareImage(null), /not an image/);
  await assert.rejects(() => prepareImage({ size: 0 }), /not an image/);
  assert.doesNotThrow(() => revokeObjectUrl('not a blob url'));
  assert.equal(typeof prepareImage, 'function');
});

test('every DOM id requested by the main module exists in the HTML', async () => {
  const [html, main] = await Promise.all([read('index.html'), read('js/main.js')]);
  const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]));
  const used = [...main.matchAll(/byId\('([^']+)'\)/g)].map((match) => match[1]);
  assert.ok(used.length > 20, 'main.js should wire the interface through byId');
  assert.deepEqual([...new Set(used)].filter((id) => !ids.has(id)), []);
});

test('all module imports are local and resolve to existing files', async () => {
  const appFiles = ['js/main.js', 'js/tree-stage.js', 'js/themes.js', 'js/media.js', 'js/audio.js', 'js/fireworks.js', 'js/photo-utils.js'];
  for (const file of appFiles) {
    const source = await read(file);
    const specifiers = [
      ...source.matchAll(/(?:import|export)\s+(?:[\s\S]*?)\s+from\s+['"]([^'"]+)['"]/g),
      ...source.matchAll(/import\(\s*['"]([^'"]+)['"]\s*\)/g),
    ].map((match) => match[1]);
    for (const specifier of specifiers) {
      assert.match(specifier, /^\.\.?\//, `${file}: bare import ${specifier} would need a CDN or bundler`);
      const target = resolve(dirname(resolve(ROOT, file)), specifier);
      await assert.doesNotReject(() => readFile(target), `${file} -> ${specifier}`);
    }
  }
});

test('every runtime URL built by the gesture module exists in the site bundle', async () => {
  const source = await read('js/media.js');
  const urls = [...source.matchAll(/new URL\(\s*'([^']+)'\s*,\s*import\.meta\.url\s*\)/g)].map((match) => match[1]);
  assert.ok(urls.length >= 3, 'expected dynamic module, WASM directory and model URLs');
  for (const specifier of urls) {
    assert.match(specifier, /^\.\.?\//, `${specifier} should be a local bundle URL`);
    const target = resolve(ROOT, 'js', specifier);
    await assert.doesNotReject(async () => {
      const info = await stat(target);
      if (specifier.endsWith('/')) assert.ok(info.isDirectory(), `${specifier} should be a directory`);
      else assert.ok(info.isFile(), `${specifier} should be a file`);
    }, `missing gesture runtime asset: ${specifier}`);
  }
});

test('the vendored Three.js add-ons no longer depend on an import map or CDN', async () => {
  const files = [
    'vendor/three/addons/environments/RoomEnvironment.js',
    'vendor/three/addons/postprocessing/EffectComposer.js',
    'vendor/three/addons/postprocessing/MaskPass.js',
    'vendor/three/addons/postprocessing/OutputPass.js',
    'vendor/three/addons/postprocessing/Pass.js',
    'vendor/three/addons/postprocessing/RenderPass.js',
    'vendor/three/addons/postprocessing/ShaderPass.js',
    'vendor/three/addons/postprocessing/UnrealBloomPass.js',
    'vendor/three/addons/shaders/CopyShader.js',
    'vendor/three/addons/shaders/LuminosityHighPassShader.js',
    'vendor/three/addons/shaders/OutputShader.js',
  ];
  for (const file of files) {
    const source = await read(file);
    assert.doesNotMatch(source, /(?:from|import)\s*\(?['"]three(?:\/|['"])/, file);
    assert.doesNotMatch(source, /(?:from|import)\s*\(?\s*['"]https?:/, `${file} should not import remote code`);
  }
});

test('HTML, app CSS and bundled assets stay self-contained', async () => {
  const [html, css, main] = await Promise.all([read('index.html'), read('styles.css'), read('js/main.js')]);
  for (const [name, source] of [['index.html', html], ['styles.css', css], ['js/main.js', main]]) {
    assert.doesNotMatch(source, /<script[^>]+src=["']https?:/i, `${name}: remote script`);
    assert.doesNotMatch(source, /<link[^>]+href=["']https?:/i, `${name}: remote stylesheet`);
    assert.doesNotMatch(source, /url\(\s*["']?https?:/i, `${name}: remote CSS url()`);
  }
  assert.doesNotMatch(html, /<script(?![^>]*\bsrc=)[^>]*>[\s\S]*?\S[\s\S]*?<\/script>/i, 'no inline executable script');
  assert.doesNotMatch(html, /<style\b/i, 'all CSS lives in styles.css');
  assert.equal((html.match(/<script\b/g) || []).length, 1, 'one entry module script');
  for (const asset of ['assets/favicon.svg', 'assets/sample-snow.svg', 'assets/sample-hearth.svg', 'assets/sample-wish.svg']) {
    const svg = await read(asset);
    assert.match(svg, /<svg[\s\S]*viewBox="0 0 (900 1120|64 64)"/, asset);
    assert.doesNotMatch(svg, /<script\b/i, `${asset}: no executable content`);
    assert.doesNotMatch(svg, /\b(?:href|src)="https?:/i, `${asset}: no remote assets`);
  }
});

test('package scripts cover start, local serve and tests', async () => {
  const pkg = JSON.parse(await read('package.json'));
  assert.equal(pkg.type, 'module');
  assert.equal(pkg.license, 'Apache-2.0');
  assert.equal(pkg.dependencies, undefined, 'runtime should need no npm install');
  assert.match(pkg.scripts.start, /scripts\/serve\.mjs/);
  assert.match(pkg.scripts.test, /node --test/);
});
