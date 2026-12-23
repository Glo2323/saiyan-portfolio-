// Transformation sound. The synthesiser below builds every sound from oscillators and noise with Web Audio. Where RECORDED
// names a sound file for a form, that recording takes the place of the synthesised burst; if the file is missing or
// still loading, the synthesised burst plays instead.
//
// Voices: a sub rumble, a pulsing "charge" roar that climbs with the build-up, electrical crackle, a layered burst at the
// moment of change, a continuous aura hum, and the planet's own low rumble when the ground is near. The charge-up button
// plays the Saiyan recording (HELD) for as long as it is held, following the energy gathered, and again when it is let go.
export const VOICE = {
  //      charge roar: start/end pitch, wave, pulse rate from/to, filter from/to | burst: sub pitch, length, brightness | hum: pitches, filter, pulse, level
  ssj:  { charge: { f: [70, 210], wave: 'sawtooth', beat: [5, 13], cut: [260, 2100], air: 0.55, shimmer: 0 }, burst: { sub: 105, len: 1.7, bright: 5200, hits: 1 }, hum: { f: [98, 147], cut: 620, beat: 6.5, level: 0.5, air: 0.5 }, crackle: 0, room: 0.3 },
  ssj2: { charge: { f: [82, 260], wave: 'sawtooth', beat: [7, 19], cut: [340, 3000], air: 0.6, shimmer: 0 }, burst: { sub: 118, len: 1.8, bright: 7000, hits: 2 }, hum: { f: [110, 165], cut: 820, beat: 10, level: 0.5, air: 0.6 }, crackle: 1, room: 0.32 },
  ssj3: { charge: { f: [46, 230], wave: 'sawtooth', beat: [4, 22], cut: [200, 2600], air: 0.85, shimmer: 0 }, burst: { sub: 82, len: 3, bright: 6200, hits: 3 }, hum: { f: [65, 98, 131], cut: 700, beat: 8, level: 0.62, air: 0.7 }, crackle: 0.4, room: 0.5 },
  god:  { charge: { f: [110, 220], wave: 'triangle', beat: [1.6, 4], cut: [420, 1700], air: 0.5, shimmer: 0.35 }, burst: { sub: 92, len: 2.4, bright: 2400, hits: 1 }, hum: { f: [110, 165, 220], cut: 520, beat: 1.4, level: 0.42, air: 0.45 }, crackle: 0, room: 0.6 },
  blue: { charge: { f: [98, 392], wave: 'triangle', beat: [4, 16], cut: [380, 4200], air: 0.5, shimmer: 0.7 }, burst: { sub: 128, len: 2.3, bright: 8200, hits: 2 }, hum: { f: [147, 220, 294], cut: 1100, beat: 4.5, level: 0.4, air: 0.4 }, crackle: 0, room: 0.5, hush: true },
  ui:   { charge: { f: [220, 330], wave: 'sine', beat: [0.7, 1.4], cut: [600, 2600], air: 0.3, shimmer: 1 }, burst: { sub: 62, len: 4, bright: 3400, hits: 1, bell: [523.3, 784, 1174.7, 1568] }, hum: { f: [131, 196, 294, 392], cut: 900, beat: 0.35, level: 0.32, air: 0.28 }, crackle: 0, room: 0.85, hush: true },
};

// Recordings per form. hit: seconds into the file where the change happens, what comes before it plays during the
// build-up; gain matches loudness between files; rest: level of the long tail once the aura hum has taken over.
const saiyan = { file: 'saiyan.mp3', hit: 0.08, gain: 0.85, rest: 0.55 };
const divine = { file: 'saiyan-god.mp3', hit: 0.805, gain: 2.2, rest: 1 };
const instinct = { file: 'ultra-instinct.mp3', hit: 1.395, gain: 2, rest: 1 };
export const RECORDED = { ssj: saiyan, ssj2: saiyan, ssj3: saiyan, god: divine, blue: divine, ui: instinct };

// The charge-up button uses the Saiyan recording in every form: its burst lights the aura, then the steady roar after it
// repeats while the button is held. loop: the seconds that repeat; blend: how long the end melts into the start.
export const HELD = { ...saiyan, loop: [1.9, 5.6], blend: 0.35 };
// The same button without the recording, in the base form, which has no voice of its own.
const HAND = { charge: { f: [62, 185], wave: 'sawtooth', beat: [4, 12], cut: [240, 1900], air: 0.6, shimmer: 0 }, burst: { sub: 98, len: 1.5, bright: 4600 }, room: 0.35, crackle: 0.3 };

let noiseCache = null;
function noiseBuffer(ctx) {
  if (noiseCache && noiseCache.rate === ctx.sampleRate) return noiseCache.buffer;
  const n = ctx.sampleRate * 2, buffer = ctx.createBuffer(1, n, ctx.sampleRate), d = buffer.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  noiseCache = { rate: ctx.sampleRate, buffer };
  return buffer;
}

// A copy of a recording whose loop has no seam: just before it jumps back it has already faded into what comes next.
function endless(ctx, buffer, { loop: [from, to], blend }) {
  const rate = buffer.sampleRate, a = Math.round(from * rate), b = Math.min(Math.round(to * rate), buffer.length), n = Math.round(blend * rate);
  const copy = ctx.createBuffer(buffer.numberOfChannels, b, rate);
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    const s = buffer.getChannelData(c), d = copy.getChannelData(c);
    d.set(s.subarray(0, b));
    for (let i = 0; i < n; i++) { const k = (i / n) * Math.PI * 0.5; d[b - n + i] = s[b - n + i] * Math.cos(k) + s[a - n + i] * Math.sin(k); }
  }
  return copy;
}

// Builds the sounds in any audio context, so they can be rendered offline and measured as well as played.
export function createSynth(ctx, out) {
  const comp = ctx.createDynamicsCompressor();
  Object.entries({ threshold: -9, knee: 9, ratio: 5, attack: 0.004, release: 0.22 }).forEach(([k, val]) => { comp[k].value = val; });
  const trim = ctx.createGain(); trim.gain.value = 0.6;
  comp.connect(trim).connect(out);
  const dry = ctx.createGain(); dry.connect(comp);
  // room: a decaying noise tail
  const len = Math.floor(ctx.sampleRate * 2.6), ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let low = 0; for (let i = 0; i < len; i++) { low += ((Math.random() * 2 - 1) - low) * 0.35; d[i] = low * Math.pow(1 - i / len, 3.2); } }
  const verb = ctx.createConvolver(); verb.buffer = ir;
  const wet = ctx.createGain(); wet.gain.value = 0.9;
  verb.connect(wet).connect(comp);

  const gain = (g, to) => { const n = ctx.createGain(); n.gain.value = g; n.connect(to); return n; };
  const filter = (type, f, qv, to) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = qv; n.connect(to); return n; };
  const osc = (type, f, to, t0, t1) => { const n = ctx.createOscillator(); n.type = type; n.frequency.value = f; n.connect(to); n.start(t0); if (t1) n.stop(t1); return n; };
  const noise = (to, t0, t1, rate = 1) => { const n = ctx.createBufferSource(); n.buffer = noiseBuffer(ctx); n.loop = true; n.playbackRate.value = rate; n.connect(to); n.start(t0, Math.random() * 1.5); if (t1) n.stop(t1); return n; };
  const EPS = 0.0001;

  function crackle(to, t0, t1, amount, from = 0.3) {
    for (let t = t0; t < t1; t += (0.03 + Math.random() * 0.16) / amount) {
      const k = from + (1 - from) * ((t - t0) / (t1 - t0)), g = gain(0, to), f = filter('bandpass', 2200 + Math.random() * 5200, 1.6, g), d = 0.012 + Math.random() * 0.05;
      g.gain.setValueAtTime(0.5 * k * amount * (0.4 + Math.random() * 0.6), t); g.gain.exponentialRampToValueAtTime(EPS, t + d);
      noise(f, t, t + d + 0.01, 1.4);
      if (Math.random() < 0.4) { const z = gain(0, to); z.gain.setValueAtTime(0.09 * k * amount, t); z.gain.exponentialRampToValueAtTime(EPS, t + d * 1.6); const o = osc('sawtooth', 90 + Math.random() * 70, z, t, t + d * 1.7); o.frequency.exponentialRampToValueAtTime(50, t + d * 1.6); }
    }
  }

  // the ground answering the blast
  function rumble(to, t, ground, tier) {
    if (ground <= 0.05) return;
    const g = gain(0, to), f = filter('lowpass', 150, 0.9, g);
    noise(f, t, t + 3.4, 0.45);
    g.gain.setValueAtTime(1.7 * ground * (0.4 + tier), t + 0.05); g.gain.exponentialRampToValueAtTime(EPS, t + 1.6 + tier * 1.7); f.frequency.exponentialRampToValueAtTime(60, t + 3);
  }

  return {
    // Rises for `dur` seconds and peaks exactly when the form changes. Returns a handle that can fade it out early.
    charge(id, t, dur, { ground = 0, tier = 0.5 } = {}) {
      const V = VOICE[id], C = V.charge, bus = gain(0.62, dry), send = gain(V.room * 0.5, verb), end = t + dur, stop = end + 0.35, peak = V.hush ? end - 0.42 : end;
      bus.connect(send);
      bus.gain.setValueAtTime(0.62, end - 0.12); bus.gain.linearRampToValueAtTime(0.16, end - 0.015); // the held breath before the blast
      // tone: three detuned voices through an opening filter, pulsed by a quickening beat
      const amp = gain(0, bus), beat = gain(0.62, amp), cut = filter('lowpass', C.cut[0], 3.2, beat);
      amp.gain.setValueAtTime(EPS, t); amp.gain.exponentialRampToValueAtTime(0.09, t + Math.min(0.5, dur * 0.3)); amp.gain.exponentialRampToValueAtTime(0.34, peak); amp.gain.exponentialRampToValueAtTime(V.hush ? 0.012 : 0.2, end); amp.gain.exponentialRampToValueAtTime(EPS, stop);
      cut.frequency.setValueAtTime(C.cut[0], t); cut.frequency.exponentialRampToValueAtTime(C.cut[1], peak);
      const depth = gain(0.38, beat.gain), lfo = osc('sine', C.beat[0], depth, t, stop); lfo.frequency.setValueAtTime(C.beat[0], t); lfo.frequency.exponentialRampToValueAtTime(C.beat[1], peak);
      for (const [mul, det] of [[1, -9], [1.005, 8], [0.5, 0]]) { const o = osc(C.wave, C.f[0] * mul, cut, t, stop); o.detune.value = det; o.frequency.setValueAtTime(C.f[0] * mul, t); o.frequency.exponentialRampToValueAtTime(C.f[1] * mul, peak); }
      // rushing air on the same beat
      const air = gain(0, beat), band = filter('bandpass', 380, 0.9, air); noise(band, t, stop);
      air.gain.setValueAtTime(EPS, t); air.gain.exponentialRampToValueAtTime(C.air, peak); band.frequency.setValueAtTime(320, t); band.frequency.exponentialRampToValueAtTime(1500 + C.cut[1] * 0.4, peak);
      // deep bass, stronger with the ground close
      const low = gain(0, bus); low.gain.setValueAtTime(EPS, t); low.gain.exponentialRampToValueAtTime(0.3 + tier * 0.3, peak); low.gain.exponentialRampToValueAtTime(EPS, stop);
      osc('sine', 38, low, t, stop).frequency.linearRampToValueAtTime(54, end);
      if (ground > 0.05) { const g = gain(0, bus), f = filter('lowpass', 110, 1.2, g); noise(f, t, stop + 0.6, 0.5); g.gain.setValueAtTime(EPS, t); g.gain.exponentialRampToValueAtTime(1.5 * ground * (0.4 + tier), end); g.gain.exponentialRampToValueAtTime(EPS, stop + 0.6); }
      // glassy overtones for the divine forms
      if (C.shimmer) [3, 4, 6, 8].forEach((h, i) => { const g = gain(0, bus), o = osc('sine', C.f[0] * h, g, t, stop); o.frequency.exponentialRampToValueAtTime(C.f[1] * h, peak); g.gain.setValueAtTime(EPS, t + dur * 0.12 * i); g.gain.exponentialRampToValueAtTime((0.05 * C.shimmer) / (1 + i * 0.5), peak); g.gain.exponentialRampToValueAtTime(EPS, end + 0.1); });
      if (V.crackle) crackle(bus, t + dur * 0.35, end, V.crackle);
      if (V.hush) { const g = gain(0, bus), f = filter('bandpass', 900, 0.8, g); noise(f, peak - 0.1, end + 0.05); g.gain.setValueAtTime(EPS, peak - 0.1); g.gain.exponentialRampToValueAtTime(0.75, end); g.gain.linearRampToValueAtTime(0, end + 0.04); f.frequency.setValueAtTime(400, peak); f.frequency.exponentialRampToValueAtTime(5200, end); } // breath drawn in
      return { bus, end: stop + 0.6 };
    },

    // The quiet part of a recording before its hit, ending at `t`.
    lead(id, buffer, t) {
      const R = RECORDED[id], bus = gain(1, dry), from = Math.max(0, R.hit - Math.max(0, t - ctx.currentTime)), n = ctx.createBufferSource();
      n.buffer = buffer; n.connect(gain(R.gain, bus)); n.start(t - (R.hit - from), from, R.hit - from);
      return { bus, nodes: [n] };
    },
    // The recording from its hit on, over the form's own electricity and the shaking ground.
    recorded(id, buffer, t, { ground = 0, tier = 0.5 } = {}) {
      const V = VOICE[id], R = RECORDED[id], bus = gain(1, dry), g = gain(R.gain, bus), n = ctx.createBufferSource(), long = buffer.duration - R.hit;
      g.gain.setValueAtTime(R.gain, t + 1.2); g.gain.linearRampToValueAtTime(R.gain * R.rest, t + 2.6);
      g.gain.setValueAtTime(R.gain * R.rest, t + Math.max(2.6, long - 1.4)); g.gain.linearRampToValueAtTime(0, t + Math.max(2.7, long));
      n.buffer = buffer; n.connect(g); n.start(t, R.hit);
      if (V.crackle) crackle(bus, t + 0.12, t + 1.5, V.crackle * 0.8, 0.9);
      rumble(bus, t, ground * 0.7, tier);
      return { bus, nodes: [n] };
    },

    burst(id, t, { ground = 0, tier = 0.5 } = {}) {
      const V = VOICE[id], B = V.burst, bus = gain(1.7, dry), send = gain(V.room, verb); bus.connect(send);
      for (let h = 0; h < B.hits; h++) this.boom(t + h * 0.42, h ? 0.55 : 1, B, bus);
      if (B.bell) B.bell.forEach((f, i) => { const g = gain(0, bus), at = t + 0.05 + i * 0.09; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(0.13 / (1 + i * 0.4), at + 0.02); g.gain.exponentialRampToValueAtTime(EPS, at + 3.4 - i * 0.4); osc('sine', f, g, at, at + 3.5); osc('sine', f * 2.003, gain(0.25, g), at, at + 3.5); });
      if (id === 'god' || id === 'ui' || id === 'blue') VOICE[id].hum.f.forEach((f, i) => { const g = gain(0, bus); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.1, t + 0.25); g.gain.exponentialRampToValueAtTime(EPS, t + B.len); const c = filter('lowpass', 1500, 0.7, g); osc('triangle', f * 2, c, t, t + B.len).detune.value = i * 5 - 6; });
      if (V.crackle) crackle(bus, t + 0.12, t + 1.5, V.crackle * 0.8, 0.9);
      rumble(bus, t, ground, tier);
      return { bus, end: t + 5 };
    },
    boom(t, k, B, to = dry) {
      const g = gain(0, to); g.gain.setValueAtTime(0.95 * k, t); g.gain.exponentialRampToValueAtTime(EPS, t + B.len * 0.75);
      const o = osc('sine', B.sub * 1.9, g, t, t + B.len); o.frequency.setValueAtTime(B.sub * 1.9, t); o.frequency.exponentialRampToValueAtTime(30, t + 0.55);
      const n = gain(0, to), f = filter('lowpass', B.bright, 0.8, n); noise(f, t, t + B.len + 0.1);
      n.gain.setValueAtTime(0.85 * k, t); n.gain.exponentialRampToValueAtTime(0.2 * k, t + 0.28); n.gain.exponentialRampToValueAtTime(EPS, t + B.len); f.frequency.setValueAtTime(B.bright, t); f.frequency.exponentialRampToValueAtTime(170, t + B.len * 0.85);
      const c = gain(0, to), hp = filter('highpass', 2500, 0.7, c); noise(hp, t, t + 0.09); c.gain.setValueAtTime(0.4 * k, t); c.gain.exponentialRampToValueAtTime(EPS, t + 0.08);
    },
    // Continuous aura: soft tones and filtered air, breathing at the form's own rate.
    hum(id, t) {
      const V = VOICE[id], H = V.hum, bus = gain(0, dry), beat = gain(0.7, bus), cut = filter('lowpass', H.cut, 0.8, beat), nodes = [];
      bus.gain.setValueAtTime(0, t); bus.gain.linearRampToValueAtTime(H.level * 0.2, t + 1.8);
      nodes.push(osc('sine', H.beat, gain(0.26, beat.gain), t));
      H.f.forEach((f, i) => { for (const d of [-5, 6]) { const o = osc(id === 'ui' || id === 'god' ? 'sine' : 'triangle', f, gain(0.34 / (1 + i * 0.6), cut), t); o.detune.value = d; nodes.push(o); } });
      const air = filter('bandpass', H.cut * 1.4, 0.7, gain(H.air, beat)); nodes.push(noise(air, t));
      nodes.push(osc('sine', H.beat * 0.37, gain(H.cut * 0.5, air.frequency), t));
      return { bus, nodes, level: H.level * 0.2 };
    },
    // Holding the charge-up button: the recording's burst, then its roar without end. set(level) moves it between quiet and
    // full, 0..1: louder, brighter and a little higher.
    roar(id, buffer, t, { ground = 0, tier = 0.5 } = {}) {
      const V = VOICE[id] || HAND, bus = gain(1, dry), nodes = [], moves = [];
      const lift = (param, from, to) => { param.setValueAtTime(from, t); moves.push([param, from, to]); };
      const swell = gain(0, bus), cut = filter('lowpass', 3200, 0.5, swell), light = gain(0.3, cut), n = ctx.createBufferSource();
      n.buffer = buffer; n.loop = true; n.loopStart = HELD.loop[0]; n.loopEnd = buffer.duration;
      n.connect(light); n.start(t, HELD.hit); nodes.push(n);
      light.gain.setValueAtTime(0.3, t + 0.9); light.gain.linearRampToValueAtTime(1, t + 2); // the burst is far louder than the roar
      lift(swell.gain, HELD.gain, HELD.gain * 4); lift(cut.frequency, 3200, 12000); lift(n.playbackRate, 0.94, 1.12);
      if (ground > 0.05) { const g = gain(0, bus), f = filter('lowpass', 110, 1.2, g); lift(g.gain, 0.02, 1.1 * ground * (0.4 + tier)); nodes.push(noise(f, t, 0, 0.5)); }
      return { bus, nodes, crackle: V.crackle, set(k, at) { for (const [param, a, b] of moves) param.setTargetAtTime(a + (b - a) * k, at, 0.07); } };
    },
    // Letting go: the recording's burst, a little deeper, as strong as what was gathered.
    blast(id, buffer, t, k, { ground = 0, tier = 0.5 } = {}) {
      const V = VOICE[id] || HAND, bus = gain(1, dry), g = gain(0, bus), n = ctx.createBufferSource(), full = HELD.gain * (0.4 + k * 0.8), end = t + 1.1 + k * 1.3;
      g.connect(gain((V.room || 0.3) * 0.6, verb));
      g.gain.setValueAtTime(full, t); g.gain.setValueAtTime(full, t + 0.35 + k * 0.35); g.gain.linearRampToValueAtTime(0, end);
      n.buffer = buffer; n.playbackRate.value = 0.9; n.connect(g); n.start(t, HELD.hit); n.stop(end);
      if (V.crackle && k > 0.6) crackle(bus, t + 0.1, t + 0.9, V.crackle * 0.6, 0.8);
      rumble(bus, t, ground * k, tier);
      return { bus, end: t + 5 };
    },
    // The same two, built from oscillators and noise, for when there is no recording.
    hold(id, t, { ground = 0, tier = 0.5 } = {}) {
      const V = VOICE[id] || HAND, C = V.charge, bus = gain(0, dry), nodes = [], moves = [];
      bus.connect(gain((V.room || 0.3) * 0.5, verb));
      const lift = (param, from, to) => { param.setValueAtTime(from, t); moves.push([param, from, to]); };
      const beat = gain(0.62, bus), cut = filter('lowpass', C.cut[0], 3, beat), lfo = osc('sine', C.beat[0], gain(0.36, beat.gain), t);
      nodes.push(lfo); lift(lfo.frequency, C.beat[0], C.beat[1]); lift(cut.frequency, C.cut[0], C.cut[1]);
      const tone = gain(0, cut); lift(tone.gain, 0.07, 0.24);
      for (const [mul, det] of [[1, -9], [1.005, 8], [0.5, 0]]) { const o = osc(C.wave, C.f[0] * mul, tone, t); o.detune.value = det; lift(o.frequency, C.f[0] * mul, C.f[1] * mul); nodes.push(o); }
      const air = gain(0, beat), band = filter('bandpass', 320, 0.9, air); lift(air.gain, 0.03, C.air * 0.85); lift(band.frequency, 320, 1300 + C.cut[1] * 0.35); nodes.push(noise(band, t));
      const low = gain(0, bus), sub = osc('sine', 38, low, t); lift(low.gain, 0.08, 0.26 + tier * 0.24); lift(sub.frequency, 38, 52); nodes.push(sub);
      if (ground > 0.05) { const g = gain(0, bus), f = filter('lowpass', 110, 1.2, g); lift(g.gain, 0.02, 1.1 * ground * (0.4 + tier)); nodes.push(noise(f, t, 0, 0.5)); }
      if (C.shimmer) [3, 4, 6].forEach((h, i) => { const g = gain(0, bus), o = osc('sine', C.f[0] * h, g, t); lift(o.frequency, C.f[0] * h, C.f[1] * h); lift(g.gain, 0.0005, (C.shimmer * 0.05) / (1 + i * 0.5)); nodes.push(o); });
      bus.gain.setValueAtTime(0, t); bus.gain.linearRampToValueAtTime(0.62, t + 0.18);
      return { bus, nodes, crackle: V.crackle, set(k, at) { for (const [param, a, b] of moves) param.setTargetAtTime(a + (b - a) * k, at, 0.07); } };
    },
    unleash(id, t, k, { ground = 0, tier = 0.5 } = {}) {
      const V = VOICE[id] || HAND, bus = gain(0.5 + k * 0.9, dry); bus.connect(gain(V.room || 0.3, verb));
      this.boom(t, 0.4 + k * 0.6, { ...V.burst, len: V.burst.len * (0.55 + k * 0.45), bright: V.burst.bright * (0.5 + k * 0.5) }, bus);
      if (V.crackle && k > 0.6) crackle(bus, t + 0.1, t + 0.9, V.crackle * 0.6, 0.8);
      rumble(bus, t, ground * k, tier);
      return { bus, end: t + 5 };
    },
    powerDown(t) {
      const g = gain(0, dry); g.connect(gain(0.3, verb)); g.gain.setValueAtTime(EPS, t); g.gain.exponentialRampToValueAtTime(0.3, t + 0.08); g.gain.exponentialRampToValueAtTime(EPS, t + 0.95);
      const f = filter('lowpass', 1600, 1, g); f.frequency.setValueAtTime(1800, t); f.frequency.exponentialRampToValueAtTime(120, t + 0.9); noise(f, t, t + 1);
      const o = osc('triangle', 220, g, t, t + 1); o.frequency.setValueAtTime(230, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.9);
    },
    crackleOnce(t, amount) { crackle(dry, t, t + 0.25, amount, 0.5); },
  };
}

// Live playback: starts on the visitor's own click, follows the settings, and goes quiet in a hidden tab.
export function createAudio(settings) {
  let ctx = null, master = null, synth = null, rise = null, lead = null, held = null, shot = null, aura = null, zap = 0, step = 0, wantHum = 'base';
  const level = () => (settings.sound ? settings.volume : 0);
  function ready() {
    if (!settings.sound) return false;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      try { ctx = new AC(); } catch (_) { return false; }
      master = ctx.createGain(); master.gain.value = level(); master.connect(ctx.destination);
      synth = createSynth(ctx, master);
      document.addEventListener('visibilitychange', () => { if (document.hidden) ctx.suspend(); else if (settings.sound) ctx.resume(); });
    }
    if (ctx.state === 'suspended' && !document.hidden) ctx.resume();
    return true;
  }
  const now = () => ctx.currentTime + 0.012;
  // Recordings are fetched the first time a form that uses them starts to build, and kept. The charge-up button answers at
  // once, so its recording is fetched ahead by prepare(), before a click has allowed any sound; an offline context decodes it.
  const files = new Map(); // name -> { buffer, ready }
  function recording(R) {
    if (!R) return null;
    if (!files.has(R.file)) {
      const f = { buffer: null };
      f.ready = fetch(new URL(`../assets/audio/${R.file}`, import.meta.url)).then((r) => (r.ok ? r.arrayBuffer() : null)).then((b) => b && (ctx || new OfflineAudioContext(2, 1, 48000)).decodeAudioData(b)).then((b) => { f.buffer = b; }).catch(() => { files.delete(R.file); });
      files.set(R.file, f);
    }
    return files.get(R.file);
  }
  // Fade a voice out, then unplug it so nothing keeps running.
  function drop(voice, time) {
    if (!voice) return;
    const t = ctx.currentTime, g = voice.bus.gain;
    g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + time);
    window.setTimeout(() => { if (voice.nodes) for (const n of voice.nodes) try { n.stop(); } catch (_) {} voice.bus.disconnect(); }, time * 1000 + 120);
  }
  function quiet(time) { drop(rise, time); drop(lead, time); drop(held, time); rise = lead = held = null; } // whatever is building up
  const api = {
    get context() { return ctx; },
    prepare() { if (settings.sound) recording(HELD); },
    charge(id, dur, env) {
      if (!ready()) return;
      quiet(0.1); drop(shot, 0.6); shot = null;
      if (aura) aura.bus.gain.linearRampToValueAtTime(aura.level * 0.4, now() + 0.4);
      const at = now() + Math.max(dur, 0.1), mine = rise = synth.charge(id, now(), Math.max(dur, 0.1), env), rec = recording(RECORDED[id]);
      if (rec) rec.ready.then(() => { if (rec.buffer && rise === mine && at - ctx.currentTime > 0.05) lead = synth.lead(id, rec.buffer, at); });
    },
    burst(id, env) {
      if (!ready()) return;
      quiet(0.3); drop(shot, 0.3);
      const rec = recording(RECORDED[id]), b = shot = rec && rec.buffer ? synth.recorded(id, rec.buffer, now(), env) : synth.burst(id, now(), env);
      window.setTimeout(() => b.bus.disconnect(), 6500);
    },
    // the charge-up button: held, building, let go (k: how much had been gathered, 0 for a quiet end)
    gather(id, env) {
      if (!ready()) return;
      quiet(0.1);
      if (aura) aura.bus.gain.setTargetAtTime(aura.level * 0.5, now(), 0.12);
      const rec = recording(HELD), begin = () => {
        if (rec.buffer && !rec.endless) rec.endless = endless(ctx, rec.buffer, HELD);
        held = rec.buffer ? synth.roar(id, rec.endless, now(), env) : synth.hold(id, now(), env);
        held.id = id; held.rec = rec.buffer; step = 0;
      };
      if (rec.buffer) { begin(); return; }
      const mine = held = { id, bus: ctx.createGain(), set() {} }; // still loading: give it a moment before synthesising
      Promise.race([rec.ready, new Promise((r) => { window.setTimeout(r, 250); })]).then(() => { if (held === mine) begin(); });
    },
    strength(k) {
      if (!held || ctx.currentTime < step) return;
      const t = now(), c = held.crackle || 0;
      held.set(k, t); step = t + 0.05;
      if (c && k > 0.55 && Math.random() < 0.1 * k) synth.crackleOnce(t, c * 0.5 * k);
    },
    letGo(k, env) {
      if (!held) return;
      const { id, rec } = held;
      quiet(k ? 0.12 : 0.3);
      if (aura) aura.bus.gain.setTargetAtTime(aura.level, now(), 0.5);
      if (!k || !ready()) return;
      drop(shot, 0.4);
      const b = shot = rec ? synth.blast(id, rec, now(), k, env) : synth.unleash(id, now(), k, env);
      window.setTimeout(() => b.bus.disconnect(), 6500);
    },
    pulse() { if (ready()) synth.boom(now(), 0.32, { sub: 90, len: 0.8, bright: 2200 }); },
    cancel() { if (!ctx) return; quiet(0.35); if (aura) aura.bus.gain.linearRampToValueAtTime(aura.level, now() + 0.6); },
    powerDown() { if (!ready()) return; quiet(0.1); drop(shot, 0.4); shot = null; synth.powerDown(now()); },
    hum(id) {
      wantHum = id;
      if (aura) { drop(aura, 0.8); aura = null; }
      if (VOICE[id] && ready()) aura = synth.hum(id, now() + 0.35);
    },
    // the electrical forms spark now and then
    follow() {
      if (!aura || !ctx || ctx.state !== 'running') return;
      const t = ctx.currentTime;
      if (t > zap) { const c = VOICE[wantHum] ? VOICE[wantHum].crackle : 0; if (c && zap) synth.crackleOnce(now(), c * 0.35); zap = t + 0.8 + Math.random() * 2.4; }
    },
    // settings changed
    refresh() {
      if (ctx) master.gain.setTargetAtTime(level(), ctx.currentTime, 0.05);
      if (!settings.sound) { if (ctx) { quiet(0.1); drop(shot, 0.1); drop(aura, 0.1); shot = aura = null; window.setTimeout(() => { if (!settings.sound) ctx.suspend(); }, 300); } }
      else { api.prepare(); if (!aura && VOICE[wantHum]) api.hum(wantHum); }
    },
  };
  return api;
}
