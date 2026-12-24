import test from 'node:test';
import assert from 'node:assert/strict';

import {
  classifyHand,
  cameraErrorCode,
  cameraErrorMessage,
  gestureAction,
} from '../js/media.js';

const openHand = { extended: 4, indexOpen: true, pinch: 0.8, x: 0, y: 0 };
const fist = { extended: 0, indexOpen: false, pinch: 0.85, x: 0, y: 0 };
const pinch = { extended: 1, indexOpen: true, pinch: 0.16, x: 0, y: 0 };

test('gesture thresholds follow the upstream open-palm, fist and pinch logic', () => {
  assert.equal(gestureAction(openHand, false, true), 'SCATTER');
  assert.equal(gestureAction({ ...openHand, extended: 3 }, false, true), null);
  assert.equal(gestureAction(fist, false, true), 'TREE');
  assert.equal(gestureAction({ ...fist, extended: 1 }, false, true), 'TREE');
  assert.equal(gestureAction({ ...fist, extended: 2 }, false, true), null);
  assert.equal(gestureAction(pinch, false, true), 'FOCUS');
  assert.equal(gestureAction(pinch, false, false), null, 'nothing to focus without photos');
  assert.equal(gestureAction(pinch, true, true), null, 'a held pinch must not immediately exit');
  assert.equal(gestureAction({ ...openHand, pinch: 0.8 }, true, true), 'SCATTER');
  assert.equal(gestureAction(null, false, true), null);
});

test('classifyHand needs 21 landmarks and returns scale-free features', () => {
  assert.equal(classifyHand(null), null);
  assert.equal(classifyHand([]), null);
  assert.equal(classifyHand(new Array(20).fill({ x: 0, y: 0, z: 0 })), null);
  const zeros = new Array(21).fill({ x: 0, y: 0, z: 0 });
  const flat = classifyHand(zeros);
  assert.ok(flat);
  assert.equal(flat.extended, 0);
  assert.equal(flat.indexOpen, false);
  assert.equal(flat.pinch, 0, 'palm length is clamped so pinch stays finite');
  assert.equal(flat.x, 1, 'wrist x=0 reads as right after selfie mirroring');
  assert.equal(flat.y, -1);
});

test('camera errors are mapped to actionable Chinese messages and stable codes', () => {
  assert.match(cameraErrorMessage({ name: 'NotAllowedError' }), /允许摄像头/);
  assert.match(cameraErrorMessage({ name: 'NotFoundError' }), /没有找到可用的摄像头/);
  assert.match(cameraErrorMessage({ name: 'NotReadableError' }), /占用/);
  assert.match(cameraErrorMessage({ name: 'SecurityError' }), /HTTPS 或 localhost/);
  assert.match(cameraErrorMessage({ name: 'SomethingNew' }), /仍可用按钮和触摸操作/);
  assert.equal(cameraErrorMessage(undefined), cameraErrorMessage({ name: 'weird' }));
  assert.equal(cameraErrorCode({ name: 'NotAllowedError' }), 'denied');
  assert.equal(cameraErrorCode({ name: 'NotFoundError' }), 'no-camera');
  assert.equal(cameraErrorCode({ name: 'NotReadableError' }), 'busy');
  assert.equal(cameraErrorCode({ name: 'SecurityError' }), 'insecure');
  assert.equal(cameraErrorCode({ name: 'x' }), 'camera');
});
