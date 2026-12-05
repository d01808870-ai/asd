'use strict';
const AudioSys = (() => {
  let ctx = null;
  let master = null;
  let volume = 0.6;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = volume;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return true;
  }

  function setVolume(v) {
    volume = v;
    if (master) master.gain.value = v;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (!ensure()) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t + dur);
    g.gain.setValueAtTime(vol * volume, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  function noise(dur, vol, filterFreq) {
    if (!ensure()) return;
    const t = ctx.currentTime;
    const bufSize = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filt = ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.value = filterFreq || 800;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol * volume, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filt);
    filt.connect(g);
    g.connect(master);
    src.start(t);
  }

  const api = {
    setVolume,
    unlock: ensure,
    coin() { tone(880, 0.08, 'triangle', 0.5); setTimeout(() => tone(1320, 0.12, 'triangle', 0.5), 60); },
    click() { tone(600, 0.05, 'square', 0.15); },
    talk() { tone(320, 0.1, 'sine', 0.3, 260); },
    buy() { tone(520, 0.1, 'triangle', 0.4); setTimeout(() => tone(780, 0.1, 'triangle', 0.4), 80); setTimeout(() => tone(1040, 0.16, 'triangle', 0.4), 160); },
    deny() { tone(180, 0.2, 'sawtooth', 0.25, 120); },
    ach() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.4), i * 110)); },
    step() { noise(0.09, 0.12, 500); },
    jump() { tone(300, 0.15, 'sine', 0.25, 500); },
    door() { noise(0.5, 0.35, 300); tone(90, 0.5, 'sine', 0.3, 60); },
    ambient() {
      if (!ensure()) return;
      const t = ctx.currentTime;
      const bufSize = ctx.sampleRate * 2;
      const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < bufSize; i++) {
        const white = Math.random() * 2 - 1;
        last = 0.98 * last + 0.02 * white;
        data[i] = last * 3.5;
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const filt = ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.value = 400;
      const g = ctx.createGain();
      g.gain.value = 0.05 * volume;
      src.connect(filt);
      filt.connect(g);
      g.connect(master);
      src.start(t);
    }
  };
  return api;
})();
