// Sounds. Short recordings come from sounds.json (all CC0: Kenney, OpenGameArt and the SFX Kit by Wyzowl; the crowd's shout is made by us), the bus, the horn, the whistle and the rolling wheels are made here.
// Nothing is loaded or played before the first touch: browsers do not allow it, and nobody pays for sounds they turned off.
const Snd = (() => {
  const V = document.getElementById('ver').dataset.v; let ctx = null, main = null, off = false, ear = { x: 0, y: 0, a: 0 }, want = false; const bank = {}, loops = {}, last = {}; try { off = localStorage.getItem('sau-mute') === '1'; } catch {}
  const live = () => ctx && !off && ctx.state === 'running' && !document.hidden;
  const start = async () => {
    if (off || !want) return; if (ctx) { if (ctx.state !== 'running') ctx.resume().catch(() => {}); return; } const K = window.AudioContext || window.webkitAudioContext; if (!K) return;
    ctx = new K(); main = ctx.createDynamicsCompressor(); const g = ctx.createGain(); g.gain.value = 0.8; main.connect(g); g.connect(ctx.destination); ctx.resume().catch(() => {});
    try { const d = await (await fetch('sounds.json?v=' + V)).json(); for (const k in d) { const b = Uint8Array.from(atob(d[k]), c => c.charCodeAt(0)).buffer; ctx.decodeAudioData(b, q => { bank[k] = q; }, () => {}); } } catch {}
  };
  for (const e of ['pointerup', 'keydown', 'touchend']) addEventListener(e, () => { want = true; start(); }, true);
  document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend().catch(() => {}) : off || ctx.resume().catch(() => {}); });
  // how loud and from which side something at x, y is heard; reach = metres at which it has almost gone
  const place = (x, y, reach, least) => { if (x == null) return [1, 0]; const dx = x - ear.x, dy = y - ear.y, d = Math.hypot(dx, dy), v = Math.max(least || 0, d > reach * 1.6 ? 0 : 1 / (1 + (d / (reach * 0.22)) ** 2)); return [v, d < 1 ? 0 : -Math.sin(Math.atan2(dy, dx) - ear.a) * 0.7 * Math.min(1, d / 8)]; };
  const out = (v, pan) => { const g = ctx.createGain(); g.gain.value = v; if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(main); g.pan = p; } else g.connect(main); return g; };
  const play = (name, o = {}) => {
    if (!live()) return; const n = name === 'punch' ? 'punch' + (1 + Math.floor(Math.random() * 3)) : name, b = bank[n], t = ctx.currentTime; if (!b || t - (last[name] ?? -9) < (o.gap || 0.05)) return; const [v, p] = place(o.x, o.y, o.reach || 40, o.least); if (v < 0.01) return; last[name] = t;
    const s = ctx.createBufferSource(); s.buffer = b; s.playbackRate.value = (o.rate || 1) * (o.same ? 1 : 0.95 + Math.random() * 0.1); s.connect(out(v * (o.vol ?? 1), p)); s.start();
  };
  // two notes of an air horn; beats = [start, length] in seconds
  const horn = (o = {}) => {
    if (!live()) return; const [v, p] = place(o.x, o.y, o.reach || 260, o.least), t = ctx.currentTime + 0.02; if (v < 0.01 || t - (last.horn ?? -9) < 1.2) return; last.horn = t; const f = ctx.createBiquadFilter(), g = out(v * (o.vol ?? 1), p); f.type = 'lowpass'; f.frequency.value = o.pitch ? 3600 : 2300; f.Q.value = 1.2; f.connect(g);
    for (const [a, l] of o.beats || [[0, 0.28], [0.4, 0.85]]) for (const [hz, w] of [[311, 0.34], [370, 0.3], [466, 0.18]].map(([h, w]) => [h * (o.pitch || 1), w])) for (const k of [-3, 4]) { const s = ctx.createOscillator(), e = ctx.createGain(); s.type = 'sawtooth'; s.frequency.setValueAtTime(hz * 0.94, t + a); s.frequency.linearRampToValueAtTime(hz, t + a + 0.05); s.detune.value = k; e.gain.setValueAtTime(0, t + a); e.gain.linearRampToValueAtTime(w / 2, t + a + 0.03); e.gain.setValueAtTime(w / 2, t + a + l); e.gain.linearRampToValueAtTime(0, t + a + l + 0.09); s.connect(e); e.connect(f); s.start(t + a); s.stop(t + a + l + 0.1); }
  };
  const whistle = (l = 0.35) => { if (!live()) return; const t = ctx.currentTime, g = out(0.16, 0), e = ctx.createGain(), w = ctx.createOscillator(), d = ctx.createGain(); e.connect(g); w.frequency.value = 38; d.gain.value = 110; w.connect(d); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(1, t + 0.02); e.gain.setValueAtTime(1, t + l); e.gain.linearRampToValueAtTime(0, t + l + 0.06); for (const f of [2780, 2960]) { const s = ctx.createOscillator(); s.type = 'triangle'; s.frequency.value = f; d.connect(s.frequency); s.connect(e); s.start(t); s.stop(t + l + 0.1); } w.start(t); w.stop(t + l + 0.1); };
  // birds, whistled here: sparrow, magpie robin, a trill, koel, dove; now and then the recording. Notes are [start, length, from, to] in seconds and hertz
  const R = (a, b) => a + Math.random() * (b - a), SONG = [
    () => { const n = [], h = R(3700, 4600); for (let i = 0, t = 0, k = 2 + R(0, 5); i < k; i++, t += R(0.11, 0.24)) n.push([t, R(0.045, 0.07), h * 1.25, h * 0.85]); return [n, 0.16]; },
    () => { const n = []; for (let i = 0, t = 0, k = 4 + R(0, 4); i < k; i++) { const l = R(0.08, 0.2), h = R(2100, 3700); n.push([t, l, h, h * R(0.82, 1.22)]); t += l + R(0.03, 0.09); } return [n, 0.15]; },
    () => { const h = R(3900, 5200), k = Math.round(R(8, 16)); return [Array.from({ length: k }, (_, i) => [i * 0.062, 0.036, h * (1 - i * 0.008), h * 1.12]), 0.1]; },
    () => { const n = [], h = R(820, 900); for (let i = 0, k = 2 + Math.round(R(0, 2)); i < k; i++) n.push([i * 0.78, 0.14, h, h * 1.05], [i * 0.78 + 0.17, 0.34, h * (1.2 + i * 0.05), h * (1.52 + i * 0.05)]); return [n, 0.15]; },
    () => { const h = R(470, 540); return [[[0, 0.16, h, h * 1.1], [0.24, 0.34, h * 1.12, h], [0.7, 0.2, h, h * 0.97], [1.02, 0.2, h, h * 0.96]], 0.2]; }];
  const bird = o => {
    if (!live()) return; const r = Math.random(), t0 = ctx.currentTime; if (r < 0.07) return play('bird', { ...o, gap: 9, vol: 0.5 * o.vol, reach: 90 }); const [v, p] = place(o.x, o.y, 90), [notes, loud] = SONG[r < 0.42 ? 0 : r < 0.7 ? 1 : r < 0.84 ? 2 : r > 0.94 ? 4 : t0 - (last.koel ?? -99) > 16 ? (last.koel = t0, 3) : 0](), t = ctx.currentTime + 0.03, s = ctx.createOscillator(), e = ctx.createGain(), z = notes[notes.length - 1]; e.gain.value = 0; s.connect(e); e.connect(out(v * loud * o.vol, p));
    for (const [a, l, f, g] of notes) { s.frequency.setValueAtTime(f, t + a); s.frequency.exponentialRampToValueAtTime(g, t + a + l); e.gain.setValueAtTime(0, t + a); e.gain.linearRampToValueAtTime(1, t + a + l * 0.3); e.gain.linearRampToValueAtTime(0, t + a + l); } s.start(t); s.stop(t + z[0] + z[1] + 0.05);
  };
  // spoken Bangla lines, by name; while a line has no recording yet its stand-in is played, if it has one
  const say = (name, o = {}, instead) => { if (bank['v_' + name]) { if (api.spoken && live()) api.spoken(bank['v_' + name].duration); return play('v_' + name, { same: 1, gap: 1.5, ...o }); } if (instead === 'knock') for (const w of [0, 230]) setTimeout(() => play('ball', { ...o, rate: 1.7, same: 1, vol: 0.7 }), w); }; // the helper's two slaps on the side of the bus
  // endless noises, two seconds long and without a seam: a diesel engine and the rolling of a rickshaw
  const seam = (n, f) => { const b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); f(d, n); let m = 0; for (const v of d) m = Math.max(m, Math.abs(v)); for (let i = 0; i < n; i++) d[i] *= 0.9 / m; return b; };
  const hush = (d, n, k) => { let y = 0; const r = Float32Array.from({ length: n }, () => Math.random() * 2 - 1); for (let q = 0; q < 2; q++) for (let i = 0; i < n; i++) { y += (r[i] - y) * k; d[i] = y; } }; // soft noise that ends where it begins
  const make = {
    engine: () => seam(Math.round(ctx.sampleRate * 2), (d, n) => { hush(d, n, 0.06); const S = ctx.sampleRate; for (let i = 0; i < n; i++) { const t = i / n * 2, w = 2 * Math.PI * t; let v = 0; for (let h = 1; h < 9; h++) v += Math.sin(w * 29 * h + h * h * 1.7) / h ** 0.8; const knock = (t * 58) % 1; d[i] = v * 0.34 * (0.8 + 0.2 * Math.sin(w * 14.5)) + d[i] * (1.2 + 2.4 * Math.exp(-knock * 7)); } }),
    pass: () => seam(Math.round(ctx.sampleRate * 2), (d, n) => { hush(d, n, 0.22); for (let i = 0; i < n; i++) { const w = 2 * Math.PI * i / n * 2; d[i] = d[i] * 2.2 + 0.16 * (Math.sin(w * 62) + 0.6 * Math.sin(w * 124 + 1) + 0.35 * Math.sin(w * 186 + 2)); } }),
    roll: () => seam(Math.round(ctx.sampleRate * 2), (d, n) => { hush(d, n, 0.12); const S = ctx.sampleRate; for (let c = 0; c < 22; c++) { const at = Math.floor(c / 22 * n), hz = 1900 + (c % 3) * 260; for (let i = 0; i < S * 0.02; i++) d[(at + i) % n] += Math.sin(i / S * 2 * Math.PI * hz) * Math.exp(-i / S * 260) * (c % 2 ? 0.22 : 0.13); } })
  };
  // o = null silences it; otherwise rate, vol and where it is
  const loop = (name, o) => {
    let l = loops[name]; if (!live() || !o) { if (l && ctx) l.g.gain.setTargetAtTime(0, ctx.currentTime, 0.12); return; } const [v, p] = place(o.x, o.y, o.reach || 60);
    if (!l) { if (v * o.vol < 0.01) return; const s = ctx.createBufferSource(); s.buffer = make[name](); s.loop = true; const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = name === 'engine' ? 900 : 4200; const g = out(0, 0); s.connect(f); f.connect(g); s.start(); l = loops[name] = { s, g, f }; }
    const t = ctx.currentTime; l.g.gain.setTargetAtTime(v * o.vol, t, 0.08); l.s.playbackRate.setTargetAtTime(o.rate, t, 0.15); if (l.g.pan) l.g.pan.pan.setTargetAtTime(p, t, 0.1);
  };
  // a firework far up: a dull thump and its rumble, then sometimes a crackle
  let thud = null; const boom = o => {
    if (!live()) return; const [v, p] = place(o.x, o.y, 900, 0.3), t = ctx.currentTime, g = out(v * o.vol, p); if (!thud) { const n = Math.round(ctx.sampleRate * 1.5), d = (thud = ctx.createBuffer(1, n, ctx.sampleRate)).getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; }
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), e = ctx.createGain(); s.buffer = thud; s.playbackRate.value = R(0.8, 1.15); f.type = 'lowpass'; f.frequency.setValueAtTime(R(700, 1100), t); f.frequency.exponentialRampToValueAtTime(90, t + 0.7); e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(1.6, t + 0.012); e.gain.exponentialRampToValueAtTime(0.001, t + 1.2); s.connect(f); f.connect(e); e.connect(g); s.start(t); s.stop(t + 1.3);
    if (Math.random() < 0.35) for (let i = 0; i < 14; i++) { const c = ctx.createBufferSource(), k = ctx.createGain(), q = t + 0.5 + Math.random() * 0.9; c.buffer = thud; k.gain.setValueAtTime(0.16, q); k.gain.exponentialRampToValueAtTime(0.001, q + 0.03); c.connect(k); k.connect(g); c.start(q, Math.random()); c.stop(q + 0.04); }
  };
  const api = { spoken: null, boom, play, bird, say, horn, whistle, loop, bank, get off() { return off; }, get ctx() { return ctx; }, hear(x, y, a) { ear.x = x; ear.y = y; ear.a = a; }, mute(v) { off = v; try { localStorage.setItem('sau-mute', v ? '1' : ''); } catch {} if (v) { if (ctx) ctx.suspend().catch(() => {}); } else { want = true; start(); } } };
  return api;
})();
