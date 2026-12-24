import test from 'node:test';
import assert from 'node:assert/strict';

import { HolidayMusic, frequencyForMidi } from '../js/audio.js';

test('MIDI helper covers the winter melody register', () => {
  assert.ok(Math.abs(frequencyForMidi(69) - 440) < 0.0001);
  assert.ok(Math.abs(frequencyForMidi(60) - 261.6256) < 0.01);
  for (let midi = 48; midi <= 96; midi++) {
    assert.ok(frequencyForMidi(midi) >= 130 && frequencyForMidi(midi) <= 2100);
  }
});

test('music is opt-in: constructing it makes no AudioContext', () => {
  const music = new HolidayMusic();
  assert.equal(music.playing, false);
  assert.equal(music.context, null);
  assert.equal(music.master, null);
  assert.equal(music.timer, 0);
  assert.equal(typeof music.start, 'function');
  assert.equal(typeof music.stop, 'function');
  assert.equal(typeof music.dispose, 'function');
});

test('starting without Web Audio fails politely and leaves the player stopped', async () => {
  const original = globalThis.AudioContext;
  const originalWebkit = globalThis.webkitAudioContext;
  delete globalThis.AudioContext;
  delete globalThis.webkitAudioContext;
  try {
    const music = new HolidayMusic();
    await assert.rejects(() => music.start(), /不支持 Web Audio/);
    assert.equal(music.playing, false);
  } finally {
    if (original !== undefined) globalThis.AudioContext = original;
    else delete globalThis.AudioContext;
    if (originalWebkit !== undefined) globalThis.webkitAudioContext = originalWebkit;
    else delete globalThis.webkitAudioContext;
  }
});

test('stop and dispose are safe before the first play', () => {
  const music = new HolidayMusic();
  assert.doesNotThrow(() => music.stop());
  assert.doesNotThrow(() => music.dispose());
  assert.equal(music.playing, false);
  assert.equal(music.context, null);
});
