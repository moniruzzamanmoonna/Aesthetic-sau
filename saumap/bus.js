// The university bus. Every quarter of an hour, by the server's clock, one bus comes in through gate 1, waits at the TSC and drives on to Madani. There everybody gets off; whoever gets on again rides back as far as gate 4, before it goes into its garage.
// Its place is worked out from the time alone, so everybody sees the same bus and nothing about it is stored. A passenger is m: 'bus' with s = the seat in the live list.
const BUS = { every: 900, lead: 120, end: 45, drop: 8, base: 5.4, front: 2.4, back: 3.3, half: 1.25, seats: 10 };

// after Utso's two photographs: white coach, dark window band, green and yellow stripes that fan out towards the back
function makeBusBody(crest) {
  const T = THREE, g = new T.Group(), M = (geo, c, x, y, z, p = g) => part(geo, c, x, y, z, p), box = (w, h, d, c, x, y, z, p) => M(new T.BoxGeometry(w, h, d), c, x, y, z, p);
  // faces +z, its left side is +x; z = 0 is halfway between the axles
  const z1 = BUS.base / 2 + BUS.front, z0 = -BUS.base / 2 - BUS.back, len = z1 - z0, mid = (z1 + z0) / 2, W = BUS.half, white = '#f3f5f5', dark = '#15191b', green = '#0d8a45', yellow = '#f2dc1c', roof = 3.2, sill = 2, low = 0.4;
  box(W * 2 - 0.1, 0.2, len - 0.2, '#24282a', 0, 0.62, mid); box(W * 2 - 0.12, 0.05, len - 0.2, '#6f7476', 0, 1.03, mid);
  // the two painted sides as their reader sees them: Bangla on the left with the front to the left, English on the right with the front to the right
  const livery = (text, font, flip) => {
    const w = 2048, h = 296, cv = document.createElement('canvas'), t = new T.CanvasTexture(cv); cv.width = w; cv.height = h; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
    const draw = () => {
      const c = cv.getContext('2d'); c.fillStyle = white; c.fillRect(0, 0, w, h); c.save(); if (flip) { c.translate(w, 0); c.scale(-1, 1); } // stripes: x runs from the back to the front
      const E = [[-0.08, 0.78], [0.12, 0.81], [0.24, 0.84], [0.4, 0.875], [0.53, 0.905], [0.76, 0.955]], y = (e, x) => { const u = Math.min(1, x / w / 0.62), k = 1 - (1 - u) ** 2.1; return (e[0] + (e[1] - e[0]) * k) * h; };
      for (let i = 0; i < 5; i++) { c.fillStyle = i % 2 ? yellow : green; c.beginPath(); for (let x = 0; x <= w; x += 16) c.lineTo(x, y(E[i], x)); for (let x = w; x >= 0; x -= 16) c.lineTo(x, y(E[i + 1], x)); c.fill(); }
      c.restore(); c.strokeStyle = '#c3c9ca'; c.lineWidth = 2; for (const x of [0.3, 0.42, 0.54, 0.66]) { c.beginPath(); c.moveTo(w * (flip ? x : 1 - x), h * 0.02); c.lineTo(w * (flip ? x : 1 - x), h * 0.7); c.stroke(); }
      const x = flip ? w * 0.2 : w * 0.45; c.save(); c.translate(x, 26); crest(c, 100); c.restore(); c.fillStyle = '#1b2433'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.font = font; c.fillText(text, x + 118, 78, w * 0.4);
    }; draw(); document.fonts.ready.then(() => { draw(); t.needsUpdate = true; }); return new T.MeshLambertMaterial({ map: t });
  };
  const sides = { 1: livery('সিলেট কৃষি বিশ্ববিদ্যালয়', '700 84px "Noto Sans Bengali",sans-serif', true), '-1': livery('Sylhet Agricultural University', '700 74px Roboto,sans-serif', false) }, door = [z1 - 1.42, z1 - 0.5];
  const skin = (s, a, b) => { box(0.06, sill - low, b - a, white, s * W, (sill + low) / 2, (a + b) / 2); const p = new T.PlaneGeometry(b - a, sill - low), u = p.attributes.uv; for (let i = 0; i < u.count; i++) { const q = a + (b - a) * (s > 0 ? 1 - u.getX(i) : u.getX(i)); u.setX(i, s > 0 ? (z1 - q) / len : (q - z0) / len); } const f = new T.Mesh(p, sides[s]); f.position.set(s * (W + 0.034), (sill + low) / 2, (a + b) / 2); f.rotation.y = s * Math.PI / 2; f.receiveShadow = true; g.add(f); };
  skin(-1, z0, z1); skin(1, z0, door[0]); skin(1, door[1], z1);
  const mat = (c, o) => new T.MeshLambertMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: T.DoubleSide }), tint = mat('#0c1518', 0.6), clear = mat('#9fc0c8', 0.24), back = mat('#10191c', 0.85), pane = (w, h, x, y, z, ry, m = tint, rx = 0) => { const q = new T.Mesh(new T.PlaneGeometry(w, h), m); q.position.set(x, y, z); q.rotation.set(rx, ry || 0, 0, 'YXZ'); g.add(q); };
  // the dark window band: tinted panes between black posts, every second one slid open; painted corner at the back
  for (const s of [-1, 1]) {
    const a = z0 + 0.62, b = s > 0 ? door[0] - 0.55 : z1 - 1.5, n = 7, w = (b - a) / n, x = s * W, Y = (sill + roof) / 2; box(0.06, roof - sill, 0.3, green, x, Y, z0 + 0.15); box(0.06, roof - sill, 0.32, yellow, x, Y, z0 + 0.46);
    for (let i = 0; i <= n; i++) box(0.05, roof - sill - 0.1, 0.09, dark, x, Y, a + i * w); box(0.05, 0.07, b - a, dark, x, sill + 0.03, (a + b) / 2); box(0.05, 0.12, b - a, dark, x, roof - 0.12, (a + b) / 2);
    for (let i = 0; i < n; i++) { const c = a + (i + 0.5) * w; if (i % 2) pane(w / 2, 1.05, x, Y, c - w / 4, Math.PI / 2); else pane(w, 1.05, x, Y, c, Math.PI / 2); box(0.03, 1.05, 0.03, '#30373a', x, Y, c); }
    if (s > 0) { box(0.07, roof - sill, 0.55, white, x, Y, door[0] - 0.275); box(0.07, roof - low, 0.5, white, x, (roof + low) / 2, z1 - 0.25); } else { box(0.07, 0.5, 1.5, dark, x, roof - 0.32, z1 - 0.75); pane(1.1, 0.72, x, sill + 0.36, z1 - 0.72, Math.PI / 2, clear); for (const z of [z1 - 1.36, z1 - 0.74, z1 - 0.12]) box(0.07, 0.8, 0.07, white, x, sill + 0.38, z); }
  }
  box(0.07, 0.35, 0.95, white, W, roof - 0.12, (door[0] + door[1]) / 2); box(0.55, 0.06, 0.88, '#6f7476', W - 0.24, 0.5, (door[0] + door[1]) / 2); box(0.4, 0.06, 0.88, '#6f7476', W - 0.55, 0.78, (door[0] + door[1]) / 2); box(0.03, 1.1, 0.03, '#d8c23a', W - 0.12, 1.6, door[1] - 0.08);
  { const h = new T.Mesh(new T.CylinderGeometry(W + 0.03, W + 0.03, len + 0.04, 24, 1, false, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ color: white })); h.scale.y = 0.13; h.position.set(0, roof, mid); h.castShadow = true; g.add(h); } box(W * 2 - 0.08, 0.04, len - 0.1, '#8b8e8c', 0, roof - 0.03, mid).material.emissive.set('#6f7472'); // the ceiling, lit by the windows
  // front: big windscreen, dark grille with its red bars, lamps, two mirrors reaching forward
  box(W * 2, 0.92, 0.1, white, 0, 0.98, z1); pane(W * 2 - 0.16, 1.62, 0, 2.25, z1 - 0.01, 0, clear); box(0.05, 1.6, 0.05, dark, 0, 2.25, z1); for (const s of [-1, 1]) box(0.12, 1.75, 0.1, white, s * (W - 0.05), 2.25, z1); box(W * 2, 0.3, 0.1, white, 0, roof - 0.03, z1);
  { const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 128; const t = new T.CanvasTexture(cv), draw = () => { const c = cv.getContext('2d'); c.clearRect(0, 0, 1024, 128); c.fillStyle = '#eef7fb'; c.fillRect(0, 0, 1024, 128); c.fillStyle = '#1f7fb5'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 84px "Noto Sans Bengali",sans-serif'; c.fillText('সিলেট কৃষি বিশ্ববিদ্যালয়', 512, 68, 980); t.needsUpdate = true; }; draw(); document.fonts.ready.then(draw); t.colorSpace = T.SRGBColorSpace; const m = new T.Mesh(new T.PlaneGeometry(2.1, 0.262), new T.MeshLambertMaterial({ map: t })); m.position.set(0, 2.92, z1 + 0.055); g.add(m); }
  box(1.15, 0.36, 0.05, dark, 0, 1.12, z1 + 0.05); for (const y of [1.02, 1.12, 1.22]) box(1.05, 0.035, 0.04, '#a5222b', 0, y, z1 + 0.08); box(W * 2 + 0.04, 0.09, 0.05, yellow, 0, 0.75, z1 + 0.05); box(W * 2 + 0.04, 0.09, 0.05, green, 0, 0.66, z1 + 0.05); box(W * 2 + 0.06, 0.24, 0.16, '#dfe3e3', 0, 0.48, z1 + 0.04); box(0.52, 0.13, 0.03, '#f6f6f2', 0, 0.48, z1 + 0.14);
  const lens = new T.MeshBasicMaterial({ color: '#fff6d8' }), tail = new T.MeshBasicMaterial({ color: '#c81e1e' }), amber = new T.MeshBasicMaterial({ color: '#f09a1c' }), lamp = (m, w, h, x, y, z) => { const q = new T.Mesh(new T.BoxGeometry(w, h, 0.05), m); q.position.set(x, y, z); g.add(q); };
  for (const s of [-1, 1]) { box(0.5, 0.26, 0.05, '#2b3033', s * 0.92, 1, z1 + 0.05); lamp(lens, 0.2, 0.17, s * 0.82, 1, z1 + 0.08); lamp(amber, 0.12, 0.17, s * 1.04, 1, z1 + 0.08); lamp(tail, 0.14, 0.4, s * 1.08, 1.3, z0 - 0.04); lamp(amber, 0.14, 0.12, s * 1.08, 1.6, z0 - 0.04); box(0.05, 0.05, 0.62, white, s * (W + 0.04), roof - 0.1, z1 + 0.28); box(0.24, 0.46, 0.09, white, s * (W + 0.02), 2.78, z1 + 0.56); box(0.6, 0.02, 0.02, dark, s * 0.5, 1.56, z1 + 0.07).rotation.z = s * 0.5; }
  // headlights: they burn with the rickshaws' lamps (RLAMP), one halo and one long pool on the road each
  for (const s of [-1, 1]) { const h = new T.Sprite(RL.halo), r = new T.Mesh(RL.pool, RL.road); h.position.set(s * 0.82, 1, z1 + 0.22); h.scale.setScalar(2.1); r.position.set(s * 0.95, 0.04, z1 - 1); r.scale.set(1.25, 1, 2); r.renderOrder = 5; g.add(h, r); }
  box(W * 2, 1.62, 0.08, white, 0, 1.2, z0); box(W * 2, 0.26, 0.09, green, 0, 1.5, z0 - 0.01); box(W * 2, 0.26, 0.09, yellow, 0, 1.24, z0 - 0.01); box(W * 2, 0.26, 0.09, green, 0, 0.98, z0 - 0.01); pane(W * 2 - 0.3, 0.98, 0, 2.52, z0 - 0.02, 0, back); box(W * 2, 0.24, 0.1, white, 0, roof - 0.08, z0); box(W * 2 + 0.04, 0.2, 0.14, '#dfe3e3', 0, 0.48, z0 - 0.04);
  // wheels: the front pair turns with the road
  const wheels = [], steer = [], wheel = (x, z, turn) => { const p = new T.Group(), w = new T.Group(); p.position.set(x, 0.52, z); p.add(w); M(new T.CylinderGeometry(0.52, 0.52, 0.29, 24).rotateZ(Math.PI / 2), '#17181a', 0, 0, 0, w); M(new T.CylinderGeometry(0.29, 0.29, 0.31, 16).rotateZ(Math.PI / 2), '#8d9396', 0, 0, 0, w); for (let i = 0; i < 4; i++) M(new T.BoxGeometry(0.32, 0.42, 0.05), '#5d6366', 0, 0, 0, w).rotation.x = i * Math.PI / 4; g.add(p); wheels.push(w); if (turn) steer.push(p); };
  for (const s of [-1, 1]) for (const k of [1, -1]) { const z = k * BUS.base / 2; wheel(s * (W - 0.1), z, k > 0); const a = new T.Mesh(new T.CircleGeometry(0.66, 24, 0, Math.PI), new T.MeshLambertMaterial({ color: '#111314' })); a.position.set(s * (W + 0.04), 0.46, z); a.rotation.y = s * Math.PI / 2; g.add(a); }
  // five rows of two, by the windows, and the driver on the right
  const spots = [], seatAt = (x, z, c, w) => { box(w, 0.11, 0.46, c, x, 1.5, z); box(w, 0.66, 0.09, c, x, 1.85, z - 0.27); box(w - 0.12, 0.42, 0.32, '#4a5053', x, 1.25, z - 0.04); const q = new T.Group(); q.position.set(x, 0.66, z + 0.82); g.add(q); return q; };
  for (let r = 0; r < 5; r++) for (const s of [1, -1]) spots.push(seatAt(s * 0.76, z1 - 3.45 - r * 1.25, '#1f5f8f', 0.74));
  { const q = seatAt(-0.66, z1 - 1.25, dark, 0.52), d = makePerson('#d9d4c3', '#3a3f45'); sit(d, q); d.userData.busy = true; d.userData.a.rotation.x = d.userData.b.rotation.x = -1.15; M(new T.TorusGeometry(0.22, 0.024, 6, 20), dark, -0.66, 1.86, z1 - 0.7).rotation.x = -0.9; box(W * 2 - 0.2, 0.3, 0.32, '#3b4144', 0, 1.42, z1 - 0.24); }
  // two strips of light under the ceiling; at night seats, floor and dashboard shine a little, and the window band glows from outside
  const WARM = new T.Color(0.86, 0.72, 0.5), strip = new T.MeshBasicMaterial({ color: '#d9dcd6' }), inner = [], shell = []; g.children.forEach(m => { if (m.isMesh && m.geometry.type === 'BoxGeometry' && m.material.isMeshLambertMaterial) (Math.abs(m.position.x) < W - 0.2 && m.position.z < z1 - 0.12 && m.position.z > z0 + 0.1 ? inner : shell).push([m.material, m.material.color.clone(), m.material.emissive.clone()]); });
  for (const s of [-1, 1]) { const m = new T.Mesh(new T.BoxGeometry(0.16, 0.03, len - 1.4), strip); m.position.set(s * 0.42, roof - 0.07, mid); g.add(m); }
  g.userData = { wheels, steer, spots, light(on, inside) { strip.color.set(on ? '#fff4d6' : '#d9dcd6'); inner.forEach(([m, c, e]) => { if (on) m.emissive.copy(c).multiply(WARM); else m.emissive.copy(e); }); shell.forEach(([m, c, e]) => { if (on && inside) m.emissive.copy(c).multiply(WARM); else m.emissive.copy(e); }); tint.emissive.set(on && !inside ? '#b98a45' : '#000'); back.emissive.copy(tint.emissive); }, glass(inside) { tint.opacity = inside ? 0.1 : 0.6; back.opacity = inside ? 0.12 : 0.85; clear.opacity = inside ? 0.06 : 0.24; } }; return g;
}

function makeBus(X) {
  const T = THREE, { W, P, A, N, scene, cam, ext, $, el, num, others, nameOf } = X;
  // ---------- the way, from the real road network
  const nd = (x, y) => W.nearNode(x, y), hop = l => { let r = []; for (let i = 1; i < l.length; i++) r = r.concat(A.route(l[i - 1], l[i]).p.slice(i > 1 ? 1 : 0)); return r.map(p => [p[0], p[1]]); };
  const cum = p => { let d = 0; return p.map((q, i) => d += i ? Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0); };
  // points a metre apart, corners rounded so that a long bus gets round them
  const soft = (p, k = 5) => { const c = cum(p), L = c[c.length - 1], n = Math.round(L), q = []; for (let i = 0, j = 1; i <= n; i++) { const d = L * i / n; while (j < p.length - 1 && c[j] < d) j++; const t = (d - c[j - 1]) / (c[j] - c[j - 1] || 1); q.push([p[j - 1][0] + (p[j][0] - p[j - 1][0]) * t, p[j - 1][1] + (p[j][1] - p[j - 1][1]) * t]); }
    let r = q; for (let z = 0; z < 2; z++) r = r.map((_, i) => { const m = Math.min(k, i, r.length - 1 - i); let x = 0, y = 0; for (let j = -m; j <= m; j++) { x += r[i + j][0]; y += r[i + j][1]; } return [x / (2 * m + 1), y / (2 * m + 1)]; }); return r; };
  // on the wide road outside it keeps to the left, as everybody does here
  const left = (p, f) => p.map((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, o = f(q); return [q[0] - (b[1] - a[1]) / l * o, q[1] + (b[0] - a[0]) / l * o]; });
  const ways = { nd, hop, cum, soft, left }; let way = null;
  const plan = () => {
    const { nd, hop, cum, soft, left } = ways;
    const G = W.gate.node, out = q => q[0] > 120 || q[1] < -150 ? 1.9 : 0, side = (p, f = () => 1.9) => left(soft(p, 2), f);
    // out of the garage, which opens to the north, along its lane through the wall and up the road to gate 1
    const park = [[138.5, -309], [137.66, -303.7]], stand = [[-124, -51.4], [-134, -51.3], [-143, -51.6]];
    const inn = [...park, [137, -299.8], [137.5, -296], [139.8, -293], [144, -291.6], [150, -291.2], [165, -290.8], [187, -290.6], [194, -290.5], [199, -289.8], [202, -286.6], [201.4, -281.5], ...side(hop([nd(198, -267), nd(136, -75), nd(124, -27), G, nd(-95, -45)]), out), [-110, -48], [-117, -50.6], ...stand];
    const back = [[-143, -51.6], [-134, -51.3], [-129, -51.8], [-125, -55], [-123, -61], [-122.6, -70], [-122, -80], [-121.4, -88]];
    const pave = [[-112, -51.8], [-95, -51.3], [-50, -48.6], [18, -43.4], [50, -40.6], [62.5, -39.8], [67.5, -37.2], [73, -33], [79, -31], [90, -30.2]], go = side([[-121.4, -88], [-122, -80], [-122.6, -68], [-121.5, -59.5], [-117, -54.2], ...pave, ...hop([G, nd(124, -27), nd(136, -75), nd(-215, -945)])], out);
    // at Madani: left into the main road, backwards past the mouth of Alurtol road, then left into it again
    const J = [-247.2, -970.6], al = W.mj, se = s => [J[0] + s * 0.819 + 1.9 * 0.573, J[1] - s * 0.573 + 1.9 * 0.819], nw = s => [J[0] - s * 0.698 + 1.9 * 0.715, J[1] + s * 0.715 + 1.9 * 0.698];
    const meet = (a, b, c, d) => { const x = b[0] - a[0], y = b[1] - a[1], u = d[0] - c[0], v = d[1] - c[1], k = ((c[0] - a[0]) * v - (c[1] - a[1]) * u) / (x * v - y * u); return [a[0] + x * k, a[1] + y * k]; };
    // a round corner of radius r at C, coming from A and going to B
    const round = (A, C, B, r) => { const un = p => { const l = Math.hypot(p[0] - C[0], p[1] - C[1]); return [(p[0] - C[0]) / l, (p[1] - C[1]) / l]; }, u = un(A), v = un(B), th = Math.acos(u[0] * v[0] + u[1] * v[1]), d = r / Math.tan(th / 2), m = [u[0] + v[0], u[1] + v[1]], ml = Math.hypot(...m), o = r / Math.sin(th / 2), c = [C[0] + m[0] / ml * o, C[1] + m[1] / ml * o], a0 = Math.atan2(C[1] + u[1] * d - c[1], C[0] + u[0] * d - c[0]), a1 = Math.atan2(C[1] + v[1] * d - c[1], C[0] + v[0] * d - c[0]), da = Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0)); return Array.from({ length: 9 }, (_, i) => { const w = a0 + da * i / 8; return [c[0] + r * Math.cos(w), c[1] + r * Math.sin(w)]; }); };
    const o1 = al(32, 1.9), o2 = al(16, 1.6), c1 = meet(o1, o2, se(5), se(15)), i1 = al(16, 4.9), i2 = al(32, 5.4), c2 = meet(i1, i2, nw(0), nw(10));
    const past = [...go.slice(-8), o1, ...round(o1, c1, se(24), 9), se(20), se(25)], turn = [se(25), se(20), se(10), se(3), nw(4), nw(10), nw(19)];
    const home = [nw(19), nw(14), ...round(nw(14), c2, i2, 9), i2, ...side(hop([nd(-219, -948.6), nd(186, -507), nd(212, -322)]), q => Math.hypot(q[0] - 182, q[1] + 512) < 16 ? 0.5 : 1.9).filter(q => q[0] > -216), [209, -304], [206.6, -297], [203.4, -292.4], [198.5, -290.4], [190, -290.6], [165, -291], [150, -291.4], [135, -291.5], [122, -291.7]];
    const into = [[122, -291.7], [129, -291.6], [133.2, -292.7], [136.1, -295.6], [137.1, -299.6], ...park.slice().reverse()];
    // the way home is cut in two where the bus stands before gate 4; the second part starts with the back axle where it stood
    const hm = soft(home, 3), hc = cum(hm), hi = hm.reduce((b, q, i) => Math.hypot(q[0] - 209.6, q[1] + 309) < Math.hypot(hm[b][0] - 209.6, hm[b][1] + 309) ? i : b, 0); let hj = hi; while (hc[hi] - hc[hj] < BUS.base + 0.001) hj--; const hk = (hc[hi] - BUS.base - 0.001 - hc[hj]) / (hc[hj + 1] - hc[hj]), rear = [hm[hj][0] + (hm[hj + 1][0] - hm[hj][0]) * hk, hm[hj][1] + (hm[hj + 1][1] - hm[hj][1]) * hk];
    const legs = [soft(inn, 3), soft(back, 2), soft(go, 4), soft(past, 2), soft(turn, 1), hm.slice(0, hi + 1), [rear, ...hm.slice(hj + 1)], soft(into, 1)].map((p, i) => ({ p, c: cum(p), rev: i === 1 || i === 4 || i === 7 }));
    // speeds: slow in bends, on the campus and backwards, with an even hand on pedal and brake
    legs.forEach(l => {
      const n = l.p.length, v = l.p.map((q, i) => { const a = l.p[Math.max(0, i - 4)], b = l.p[Math.min(n - 1, i + 4)], t = Math.atan2(q[1] - a[1], q[0] - a[0]), u = Math.atan2(b[1] - q[1], b[0] - q[0]), k = Math.abs(Math.atan2(Math.sin(u - t), Math.cos(u - t))) / 4; return Math.min(l.rev ? 2.6 : q[0] < 118 && q[1] > -150 ? 6.5 : q[0] < 196 && q[0] > 100 && q[1] < -280 && q[1] > -320 ? 6 : 19, k > 0.005 ? Math.sqrt(2.4 / k) : 99); }), s = l.c;
      l.a = s.findIndex(d => d >= BUS.base); v[l.a] = 0.25; v[n - 1] = 0.25; for (let i = l.a + 1; i < n; i++) v[i] = Math.min(v[i], Math.sqrt(v[i - 1] ** 2 + 2 * 1.7 * (s[i] - s[i - 1]))); for (let i = n - 2; i >= l.a; i--) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] ** 2 + 2 * 2 * (s[i + 1] - s[i])));
      l.v = v; l.t = s.map(() => 0); for (let i = l.a + 1; i < n; i++) l.t[i] = l.t[i - 1] + 2 * (s[i] - s[i - 1]) / (v[i] + v[i - 1]); l.T = l.t[n - 1];
    });
    // time 0 is the moment it stops at the TSC. It leaves the garage two minutes before the quarter of an hour and the TSC on the quarter, or as soon after it as everybody had a minute to get on
    const zero = BUS.lead - legs[0].T, t1 = Math.max(60, zero), t2 = t1 + legs[1].T, t3 = t2 + legs[2].T, gate = legs[0].t[legs[0].p.reduce((b, q, i) => Math.hypot(q[0] - W.gate.x, q[1] - W.gate.y) < Math.hypot(legs[0].p[b][0] - W.gate.x, legs[0].p[b][1] - W.gate.y) ? i : b, 0)] - legs[0].T;
    // t4 leaves Madani, t7 stands at gate 4, tl leaves it for the garage, t8 is home
    const t4 = t3 + BUS.end, t5 = t4 + legs[3].T, t6 = t5 + legs[4].T, t7 = t6 + legs[5].T, tl = t7 + BUS.drop, t9 = tl + legs[6].T;
    const last = legs[2], o = last.p.findIndex(q => q[0] > W.gate.x); return { zero, out: last.t[Math.max(0, o)], legs, t0: -legs[0].T, gate, t1, t2, t3, t4, t5, t6, t7, tl, t9, t8: t9 + legs[7].T };
  };
  const spot = (l, d) => { let a = 0, b = l.c.length - 1; while (b - a > 1) { const m = (a + b) >> 1; l.c[m] > d ? b = m : a = m; } const k = Math.max(0, Math.min(1, (d - l.c[a]) / (l.c[b] - l.c[a] || 1))); return [l.p[a][0] + (l.p[b][0] - l.p[a][0]) * k, l.p[a][1] + (l.p[b][1] - l.p[a][1]) * k]; };
  const pose = (l, t) => { // both axles stay on the way; the body follows them
    let a = l.a, b = l.t.length - 1; while (b - a > 1) { const m = (a + b) >> 1; l.t[m] > t ? b = m : a = m; } const k = Math.max(0, Math.min(1, (t - l.t[a]) / (l.t[b] - l.t[a] || 1))), v = l.v[a] + (l.v[b] - l.v[a]) * k, d = l.c[a] + (l.c[b] - l.c[a]) * k, h = spot(l, d), r = spot(l, d - BUS.base), f = l.rev ? r : h, e = l.rev ? h : r, w = Math.atan2(f[1] - e[1], f[0] - e[0]), n = spot(l, l.rev ? d - BUS.base - 1 : d + 1), s = Math.atan2(n[1] - f[1], n[0] - f[0]) - w;
    return { x: (f[0] + e[0]) / 2, y: (f[1] + e[1]) / 2, a: w, v: l.rev ? -v : v, s: Math.max(-0.6, Math.min(0.6, Math.atan2(Math.sin(s), Math.cos(s)))), d: l.rev ? -d : d };
  };
  // Stops on request. Whoever wants to get off writes the moment into the bus's own room, a little ahead, so that every page brakes at the same place; riders pass on the stops they know of.
  // From those moments alone each page works out how far the timetable has got: brake, stand, pull away.
  const HOLD = 6, UP = 3; let stops = [], room = null, mine = false;
  const warp = t => {
    let lost = 0, free = -1e9, shut = -1e9; for (const w0 of stops) {
      if (w0 < shut) continue; const w = Math.max(w0, free), at = w - lost; if (t <= w) break; if ((at > -4 && at < way.t1) || (at > way.t3 - 5 && at < way.t4) || at > way.t7 - 5 || at < way.t0 + 3) continue;
      const v = Math.abs(sched(at).v), T = Math.max(1.2, Math.min(4.2, v / 4.5)), x = t - w, half = at + T / 2; if (x < T) return [at + x - x * x / (2 * T), 1 - x / T]; if (x < T + HOLD) return [half, 0, x - T]; if (x < T + HOLD + UP) { const y = x - T - HOLD; return [half + y * y / (2 * UP), y / UP]; }
      shut = w + T + HOLD; free = shut + UP; lost += T / 2 + HOLD + UP / 2;
    }
    return [t - lost, 1];
  };
  const known = l => { const n = stops.length; for (const w of l) if (typeof w === 'number' && isFinite(w) && w > -200 && w < 900 && stops.length < 24 && !stops.includes(w)) stops.push(w); if (stops.length === n) return; stops.sort((a, b) => a - b); if (seat >= 0 || mine) tellStops(); };
  const tellStops = () => { if (X.B() && room && stops.length) X.B().fast(room.id, Object.fromEntries(stops.map((w, i) => ['s' + i.toString(36), w]))); };
  const enter = b => { // one room for each bus
    if (room && (room.k !== b.k || !!X.B() !== room.net)) { if (room.off) room.off(); if (room.k !== b.k) { stops = []; mine = false; } room = null; } if (room || !b.on) return;
    const id = 'bus' + b.k.toString(36); room = { k: b.k, id, net: !!X.B() }; if (X.B()) room.off = X.B().onFast(id, (_, d) => known(Object.entries(d || {}).filter(([k]) => /^s[0-9a-n]$/.test(k)).map(([, w]) => w)));
  };
  const E = BUS.every * 1000, clock = () => X.now();
  const sched = t => { const q = t < 0 ? pose(way.legs[0], t - way.t0) : t < way.t1 ? pose(way.legs[0], 1e6) : t < way.t2 ? pose(way.legs[1], t - way.t1) : t < way.t4 ? pose(way.legs[2], Math.min(t, way.t3) - way.t2) : t < way.t5 ? pose(way.legs[3], t - way.t4) : t < way.t6 ? pose(way.legs[4], t - way.t5) : t < way.tl ? pose(way.legs[5], Math.min(t, way.t7) - way.t6) : t < way.t9 ? pose(way.legs[6], t - way.tl) : pose(way.legs[7], Math.min(t, way.t8) - way.t9); if ((t >= 0 && t < way.t1) || (t >= way.t3 && t < way.t4) || (t >= way.t7 && t < way.tl) || t >= way.t8) q.v = 0; return q; };
  const at = now => { // where the bus is; t counts the timetable's seconds from its stop at the TSC, wall the real ones
    way = way || plan(); const k = Math.floor((now + BUS.lead * 1000) / E); let t = (now - k * E) / 1000 + way.zero; const wall = t; let r = 1, hold; if (room && room.k === k && stops.length) [t, r, hold] = warp(t); const o = { k, t, wall, next: (k + (t > way.t1 ? 1 : 0)) * E + (way.t1 - way.zero) * 1000 };
    const q = sched(t); q.v *= r;
    return Object.assign(o, q, { on: true, hold, part: t < 0 ? 'in' : t < way.t1 ? 'tsc' : t < way.t3 ? 'go' : t < way.t4 ? 'end' : t < way.t7 ? 'back' : t < way.tl ? 'gate' : t < way.t8 ? 'in4' : 'home' });
  };

  // ---------- drawing
  let body = null, inside = true, fresh = false, asked = false, trip = 0, lap = 0, seat = -1, shine = -1, now = { on: false }, told = 0, shown = 0; const men = new Map(), names = new Map();
  const show = (b, dt) => {
    if (!b.on) { if (body) body.visible = false; return; } if (!body) { body = makeBusBody(W.crest); scene.add(body); }
    const c = Math.cos(b.a), s = Math.sin(b.a), h = (u, v) => W.H(b.x + c * u - s * v, b.y + s * u + c * v), f = h(BUS.base / 2, 0), r = h(-BUS.base / 2, 0), l = h(0, 1), g = h(0, -1); body.visible = Math.hypot(b.x - cam.position.x, b.y + cam.position.z) < 700; body.position.set(b.x, (f + r) / 2 + 0.08, -b.y); body.rotation.set(-Math.atan2(f - r, BUS.base), b.a + Math.PI / 2, Math.atan2(l - g, 2), 'YXZ');
    body.userData.wheels.forEach(w => { w.rotation.x = b.d / 0.47; }); body.userData.steer.forEach(p => { p.rotation.y = b.s; }); { const k = A.dark() ? seat >= 0 && inside ? 2 : 1 : 0; if (k !== shine) { shine = k; body.userData.light(k > 0, k === 2); } }
  };
  const place = (man, i) => { const q = body.userData.spots[i]; if (man.parent !== q) { sit(man, q); } };
  const riders = () => others().filter(p => p.d.m === 'bus' && num(p.d.s) >= 0 && num(p.d.s) < BUS.seats), taken = () => new Set(riders().map(p => Math.floor(num(p.d.s))));
  const freeSeat = () => { const t = taken(); for (let i = 0; i < BUS.seats; i++) if (!t.has(i)) return i; return -1; };
  const drawRiders = b => {
    const live = new Set(), v = new T.Vector3(); if (b.on && !X.alone()) riders().forEach(p => {
      live.add(p.key); const girl = num(p.d.f) === 1; let m = men.get(p.key); if (!m || m.girl !== girl) { if (m) m.man.removeFromParent(); m = { man: makePerson(...X.look(girl)), girl, e: m ? m.e : el('span', 'p') }; m.man.userData.busy = true; men.set(p.key, m); $('tags').append(m.e); m.e.onclick = () => X.tap(p.key); } const n = nameOf(p.d); if (m.n !== n) m.e.textContent = m.n = n; m.e.className = 'p f' + (girl ? 1 : 0); place(m.man, Math.floor(num(p.d.s)));
      m.man.getWorldPosition(v); v.y += 1.8; const d = v.distanceTo(cam.position); v.project(cam); const on = body.visible && v.z < 1 && Math.abs(v.x) < 1.1 && d < 60; m.e.style.display = on ? '' : 'none'; if (on) m.e.style.transform = `translate(${(v.x + 1) / 2 * innerWidth | 0}px,${(1 - v.y) / 2 * innerHeight - 14 | 0}px) translateX(-50%)`;
    });
    men.forEach((m, k) => { if (!live.has(k)) { m.man.removeFromParent(); m.e.remove(); men.delete(k); } });
  };

  // ---------- getting on and off
  const free = () => (A.mode() === 'walk' || A.mode() === 'ride') && !ext.race && !ext.lock, near = b => b.on && (b.part === 'tsc' || (go(b) && Math.hypot(b.x - P.x, b.y - P.y) < (b.part === 'end' ? 30 : 18))), go = b => b.on && way.t7 > b.t && !(b.t > way.t3 - 1 && b.t < way.t3 + 1), end = () => lap ? way.t7 : way.t3; // while it stands at the TSC anybody may get on from where they are
  const on = () => {
    const b = at(clock()); if (!free() || !go(b)) return; const s = freeSeat(); if (s < 0) return A.hint(tr('বাস ভরে গেছে, ১০ জন উঠে পড়েছে। পরের বাস ১৫ মিনিট পরে।'), 5000);
    seat = s; trip = b.k; lap = b.t >= way.t3 ? 1 : 0; asked = false; now = b; tellStops(); show(b); inside = true; A.setMode('bus'); view(); P.x = b.x; P.y = b.y; P.a = P.cam = b.a; A.snap(); A.hint(tr(lap ? 'বাসে উঠে বসেছো। ৪ নং গেট পর্যন্ত ফিরবে, যেখানে খুশি নামতে পারো।' : 'বাসে উঠে বসেছো। মাদানী পর্যন্ত যাবে, যেখানে খুশি নামতে পারো।'), 6000);
  };
  const view = () => { body.userData.glass(inside); $('bv').textContent = tr(inside ? 'বাইরে থেকে দেখো' : 'ভেতর থেকে দেখো'); A.look(inside ? innerWidth < innerHeight ? -0.11 - spotX() * 0.275 : (innerHeight < 481 ? -0.28 : 0) - spotX() * 0.17 : 0); hang(); A.snap(); }, spotX = () => Math.sign(body.userData.spots[seat].position.x); // sits looking ahead, at the television over the aisle
  // a television under the ceiling over the aisle, a little ahead of my own seat
  let tv = null; const hang = () => { const q = body.userData.spots[seat].position, up = innerWidth < innerHeight; if (!tv) { tv = makeTV(0.95, 0.17); tv.rotation.y = Math.PI; } body.add(tv); tv.visible = inside; tv.position.set(0, 2.73, q.z - 0.74 + (up ? 2.4 : 1.95)); };
  // a page that slept past the last stop wakes up there
  // called by the map when the mode changes away from the bus: stand beside its door, on the left
  const stands = b => b.on && !b.v && (b.part === 'tsc' || b.part === 'end' || b.hold > 0.4);
  const ask = () => { // I want to get off: at once when it stands, otherwise the bus is asked to stop
    if (seat < 0) return; const b = now; if (stands(b)) return A.setMode('walk', 1); if (asked) return; asked = true; Snd.say('nambo', {}, 'knock');
    if (b.t < 0 && b.t > -5) return A.hint(tr('টিএসসি এসে গেছে। বাস থামলেই নামবে।'), 4000); if (b.t > end() - 6) return A.hint(tr(lap ? '৪ নং গেট এসে গেছে। বাস থামলেই নামবে।' : 'মাদানী এসে গেছে। বাস থামলেই নামবে।'), 4000); A.hint(tr('ড্রাইভারকে বলা হয়েছে। বাস থামলেই নামবে।'), 4000); if (b.hold != null) return; mine = true; const w = +(b.wall + 0.6).toFixed(2); known([w]);
  };
  const off = () => { if (seat < 0) return; seat = -1; if (tv) tv.visible = false; asked = false; body.userData.glass(false); const b = now.on && now.k === trip && now.t < (lap ? way.tl : way.t4) ? now : pose(way.legs[lap ? 5 : 2], 1e6); A.beside(b.x, b.y, b.a, [2.1, 2.7, 3.6]); P.cam = P.a; };
  // how long until it drives on: over the buttons for whoever sits in it, over its roof for people around
  let sign = null; const leaves = b => {
    const t = b.part === 'tsc' ? way.t1 - b.t : b.part === 'end' ? way.t4 - b.t : b.hold != null && b.hold > 0 ? HOLD - b.hold : -1, s = t > 0 ? tr('বাস ছাড়বে {t} সেকেন্ড পরে', { t: bn(Math.ceil(t)) }) : '', q = $('bq'), mine = s && seat >= 0; if (q.hidden === !!mine) q.hidden = !mine; if (mine && q.textContent !== s) q.textContent = s;
    let on = s && seat < 0 && body && body.visible && !X.busy() && (A.mode() === 'walk' || A.mode() === 'ride'); if (on) { const v = body.position.clone(); v.y += 4.1; const d = v.distanceTo(cam.position); v.project(cam); on = d < 90 && v.z < 1 && Math.abs(v.x) < 1.1; if (on) { if (!sign) { sign = el('span', 'p big'); $('tags').append(sign); } if (sign.textContent !== s) sign.textContent = s; sign.style.transform = `translate(${(v.x + 1) / 2 * innerWidth | 0}px,${(1 - v.y) / 2 * innerHeight | 0}px) translateX(-50%)`; } } if (sign) sign.style.display = on ? '' : 'none';
  };
  const words = b => {
    leaves(b);
    const m = $('bo'), t = b.part === 'tsc' ? Math.max(0, Math.ceil(way.t1 - b.t)) : b.part === 'end' ? Math.max(0, Math.ceil(way.t4 - b.t)) : 0; let s = '';
    if (seat >= 0) s = tr(asked ? 'বাস থামছে…' : 'বাস থেকে নামো'); else if (free() && near(b) && !X.busy() && $('pg').hidden) { const n = taken().size; s = n >= BUS.seats ? tr('বাস ভরা ({n}/১০)', { n: bn(n) }) : t ? tr('বাসে ওঠো ({n}/১০) · ছাড়বে {t} সে পরে', { n: bn(n), t: bn(t) }) : tr('বাসে ওঠো ({n}/১০)', { n: bn(n) }); } if ($('bv').hidden === seat >= 0) $('bv').hidden = seat < 0;
    if (m.hidden === !!s) m.hidden = !s; if (s && m.textContent !== s) m.textContent = s;
  };
  $('bo').onclick = () => { if (seat >= 0) ask(); else on(); A.focus(); };
  $('bv').onclick = () => { if (seat < 0) return; inside = !inside; view(); A.focus(); };
  const hm = t => { const d = new Date(t + 6 * 36e5), h = d.getUTCHours(); return bn(h % 12 || 12) + ':' + bn(String(d.getUTCMinutes()).padStart(2, '0')); }; // clock time in Bangladesh
  const news = b => { // where it is now, or when it comes
    const m = Math.max(1, Math.ceil((b.next - clock()) / 60000)); if (b.part === 'tsc') return tr('বাস এখন টিএসসিতে দাঁড়িয়ে আছে, ছাড়বে {t} সেকেন্ড পরে।', { t: bn(Math.max(0, Math.ceil(way.t1 - b.t))) });
    return tr({ go: 'বাস এখন মাদানীর পথে। ', end: 'বাস এখন মাদানীতে। ', back: 'বাস মাদানী থেকে ৪ নং গেটে ফিরছে। ', gate: 'বাস ৪ নং গেটে নামিয়ে দিচ্ছে। ', in4: 'বাস গ্যারেজে ঢুকছে। ', home: 'বাস এখন গ্যারেজে। ', in: 'বাস গ্যারেজ থেকে টিএসসিতে আসছে। ' }[b.part]) + tr('টিএসসি থেকে পরের বাস ছাড়বে {h}-এ, আর {m} মিনিট বাকি।', { h: hm(b.next), m: bn(m) });
  };
  const card = () => { if ($('bcard').hidden) return; const r = go(at(clock())) && seat < 0; $('bw').textContent = tr(r ? 'বাসে ওঠো' : 'টিএসসিতে নিয়ে চলো'); $('bw').ride = r; const s = news(at(clock())); if ($('bs').textContent !== s) $('bs').textContent = s; };
  $('bu').onclick = () => { if (ext.race) return; X.sheet(null); $('bcard').hidden = false; card(); $('bw').focus(); };
  $('bz').onclick = () => { $('bcard').hidden = true; A.focus(); };
  $('bw').onclick = () => { $('bcard').hidden = true; if (seat >= 0) return; if ($('bw').ride) return on(); const p = W.places.find(p => p.name.includes('টিএসসি')); if (p) A.go(p); };

  // the horn: at the gate, on reaching the stop, before leaving, out through the gate, and whenever somebody stands in its way
  const met = new Map(); let heard = null, beep = 0, held = null, called = 0; const noise = b => {
    const t = b.t, was = heard; heard = b.on ? t : null; if (!b.on || b.part === 'home') return Snd.loop('engine', null); const v = Math.abs(b.v), aboard = seat >= 0, at = { x: b.x, y: b.y }, n = performance.now();
    Snd.loop('engine', aboard ? { vol: inside ? 0.2 : 0.26, rate: 0.8 + v * 0.045 } : { ...at, vol: 0.5, rate: 0.8 + v * 0.045, reach: 75 });
    if (was != null && t > was && t - was < 2) for (const [s, least] of [[way.gate - 2.5, 0.12], [-3, 0.1], [way.t1 - 4, 0.1], [way.t4 - 4, 0.1], [way.t2 + way.out - 4, 0]]) if (was < s && t >= s) Snd.horn(aboard ? { vol: 0.55 } : { ...at, least });
    // the helper's calls: at the stop, before leaving, on a requested stop and after it, at the last stop
    const say = (k, f) => Snd.say(k, aboard ? { vol: 0.8 } : { ...at, reach: 45 }, f), pass = s => was != null && was < s && t >= s && t - was < 2;
    if (b.part === 'tsc' && t < way.t1 - 14 && n - called > 24000) { called = n; say('utho'); } if (b.part === 'end' && t < way.t4 - 14 && n - called > 24000) { called = n; say('utho'); } if (pass(way.t4 - 12)) say('chharbe'); if (pass(way.t4 + 0.4)) say('jan', 'knock'); if (pass(way.t1 - 12)) say('chharbe'); if (pass(way.t1 - 6)) say('charo'); if (pass(way.t1 + 0.4)) say('jan', 'knock'); if (pass(way.t3 - 5)) say('shesh'); if (b.hold != null && held == null) say('thamen'); if (b.hold == null && held != null) say('jan', 'knock'); held = b.hold;
    // it hoots at every vehicle and everybody it meets ahead, once each, with a pause in between
    if (v > 2 && n - beep > 4000) {
      const c = Math.cos(b.a) * Math.sign(b.v), s = Math.sin(b.a) * Math.sign(b.v), far = 12 + v * 1.6, see = (id, x, y, w) => { const u = (x - b.x) * c + (y - b.y) * s; return u > 5 && u < far && Math.abs((y - b.y) * c - (x - b.x) * s) < w && n - (met.get(id) ?? -1e9) > 12000 && id; };
      let id = free() && see('me', P.x, P.y, 3.4); if (!id) for (const [i, q] of A.npc.entries()) if (id = see('n' + i, q.g.position.x, -q.g.position.z, 3.2)) break; if (!id && !X.alone()) for (const p of others()) if ((p.d.m === 'walk' || p.d.m === 'ride') && (id = see(p.key, num(p.d.x), num(p.d.y), 3.4))) break; if (!id && ext.cars) for (const [k, q] of ext.cars.live) if (id = see(k, q.x, q.y, 4.6)) break;
      if (id) { beep = n; if (met.size > 200) met.clear(); met.set(id, n); Snd.horn({ ...(aboard ? { vol: 0.42 } : at), beats: Math.random() < 0.5 ? [[0, 0.16], [0.26, 0.2]] : [[0, 0.32]] }); }
    }
  };

  return {
    get seat() { return seat; }, get now() { return now; }, at, off, ways, sched, plan: () => way = way || plan(), names,
    mine(me) { if (seat >= 0 && body) { place(me, seat); me.visible = !inside; } }, ask, test: known, get stops() { return stops; }, get inside() { return seat >= 0 && inside; }, get tv() { return seat >= 0 && inside ? tv : null; }, words() { if (seat >= 0) $('bv').textContent = tr(inside ? 'বাইরে থেকে দেখো' : 'ভেতর থেকে দেখো'); card(); },
    // the view from my seat; the bus is put in its place first, so that the two never drift apart
    eye(yaw, pitch, cp, ct) { now = at(clock()); fresh = true; show(now); if (!now.on) return; body.updateMatrixWorld(true); const q = body.userData.spots[seat].position, a = yaw, z = Math.max(-0.9, Math.min(0.45, 0.2 - pitch)); cp.set(q.x * 0.9, 2.44, q.z - 0.74); ct.set(cp.x + Math.sin(a) * Math.cos(z), cp.y + Math.sin(z), cp.z + Math.cos(a) * Math.cos(z)); body.localToWorld(cp); body.localToWorld(ct); },
    tick() { // once a second: two people on one seat, a call to the stop
      card(); const b = at(clock()); if (seat >= 0 && X.key() && riders().some(p => Math.floor(num(p.d.s)) === seat && p.key < X.key())) { const s = freeSeat(); if (s < 0) { A.setMode('walk', 1); A.hint(tr('বাস ভরে গেছে, ১০ জন উঠে পড়েছে। পরের বাস ১৫ মিনিট পরে।'), 5000); } else { seat = s; view(); } }
      if (told !== b.k && b.on && b.t > way.gate && b.t < way.t1 - 15) { if (free() && !X.busy()) { told = b.k; A.hint(tr(b.t < 0 ? 'সিকৃবির বাস ১ নং গেট দিয়ে ঢুকছে। টিএসসি থেকে উঠতে পারবে।' : 'সিকৃবির বাস টিএসসিতে দাঁড়িয়ে আছে। উঠতে চাইলে চলে এসো।'), 6000); } }
    },
    frame(dt) {
      const b = fresh ? now : now = at(clock()); fresh = false; enter(b); show(b); noise(b); if (seat >= 0 && asked && stands(b)) { A.setMode('walk', 1); A.hint(tr('নেমে গেছো। বাস আবার চলবে।'), 4000); } drawRiders(b); words(b);
      if (seat >= 0) { if (!b.on || b.k !== trip || b.t >= end()) { const w = b.k === trip && b.part === (lap ? 'gate' : 'end'); A.setMode('walk', 1); A.hint(tr(!w ? 'বাস চলে গেছে।' : lap ? '৪ নং গেট চলে এসেছি। বাস এখন গ্যারেজে ঢুকবে।' : 'মাদানী চলে এসেছি। ফিরতে চাইলে আবার ওঠো, বাস ৪ নং গেট পর্যন্ত যাবে।'), 6000); return; } P.x = b.x; P.y = b.y; P.a = b.a; P.v = b.v; return; }
      if (!b.on) return; const c = Math.cos(b.a), s = Math.sin(b.a), z = BUS.base / 2, side = (x, y) => [(x - b.x) * c + (y - b.y) * s, (y - b.y) * c - (x - b.x) * s];
      if (free()) { // nobody can stand inside it: it pushes them gently aside
        const r = A.mode() === 'ride' ? 1 : 0.4, [u, v] = side(P.x, P.y), f = z + BUS.front + r, g = -z - BUS.back - r, h = BUS.half + r; if (u < f && u > g && Math.abs(v) < h) { const d = h - Math.abs(v), k = v < 0 ? -1 : 1, e = f - u, w = u - g, [du, dv] = !b.v && Math.min(e, w) < d ? [e < w ? e : -w, 0] : [0, d * k]; A.shove(du * c - dv * s, du * s + dv * c); P.v *= 0.8; }
      }
      A.npc.forEach(n => { const p = n.g.position, [u, v] = side(p.x, -p.z); if (Math.abs(u) > z + 7 || Math.abs(v) > 2.6) return; const e = Math.max(0, Math.min(1, (z + 7 - Math.abs(u)) / 4)), t = (v < 0 ? -1 : 1) * (n.rk ? 2.6 : 2), d = (t - v) * e * e * (3 - 2 * e); if (Math.abs(t) < Math.abs(v)) return; p.x -= d * s; p.z -= d * c; });
    }
  };
}
