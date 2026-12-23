/**
 * 一树星光 · application shell
 * Keeps the experience mobile-first: touch gestures control the stage,
 * three dialogs explain each feature, and optional extras (photos, hand
 * tracking, sound) are loaded only when they are needed.
 *
 * Built on Starlit Christmas Tree (Copyright 2026 wangxj26, Apache-2.0).
 * See ../LICENSE and ../NOTICE for attribution and modification notes.
 */

import {
  THEMES,
  THEME_ORDER,
  THEME_STORAGE_KEY,
  isThemeId,
  resolveInitialTheme,
  themeUrl,
  applyThemeVars,
} from './themes.js';
import { TreeStage, prefersMobileProfile } from './tree-stage.js';
import { Fireworks } from './fireworks.js';
import {
  HandController,
  gestureAction,
  cameraErrorMessage,
} from './media.js';
import { HolidayMusic } from './audio.js';
import {
  prepareImage,
  prepareSample,
  revokeObjectUrl,
} from './photo-utils.js';

const MAX_PHOTOS = 20;
const MAX_FILES_PER_PICK = 8;
const MAX_PHOTO_EDGE = 1600;
const SAMPLE_PHOTOS = Object.freeze([
  { key: 'snow', title: '初雪来信', src: './assets/sample-snow.svg' },
  { key: 'hearth', title: '壁炉旁的小憩', src: './assets/sample-hearth.svg' },
  { key: 'wish', title: '愿望清单', src: './assets/sample-wish.svg' },
]);

const byId = (id) => document.getElementById(id);
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const pad2 = (number) => String(number).padStart(2, '0');

function readStoredTheme() {
  try {
    return window.localStorage.getItem(THEME_STORAGE_KEY);
  } catch {
    return null;
  }
}

function persistTheme(themeId) {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, themeId);
  } catch {
    // Private browsing or embedded webviews may reject storage access.
  }
}

function writeThemeUrl(themeId) {
  try {
    window.history.replaceState(null, '', themeUrl(window.location.href, themeId));
  } catch {
    // file:// or sandboxed frames: the theme still works for this visit.
  }
}

const ui = {
  app: byId('app'),
  stageCanvas: byId('stage-canvas'),
  fireworksCanvas: byId('fireworks-canvas'),
  startup: byId('startup'),
  startupTitle: byId('startup-title'),
  startupDetail: byId('startup-detail'),
  startupRetry: byId('startup-retry'),
  musicToggle: byId('music-toggle'),
  musicLabel: byId('music-label'),
  themeSwitch: byId('theme-switch'),
  themeSwitchLabel: byId('theme-switch-label'),
  themeColorMeta: document.querySelector('meta[name="theme-color"]'),
  heroName: byId('hero-name'),
  heroSub: byId('hero-sub'),
  gestureHud: byId('gesture-hud'),
  handVideo: byId('hand-video'),
  gestureHudText: byId('gesture-hud-text'),
  gestureHudStop: byId('gesture-hud-stop'),
  photoLayer: byId('photo-layer'),
  photoBack: byId('photo-back'),
  photoCounter: byId('photo-counter'),
  photoTitle: byId('photo-title'),
  photoPrev: byId('photo-prev'),
  photoNext: byId('photo-next'),
  photoRemove: byId('photo-remove'),
  modeTree: byId('mode-tree'),
  modeScatter: byId('mode-scatter'),
  modePhoto: byId('mode-photo'),
  addPhoto: byId('add-photo'),
  gestureButton: byId('gesture-button'),
  helpButton: byId('help-button'),
  toast: byId('toast'),
  photoDialog: byId('photo-dialog'),
  choosePhoto: byId('choose-photo'),
  takePhoto: byId('take-photo'),
  addSamples: byId('add-samples'),
  photoInput: byId('photo-input'),
  cameraInput: byId('camera-input'),
  gestureDialog: byId('gesture-dialog'),
  gestureStatus: byId('gesture-status'),
  gestureStart: byId('gesture-start'),
  gestureStop: byId('gesture-stop'),
  helpDialog: byId('help-dialog'),
};
const dialogs = [ui.photoDialog, ui.gestureDialog, ui.helpDialog];
const dialogCloseButtons = [...document.querySelectorAll('[data-close-dialog]')];

function getInitialTheme() {
  let queryValue = null;
  try {
    queryValue = new URL(window.location.href).searchParams.get('theme');
  } catch {
    // Keep the resolver's default when the address cannot be parsed.
  }
  return resolveInitialTheme(queryValue, readStoredTheme());
}

const initialThemeId = getInitialTheme();
const reducedMotionQuery = typeof window.matchMedia === 'function'
  ? window.matchMedia('(prefers-reduced-motion: reduce)')
  : null;

const state = {
  themeId: initialThemeId,
  theme: THEMES[initialThemeId],
  stage: null,
  fireworks: null,
  music: null,
  hand: null,
  photos: [],
  mode: 'TREE',
  focusedId: null,
  epoch: 0,
  addingPhotos: false,
  started: false,
  failed: false,
  disposed: false,
  themeChanging: false,
  mobile: prefersMobileProfile(),
  reducedMotion: Boolean(reducedMotionQuery?.matches),
  raf: 0,
  lastTick: 0,
  lastReducedFrame: 0,
  toastTimer: 0,
  startupTimer: 0,
  gestureDetail: '',
  gestureNotice: '',
  gestureNoticeTone: '',
  gestureTracker: {
    action: null,
    count: 0,
    cooldownUntil: 0,
    text: '',
  },
};

let photoSequence = 0;
let removingPhotoId = null;
let removeConfirmTimer = 0;
let musicPending = false;
let resizeRaf = 0;
let resizeObserver = null;

// Pointer state lives outside `state` because it is strictly transient.
const pointers = new Map();
let drag = null;
let pinchPrevious = 0;
let focusPointer = null;

function getNextThemeId() {
  const index = THEME_ORDER.indexOf(state.themeId);
  return THEME_ORDER[(index + 1) % THEME_ORDER.length];
}

/* ------------------------------------------------------------------ feedback */

function showToast(message, duration = 3200) {
  if (!message) return;
  window.clearTimeout(state.toastTimer);
  ui.toast.textContent = message;
  ui.toast.classList.add('is-visible');
  state.toastTimer = window.setTimeout(() => {
    ui.toast.classList.remove('is-visible');
  }, duration);
}

function updateThemeUi() {
  const theme = state.theme;
  ui.heroName.textContent = theme.name;
  ui.heroSub.textContent = theme.meta;
  ui.themeSwitchLabel.textContent = theme.label;
  ui.themeSwitch.setAttribute('aria-label', `切换主题，当前${theme.name}`);
  ui.themeSwitch.title = `切换到${THEMES[getNextThemeId()].name}`;
  ui.themeColorMeta?.setAttribute('content', theme.ui.bg);
  document.title = `一树星光 · ${theme.name} · 3D 圣诞树`;
  applyThemeVars(document.documentElement, theme);
  ui.app.dataset.theme = theme.id;
}

function updateMusicUi() {
  const playing = Boolean(state.music?.playing);
  ui.musicToggle.setAttribute('aria-pressed', String(playing));
  ui.musicToggle.setAttribute('aria-label', playing ? '暂停圣诞音乐' : '播放圣诞音乐');
  ui.musicToggle.title = playing ? '暂停音乐' : '播放一段浏览器合成的圣诞小曲';
  ui.musicLabel.textContent = playing ? '暂停' : '音乐';
  ui.musicToggle.toggleAttribute('aria-busy', musicPending);
}

/* ------------------------------------------------------------------- startup */

function showStartupError(title, detail) {
  window.clearTimeout(state.startupTimer);
  ui.startup.hidden = false;
  ui.startup.classList.remove('is-done');
  ui.startupTitle.textContent = title;
  ui.startupDetail.textContent = detail;
  ui.startupDetail.hidden = false;
  ui.startupRetry.hidden = false;
}

function dismissStartup() {
  if (state.failed) return;
  ui.startup.classList.add('is-done');
  window.clearTimeout(state.startupTimer);
  state.startupTimer = window.setTimeout(() => {
    if (!state.failed) ui.startup.hidden = true;
  }, 900);
}

/* -------------------------------------------------------------------- dialogs */

function anyDialogOpen() {
  return dialogs.some((dialog) => dialog.open);
}

function closeDialog(dialog) {
  if (!dialog || !dialog.open) return;
  if (typeof dialog.close === 'function') dialog.close();
  else {
    dialog.removeAttribute('open');
    handleDialogClosed(dialog);
  }
}

function closeAllDialogs() {
  for (const dialog of dialogs) {
    if (dialog.open) closeDialog(dialog);
  }
}

function openDialog(dialog) {
  if (!dialog || dialog.open) return;
  resetGestureTracker();
  if (state.hand?.status === 'running') {
    state.stage?.setHand(0, 0, false);
    setGestureHudText('已暂停手势，关闭面板后继续');
    deferGestures(450);
  }
  if (typeof dialog.showModal === 'function') dialog.showModal();
  else dialog.setAttribute('open', '');
}

function handleDialogClosed(dialog) {
  resetGestureTracker();
  if (dialog === ui.gestureDialog && state.hand?.status === 'starting') {
    stopGesture({ silent: true });
  }
  if (state.hand?.status === 'running') deferGestures(550);
  updateGestureUi();
}

/* ----------------------------------------------------------------------- mode */

function deferGestures(ms) {
  const tracker = state.gestureTracker;
  tracker.action = null;
  tracker.count = 0;
  tracker.cooldownUntil = Math.max(tracker.cooldownUntil, performance.now() + ms);
}

function resetGestureTracker() {
  const tracker = state.gestureTracker;
  tracker.action = null;
  tracker.count = 0;
}

function resetPointerState() {
  pointers.clear();
  drag = null;
  pinchPrevious = 0;
  focusPointer = null;
  ui.stageCanvas.classList.remove('is-dragging');
}

function setMode(nextMode, { photoId = null, source = 'user' } = {}) {
  if (!state.stage || state.failed) return false;

  if (nextMode === 'FOCUS') {
    let targetId = null;
    if (photoId && state.photos.some((photo) => photo.id === photoId)) targetId = photoId;
    else if (!photoId && state.mode !== 'FOCUS' && state.photos.length) targetId = state.focusedId || state.photos[0].id;
    if (!targetId) {
      showToast('还没有回忆。点“挂照片”放上一张吧。');
      return false;
    }
    if (state.mode === 'FOCUS' && state.focusedId === targetId) return false;
    state.mode = 'FOCUS';
    state.focusedId = targetId;
    state.stage.setMode('FOCUS', targetId);
  } else if (nextMode === 'TREE' || nextMode === 'SCATTER') {
    if (state.mode === nextMode) return false;
    const returningToTree = nextMode === 'TREE' && state.mode !== 'TREE';
    state.mode = nextMode;
    state.focusedId = null;
    state.stage.setMode(nextMode);
    if (returningToTree) state.fireworks?.triggerShow();
  } else {
    return false;
  }

  resetRemoveConfirm();
  resetPointerState();
  syncModeUi();
  const tracker = state.gestureTracker;
  tracker.action = null;
  tracker.count = 0;
  if (source === 'user') deferGestures(1200);
  else if (source === 'gesture') tracker.cooldownUntil = performance.now() + 1200;
  return true;
}

function syncModeUi() {
  const count = state.photos.length;
  const focusedIndex = state.photos.findIndex((photo) => photo.id === state.focusedId);
  const focused = focusedIndex >= 0 ? state.photos[focusedIndex] : null;
  const showFocus = state.mode === 'FOCUS' && Boolean(focused);

  ui.app.dataset.mode = state.mode;
  ui.modeTree.setAttribute('aria-pressed', String(state.mode === 'TREE'));
  ui.modeScatter.setAttribute('aria-pressed', String(state.mode === 'SCATTER'));
  ui.modePhoto.setAttribute('aria-pressed', String(state.mode === 'FOCUS'));
  ui.modePhoto.disabled = count === 0;
  ui.modePhoto.setAttribute('aria-label', count ? `看回忆，共 ${count} 张` : '看回忆，暂无照片');
  ui.modePhoto.title = count ? '近看一张回忆' : '先挂上一张照片';

  ui.photoLayer.hidden = !showFocus;
  if (showFocus) {
    ui.photoCounter.textContent = `${pad2(focusedIndex + 1)} / ${pad2(count)}`;
    ui.photoTitle.textContent = focused.title;
    const canNavigate = count > 1;
    ui.photoPrev.disabled = !canNavigate;
    ui.photoNext.disabled = !canNavigate;
    if (removingPhotoId && removingPhotoId !== focused.id) resetRemoveConfirm();
  }
}

function navigatePhoto(direction) {
  if (state.mode !== 'FOCUS' || state.photos.length < 2) return;
  const index = state.photos.findIndex((photo) => photo.id === state.focusedId);
  if (index < 0) return;
  const count = state.photos.length;
  const next = state.photos[(index + direction + count) % count];
  if (!next || next.id === state.focusedId) return;
  state.focusedId = next.id;
  state.stage.setMode('FOCUS', next.id);
  resetRemoveConfirm();
  deferGestures(900);
  syncModeUi();
}

/* --------------------------------------------------------------------- music */

async function toggleMusic() {
  if (!state.music || musicPending || state.failed) return;
  if (state.music.playing) {
    state.music.stop();
    updateMusicUi();
    showToast('音乐已暂停。');
    return;
  }
  musicPending = true;
  updateMusicUi();
  try {
    await state.music.start();
    if (state.music.playing) showToast('正在播放一段由浏览器合成的小曲。');
  } catch (error) {
    console.warn('Music could not start:', error);
    state.music.stop();
    showToast('这个浏览器暂时无法播放合成音乐。');
  } finally {
    musicPending = false;
    updateMusicUi();
  }
}

/* --------------------------------------------------------------------- photos */

function titleFromFilename(name = '') {
  const base = String(name)
    .replace(/\.[^.]+$/, '')
    .replace(/[_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!base) return '一张回忆';
  const characters = [...base];
  return characters.length > 28 ? `${characters.slice(0, 28).join('')}…` : base;
}

function isProbablyImage(file) {
  if (!file) return false;
  if (typeof file.type === 'string' && file.type.startsWith('image/')) return true;
  // Some Android galleries report an empty MIME type; let the decoder decide.
  return /\.(avif|bmp|gif|heic|heif|jpe?g|png|webp)$/i.test(file.name || '');
}

function addPhotoRecord({ url, aspect, title, sampleKey = null }) {
  const id = `photo-${++photoSequence}`;
  const record = {
    id,
    url,
    aspect: clamp(Number(aspect) || 1, 0.4, 3),
    title: title || '一张回忆',
    sampleKey,
  };
  state.photos.push(record);
  state.stage?.addPhoto({ id, url, aspect: record.aspect });
  return record;
}

function resetRemoveConfirm() {
  window.clearTimeout(removeConfirmTimer);
  removeConfirmTimer = 0;
  removingPhotoId = null;
  ui.photoRemove.classList.remove('is-confirming');
  ui.photoRemove.textContent = '移除这张';
}

function removePhoto(id, { silent = false, reason = 'user' } = {}) {
  const index = state.photos.findIndex((photo) => photo.id === id);
  if (index < 0) return false;
  const wasFocused = state.mode === 'FOCUS' && state.focusedId === id;

  if (wasFocused) {
    if (state.photos.length <= 1) {
      state.mode = 'SCATTER';
      state.focusedId = null;
      state.stage?.setMode('SCATTER');
    } else {
      const next = state.photos[(index + 1) % state.photos.length];
      state.focusedId = next.id;
      state.stage?.setMode('FOCUS', next.id);
    }
  }

  const [record] = state.photos.splice(index, 1);
  state.stage?.removePhoto(id);
  revokeObjectUrl(record.url);
  resetRemoveConfirm();
  syncModeUi();

  if (!silent) {
    showToast(wasFocused
      ? '已移除这张回忆，为你打开下一张。'
      : '已移除这张回忆。');
  }
  if (reason === 'user') deferGestures(1000);
  return true;
}

function handlePhotoLoadError(id) {
  const record = state.photos.find((photo) => photo.id === id);
  if (!record) return;
  console.warn('A photo texture could not be decoded:', record.title);
  removePhoto(id, { silent: true, reason: 'error' });
  showToast('有一张照片没能加载，已为它让出了位置。');
}

async function addPhotosFromFiles(fileList) {
  const files = Array.from(fileList || []).filter(isProbablyImage);
  if (!files.length) {
    showToast('没有选中可读取的图片。试试 JPG、PNG 或相册里重新导出的照片。');
    return;
  }
  if (state.addingPhotos) {
    showToast('正在整理上一批回忆，请稍等片刻。');
    return;
  }
  const capacity = MAX_PHOTOS - state.photos.length;
  if (capacity <= 0) {
    showToast(`最多同时保留 ${MAX_PHOTOS} 张回忆。可以先移除一张再添加。`);
    return;
  }
  const withinPick = files.slice(0, MAX_FILES_PER_PICK);
  const accepted = withinPick.slice(0, capacity);
  const skipped = files.length - accepted.length;

  closeDialog(ui.photoDialog);
  const epoch = state.epoch;
  state.addingPhotos = true;
  ui.addPhoto.setAttribute('aria-busy', 'true');
  if (accepted.length > 1) showToast(`正在整理 ${accepted.length} 张回忆…`, 1800);
  let added = 0;
  let failed = 0;
  try {
    for (const file of accepted) {
      try {
        const prepared = await prepareImage(file, { maxDimension: MAX_PHOTO_EDGE });
        if (state.epoch !== epoch || state.failed || state.disposed) {
          revokeObjectUrl(prepared.url);
          break;
        }
        addPhotoRecord({
          url: prepared.url,
          aspect: prepared.aspect,
          title: titleFromFilename(file.name),
        });
        added++;
      } catch {
        failed++;
      }
    }
  } finally {
    if (state.epoch === epoch) {
      state.addingPhotos = false;
      ui.addPhoto.removeAttribute('aria-busy');
    }
  }
  if (state.epoch !== epoch || state.failed || state.disposed) return;
  syncModeUi();

  if (added === 0) {
    showToast('这些图片没能读取出来。试试 JPG 或 PNG，或者关闭实况照片后再选择。');
  } else {
    let message = `已挂上 ${added} 张回忆。点“看回忆”就能近看。`;
    if (failed > 0) message += ` 另有 ${failed} 张无法读取。`;
    if (skipped > 0) message += ` 一次最多选 ${MAX_FILES_PER_PICK} 张（同时最多保留 ${MAX_PHOTOS} 张），其余这次没有添加。`;
    showToast(message, 4500);
  }
}

async function addSamplePhotos({ silent = false, keys = null } = {}) {
  const wanted = keys ? new Set(keys) : null;
  const missing = SAMPLE_PHOTOS.filter((sample) =>
    (!wanted || wanted.has(sample.key))
    && !state.photos.some((photo) => photo.sampleKey === sample.key));
  if (!missing.length) {
    if (!silent) showToast('示例回忆都在树上了。点“看回忆”近看它们吧。');
    return { added: 0, failed: 0, skipped: 0 };
  }
  if (state.addingPhotos) {
    if (!silent) showToast('正在整理回忆，请稍等片刻再试。');
    return { added: 0, failed: 0, skipped: 0 };
  }
  const capacity = MAX_PHOTOS - state.photos.length;
  if (capacity <= 0) {
    if (!silent) showToast(`最多同时保留 ${MAX_PHOTOS} 张回忆。可以先移除一张再添加。`);
    return { added: 0, failed: 0, skipped: missing.length };
  }
  const accepted = missing.slice(0, capacity);
  const skipped = missing.length - accepted.length;
  if (!silent) closeDialog(ui.photoDialog);

  const epoch = state.epoch;
  state.addingPhotos = true;
  let added = 0;
  let failed = 0;
  try {
    for (const sample of accepted) {
      try {
        const prepared = await prepareSample(sample.src, { maxDimension: 1080 });
        if (state.epoch !== epoch || state.failed || state.disposed) {
          revokeObjectUrl(prepared.url);
          break;
        }
        addPhotoRecord({
          url: prepared.url,
          aspect: prepared.aspect,
          title: sample.title,
          sampleKey: sample.key,
        });
        added++;
      } catch (error) {
        failed++;
        console.warn('Sample photo could not be prepared:', sample.src, error);
      }
    }
  } finally {
    if (state.epoch === epoch) state.addingPhotos = false;
  }
  if (state.epoch !== epoch || state.failed || state.disposed) {
    return { added: 0, failed: 0, skipped: 0 };
  }
  syncModeUi();
  if (!silent) {
    if (added > 0) {
      let message = `已放上 ${added} 张示例回忆。点“看回忆”近看它们吧。`;
      if (skipped > 0) message += ` 已达到 ${MAX_PHOTOS} 张上限，其余没有添加。`;
      showToast(message);
    } else if (failed > 0) {
      showToast('示例回忆暂时没有加载出来。请确认通过本地服务器打开页面，稍后再试。');
    }
  }
  return { added, failed, skipped };
}

function openPhotoDialog() {
  if (state.failed) return;
  if (state.addingPhotos) {
    showToast('正在整理回忆，请稍等片刻。');
    return;
  }
  openDialog(ui.photoDialog);
}

/* -------------------------------------------------------------------- gestures */

function setGestureHudText(text) {
  if (!text || state.gestureTracker.text === text) return;
  state.gestureTracker.text = text;
  ui.gestureHudText.textContent = text;
}

const GESTURE_MESSAGES = {
  idle: '尚未开启。手部识别只是额外玩法，下方按钮和触摸操作始终可用。',
  requesting: '正在请求摄像头权限…请在浏览器的提示里选择“允许”。',
  loading: '摄像头已就绪，正在加载手势模型…第一次会稍微久一点。',
  running: '手势已开启：握拳聚成树，张掌散作星云，轻捏靠近回忆。',
};

function updateGestureUi() {
  const controller = state.hand;
  const status = controller?.status || 'idle';
  const running = status === 'running';
  const starting = status === 'starting';
  const hasNotice = Boolean(state.gestureNotice);

  let message = GESTURE_MESSAGES.idle;
  let tone = '';
  if (hasNotice) {
    message = state.gestureNotice;
    tone = state.gestureNoticeTone || 'error';
  } else if (running) {
    message = GESTURE_MESSAGES.running;
    tone = 'ok';
  } else if (starting) {
    message = state.gestureDetail === 'loading-model'
      ? GESTURE_MESSAGES.loading
      : GESTURE_MESSAGES.requesting;
  }

  ui.gestureStatus.textContent = message;
  if (tone) ui.gestureStatus.dataset.tone = tone;
  else delete ui.gestureStatus.dataset.tone;

  ui.gestureStart.hidden = running;
  ui.gestureStop.hidden = !(running || starting);
  ui.gestureStart.disabled = starting;
  ui.gestureStart.toggleAttribute('aria-busy', starting);
  ui.gestureStart.textContent = hasNotice
    ? '重试开启摄像头手势'
    : (starting
      ? (state.gestureDetail === 'loading-model' ? '正在加载手势模型…' : '正在打开摄像头…')
      : '开启摄像头手势');
  ui.gestureHud.hidden = !(running || (starting && state.gestureDetail === 'loading-model'));
  ui.app.dataset.gesture = running ? 'on' : 'off';
}

function handleGestureStatus(status, detail = '') {
  state.gestureDetail = detail;
  if (status === 'idle' || status === 'running') {
    resetGestureTracker();
    state.stage?.setHand(0, 0, false);
    if (status === 'idle') {
      setGestureHudText('寻找手掌…');
    } else {
      deferGestures(550);
      setGestureHudText('寻找手掌…');
    }
  }
  updateGestureUi();
}

async function startGesture() {
  if (!state.hand || state.failed || state.disposed) return;
  if (state.hand.status === 'running') return;
  state.gestureNotice = '';
  state.gestureNoticeTone = '';
  updateGestureUi();
  const result = await state.hand.start();
  if (result.ok) {
    setGestureHudText('寻找手掌…');
    deferGestures(450);
    closeDialog(ui.gestureDialog);
    showToast('摄像头已开启。试试握拳，或者张开手掌。', 3800);
  } else if (result.code !== 'cancelled') {
    state.gestureNotice = result.message || cameraErrorMessage(null);
    state.gestureNoticeTone = 'error';
  }
  updateGestureUi();
}

function stopGesture({ silent = false } = {}) {
  state.gestureNotice = '';
  state.gestureNoticeTone = '';
  const wasActive = state.hand && state.hand.status !== 'idle';
  state.hand?.stop();
  state.stage?.setHand(0, 0, false);
  resetGestureTracker();
  setGestureHudText('寻找手掌…');
  updateGestureUi();
  if (!silent && wasActive) showToast('摄像头已关闭。');
}

function gestureHudLabel(action) {
  if (action === 'TREE') {
    return state.mode === 'TREE' ? '握拳 · 星光已聚拢' : '握拳 · 聚成树';
  }
  if (action === 'SCATTER') {
    if (state.mode === 'SCATTER') return '张掌 · 星云正在呼吸';
    return state.mode === 'FOCUS' ? '松开 · 回到星云' : '张掌 · 散作星云';
  }
  if (action === 'FOCUS') return '轻捏 · 靠近回忆';
  return '看到手了，试试握拳或张掌';
}

function handleGestureSample(sample) {
  if (!state.hand || state.hand.status !== 'running') return;
  if (anyDialogOpen()) {
    resetGestureTracker();
    return;
  }
  if (!sample?.hasHand) {
    state.stage?.setHand(0, 0, false);
    resetGestureTracker();
    setGestureHudText('寻找手掌…');
    return;
  }

  state.stage?.setHand(sample.x, sample.y, true);
  const action = gestureAction(sample, state.mode === 'FOCUS', state.photos.length > 0);
  setGestureHudText(gestureHudLabel(action));
  const tracker = state.gestureTracker;
  if (!action) {
    tracker.action = null;
    tracker.count = 0;
    return;
  }

  const alreadyThere = (action === 'TREE' && state.mode === 'TREE')
    || (action === 'SCATTER' && state.mode === 'SCATTER');
  if (alreadyThere) {
    tracker.action = null;
    tracker.count = 0;
    return;
  }
  if (action === 'FOCUS' && state.mode === 'FOCUS') {
    tracker.action = null;
    tracker.count = 0;
    return;
  }

  if (tracker.action === action) tracker.count++;
  else {
    tracker.action = action;
    tracker.count = 1;
  }
  const now = performance.now();
  if (tracker.count < 5 || now < tracker.cooldownUntil) return;

  tracker.action = null;
  tracker.count = 0;
  tracker.cooldownUntil = now + 1250;
  if (action === 'FOCUS') {
    const photoId = state.focusedId || state.photos[0]?.id;
    if (photoId) setMode('FOCUS', { photoId, source: 'gesture' });
  } else {
    setMode(action, { source: 'gesture' });
  }
}

/* ------------------------------------------------------------- stage lifecycle */

function resizeStage() {
  const width = Math.max(1, ui.app.clientWidth || window.innerWidth);
  const height = Math.max(1, ui.app.clientHeight || window.innerHeight);
  state.stage?.resize(width, height);
  state.fireworks?.resize(width, height, window.devicePixelRatio || 1);
}

function scheduleResize() {
  if (resizeRaf) return;
  resizeRaf = window.requestAnimationFrame(() => {
    resizeRaf = 0;
    resizeStage();
  });
}

function releaseCurrentStage() {
  state.fireworks?.cancelShow();
  state.fireworks = null;
  if (state.stage) {
    state.stage.dispose();
    state.stage = null;
  }
  for (const photo of state.photos) revokeObjectUrl(photo.url);
  state.photos = [];
  state.focusedId = null;
  state.mode = 'TREE';
  state.addingPhotos = false;
  resetRemoveConfirm();
  resetPointerState();
  ui.app.dataset.mode = 'TREE';
  ui.addPhoto.removeAttribute('aria-busy');
}

function replaceStage() {
  state.epoch++;
  releaseCurrentStage();
  let stage;
  let fireworks;
  try {
    stage = new TreeStage({
      canvas: ui.stageCanvas,
      container: ui.app,
      theme: state.theme,
      mobile: state.mobile,
      reducedMotion: state.reducedMotion,
    });
    fireworks = new Fireworks(ui.fireworksCanvas, state.theme);
  } catch (error) {
    stage?.dispose?.();
    throw error;
  }
  state.stage = stage;
  state.fireworks = fireworks;
  stage.onContextLost = handleContextLost;
  stage.onPhotoError = handlePhotoLoadError;
  fireworks.setReducedMotion(state.reducedMotion);
  resizeStage();
  syncModeUi();
}

function handleContextLost() {
  if (state.failed) return;
  state.failed = true;
  state.epoch++;
  stopGesture({ silent: true });
  if (state.music?.playing) {
    state.music.dispose();
    state.music = null;
    updateMusicUi();
  }
  state.fireworks?.cancelShow();
  closeAllDialogs();
  state.fireworks = null;
  state.stage?.dispose();
  state.stage = null;
  state.addingPhotos = false;
  ui.addPhoto.removeAttribute('aria-busy');
  resetPointerState();
  showStartupError(
    '星光暂时熄灭了',
    '图形环境发生了一次中断，照片和手势也已经停止。点下方按钮重新点亮，就可以继续。',
  );
}

function handleInitFailure(title, detail) {
  state.failed = true;
  state.epoch++;
  state.addingPhotos = false;
  closeAllDialogs();
  stopGesture({ silent: true });
  showStartupError(title, detail);
}

/* ------------------------------------------------------------------ theme switch */

async function switchTheme() {
  if (state.failed || !state.stage || state.themeChanging || state.disposed) return;
  const nextId = getNextThemeId();
  if (!isThemeId(nextId) || nextId === state.themeId) return;
  state.themeChanging = true;
  ui.themeSwitch.disabled = true;
  const oldUserPhotos = state.photos.filter((photo) => !photo.sampleKey).length;
  const samplesToKeep = [...new Set(
    state.photos.map((photo) => photo.sampleKey).filter(Boolean),
  )];
  const gestureWasActive = state.hand && state.hand.status !== 'idle';

  try {
    if (gestureWasActive) stopGesture({ silent: true });
    state.themeId = nextId;
    state.theme = THEMES[nextId];
    updateThemeUi();
    persistTheme(nextId);
    writeThemeUrl(nextId);
    replaceStage();
    updateMusicUi();
    updateGestureUi();
    // Built-in illustrations are not personal data, so they follow the tree
    // into the new theme. Uploaded photos have been cleared above by design.
    if (samplesToKeep.length) void addSamplePhotos({ silent: true, keys: samplesToKeep });
    state.fireworks?.triggerShow();

    let message = `已换上了「${state.theme.name}」。`;
    if (oldUserPhotos > 0) message += '你挂上的照片没有保留，需要重新添加。';
    if (gestureWasActive) message += '手势也需要重新开启。';
    showToast(message, 4600);
  } catch (error) {
    console.error('Theme switch failed while rebuilding the stage:', error);
    handleInitFailure(
      '没能换好这一套主题',
      '3D 画面在切换主题时无法启动。请点下方按钮重新点亮；你添加的照片需要重新挂上。',
    );
  } finally {
    state.themeChanging = false;
    ui.themeSwitch.disabled = false;
  }
}

/* ------------------------------------------------------------- stage pointer input */

function stagePoint(event) {
  const rect = ui.stageCanvas.getBoundingClientRect();
  return {
    x: clamp(event.clientX - rect.left, 0, rect.width || 1),
    y: clamp(event.clientY - rect.top, 0, rect.height || 1),
  };
}

function twoPointerDistance() {
  const iterator = pointers.values();
  const first = iterator.next().value;
  const second = iterator.next().value;
  if (!first || !second) return 0;
  return Math.hypot(first.x - second.x, first.y - second.y);
}

function handleStageTap(x, y) {
  if (!state.stage || state.failed) return;
  const hit = state.stage.pickPhotoAt(x, y);
  if (hit) setMode('FOCUS', { photoId: hit, source: 'user' });
}

function onPointerDown(event) {
  if (!state.stage || state.failed) return;
  if (event.pointerType === 'mouse' && event.button !== 0) return;
  if (state.mode === 'FOCUS') {
    if (focusPointer) return;
    focusPointer = {
      id: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startTime: performance.now(),
    };
    try { ui.stageCanvas.setPointerCapture(event.pointerId); } catch { /* not capturable */ }
    return;
  }
  if (state.hand?.status === 'running') deferGestures(1300);
  const point = stagePoint(event);
  pointers.set(event.pointerId, { x: point.x, y: point.y });
  try { ui.stageCanvas.setPointerCapture(event.pointerId); } catch { /* not capturable */ }
  if (pointers.size === 1) {
    drag = {
      id: event.pointerId,
      startX: point.x,
      startY: point.y,
      lastX: point.x,
      lastY: point.y,
      startTime: performance.now(),
      moved: false,
    };
    pinchPrevious = 0;
    ui.stageCanvas.classList.add('is-dragging');
  } else if (pointers.size === 2) {
    if (drag) drag.moved = true;
    pinchPrevious = twoPointerDistance();
  }
  event.preventDefault();
}

function onPointerMove(event) {
  if (!state.stage || state.failed) return;
  if (state.mode === 'FOCUS' && focusPointer?.id === event.pointerId) {
    event.preventDefault();
    return;
  }
  const point = pointers.get(event.pointerId);
  if (!point) return;
  const next = stagePoint(event);
  point.x = next.x;
  point.y = next.y;

  if (pointers.size >= 2) {
    if (pointers.size === 2) {
      const distance = twoPointerDistance();
      if (pinchPrevious > 0 && distance > 0) state.stage.zoomBy(distance / pinchPrevious);
      pinchPrevious = distance;
      if (drag) drag.moved = true;
    }
    event.preventDefault();
    return;
  }
  if (drag && drag.id === event.pointerId) {
    const dx = point.x - drag.lastX;
    const dy = point.y - drag.lastY;
    if (Math.abs(dx) + Math.abs(dy) > 0) state.stage.rotateBy(dx, dy);
    drag.lastX = point.x;
    drag.lastY = point.y;
    if (Math.hypot(point.x - drag.startX, point.y - drag.startY) > 6) drag.moved = true;
  }
  event.preventDefault();
}

function finishFocusPointer(event, canceled) {
  if (!focusPointer || focusPointer.id !== event.pointerId) return;
  const pointer = focusPointer;
  focusPointer = null;
  try { ui.stageCanvas.releasePointerCapture(event.pointerId); } catch { /* already released */ }
  if (canceled) return;
  const dx = event.clientX - pointer.startX;
  const dy = event.clientY - pointer.startY;
  const duration = performance.now() - pointer.startTime;
  if (Math.abs(dx) >= 44 && Math.abs(dx) > Math.abs(dy) * 1.25) {
    navigatePhoto(dx < 0 ? 1 : -1);
    return;
  }
  if (duration < 520 && Math.hypot(dx, dy) < 11) {
    const point = stagePoint(event);
    const hit = state.stage?.pickPhotoAt(point.x, point.y);
    if (hit !== state.focusedId) setMode('SCATTER', { source: 'user' });
  }
}

function finishPointer(event, canceled = false) {
  if (!state.stage) return;
  if (state.mode === 'FOCUS') {
    finishFocusPointer(event, canceled);
    return;
  }
  const tracked = pointers.get(event.pointerId);
  if (!tracked) return;
  pointers.delete(event.pointerId);
  try { ui.stageCanvas.releasePointerCapture(event.pointerId); } catch { /* already released */ }

  if (pointers.size === 0) {
    const currentDrag = drag;
    drag = null;
    pinchPrevious = 0;
    ui.stageCanvas.classList.remove('is-dragging');
    const isTap = !canceled
      && currentDrag
      && currentDrag.id === event.pointerId
      && !currentDrag.moved
      && performance.now() - currentDrag.startTime < 520;
    if (isTap) handleStageTap(tracked.x, tracked.y);
  } else if (pointers.size === 1) {
    const [id, remaining] = pointers.entries().next().value;
    drag = {
      id,
      startX: remaining.x,
      startY: remaining.y,
      lastX: remaining.x,
      lastY: remaining.y,
      startTime: performance.now(),
      moved: true,
    };
    pinchPrevious = 0;
  }
}

function bindStagePointers() {
  ui.stageCanvas.addEventListener('pointerdown', onPointerDown);
  ui.stageCanvas.addEventListener('pointermove', onPointerMove);
  ui.stageCanvas.addEventListener('pointerup', (event) => finishPointer(event, false));
  ui.stageCanvas.addEventListener('pointercancel', (event) => finishPointer(event, true));
  ui.stageCanvas.addEventListener('lostpointercapture', (event) => finishPointer(event, true));
  ui.stageCanvas.addEventListener('contextmenu', (event) => event.preventDefault());
  ui.stageCanvas.addEventListener('dragstart', (event) => event.preventDefault());
}

/* -------------------------------------------------------------- lifecycle + loop */

function onVisibilityChange() {
  if (document.hidden) {
    if (state.hand && state.hand.status !== 'idle') stopGesture({ silent: true });
    if (state.music?.playing) {
      state.music.stop();
      updateMusicUi();
    }
    state.fireworks?.cancelShow();
    state.stage?.setSuspended(true);
    resetPointerState();
  } else if (state.stage) {
    state.stage.setSuspended(false);
    state.lastTick = performance.now();
    state.lastReducedFrame = 0;
  }
}

function onReducedMotionChange(event) {
  state.reducedMotion = event.matches;
  if (state.stage) state.stage.reducedMotion = event.matches;
  state.fireworks?.setReducedMotion(event.matches);
  if (event.matches) state.fireworks?.cancelShow();
}

function onKeyDown(event) {
  if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
  if (anyDialogOpen()) return;
  if (state.mode === 'FOCUS') {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      navigatePhoto(-1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      navigatePhoto(1);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      setMode('SCATTER', { source: 'user' });
    }
  } else if (event.key === 'Escape' && state.mode === 'SCATTER') {
    event.preventDefault();
    setMode('TREE', { source: 'user' });
  }
}

function tick(now) {
  if (state.disposed) return;
  state.raf = window.requestAnimationFrame(tick);
  const dt = Math.min(0.05, Math.max(0, (now - state.lastTick) / 1000));
  state.lastTick = now;
  if (!state.started || state.failed || !state.stage) return;
  if (state.reducedMotion) {
    // Ambient motion is frozen by TreeStage in reduced-motion mode. Keeping a
    // low cadence lets drag, pinch and mode transitions still respond.
    if (now - state.lastReducedFrame < 32) return;
    state.lastReducedFrame = now;
  }
  state.stage.animate(dt);
}

function shutdown() {
  if (state.disposed) return;
  state.disposed = true;
  window.cancelAnimationFrame(state.raf);
  if (resizeRaf) window.cancelAnimationFrame(resizeRaf);
  window.clearTimeout(state.toastTimer);
  window.clearTimeout(state.startupTimer);
  window.clearTimeout(removeConfirmTimer);
  resizeObserver?.disconnect();
  state.hand?.dispose();
  state.hand = null;
  state.music?.dispose();
  state.music = null;
  state.fireworks?.cancelShow();
  state.fireworks = null;
  if (state.stage) state.stage.dispose();
  state.stage = null;
  for (const photo of state.photos) revokeObjectUrl(photo.url);
  state.photos = [];
}

/* --------------------------------------------------------------------- event bind */

function onDialogClick(event) {
  if (event.target === event.currentTarget) closeDialog(event.currentTarget);
}

function bindUi() {
  ui.themeSwitch.addEventListener('click', () => { void switchTheme(); });
  ui.musicToggle.addEventListener('click', () => { void toggleMusic(); });

  ui.modeTree.addEventListener('click', () => setMode('TREE', { source: 'user' }));
  ui.modeScatter.addEventListener('click', () => setMode('SCATTER', { source: 'user' }));
  ui.modePhoto.addEventListener('click', () => setMode('FOCUS', { source: 'user' }));

  ui.addPhoto.addEventListener('click', openPhotoDialog);
  ui.gestureButton.addEventListener('click', () => openDialog(ui.gestureDialog));
  ui.helpButton.addEventListener('click', () => openDialog(ui.helpDialog));

  ui.photoBack.addEventListener('click', () => setMode('TREE', { source: 'user' }));
  ui.photoPrev.addEventListener('click', () => { navigatePhoto(-1); deferGestures(900); });
  ui.photoNext.addEventListener('click', () => { navigatePhoto(1); deferGestures(900); });
  ui.photoRemove.addEventListener('click', () => {
    const id = state.focusedId;
    if (!id) return;
    if (removingPhotoId === id) {
      removePhoto(id, { reason: 'user' });
      return;
    }
    window.clearTimeout(removeConfirmTimer);
    removingPhotoId = id;
    ui.photoRemove.classList.add('is-confirming');
    ui.photoRemove.textContent = '再点一次移除';
    removeConfirmTimer = window.setTimeout(resetRemoveConfirm, 3200);
  });

  ui.choosePhoto.addEventListener('click', () => ui.photoInput.click());
  ui.takePhoto.addEventListener('click', () => ui.cameraInput.click());
  ui.addSamples.addEventListener('click', () => { void addSamplePhotos({ silent: false }); });
  ui.photoInput.addEventListener('change', () => {
    const files = Array.from(ui.photoInput.files || []);
    ui.photoInput.value = '';
    void addPhotosFromFiles(files);
  });
  ui.cameraInput.addEventListener('change', () => {
    const files = Array.from(ui.cameraInput.files || []);
    ui.cameraInput.value = '';
    void addPhotosFromFiles(files);
  });

  ui.gestureStart.addEventListener('click', () => { void startGesture(); });
  ui.gestureStop.addEventListener('click', () => stopGesture());
  ui.gestureHudStop.addEventListener('click', () => stopGesture());
  ui.startupRetry.addEventListener('click', () => window.location.reload());

  for (const dialog of dialogs) {
    dialog.addEventListener('click', onDialogClick);
    dialog.addEventListener('close', () => handleDialogClosed(dialog));
  }
  for (const button of dialogCloseButtons) {
    button.addEventListener('click', () => closeDialog(button.closest('dialog')));
  }

  bindStagePointers();
  window.addEventListener('resize', scheduleResize, { passive: true });
  window.visualViewport?.addEventListener('resize', scheduleResize, { passive: true });
  window.addEventListener('keydown', onKeyDown);
  document.addEventListener('visibilitychange', onVisibilityChange);
  window.addEventListener('pagehide', (event) => {
    if (!event.persisted) shutdown();
  });
  reducedMotionQuery?.addEventListener?.('change', onReducedMotionChange);

  if (typeof ResizeObserver === 'function') {
    resizeObserver = new ResizeObserver(scheduleResize);
    resizeObserver.observe(ui.app);
  }
}

/* ------------------------------------------------------------------------- init */

async function init() {
  updateThemeUi();
  updateMusicUi();
  syncModeUi();
  updateGestureUi();
  bindUi();

  try {
    state.hand = new HandController({
      video: ui.handVideo,
      onSample: handleGestureSample,
      onStatus: handleGestureStatus,
    });
    state.music = new HolidayMusic();
    replaceStage();
  } catch (error) {
    console.error('The 3D stage could not be created:', error);
    handleInitFailure(
      '这棵树没有点亮',
      '当前浏览器没能创建 3D 画面。请更新浏览器、开启硬件加速，或者换用最新版 Safari / Chrome 再试。',
    );
    return;
  }

  state.started = true;
  state.lastTick = performance.now();
  state.raf = window.requestAnimationFrame(tick);
  dismissStartup();
  // The built-in illustrations load in the background so the tree is visible
  // immediately. If they fail, the page stays fully usable with your photos.
  void addSamplePhotos({ silent: true });
}

void init();
