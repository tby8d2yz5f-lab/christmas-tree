/**
 * A small synthesised music box. No audio files, no network requests and no
 * autoplay: sound starts only after the user presses the music button.
 * Inspired by the WebAudio chimes in Starlit Christmas Tree (Apache-2.0);
 * this arrangement and implementation were written for this project.
 */

// Four bars in C major, voiced as MIDI note numbers. The last bar resolves
// back to the first so the loop never needs a gap.
const CHORDS = [
  [60, 64, 67, 72], // C major
  [57, 60, 64, 69], // A minor
  [53, 57, 60, 65], // F major
  [55, 59, 62, 67], // G major
];
const ARPEGGIO = [0, 1, 2, 3, 2, 1];
const STEP_SECONDS = 0.42;

export const frequencyForMidi = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

export class HolidayMusic {
  constructor() {
    this.context = null;
    this.master = null;
    this.bus = null;
    this.timer = 0;
    this.playing = false;
    this.step = 0;
    this.nextTime = 0;
  }

  ensureContext() {
    if (this.context) return this.context;
    const scope = typeof window !== 'undefined' ? window : globalThis;
    const AudioContextClass = scope.AudioContext || scope.webkitAudioContext;
    if (!AudioContextClass) throw new Error('这个浏览器不支持 Web Audio');
    this.context = new AudioContextClass();
    this.master = this.context.createGain();
    this.master.gain.value = 0.9;
    this.master.connect(this.context.destination);
    return this.context;
  }

  async start() {
    if (this.playing) return;
    const context = this.ensureContext();
    if (context.state === 'suspended') await context.resume();
    if (this.playing) return;
    this.bus = context.createGain();
    this.bus.gain.value = 0.0001;
    this.bus.connect(this.master);
    const now = context.currentTime;
    this.bus.gain.exponentialRampToValueAtTime(0.9, now + 0.9);
    this.nextTime = now + 0.08;
    this.step = 0;
    this.playing = true;
    this.timer = window.setInterval(() => this.schedule(), 90);
    this.schedule();
  }

  tone(midi, time, duration, volume, type = 'sine', attack = 0.018) {
    if (!this.bus || !this.context) return;
    const now = this.context.currentTime;
    if (time < now - 0.05) return;
    const start = Math.max(time, now);
    const oscillator = this.context.createOscillator();
    const envelope = this.context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequencyForMidi(midi), start);
    envelope.gain.setValueAtTime(0.0001, start);
    envelope.gain.linearRampToValueAtTime(volume, start + attack);
    envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(envelope);
    envelope.connect(this.bus);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.05);
    oscillator.addEventListener('ended', () => {
      oscillator.disconnect();
      envelope.disconnect();
    }, { once: true });
  }

  schedule() {
    const context = this.context;
    if (!this.playing || !context) return;
    while (this.nextTime < context.currentTime + 0.35) {
      const barIndex = Math.floor(this.step / 6) % CHORDS.length;
      const chord = CHORDS[barIndex];
      const beat = this.step % 6;
      const time = this.nextTime;
      if (beat === 0) {
        chord.forEach((midi, index) => {
          this.tone(midi, time, 2.15, index === 0 ? 0.030 : 0.019, 'sine', 0.22);
          if (index === 3) this.tone(midi + 12, time + 0.015, 1.7, 0.006, 'sine', 0.04);
        });
      }
      const melody = chord[ARPEGGIO[beat]] + 12;
      this.tone(melody, time, 0.72, beat === 0 ? 0.028 : 0.023, 'sine', 0.012);
      // A quiet upper shimmer answers every other bar.
      if ((barIndex === 1 || barIndex === 3) && (beat === 2 || beat === 4)) {
        this.tone(chord[3] + 24, time + 0.02, 0.9, 0.008, 'triangle', 0.01);
      }
      this.nextTime += STEP_SECONDS;
      this.step = (this.step + 1) % 24;
    }
  }

  stop() {
    if (!this.playing) return;
    this.playing = false;
    if (this.timer) window.clearInterval(this.timer);
    this.timer = 0;
    const bus = this.bus;
    this.bus = null;
    if (bus && this.context) {
      const now = this.context.currentTime;
      bus.gain.cancelScheduledValues(now);
      bus.gain.setTargetAtTime(0.0001, now, 0.08);
      window.setTimeout(() => {
        try { bus.disconnect(); } catch { /* already disconnected by the browser */ }
      }, 700);
    }
  }

  /** Release the Web Audio context when the page is being torn down. */
  dispose() {
    this.stop();
    const context = this.context;
    this.context = null;
    this.master = null;
    this.bus = null;
    try { context?.close?.(); } catch { /* already closed by the browser */ }
  }
}
