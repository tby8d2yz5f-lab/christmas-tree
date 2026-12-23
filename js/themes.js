/**
 * 一树星光 · theme palette
 * Adapted from Starlit Christmas Tree (site/dream-gold.html),
 * Copyright 2026 wangxj26, licensed under the Apache License 2.0.
 * Modified 2026-12-24: both the 3D palettes and the interface tokens now
 * come from one theme table; added the original sakura-pink theme.
 */

const GOLD = {
  id: 'gold',
  label: '鎏金',
  name: '鎏金之夜',
  meta: '暖金灯火与松香，像一封写给冬夜的情书。',
  ui: {
    bg: '#0c0804',
    ink: '#fff4dd',
    inkSoft: '#f0e0c6',
    muted: '#c6af8d',
    accent: '#ffd07b',
    accentStrong: '#ffe4ad',
    onAccent: '#2a1806',
    glass: 'rgba(24,16,9,.72)',
    glassStrong: 'rgba(27,18,10,.94)',
    line: 'rgba(255,221,166,.18)',
    lineStrong: 'rgba(255,224,175,.35)',
    glow: 'rgba(255,180,90,.28)',
    titleFrom: '#fffdf4',
    titleMid: '#ffe2a0',
    titleTo: '#e9a842',
  },
  world: {
    sky: ['#0b0603', '#150c05', '#1d1107', '#120a04', '#070402'],
    skyMist: ['rgba(140, 84, 28, 0.28)', 'rgba(96, 48, 20, 0.12)', 'rgba(0, 0, 0, 0)'],
    glow: [
      'rgba(255,255,255,1)',
      'rgba(255,248,232,0.62)',
      'rgba(255,226,180,0.16)',
      'rgba(255,210,150,0)',
    ],
    stars: ['#fffaf0', '#ffd9a0', '#ffc4a8', '#ffe8b8'],
    nebula: [
      { color: '#8a4a1e', opacity: 0.11 },
      { color: '#6a2418', opacity: 0.09 },
      { color: '#9a6a2a', opacity: 0.07 },
    ],
    fog: '#080503',
    snow: '#ffeec2',
    ground: [
      'rgba(255,208,132,0.92)',
      'rgba(255,160,64,0.38)',
      'rgba(200,90,40,0.12)',
      'rgba(0,0,0,0)',
    ],
    ambient: '#ffffff',
    key: '#ffd0a0',
    rim: '#88a8ff',
  },
  tree: {
    palette: {
      deep: '#3d2a10',
      pine: '#8f6218',
      mid: '#c98f2c',
      glow: '#ffdf9c',
      warm: '#fffdf2',
      gold: '#ffc247',
      violet: '#d8352c',
      rose: '#ff9a6e',
    },
    nearBands: [
      ['mid', 0.28], ['pine', 0.50], ['warm', 0.66], ['gold', 0.84],
      ['glow', 0.915], ['violet', 0.972], ['rose', 1],
    ],
    innerBands: [['deep', 0.45], ['pine', 0.85], ['mid', 1]],
    baubleA: { color: '#c4182a', emissive: '#2a0204', metalness: 0.92, roughness: 0.12 },
    baubleB: { color: '#ffc247', emissive: '#241600', metalness: 1.0, roughness: 0.10 },
    ribbon: { tube: '#ffb251', dots: '#ffe6a8' },
    topStar: { star: '#fff0b4', halo1: '#ffb84a', halo2: '#fff0c8', light: '#ffc070' },
    innerGlow: ['#ff9f45', '#ffcf7a'],
  },
  bloom: { strength: 0.64, radius: 0.62, threshold: 0.50 },
  fireworks: {
    colors: [
      { name: 'gold', r: 255, g: 214, b: 150 },
      { name: 'champagne', r: 255, g: 240, b: 205 },
      { name: 'rose', r: 255, g: 170, b: 205 },
      { name: 'crimson', r: 232, g: 74, b: 62 },
    ],
    spark: [255, 246, 224],
    shellTrail: [255, 214, 160],
    shellCore: [255, 252, 235],
  },
};

const SAKURA = {
  id: 'sakura',
  label: '樱粉',
  name: '樱粉星夜',
  meta: '莓果粉与白桃色点亮的星夜，温柔得像一场春风。',
  ui: {
    bg: '#120914',
    ink: '#fff3f8',
    inkSoft: '#f4dce8',
    muted: '#c8a9bb',
    accent: '#ff9ac4',
    accentStrong: '#ffd1e4',
    onAccent: '#351020',
    glass: 'rgba(32,15,30,.72)',
    glassStrong: 'rgba(36,17,34,.94)',
    line: 'rgba(255,205,230,.19)',
    lineStrong: 'rgba(255,210,235,.38)',
    glow: 'rgba(255,118,174,.30)',
    titleFrom: '#fffafd',
    titleMid: '#ffd2e5',
    titleTo: '#ff8eba',
  },
  world: {
    sky: ['#0e0715', '#1b0a23', '#2d112c', '#1d0c24', '#0e0713'],
    skyMist: ['rgba(160,62,120,0.28)', 'rgba(110,42,105,0.15)', 'rgba(0,0,0,0)'],
    glow: [
      'rgba(255,255,255,1)',
      'rgba(255,242,249,0.62)',
      'rgba(255,201,229,0.18)',
      'rgba(255,168,212,0)',
    ],
    stars: ['#fff7fc', '#ffd0e6', '#e5c4ff', '#ffe2ee'],
    nebula: [
      { color: '#7b2f74', opacity: 0.13 },
      { color: '#a23f7e', opacity: 0.10 },
      { color: '#5b3d91', opacity: 0.08 },
    ],
    fog: '#100815',
    snow: '#ffe6f2',
    ground: [
      'rgba(255,186,222,0.92)',
      'rgba(255,110,178,0.38)',
      'rgba(164,62,142,0.14)',
      'rgba(0,0,0,0)',
    ],
    ambient: '#fff7fc',
    key: '#ffc4dc',
    rim: '#bca0ff',
  },
  tree: {
    palette: {
      deep: '#2b1029',
      pine: '#69264f',
      mid: '#b5437b',
      glow: '#ffd0e4',
      warm: '#fff4fa',
      gold: '#ff86b8',
      violet: '#ffb36b',
      rose: '#d99aff',
    },
    nearBands: [
      ['mid', 0.25], ['pine', 0.47], ['warm', 0.63], ['gold', 0.84],
      ['glow', 0.925], ['violet', 0.973], ['rose', 1],
    ],
    innerBands: [['deep', 0.44], ['pine', 0.86], ['mid', 1]],
    baubleA: { color: '#ff6fa6', emissive: '#32091e', metalness: 0.75, roughness: 0.16 },
    baubleB: { color: '#ffe0b5', emissive: '#33200c', metalness: 1.0, roughness: 0.11 },
    ribbon: { tube: '#ff8fbe', dots: '#ffe8f2' },
    topStar: { star: '#fff5fb', halo1: '#ff8fbe', halo2: '#ffe1ef', light: '#ff9dc6' },
    innerGlow: ['#ff5c9f', '#ffb4d4'],
  },
  bloom: { strength: 0.63, radius: 0.64, threshold: 0.50 },
  fireworks: {
    colors: [
      { name: 'sakura', r: 255, g: 143, b: 189 },
      { name: 'blush', r: 255, g: 225, b: 239 },
      { name: 'lilac', r: 216, g: 166, b: 255 },
      { name: 'peach', r: 255, g: 186, b: 166 },
    ],
    spark: [255, 246, 251],
    shellTrail: [255, 160, 205],
    shellCore: [255, 250, 253],
  },
};

/** The single source of truth for every colour in the experience. */
export const THEMES = Object.freeze({
  gold: GOLD,
  sakura: SAKURA,
});

export const THEME_ORDER = Object.freeze(['gold', 'sakura']);
export const DEFAULT_THEME = 'gold';
export const THEME_STORAGE_KEY = 'xmas-tree-theme';

export function isThemeId(value) {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(THEMES, value);
}

/** URL wins over a saved choice; unknown values never leak into the stage. */
export function resolveInitialTheme(queryValue, storedValue) {
  if (isThemeId(queryValue)) return queryValue;
  if (isThemeId(storedValue)) return storedValue;
  return DEFAULT_THEME;
}

/** Keep unknown query parameters, make the selected theme shareable. */
export function themeUrl(href, themeId) {
  const url = new URL(href);
  url.searchParams.set('theme', isThemeId(themeId) ? themeId : DEFAULT_THEME);
  return url.toString();
}

export function themeCssVars(theme) {
  const vars = {};
  for (const [key, value] of Object.entries(theme.ui)) {
    vars[`--${key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`] = value;
  }
  return vars;
}

export function applyThemeVars(root, theme) {
  for (const [key, value] of Object.entries(themeCssVars(theme))) {
    root.style.setProperty(key, value);
  }
  root.dataset.theme = theme.id;
}

/** Convert '#rrggbb' to a THREE.Color-compatible numeric literal (0xrrggbb). */
export function hexNumber(value) {
  return Number.parseInt(value.replace('#', ''), 16);
}

export function rgbString(rgb, alpha = 1) {
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`;
}
