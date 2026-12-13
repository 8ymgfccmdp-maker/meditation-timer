/*
 * End / start sounds, synthesised with the Web Audio API (no audio files needed,
 * works offline). Each voice is a set of inharmonic partials with long exponential
 * decays; slightly detuned pairs give the characteristic slow "beating" of a bowl.
 * Placeholder until real recordings are chosen (open decision in concept §11).
 */
(function () {
  'use strict';
  const MT = (window.MT = window.MT || {});

  // partials: [frequency ratio, amplitude, decay seconds]
  const VOICES = {
    bowl: { label: 'Klangschale', f: 262, beat: 1.3, gap: 5,
            partials: [[1, 1, 10], [2.71, 0.45, 7], [5.15, 0.2, 4], [8.43, 0.08, 2.5]] },
    gong: { label: 'Gong', f: 98, beat: 0.6, gap: 6, glide: true,
            partials: [[1, 1, 8], [1.52, 0.6, 6], [2.03, 0.45, 4.5], [2.74, 0.3, 3.2], [3.61, 0.2, 2.4], [4.9, 0.12, 1.6]] },
    bell: { label: 'Zimbel', f: 1046, beat: 2.2, gap: 3.5,
            partials: [[1, 1, 5], [2.0, 0.35, 3.5], [2.98, 0.22, 2.4], [4.16, 0.12, 1.6]] }
  };

  let ctx = null, master = null;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      const comp = ctx.createDynamicsCompressor();
      master.connect(comp).connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  /** Call from a user gesture – iOS only allows audio after one. */
  function unlock() {
    if (!ensure()) return;
    const buf = ctx.createBuffer(1, 1, 22050);
    const src = ctx.createBufferSource();
    src.buffer = buf; src.connect(ctx.destination); src.start(0);
  }

  function strike(v, when, vol) {
    const out = ctx.createGain();
    out.gain.value = vol * 0.22;
    out.connect(master);
    v.partials.forEach(([ratio, amp, decay]) => {
      [0, 1].forEach(k => {
        const o = ctx.createOscillator();
        o.type = 'sine';
        const f = v.f * ratio + (k ? v.beat * ratio * 0.5 : 0);
        if (v.glide) {
          o.frequency.setValueAtTime(f * 0.97, when);
          o.frequency.exponentialRampToValueAtTime(f, when + 1.8);
        } else {
          o.frequency.value = f;
        }
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, when);
        g.gain.exponentialRampToValueAtTime(amp * 0.5, when + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, when + decay);
        o.connect(g).connect(out);
        o.start(when);
        o.stop(when + decay + 0.1);
      });
    });
  }

  function play(type = 'bowl', strikes = 1, volume = 0.8) {
    if (!ensure()) return;
    const v = VOICES[type] || VOICES.bowl;
    const t0 = ctx.currentTime + 0.06;
    for (let i = 0; i < strikes; i++) strike(v, t0 + i * v.gap, volume);
  }

  MT.Sound = { VOICES, unlock, play };
})();
