'use strict';

// オリジナルの短い音列を Web Audio で合成する。効果音とは別に音量を管理する。
const bgm = (() => {
  const themes = {
    menu: {
      bpm: 54, tone: 'sine',
      chords: [[45, 57, 60, 64], [41, 53, 57, 64], [43, 55, 59, 62], [40, 52, 55, 59]],
      motif: [[null, 69, null, 64], [null, 65, null, 69], [null, 67, null, 62], [null, 59, null, null]]
    },
    school: {
      bpm: 68, tone: 'triangle',
      chords: [[45, 57, 60, 64], [46, 55, 60, 65], [41, 53, 60, 64], [40, 52, 56, 62]],
      motif: [[null, 64, null, 60], [65, null, null, 60], [null, 64, 60, null], [62, null, 59, null]]
    },
    album: {
      bpm: 60, tone: 'sine',
      chords: [[47, 54, 62, 66], [43, 55, 59, 66], [45, 57, 60, 64], [42, 54, 57, 61]],
      motif: [[null, 74, 73, null], [null, 71, null, 78], [null, 72, 71, null], [69, null, null, null]]
    },
    game: {
      bpm: 82, tone: 'triangle',
      chords: [[40, 52, 55, 59], [43, 55, 58, 62], [45, 57, 60, 64], [42, 54, 57, 60]],
      motif: [[64, null, 67, 59], [62, 67, null, 70], [69, null, 64, 60], [66, 60, 57, null]]
    },
    report: {
      bpm: 52, tone: 'sine',
      chords: [[48, 55, 60, 64], [45, 57, 60, 64], [41, 53, 57, 60], [43, 55, 60, 62]],
      motif: [[72, null, null, 67], [69, null, 64, null], [65, null, null, 60], [62, null, 67, null]]
    }
  };

  const silence = 0.0001;
  const voices = new Set();
  let context;
  let output;
  let enabled = false;
  let scene = 'menu';
  let scheduler;
  let suspendTimer;
  let beat = 0;
  let nextBeat = 0;

  function voice(note, start, duration, volume, type, attack) {
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    const gain = envelope.gain;
    const end = start + duration;

    oscillator.type = type;
    oscillator.frequency.value = 440 * 2 ** ((note - 69) / 12);
    gain.value = silence;
    gain.setValueAtTime(silence, start);
    gain.exponentialRampToValueAtTime(volume, start + attack);
    gain.exponentialRampToValueAtTime(silence, end);
    oscillator.connect(envelope).connect(output);

    const active = {oscillator,envelope};
    voices.add(active);
    oscillator.onended = () => {
      oscillator.disconnect();
      envelope.disconnect();
      voices.delete(active);
    };
    oscillator.start(start);
    oscillator.stop(end + 0.02);
  }

  function schedule() {
    const theme = themes[scene];
    const seconds = 60 / theme.bpm;
    const now = context.currentTime;
    if (nextBeat < now) nextBeat = now + 0.04;
    while (nextBeat < now + 0.2) {
      const position = beat % 4;
      const bar = Math.floor(beat / 4) % theme.chords.length;
      const [root, ...harmony] = theme.chords[bar];

      if (position === 0) {
        voice(root, nextBeat, seconds * 3.9, 0.046, 'sine', seconds * 0.36);
        harmony.forEach((note, index) => {
          voice(note, nextBeat + index * 0.07, seconds * 3.7, 0.016, 'sine', seconds * 0.92);
        });
      }
      const note = theme.motif[bar][position];
      if (note !== null) voice(note, nextBeat, seconds * 0.9, 0.026, theme.tone, 0.04);
      if (scene === 'game' && (position === 1 || position === 3)) {
        voice(root, nextBeat, seconds * 0.55, 0.026, 'triangle', 0.025);
      }
      nextBeat += seconds;
      beat++;
    }
  }

  function releaseVoices() {
    if (!context) return;
    const now = context.currentTime;
    for (const {oscillator, envelope} of voices) {
      const gain = envelope.gain;
      if (gain.cancelAndHoldAtTime) gain.cancelAndHoldAtTime(now);
      else {
        const level = Math.max(silence, gain.value);
        gain.cancelScheduledValues(now);
        gain.setValueAtTime(level, now);
      }
      gain.linearRampToValueAtTime(0, now + 0.16);
      oscillator.stop(now + 0.17);
    }
  }

  function updatePlayback() {
    clearTimeout(suspendTimer);
    if (!enabled || document.hidden) {
      clearInterval(scheduler);
      scheduler = undefined;
      releaseVoices();
      if (context?.state === 'running') {
        suspendTimer = setTimeout(() => context.suspend().catch(() => {}), 200);
      }
      return;
    }

    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    if (!context) {
      context = new AudioContext();
      output = context.createGain();
      output.gain.value = 0.55;
      output.connect(context.destination);
    }
    if (context.state !== 'running') context.resume().catch(() => {});
    if (scheduler !== undefined) return;
    nextBeat = context.currentTime + 0.045;
    schedule();
    scheduler = setInterval(schedule, 50);
  }

  function setEnabled(value) {
    enabled = Boolean(value);
    try {
      updatePlayback();
    } catch {
      // 音声を利用できなくてもシミュレーションは進められる。
    }
  }

  function setScene(next) {
    if (!Object.hasOwn(themes, next) || next === scene) return;
    scene = next;
    beat = 0;
    if (scheduler !== undefined) {
      releaseVoices();
      nextBeat = context.currentTime + 0.17;
    }
  }

  document.addEventListener('visibilitychange', () => setEnabled(enabled));
  return { setEnabled, setScene };
})();
