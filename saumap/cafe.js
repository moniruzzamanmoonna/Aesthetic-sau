// The TSC cafeteria: one room with tables where live visitors sit together over tea. Only the TSC itself is real; the room's inside is a placeholder until there are photographs.
function makeCafe(scene, calm) {
  const T = THREE, g = new T.Group(), Y = 600, RX = 9, RZ = 6, HT = 3.5; g.position.set(0, Y, 0); g.visible = false; scene.add(g);
  const mat = (c, e = 0.42) => new T.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: e }), box = (w, h, d, m, x, y, z) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), m); b.position.set(x, y, z); g.add(b); return b; };
  const wall = mat('#efe8d6', 0.5), low = mat('#5f8f86'), wood = mat('#9a6236'), dark = mat('#4a3326'), steel = mat('#b9c0c2'), white = mat('#f7f4ea', 0.55);
  // floor in two-tone tiles
  { const c = document.createElement('canvas'); c.width = c.height = 128; const k = c.getContext('2d'); k.fillStyle = '#d9cfb8'; k.fillRect(0, 0, 128, 128); k.fillStyle = '#c4b799'; k.fillRect(0, 0, 64, 64); k.fillRect(64, 64, 64, 64); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(RX, RZ); const f = new T.Mesh(new T.PlaneGeometry(RX * 2, RZ * 2), new T.MeshLambertMaterial({ map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.4 })); f.rotation.x = -Math.PI / 2; g.add(f); }
  box(RX * 2, 0.1, RZ * 2, white, 0, HT, 0);
  for (const s of [-1, 1]) { box(RX * 2, HT, 0.15, wall, 0, HT / 2, s * RZ); box(0.15, HT, RZ * 2, wall, s * RX, HT / 2, 0); box(RX * 2, 1, 0.03, low, 0, 0.5, s * (RZ - 0.09)); box(0.03, 1, RZ * 2, low, s * (RX - 0.09), 0.5, 0); }
  // windows on both long walls
  const glass = new T.MeshBasicMaterial({ color: '#bfe3ee' }); for (const s of [-1, 1]) for (const x of [-6, -2, 2, 6]) { box(2.2, 1.3, 0.04, glass, x, 2, s * (RZ - 0.09)); for (const e of [-1.1, 0, 1.1]) box(0.07, 1.4, 0.08, wood, x + e, 2, s * (RZ - 0.1)); for (const e of [1.33, 2.67]) box(2.3, 0.07, 0.08, wood, x, e, s * (RZ - 0.1)); }
  // tea counter at one end: kettle, cups, glass jars
  box(0.7, 1, 4.4, wood, RX - 0.9, 0.5, 0); box(0.85, 0.06, 4.6, white, RX - 0.9, 1.03, 0);
  { const k = new T.Mesh(new T.SphereGeometry(0.2, 16, 12), steel); k.position.set(RX - 0.9, 1.26, -1.2); g.add(k); const s = new T.Mesh(new T.CylinderGeometry(0.025, 0.04, 0.3, 8), steel); s.position.set(RX - 1.15, 1.32, -1.2); s.rotation.z = 0.8; g.add(s); const h = new T.Mesh(new T.TorusGeometry(0.15, 0.018, 6, 16, Math.PI), dark); h.position.set(RX - 0.9, 1.42, -1.2); g.add(h); }
  const cupG = new T.CylinderGeometry(0.045, 0.034, 0.085, 12), teaG = new T.CylinderGeometry(0.04, 0.04, 0.004, 12), teaM = mat('#a5592a'); const cup = p => { const c = new T.Group(); c.add(new T.Mesh(cupG, white)); const t = new T.Mesh(teaG, teaM); t.position.y = 0.036; c.add(t); p.add(c); return c; };
  for (let i = 0; i < 8; i++) cup(g).position.set(RX - 0.8 - (i % 2) * 0.16, 1.1, 0.1 + i * 0.12);
  for (const z of [1.4, 1.75]) { const j = new T.Mesh(new T.CylinderGeometry(0.12, 0.12, 0.3, 14), mat(z > 1.5 ? '#d9a24a' : '#b87a3c')); j.position.set(RX - 0.9, 1.21, z); g.add(j); const l = new T.Mesh(new T.CylinderGeometry(0.125, 0.125, 0.04, 14), mat('#a8141b')); l.position.set(RX - 0.9, 1.38, z); g.add(l); }
  // the man at the tea counter: he answers when somebody calls
  { const m = makePerson('#e8e2d0', '#46566b', null, false); m.position.set(RX - 0.32, 0, 0.6); m.userData.glow = 0.35; m.rotation.y = -Math.PI / 2; m.traverse(o => { if (o.isMesh) { o.castShadow = false; o.material.emissive.copy(o.material.color); o.material.emissiveIntensity = 0.35; } }); g.add(m); }
  const fans = [-1.9, 1.9].map(x => { const f = new T.Group(); f.position.set(x, HT - 0.5, 0); for (let i = 0; i < 3; i++) { const b = new T.Mesh(new T.BoxGeometry(1.3, 0.02, 0.16), dark); b.position.x = 0.7; const a = new T.Group(); a.rotation.y = i * 2.094; a.add(b); f.add(a); } const m = new T.Mesh(new T.CylinderGeometry(0.1, 0.1, 0.14, 12), dark); f.add(m); g.add(f); box(0.03, 0.5, 0.03, dark, x, HT - 0.25, 0); return f; });
  // eight tables of four; seats fill table by table
  const seats = [], tables = []; for (const z of [2.3, -2.3]) for (const x of [-2, 1.8, -5.8, 5.4]) tables.push([x, z]);
  tables.forEach(([x, z]) => { box(1, 0.05, 1.7, wood, x, 0.76, z); for (const s of [-1, 1]) box(0.07, 0.74, 0.07, dark, x, 0.37, z + s * 0.65); for (const [s, d] of [[-1, -0.42], [1, -0.42], [-1, 0.42], [1, 0.42]]) { const cx = x + s * 0.86; seats.push({ x: cx, z: z + d, r: -s * Math.PI / 2 }); box(0.42, 0.05, 0.42, wood, cx, 0.44, z + d); box(0.05, 0.5, 0.42, wood, cx + s * 0.21, 0.72, z + d); for (const a of [-0.17, 0.17]) for (const b of [-0.17, 0.17]) box(0.04, 0.42, 0.04, dark, cx + a, 0.21, z + d + b); } });
  // somebody sitting with a cup: the right arm has an elbow, so the cup reaches the mouth
  const shirts = ['#8a3f86', '#3a6fb0', '#c8402f', '#4c8a55', '#e0a526', '#d86f8e'], people = new Map();
  const add = (key, me, girl) => {
    let n = 0; for (const c of key) n = (n * 31 + c.charCodeAt(0)) % 997; const c = me ? '#0b6b5d' : shirts[n % 6], m = makePerson(c, '#2c3550', null, girl), u = m.userData; u.L.rotation.x = u.R.rotation.x = -1.5; u.L.knee.rotation.x = u.R.knee.rotation.x = 1.5; u.a.rotation.x = -0.75; u.b.visible = false; u.glow = 0.35; g.add(m);
    m.traverse(o => { if (o.isMesh) { o.castShadow = false; o.material.emissive.copy(o.material.color); o.material.emissiveIntensity = 0.35; } });
    const up = new T.Group(), fore = new T.Group(); up.position.set(0.235, 1.38, 0); const sm = u.L.parent.children.find(o => o.isMesh).material; for (const [p, l] of [[up, 0.2], [fore, 0.18]]) { const q = new T.Mesh(new T.CapsuleGeometry(0.055, l, 3, 8), sm); q.position.y = -0.13; p.add(q); } fore.position.y = -0.28; up.add(fore);
    const hand = new T.Mesh(new T.SphereGeometry(0.058, 8, 6), mat('#a8714a', 0.35)); hand.position.y = -0.27; fore.add(hand); const cp = cup(fore); cp.position.set(-0.01, -0.29, 0.06); u.body.add(up); cp.traverse(o => { o.userData.keep = true; }); u.fit = () => { up.position.copy(u.b.position); fore.position.copy(u.b.elbow.position); };
    const f = { m, u, up, fore, cp, tea: null, t: 9 }; people.set(key, f); return f;
  };
  const pose = (f, dt) => { // a sip takes 2.6 s
    f.t += dt; const s = f.t < 2.6 ? Math.min(1, f.t / 0.7, (2.6 - f.t) / 0.7) : 0, k = s * s * (3 - 2 * s); f.up.rotation.x = -0.45 - 0.7 * k; f.fore.rotation.x = -0.95 - 1.4 * k; f.fore.rotation.z = -0.55 * k; f.cp.rotation.x = 1.4 + 0.55 * k + 0.3 * Math.max(0, k - 0.8); f.u.b.rotation.copy(f.up.rotation); f.u.b.elbow.rotation.copy(f.fore.rotation);
  };
  // festive lights: strings of small coloured bulbs that hang in bows along the walls and across the ceiling, and a warm lamp over every table. Two sets breathe by turns
  const lamps = (() => {
    const C = ['#ffb13d', '#ff4d5e', '#4fd07f', '#59b7ff', '#ffe08a'].map(c => new T.Color(c)), at = [], wire = [];
    const bow = (x0, z0, x1, z1, y, sag, m) => { let o = null; const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / 0.3); for (let i = 0; i <= n; i++) { const t = i / n, p = [x0 + (x1 - x0) * t, y - sag * Math.abs(Math.sin(t * m * Math.PI)), z0 + (z1 - z0) * t]; if (o) wire.push(...o, ...p); o = p; at.push([p[0], p[1] - 0.04, p[2]]); } };
    for (const s of [-1, 1]) { bow(-RX + 0.2, s * (RZ - 0.2), RX - 0.2, s * (RZ - 0.2), 3.3, 0.38, 8); bow(s * (RX - 0.2), -RZ + 0.2, s * (RX - 0.2), RZ - 0.2, 3.3, 0.38, 5); }
    for (const x of [-7.6, -3.9, 0, 3.7, 7.3]) bow(x, -RZ + 0.2, x, RZ - 0.2, HT - 0.09, 0.16, 4);
    const w = new T.BufferGeometry(); w.setAttribute('position', new T.Float32BufferAttribute(wire, 3)); g.add(new T.LineSegments(w, new T.LineBasicMaterial({ color: '#2f3b33' })));
    const b = new T.InstancedMesh(new T.SphereGeometry(0.034, 8, 6), new T.MeshBasicMaterial(), at.length), k = new T.Matrix4(); at.forEach((p, i) => { b.setMatrixAt(i, k.makeTranslation(...p)); b.setColorAt(i, C[i % 5]); }); b.frustumCulled = false; g.add(b);
    const halo = (list, size, color) => { const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(list.flatMap(p => p[0]), 3)); q.setAttribute('color', new T.Float32BufferAttribute(list.flatMap(p => [p[1].r, p[1].g, p[1].b]), 3)); const o = new T.PointsMaterial({ map: RL.halo.map, vertexColors: true, size, sizeAttenuation: true, transparent: true, depthWrite: false, fog: false, blending: T.AdditiveBlending }); const h = new T.Points(q, o); h.renderOrder = 5; g.add(h); return o; };
    const set = [0, 1].map(s => halo(at.map((p, i) => [p, C[i % 5]]).filter((_, i) => i % 2 === s), 0.42)), warm = new T.Color('#ffd9a0'), bulb = new T.MeshBasicMaterial({ color: '#fff3d2' }), over = [];
    for (const z of [2.3, -2.3]) for (const x of [-2, 1.8, -5.8, 5.4]) { const s = new T.Mesh(new T.CylinderGeometry(0.07, 0.24, 0.16, 16, 1, true), dark); s.material.side = T.DoubleSide; s.position.set(x, HT - 0.22, z); g.add(s); const l = new T.Mesh(new T.SphereGeometry(0.085, 12, 8), bulb); l.position.set(x, HT - 0.27, z); g.add(l); over.push([[x, HT - 0.32, z], warm]); }
    halo(over, 1.5); // and its light on the table
    const pm = new T.MeshBasicMaterial({ map: RL.halo.map, transparent: true, opacity: 0.35, depthWrite: false, fog: false, blending: T.AdditiveBlending }), pg = new T.PlaneGeometry(1, 1.7).rotateX(-Math.PI / 2), fg = new T.PlaneGeometry(4, 4.4).rotateX(-Math.PI / 2);
    for (const [[x, , z]] of over) for (const [q, y] of [[pg, 0.792], [fg, 0.012]]) { const m = new T.Mesh(q, pm); m.position.set(x, y, z); m.renderOrder = 4; g.add(m); }
    return t => set.forEach((o, i) => { o.opacity = 0.75 + 0.25 * Math.sin(t * 2.4 + i * Math.PI); });
  })(); let glow = 0;
  // the television hangs over the aisle in front of my own table
  const tv = makeTV(2.3, 0.18), a0 = new T.Vector3(), a1 = new T.Vector3(); let hung = null, wasUp = null; g.add(tv);
  const aim = (s, a, up, cp, ct) => { const d = up ? 2.5 : 1.9, x = s.x - Math.sin(a + 0.35) * d, z = s.z - Math.cos(a + 0.35) * d; cp.set(Math.max(-RX + 0.4, Math.min(RX - 0.4, x)), Y + 1.75, Math.max(-RZ + 0.4, Math.min(RZ - 0.4, z))); ct.set(s.x + Math.sin(a) * 1.3, Y + (up ? 1.88 : 1.6), s.z + Math.cos(a) * 1.3); };
  const hang = (s, up) => { aim(s, s.r, up, a0, a1); const dx = a1.x - a0.x, dz = a1.z - a0.z, x = s.x + Math.sin(s.r) * 2.95, z = a0.z + dz / dx * (x - a0.x); tv.position.set(x, 2.64, z); a0.y = Y + 2.64; tv.lookAt(a0); };
  return {
    seats, mama: () => new T.Vector3(RX - 0.32, Y + 1.95, 0.6), on: v => { g.visible = v; },
    // list: {key, me, seat, tea}. Returns where each head is, for the name labels
    show(list, dt, dark) {
      glass.color.set(dark ? '#18223c' : '#bfe3ee'); if (!calm) lamps(glow += dt);
      const live = new Set(); if (!calm) fans.forEach(f => { f.rotation.y += dt * 4; });
      const heads = list.map(p => { const s = seats[p.seat] || seats[0]; live.add(p.key); const f = people.get(p.key) || add(p.key, p.me, p.girl); f.m.position.set(s.x, -0.32, s.z); f.m.rotation.y = s.r; if (f.tea !== p.tea) { if (f.tea !== null) f.t = 0; f.tea = p.tea; } pose(f, dt); return new T.Vector3(s.x, Y + 1.62, s.z); });
      people.forEach((f, k) => { if (!live.has(k)) { g.remove(f.m); people.delete(k); } }); return heads;
    },
    // the view from behind a seat; stays inside the room. On an upright phone it is from further back, so that the television and the people opposite fit over the chat
    eye(seat, yaw, pitch, cp, ct) { const s = seats[seat] || seats[0], up = innerWidth < innerHeight; aim(s, s.r + yaw, up, cp, ct); cp.y += Math.sin(pitch) * 1.4; if (hung !== s || up !== wasUp) { hung = s; wasUp = up; hang(s, up); } }, tv
  };
}
