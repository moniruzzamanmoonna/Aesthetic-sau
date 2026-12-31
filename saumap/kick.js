// Penalty shootout on the playground: one shoots, the other keeps goal, and they change places after every kick.
// The shooter's page decides where the ball goes, the goalkeeper's page decides whether it was stopped, so a slow connection harms neither.
// There are two goals. Everything is built for the first one; for the second the whole group is turned round (F = 1).
// Goal plane: s is metres along the goal from its middle, z is the height. The ball lies D metres in front of it.
function makeKick(X) {
  const T = THREE, { W, P, A, scene, cam, calm, $, el, cut } = X, G = W.goal, D = 9, G2 = W.goal2, H0 = W.H(G.x, G.y), H1 = W.H(G2.x, G2.y), R = 0.115, N = 5;
  const g = new T.Group(); g.visible = false; scene.add(g);
  const at = (x, s, z) => new T.Vector3(G.x + x, H0 + z, -(G.y + s)), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), num = v => typeof v === 'number' && isFinite(v) ? v : 0;
  let F = 0, HS = 0; const out = (x, s) => F ? [G2.x - x, G2.y - s] : [G.x + x, G.y + s], ground = (x, s) => W.H(...out(x, s)) - (F ? H1 : H0) + H0; // on the map; how high the grass is, as the first goal counts it
  const put = (x, s, a) => { [P.x, P.y] = out(x, s); P.a = P.cam = F ? a + Math.PI : a; P.v = 0; };
  const side = f => { F = f; HS = ground(-D, 0); g.rotation.y = f ? Math.PI : 0; g.position.set(f ? G2.x + G.x : 0, f ? H1 - H0 : 0, f ? -G2.y - G.y : 0); g.updateMatrixWorld(true); lines.forEach((o, i) => { o.visible = i === f; }); };
  // a ball of twelve dark and twenty white leather patches with seams between
  const skin = () => {
    const f = (1 + Math.sqrt(5)) / 2, u = (x, y, z) => { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; }, five = [], six = []; for (const a of [-1, 1]) for (const b of [-f, f]) five.push(u(0, a, b), u(a, b, 0), u(b, 0, a));
    for (const a of [-1, 1]) for (const b of [-1, 1]) { for (const c of [-1, 1]) six.push(u(a, b, c)); six.push(u(0, a / f, b * f), u(a / f, b * f, 0), u(b * f, 0, a / f)); }
    const e = document.createElement('canvas'), w = e.width = 512, h = e.height = 256, x = e.getContext('2d'), d = x.createImageData(w, h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const t = (j + 0.5) / h * Math.PI, q = i / w * 2 * Math.PI, X = -Math.cos(q) * Math.sin(t), Y = Math.cos(t), Z = Math.sin(q) * Math.sin(t); let a = -9, b = -9, k = 0; const see = (l, n, g) => { for (const v of l) { const c = X * v[0] + Y * v[1] + Z * v[2] + g; if (c > a) { b = a; a = c; k = n; } else if (c > b) b = c; } }; see(five, 1, -0.012); see(six, 0, 0);
      const seam = Math.min(1, (a - b) / 0.016), c = (k ? 34 : 240) * (0.55 + 0.45 * seam), o = (j * w + i) * 4; d.data[o] = c; d.data[o + 1] = c; d.data[o + 2] = c * 0.98; d.data[o + 3] = 255; } x.putImageData(d, 0, 0); const t = new T.CanvasTexture(e); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
  };
  const ball = new T.Mesh(new T.SphereGeometry(R, 32, 20), new T.MeshStandardMaterial({ map: skin(), roughness: 0.45 })); ball.castShadow = true; g.add(ball);
  // a net behind the posts, there only while a shootout is on; it bulges where the ball hits it
  const net = (() => {
    const p = [], n = [], w = G.hw, h = G.h, v = (x, s, z, k) => { p.push(...at(x, s, z).toArray()); n.push(k); }, back = k => [0.35 + 0.85 * Math.min(1, k * 1.25) ** 0.8, h * (1 - k)], A2 = 44, B2 = 20, step = 2 * w / A2;
    for (let i = 0; i <= A2; i++) for (let j = 0; j < B2; j++) for (const q of [j, j + 1]) { const [x, z] = back(q / B2); v(x, -w + i * step, z, 1); }
    for (let j = 0; j <= B2; j++) for (let i = 0; i < A2; i++) for (const q of [i, i + 1]) { const [x, z] = back(j / B2); v(x, -w + q * step, z, 1); }
    for (let i = 0; i <= A2; i++) { v(0.03, -w + i * step, h, 0); v(0.35, -w + i * step, h, 0); }
    for (const s of [-w, w]) { for (let j = 0; j <= B2; j++) { const [x, z] = back(j / B2); v(0.03, s, z, 0); v(x, s, z, 0); } for (let x = 0.15; x < 1.2; x += 0.12) { let k = 0; while (back(k)[0] < x && k < 1) k += 0.02; v(x, s, 0, 0); v(x, s, back(k)[1], 0); } }
    const b = new T.BufferGeometry(), a = new T.Float32BufferAttribute(p, 3), rest = Float32Array.from(p); a.setUsage(T.DynamicDrawUsage); b.setAttribute('position', a); const o = new T.LineSegments(b, new T.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.6 })); o.frustumCulled = false; g.add(o); let was = 0;
    const deep = z => { const k = clamp(1 - z / h, 0, 1); return back(k)[0]; };
    return { deep, push(s, z, amp) { if (!amp && !was) return; was = amp; const y = H0 + z, q = -(G.y + s); for (let i = 0; i < n.length; i++) if (n[i]) { const d = (rest[i * 3 + 1] - y) ** 2 + (rest[i * 3 + 2] - q) ** 2; a.array[i * 3] = rest[i * 3] + amp * Math.exp(-d / 0.32); } a.needsUpdate = true; } };
  })();
  // white lines on the grass, for each goal
  const lines = [0, 1].map(f => { F = f;
    const v = [], quad = (x0, s0, x1, s1) => { const l = Math.hypot(x1 - x0, s1 - s0), n = Math.ceil(l / 0.6), nx = -(s1 - s0) / l * 0.05, ns = (x1 - x0) / l * 0.05; for (let i = 0; i < n; i++) { const c = [i / n, (i + 1) / n].flatMap(k => [-1, 1].map(e => { const x = x0 + (x1 - x0) * k + nx * e, s = s0 + (s1 - s0) * k + ns * e; return [G.x + x, ground(x, s) + 0.025, -(G.y + s)]; })); for (const k of [0, 1, 2, 1, 3, 2]) v.push(...c[k]); } };
    const box = (w, d) => { quad(0, -w, -d, -w); quad(0, w, -d, w); quad(-d, -w - 0.05, -d, w + 0.05); }; quad(0, -9.5, 0, 9.5); box(G.hw + 2, 3.6); box(G.hw + 6, 12); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 12; quad(-D - Math.cos(a) * 0.05, -Math.sin(a) * 0.05, -D + Math.cos(a) * 0.05, Math.sin(a) * 0.05); }
    const b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute(v, 3)); b.computeVertexNormals(); const o = new T.Mesh(b, new T.MeshLambertMaterial({ color: '#f4f5ec', side: T.DoubleSide, transparent: true, opacity: 0.85 })); o.receiveShadow = true; g.add(o); return o; }); side(0);
  const mark = new T.Mesh(new T.RingGeometry(0.16, 0.25, 28), new T.MeshBasicMaterial({ color: '#ffc62e', side: T.DoubleSide, depthTest: false, transparent: true })); mark.rotation.y = -Math.PI / 2; mark.renderOrder = 9; g.add(mark);
  // two shirts for each player, one to shoot in and one with gloves
  let men = null, getting = null; const kits = [{ shirt: '#0b6b5d', shorts: '#f2f0e6', trim: '#ffc62e', sock: '#0b6b5d', boot: '#ffffff', skin: '#e6ccb5', no: '10' }, { shirt: '#c8402f', shorts: '#20242e', trim: '#ffffff', sock: '#c8402f', boot: '#e9e9e9', skin: '#d6b89f', no: '7' }];
  const bring = () => getting || (getting = loadPlayer().then(f => { men = kits.map((k, i) => { const a = [k, { ...k, shirt: i ? '#e0922f' : '#7a4fb0', shorts: '#1d2027', sock: i ? '#e0922f' : '#7a4fb0', trim: '#ffffff', no: '1', glove: '#f1f2ee' }].map(f.make); a.forEach(q => { q.root.visible = false; g.add(q.root); }); return a; }); }).catch(() => { getting = null; if (m) m.bad = 1; }));

  let m = null; // the match: {foe, foeName, rid, side, k, res, phase, ...}
  const shooting = () => (m.k % 2 === 0) === (m.side === 1), now = () => performance.now() / 1000;
  const send = o => { if (!m.foe) return; m.out = { ...m.out, ...o, n: (m.out.n || 0) + 1 }; m.sent = now(); X.fast(m.rid, m.out); };
  const goals = i => m.res.filter((r, k) => k % 2 === i && r === 1).length, taken = i => Math.ceil((m.res.length - i) / 2);
  const over = () => { const a = goals(0), b = goals(1), x = taken(0), y = taken(1); return x <= N && y <= N ? a > b + N - y || b > a + N - x : x === y && a !== b; };
  const big = X.big, me = () => m.side === 1 ? 0 : 1;

  const draw = () => {
    const l = $('ps'); l.textContent = ''; for (const i of [me(), 1 - me()]) { const r = el('div'), d = el('span', 'dots'), k = m.res.filter((_, q) => q % 2 === i), n = k.length > N ? k.slice(N) : k; for (let q = 0; q < (k.length > N ? n.length : N); q++) d.append(el('i', n[q] == null ? '' : n[q] === 1 ? 'in' : 'no')); r.append(el('b', '', i === me() ? tr('তুমি') : m.foeName), d, el('em', '', bn(goals(i)))); l.append(r); }
    $('pr').textContent = m.phase === 'aim' ? shooting() ? tr('তোমার শট') : tr('তুমি গোলী') : $('pr').textContent;
  };
  const kick = () => { // set up kick number m.k
    m.phase = 'aim'; m.t = now(); m.shot = m.dive = m.hitAt = null; m.held = 0; m.ret = 0; m.power = 0; m.aim = { s: 0, z: 1 }; const s = shooting(); big(''); $('pb').hidden = !s; $('pf').disabled = false; draw(); setTimeout(() => m && m.phase === 'aim' && Snd.whistle(), 450);
    s ? put(-D - 1.6, 0, 0) : put(-0.25, 0, Math.PI); A.snap();
    A.hint(s ? tr('গোলের যেখানে মারতে চাও সেখানে চাপো, তারপর "শট!" চাপো। দাগটা সবুজ ঘরের মাঝখানে থাকলে শট ঠিক জায়গায় যায়।') : tr('বল যেখানে আসছে সেখানে একটা হলুদ গোল দাগ দেখাবে। দেখামাত্র সেখানে চাপো।'), 9000);
    if (m.foe) { if (!s) send({ d: m.k, r: 0, w: 9, u: 0, v: 0 }); } else m.wait = 1.4 + Math.random() * 1.6;
  };
  // shot: where it goes, how long it flies, when the foot meets the ball
  const strike = (s, z, fly, run) => { if (m.phase !== 'aim') return; m.shot = { s, z, fly, t0: now(), tc: now() + run }; m.ta = m.shot.tc + fly; m.phase = 'run'; $('pb').hidden = true; A.hint(''); const q = m, h = m.shot; setTimeout(() => { if (m === q && m.shot === h) Snd.play('ball', { same: 1 }); }, run * 1000); };
  const shoot = () => {
    if (!m || m.phase !== 'aim' || !shooting()) return; // the further the marker is from the middle of the green field, the wilder the shot; tuned so that about half of all good shots go in
    const p = m.power, w = 0.6 + Math.abs(p - 0.72) * 1.6, e = () => (Math.random() + Math.random() + Math.random() - 1.5) * 0.82 * w, s = m.aim.s + e(), z = Math.max(R, m.aim.z + e() * 0.8 + Math.max(0, p - 0.82) * 9), fly = 1.16 - 0.45 * p;
    send({ k: m.k, x: +s.toFixed(2), y: +z.toFixed(2), p: +fly.toFixed(2) }); strike(s, z, fly, m.foe ? 1.3 : 0.8);
    if (!m.foe) { const right = Math.random() < 0.52, q = (Math.random() - 0.5) * 1.2; m.bot = { at: m.shot.tc + (right ? 0.05 + Math.random() * 0.13 : -0.1), s: clamp(right ? s + q : (Math.random() - 0.5) * 5, -G.hw, G.hw), z: clamp(right ? z + q * 0.6 : Math.random() * 1.8, 0.2, 2) }; }
  };
  const jump = (s, z, t) => { if (m.dive) return; m.dive = { s, z, t, d: 0.32 + 0.13 * Math.abs(s) }; };
  const reach = t => { if (!m.dive) return [0, 1.2, 0]; const e = clamp((t - m.dive.t) / m.dive.d, 0, 1), k = 1 - (1 - e) * (1 - e); return [m.dive.s * k, 1.2 + (m.dive.z - 1.2) * k, k]; };
  const judge = () => { // 1 goal, 2 saved, 3 missed
    const { s, z } = m.shot; if (Math.abs(s) > G.hw - R || z > G.h - R) return 3; const [u, v] = reach(m.ta); if (!m.dive || m.dive.t > m.ta) return Math.abs(s) < 0.42 && z < 1.95 ? 2 : 1;
    const a = [u * 0.25, 0.8], d = [u - a[0], v - a[1]], k = clamp(((s - a[0]) * d[0] + (z - a[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2 || 1), 0, 1); return Math.hypot(s - u, z - v) < 0.54 || Math.hypot(s - a[0] - d[0] * k, z - a[1] - d[1] * k) < 0.45 ? 2 : 1;
  };
  const settle = r => {
    if (r === 2) { const [u, v] = reach(m.ta); m.held = m.dive && m.dive.t < m.ta && Math.hypot(m.shot.s - u, m.shot.z - v) < 0.3 ? 1 : 0; } m.ret = r; m.phase = 'done'; m.t = now(); m.res[m.k] = r; const s = shooting(); if (r === 1) { Snd.play('goal', { same: 1, gap: 1 }); Snd.say('goal'); } else { if (r === 2) Snd.play('ball', { rate: 0.8, vol: 0.8 }); Snd.play('ooh', { same: 1, vol: 0.8, gap: 1 }); if (r === 2) setTimeout(() => m && Snd.play('clap', { same: 1, vol: 0.6, gap: 1 }), 700); } big(r === 1 ? tr('গোল!') : r === 2 ? tr('সেভ!') : tr('বাইরে!')); $('pr').textContent = r === 1 ? s ? tr('দারুণ শট!') : tr('গোল হয়ে গেল') : r === 2 ? s ? tr('গোলী ঠেকিয়ে দিয়েছে') : tr('তুমি ঠেকিয়ে দিলে!') : tr('গোলের বাইরে গেছে'); draw();
  };
  const hear = (k, d) => { if (!m || k !== m.foe || !d) return; m.seen = now(); m.in = d; if (d.q) m.gone = 1; };
  const read = () => { // what the other page has said about this kick
    const d = m.in; if (!d) return; if (!shooting()) { if (m.phase === 'aim' && num(d.k) === m.k && d.p) strike(clamp(num(d.x), -4, 4), clamp(num(d.y), R, 5), clamp(num(d.p), 0.5, 1.3), 0.7); return; }
    if (num(d.d) !== m.k || !m.shot) return; if (num(d.w) < 9) jump(clamp(num(d.u), -3, 3), clamp(num(d.v), 0.1, 2.5), m.shot.tc + num(d.w)); if (m.phase === 'run' && num(d.r) && now() >= m.ta - 0.05) settle(clamp(Math.round(num(d.r)), 1, 3));
  };

  // ---------- figures
  const ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, mix = (a, b, k) => { const o = {}; for (const q in a) o[q] = typeof a[q] === 'number' ? a[q] + (b[q] - a[q]) * k : a[q].map((v, i) => v + (b[q][i] - v) * k); return o; };
  const seq = (l, t) => { // a smooth run through poses, each [time, pose]
    if (t <= l[0][0]) return l[0][1]; const n = l.length - 1; if (t >= l[n][0]) return l[n][1]; let i = 0; while (t > l[i + 1][0]) i++; const [t0, a] = l[i], [t1, b] = l[i + 1], h = t1 - t0, k = (t - t0) / h, P0 = l[i - 1], P3 = l[i + 2], k2 = k * k, k3 = k2 * k;
    const f = (g0, a, b, g3) => { const m0 = P0 ? (b - g0) / (t1 - P0[0]) * h : 0, m1 = P3 ? (g3 - a) / (P3[0] - t0) * h : 0; return (2 * k3 - 3 * k2 + 1) * a + (k3 - 2 * k2 + k) * m0 + (3 * k2 - 2 * k3) * b + (k3 - k2) * m1; };
    const o = {}; for (const q in a) { const A0 = P0 && P0[1][q], B3 = P3 && P3[1][q]; o[q] = typeof a[q] === 'number' ? f(A0, a[q], b[q], B3) : a[q].map((v, i) => f(A0 && A0[i], v, b[q][i], B3 && B3[i])); } return o;
  };
  const show = (f, x, s, turn, low) => { f.root.visible = true; f.root.position.copy(at(x, s, 0)); f.root.position.y = low ? ground(x, s) : H0; f.root.rotation.y = turn; };
  // the goalkeeper; inside the figure x runs against s. A hand is [wrist, elbow's way, fingers' way, thumb's way]
  const palms = (x, y, z, wide, roll, down) => { const c = Math.cos(roll), n = Math.sin(roll), o = {}; for (const [k, w] of [['hL', 1], ['hR', -1]]) { const d = down ? -1 : 1; o[k] = [x + c * wide * w, y + n * wide * w, z, w, down ? 0 : -0.5, down ? -0.6 : -0.2, -n * d, c * d, down ? 0.35 : 0.2, -w * c * d, -w * n * d, 0]; } return o; };
  const grown = (m, a) => { const o = {}; for (const k in a) o[k] = typeof a[k] === 'number' ? a[k] : [...a[k]]; return Object.assign(o, m); };
  const setR = { hip: [0, 0.76, -0.06], turn: [0.22, 0, 0], bend: [0.42, 0, 0], look: [-0.5, 0, 0], hL: [0.4, 0.92, 0.4, 0.8, -0.6, -0.4, 0.12, 1, 0.3, -1, 0.1, 0], hR: [-0.4, 0.92, 0.4, -0.8, -0.6, -0.4, -0.12, 1, 0.3, 1, 0.1, 0], cL: 0.25, cR: 0.25, fL: [0.29, 0.1, 0, 0.35, 0, 1, 0.12, 0.3, 0.12, 0], fR: [-0.29, 0.1, 0, -0.35, 0, 1, 0.12, -0.3, 0.12, 0] };
  const keeper = (f, t) => {
    show(f, -0.2, 0, -Math.PI / 2); const S = m.shot, V = m.dive; let r = mix(setR, setR, 0); const sway = calm ? 0 : Math.sin(t * 2.6), hop = S && !calm ? Math.max(0, Math.sin(clamp((t - S.tc + 0.34) / 0.3, 0, 1) * Math.PI)) : 0;
    r.hip[0] += sway * 0.05; r.hip[1] += Math.abs(sway) * 0.025 + hop * 0.09; for (const q of ['hL', 'hR']) { r[q][0] += sway * 0.05; r[q][1] += Math.abs(sway) * 0.03 + hop * 0.1; r[q][2] += hop * 0.06; } for (const q of ['fL', 'fR']) { r[q][1] += hop * 0.07; r[q][6] += hop * 0.3; r[q][8] += hop * 0.3; }
    if (S) { const k = ease((Math.min(t, m.ta) - S.tc) / S.fly); r.look[1] = clamp(-Math.atan2(S.s * k, D * (1 - k) + 0.6), -1, 1) * (V && t > V.t ? 0.3 : 1); }
    if (!V || t < V.t) { if (m.phase === 'done' && t > m.t + 0.3) r = mix(r, { ...r, hip: [0, 0.9, 0], turn: [0.05, 0, 0], bend: [0.2, 0, 0], look: [0.35, 0, 0] }, ease((t - m.t - 0.3) / 0.7)); return f.pose(r); }
    // the hands go where the dive went, and the last bit towards the ball itself
    const ds = S.s - V.s, dz = S.z - V.z, dl = Math.hypot(ds, dz), nk = dl > 0.01 ? Math.min(dl, 0.42) / dl : 0, hx = -(V.s + ds * nk), hy = Math.max(0.12, V.z + dz * nk), w = Math.sign(hx) || 1, e = clamp((t - V.t) / V.d, 0, 1), k = 1 - (1 - e) * (1 - e), far = Math.abs(hx) > 0.62, after = t - clamp(m.ta, V.t + V.d, V.t + V.d + 0.3), held = !!m.held;
    const A1 = w > 0 ? 'L' : 'R', A2 = w > 0 ? 'R' : 'L';
    if (!far) {
      const high = hy > 1.45, low = hy < 0.62, c = grown(high ? { hip: [hx * 0.75, 0.93 + clamp(hy - 1.98, 0, 0.45), 0], turn: [0, 0, 0], bend: [-0.08, 0, 0], look: [-0.45, 0, 0], ...palms(hx, hy - 0.12, 0.22, 0.12, 0, 0), fL: [hx * 0.6 + 0.13, 0.12 + clamp(hy - 1.98, 0, 0.45), -0.05, 0.1, 0, 1, 0.5, 0.1, 0, 0.6], fR: [hx * 0.6 - 0.13, 0.12 + clamp(hy - 1.98, 0, 0.45), -0.12, -0.1, 0, 1, 0.6, -0.1, 0, 0.6] }
        : low ? { hip: [hx * 0.8, 0.5, -0.12], turn: [0.4, 0, 0], bend: [0.75, 0, 0], look: [-0.3, 0, 0], ...palms(hx, Math.max(0.17, hy + 0.05), 0.42, 0.11, 0, 1), fL: [hx * 0.8 + 0.2, 0.1, 0.08, 0.5, 0, 1, 0.1, 0.4, 0.1, 0], fR: [hx * 0.8 - 0.2, 0.12, -0.38, -0.7, -0.4, 1, 0.9, -0.3, 0.9, 0] }
        : { hip: [hx * 0.85, 0.84, -0.1], turn: [0.15, 0, 0], bend: [0.3, 0, 0], look: [0, 0, 0], ...palms(hx, hy - 0.08, 0.36, 0.13, 0, hy < 1.05), fL: [hx * 0.8 + 0.2, 0.09, 0.05, 0.2, 0, 1, 0, 0.2, 0, 0], fR: [hx * 0.8 - 0.2, 0.09, -0.05, -0.2, 0, 1, 0, -0.2, 0, 0] }, r);
      let q = mix(r, c, ease(k)); if (after > 0 && held) { const h = [hx * 0.8, low ? 0.72 : 1.12]; q = mix(q, { ...c, hip: [hx * 0.8, low ? 0.56 : 0.9, -0.05], turn: [0.1, 0, 0], bend: [0.25, 0, 0], look: [0.1, 0, 0], hL: [h[0] + 0.13, h[1], 0.36, 1, -0.6, 0, -0.5, 0.2, 0.8, 0, 1, 0.2], hR: [h[0] - 0.13, h[1], 0.36, -1, -0.6, 0, 0.5, 0.2, 0.8, 0, 1, 0.2], cL: 0.45, cR: 0.45, ...(low ? {} : { fL: [hx * 0.8 + 0.16, 0.09, 0.02, 0.2, 0, 1, 0, 0.2, 0, 0], fR: [hx * 0.8 - 0.16, 0.09, -0.02, -0.2, 0, 1, 0, -0.2, 0, 0] }) }, ease(after / 0.45)); }
      else if (after > 0.3) q = mix(q, { ...r, hip: [hx * 0.5, 0.88, 0], turn: [0.05, 0, 0], bend: [0.15, 0, 0], look: [0.3, 0, 0] }, ease((after - 0.3) / 0.7)); return f.pose(q);
    }
    // a full dive: sink and step to that side, push off the near leg, stretch, land on the side, slide, then up on one knee
    const L = 1.04, hz = clamp(0.24 + 0.4 * hy, 0.3, 0.98), dy = hy - hz; let px = hx - w * Math.sqrt(Math.max(0.12, L * L - dy * dy)); if (w * px < 0.12) px = w * 0.12; const roll = Math.atan2(Math.abs(hx - px), Math.max(dy, -0.25)), up = [w * Math.sin(roll), Math.cos(roll)], fall = 1.5;
    const load = grown({ hip: [w * 0.24, 0.6, -0.02], turn: [0.25, -w * 0.15, -w * 0.38], bend: [0.35, 0, -w * 0.15], look: [-0.35, w * 0.4, 0], ...palms(w * 0.42, Math.min(0.95, hy * 0.5 + 0.35), 0.42, 0.2, -w * 0.3, 0), ['f' + A1]: [w * 0.6, 0.1, 0.06, w * 0.7, 0, 0.9, 0.1, w * 0.6, 0.1, 0], ['f' + A2]: [-w * 0.24, 0.13, -0.05, -w * 0.1, 0, 1, 0.45, -w * 0.1, 0.45, 0] }, r);
    const leg = (len, side, z) => { const x = px - up[0] * len + side * up[1] * w, y = hz - up[1] * len - side * up[0]; return [x, Math.max(0.09, y), z]; };
    const fly = grown({ hip: [px, hz, 0], turn: [0.05, w * 0.12, -w * roll * 0.92], bend: [-0.1, 0, -w * 0.12], look: [-0.25, 0, w * 0.15], ...palms(hx - up[0] * 0.1, hy - up[1] * 0.1, 0.16, 0.115, -w * roll, 0), ['f' + A1]: [...leg(0.8, 0.1, -0.12), 0.1 * w, 0.2, 1, 0.7, w * 0.4, 0, 1], ['f' + A2]: [...leg(0.56, -0.14, 0.02), -0.2 * w, 0.5, 1, 0.6, w * 0.2, 0, 1], cL: 0.16, cR: 0.16 }, r);
    const gx = w * Math.max(0.12, Math.min(w * px + 0.3, G.hw - 1.05)), ground = grown({ hip: [gx, 0.19, 0], turn: [0.05, w * 0.1, -w * fall], bend: [0.05, 0, w * 0.08], look: [-0.1, 0, -w * 0.25], ...palms(gx + w * 0.93, held ? 0.24 : 0.16, 0.2, 0.115, -w * fall, 0), ['f' + A1]: [gx - w * 0.78, 0.1, -0.16, 0, 0.1, 1, 0.7, w * 1.2, 0, 1], ['f' + A2]: [gx - w * 0.5, 0.24, 0.12, 0, 0.6, 1, 0.6, w * 1.2, 0, 1], cL: 0.2, cR: 0.2 }, r);
    const cx = gx + w * 0.12, hold = [cx, 0.95], knee = grown({ hip: [cx, 0.52, -0.1], turn: [0.12, w * 0.2, 0], bend: [0.3, 0, 0], look: [held ? 0 : 0.35, 0, 0], ...(held ? { hL: [hold[0] + 0.13, hold[1] - 0.05, 0.3, 1, -0.6, 0, -0.5, 0.2, 0.8, 0, 1, 0.2], hR: [hold[0] - 0.13, hold[1] - 0.05, 0.3, -1, -0.6, 0, 0.5, 0.2, 0.8, 0, 1, 0.2] } : { hL: [cx + 0.22, 0.62, 0.3, 1, 0.3, -0.5, -0.1, -0.3, 1, -1, 0, 0], hR: [cx - 0.22, 0.62, 0.3, -1, 0.3, -0.5, 0.1, -0.3, 1, 1, 0, 0] }), cL: 0.45, cR: 0.45, ['f' + A1]: [cx + w * 0.16, 0.1, 0.3, w * 0.2, 0, 1, 0, w * 0.2, 0, 0], ['f' + A2]: [cx - w * 0.14, 0.13, -0.5, 0, -0.6, 1, 1.1, 0, 0.9, 0] }, r);
    let q; if (after <= 0) { const a = seq([[0, r], [0.42, load], [1, fly]], e), h = palms(hx - up[0] * 0.1, hy - up[1] * 0.1, 0.16, 0.115, -w * roll, 0); q = a; const b = Math.pow(e, 1.5); for (const n of ['hL', 'hR']) q[n] = a[n].map((v, i) => v + (h[n][i] - v) * b); }
    else { const n = clamp(after / (0.16 + 0.24 * hz), 0, 1); q = mix(fly, ground, n); q.hip[1] = hz + (0.19 - hz) * n * n; if (after > 1) q = mix(q, knee, ease((after - 1) / 0.85)); } f.pose(q);
  };
  // the shooter: runs up at an angle, plants the left foot beside the ball and swings the right one through it
  const rest1 = { hip: [0, 0.94, 0], turn: [0, 0, 0], bend: [0.04, 0, 0], look: [0.05, 0, 0], hL: [0.29, 0.86, 0.06, 0.3, 0, -1], hR: [-0.29, 0.86, 0.06, -0.3, 0, -1], cL: 0.6, cR: 0.6, fL: [0.13, 0.085, 0.05, 0.1, 0, 1, 0, 0.15, 0, 0], fR: [-0.13, 0.085, -0.04, -0.1, 0, 1, 0, -0.2, 0, 0] };
  const P1 = [-D - 0.14, 0.13], P0 = [-D - 2.15, 0.85], way = Math.atan2(P1[1] - P0[1], P1[0] - P0[0]);
  const back = { hip: [0.07, 0.84, -0.16], turn: [0.05, -0.45, 0.06], bend: [0.05, -0.25, 0], look: [0.4, 0.4, 0], hL: [0.62, 1.22, 0.22, 0.4, -1, 0], hR: [-0.42, 1.02, -0.32, -0.6, 0, -1], cL: 0.4, cR: 0.5, fL: [0.13, 0.085, 0.03, 0.15, 0, 1, 0, 0.05, 0, 0], fR: [-0.13, 0.52, -0.72, -0.1, -0.4, 1, 1.5, 0, 0, 0.8] };
  const hitp = { hip: [0.06, 0.86, -0.1], turn: [-0.08, 0.02, 0.06], bend: [0.22, 0, 0], look: [0.45, 0, 0], hL: [0.6, 1.12, -0.02, 0.4, -0.6, -1], hR: [-0.45, 1.04, 0.12, -0.8, -0.4, -0.6], cL: 0.4, cR: 0.5, fL: [0.13, 0.085, 0.03, 0.15, 0, 1, 0, 0.05, 0, 0], fR: [-0.13, 0.17, 0.05, -0.1, 0.2, 1, 0.75, 0, 0, 0] };
  const thru = { hip: [0.04, 0.92, 0.08], turn: [-0.22, 0.42, 0], bend: [0.3, -0.2, 0], look: [0, -0.25, 0], hL: [0.42, 1, -0.3, 0.6, 0, -1], hR: [-0.36, 1.18, 0.36, -0.8, -0.8, 0], cL: 0.4, cR: 0.5, fL: [0.13, 0.13, 0.02, 0.15, 0, 1, 0.4, 0.05, 0.4, 0], fR: [0.02, 0.88, 0.72, 0, 0.8, 1, -0.3, 0, 0, 0.9] };
  const step = { hip: [0, 0.9, 0.3], turn: [0.05, 0.05, 0], bend: [0.12, 0, 0], look: [-0.1, 0, 0], hL: [0.36, 0.95, 0.24, 0.5, 0, -1], hR: [-0.38, 0.95, 0.34, -0.5, 0, -1], cL: 0.6, cR: 0.6, fL: [0.12, 0.2, -0.02, 0.1, 0, 1, 0.7, 0.05, 0.5, 0], fR: [-0.1, 0.085, 0.5, -0.05, 0, 1, 0, 0, 0, 0] };
  const move = (a, d) => { const o = mix(a, a, 0); for (const q of ['hip', 'hL', 'hR', 'fL', 'fR']) o[q][2] += d; return o; }, end = move(rest1, 0.45);
  const joy = move({ ...rest1, bend: [-0.12, 0, 0], look: [-0.3, 0, 0], hL: [0.42, 1.98, 0.12, 1, 0, -0.3], hR: [-0.42, 1.98, 0.12, -1, 0, -0.3], cL: 1.2, cR: 1.2 }, 0.45), sad = move({ ...rest1, bend: [0.25, 0, 0], look: [0.4, 0, 0], hL: [0.1, 1.66, 0.06, 1, -0.3, 0.5], hR: [-0.1, 1.66, 0.06, -1, -0.3, 0.5], cL: 0.5, cR: 0.5 }, 0.45);
  const stride = (c, v) => { // one moment of a run; c counts steps, an even whole number is the left foot landing
    const o = mix(rest1, rest1, 0), foot = q => { q = (q % 2 + 2) % 2; const l = 0.34 * v; if (q < 0.8) { const k = q / 0.8; return [0.085 + Math.max(0, k - 0.6) * 0.25, l * (1 - 2 * k), 0, Math.max(0, k - 0.6) * 1.6]; } const k = (q - 0.8) / 1.2; return [0.12 + 0.42 * v * Math.sin(Math.PI * Math.min(1, k * 1.1)) * (1 - k * 0.45), -l + 2 * l * ease(k), 1 - k, 0]; }, a = foot(c), b = foot(c + 1), s = Math.cos(c * Math.PI);
    o.hip = [0, 0.9 + 0.03 * Math.sin(c * 2 * Math.PI) * v, 0]; o.turn = [0.16 * v, -0.12 * s * v, 0]; o.bend = [0.1 * v, 0.28 * s * v, 0]; o.look = [0.25, -0.1 * s, 0]; o.fL = [0.09, a[0], a[1], 0.05, 0, 1, a[3], 0.05, a[3] * 0.6, a[2] * 0.9]; o.fR = [-0.09, b[0], b[1], -0.05, 0, 1, b[3], -0.05, b[3] * 0.6, b[2] * 0.9];
    o.hL = [0.26, 1.02 + 0.1 * Math.abs(s), 0.12 - 0.3 * s * v, 0.35, 0, -1]; o.hR = [-0.26, 1.02 + 0.1 * Math.abs(s), 0.12 + 0.3 * s * v, -0.35, 0, -1]; o.cL = o.cR = 1; return o;
  };
  const shooter = (f, t) => {
    const S = m.shot, idle = mix(rest1, rest1, 0); if (!calm) { const q = Math.sin(t * 1.5); idle.hip[0] = q * 0.02; idle.bend[0] += Math.sin(t * 2.2) * 0.012; idle.hL[1] += Math.sin(t * 2.2) * 0.008; idle.hR[1] += Math.sin(t * 2.2) * 0.008; }
    const face = Math.PI / 2 + way; if (!S) { show(f, P0[0], P0[1], face, 1); return f.pose(idle); }
    const run = Math.min(0.78, S.tc - S.t0), a = t - S.tc, k = clamp((a + run) / (run - 0.1), 0, 1), d = k < 1 ? k * k * (1.5 - 0.5 * k) : 1, late = ease((a + 0.24) / 0.2); show(f, P0[0] + (P1[0] - P0[0]) * d, P0[1] + (P1[1] - P0[1]) * d, face - way * late, 1);
    if (a < -0.02 && k < 1) { const c = 4 - 4 * (1 - d) ** 0.9, v = ease((a + run) / 0.2), q = mix(idle, stride(c, 1), v); return f.pose(mix(q, back, ease((a + 0.24) / 0.15))); }
    let q = seq([[-0.12, back], [0, hitp], [0.15, thru], [0.48, step], [0.85, end]], a); if (m.ret && a > 0.9) { const h = m.ret === 1 ? joy : sad, z = ease((t - Math.max(m.t, S.tc + 0.75) - 0.15) / 0.4); q = mix(q, h, z); if (m.ret === 1 && !calm) { const j = Math.max(0, Math.sin((t - m.t) * 6.5)) * 0.2 * z; q.hip[1] += j; q.hL[1] += j; q.hR[1] += j; q.fL[1] += j; q.fR[1] += j; q.fL[6] = q.fR[6] = j * 3; } } f.pose(q);
  };
  const drop = (z, v, t) => { for (let i = 0; i < 5; i++) { const T1 = (v + Math.sqrt(v * v + 19.6 * Math.max(0, z - R))) / 9.8; if (t < T1) return z + v * t - 4.9 * t * t; t -= T1; z = R; v = (v - 9.8 * T1) * -0.52; if (v < 0.5) break; } return R; };
  const palm = new T.Vector3(), fly = (t, kp) => {
    const S = m.shot, z0 = HS - H0 + R; let x = -D, s = 0, z = z0, turn = 0, bulge = 0;
    if (S && t > S.tc) {
      let k = (t - S.tc) / S.fly; if (m.phase === 'run' && m.foe && shooting()) k = Math.min(k, k < 0.8 ? k : 1 - 0.2 * Math.exp(-(k - 0.8) * 4)); // slows a little while the goalkeeper's answer is on its way
      const f = Math.min(1, k), a = Math.max(0, t - Math.max(m.ta, m.phase === 'done' ? m.t : 0)), v = D / S.fly, c = 1 - Math.exp(-2.2 * a); x = -D + D * f; s = S.s * f - Math.sign(S.s) * 0.16 * Math.sin(Math.PI * f); z = z0 + (S.z - z0) * f + 0.35 * Math.sin(Math.PI * f); turn = x * 5;
      if (m.phase === 'done' && f === 1) {
        if (m.ret === 1) { const deep = net.deep(S.z) - R * 0.6, hit = deep / v, q = a - hit; if (q < 0) { x = a * v; z = S.z; s = S.s * (1 + x / D); } else { bulge = 0.5 * Math.exp(-q * 5) * Math.cos(q * 9) * Math.min(1, q / 0.05); z = drop(S.z, 0.6, q); s = S.s * (1 + deep / D); x = Math.min(net.deep(z) - R * 0.6 + (q < 0.6 ? Math.max(0, bulge) : 0), Math.max(0.35, deep + 0.4 - q * 0.6)); m.hitAt = [s, S.z]; } turn = -D * 5 + Math.min(x, 1) * 5; }
        else if (m.ret === 2 && m.held && kp) { kp.root.updateMatrixWorld(true); const q = kp.X[kp.at.faL], w = kp.X[kp.at.faR]; palm.set((q.x + w.x) / 2, (q.y + w.y) / 2, (q.z + w.z) / 2 + R * 0.75).applyMatrix4(kp.root.matrixWorld); g.worldToLocal(palm); const n = ease(a / 0.08); x += (palm.x - G.x - x) * n; s += (-palm.z - G.y - s) * n; z += (Math.max(R, palm.y - H0) - z) * n; turn = 0; }
        else if (m.ret === 2) { const w = Math.sign(S.s || 1), b = Math.abs(S.s) > 0.62; x = -(b ? 1.6 : 3.4) * c - 0.15 * Math.min(1, a * 8); s = S.s + w * (b ? 3.2 : 0.9) * c; z = drop(S.z, b ? 2 : 1.4, a); turn = x * 6; }
        else { x = 11 * (1 - Math.exp(-v * a / 11)); s = S.s * (1 + x / D); z = drop(S.z, (S.z - z0) / S.fly * 0.7, a); turn = x * 5; }
      }
    }
    net.push(m.hitAt ? m.hitAt[0] : 0, m.hitAt ? m.hitAt[1] : 0, bulge); ball.position.copy(at(x, s, z)); ball.rotation.set(0.3, 0.4 + (S ? S.s * 0.2 : 0), -turn);
  };

  const stop = () => { if (!m) return; if (m.off) m.off(); m = null; g.visible = false; $('pk').hidden = $('pb').hidden = true; big(''); X.free(); };
  const leave = () => { stop(); put(-D - 4 - Math.random() * 2, Math.random() * 8 - 4, 0); }; // not all on one spot
  const finish = text => { const r = { rid: m.rid, foe: m.foe, foeName: m.foeName, side: m.side, a: goals(me()), b: goals(1 - me()) }; A.setMode('walk'); X.done(r, text); };
  const frame = () => {
    if (!m) return; const t = now(), s = shooting(); if (m.bad) { send({ q: 1 }); const n = m; A.setMode('walk'); if (m === n) stop(); return A.hint(tr('খেলোয়াড় নামানো যায়নি। নেট দেখে আবার চেষ্টা করো।'), 6000); } read(); if (!men && m.phase === 'aim') { m.t = t; $('pr').textContent = tr('খেলোয়াড় মাঠে নামছে…'); } else if (m.slow) { m.slow = 0; draw(); }
    if (m.phase === 'aim') {
      if (s) { const q = (t - m.t) / 0.75 % 2; m.power = q < 1 ? q : 2 - q; $('pw').lastChild.style.left = m.power * 100 + '%'; if (t - m.t > 20) shoot(); }
      else if (!m.foe && t - m.t > m.wait) { const o = Math.random() < 0.12; strike((Math.random() < 0.5 ? -1 : 1) * (0.3 + Math.random() * (o ? 2.7 : 2)), 0.15 + Math.random() * (o ? 2.6 : 1.7), 0.76 + Math.random() * 0.2, 0.8); }
    }
    if (m.phase === 'run') { if (!m.foe && s && m.bot && t > m.bot.at) { jump(m.bot.s, m.bot.z, m.bot.at); m.bot = null; } if (t >= m.ta && (!m.foe || !s)) { const r = judge(); if (m.foe) send({ r }); settle(r); } }
    if (m.phase === 'done' && t - m.t > 2.4) { if (over()) return finish(goals(me()) > goals(1 - me()) ? tr('তুমি জিতেছো!') : m.foeName + tr(' জিতেছে!')); m.k++; kick(); }
    if (m.foe) { if (m.gone || t - m.seen > 14) return finish(m.foeName + tr(' খেলা ছেড়ে গেছে।')); if (t - m.sent > 1) send({}); }
    // the goalkeeper gets a hint: soon after the kick a wide ring appears where the ball is going, and closes in on it
    const S = m.shot, hint = !shooting() && m.phase === 'run' && S && !m.dive ? (t - S.tc) / S.fly : 0; mark.visible = m.phase === 'aim' && shooting() || hint > 0.2; mark.scale.setScalar(hint > 0.2 ? 1.2 + 2.2 * Math.max(0, 1 - (hint - 0.2) / 0.5) : 1); hint > 0.2 ? mark.position.copy(at(-0.05, S.s, S.z)) : mark.position.copy(at(-0.05, m.aim.s, m.aim.z)); if (men) { const a = shooting() ? 0 : 1, kp = men[1 - a][1]; men[1 - a][0].root.visible = men[a][1].root.visible = false; shooter(men[a][0], t); keeper(kp, t); fly(t, kp); } else fly(t);
  };
  // a touch on the goal: aim, or dive
  const ray = new T.Raycaster(), plane = new T.Plane(new T.Vector3(1, 0, 0), -G.x), hit = new T.Vector3(), inv = new T.Matrix4();
  const touch = e => {
    if (!m) return; const s = shooting(); if (s ? m.phase !== 'aim' : m.phase !== 'run' || m.dive) return; ray.setFromCamera(new T.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), cam); ray.ray.applyMatrix4(inv.copy(g.matrixWorld).invert()); if (!ray.ray.intersectPlane(plane, hit)) return;
    const a = -hit.z - G.y, z = hit.y - H0; if (s) { m.aim = { s: clamp(a, 0.25 - G.hw, G.hw - 0.25), z: clamp(z, 0.2, G.h - 0.25) }; return; }
    const d = { s: clamp(a, -G.hw, G.hw), z: clamp(z, 0.15, G.h) }; jump(d.s, d.z, now()); send({ d: m.k, u: +d.s.toFixed(2), v: +d.z.toFixed(2), w: +(now() - m.shot.tc).toFixed(2) });
  };
  const cv = $('v'); cv.addEventListener('pointerdown', touch); cv.addEventListener('pointermove', e => { if (m && e.buttons && shooting()) touch(e); });
  $('pf').onclick = shoot; $('pq').onclick = () => { if (!m) return; send({ q: 1 }); const q = m; $('pq').disabled = true; setTimeout(() => { $('pq').disabled = false; if (m === q) { A.setMode('walk'); A.hint(tr('শুটআউট থেকে বের হয়ে গেছো।'), 4000); } }, m.foe ? 350 : 0); };
  return {
    get on() { return m; }, words() { if (m) draw(); }, frame, shoot, touch, leave, bring, near: () => Math.hypot(P.x - G.x + D, P.y - G.y) < 16 || Math.hypot(P.x - G2.x - D, P.y - G2.y) < 16,
    get goal() { return F; }, far: f => Math.hypot(P.x - (f ? G2 : G).x, P.y - G.y), inside: (x, y) => { const q = F ? G2.x - x : x - G.x; return q > -D - 9 && q < 6 && Math.abs(y - G.y) < 10; }, // is somebody standing where this shootout is
    begin(rid, foe, foeName, who, goal) { if (m) stop(); side(goal || 0); m = { rid, foe, foeName: foeName || tr('কম্পিউটার'), side: foe ? who : 1, k: 0, res: [], out: {}, seen: now(), sent: 0, phase: 'aim', slow: men ? 0 : 1 }; bring(); g.visible = true; $('pk').hidden = false; if (A.mode() !== 'walk') A.setMode('walk', 1); A.setMode('kick'); if (foe) m.off = X.onFast(rid, hear); kick(); },
    get zoom() { return m && shooting() && cam.aspect >= 0.8 ? 17 : 0; }, // a wide screen looks closer at the goal
    eye(cp, ct) { // behind the shooter, or behind the goal; far enough back for the whole goal to fit
      const wide = cam.aspect >= 0.8, w = Math.tan(cam.fov * Math.PI / 360) * cam.aspect; if (!m || shooting()) { const d = Math.max(4.9, 3.3 / w - D); cp.copy(at(-D - d, -0.3, 2.75)); ct.copy(at(-2.5, 0, wide ? innerHeight < 480 ? 0.75 : -0.35 : 0.1)); } else { const d = Math.max(3.6, 3 / w); cp.copy(at(d, 0, 2.15 * (D + d) / D)); ct.copy(at(-D * 0.55, 0, 0.6)); } g.localToWorld(cp); g.localToWorld(ct);
    }
  };
}
