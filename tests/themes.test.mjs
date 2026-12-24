import test from 'node:test';
import assert from 'node:assert/strict';
import * as themeModule from '../js/themes.js';

import {
  THEME,
  applyThemeVars,
  hexNumber,
  rgbString,
  themeCssVars,
} from '../js/themes.js';

test('the site ships exactly one public theme: the sakura couple palette', () => {
  assert.deepEqual(Object.keys(themeModule).sort(), [
    'THEME', 'applyThemeVars', 'hexNumber', 'rgbString', 'themeCssVars',
  ]);
  assert.equal(Object.isFrozen(THEME), true);
  assert.equal(THEME.id, 'sakura');
  assert.equal(THEME.name, '樱粉星夜');
  assert.equal(THEME.ui.bg, '#120914');
  assert.equal(THEME.ui.accent, '#ff9ac4');
});

test('the single theme is a complete 3D palette, not a CSS-only colour swap', () => {
  for (const key of ['sky', 'skyMist', 'glow', 'stars', 'nebula', 'ground']) {
    assert.ok(Array.isArray(THEME.world[key]) && THEME.world[key].length > 0, `world.${key}`);
  }
  for (const key of ['deep', 'pine', 'mid', 'glow', 'warm', 'gold', 'violet', 'rose']) {
    assert.match(THEME.tree.palette[key], /^#[0-9a-f]{6}$/i, `tree.palette.${key}`);
  }
  assert.equal(THEME.tree.nearBands.length, 7);
  assert.equal(THEME.tree.innerBands.length, 3);
  for (const key of ['baubleA', 'baubleB', 'ribbon', 'topStar']) {
    assert.ok(THEME.tree[key], `tree.${key}`);
  }
  for (const key of ['berry', 'pearl', 'lilac']) {
    assert.match(THEME.tree.heart[key], /^#[0-9a-f]{6}$/i, `tree.heart.${key}`);
  }
  for (const key of [
    'star', 'halo1', 'halo2', 'companion', 'companionHalo1',
    'companionHalo2', 'connection', 'connectionDots', 'light',
  ]) {
    assert.match(THEME.tree.topStar[key], /^#[0-9a-f]{6}$/i, `topStar.${key}`);
  }
  assert.equal(THEME.fireworks.colors.length, 4);
  assert.ok(THEME.fireworks.colors.some(({ name }) => name === 'sakura'));
  assert.ok(THEME.bloom.strength > 0 && THEME.bloom.threshold < 1);
});

test('themeCssVars converts camelCase UI tokens to custom properties', () => {
  const vars = themeCssVars(THEME);
  assert.equal(vars['--accent'], '#ff9ac4');
  assert.equal(vars['--on-accent'], '#351020');
  assert.equal(vars['--glass-strong'], 'rgba(36,17,34,.94)');
  assert.equal(vars['--line-strong'], 'rgba(255,210,235,.38)');
});

test('applyThemeVars updates inline variables and the data-theme marker', () => {
  const root = {
    style: {
      values: new Map(),
      setProperty(key, value) { this.values.set(key, value); },
    },
    dataset: {},
  };
  applyThemeVars(root, THEME);
  assert.equal(root.dataset.theme, 'sakura');
  assert.equal(root.style.values.get('--accent'), '#ff9ac4');
  assert.equal(root.style.values.get('--title-to'), '#ff8eba');
});

test('small colour helpers keep their documented formats', () => {
  assert.equal(hexNumber('#ff9ac4'), 0xff9ac4);
  assert.equal(rgbString([255, 154, 196], 0.5), 'rgba(255, 154, 196, 0.5)');
  assert.equal(rgbString([1, 2, 3]), 'rgba(1, 2, 3, 1)');
});
