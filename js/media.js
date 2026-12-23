/**
 * Optional webcam gestures.
 * MediaPipe Tasks Vision (Apache-2.0) is bundled locally in vendor/mediapipe:
 * the app never sends camera frames anywhere. Landmarks are classified with
 * the proportions used by Starlit Christmas Tree (Apache-2.0), Copyright 2026
 * wangxj26, and simplified to three actions: TREE, SCATTER and FOCUS.
 */

const HAND_TRACKING_INTERVAL_MS = 42;
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, (a.z || 0) - (b.z || 0));

/** Convert a MediaPipe hand into scale-invariant gesture features. */
export function classifyHand(landmarks) {
  if (!Array.isArray(landmarks) || landmarks.length < 21) return null;
  const palm = Math.max(0.001, distance(landmarks[0], landmarks[9]));
  const fingerPairs = [[8, 6], [12, 10], [16, 14], [20, 18]];
  let extended = 0;
  for (const [tip, pip] of fingerPairs) {
    if (distance(landmarks[tip], landmarks[0]) > distance(landmarks[pip], landmarks[0]) * 1.22) extended++;
  }
  const indexOpen = distance(landmarks[8], landmarks[0]) > distance(landmarks[5], landmarks[0]) * 1.10;
  const pinch = distance(landmarks[4], landmarks[8]) / palm;
  // The preview is mirrored like a selfie camera, so mirror the steering axis
  // too: moving your hand right on screen steers the nebula to the right.
  const x = (0.5 - landmarks[9].x) * 2;
  const y = (landmarks[9].y - 0.5) * 2;
  return { extended, indexOpen, pinch, x, y };
}

/**
 * Decide the intended state from one classified hand.
 * `focused` tells whether a photo is currently open. null means "no opinion".
 */
export function gestureAction(features, focused, hasPhotos) {
  if (!features) return null;
  if (focused) return features.pinch > 0.55 ? 'SCATTER' : null;
  if (features.pinch < 0.30 && features.indexOpen) return hasPhotos ? 'FOCUS' : null;
  if (features.extended >= 4) return 'SCATTER';
  if (features.extended <= 1) return 'TREE';
  return null;
}

export function cameraErrorMessage(error) {
  switch (error?.name) {
    case 'NotAllowedError':
    case 'PermissionDeniedError':
      return '未获得摄像头权限。请在浏览器地址栏的站点设置中允许摄像头，然后重试。';
    case 'NotFoundError':
    case 'DevicesNotFoundError':
      return '没有找到可用的摄像头。手势只是可选功能，仍可用按钮和触摸操作。';
    case 'NotReadableError':
    case 'TrackStartError':
      return '摄像头正被其他应用占用，或暂时无法读取。关闭占用它的应用后再试。';
    case 'OverconstrainedError':
      return '摄像头不支持当前的采集参数。请关闭后重试。';
    case 'SecurityError':
      return '当前页面环境不允许使用摄像头，请通过 HTTPS 或 localhost 打开。';
    default:
      return '无法打开摄像头。手势只是可选功能，仍可用按钮和触摸操作。';
  }
}

export function cameraErrorCode(error) {
  switch (error?.name) {
    case 'NotAllowedError':
    case 'PermissionDeniedError':
      return 'denied';
    case 'NotFoundError':
    case 'DevicesNotFoundError':
      return 'no-camera';
    case 'NotReadableError':
    case 'TrackStartError':
      return 'busy';
    case 'SecurityError':
      return 'insecure';
    default:
      return 'camera';
  }
}

function isLocalHostname(hostname) {
  return hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]' || hostname.endsWith('.localhost');
}

export class HandController {
  constructor({ video, onSample, onStatus }) {
    this.video = video;
    this.onSample = onSample;
    this.onStatus = onStatus;
    this.status = 'idle';
    this.stream = null;
    this.landmarker = null;
    this.running = false;
    this.disposed = false;
    this.runToken = 0;
    this.startPromise = null;
    this.raf = 0;
    this.lastDetect = 0;
    this.misses = 0;
    this.loop = this.loop.bind(this);
  }

  setStatus(status, detail = '') {
    this.status = status;
    this.onStatus?.(status, detail);
  }

  async openCamera() {
    if (!navigator.mediaDevices?.getUserMedia) {
      const error = new Error('getUserMedia unavailable');
      error.name = 'SecurityError';
      throw error;
    }
    if (!window.isSecureContext && !isLocalHostname(window.location.hostname)) {
      const error = new Error('Camera requires a secure context');
      error.name = 'SecurityError';
      throw error;
    }
    const preferred = {
      audio: false,
      video: {
        facingMode: 'user',
        width: { ideal: 640 },
        height: { ideal: 480 },
        frameRate: { ideal: 24, max: 30 },
      },
    };
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia(preferred);
    } catch (error) {
      if (error?.name !== 'OverconstrainedError') throw error;
      stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: true });
    }
    this.stream = stream;
    this.video.srcObject = stream;
    this.video.muted = true;
    this.video.setAttribute('playsinline', '');
    try {
      await this.video.play();
    } catch (error) {
      // Some mobile browsers abort play() when the dialog closes or the stream
      // is torn down during startup. The token checks in startInternal catch
      // that case; any other playback error is reported to the caller.
      if (error?.name !== 'AbortError') throw error;
    }
  }

  async ensureModel() {
    if (this.landmarker) return;
    const moduleUrl = new URL('../vendor/mediapipe/vision_bundle.mjs', import.meta.url).href;
    const wasmBase = new URL('../vendor/mediapipe/wasm/', import.meta.url).href.replace(/\/$/, '');
    const modelUrl = new URL('../vendor/mediapipe/hand_landmarker.task', import.meta.url).href;
    const vision = await import(moduleUrl);
    const fileset = await vision.FilesetResolver.forVisionTasks(wasmBase);
    const options = (delegate) => ({
      baseOptions: { modelAssetPath: modelUrl, delegate },
      runningMode: 'VIDEO',
      numHands: 1,
      minHandDetectionConfidence: 0.55,
      minHandPresenceConfidence: 0.55,
      minTrackingConfidence: 0.5,
    });
    let landmarker;
    try {
      landmarker = await vision.HandLandmarker.createFromOptions(fileset, options('GPU'));
    } catch {
      // Older devices without a usable WebGL delegate can still use CPU.
      landmarker = await vision.HandLandmarker.createFromOptions(fileset, options('CPU'));
    }
    if (this.disposed) {
      landmarker.close?.();
      return;
    }
    this.landmarker = landmarker;
  }

  async start() {
    if (this.startPromise) return this.startPromise;
    this.startPromise = this.startInternal().finally(() => {
      this.startPromise = null;
    });
    return this.startPromise;
  }

  async startInternal() {
    if (this.disposed) return { ok: false, code: 'disposed', message: '当前会话已关闭。' };
    if (this.status === 'running') return { ok: true };
    if (this.status === 'starting') return { ok: false, code: 'busy', message: '手势功能正在启动。' };
    const token = ++this.runToken;
    this.setStatus('starting', 'requesting-camera');
    try {
      await this.openCamera();
    } catch (error) {
      this.stopTracks();
      if (token === this.runToken) this.setStatus('idle');
      return { ok: false, code: cameraErrorCode(error), message: cameraErrorMessage(error) };
    }
    if (token !== this.runToken || this.disposed) {
      this.stopTracks();
      return { ok: false, code: 'cancelled', message: '' };
    }
    this.setStatus('starting', 'loading-model');
    try {
      await this.ensureModel();
    } catch {
      this.stopTracks();
      if (token === this.runToken) this.setStatus('idle');
      return {
        ok: false,
        code: 'model',
        message: '手势模型加载失败。请检查本地服务器是否完整，刷新后再试；按钮与触摸操作不受影响。',
      };
    }
    if (token !== this.runToken || this.disposed || !this.landmarker) {
      this.stopTracks();
      return { ok: false, code: 'cancelled', message: '' };
    }
    this.running = true;
    this.misses = 0;
    this.lastDetect = 0;
    this.setStatus('running');
    this.raf = requestAnimationFrame(this.loop);
    return { ok: true };
  }

  loop(now) {
    if (!this.running || this.disposed) return;
    this.raf = requestAnimationFrame(this.loop);
    if (now - this.lastDetect < HAND_TRACKING_INTERVAL_MS) return;
    this.lastDetect = now;
    const video = this.video;
    if (video.readyState < 2 || !video.videoWidth || !this.landmarker) return;
    let result;
    try {
      result = this.landmarker.detectForVideo(video, now);
    } catch {
      // A transient frame error should not switch the camera off. Repeated
      // failures are visible in the status pill because samples stop arriving.
      return;
    }
    const hand = result?.landmarks?.[0];
    if (!hand) {
      this.misses++;
      if (this.misses === 3) this.onSample?.({ hasHand: false });
      return;
    }
    this.misses = 0;
    const features = classifyHand(hand);
    if (!features) return;
    this.onSample?.({ hasHand: true, ...features });
  }

  stopTracks() {
    if (this.stream) {
      for (const track of this.stream.getTracks()) track.stop();
      this.stream = null;
    }
    if (this.video) {
      this.video.srcObject = null;
    }
  }

  stop() {
    this.runToken++;
    this.running = false;
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.stopTracks();
    if (this.status !== 'idle') this.setStatus('idle');
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.stop();
    const landmarker = this.landmarker;
    this.landmarker = null;
    landmarker?.close?.();
  }
}
