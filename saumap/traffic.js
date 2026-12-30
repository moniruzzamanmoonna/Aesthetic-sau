// Private cars and motorbikes on the road between Madani and the eco park, both ways, keeping left.
// Who drives when follows from the server's clock, so everybody sees the same ones and nothing is stored. Only close to the viewer do they brake for the bus, for people and for each other.
const TRAFFIC = { gap: 4.5, full: 0.21, bikes: 0.7, top: 13, see: 260 };

// one shape out of many coloured pieces, so that a vehicle costs one draw call; faces +z like the bus, its left side is +x
const fuse = list => {
  const T = THREE, P = [], Q = [], C = [], c = new T.Color(); for (const [g0, col] of list) { const g = g0.index ? g0.toNonIndexed() : g0; c.set(col); P.push(...g.attributes.position.array); Q.push(...g.attributes.normal.array); for (let i = 0; i < g.attributes.position.count; i++) C.push(c.r, c.g, c.b); }
  const g = new T.BufferGeometry(); for (const [k, v] of [['position', P], ['normal', Q], ['color', C]]) g.setAttribute(k, new T.Float32BufferAttribute(v, 3)); return g;
};
const side = (pts, w, bevel = 0.05) => { const T = THREE, s = new T.Shape(pts.map(p => new T.Vector2(p[0], p[1]))); return new T.ExtrudeGeometry(s, { depth: w - 2 * bevel, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 4 }).translate(0, 0, -w / 2 + bevel).rotateY(-Math.PI / 2); };
const cyl = (r, l, n = 16) => new THREE.CylinderGeometry(r, r, l, n).rotateZ(Math.PI / 2);
const box3 = (w, h, d, x, y, z, rx = 0) => new THREE.BoxGeometry(w, h, d).rotateX(rx).translate(x, y, z);
function makeCar(color, van) {
  const T = THREE, L = [], glass = '#1b2529', dark = '#1a1c1e', R = van ? 0.33 : 0.31, ax = van ? 1.32 : 1.28, w = van ? 1.72 : 1.7;
  const low = van ? [[-2.12, 0.34], [-2.2, 0.62], [-2.16, 1.02], [1.18, 1.02], [1.98, 0.86], [2.2, 0.7], [2.2, 0.36]] : [[-2.05, 0.32], [-2.14, 0.6], [-2.08, 0.9], [-1.3, 0.94], [0.95, 0.92], [1.85, 0.78], [2.12, 0.62], [2.12, 0.32]];
  const top = van ? [[-2.1, 1.0], [-1.92, 1.72], [0.42, 1.74], [1.28, 1.0]] : [[-1.62, 0.9], [-0.98, 1.38], [0.28, 1.4], [1.08, 0.88]], a = top[1], b = top[2];
  L.push([side(low, w, 0.08), color], [side(top, w - 0.2, 0.07), glass], [box3(w - 0.24, 0.06, b[0] - a[0] + 0.1, 0, b[1] + 0.03, (a[0] + b[0]) / 2), color]);
  const bar = (p, q, x) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); L.push([box3(0.07, 0.07, d, x, (p[1] + q[1]) / 2, (p[0] + q[0]) / 2, -Math.atan2(q[1] - p[1], q[0] - p[0])), color]); };
  for (const s of [-1, 1]) {
    const x = s * (w / 2 - 0.1); bar(top[0], a, x); bar(b, top[3], x); bar(a, b, x); for (const z of van ? [-1.05, -0.05] : [-0.32]) L.push([box3(0.05, b[1] - top[0][1], 0.09, x, (b[1] + top[0][1]) / 2, z), color]);
    for (const z of [-ax, ax]) L.push([new T.CylinderGeometry(R + 0.07, R + 0.07, 0.05, 18).rotateZ(Math.PI / 2).translate(s * (w / 2 - 0.015), R, z), dark], [cyl(R, 0.2).translate(s * (w / 2 - 0.08), R, z), '#141516'], [cyl(R * 0.62, 0.215, 12).translate(s * (w / 2 - 0.08), R, z), '#a9afb2']);
    L.push([box3(0.2, 0.13, 0.12, s * (w / 2 + 0.06), top[3][1] + 0.12, top[3][0] - 0.28), color], [box3(0.02, 0.03, 0.18, s * (w / 2 + 0.005), 0.78, -0.1), '#c9ced0'], [box3(0.02, 0.45, 0.015, s * (w / 2 + 0.003), 0.66, 0.45), dark]);
  }
  L.push([box3(1.0, 0.16, 0.05, 0, 0.6, 2.18), dark], [box3(w - 0.1, 0.1, 0.08, 0, 0.38, 2.18), dark], [box3(w - 0.1, 0.1, 0.08, 0, 0.4, -2.16), dark], [box3(0.5, 0.12, 0.03, 0, 0.5, 2.23), '#f4f4ee'], [box3(0.5, 0.12, 0.03, 0, 0.66, van ? -2.27 : -2.21), '#f4f4ee'], [box3(w - 0.3, 0.04, 3.4, 0, 0.27, 0), dark]);
  const Y = van ? 0.76 : 0.68, l = []; for (const s of [-1, 1]) l.push([box3(0.36, 0.14, 0.06, s * 0.62, Y, van ? 2.19 : 2.12), '#fff3cf'], [box3(0.3, 0.14, 0.05, s * 0.66, van ? 0.9 : 0.76, van ? -2.23 : -2.17), '#c41c1c']);
  return { body: fuse(L), lamps: fuse(l), len: 2.25, half: 0.9 };
}
function makeBike(color, shirt, two) {
  const T = THREE, L = [], dark = '#1b1c1e', skin = '#a8714a', V = (...a) => new T.Vector3(...a);
  const rod = (a, b, r, c, n = 7) => { const v = V(...b).sub(V(...a)), g = new T.CapsuleGeometry(r, Math.max(0.01, v.length() - r), 3, n); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), v.normalize())).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); L.push([g, c]); };
  for (const z of [-0.64, 0.66]) { L.push([new T.TorusGeometry(0.255, 0.052, 8, 22).rotateY(Math.PI / 2).translate(0, 0.305, z), '#151617'], [cyl(0.09, 0.1, 10).translate(0, 0.305, z), '#9aa0a3']); for (let i = 0; i < 3; i++) L.push([box3(0.02, 0.46, 0.03, 0, 0.305, z, i * Math.PI / 3), '#8a9093']); }
  L.push([box3(0.24, 0.3, 0.36, 0, 0.42, 0.08), '#54595c'], [new T.SphereGeometry(0.2, 14, 10).scale(0.75, 0.72, 1.35).translate(0, 0.79, 0.2), color], [box3(0.22, 0.09, 0.66, 0, 0.78, -0.33, 0.05), dark], [box3(0.17, 0.13, 0.4, 0, 0.7, -0.52, 0.22), color], [box3(0.13, 0.03, 0.42, 0, 0.6, 0.68, 0.12), color], [cyl(0.05, 0.07, 10).rotateY(Math.PI / 2).scale(1, 1, 7).translate(-0.17, 0.33, -0.36), '#b3b8ba'], [box3(0.2, 0.17, 0.1, 0, 0.98, 0.6), color]);
  for (const s of [-1, 1]) { rod([s * 0.08, 0.31, 0.67], [s * 0.08, 0.98, 0.45], 0.025, '#b9bec0'); rod([0, 1.03, 0.45], [s * 0.32, 1.06, 0.36], 0.018, dark); rod([s * 0.07, 0.31, -0.62], [s * 0.09, 0.68, -0.34], 0.022, dark); }
  const man = (z, shirt, reach) => {
    for (const s of [-1, 1]) { rod([s * 0.1, 0.87, z], [s * 0.19, 0.76, z + 0.4], 0.075, '#2c3340', 8); rod([s * 0.19, 0.76, z + 0.4], [s * 0.17, 0.4, z + 0.22], 0.058, '#2c3340', 8); L.push([box3(0.09, 0.08, 0.24, s * 0.17, 0.34, z + 0.28), '#221e1b']); rod([s * 0.2, 1.33, z + 0.12], [s * 0.27, 1.12, z + 0.3], 0.05, shirt, 8); rod([s * 0.27, 1.12, z + 0.3], reach ? [s * 0.27, 1.08, z + 0.62] : [s * 0.12, 1.12, z + 0.44], 0.04, skin, 8); }
    rod([0, 0.95, z], [0, 1.28, z + 0.1], 0.17, shirt, 12); L.push([cyl(0.055, 0.1, 8).rotateZ(Math.PI / 2).translate(0, 1.48, z + 0.13), skin], [new T.SphereGeometry(0.115, 12, 10).translate(0, 1.58, z + 0.17), skin], [new T.SphereGeometry(0.155, 14, 10, 0, 6.3, 0, 1.9).rotateX(-0.25).translate(0, 1.62, z + 0.14), reach ? color : '#22262a']);
  }; man(-0.18, shirt, 1); if (two) man(-0.56, '#4a6b8a', 0);
  return { body: fuse(L), lamps: fuse([[new T.SphereGeometry(0.075, 10, 8).translate(0, 0.99, 0.64), '#fff3cf'], [box3(0.12, 0.06, 0.04, 0, 0.76, -0.74), '#c41c1c']]), len: 1, half: 0.4 };
}

function makeTraffic(X) {
  const T = THREE, { W, P, A, scene, cam, ext, others, num } = X; let lanes = null, kinds = null, beep = 0, dark = false; const live = new Map(), spare = new Map();
  const mat = new T.MeshLambertMaterial({ vertexColors: true }), lit = new T.MeshBasicMaterial({ vertexColors: true }), hash = n => { n = Math.imul(n ^ (n >>> 15), 0x2c1b3c6d); n = Math.imul(n ^ (n >>> 12), 0x297a2d39); return ((n ^ (n >>> 15)) >>> 0) / 4294967296; };
  // light on the road ahead at night
  const glow = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 40, 2, 32, 32, 32); r.addColorStop(0, 'rgba(255,240,200,.55)'); r.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false, blending: T.AdditiveBlending }); })(), pool = new T.PlaneGeometry(4.4, 11).rotateX(-Math.PI / 2).translate(0, 0.12, 7.5);
  const build = () => {
    kinds = { car: [['#e9ebea'], ['#b9bfc2'], ['#22262b'], ['#8f1f24'], ['#e4e6e3', 1], ['#5d6a75', 1], ['#20406b'], ['#c7c9c4', 1]].map(a => makeCar(...a)), bike: [['#b01e23', '#d8d2bf'], ['#1c1e21', '#3f6f9b', 1], ['#1d4f9a', '#c96a2c'], ['#2b2e31', '#7a8f4a'], ['#c7ccce', '#8b2f3f', 1]].map(a => makeBike(...a)) };
    const nd = W.nearNode, way = ext.bus.ways, via = [[-133, -1080], [-247, -971], [2, -842], [163, -754], [186, -507], [221, -380], [203, -281], [136, -75], [127, 29], [170, 180], [212, 337], [360, 500], [543, 753], [750, 882]].map(p => nd(p[0], p[1])), mid = way.hop(via);
    lanes = [mid, mid.slice().reverse()].map(m => {
      const p = way.soft(way.left(way.soft(m, 3), () => 2.05), 4), c = way.cum(p), n = p.length, v = p.map((q, i) => { const a = p[Math.max(0, i - 5)], b = p[Math.min(n - 1, i + 5)], t = Math.atan2(q[1] - a[1], q[0] - a[0]), u = Math.atan2(b[1] - q[1], b[0] - q[0]), k = Math.abs(Math.atan2(Math.sin(u - t), Math.cos(u - t))) / 5; return Math.min(TRAFFIC.top, k > 0.004 ? Math.max(4, Math.sqrt(2.6 / k)) : 99); });
      for (let i = 1; i < n; i++) v[i] = Math.min(v[i], Math.sqrt(v[i - 1] ** 2 + 2 * 1.5 * (c[i] - c[i - 1]))); for (let i = n - 2; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] ** 2 + 2 * 2 * (c[i + 1] - c[i]))); const t = [0]; for (let i = 1; i < n; i++) t[i] = t[i - 1] + 2 * (c[i] - c[i - 1]) / (v[i] + v[i - 1]);
      return { p, c, v, t, L: c[n - 1], T: t[n - 1], bus: [], who: new Map() };
    });
    // where the punctual bus stands on each lane, second by second: whoever would meet it there does not set out
    const w = ext.bus.plan(); for (let s = 0; s < 900; s++) { const q = ext.bus.sched(s + w.t0); lanes.forEach(l => { let b = 9, j = -1; for (let i = 0; i < l.p.length; i += 3) { const d = Math.hypot(l.p[i][0] - q.x, l.p[i][1] - q.y); if (d < b) { b = d; j = i; } } if (j >= 0) { const a = l.p[Math.max(0, j - 2)], e = l.p[Math.min(l.p.length - 1, j + 2)], h = Math.atan2(e[1] - a[1], e[0] - a[0]), off = Math.abs((q.y - l.p[j][1]) * Math.cos(h) - (q.x - l.p[j][0]) * Math.sin(h)); if (off < 2.6 || Math.abs(Math.sin(q.a - h)) > 0.35) l.bus[s] = l.c[j]; } }); }
  };
  const seek = (a, x) => { let i = 0, j = a.length - 1; while (j - i > 1) { const m = (i + j) >> 1; a[m] > x ? j = m : i = m; } return [i, Math.max(0, Math.min(1, (x - a[i]) / (a[i + 1] - a[i] || 1)))]; };
  const mix = (a, [i, k]) => a[i] + (a[i + 1] - a[i]) * k;
  const spot = (l, s) => { const q = seek(l.c, s), [i, k] = q, a = l.p[i], b = l.p[i + 1], g = l.p[Math.max(0, i - 3)], h = l.p[Math.min(l.p.length - 1, i + 4)]; return { x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k, a: Math.atan2(h[1] - g[1], h[0] - g[0]), v: mix(l.v, q) }; };
  // slot i of a lane: nobody, or a car or a motorbike of some colour
  const who = (l, n, i) => {
    let w = l.who.get(i); if (w !== undefined) return w; const r = hash(i * 2 + n); w = null; if (r < TRAFFIC.full) { const bike = hash(i * 2 + n + 7919) < TRAFFIC.bikes, list = kinds[bike ? 'bike' : 'car']; w = list[Math.floor(hash(i * 2 + n + 104729) * list.length)]; const t0 = i * TRAFFIC.gap + 120; for (let t = 0; t < l.T; t++) { const b = l.bus[Math.floor((((t0 + t) % 900) + 900) % 900)]; if (b != null && Math.abs(mix(l.c, seek(l.t, t)) - b) < 17) { w = null; break; } } }
    if (l.who.size > 400) l.who.clear(); l.who.set(i, w); return w;
  };
  const gone = (k, o) => { o.m.visible = false; if (!spare.has(o.w)) spare.set(o.w, []); spare.get(o.w).push(o.m); live.delete(k); };
  const clear = () => { live.forEach((o, k) => gone(k, o)); Snd.loop('pass', null); };
  const mesh = w => { const s = spare.get(w), m = s && s.pop(); if (m) { m.visible = true; return m; } const g = new T.Group(), b = new T.Mesh(w.body, mat); b.castShadow = true; g.add(b, new T.Mesh(w.lamps, lit), new T.Mesh(pool, glow)); g.rotation.order = 'YXZ'; scene.add(g); return g; };

  return {
    live, get lanes() { return lanes; },
    frame(dt) {
      const mode = A.mode(); if (ext.race || mode === 'intro' || mode === 'cafe' || mode === 'kick') { if (live.size) clear(); return; } if (!lanes) build(); if (dark !== A.dark()) { dark = !dark; }
      const now = X.now() / 1000, cx = cam.position.x, cy = -cam.position.z, near = (x, y) => Math.hypot(x - cx, y - cy) < TRAFFIC.see || Math.hypot(x - P.x, y - P.y) < 120;
      lanes.forEach((l, n) => { for (let i = Math.floor(now / TRAFFIC.gap), z = i - Math.ceil(l.T / TRAFFIC.gap); i > z; i--) { const k = n + ':' + i; if (live.has(k)) continue; const w = who(l, n, i), t = now - i * TRAFFIC.gap; if (!w || t > l.T) continue; const s = mix(l.c, seek(l.t, t)), q = spot(l, s); if (near(q.x, q.y)) live.set(k, { w, n, i, s, v: q.v, lat: 0, wait: 0, far: 0, m: mesh(w), ...{ x: q.x, y: q.y, a: q.a } }); } });
      const men = []; if ((mode === 'walk' || mode === 'ride') && !ext.lock) men.push([P.x, P.y, mode === 'ride' ? 1.1 : 0.4]); if (!X.alone()) others().forEach(p => { if (typeof p.d.x === 'number' && p.d.m !== 'cafe' && p.d.m !== 'bus' && p.d.m !== 'kick') men.push([num(p.d.x), num(p.d.y), p.d.m === 'ride' ? 1.1 : 0.4]); });
      // where the bus is and will be in the next three seconds, so that nobody drives into its turn
      const b = ext.bus.now, to = b.on && b.part !== 'home' && b.part !== 'tsc' ? [0, 1, 2, 3].map(t => t ? ext.bus.at(X.now() + t * 1000) : b) : []; const all = [...live.values()]; let best = null, bd = 45;
      live.forEach((o, key) => {
        const l = lanes[o.n], t = now - o.i * TRAFFIC.gap, plan = t > l.T ? l.L + 1 : mix(l.c, seek(l.t, t)); if (o.s >= l.L - 1 || !near(o.x, o.y)) return gone(key, o); const base = mix(l.v, seek(l.c, o.s)), c = Math.cos(o.a), s = Math.sin(o.a), at = (x, y) => [(x - o.x) * c + (y - o.y) * s, (y - o.y) * c - (x - o.x) * s];
        let want = base * (plan - o.s > 3 ? 1.25 : plan - o.s < -3 ? 0.85 : 1), stop = 99, man = null; const wide = o.w.half + 0.45; let fast = 0;
        for (const q of all) if (q !== o && q.n === o.n && q.s > o.s) stop = Math.min(stop, q.s - o.s - q.w.len - o.w.len - 1.5);
        if (o.wait < 6) for (const [x, y, r] of men) { const [u, v] = at(x, y); if (u > -1 && u < 30 && Math.abs(v) < (o.far && Math.abs(o.far - o.lat) < 0.4 ? o.w.half + 0.1 + r * 0.8 : wide + r)) { stop = Math.min(stop, u - r - o.w.len - 4); man = [u, v + o.lat]; } }
        if (to.length && Math.hypot(b.x - o.x, b.y - o.y) < 75) {
          const [bu, bw] = at(b.x, b.y), same = Math.cos(b.a) * c + Math.sin(b.a) * s, after = bu < 2 && bu > -72 && Math.abs(bw) < 9 && same > 0.5 && b.part !== 'end' && b.v > 1;
          // the bus comes up behind: drive on faster than it; otherwise leave room for all of it, now and in its next metres
          if (after && bu > -22 - Math.abs(b.v) * 2) { fast = 1; want = Math.max(want, Math.abs(b.v) + 2); o.wait = Math.max(o.wait, 6); stop = 99; for (const q of all) if (q !== o && q.n === o.n && q.s > o.s) stop = Math.min(stop, (q.s - o.s - q.w.len - o.w.len - 1.5) * 3); }
          else if (!after) for (const q of to) { const bc = Math.cos(q.a), bs = Math.sin(q.a); for (const d of [-6, -3, 0, 3, 5.1]) { const [u, v] = at(q.x + bc * d, q.y + bs * d); if (u > 0 && u < 36 && Math.abs(v) < o.w.half + 1.5) stop = Math.min(stop, u - o.w.len - 3); } }
          const k = Math.cos(b.a), z = Math.sin(b.a), u = (o.x - b.x) * k + (o.y - b.y) * z, w = (o.y - b.y) * k - (o.x - b.x) * z; if (u < 5.2 + o.w.len && u > -6.1 - o.w.len && Math.abs(w) < 1.35 + o.w.half) { l.who.set(o.i, null); return gone(key, o); } // never through the bus
        }
        // somebody stays in the way: hoot, then go round; after six seconds it pushes gently past
        const slow = man && stop < 9; o.wait = slow ? o.wait + dt : o.wait < 6 || !men.some(([x, y]) => { const [u] = at(x, y); return u > -7 && u < 30; }) ? 0 : o.wait; if (o.wait > 0.7 && performance.now() - beep > 3800) { beep = performance.now(); Snd.horn({ x: o.x, y: o.y, reach: 90, vol: 0.5, pitch: o.w.len > 1.5 ? 1.35 : 1.9, beats: [[0, 0.1], [0.17, 0.16]] }); }
        // round somebody only inside its own lane: the middle of the road is never crossed
        if (man && o.wait > 1.2 && !o.far) { const l = 1.8 - o.w.half, r = 1.8 - o.w.half; o.far = Math.abs(man[1] - l) > Math.abs(man[1] + r) ? l : -r; } else if (o.far && !men.some(([x, y]) => { const [u] = at(x, y); return u > -7 && u < 20; })) o.far = 0;
        const turn = o.far - o.lat, go = Math.min(want, stop > 0 ? Math.sqrt(7 * stop) : 0), v = o.far && man && Math.abs(turn) > 0.1 && stop > -3.4 ? Math.max(go, 1.6) : go; o.v += Math.max(-9 * dt, Math.min((fast ? 7 : 2.6) * dt, v - o.v)); if (o.v < 0.02) o.v = 0;
        o.s += o.v * dt; o.lat += Math.max(-1, Math.min(1, turn * 3)) * Math.min(1.8, o.v * 0.8) * dt; const q = spot(l, o.s); o.x = q.x - Math.sin(q.a) * o.lat; o.y = q.y + Math.cos(q.a) * o.lat; o.a = q.a;
        const d = 1.2, h1 = W.H(o.x + Math.cos(o.a) * d, o.y + Math.sin(o.a) * d), h0 = W.H(o.x - Math.cos(o.a) * d, o.y - Math.sin(o.a) * d); o.m.position.set(o.x, (h1 + h0) / 2 + 0.07, -o.y); o.m.rotation.set(-Math.atan2(h1 - h0, 2 * d), o.a + Math.PI / 2, 0); o.m.children[2].visible = dark;
        const e = Math.hypot(o.x - P.x, o.y - P.y); if (e < bd && o.v > 1) { bd = e; best = o; }
        if ((mode === 'walk' || mode === 'ride') && !ext.lock) { const r = mode === 'ride' ? 0.9 : 0.35, [u, w] = at(P.x, P.y), f = o.w.len + r, h = o.w.half + r; if (Math.abs(u) < f && Math.abs(w) < h) { const k = w < 0 ? -1 : 1, m = h - Math.abs(w), g = f - Math.abs(u), [du, dw] = g < m && o.v < 1.5 ? [Math.sign(u) * g, 0] : [0, k * m]; A.shove(du * c - dw * s, du * s + dw * c); P.v *= 0.7; } }
      });
      Snd.loop('pass', best ? { x: best.x, y: best.y, reach: 34, vol: 0.5, rate: (best.w.len > 1.5 ? 0.75 : 1.15) + best.v * 0.025 } : null);
    }
  };
}
