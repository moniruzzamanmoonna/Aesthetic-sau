// The two footballers of the penalty shootout. Body, kit, boots and hair come from player.json, built from MakeHuman's CC0 (public domain) data.
// A pose says where hips, hands and feet are; the joints between are worked out here, so a hand really reaches the ball.
// Inside a figure: x is its left, y is up, z is ahead, in metres.
const loadPlayer = (() => {
  let wait = null; const T = THREE, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), tag = document.currentScript && document.currentScript.src || '';
  const bytes = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; };
  const pic = (src, srgb) => new Promise((ok, no) => { const i = new Image(); i.onload = () => { const t = new T.Texture(i); if (srgb) t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; ok(t); }; i.onerror = no; i.src = src; });
  return () => wait || (wait = fetch('player.json' + (tag.match(/\?v=\w+$/) || [''])[0]).then(r => { if (!r.ok) throw Error('player.json'); return r.json(); }).then(async d => {
    const im = {}; await Promise.all(Object.entries(d.img).map(async ([k, s]) => { im[k] = await pic(s, k !== 'fold'); }));
    const parts = d.parts.map(p => { const g = new T.BufferGeometry(), v = new Float32Array(new Int16Array(bytes(p.v))).map(q => q / 16000), n = new Float32Array(new Int8Array(bytes(p.m))).map(q => q / 127), u = new Float32Array(new Uint16Array(bytes(p.t))).map(q => q / 65535);
      g.setAttribute('position', new T.BufferAttribute(v, 3)); g.setAttribute('normal', new T.BufferAttribute(n, 3)); g.setAttribute('uv', new T.BufferAttribute(u, 2)); g.setAttribute('skinIndex', new T.BufferAttribute(new Uint8Array(bytes(p.j)), 4)); g.setAttribute('skinWeight', new T.BufferAttribute(new Uint8Array(bytes(p.w)), 4, true)); g.setIndex(new T.BufferAttribute(new Uint16Array(bytes(p.i)), 1)); return { n: p.n, g }; });
    return { make: look => makePlayer(d, parts, im, look) };
  }).catch(e => { wait = null; throw e; }));

  // the kit is painted on the cloth pattern: back, front and sleeves above, shorts below
  function kit(c) {
    const e = document.createElement('canvas'), S = e.width = e.height = 512, x = e.getContext('2d'); x.fillStyle = c.shirt; x.fillRect(0, 0, S, S); x.fillStyle = c.shorts; x.fillRect(0, S * 0.4, S, S);
    if (c.band) { x.fillStyle = c.band; for (const u of [0.17, 0.545]) x.fillRect(S * (u - 0.2), S * 0.17, S * 0.4, S * 0.035); }
    
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = c.trim; x.font = `700 ${S * 0.17}px Roboto, sans-serif`; x.fillText(c.no, S * 0.17, S * 0.235); x.font = `700 ${S * 0.05}px Roboto, sans-serif`; x.fillText(c.no, S * 0.6, S * 0.17);
    const t = new T.CanvasTexture(e); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
  }
  function makePlayer(d, parts, im, look) {
    const root = new T.Group(), names = d.bones.map(b => b[0]), at = {}, rest = d.bones.map(b => V(b[2], b[3], b[4])), par = d.bones.map(b => b[1]), bones = d.bones.map(b => { const o = new T.Bone(); o.name = b[0]; return o; });
    names.forEach((n, i) => { at[n] = i; const p = par[i]; bones[i].position.copy(rest[i]); if (p >= 0) { bones[i].position.sub(rest[p]); bones[p].add(bones[i]); } else root.add(bones[i]); }); root.updateMatrixWorld(true); const sk = new T.Skeleton(bones);
    const L = (o, m = T.MeshLambertMaterial) => new m(o), mat = {
      kit: L({ map: kit(look), normalMap: im.fold, normalScale: new T.Vector2(1.1, 1.1), side: T.DoubleSide }), skin: L({ map: im.skin, color: look.skin }), hand: look.glove ? L({ color: look.glove }) : L({ map: im.skin, color: look.skin }), sock: L({ color: look.sock }), boot: L({ map: im.boot, color: look.boot }),
      hair: L({ map: im.hair, color: '#1d1714', alphaTest: 0.35, side: T.DoubleSide }), eye: L({ map: im.eye }), brow: L({ map: im.brow, color: '#120d0a', alphaTest: 0.3, side: T.DoubleSide }) };
    for (const { n, g } of parts) { let q = g; if (n === 'hand' && look.glove) { q = g.clone(); const p = q.attributes.position, m = q.attributes.normal; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + m.getX(i) * 0.009, p.getY(i) + m.getY(i) * 0.009, p.getZ(i) + m.getZ(i) * 0.009); }
      const s = new T.SkinnedMesh(q, mat[n]); s.bind(sk, new T.Matrix4()); s.frustumCulled = false; s.castShadow = n !== 'eye' && n !== 'brow'; root.add(s); }

    // ---- joints
    const Q = bones.map(() => new T.Quaternion()), X = bones.map(() => V()), a = V(), b = V(), c = V(), M = new T.Matrix4(), M2 = new T.Matrix4(), I = new T.Quaternion(), tq = new T.Quaternion(), e = new T.Euler();
    const vec = (f, t) => rest[at[t]].clone().sub(rest[at[f]]), basis = (m, d, n) => { a.copy(d).normalize(); b.copy(n).addScaledVector(a, -n.dot(a)).normalize(); c.crossVectors(a, b); return m.makeBasis(a, b, c); };
    const turn = (i, d0, n0, d1, n1) => { basis(M, d1, n1); basis(M2, d0, n0); Q[i].setFromRotationMatrix(M.multiply(M2.transpose())); };
    const place = i => { const p = par[i]; if (p >= 0) X[i].copy(rest[i]).sub(rest[p]).applyQuaternion(Q[p]).add(X[p]); };
    const R = {}; for (const s of ['L', 'R']) { R[s] = { u: vec('ua' + s, 'la' + s), l: vec('la' + s, 'hand' + s), f: vec('hand' + s, 'fa' + s), t: vec('hand' + s, 'th' + s), U: vec('ul' + s, 'll' + s), D: vec('ll' + s, 'foot' + s), T: vec('foot' + s, 'toe' + s) }; R[s].n = V().crossVectors(R[s].u, R[s].l); }
    const limb = (i, j, k, goal, pole, d1, d2, n0) => { // two bones towards a goal, the middle joint on the pole's side
      place(i); const l1 = d1.length(), l2 = d2.length(), w = goal.clone().sub(X[i]), r = Math.min(Math.max(w.length(), 0.12), (l1 + l2) * 0.999), g = w.normalize(), p = pole.clone().addScaledVector(g, -pole.dot(g)); if (p.lengthSq() < 1e-6) p.set(0, 0, 1); p.normalize();
      const co = Math.max(-1, Math.min(1, (l1 * l1 + r * r - l2 * l2) / (2 * l1 * r))), u = g.clone().multiplyScalar(co).addScaledVector(p, Math.sqrt(1 - co * co)), l = g.clone().multiplyScalar(r).addScaledVector(u, -l1), n = V().crossVectors(g, p).negate(); turn(i, d1, n0, u, n); place(j); turn(j, d2, n0, l, n); place(k); return l;
    };
    const one = V(1, 0, 0), spine = ['spine', 'back', 'chest'];
    const pose = o => { // hip, turn [x,y,z] of the hips, bend [forward, twist, side] of the back, look [down, turn], f = feet [ankle x,y,z, knee's way x,y,z, pitch, yaw, toe, how far the foot hangs from the shin]; h = hands [wrist x,y,z, elbow's way x,y,z, fingers' way x,y,z, thumb's way x,y,z]; all as plain numbers
      X[0].set(...o.hip); Q[0].setFromEuler(e.set(o.turn[0], o.turn[1], o.turn[2], 'ZYX')); tq.setFromEuler(e.set(o.bend[0] / 3, o.bend[1] / 3, o.bend[2] / 3)); let p = 0; for (const n of spine) { const i = at[n]; place(i); Q[i].copy(Q[p]).multiply(tq); p = i; }
      for (const n of ['neck', 'head']) { const i = at[n]; place(i); Q[i].copy(Q[p]).multiply(tq.setFromEuler(e.set(o.look[0] / 2, o.look[1] / 2, (o.look[2] || 0) / 2, 'YXZ'))); p = i; }
      for (const s of ['L', 'R']) {
        const w = s === 'L' ? 1 : -1, r = R[s], h = o['h' + s], f = o['f' + s], ci = at['clav' + s], ch = at.chest, goal = V(h[0], h[1], h[2]), up = V(0, 1, 0).applyQuaternion(Q[ch]);
        place(ci); Q[ci].copy(Q[ch]); place(at['ua' + s]); const lift = Math.max(0, goal.clone().sub(X[at['ua' + s]]).normalize().dot(up)); Q[ci].multiply(tq.setFromEuler(e.set(0, 0, w * 0.5 * lift)));
        const pole = V(h[3], h[4], h[5]).applyQuaternion(Q[ch]), l = limb(at['ua' + s], at['la' + s], at['hand' + s], goal, pole, r.u, r.l, r.n), H = at['hand' + s];
        if (h[6] === undefined) Q[H].copy(Q[at['la' + s]]); else { turn(H, r.f, r.t, V(h[6], h[7], h[8]), V(h[9], h[10], h[11])); }
        const curl = o['c' + s] === undefined ? 0.5 : o['c' + s], ax = r.t.clone().addScaledVector(r.f, -r.t.dot(r.f) / r.f.lengthSq()).normalize(); let q = H; for (const n of ['fa', 'fb']) { const i = at[n + s]; place(i); Q[i].copy(Q[q]).multiply(tq.setFromAxisAngle(ax, w * curl)); q = i; } Q[at['th' + s]].copy(Q[H]);
        const kp = V(f[3], f[4], f[5]); limb(at['ul' + s], at['ll' + s], at['foot' + s], V(f[0], f[1], f[2]), kp, r.U, r.D, one); const F = at['foot' + s]; Q[F].setFromEuler(e.set(f[6], f[7], 0, 'YXZ')); if (f[9]) Q[F].slerp(I.copy(Q[at['ll' + s]]).multiply(tq.setFromAxisAngle(one, 0.55)), f[9]); Q[at['toe' + s]].copy(Q[F]).multiply(tq.setFromAxisAngle(one, -(f[8] || 0)));
      }
      bones[0].position.copy(X[0]); bones.forEach((q, i) => { if (par[i] < 0) q.quaternion.copy(Q[i]); else q.quaternion.copy(I.copy(Q[par[i]]).invert()).multiply(Q[i]); });
    };
    return { root, pose, X, at, hip: rest[0].y, ankle: rest[at.footL].y };
  }
})();
