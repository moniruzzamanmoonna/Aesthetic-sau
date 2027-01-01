// Plants along the way from the July 36 gate to the Shaheed Minar: grass, weeds, fallen leaves and pebbles, and leafy shapes for the trees and hedges that stand there already.
// Everything is made by rule, not drawn: a few shapes, each repeated thousands of times as instances, with place, size, turn and colour from a chance function of the place. The chance numbers of the rest of the map are not touched.
// Leaf pictures fade when they are small on the screen, and trees far away stood bare; this keeps their leaves
const fullLeaf = f => f.replace('#include <alphatest_fragment>', `#ifdef USE_MAP
  vec2 lq=vMapUv*256.;diffuseColor.a*=1.+.45*max(0.,.5*log2(max(dot(dFdx(lq),dFdx(lq)),dot(dFdy(lq),dFdy(lq)))));
  #endif
  #include <alphatest_fragment>`);
const makeVerge = o => {
  const T = THREE, { D, H, scene, bare, tint, paved, keep, lump } = o, touch = matchMedia('(pointer: coarse)').matches, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hash = (x, y, k = 0) => { const v = Math.sin(x * 127.1 + y * 311.7 + k * 74.7) * 43758.5453; return v - Math.floor(v); };
  const dice = s => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b; };

  // ---------- the way itself, over the path net
  const way = (() => {
    const N = D.nodes, near = (x, y) => { let b = 0, d = 1e9; N.forEach((n, i) => { const e = Math.hypot(n[0] - x, n[1] - y); if (e < d) { d = e; b = i; } }); return b; }, adj = N.map(() => []), s = near(...o.from), e = near(...o.to);
    D.edges.forEach(([a, b]) => { const l = Math.hypot(N[a][0] - N[b][0], N[a][1] - N[b][1]); adj[a].push([b, l]); adj[b].push([a, l]); });
    const d = new Map([[s, 0]]), from = new Map(), open = new Set([s]);
    while (open.size) { let u = -1, m = 1e9; open.forEach(i => { if (d.get(i) < m) { m = d.get(i); u = i; } }); open.delete(u); if (u === e) break; for (const [v, l] of adj[u]) if (m + l < (d.get(v) ?? 1e9)) { d.set(v, m + l); from.set(v, u); open.add(v); } }
    const p = []; for (let i = e; i !== undefined; i = from.get(i)) p.unshift(N[i]); return p;
  })();
  const segD = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t); };
  const lineD = (x, y, p) => { let m = 1e9; for (let i = 1; i < p.length; i++) m = Math.min(m, segD(x, y, p[i - 1], p[i])); return m; };
  const bx = way.map(p => p[0]), by = way.map(p => p[1]), box = [Math.min(...bx) - 22, Math.min(...by) - 22, Math.max(...bx) + 22, Math.max(...by) + 22];
  const near = (x, y, r) => lineD(x, y, way) < r;

  // ---------- materials: lit as if from above on both faces, swaying a little, shrinking to nothing at their distance limit
  const time = { value: 0 }, mats = [];
  const alive = (mat, sway, far) => {
    const u = { value: far }; mats.push(u);
    mat.onBeforeCompile = s => {
      s.uniforms.tm = time; s.uniforms.fa = u;
      s.vertexShader = 'uniform float tm,fa;\n' + s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed=position;
        #ifdef USE_INSTANCING
        vec3 wp=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;
        ${far ? 'transformed*=1.-smoothstep(fa*.62,fa,distance(wp.xz,cameraPosition.xz));' : ''}
        ${sway ? `float wq=tm*1.7+wp.x*.31+wp.z*.23+position.y*.6;transformed.x+=(sin(wq)+.5*sin(wq*2.7+1.))*${sway.toFixed(3)}*max(position.y,0.);transformed.z+=cos(wq*.8)*${(sway * 0.6).toFixed(3)}*max(position.y,0.);` : ''}
        #endif`);
      s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'); if (mat.map) s.fragmentShader = fullLeaf(s.fragmentShader);
    };
    mat.customProgramCacheKey = () => 'verge' + sway + (mat.map ? 'm' : '') + (far ? 'f' : ''); return mat;
  };
  const lam = p => new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, ...p });

  // ---------- shapes
  const Shape = () => ({ p: [], n: [], c: [], u: [] });
  const tri = (s, a, b, c, na, nb, nc, ca, cb, cc, ua = [0, 0], ub = ua, uc = ua) => { s.p.push(...a, ...b, ...c); s.n.push(...na, ...nb, ...nc); s.c.push(...ca, ...cb, ...cc); s.u.push(...ua, ...ub, ...uc); };
  const geo = s => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(s.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(s.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(s.c, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(s.u, 2)); return g; };
  // a tuft of grass, one unit high: every blade bends its own way, dark at the foot, light at the tip
  const tuft = (n, seed, wide) => { const s = Shape(), r = dice(seed), up = [0, 1, 0], lo = [0.62, 0.62, 0.6], mi = [0.95, 0.95, 0.9], hi = [1.25, 1.22, 1.02];
    for (let k = 0; k < n; k++) { const a = k * 2.4 + r(), h = 0.6 + r() * 0.4, b = 0.12 + r() * 0.5, w = wide * (0.8 + r() * 0.4), c = Math.cos(a), q = Math.sin(a), R = r() * 0.34, e = r() * 6.28, X = Math.cos(e) * R, Z = Math.sin(e) * R, P = (o, y, side) => [X + c * o - q * side, y, Z + q * o + c * side];
      const A = P(0, 0, -w), B = P(0, 0, w), C = P(b * 0.36, h * 0.6, w * 0.75), E = P(b * 0.36, h * 0.6, -w * 0.75), t = P(b, h, 0); tri(s, A, B, C, up, up, up, lo, lo, mi); tri(s, A, C, E, up, up, up, lo, mi, mi); tri(s, E, C, t, up, up, up, mi, mi, hi); }
    return geo(s); };
  // a low broad-leaved weed; with a head it carries small pale flowers
  const weed = (n, seed, head) => { const s = Shape(), r = dice(seed), up = [0, 1, 0], d = [0.6, 0.62, 0.55], l = [1.05, 1.1, 0.95];
    for (let k = 0; k < n; k++) { const a = k * 2.4 + r() * 0.5, L = 0.6 + r() * 0.4, h = 0.25 + r() * 0.45, c = Math.cos(a), q = Math.sin(a), P = (o, y, w) => [c * o - q * w, y, q * o + c * w], A = P(0.03, 0.02, 0), B = P(L * 0.55, h, 0.17), C = P(L * 0.55, h, -0.17), E = P(L, h * 0.8, 0); tri(s, A, B, C, up, up, up, d, l, l); tri(s, C, B, E, up, up, up, l, l, l); }
    if (head) for (let k = 0; k < 3; k++) { const a = k * 2.1 + r(), x = Math.cos(a) * 0.3, z = Math.sin(a) * 0.3, y = 0.8 + r() * 0.35, w = [2.6, 2.5, 2.3], g = [0.8, 0.9, 0.7]; tri(s, [x - 0.02, 0.1, z], [x + 0.02, 0.1, z], [x, y, z], up, up, up, g, g, g); for (let i = 0; i < 4; i++) { const e = i * 1.571, f = e + 0.9; tri(s, [x, y, z], [x + Math.cos(e) * 0.13, y + 0.04, z + Math.sin(e) * 0.13], [x + Math.cos(f) * 0.13, y + 0.04, z + Math.sin(f) * 0.13], up, up, up, w, w, w); } }
    return geo(s); };
  // a fallen leaf, a little curled
  const dry = (() => { const s = Shape(), u = [0, 1, 0], c = [1, 1, 1], d = [0.8, 0.8, 0.8]; for (const z of [-1, 1]) { tri(s, [-1, 0.02, 0], [-0.1, 0.24, z * 0.5], [1, 0.12, 0], u, u, u, d, c, c); } return geo(s); })();
  const stone = (() => { const g = new T.IcosahedronGeometry(1, 0), n = g.attributes.position.count; g.setAttribute('color', new T.Float32BufferAttribute(new Array(n * 3).fill(1), 3)); return g; })();
  // a picture of a leafy twig, more leaves than gaps
  const sprig = (n, l0, l1, b, cs) => { const c = document.createElement('canvas'), w = c.width = c.height = 256, g = c.getContext('2d'), r = dice(n * 7 + b); g.fillStyle = cs[0]; g.globalAlpha = 0.004; g.fillRect(0, 0, w, w); g.globalAlpha = 1;
    for (let i = 0; i < n; i++) { const a = r() * 6.2832, d = Math.sqrt(1 - i / n) * w * 0.38, l = l0 + r() * (l1 - l0); g.save(); g.translate(w / 2 + Math.cos(a) * d, w / 2 + Math.sin(a) * d); g.rotate(a + (r() - 0.5) * 1.9); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(l * 0.25, -b, l * 0.8, -b, l, 0); g.bezierCurveTo(l * 0.8, b, l * 0.25, b, 0, 0); g.fillStyle = cs[(r() * cs.length) | 0]; g.fill(); g.strokeStyle = 'rgba(240,245,205,.4)'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(2, 0); g.lineTo(l * 0.9, 0); g.stroke(); g.restore(); }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
  // the leaf pictures are pale; the green comes from each plant's own colour
  const pale = ['#e9efd0', '#cfdcae', '#dbe6bd', '#b9ca97', '#f2f5dd'], looks = [sprig(120, 26, 40, 9, pale), sprig(90, 34, 54, 13, pale), sprig(190, 18, 28, 6, pale)];
  // leafy squares on a closed surface; at(u, v) gives point and outward direction for two chance numbers
  const leafy = (s, n, seed, size, at, low = 0.55) => { const r = dice(seed), E = new T.Euler(), v = new T.Vector3(), y0 = 1e9;
    for (let i = 0; i < n; i++) { const [p, d, shade] = at((i + r()) / n, r()), S = size * (0.8 + r() * 0.45), m = low + (1 - low) * shade; E.set(r() * 1.6 - 0.8, r() * 6.2832, r() * 1.6 - 0.8); const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => { v.set(a * S, b * S, 0).applyEuler(E); return [p[0] + v.x, p[1] + v.y, p[2] + v.z]; }), N = [d[0] * 0.75, 0.45 + d[1] * 0.55, d[2] * 0.75], c = [m, m, m]; tri(s, q[0], q[1], q[2], N, N, N, c, c, c, [0, 0], [1, 0], [1, 1]); tri(s, q[0], q[2], q[3], N, N, N, c, c, c, [0, 0], [1, 1], [0, 1]); } return s; };
  // points in the outer shell of an uneven ball
  const shell = (cx, cy, cz, R, ry, f = 0.55) => (u, w) => { const y = 1 - 2 * u, a = w * 6.2832, k = Math.sqrt(1 - y * y), n = [Math.cos(a) * k, y, Math.sin(a) * k], d = Math.cbrt(f + (1 - f) * ((w * 97.3) % 1)) * (0.88 + 0.12 * Math.sin(a * 3 + cx * 5)); return [[cx + n[0] * d * R, cy + n[1] * d * ry, cz + n[2] * d * R], n, 0.5 + 0.5 * n[1] * d + 0.12]; };
  // a limb: a thin tapering tube through the points
  const limb = (s, pts, r0, r1, c, L = 6) => { const cv = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), n = (pts.length - 1) * 3, rg = []; for (let i = 0; i <= n; i++) { const p = cv.getPoint(i / n), t = cv.getTangent(i / n), u = new T.Vector3(0.01, 0, 1).cross(t).normalize(), w = t.clone().cross(u), R = (r0 + (r1 - r0) * i / n) * (i ? 1 : 1.35); rg.push(Array.from({ length: L + 1 }, (_, k) => { const a = k / L * 6.2832, d = u.clone().multiplyScalar(Math.cos(a)).addScaledVector(w, Math.sin(a)); return [[p.x + d.x * R, p.y + d.y * R, p.z + d.z * R], [d.x, d.y, d.z]]; })); }
    for (let i = 0; i < n; i++) for (let k = 0; k < L; k++) { const a = rg[i][k], b = rg[i][k + 1], e = rg[i + 1][k + 1], f = rg[i + 1][k]; tri(s, a[0], b[0], e[0], a[1], b[1], e[1], c, c, c); tri(s, a[0], e[0], f[0], a[1], e[1], f[1], c, c, c); } };
  // four grown shapes of the small tree; crown and height stay those of the round one it replaces, so nothing hangs lower or wider than before
  const tree = k => { const r = dice(900 + k * 31), wood = Shape(), c = [[0.42, 0.33, 0.25], [0.5, 0.42, 0.34], [0.36, 0.29, 0.23], [0.46, 0.36, 0.26]][k], fork = [r() * 0.3 - 0.15, 2.5, r() * 0.3 - 0.15], balls = [[0, 5.1, 0, 1.9, 1.7]]; limb(wood, [[0, -0.2, 0], [r() * 0.3 - 0.15, 1.2, r() * 0.3 - 0.15], fork], 0.23, 0.16, c);
    const n = 4 + k % 2; for (let i = 0; i < n; i++) { const a = i / n * 6.2832 + r(), o = 0.95 + r() * 0.35, e = [Math.cos(a) * o, 4 + r() * 1.5, Math.sin(a) * o]; limb(wood, [fork, [fork[0] + e[0] * 0.45, 3.2 + r() * 0.3, fork[2] + e[2] * 0.45], e], 0.1, 0.035, c, 5); balls.push([...e, 1.15 + r() * 0.25, 0.95 + r() * 0.25]); }
    const lf = Shape(); balls.forEach((b, i) => leafy(lf, i ? 26 : 44, k * 50 + i, 0.62, shell(...b), 0.5)); return [geo(wood), geo(lf)]; };
  // the clipped pointed shrub, and the lumps of hedge and bush
  const spire = () => geo(leafy(Shape(), 120, 5, 0.24, (u, w) => { const y = 0.45 + 2.85 * (1 - Math.sqrt(1 - u * 0.985)), R = 0.72 * (1 - (y - 0.45) / 2.95), a = w * 6.2832, n = [Math.cos(a), 0.25, Math.sin(a)]; return [[n[0] * R, y, n[2] * R], n, 0.45 + 0.5 * (y / 3.3) * (0.6 + 0.4 * ((w * 37) % 1))]; }));
  const ball = (n, size, seed) => geo(leafy(Shape(), n, seed, size, (u, w) => shell(0, 0.5, 0, 0.98, 0.8, 0.85)(u * 0.86, w), 0.5));

  // ---------- laying them out: cells of the ground, each a group of instances that is left out as a whole when far away or out of view
  const all = [], O = new T.Object3D(), C = new T.Color();
  const lay = (g, mat, list, cell, far, shadow = false, thin = true) => {
    const m = new Map(); list.forEach(t => { const k = Math.floor(t.x / cell) + '|' + Math.floor(t.y / cell); m.has(k) ? m.get(k).push(t) : m.set(k, [t]); });
    for (const l of m.values()) {
      const q = new T.InstancedMesh(g, mat, l.length); l.sort((a, b) => hash(a.x, a.y, 5) - hash(b.x, b.y, 5)); // mixed, so that a lower count thins evenly
      l.forEach((t, i) => { O.position.set(t.x, t.z, -t.y); O.rotation.set(t.rx || 0, t.r || 0, t.rz || 0); O.scale.set(t.s * (t.w || 1), t.s * (t.h || 1), t.s * (t.w || 1)); O.updateMatrix(); q.setMatrixAt(i, O.matrix); q.setColorAt(i, t.c); });
      q.castShadow = shadow; q.receiveShadow = true; q.computeBoundingSphere(); scene.add(q); if (thin) q.count = Math.ceil(l.length * share); all.push({ q, n: l.length, far, thin, x: q.boundingSphere.center.x, y: q.boundingSphere.center.z, r: q.boundingSphere.radius });
    }
  };
  const FAR = touch ? 34 : 50, stats = {};
  const grown = [0, 1, 2, 3].map(() => []);
  const api = {
    stats, way, near,
    // hands back the plants away from the way, for the plain shapes; keeps the near ones
    split(list, r) { const mine = []; for (let i = list.length; i--;) if (near(list[i].x, list[i].y, r)) mine.push(...list.splice(i, 1)); return mine; },
    trees(list) { list.forEach(t => grown[(hash(t.x, t.y) * 4) | 0].push({ ...t, h: 0.92 + hash(t.x, t.y, 1) * 0.12, c: C.clone().copy(t.c).offsetHSL((hash(t.x, t.y, 2) - 0.5) * 0.05, 0.02, 0.04) })); },
    hedges(list, size) { const c = size ? 1 : 0; lay(lump(0.68, 1).translate(0, 0.38, 0), new T.MeshLambertMaterial({ color: '#77856a' }), list, 45, 0, false, false); lay(ball(c ? 44 : 34, c ? 0.34 : 0.38, 11 + c), alive(lam({ map: looks[c ? 0 : 2], alphaTest: 0.45 }), 0.012, 0), list.map(t => ({ ...t, c: C.clone().copy(t.c).offsetHSL((hash(t.x, t.y, 3) - 0.5) * 0.04, 0.03, 0.07) })), 45, 0, false, false); },
    spires(list, core) { lay(core, new T.MeshLambertMaterial({ color: '#7f8c70' }), list.map(t => ({ ...t, w: 0.82 })), 60, 0, true, false); lay(spire(), alive(lam({ map: looks[2], alphaTest: 0.45 }), 0.006, 0), list.map(t => ({ ...t, c: C.clone().copy(t.c).offsetHSL(0, 0.02, 0.06) })), 60, 0, true, false); },
    // the planters' yellow flowers: two rings of petals, tipped a little
    flowers(list) { const s = Shape(), u = [0, 1, 0], a = [0.72, 0.6, 0.5], b = [1.1, 1.1, 1.1]; for (const [n, R, y, t] of [[7, 1.25, 0.25, 0], [5, 0.75, 0.75, 0.4]]) for (let i = 0; i < n; i++) { const e = i / n * 6.2832 + t, f = 3.6 / n; tri(s, [0, y * 0.4, 0], [Math.cos(e - f) * R, y, Math.sin(e - f) * R], [Math.cos(e + f) * R, y, Math.sin(e + f) * R], u, u, u, a, b, b); } lay(geo(s), alive(lam(), 0, 0), list.map(t => ({ ...t, s: t.s * 1.15, r: t.x * 9, rx: hash(t.x, t.y) * 0.9 - 0.45, rz: hash(t.y, t.x) * 0.9 - 0.45 })), 45, 0, false, false); },
    // median trees: tall bare stem, small dense crown
    stems(list) { const wood = Shape(), lf = Shape(), c = [0.44, 0.35, 0.26]; limb(wood, [[0, -0.1, 0], [0.07, 1.8, 0.05], [0, 3.6, 0]], 0.17, 0.1, c); for (const [a, b] of [[1, 0.5], [-0.9, 0.7], [0.1, -1]]) limb(wood, [[0, 3, 0], [a * 0.5, 3.6, b * 0.5], [a, 4.3, b]], 0.07, 0.03, c, 5); leafy(lf, 90, 71, 0.6, shell(0, 4.6, 0, 1.9, 1.5), 0.5); leafy(lf, 34, 72, 0.55, shell(1, 3.9, 0.5, 1.15, 0.95), 0.5); lay(geo(wood), lam({ side: T.FrontSide }), list.map(t => ({ ...t, c: white })), 60, 0, true, false); lay(geo(lf), alive(lam({ map: looks[1], alphaTest: 0.45 }), 0.006, 0), list.map(t => ({ ...t, c: C.clone().copy(t.c).offsetHSL(0, 0.02, 0.05) })), 60, 0, true, false); },
    // the ground: called when every tree is known
    ground(trunks) {
      const roads = D.roads.filter(r => !r.hide && r.p.some((p, i) => i && segNear(r.p[i - 1], p))), walks = D.walk.filter(p => p.some((q, i) => i && segNear(p[i - 1], q))), pave = paved.filter(p => p.some(q => q[0] > box[0] && q[0] < box[2] && q[1] > box[1] && q[1] < box[3])), grass = [[], []], weeds = [[], []], peb = [], fall = [], step = touch ? 0.56 : 0.42;
      // which pieces of way, road and path matter in each 4 m square, so that a point asks only those
      const S4 = 4, half = S4 * 0.75, cut = (p, w, lim, X, Y, out) => { for (let i = 1; i < p.length; i++) if (segD(X, Y, p[i - 1], p[i]) - w < lim + half) out.push([p[i - 1], p[i], w]); return out; }, known = new Map(), pb = pave.map(p => [Math.min(...p.map(q => q[0])), Math.min(...p.map(q => q[1])), Math.max(...p.map(q => q[0])), Math.max(...p.map(q => q[1])), p]);
      const square = (x, y) => { const i = Math.floor(x / S4), j = Math.floor(y / S4), k = i * 100003 + j; let c = known.get(k); if (!c) { const X = (i + 0.5) * S4, Y = (j + 0.5) * S4; c = { way: cut(way, 0, 21, X, Y, []), road: [], walk: [], pave: pb.filter(b => X > b[0] - S4 && X < b[2] + S4 && Y > b[1] - S4 && Y < b[3] + S4).map(b => b[4]) }; if (c.way.length) { roads.forEach(r => cut(r.p, r.w / 2, 1, X, Y, c.road)); walks.forEach(p => cut(p, 0, 1.05, X, Y, c.walk)); } known.set(k, c); } return c; };
      const least = (x, y, l) => { let m = 1e9; for (const s of l) { const e = segD(x, y, s[0], s[1]) - s[2]; if (e < m) m = e; } return m; };
      const open = (x, y, q) => !(bare(x, y) & 1) && !keep(x, y) && !q.pave.some(p => o.inside(p, x, y)) && !(least(x, y, q.walk) < 1.05);
      const paint = (x, y, l) => { const c = tint(x, y), k = noise(x * 0.35 + 40, y * 0.35), d = hash(x, y, 9); C.copy(c).multiplyScalar(l * (0.92 + d * 0.28)); if (k > 0.62) C.lerp(straw, (k - 0.62) * 1.5 * d); return C.clone(); };
      const row = gy => { for (let gx = box[0]; gx < box[2]; gx += step) {
        const x = gx + (hash(gx, gy) - 0.5) * step, y = gy + (hash(gx, gy, 1) - 0.5) * step, q = square(x, y); if (!q.way.length) continue; const w = least(x, y, q.way); if (w > 21) continue; const e = least(x, y, q.road); /* metres from the road's edge, below zero on it */ if (e < 0.02 || !open(x, y, q)) continue; const h = hash(gx, gy, 2), k = noise(x * 0.22, y * 0.22), z = H(x, y);
        if (e < 0.95) { // the bare shoulder: pebbles, and grass creeping in from the lawn
          if (h < 0.16) peb.push({ x, y, z: z + 0.035, s: 0.018 + hash(gx, gy, 3) ** 3 * 0.055, h: 0.6, r: h * 40, c: [rock, brick, sand][(hash(gx, gy, 4) * 2.6) | 0] }); else if (h > 1.12 - e * 0.62 - k * 0.2) grass[0].push({ x, y, z: z + 0.02, s: 0.07 + k * 0.07, w: 1.5, r: h * 50, c: paint(x, y, 1) }); continue; }
        const out = Math.min(1, Math.max(0, (21 - w) / 6)); if (h > (0.7 + k * 0.6) * out) continue; // patchy, and thinning out away from the way
        const side = bare(x, y) & 4 ? 1.3 : 1, t = hash(gx, gy, 6); // taller where no mower gets: along walls and buildings
        if (t > 0.965) weeds[t > 0.985 ? 1 : 0].push({ x, y, z, s: 0.1 + hash(gx, gy, 7) * 0.12, r: h * 50, c: paint(x, y, 1.15) });
        else grass[t > 0.6 ? 1 : 0].push({ x, y, z: z - 0.01, s: (0.1 + k * 0.13 + hash(gx, gy, 7) * 0.06) * side, w: 1.35, r: h * 50, c: paint(x, y, 1.12) });
      }
      };
      const leaves = () => {
      // fallen leaves lie round the trunks, on the road too
      trunks.forEach(([x, y, r]) => { if (!near(x, y, 24)) return; const n = Math.round((touch ? 9 : 16) * r); for (let i = 0; i < n; i++) { const a = hash(x, y, i) * 6.2832, d = Math.sqrt(hash(x, y, i + 400)) * r * 1.5, X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d; if (bare(X, Y) & 1 || keep(X, Y)) continue; const c = hash(x, y, i + 800); fall.push({ x: X, y: Y, z: H(X, Y) + 0.115, s: 0.045 + c * 0.03, r: a * 9, rz: c * 0.3 - 0.15, c: leafs[(c * leafs.length) | 0] }); } });
      };
      const gm = alive(lam(), 0.22, FAR), wm = alive(lam(), 0.05, FAR * 0.7), sm = alive(lam({ side: T.FrontSide }), 0, FAR * 0.5);
      const last = [leaves, () => lay(tuft(7, 3, 0.05), gm, grass[0], 14, FAR), () => lay(tuft(9, 8, 0.042), gm, grass[1], 14, FAR), () => lay(weed(7, 4), wm, weeds[0], 28, FAR * 0.7), () => lay(weed(5, 6, true), wm, weeds[1], 28, FAR * 0.7),
        () => lay(stone, sm, peb, 28, FAR * 0.5), () => lay(dry, alive(lam(), 0, FAR * 0.6), fall, 28, FAR * 0.6)];
      // the ground plants grow in once the map is open, a few milliseconds per frame, so that nobody waits for them
      let gy = box[1]; grow = () => { const t = performance.now(); while (gy < box[3]) { row(gy); gy += step; if (performance.now() - t > 4) return; } if (last.length) { last.shift()(); return; } count(); grow = null; };
      grown.forEach((l, k) => { if (!l.length) return; const [w, f] = tree(k); lay(w, lam({ side: T.FrontSide }), l.map(t => ({ ...t, c: white })), 90, 0, true, false); lay(f, alive(lam({ map: looks[[0, 1, 2, 0][k]], alphaTest: 0.45 }), 0.006, 0), l, 90, 0, true, false); });
      const count = () => Object.assign(stats, { grass: grass[0].length + grass[1].length, weeds: weeds[0].length + weeds[1].length, peb: peb.length, fall: fall.length, trees: grown.map(l => l.length), groups: all.length });
    },
    // each frame: the wind, and which cells are near enough to draw
    tick(cam, dt) { if (grow) grow(); if (!calm) time.value += dt; const p = cam.position; for (const a of all) if (a.far) a.q.visible = share > 0 && Math.hypot(a.x - p.x, a.y - p.z) < a.far + a.r && p.y < 60; },
    // a slow device gets fewer plants on the ground; false when there is nothing left to save
    less() { if (share <= 0) return false; share = share > 0.6 ? 0.5 : share > 0.3 ? 0.25 : 0; for (const a of all) if (a.thin) a.q.count = Math.ceil(a.n * share); return true; }
  };
  // phones begin with half the ground plants
  let share = touch ? 0.5 : 1, grow = null; const cl = c => new T.Color(c), white = cl('#ffffff'), straw = cl('#c9b56a'), rock = cl('#a9a498'), brick = cl('#a05a44'), sand = cl('#c4ab82'), leafs = ['#a8763a', '#8a5a2c', '#c79a4a', '#6f4a28', '#94903f'].map(cl);
  const segNear = (a, b) => Math.max(a[0], b[0]) > box[0] - 5 && Math.min(a[0], b[0]) < box[2] + 5 && Math.max(a[1], b[1]) > box[1] - 5 && Math.min(a[1], b[1]) < box[3] + 5;
  return api;
};
