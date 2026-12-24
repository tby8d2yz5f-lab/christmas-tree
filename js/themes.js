/**
 * 宇见萱光 · the single sakura-night palette
 * Adapted from Starlit Christmas Tree (site/dream-gold.html and its palette),
 * Copyright 2026 wangxj26, licensed under the Apache License 2.0.
 * Modified 2026-12-24: one pink palette now drives every colour in the
 * couple's experience, including the twin-star topper.
 */

const SAKURA = {
  id: 'sakura',
  label: '樱粉',
  name: '樱粉星夜',
  meta: '把一整个冬天的樱粉与心动，都藏进这一树星光里。',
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
    heart: { berry: '#ff4f96', pearl: '#fff0f7', lilac: '#e7a6ff' },
    topStar: {
      star: '#fff5fb',
      companion: '#ffc0dc',
      halo1: '#ff8fbe',
      halo2: '#ffe1ef',
      companionHalo1: '#d99aff',
      companionHalo2: '#ffe6f5',
      connection: '#ffd3e6',
      connectionDots: '#fff0f8',
      light: '#ff9dc6',
    },
    innerGlow: ['#ff5c9f', '#ffb4d4'],
  },
  bloom: { strength: 0.70, radius: 0.64, threshold: 0.50 },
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
export const THEME = Object.freeze(SAKURA);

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
