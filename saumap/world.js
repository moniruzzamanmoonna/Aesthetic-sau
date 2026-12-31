// Builds the static campus from campus.json. Map metres: x east, y north. Three.js: x, height, -y.
function buildWorld(D, scene) {
  const T = THREE, W = {};
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const col = h => new T.Color(h);

  // sand courts seen on the satellite image: volleyball by the mosque, tennis by the old hall
  const COURTS = [{ p: [[22, -18], [60, -20]], w: 20 }, { p: [[-55, 87], [-54, 64]], w: 21 }];
  // ---------- height lookup on the same triangles as the ground mesh
  const h = D.h, nx = D.nx, ny = D.ny, S = D.s;
  // hillocks behind the wall north of the halls: x, y, half length, half width, turn, rise. Places and sizes follow the satellite image, the height data smooths them away, so the rise is an estimate
  const TILA = [[-87, 223, 33, 20, 0, 8], [-40, 212, 25, 20, 1.2, 7], [-13, 262, 38, 27, 0.4, 12], [-158, 232, 40, 31, 0.5, 11], [-82, 270, 34, 23, 0.3, 10], [-125, 312, 62, 27, 0, 12], [48, 312, 44, 30, 0.3, 11]];
  // quiet places with birds: every pond, the hillocks, the big trees by the water tank, Prem Chattar, the way to the eco park; x, y, radius
  W.quiet = [...D.ponds.map(({ p }) => { const x = p.reduce((s, q) => s + q[0], 0) / p.length, y = p.reduce((s, q) => s + q[1], 0) / p.length; return [x, y, Math.max(...p.map(q => Math.hypot(q[0] - x, q[1] - y)))]; }), ...TILA.map(([x, y, l]) => [x, y, l]), [-139.5, -36.5, 14], [133, -133, 14], [330, 480, 110], [520, 700, 130], [700, 850, 90]];
  const tila = (x, y) => { let m = 0; TILA.forEach(([a, b, l, w, t, e]) => { const u = x - a, v = y - b, c = Math.cos(t), s = Math.sin(t), q = 1 - ((u * c + v * s) / l) ** 2 - ((v * c - u * s) / w) ** 2; if (q > 0) m = Math.max(m, e * q * q * (3 - 2 * q)); }); return m; };
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) h[j * nx + i] += 10 * tila(D.x0 + i * S, D.y0 + j * S);
  const hAt = (i, j) => h[Math.min(ny - 1, Math.max(0, j)) * nx + Math.min(nx - 1, Math.max(0, i))] / 10;
  const H = W.H = (x, y) => {
    const u = (x - D.x0) / S, v = (y - D.y0) / S, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j;
    const p = hAt(i, j), q = hAt(i + 1, j), r = hAt(i, j + 1), s = hAt(i + 1, j + 1);
    return a + b <= 1 ? p + (q - p) * a + (r - p) * b : s + (r - s) * (1 - a) + (q - s) * (1 - b);
  };

  // ---------- July 36 gate: position and frame. The open bay spans the road, the centre pier stands beside it.
  const G1 = (() => {
    const r = D.roads.find(r => r.n.includes('হাজার')).p, e = r[0][0] > r[r.length - 1][0] ? r : [...r].reverse(), L = Math.hypot(e[1][0] - e[0][0], e[1][1] - e[0][1]);
    const ux = (e[1][0] - e[0][0]) / L, uy = (e[1][1] - e[0][1]) / L; // into the campus
    const o = { ux, uy, px: -uy, py: ux, x: e[0][0] + ux * 13, y: e[0][1] + uy * 13 };
    if (o.py > 0) { o.px = -o.px; o.py = -o.py; } // p points south, the left side for someone arriving
    o.at = (s, d) => [o.x + o.px * s + ux * d, o.y + o.py * s + uy * d]; return o;
  })();

  // Pubali Bank's small branch with cash machines, just inside the little gate; Utso asked for it here, its look is not from a photograph
  const BK = { x: 112.6, y: -62.6, ux: Math.cos(0.08), uy: Math.sin(0.08), hl: 5.4, hw: 2 };
  BK.at = (s, d) => [BK.x + BK.ux * s + BK.uy * d, BK.y + BK.uy * s - BK.ux * d]; // s east along the front, d out towards the lane
  D.b.push({ n: 'পূবালী ব্যাংক (শাখা ও এটিএম)', k: 'booth', f: 1, u: 1, p: [BK.at(-BK.hl, BK.hw), BK.at(BK.hl, BK.hw), BK.at(BK.hl, -BK.hw), BK.at(-BK.hl, -BK.hw)] });

  const dens = W.dens = (p, st) => {
    const o = []; for (let i = 0; i < p.length - 1; i++) {
      const [a, b] = p[i], [c, d] = p[i + 1], L = Math.hypot(c - a, d - b), n = Math.max(1, Math.ceil(L / st));
      for (let k = 0; k < n; k++) o.push([a + (c - a) * k / n, b + (d - b) * k / n]);
    } o.push(p[p.length - 1]); return o;
  };
  // two lanes were drawn through a building: the one by the library stops short of it, the one by the goat sheds goes round it
  { const put = (r, p) => { const q = D.roads.find(q => q.p.some(a => a[0] === r[0] && a[1] === r[1])); if (q) q.p = p; };
    put([77, -134], [[72, -38.1], [76, -46], [76.2, -60], [74, -70], [75, -90]]); put([178, -96], [[141.2, -103.2], [158, -104.5], [168, -104.1], [173, -98], [175.3, -86], [191.2, -83.9]]);
    // the small lane from the little gate ran on through the piers of the July 36 gate; now it goes past the bank and turns north behind it. The path net follows, so nobody walks or rides through the piers
    const E = D.edges, cut = (a, b) => { const i = E.findIndex(e => (e[0] === a && e[1] === b) || (e[0] === b && e[1] === a)); if (i >= 0) E.splice(i, 1); }, r = D.roads.find(r => r.p.some(q => q[0] === 122.8 && q[1] === -66.9)), s = D.roads.find(r => r.p[0][0] === 109.8 && r.p[0][1] === -38.6);
    r.p = r.p.slice(0, r.p.findIndex(q => q[0] === 122.8) + 1); s.p[0] = [104, -38]; D.roads.push({ p: [[100.2, -69], [100.8, -56], [102, -45], [102, -38]], w: 3.6, k: 'asphalt', n: '' });
    [[100.4, -65], [100.6, -61], [100.8, -57], [101.2, -53], [101.6, -49], [102, -45], [102, -41], [103.4, -38], [103.8, -38]].forEach((p, i) => { D.nodes[2407 + i] = p; }); D.nodes[4389] = [103.8, -38.1]; cut(2406, 2407); cut(2413, 2414); E.push([4501, 2407], [2413, 4437]);
    [72.4, 74.6, 76, 76.1, 76.2, 75].forEach((x, i) => { D.nodes[4477 + i][0] = x; }); // clear of the flagpoles
    for (let i = 4483; i <= 4495; i++) { const y = Math.max(-90, -70 - (i - 4483) * 5); D.nodes[i] = [74 + (-70 - y) * 0.05, y]; }
    [[166, -104.2], [169.5, -102.3], [173, -98], [174.3, -92], [175.3, -86], [183, -85]].forEach((p, i) => D.nodes[4469 + i] = p); }
  // ---------- the Shah Madani corner, after the satellite image and Street View: Alurtol road runs a little further north and narrower than the survey line, the lane to the hostel is shut by its gate
  const MJ = W.mj = (t, c) => [-247.2 + 0.79 * t - 0.613 * c, -970.6 + 0.613 * t + 0.79 * c], MOFF = t => t < 0 || t > 105 ? 0 : t < 18 ? t / 18 * 3.5 : t < 60 ? 3.5 : 3.5 * (105 - t) / 45;
  {
    const N = D.nodes, A = D.roads.find(r => r.n === 'আলুরতল রোড' && r.p[0][0] === -247.2), ids = [510, 511, 512, 513, 514, 500, 515, 516, 517, 518, 519, 520, 521, 522, 523, 524, 525, 526];
    ids.forEach(i => { const [x, y] = N[i], o = MOFF((x + 247.2) * 0.79 + (y + 970.6) * 0.613); N[i] = [x - 0.613 * o, y + 0.79 * o]; });
    D.roads.push({ p: [A.p[0], ...ids.map(i => N[i])], w: 6.6, k: 'asphalt', n: A.n }); A.p = A.p.slice(1); A.p[0] = N[526];
    D.edges = D.edges.filter(e => !e.some(i => i > 500 && i < 510)); for (let i = 501; i < 510; i++) N[i] = [1e5, 1e5];
    D.roads.find(r => r.p.length === 2 && r.p[0][0] === -219 && r.p[0][1] === -948.6).p = [[-229.4, -935.4], [-235.5, -927], [-242.5, -916.5], [-250.2, -905]];
    D.roads.forEach(r => { if (r.n === 'ইলেকট্রিক সাপ্লাই রোড' && r.p.some(q => q[0] === -247.2)) { r.w = 8.5; r.main = 1; } });
    D.walk = D.walk.map(p => p.filter(q => !(q[0] < -219 && q[1] < -940))).filter(p => p.length > 1); D.walk.push([[-195.9, -936.9], [-222, -957.6], [-227, -960], [-231.6, -964.6], [-230.6, -969.6], [-223.6, -974.6], [-200, -990.9], [-177, -1006.4]]);
    const h = D.b.find(b => b.p[0][0] === -229.1 && b.p[0][1] === -892.4), f = D.b.find(b => b.p[0][0] === -220.5 && b.p[0][1] === -1005); h.k = 'mc2'; h.n = 'এমসি কলেজ ছাত্রী হোস্টেল-২'; f.k = 'blu'; f.f = 6;
    D.wall.push(...[[[-236.4, -947.2], [-243, -953.6], [-248.6, -957], [-252.6, -953.4], [-262, -941.5], [-270.5, -925], [-281, -908]], [[-224.2, -934.8], [-222.3, -939.3], [-200, -922], [-176, -903.4]]].map(p => dens(p, 3)));
  }
  // ---------- round the Shaheed Minar: one smooth concrete road past the veterinary building; the two paths under the steps and into the forecourt stay in the net but are not drawn
  {
    const r = D.roads.find(r => r.p[0][0] === -136.6 && r.p[0][1] === -200.8), at = r.p.findIndex(q => q[0] === -122.1), N = D.nodes, key = [[-136.6, -200.8], [-138, -184], [-139.8, -169], [-141.3, -156], [-140, -147.6], [-135.4, -142.6], [-128, -139.8], [-121.4, -137.4], [-117.6, -132.8], [-117, -125], [-118.2, -113], [-120.2, -98]];
    let s = key; for (let k = 0; k < 3; k++) s = [s[0], ...s.slice(1).flatMap((b, i) => { const a = s[i]; return [[a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]]; }), s[s.length - 1]];
    r.p = [...s, ...r.p.slice(at)]; r.w = 4.4;
    for (let i = 2585; i <= 2608; i++) { let bd = 1e9, b = N[i]; dens(s, 0.3).forEach(q => { const d = Math.hypot(q[0] - N[i][0], q[1] - N[i][1]); if (d < bd) { bd = d; b = q; } }); if (N[i][1] < -100) N[i] = b; }
    D.roads.forEach(q => { if (q.k === 'path' && ((q.p[0][0] === -117.4 && q.p[0][1] === -134.4) || (q.p[0][0] === -117.6 && q.p[0][1] === -127.8))) q.hide = 1; });
  }
  // ---------- walled places nobody may enter: the girls' halls and the vice-chancellor's residence. Outlines follow the satellite image; g is the closed gate: edge, middle in metres along it
  const SHUT = W.shut = [
    { p: [[-124, -284.8], [-90.5, -284], [-88.5, -281.5], [-23, -279.8], [-20.6, -348], [-119.5, -349], [-124, -331]], g: [0, 19] },
    { p: [[85, -98.2], [112.2, -94.1], [114, -107.9], [88.3, -112]], g: [1, 7] },
    { p: [[-68, -203.5], [-35, -198], [-12, -197], [-9, -211], [-25, -228], [-25, -243.5], [-58, -243.5], [-68, -228]], g: [5, 28] }];
  SHUT.forEach(s => { const n = s.p.length; s.p.forEach((a, i) => { const b = s.p[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]), at = k => [a[0] + (b[0] - a[0]) * k / L, a[1] + (b[1] - a[1]) * k / L];
    if (i !== s.g[0]) return D.wall.push(dens([a, b], 3)); const m = s.g[1]; s.at = at(m); s.u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; D.wall.push(dens([a, at(m - 2.6)], 3), dens([at(m + 2.6), b], 3)); }); });
  // boundary wall behind the lane from Zia hall to Osmani hall, with the hillocks outside it. Trees hide its exact line on the satellite image
  D.wall.push(dens([[-61.3, 184], [-52, 178.6], [-29, 177], [12, 175.4]], 3));
  // ---------- far side of the Alurtol road, opposite the campus wall: road edge, drain, lamp posts, wall. The satellite image shows the drain and most of the wall
  // the lamp posts go on along the same side all the way to the Madani corner
  const FAR = W.far = { drain: [], wall: [], lamps: [] };
  {
    const main = D.roads.filter(r => r.n === 'আলুরতল রোড').map(r => r.p), side = D.roads.filter(r => r.n !== 'আলুরতল রোড'), line = [];
    const near = (P, x, y, close) => { let d = 1e9; for (let i = close ? 0 : 1; i < P.length; i++) { const [a, b] = P[(i || P.length) - 1], [c, e] = P[i], k = Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (e - b)) / ((c - a) ** 2 + (e - b) ** 2 || 1))); d = Math.min(d, Math.hypot(a + (c - a) * k - x, b + (e - b) * k - y)); } return d; };
    main.forEach(p => { for (let i = 1; i < p.length; i++) { const [a, b] = p[i - 1], [c, e] = p[i]; if (Math.max(b, e) < 29.5) line.push(b < e ? [[a, b], [c, e]] : [[c, e], [a, b]]); } });
    line.sort((a, b) => a[0][1] - b[0][1]);
    const P = line.map(q => q[0]).concat([line[line.length - 1][1]]), nr = line.map(([a, b]) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l, (a[0] - b[0]) / l]; }); // nr points away from the campus
    const off = o => P.map((q, i) => { const m = nr[Math.max(0, i - 1)], n = nr[Math.min(nr.length - 1, i)], k = 1 + m[0] * n[0] + m[1] * n[1]; return [q[0] + (m[0] + n[0]) / k * o, q[1] + (m[1] + n[1]) / k * o]; });
    const walk = (o, step, fn) => { const Q = off(o); let s = step / 2; for (let i = 1; i < Q.length; i++) { const [a, b] = Q[i - 1], [c, e] = Q[i], L = Math.hypot(c - a, e - b); for (; s < L; s += step) fn(a + (c - a) * s / L, b + (e - b) * s / L, nr[i - 1]); s -= L; } };
    const open = (x, y, g) => side.every(r => near(r.p, x, y) > r.w / 2 + g) && D.b.every(b => near(b.p, x, y, 1) > 0.8) && D.ponds.every(b => near(b.p, x, y, 1) > 0.8);
    const runs = (o, out, g, end) => { let c = null; walk(o, 1, (x, y) => { if (y < end || !open(x, y, g)) { c = null; return; } if (!c) out.push(c = []); c.push([x, y]); }); };
    runs(5, FAR.drain, 0.7, -580); const w = []; runs(6.6, w, 1.1, -507); // the image shows the drain on this side down to y -580, the wall only down to gate 6
    w.filter(p => p.length > 3).forEach(p => FAR.wall.push(p.filter((q, i) => i % 5 === 0 || i === p.length - 1)));
    walk(5.85, 17, (x, y, n) => { if (open(x, y, 1.2)) FAR.lamps.push([x, y, n[0], n[1]]); });
    D.wall.push(...FAR.wall);
    // the drain takes the place of the plain footpath on this side
    const dr = off(5).filter(q => q[1] > -585); D.walk = D.walk.flatMap(p => { const o = []; let c = null; dens(p, 2).forEach(q => { if (near(dr, q[0], q[1]) < 1.3) { c = null; return; } if (!c) o.push(c = []); c.push(q); }); return o.filter(q => q.length > 1); });
  }

  // ---------- 1 m mask: 1 blocked, 2 road, 4 building or pond margin (no trees)
  const mw = (nx - 1) * S, mh = (ny - 1) * S;
  const mask = new Uint8Array(mw * mh);
  const layer = (bit, clear, draw) => {
    const c = document.createElement('canvas'); c.width = mw; c.height = mh;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.setTransform(1, 0, 0, -1, -D.x0, mh + D.y0); g.lineJoin = g.lineCap = 'round';
    draw(g);
    const d = g.getImageData(0, 0, mw, mh).data;
    for (let k = 0; k < mask.length; k++) if (d[k * 4 + 3] > 110) mask[k] = clear ? mask[k] & ~bit : mask[k] | bit;
  };
  const path = W.path = (g, p, close) => { g.beginPath(); p.forEach((a, i) => i ? g.lineTo(a[0], a[1]) : g.moveTo(a[0], a[1])); if (close) g.closePath(); };
  layer(1, false, g => {
    g.lineWidth = 1; D.b.forEach(b => { path(g, b.p, 1); g.fill(); g.stroke(); });
    D.ponds.forEach(b => { path(g, b.p, 1); g.fill(); });
    g.lineWidth = 1.8; D.bed.forEach(p => { path(g, p); g.stroke(); }); D.wall.forEach(p => { path(g, p); g.stroke(); });
  });
  layer(1, true, g => D.roads.forEach(r => { g.lineWidth = Math.max(3, r.w); path(g, r.p); g.stroke(); }));
  layer(1, false, g => { D.b.forEach(b => { path(g, b.p, 1); g.fill(); }); SHUT.forEach(s => { path(g, s.p, 1); g.fill(); }); }); // a road never opens a way through a building
  layer(1, false, g => {
    const dot = (s, d, r) => { const [x, y] = G1.at(s, d); g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
    dot(4.9, 0, 1.8); dot(4.9, -4.3, 1.7); dot(4.9, 4.4, 1.7); dot(-4.9, 0, 1); D.trow.forEach(t => { g.beginPath(); g.arc(t[0], t[1], 0.45, 0, 7); g.fill(); }); g.lineWidth = 0.8; path(g, [G1.at(5, 0), G1.at(13.5, 0)]); g.stroke();
  });
  layer(2, false, g => D.roads.forEach(r => { g.lineWidth = r.w + 3; path(g, r.p); g.stroke(); }));
  layer(4, false, g => {
    g.lineWidth = 7; D.b.forEach(b => { path(g, b.p, 1); g.fill(); g.stroke(); });
    g.lineWidth = 3; D.ponds.forEach(b => { path(g, b.p, 1); g.fill(); g.stroke(); });
    path(g, D.pitch, 1); g.fill(); COURTS.forEach(c => { path(g, c.p); g.lineWidth = c.w + 4; g.stroke(); }); D.walk.concat(D.bed).forEach(p => { path(g, p); g.lineWidth = 3.4; g.stroke(); }); g.lineWidth = 3; D.wall.forEach(p => { path(g, p); g.stroke(); });
  });
  const M = W.M = (x, y) => {
    const i = Math.floor(x - D.x0), j = Math.floor(mh - (y - D.y0));
    return i < 2 || j < 2 || i >= mw - 2 || j >= mh - 2 ? 1 : mask[j * mw + i];
  };
  const inside = W.inside = (p, x, y) => {
    let c = false;
    for (let i = 0, j = p.length - 1; i < p.length; j = i++)
      if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c;
    return c;
  };

  // ---------- textures drawn in code
  const tex = (w, hh, f, rx, ry) => {
    const c = document.createElement('canvas'); c.width = w; c.height = hh; f(c.getContext('2d'), w, hh);
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
    if (rx) t.repeat.set(rx, ry); return t;
  };
  const speck = (g, w, hh, n, cs, s) => { for (let i = 0; i < n; i++) { g.fillStyle = cs[i % cs.length]; g.fillRect(rnd() * w, rnd() * hh, s * (0.5 + rnd()), s * (0.5 + rnd())); } };
  const grassT = tex(256, 256, (g, w, hh) => { g.fillStyle = '#e6e6e0'; g.fillRect(0, 0, w, hh); speck(g, w, hh, 5200, ['#ffffff', '#cfd2c4', '#dfe3d2', '#bfc6b2'], 3); }, mw / 6, mh / 6);
  // pale cast concrete with a joint every few metres
  const asphT = tex(256, 256, (g, w, hh) => { g.fillStyle = '#c3beb2'; g.fillRect(0, 0, w, hh); speck(g, w, hh, 5000, ['#b8b3a6', '#cdc8bd', '#beb8aa', '#aeaa9e'], 3); g.fillStyle = 'rgba(120,112,98,.16)'; g.fillRect(w * 0.2, 0, w * 0.13, hh); g.fillRect(w * 0.67, 0, w * 0.13, hh); g.fillStyle = '#8f8a7d'; g.fillRect(0, 0, w, 4); });
  const brickT = tex(256, 256, (g, w, hh) => {
    g.fillStyle = '#8b5a48'; g.fillRect(0, 0, w, hh); const cs = ['#b4644a', '#a9573f', '#bd7156', '#a86550', '#b96a4a'];
    for (let j = 0; j < 16; j++) for (let i = -1; i < 8; i++) { g.fillStyle = cs[(rnd() * 5) | 0]; g.fillRect(i * 32 + (j % 2) * 16 + 1, j * 16 + 1, 30, 14); }
  });
  brickT.repeat.set(2, 2);
  const dirtT = tex(128, 128, (g, w, hh) => { g.fillStyle = '#b49a72'; g.fillRect(0, 0, w, hh); speck(g, w, hh, 1500, ['#a88d66', '#c0a77f', '#9c8560'], 3); });

  const slabT = tex(64, 64, (g, w, hh) => { g.fillStyle = '#c7c3b8'; g.fillRect(0, 0, w, hh); speck(g, w, hh, 500, ['#bdb9ae', '#d1cdc2'], 3); g.fillStyle = '#8f8b81'; g.fillRect(0, 0, w, 3); });

  // ---------- ground
  {
    const n = nx * ny, pos = new Float32Array(n * 3), c = new Float32Array(n * 3), uv = new Float32Array(n * 2), ix = [];
    const A = col('#8cb257'), B = col('#6f9c46'), F = col('#4f8040'), P = col('#a4cc62'), K = col('#a5946c'), O = col('#a9aa7a'), R = col('#a8804f'), t = new T.Color();
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const k = j * nx + i, x = D.x0 + i * S, y = D.y0 + j * S, e = h[k] / 10;
      pos.set([x, e, -y], k * 3); uv.set([i / (nx - 1), j / (ny - 1)], k * 2);
      const w = 0.5 + 0.5 * Math.sin(x * 0.045 + Math.sin(y * 0.03) * 2) * Math.cos(y * 0.05);
      t.copy(A).lerp(B, w).lerp(F, Math.min(1, Math.max(0, (e - 5) / 9)));
      if (inside(D.park, x, y)) t.copy(F); else if (!inside(D.uni, x, y)) t.lerp(O, 0.45);
      const ti = tila(x, y); if (ti) t.lerp(R, Math.min(0.8, ti / 5));
      if (inside(D.pitch, x, y)) t.copy(P);
      if (D.ponds.some(q => inside(q.p, x, y))) t.copy(K).multiplyScalar(0.7);
      c.set([t.r, t.g, t.b], k * 3);
      if (i < nx - 1 && j < ny - 1) ix.push(k, k + 1, k + nx, k + 1, k + nx + 1, k + nx);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('color', new T.BufferAttribute(c, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2));
    g.setIndex(ix); g.computeVertexNormals();
    const m = new T.Mesh(g, new T.MeshLambertMaterial({ map: grassT, vertexColors: true })); m.receiveShadow = true; scene.add(m);
    W.tint = (x, y) => { const k = Math.min(ny - 1, Math.max(0, Math.round((y - D.y0) / S))) * nx + Math.min(nx - 1, Math.max(0, Math.round((x - D.x0) / S))); return { r: c[k * 3], g: c[k * 3 + 1], b: c[k * 3 + 2], isColor: true }; };
    const far = new T.Mesh(new T.CircleGeometry(2600, 40).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ color: '#8a9a5e' })); far.position.y = -4.5; scene.add(far);
  }

  // ---------- roads as ribbons draped on the ground
  const ribbon = (list, extra, lift, mat, order) => {
    const pos = [], uv = [], ix = [];
    list.forEach(r => {
      const p = dens(r.p, 1.6), w = (r.w + extra) / 2; let L = 0;
      p.forEach((a, i) => {
        const q = p[Math.max(0, i - 1)], n = p[Math.min(p.length - 1, i + 1)], dx = n[0] - q[0], dy = n[1] - q[1], l = Math.hypot(dx, dy) || 1, ox = -dy / l, oy = dx / l;
        if (i) L += Math.hypot(a[0] - q[0], a[1] - q[1]);
        const b = pos.length / 3;
        for (let s = -2; s <= 2; s++) { const x = a[0] + ox * w * s / 2, y = a[1] + oy * w * s / 2; pos.push(x, H(x, y) + lift, -y); uv.push((s + 2) / 4, L / 3); }
        if (i < p.length - 1) for (let s = 0; s < 4; s++) ix.push(b + s, b + s + 5, b + s + 1, b + s + 1, b + s + 5, b + s + 6);
      });
      for (const e of [r.p[0], r.p[r.p.length - 1]]) {
        const b = pos.length / 3; pos.push(e[0], H(e[0], e[1]) + lift, -e[1]); uv.push(0.5, 0.5);
        for (let k = 0; k <= 14; k++) { const t = k / 14 * 6.2832, x = e[0] + Math.cos(t) * w, y = e[1] + Math.sin(t) * w; pos.push(x, H(x, y) + lift, -y); uv.push(0.5 + Math.cos(t) * 0.4, 0.5 + Math.sin(t) * 0.4); if (k) ix.push(b, b + k, b + k + 1); }
      }
    });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
    mat.polygonOffset = true; mat.polygonOffsetFactor = -order; mat.polygonOffsetUnits = -order * 2; mat.side = T.DoubleSide;
    const m = new T.Mesh(g, mat); m.receiveShadow = true; m.renderOrder = order; scene.add(m);
  };
  ribbon(D.roads.filter(r => !r.hide), 1.8, 0.03, new T.MeshLambertMaterial({ map: dirtT }), 1);
  ribbon(COURTS, 0, 0.05, new T.MeshLambertMaterial({ map: dirtT, color: '#ffe9c4' }), 2);
  ribbon(D.walk.map(p => ({ p, w: 1.9 })), 0, 0.16, new T.MeshLambertMaterial({ map: slabT }), 4);
  ribbon(D.roads.filter(r => r.k === 'brick'), 0, 0.06, new T.MeshLambertMaterial({ map: brickT }), 2);
  // the unpaved lane: red earth, patchy, with old puddles
  const mudT = tex(512, 512, (g, w, hh) => { g.fillStyle = '#a9705a'; g.fillRect(0, 0, w, hh); const blob = (x, y, r, k, c) => { for (const o of [-hh, 0, hh]) { const q = g.createRadialGradient(x, y + o, 0, x, y + o, r); q.addColorStop(0, c); q.addColorStop(1, c.replace(/[\d.]+\)$/, '0)')); g.save(); g.fillStyle = q; g.translate(0, (y + o) * (1 - k)); g.scale(1, k); g.fillRect(x - r, y + o - r, r * 2, r * 2); g.restore(); } }; for (let i = 0; i < 70; i++) blob(rnd() * w, rnd() * hh, 30 + rnd() * 80, 1, ['rgba(140,82,60,.35)', 'rgba(196,150,122,.35)', 'rgba(122,74,56,.28)'][i % 3]); for (const x of [0.28, 0.7]) { g.fillStyle = 'rgba(104,62,46,.28)'; g.fillRect(w * x - 26, 0, 52, hh); g.fillStyle = 'rgba(104,62,46,.22)'; g.fillRect(w * x - 14, 0, 28, hh); } speck(g, w, hh, 5000, ['#9c6550', '#b67f68', '#a06a54', '#c09078'], 2); for (let i = 0; i < 4; i++) { const x = w * [0.28, 0.7][i % 2], y = 60 + i * 120; g.fillStyle = 'rgba(92,58,44,.7)'; g.beginPath(); g.ellipse(x, y, 34, 30, 0, 0, 7); g.fill(); g.fillStyle = '#93a0a0'; g.beginPath(); g.ellipse(x, y, 25, 21, 0.2, 0, 7); g.fill(); } });
  mudT.repeat.set(1, 0.3);
  ribbon(D.roads.filter(r => r.k === 'mud'), 0, 0.07, new T.MeshLambertMaterial({ map: mudT }), 2);
  ribbon(D.roads.filter(r => r.k === 'asphalt'), 0, 0.08, new T.MeshLambertMaterial({ map: asphT }), 3);

  // ---------- water
  W.water = new T.MeshPhongMaterial({ color: '#3f8f8a', shininess: 120, specular: '#9fd8e0', transparent: true, opacity: 0.9 });
  D.ponds.forEach(q => {
    const g = new T.ShapeGeometry(new T.Shape(q.p.map(a => new T.Vector2(a[0], a[1])))).rotateX(-Math.PI / 2);
    const m = new T.Mesh(g, W.water); m.position.y = q.l; m.receiveShadow = true; scene.add(m);
  });

  // ---------- small mesh builder: coloured quads and boxes merged into one geometry
  const Bag = () => ({ p: [], n: [], c: [], uv: [] });
  const quad = (b, a, q, r, s, nrm, c, uv) => {
    for (const [v, t] of [[a, 0], [q, 1], [r, 2], [a, 0], [r, 2], [s, 3]]) { b.p.push(...v); b.n.push(...nrm); b.c.push(c.r, c.g, c.b); b.uv.push(...(uv ? uv[t] : [0, 0])); }
  };
  // box on the ground plane: centre, half extents along (ux,uy) and its normal, y0..y1
  const boxOn = (b, x, y, ux, uy, hl, hw, y0, y1, c) => {
    const vx = -uy, vy = ux, P = (s, t, e) => [x + ux * hl * s + vx * hw * t, e, -(y + uy * hl * s + vy * hw * t)];
    const N = (a, d) => [a, 0, -d];
    quad(b, P(-1, -1, y0), P(1, -1, y0), P(1, -1, y1), P(-1, -1, y1), N(-vx, -vy), c);
    quad(b, P(1, 1, y0), P(-1, 1, y0), P(-1, 1, y1), P(1, 1, y1), N(vx, vy), c);
    quad(b, P(1, -1, y0), P(1, 1, y0), P(1, 1, y1), P(1, -1, y1), N(ux, uy), c);
    quad(b, P(-1, 1, y0), P(-1, -1, y0), P(-1, -1, y1), P(-1, 1, y1), N(-ux, -uy), c);
    quad(b, P(-1, -1, y1), P(1, -1, y1), P(1, 1, y1), P(-1, 1, y1), [0, 1, 0], c);
    quad(b, P(-1, 1, y0), P(1, 1, y0), P(1, -1, y0), P(-1, -1, y0), [0, -1, 0], c);
  };
  const mesh = (b, mat, cast = true) => {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(b.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(b.c, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(b.uv, 2));
    const m = new T.Mesh(g, mat); m.castShadow = cast; m.receiveShadow = true; scene.add(m); return m;
  };
  const plain = new T.MeshLambertMaterial({ vertexColors: true });

  // ---------- buildings: real footprints; colours and storeys are guesses
  const FH = 3.2;
  const facade = f => tex(128, 128, f);
  const pane = (g, x, y, w, hh) => { g.fillStyle = '#5c6b70'; g.fillRect(x - 4, y - 4, w + 8, hh + 8); const s = g.createLinearGradient(x, y, x + w, y + hh); s.addColorStop(0, '#9cc4d2'); s.addColorStop(1, '#426a7c'); g.fillStyle = s; g.fillRect(x, y, w, hh); g.fillStyle = '#eef0ea'; g.fillRect(x + w / 2 - 1.5, y, 3, hh); };
  const mats = {
    fac: facade((g, w) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, w); pane(g, 24, 38, 80, 52); g.fillStyle = '#d9d6cc'; g.fillRect(12, 24, 104, 7); g.fillStyle = '#e3e0d6'; g.fillRect(0, 0, 9, w); }),
    hall: facade((g, w) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, w); g.fillStyle = '#6d7674'; g.fillRect(12, 18, 104, 70); g.fillStyle = '#8b5e3c'; g.fillRect(26, 26, 28, 62); pane(g, 70, 36, 34, 30); g.fillStyle = '#e9e6da'; g.fillRect(12, 80, 104, 24); g.fillStyle = '#c9c5b6'; for (let i = 18; i < 116; i += 10) g.fillRect(i, 82, 4, 20); }),
    res: facade((g, w) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, w); pane(g, 40, 36, 48, 50); g.fillStyle = '#ddd8ca'; g.fillRect(30, 90, 68, 6); }),
    out: facade((g, w) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, w); pane(g, 42, 40, 44, 44); })
  };
  // colours taken from the campus video: painted in full, so the wall tint for these stays white
  const two = (wall, f) => facade((g, w) => { g.fillStyle = wall; g.fillRect(0, 0, w, w); f(g, w); });
  mats.econ = two('#a9d3ea', (g, w) => { const br = '#b0553a'; g.fillStyle = br; g.fillRect(0, 0, 9, w); g.fillRect(119, 0, 9, w); g.fillRect(9, 92, 110, 22); g.fillStyle = '#e9f3f8'; g.fillRect(9, 24, 110, 5); g.fillRect(9, 88, 110, 5); g.fillStyle = '#f3f6f6'; g.fillRect(20, 30, 88, 58); for (const x of [23, 65]) { g.fillStyle = '#8ea3aa'; g.fillRect(x, 33, 40, 15); g.fillStyle = '#3f5661'; g.fillRect(x, 52, 40, 34); } g.fillStyle = 'rgba(60,30,20,.18)'; for (let y = 95; y < 114; y += 5) g.fillRect(9, y, 110, 1); });
  mats.econb = two('#bcdcf0', (g, w) => { g.fillStyle = '#e9f3f8'; g.fillRect(34, 26, 60, 5); g.fillStyle = '#f3f6f6'; g.fillRect(38, 31, 52, 52); g.fillStyle = '#4a5f69'; g.fillRect(42, 35, 20, 45); g.fillRect(66, 35, 20, 45); g.fillStyle = '#b0553a'; g.fillRect(38, 84, 52, 17); });
  // Agricultural Engineering: grey-white frame filled with brick, narrow windows with white hoods
  mats.aet = two('#e3e5e4', (g, w) => { g.fillStyle = '#a9563c'; g.fillRect(12, 18, 104, 90); g.fillStyle = 'rgba(70,30,20,.2)'; for (let y = 26; y < 102; y += 6) g.fillRect(17, y, 94, 1); for (const x of [27, 75]) { g.fillStyle = '#eceeed'; g.fillRect(x, 30, 26, 52); g.fillStyle = '#495a60'; g.fillRect(x + 3, 35, 9, 42); g.fillRect(x + 14, 35, 9, 42); } g.fillStyle = '#f0f1f0'; g.fillRect(0, 114, w, 14); });
  mats.vetn = two('#f1f1ee', (g, w) => { pane(g, 30, 36, 74, 50); g.fillStyle = '#d9dbd9'; g.fillRect(24, 28, 86, 4); g.fillStyle = '#a9563c'; g.fillRect(0, 0, 13, w); g.fillStyle = '#e0e1de'; g.fillRect(0, 118, w, 6); });
  mats.tsc = two('#f2f3f0', (g, w) => { pane(g, 34, 36, 60, 48); g.fillStyle = '#d6dad8'; g.fillRect(28, 28, 72, 5); g.fillRect(0, 112, w, 4); });
  mats.whall = two('#f4f5f3', (g, w) => { g.fillStyle = '#6d665c'; g.fillRect(6, 16, 122, 58); g.fillStyle = '#4b3a2c'; g.fillRect(22, 26, 24, 48); g.fillStyle = '#8f8a7c'; g.fillRect(66, 32, 40, 30); g.fillStyle = '#ffffff'; g.fillRect(0, 74, w, 36); g.fillRect(0, 0, 6, w); g.fillStyle = '#d9dcda'; g.fillRect(0, 108, w, 3); });
  mats.blue = two('#9fb7cb', (g, w) => { g.fillStyle = '#f4f6f6'; g.fillRect(0, 22, w, 3); g.fillRect(0, 104, w, 4); g.fillRect(34, 84, 60, 18); g.fillStyle = '#e4e9ec'; g.fillRect(36, 30, 56, 54); g.fillStyle = '#4b3b36'; g.fillRect(40, 33, 22, 49); g.fillRect(66, 33, 22, 49); });
  mats.cream = two('#f1e6c6', (g, w) => { g.fillStyle = '#6f7a78'; g.fillRect(24, 20, 104, 70); g.fillStyle = '#8b5e3c'; g.fillRect(36, 28, 26, 62); pane(g, 80, 36, 36, 30); g.fillStyle = '#f6edd3'; g.fillRect(24, 78, 104, 28); g.fillStyle = '#dccfa9'; g.fillRect(24, 78, 104, 4); g.fillStyle = '#5fb0dc'; g.fillRect(0, 0, 22, w); });
  mats.lib = two('#efcf62', (g, w) => { pane(g, 20, 30, 92, 62); g.fillStyle = '#f8e6a4'; for (let i = 4; i < 128; i += 21) g.fillRect(i, 0, 8, w); });
  // white with strips of light-blue tile grid between the windows
  mats.admin = two('#f8fafa', (g, w) => { g.fillStyle = '#c4d2d6'; g.fillRect(8, 30, 64, 5); g.fillStyle = '#2f383d'; g.fillRect(12, 36, 56, 50); g.fillStyle = '#5b676d'; g.fillRect(38, 36, 3, 50); g.fillStyle = '#a5cde2'; g.fillRect(0, 104, 82, 8); g.fillStyle = '#fbfdfd'; g.fillRect(84, 0, 44, w); g.strokeStyle = '#7fa8c0'; g.lineWidth = 2; for (let k = 0; k <= 4; k++) { g.beginPath(); g.moveTo(85 + k * 10.5, 0); g.lineTo(85 + k * 10.5, w); g.stroke(); } for (let y = 0; y <= w; y += 10.67) { g.beginPath(); g.moveTo(84, y); g.lineTo(w, y); g.stroke(); } });
  // long grilled bays between white floor bands
  mats.vet = two('#f0f1ee', (g, w) => { g.fillStyle = '#6a6253'; g.fillRect(9, 26, 119, 56); g.strokeStyle = '#cfc3a0'; g.lineWidth = 2; for (let x = 12; x < 128; x += 8) { g.beginPath(); g.moveTo(x, 26); g.lineTo(x, 82); g.stroke(); } for (let y = 30; y < 82; y += 8) { g.beginPath(); g.moveTo(9, y); g.lineTo(128, y); g.stroke(); } g.fillStyle = '#c5c8c5'; g.fillRect(18, 96, 100, 4); g.fillStyle = '#d3d6d3'; g.fillRect(0, 0, 9, w); g.fillStyle = '#b9bdba'; g.fillRect(0, 114, w, 5); g.fillRect(0, 20, w, 4); });
  // girls' hostel 2 of MC College: white balcony bands with dark recesses, brick between; the tall house opposite: white, pink pillars, blue glass
  mats.mc2 = two('#f0ece2', (g, w) => { g.fillStyle = '#5a4a42'; g.fillRect(8, 16, 120, 56); g.fillStyle = '#a34a35'; g.fillRect(0, 0, 10, w); g.fillRect(48, 16, 22, 56); g.fillStyle = '#7f5a3c'; g.fillRect(20, 28, 20, 44); g.fillStyle = '#8b9a9c'; g.fillRect(82, 30, 30, 26); g.fillStyle = '#d8d2c4'; g.fillRect(8, 72, 120, 4); g.fillRect(0, 110, w, 4); });
  mats.blu = two('#eef0ef', (g, w) => { g.fillStyle = '#b98078'; g.fillRect(0, 0, 14, w); g.fillStyle = '#2f62b8'; g.fillRect(30, 34, 82, 52); g.fillStyle = '#7ea6e2'; for (let i = 0; i < 4; i++) g.fillRect(33 + i * 20.5, 38, 15, 44); g.fillStyle = '#d4d8d8'; g.fillRect(14, 112, 114, 5); });
  const grid = (g, w) => { g.strokeStyle = 'rgba(245,248,250,.8)'; g.lineWidth = 1.5; for (let x = 0; x <= w; x += 12.8) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, w); g.moveTo(0, x); g.lineTo(w, x); g.stroke(); } };
  mats.agri = two('#8fa9bd', (g, w) => { grid(g, w); g.fillStyle = '#dfe6ea'; g.fillRect(32, 32, 64, 54); g.fillStyle = '#39464e'; g.fillRect(36, 36, 27, 46); g.fillRect(66, 36, 26, 46); g.fillStyle = '#aebfcb'; g.fillRect(28, 26, 72, 6); });
  mats.peach = two('#93adc0', (g, w) => { grid(g, w); g.fillStyle = '#e9b79c'; g.fillRect(0, 0, 22, w); g.fillStyle = '#dfe6ea'; g.fillRect(38, 32, 74, 54); g.fillStyle = '#39464e'; g.fillRect(42, 36, 31, 46); g.fillRect(77, 36, 31, 46); });
  mats.white = two('#f6f6f1', (g, w) => { pane(g, 24, 36, 80, 52); g.fillStyle = '#dcdcd4'; g.fillRect(12, 24, 104, 6); });
  mats.teal = two('#f3f6f3', (g, w) => { pane(g, 28, 38, 72, 50); g.fillStyle = '#3f9d95'; g.fillRect(0, 100, w, 22); });
  mats.bank = two('#dfe5e8', (g, w) => { g.fillStyle = '#59605f'; g.fillRect(8, 28, 120, 44); g.fillStyle = '#8d7a5c'; g.fillRect(24, 34, 40, 38); g.fillRect(76, 34, 40, 38); g.fillStyle = '#c3cdd2'; g.fillRect(0, 72, w, 32); g.fillStyle = '#eef1f2'; g.fillRect(0, 104, w, 8); });
  mats.lab = mats.fac;
  mats.shed = facade((g, w) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, w); g.fillStyle = '#5d5348'; g.fillRect(6, 14, 116, 66); g.fillStyle = '#c9b79a'; for (let i = 14; i < 120; i += 13) g.fillRect(i, 14, 5, 66); });
  mats.aud = facade((g, w) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, w); g.fillStyle = '#e2cfc6'; for (let i = 8; i < 128; i += 24) g.fillRect(i, 0, 9, w); });
  mats.mosque = facade((g, w) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, w); g.fillStyle = '#2f7f74'; g.beginPath(); g.moveTo(40, 108); g.lineTo(40, 56); g.quadraticCurveTo(42, 32, 64, 20); g.quadraticCurveTo(86, 32, 88, 56); g.lineTo(88, 108); g.fill(); g.fillStyle = '#d9efe8'; g.fillRect(62, 30, 4, 78); g.fillRect(40, 66, 48, 4); });
  const tint = { fac: ['#f3e3c2', '#e9d3a6', '#f0e9da', '#d98f6c'], hall: ['#e9b48c', '#f2dfb4', '#d8e2cc', '#efc9a8'], res: ['#f4ead2', '#e6d9b8', '#e8c9a8', '#dfe6d2'], aud: ['#e2a58f'], mosque: ['#f6f8f3'], shed: ['#d8cfbf'], out: ['#e6e0d2', '#d8cdb9', '#cfd6d2', '#e2c9b0', '#dcd9ce', '#c9d6c4'], lab: ['#f1e1bd', '#e9c79c'] }; // the kinds painted in full have no tint
  const cells = new Map(), bagAt = (k, x, y) => { const id = k + '|' + Math.floor(x / 600) + '|' + Math.floor(y / 600); let b = cells.get(id); if (!b) cells.set(id, b = Bag()); return b; };
  const trim = { econ: '#e8f4f8', admin: '#8fb9cf', lib: '#fbeeba', vet: '#c9ccc8', aet: '#e3e5e4', tsc: '#b5654a', vetn: '#b5654a', whall: '#ffffff', blue: '#c9ced2', bank: '#b9bdb8', cream: '#f7efd8', agri: '#c3cfd8', peach: '#c3cfd8', teal: '#3f9d95' };
  let det = Bag(); const roofC = col('#c3beb1'), slab0 = col('#f3efe4'), tank = [], plinth = col('#a79a86');
  const TANK = [-135.2, -34.2], FEST = /অনুষদ|অডিটোরিয়াম|বায়োটেক|টিএসসি/, halls = [];
  W.places = []; const paved = [], posts = [], clear = [], late = [], doors = []; // things that block the walker, and spots kept free of trees
  const board = W.board = (x, y, e, nx, ny, w, h, f, tw = 1024) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshLambertMaterial({ map: tex(tw, Math.round(tw * h / w), f), transparent: true, emissive: '#ffffff', emissiveIntensity: 0.0 })); m.position.set(x, e, -y); m.rotation.y = Math.atan2(nx, -ny); scene.add(m); return m; };
  const plate = (bg, fg, ...ln) => (g, w, h) => { if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); } g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; const k = h / (ln.length + 0.35); ln.forEach((t, i) => { g.font = `700 ${k * 0.72}px Roboto,"Noto Sans Bengali",Arial,sans-serif`; g.fillText(t, w / 2, k * (i + 0.72), w * 0.95); }); };
  const nearRoad = (x, y) => { let bd = 1e9, bi = 0; D.nodes.forEach((n, i) => { const d = (n[0] - x) ** 2 + (n[1] - y) ** 2; if (d < bd) { bd = d; bi = i; } }); return bi; };
  W.nearNode = nearRoad;
  // Agricultural Economics, after the video frame: five storeys in sky blue with brick parapets, a lower block on legs at the east end, brick balconies to the south
  const econ = (b, p) => {
    const s0 = p.reduce((m, a) => a[0] + a[1] < m[0] + m[1] ? a : m), e0 = p.reduce((m, a) => a[0] - a[1] > m[0] - m[1] ? a : m), n0 = p.reduce((m, a) => a[0] - a[1] < m[0] - m[1] ? a : m), Ls = Math.hypot(e0[0] - s0[0], e0[1] - s0[1]), Lt = Math.hypot(n0[0] - s0[0], n0[1] - s0[1]), ux = (e0[0] - s0[0]) / Ls, uy = (e0[1] - s0[1]) / Ls, vx = -uy, vy = ux;
    const at = (s, t) => [s0[0] + ux * s + vx * t, s0[1] + uy * s + vy * t], z = Math.max(...p.map(a => H(a[0], a[1]))) + 0.4, cx = at(Ls / 2, Lt / 2), wh = col('#ffffff'), bl = col('#bcdcf0'), bd = col('#d5e9f5'), br = col('#b0553a'), cr = col('#e8dcc6'), d = det = bagAt('det', ...cx), m = Ls - 9.5;
    b.c = cx; b.top = z + 5 * FH;
    const box = (s1, s2, t1, t2, y0, y1, c) => { const [x, y] = at((s1 + s2) / 2, (t1 + t2) / 2); boxOn(d, x, y, ux, uy, (s2 - s1) / 2, (t2 - t1) / 2, y0, y1, c); };
    const wall = (k, s1, t1, s2, t2, y0, y1) => { const a = at(s1, t1), q = at(s2, t2), l = Math.hypot(q[0] - a[0], q[1] - a[1]), nr = [(q[1] - a[1]) / l, 0, (q[0] - a[0]) / l], u = Math.max(1, Math.round(l / 3.6)), f = (y1 - y0) / FH; quad(bagAt(k, ...cx), [a[0], y0, -a[1]], [q[0], y0, -q[1]], [q[0], y1, -q[1]], [a[0], y1, -a[1]], nr, wh, [[0, 0], [u, 0], [u, f], [0, f]]); };
    const top = (s1, s2, t1, t2, y) => { box(s1, s2, t1, t2, y - 0.1, y + 0.02, col('#b9b4a6')); for (const q of [[s1, s2, t1, t1 + 0.25], [s1, s2, t2 - 0.25, t2], [s1, s1 + 0.25, t1, t2], [s2 - 0.25, s2, t1, t2]]) { box(...q, y, y + 0.8, br); box(...q.map((v, i) => v + (i % 2 ? 0.12 : -0.12)), y + 0.8, y + 0.95, bd); } };
    const T5 = z + 5 * FH, T3 = z + 3 * FH, q1 = z + FH;
    box(0, Ls, 0, Lt, z - 2.5, z, col('#a79a86'));
    wall('econ#', 0, 0, m, 0, z, T5); wall('econ#', m, 0, m, Lt, z, T5); wall('econ#', m, Lt, 0, Lt, z, T5); wall('econ#', 0, Lt, 0, 0, z, T5); top(0, m, 0, Lt, T5);
    for (let f = 1; f < 5; f++) box(-0.25, m + 0.25, -0.25, Lt + 0.25, z + f * FH - 0.07, z + f * FH + 0.07, bd);
    // east block: open ground floor, blank wall on its south half, windows on the north half
    wall('econb#', m, 0, Ls, 0, q1, T3); box(Ls - 0.3, Ls, 0, Lt * 0.56, q1, T3, bl); wall('econb#', Ls, Lt * 0.56, Ls, Lt, q1, T3); wall('econb#', Ls, Lt, m, Lt, q1, T3); box(m, Ls, 0, Lt, q1 - 0.3, q1, bd); top(m, Ls, 0, Lt, T3); box(m, Ls + 0.1, -0.1, Lt * 0.56, q1 + FH - 0.05, q1 + FH + 0.05, bd);
    for (const s of [m + 1.2, Ls - 0.5]) for (let t = 0.5; t <= Lt; t += (Lt - 1) / 4) box(s - 0.25, s + 0.25, t - 0.25, t + 0.25, z, q1, bl);
    // stair box rising between the two
    wall('econ#', m, Lt * 0.4, m + 3.4, Lt * 0.4, T3, z + 4.4 * FH); wall('econ#', m + 3.4, Lt * 0.4, m + 3.4, Lt * 0.7, T3, z + 4.4 * FH); wall('econ#', m + 3.4, Lt * 0.7, m, Lt * 0.7, T3, z + 4.4 * FH); top(m, m + 3.4, Lt * 0.4, Lt * 0.7, z + 4.4 * FH);
    // main porch, after the photographs: two rooms on tall columns over a deep entrance, brick lattice on top, brick stripes on the flank, broad steps
    { const a = m - 10, c = m - 1.2, y2 = z + 2 * FH, y4 = z + 4 * FH, gl = col('#4a5f69'), cr2 = col('#f3f6f6');
      box(a, c, -3.4, 0, y2, y4, bl); box(a - 0.15, c + 0.15, -3.6, 0, y2 - 0.35, y2, bd); box(a - 0.1, c + 0.1, -3.5, 0, y4, y4 + 0.95, br); box(a - 0.2, c + 0.2, -3.6, 0, y4 - 0.12, y4 + 0.05, bd);
      for (let f = 0; f < 2; f++) { box(a, c, -3.5, -3.38, y2 + f * FH + 0.05, y2 + f * FH + 0.85, br); for (let k = 0; k < 4; k++) { const s = a + (k + 0.5) * (c - a) / 4; box(s - 0.92, s + 0.92, -3.45, -3.38, y2 + f * FH + 0.95, y2 + f * FH + 2.9, cr2); box(s - 0.84, s + 0.84, -3.48, -3.38, y2 + f * FH + 1.02, y2 + f * FH + 2.15, gl); box(s - 0.84, s + 0.84, -3.48, -3.38, y2 + f * FH + 2.25, y2 + f * FH + 2.82, col('#8ea3aa')); } }
      for (let k = 0; k <= 4; k++) { const s = a + k * (c - a) / 4; box(s - 0.16, s + 0.16, -3.56, -3.38, y2, y4, br); }
      for (const s of [a + 2.6, c - 2.6]) box(s - 0.24, s + 0.24, -3.2, -2.7, z - 1, y2 - 0.3, bl);
      box(a, c, -0.12, 0.02, z, y2 - 0.35, col('#e6d9b0')); box(a, c, -1.5, -1.3, z + FH + 0.1, z + FH + 1, br); box(a, c, -1.6, 0, z + FH - 0.25, z + FH, bd); box((a + c) / 2 - 2, (a + c) / 2 + 2, -0.2, -0.1, z, z + 2.8, col('#c9a24a'));
      for (const e of [1.1, 2.9, 4.7]) { box(a - 0.12, a + 0.02, -3.4, 0, z + e, z + e + 0.95, br); }
      for (let k = 0; k < 6; k++) box(a + 2.2, c - 2.2, -3.4 - k * 0.38, -3.0 - k * 0.38, z - 2, z - 0.05 - k * 0.15, col('#d5cdb9')); box(a, c, -3.4, 0, z - 2, z - 0.02, col('#d5cdb9'));
      const [sx, sy] = at((a + c) / 2, -3.63); board(sx, sy, y2 - 0.17, uy, -ux, 8.4, 0.34, plate('#e4f0f7', '#3a4347', 'FACULTY OF AGRICULTURAL ECONOMICS AND BUSINESS STUDIES'), 1400); }
    W.places.push({ name: b.n, x: cx[0], y: cx[1], top: T5 + 1.5, k: b.k, node: nearRoad(...at(m - 4, -3)) });
  };
  const booth = b => {
    const { x, y, ux, uy, hl, hw, at } = BK, nx = uy, ny = -ux, z = Math.max(...b.p.map(p => H(p[0], p[1]))) + 0.3, d = bagAt('det', x, y), C = col, wh = C('#f3f5f2'), gr = C('#0b7a45'), gd = C('#075733'), st = C('#cfc9bb'), al = C('#dfe4e5'), dk = C('#22292b');
    const B = (s0, s1, d0, d1, y0, y1, c) => boxOn(d, ...at((s0 + s1) / 2, (d0 + d1) / 2), ux, uy, (s1 - s0) / 2, (d1 - d0) / 2, z + y0, z + y1, c), sign = (s, o, e, w, h, f, tw) => board(...at(s, o), z + e, nx, ny, w, h, f, tw);
    b.c = [x, y]; b.top = z + 4.2; const T0 = -0.6, G = 2.75; // cash machines west of T0, the branch room east of it
    B(-hl - 0.1, hl + 0.1, -hw - 0.1, hw + 0.1, -1.6, 0, C('#a79a86')); B(-hl, hl, -hw, hw, 0, 0.04, C('#d9d4c8'));
    B(-hl, hl, -hw, -hw + 0.15, 0, 3.2, wh); for (const s of [-hl, hl - 0.15]) B(s, s + 0.15, -hw, hw, 0, 3.2, wh); B(T0, T0 + 0.12, -hw, hw, 0, 3.2, wh);
    B(-hl - 0.2, hl + 0.2, -hw - 0.2, hw + 0.56, 3.2, 3.4, wh); B(-hl - 0.3, hl + 0.3, hw + 0.55, hw + 0.72, 2.95, 3.95, gr); for (const s of [-hl - 0.3, hl + 0.15]) B(s, s + 0.15, -hw - 0.2, hw + 0.72, 2.95, 3.95, gr); B(-hl - 0.32, hl + 0.32, hw + 0.54, hw + 0.75, 2.88, 2.97, C('#e2b53a'));
    B(-hl, hl, hw - 0.1, hw, G, 3.2, wh); B(-hl, hl, hw - 0.1, hw, 0, 0.35, gd);
    // aluminium frames; a door for the cash machines and one for the branch
    for (const s of [-hl + 0.1, -4.1, -2.9, -1.7, T0, 0.6, 1.8, 3, 4.2, hl - 0.05]) B(s - 0.045, s + 0.045, hw - 0.1, hw + 0.02, 0.05, G, al); for (const e of [2.2, G - 0.06]) B(-hl, hl, hw - 0.1, hw + 0.02, e, e + 0.07, al);
    for (const s of [-1.75, 1.85]) { B(s, s + 0.05, hw + 0.03, hw + 0.09, 0.8, 1.6, C('#9aa3a6')); }
    // three cash machines with lit screens
    for (const s of [-4.7, -3.5, -2.3]) { B(s - 0.36, s + 0.36, -hw + 0.15, -hw + 0.95, 0.04, 1.75, gr); B(s - 0.36, s + 0.36, -hw + 0.15, -hw + 0.8, 1.75, 2.1, wh); B(s - 0.3, s + 0.3, -hw + 0.95, -hw + 1.2, 0.85, 0.95, C('#b8bfc1')); B(s - 0.22, s + 0.22, -hw + 0.94, -hw + 0.97, 1.1, 1.55, C('#7fd0ea')); B(s - 0.18, s + 0.18, -hw + 0.94, -hw + 0.97, 0.62, 0.7, dk); }
    // counter, chairs and notice board in the branch room
    B(0.2, 4.6, -0.9, -0.4, 0.04, 1.05, C('#9a6a42')); B(0.15, 4.65, -0.95, -0.35, 1.05, 1.12, wh); for (const s of [1.2, 3.4]) { B(s - 0.25, s + 0.25, -0.75, -0.7, 1.12, 1.5, dk); B(s - 0.25, s + 0.25, 0.5, 0.95, 0.04, 0.48, gd); B(s - 0.25, s + 0.25, 0.9, 0.95, 0.48, 0.95, gd); }
    // steps, a ramp and the outdoor units of the coolers
    for (let k = 0; k < 2; k++) B(-hl, hl, hw + 0.1, hw + 0.9 - k * 0.4, -1.5, -0.2 + k * 0.17, st);
    for (const e of [-1.45, -0.35]) { const [a, c] = at(hl + 0.32, e); boxOn(d, a, c, ux, uy, 0.17, 0.45, z + 1.7, z + 2.35, al); boxOn(d, a + ux * 0.18, c + uy * 0.18, ux, uy, 0.01, 0.24, z + 1.8, z + 2.25, dk); }
    const gm = new T.MeshPhongMaterial({ color: '#a8d4dc', transparent: true, opacity: 0.28, shininess: 90, side: T.DoubleSide, depthWrite: false }), g = new T.Mesh(new T.PlaneGeometry(2 * hl, G - 0.35), gm), [gx, gy] = at(0, hw - 0.03); g.position.set(gx, z + (G + 0.35) / 2, -gy); g.rotation.y = Math.atan2(nx, -ny); scene.add(g);
    sign(0, hw + 0.74, 3.46, 10.6, 0.9, plate('#0b7a45', '#ffffff', 'পূবালী ব্যাংক'), 2048);
    sign(-3.5, hw + 0.04, 2.48, 2.2, 0.42, plate('#e2b53a', '#0a3d26', 'ATM  ২৪ ঘণ্টা'), 512); sign(3, hw + 0.04, 2.48, 2.2, 0.42, plate('#f3f5f2', '#0b7a45', 'শাখা ও সেবা'), 512);
    // the end wall faces the gate and the road
    { const [a, c] = at(hl + 0.32, 0); board(a, c, z + 3.46, ux, uy, 3.9, 0.8, plate('#0b7a45', '#ffffff', 'পূবালী ব্যাংক'), 768); const [e, f] = at(hl + 0.02, 1.1); board(e, f, z + 1.75, ux, uy, 1.1, 1.1, plate('#e2b53a', '#0a3d26', 'ATM', '২৪ ঘণ্টা'), 256); }
    clear.push([x, y, 7.5], [...at(0, 5), 6]);
    W.places.push({ name: b.n, x, y, top: z + 5, k: b.k, node: nearRoad(...at(0, 5)) });
  };
  D.b.forEach((b, bi) => {
    if (!b.n && D.b.some(o => o.n && o.p.length === b.p.length && o.p.every((q, i) => Math.hypot(q[0] - b.p[i][0], q[1] - b.p[i][1]) < 0.5))) return; // the same outline is in the data twice
    if (b.k === 'booth') return booth(b);
    if (b.k === 'econ') return econ(b, b.p);
    const p = b.p, n = p.length, hs = p.map(a => H(a[0], a[1]));
    const base = Math.max(...hs) + (b.u ? 0.45 : 0.15), low = Math.min(...hs) - 0.6, top = base + b.f * FH;
    const tn = tint[b.k] || ['#ffffff'], c = col(tn[(bi * 7 + p.length) % tn.length]);
    let cx = 0, cy = 0; p.forEach(a => { cx += a[0] / n; cy += a[1] / n; });
    const bag = bagAt(b.k + (/হল/.test(b.n || '') ? '*' : FEST.test(b.n || '') || /^(aet|vetn?|agri|peach)$/.test(b.k) ? '#' : ''), cx, cy), slab = trim[b.k] ? col(trim[b.k]) : slab0; det = bagAt('det', cx, cy);
    b.c = [cx, cy]; b.top = top; if (/অডিটোরিয়াম|টিএসসি/.test(b.n || '')) halls.push({ p, base, top: top + 0.95, big: /aud|tsc/.test(b.k) });
    for (let i = 0; i < n; i++) {
      const a = p[i], q = p[(i + 1) % n], dx = q[0] - a[0], dy = q[1] - a[1], L = Math.hypot(dx, dy); if (L < 0.05) continue;
      const nr = [dy / L, 0, dx / L], u = L < 1.8 ? 0.02 : Math.max(1, Math.round(L / 3.4));
      const A = e => [a[0], e, -a[1]], Q = e => [q[0], e, -q[1]];
      const o = (bi * 13 + i * 29) % 97; quad(bag, A(base), Q(base), Q(top), A(top), nr, c, [[o, 0], [o + u, 0], [o + u, b.f], [o, b.f]]);
      quad(det, A(low), Q(low), Q(base), A(base), nr, plinth);
      quad(det, A(top), Q(top), Q(top + 0.9), A(top + 0.9), nr, slab);
      quad(det, Q(top), A(top), A(top + 0.9), Q(top + 0.9), [-nr[0], 0, -nr[2]], slab);
      if (b.u && L > 2) for (let f = 0; f <= b.f; f++) boxOn(det, (a[0] + q[0]) / 2, (a[1] + q[1]) / 2, dx / L, dy / L, L / 2 + 0.2, 0.32, base + f * FH - 0.12, base + f * FH + 0.08, slab);
    }
    const pts = p.map(a => new T.Vector2(a[0], a[1]));
    T.ShapeUtils.triangulateShape(pts, []).forEach(t => t.forEach(k => { det.p.push(p[k][0], top + 0.05, -p[k][1]); det.n.push(0, 1, 0); det.c.push(roofC.r, roofC.g, roofC.b); det.uv.push(0, 0); }));
    if (b.k === 'mosque' && !b.n.includes('কেন্দ্রীয়')) {
      let ex = 0, ey = 0, L = 0; for (let i = 0; i < n; i++) { const q = p[(i + 1) % n], l = Math.hypot(q[0] - p[i][0], q[1] - p[i][1]); if (l > L) { L = l; ex = (q[0] - p[i][0]) / l; ey = (q[1] - p[i][1]) / l; } }
      const g = new T.Mesh(new T.SphereGeometry(3.6, 20, 12, 0, 6.3, 0, 1.75), new T.MeshLambertMaterial({ color: '#1f8f7c' })); g.position.set(cx, top + 1.4, -cy); g.castShadow = true; scene.add(g);
      const f = new T.Mesh(new T.ConeGeometry(0.18, 1.6, 8), new T.MeshLambertMaterial({ color: '#e6c14a' })); f.position.set(cx, top + 5.6, -cy); scene.add(f);
      const mx = cx + ex * (L / 2 - 1.5), my = cy + ey * (L / 2 - 1.5); boxOn(det, mx, my, ex, ey, 1, 1, base, top + 9, slab); boxOn(det, mx, my, ex, ey, 1.4, 1.4, top + 6.4, top + 6.8, slab);
      const m = new T.Mesh(new T.ConeGeometry(1.3, 2.6, 12), new T.MeshLambertMaterial({ color: '#1f8f7c' })); m.position.set(mx, top + 10.2, -my); scene.add(m);
    }
    if (b.f > 1 && b.k !== 'mosque' && b.k !== 'aud' && inside(p, cx, cy) && (b.u || bi % 3 === 0)) tank.push([cx, top, cy]);
    if (b.u && (b.n || b.q)) {
      // entrance on the wall nearest a road
      const nd = D.nodes[nearRoad(cx, cy)]; let best = null;
      for (let i = 0; i < n; i++) { const a = p[i], q = p[(i + 1) % n], L = Math.hypot(q[0] - a[0], q[1] - a[1]); if (L < 5) continue; const mx = (a[0] + q[0]) / 2, my = (a[1] + q[1]) / 2, d = Math.hypot(mx - nd[0], my - nd[1]); if (!best || d < best.d) best = { d, mx, my, ux: (q[0] - a[0]) / L, uy: (q[1] - a[1]) / L }; }
      if (best) {
        const { mx, my, ux, uy } = best, ox = uy, oy = -ux;
        if (b.k === 'aud') { boxOn(bagAt('glass#', cx, cy), mx + ox * 0.25, my + oy * 0.25, ux, uy, 8, 0.25, base + 0.3, base + 8.4, col('#5f8fa3')); for (let s = -8; s <= 8; s += 2) boxOn(det, mx + ox * 0.5 + ux * s, my + oy * 0.5 + uy * s, ux, uy, 0.08, 0.1, base, base + 8.5, slab0); for (const e of [2.9, 5.6, 8.4]) boxOn(det, mx + ox * 0.5, my + oy * 0.5, ux, uy, 8, 0.1, base + e, base + e + 0.14, slab0); }
        boxOn(det, mx + ox * 0.1, my + oy * 0.1, ux, uy, 1.3, 0.12, base, base + 2.5, col('#5b3a26'));
        boxOn(det, mx + ox * 1.3, my + oy * 1.3, ux, uy, 2.4, 1.3, base + 2.8, base + 3.05, col('#c8402f'));
        if (/হল/.test(b.n || '')) doors.push({ x: mx + ox * 1.5, y: my + oy * 1.5, z: base + 2.68, s: 0.13 });
        if (b.k === 'tsc') { // the cafeteria is on its ground floor, behind this door
          W.cafe = { x: mx + ox * 2, y: my + oy * 2, ox, oy, name: 'টিএসসি ক্যাফেটেরিয়া' };
          board(mx + ox * 2.66, my + oy * 2.66, base + 3.4, ox, oy, 4.4, 0.85, plate('#0b6b5d', '#ffffff', 'ক্যাফেটেরিয়া'), 1024);
        }
        for (const s of [-2.1, 2.1]) boxOn(det, mx + ox * 2.3 + ux * s, my + oy * 2.3 + uy * s, ux, uy, 0.14, 0.14, low, base + 2.8, slab);
        for (let s = 0; s < 3; s++) boxOn(det, mx + ox * (0.4 + s * 0.35), my + oy * (0.4 + s * 0.35), ux, uy, 2.2, 0.4 + s * 0.35, low, base - s * 0.15, plinth);
      }
      W.places.push({ name: b.n || 'ভবন ' + bn(b.q), num: b.q, x: cx, y: cy, top: top + 1.5, k: b.k, node: nearRoad(best ? best.mx : cx, best ? best.my : cy) });
    }
  });
  // night: only the halls and the July 36 gate are lit. Each hall window is lit or dark on its own, warm or white. PANES are the glass areas in a 128 px tile
  const win = { value: 0 }, fest = { value: 0 }, mm = {}, PANES = { fac: [[24, 38, 80, 52]], econ: [[23, 33, 40, 53], [65, 33, 40, 53]], econb: [[42, 35, 20, 45], [66, 35, 20, 45]], aet: [[30, 35, 9, 42], [41, 35, 9, 42], [78, 35, 9, 42], [89, 35, 9, 42]], vetn: [[30, 36, 74, 50]], vet: [[9, 26, 119, 56]], agri: [[36, 36, 27, 46], [66, 36, 26, 46]], peach: [[42, 36, 31, 46], [77, 36, 31, 46]], bank: [[24, 34, 40, 38], [76, 34, 40, 38]], hall: [[70, 36, 34, 30], [26, 26, 28, 62]], whall: [[66, 32, 40, 30], [22, 26, 24, 48]], blue: [[40, 33, 22, 49], [66, 33, 22, 49]], cream: [[80, 36, 36, 30], [36, 28, 26, 62]], white: [[24, 36, 80, 52]], tsc: [[34, 36, 60, 48]] };
  const lit = (o, on, wash, glow0 = win) => { const m = new T.MeshLambertMaterial({ vertexColors: true, ...o, emissive: '#ffffff' }); m.onBeforeCompile = q => {
    q.uniforms.win = glow0; q.uniforms.on = { value: on }; q.uniforms.wash = { value: wash };
    q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nuniform float win,on,wash;').replace('#include <emissivemap_fragment>', `vec3 lamp=vec3(0.);
      #ifdef USE_EMISSIVEMAP
      vec2 wc=floor(vMapUv);float w1=fract(sin(dot(wc,vec2(12.99,78.23)))*4375.85),w2=fract(w1*71.7);
      lamp=texture2D(emissiveMap,vEmissiveMapUv).r*step(w1,on)*mix(vec3(1.,.62,.24),vec3(.8,.9,.95),step(.72,w2))*(.65+.45*fract(w1*37.3));
      #endif
      totalEmissiveRadiance=win*(lamp+diffuseColor.rgb*vec3(1.,.82,.56)*wash);`); }; m.customProgramCacheKey = () => 'win'; return m; };
  for (const k in mats) mm[k] = new T.MeshLambertMaterial({ map: mats[k], vertexColors: true });
  for (const k in PANES) { const em = tex(128, 128, (g, w) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, w); PANES[k].forEach(([x, y, a, b], i) => { g.fillStyle = i && /hall|cream/.test(k) ? '#8a8a8a' : '#fff'; g.fillRect(x, y, a, b); g.fillStyle = '#555'; if (a > 30) g.fillRect(x + a / 2 - 1.5, y, 3, b); }); }); mm[k + '*'] = lit({ map: mats[k], emissiveMap: em }, 0.88, 0.17); mm[k + '#'] = lit({ map: mats[k], emissiveMap: em }, 0.9, 0.2, fest); }
  // the faculties (mark #) and the auditorium are lit on New Year's night only, see W.fest
  mm['aud#'] = lit({ map: mats.aud }, 0, 0.8, fest); mm['glass#'] = lit({}, 0, 1.5, fest);
  mm.gate = lit({}, 0, 0.34);
  // signs and porches seen in Street View
  { det = bagAt('det', -15, -110); const k = Math.SQRT1_2, c = [-17.7, -110], z = H(-14, -104); board(c[0] + k * 0.35, c[1] + k * 0.35, z + 9.3, k, k, 6.4, 1.25, plate('#2b2450', '#f4f4f4', 'FACULTY OF AGRICULTURAL', 'ENGINEERING & TECHNOLOGY')); }
  { const b = D.b.find(b => (b.n || '').includes('প্রশাসনিক')), a = b.p[3], q = b.p[4], L = Math.hypot(q[0] - a[0], q[1] - a[1]), ux = (q[0] - a[0]) / L, uy = (q[1] - a[1]) / L, nx = uy, ny = -ux, mx = (a[0] + q[0]) / 2, my = (a[1] + q[1]) / 2, z = Math.max(...b.p.map(p => H(p[0], p[1]))) + 0.45; det = bagAt('det', ...b.c); const B = (s, d, hl, hw, y0, y1, c) => boxOn(det, mx + ux * s + nx * d, my + uy * s + ny * d, ux, uy, hl, hw, y0, y1, c), lb = col('#8fc4dd'), wh = col('#f7f9f9'), dk = col('#23282b');
    B(0, 2.6, 4.6, 2.6, z + 3.5, z + 3.75, wh); B(0, 5.1, 4.9, 0.12, z + 3.45, z + 4.6, col('#1f4fa3')); for (const s of [-3, 3]) { B(s, 4.7, 0.3, 0.3, z - 1.5, z + 3.5, lb); B(s, 4.7, 0.32, 0.32, z - 1.5, z + 0.35, dk); } B(0, 2.6, 4.4, 2.6, z - 2, z - 0.25, col('#b98a7c')); for (let k = 0; k < 3; k++) B(0, 0.5 + k * 0.4, 3.6, 0.5, z - 1, z - 0.02 - k * 0.12, col('#cfc6b6'));
    board(mx + nx * 5.24, my + ny * 5.24, z + 4.02, nx, ny, 9.6, 1.12, plate('#1f4fa3', '#ffffff', 'প্রশাসনিক ভবন', 'সিলেট কৃষি বিশ্ববিদ্যালয়'));
    // recessed dark stair bay in the middle of the front, tall fluted columns at the corners
    B(0, 0.04, 2.1, 0.1, z + 3.9, z + 15.4, wh); for (let f = 1; f < 5; f++) { B(0, 0.1, 1.5, 0.1, z + f * FH + 0.9, z + f * FH + 2.5, dk); }
    clear.push([mx + nx * 9, my + ny * 9, 9]); for (const s of [-3, 3]) posts.push([mx + ux * s + nx * 4.7, my + uy * s + ny * 4.7, 0.5]); posts.push([mx + ux * 7.6 + nx * 7, my + uy * 7.6 + ny * 7, 1.3]);
    B(7.6, 7, 1.7, 0.8, z - 1.6, z + 0.55, wh); for (const s of [6.9, 8.3]) B(s, 7, 0.04, 0.04, z, z + 7.5, col('#d9dde0')); B(6.35, 7, 0.55, 0.02, z + 6.6, z + 7.3, col('#0b6a4f')); B(7.75, 7, 0.55, 0.02, z + 6.6, z + 7.3, col('#1f2f6d')); }
  { const b = D.b.find(b => b.n === 'কৃষি অনুষদ'), a = b.p[0], q = b.p[1], L = Math.hypot(q[0] - a[0], q[1] - a[1]), ux = (q[0] - a[0]) / L, uy = (q[1] - a[1]) / L; board(a[0] + ux * 3.8 + uy * 0.3, a[1] + uy * 3.8 - ux * 0.3, b.top - 1, uy, -ux, 6.6, 1, plate('#2f7f78', '#f2f7f5', 'FACULTY OF AGRICULTURE')); }
  // slatted roof frame on the south-west terrace of the engineering building
  { det = bagAt('det', -24, -135); const z = H(-24, -135) + 4 * FH + 0.6, k = Math.SQRT1_2, w = col('#efeee6'), c = [-23.6, -135.6]; for (let i = -7; i <= 7; i++) boxOn(det, c[0] + k * i * 1.05, c[1] - k * i * 1.05, k, k, 4, 0.12, z + 2.6, z + 2.85, w); for (const s of [-1, 1]) { boxOn(det, c[0] + k * s * 3.7, c[1] + k * s * 3.7, k, -k, 8, 0.14, z + 2.35, z + 2.6, w); for (const t of [-7, 0, 7]) boxOn(det, c[0] + k * (s * 3.7 + t), c[1] + k * (s * 3.7 - t), 1, 0, 0.16, 0.16, z - 1, z + 2.4, w); } }
  det = Bag(); const slab = slab0;

  // ---------- boundary wall
  const wcs = ['#a59880', '#978d78', '#ab9e88', '#8f8874'].map(col), wt = col('#5f584b'), wp = col('#4f493e');
  D.wall.forEach(p => { for (let i = 0; i < p.length - 1; i++) {
    const [a, b] = p[i], [c, d] = p[i + 1], L = Math.hypot(c - a, d - b); if (L < 0.4) continue;
    const e = Math.max(H(a, b), H(c, d)), l = Math.min(H(a, b), H(c, d)) - 0.4, wc = wcs[(i * 7 + (i >> 2)) % 4], x = (a + c) / 2, y = (b + d) / 2, ux = (c - a) / L, uy = (d - b) / L;
    boxOn(det, x, y, ux, uy, L / 2, 0.12, l, e + 1.7, wc); boxOn(det, x, y, ux, uy, L / 2, 0.2, e + 1.7, e + 1.85, wt); for (let k = 0, m = Math.max(1, Math.round(L / 2.6)); k < m; k++) boxOn(det, a + (c - a) * k / m, b + (d - b) * k / m, ux, uy, 0.14, 0.17, l, e + 1.72, wp);
  } });

  // ---------- July 36 gate, after Utso's photographs: tapering concrete piers, two slotted roofs, clock board, guard booth under the crest
  const crestArt = W.crest = (g, w) => {
    const c = w / 2, r = w * 0.40, cy = w * 0.41; const disc = (q, f) => { g.fillStyle = f; g.beginPath(); g.arc(c, cy, q, 0, 7); g.fill(); };
    disc(r, '#e6c14a'); disc(r * 0.97, '#0f7a4f'); disc(r * 0.74, '#e6c14a'); disc(r * 0.71, '#1b2f7a');
    g.save(); g.beginPath(); g.arc(c, cy, r * 0.71, 0, 7); g.clip(); g.strokeStyle = '#dfe6f5'; g.lineWidth = w * 0.007; g.beginPath(); for (const k of [-1, 1]) { g.moveTo(c + k * r, cy - r * 0.55); g.lineTo(c, cy); } g.stroke();
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(c - r * 0.62, cy + r * 0.72); g.quadraticCurveTo(c - r * 0.2, cy + r * 0.45, c - r * 0.24, cy + r * 0.12); g.arc(c, cy + r * 0.12, r * 0.24, Math.PI, 0); g.quadraticCurveTo(c + r * 0.2, cy + r * 0.45, c + r * 0.62, cy + r * 0.72); g.fill(); g.restore();
    g.strokeStyle = '#d3222a'; g.lineWidth = w * 0.014; for (const k of [-1, 1]) { g.beginPath(); for (let i = 0; i <= 20; i++) { const y = cy + r * (0.02 + i / 20 * 0.6), x = c + k * Math.sin(i / 20 * 7.5) * r * 0.1; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
    g.strokeStyle = '#e6c14a'; g.lineWidth = w * 0.02; g.beginPath(); g.arc(c, cy - r * 0.34, r * 0.22, -0.9, 4.04); g.stroke(); g.fillStyle = '#5fae4a'; g.beginPath(); g.arc(c, cy - r * 0.36, r * 0.11, 0, 7); g.fill();
    g.strokeStyle = '#e6c14a'; g.lineWidth = w * 0.012; g.beginPath(); g.arc(c - r * 0.42, cy + r * 0.12, r * 0.09, 0, 7); g.stroke(); g.fillStyle = '#dfe6f5'; g.beginPath(); g.ellipse(c + r * 0.42, cy + r * 0.12, r * 0.15, r * 0.07, 0, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${r * 0.17}px Arial,sans-serif`; const t = 'SYLHET AGRICULTURAL UNIVERSITY'; for (let i = 0; i < t.length; i++) { const a = -2.45 + i / (t.length - 1) * 4.9; g.save(); g.translate(c + Math.sin(a) * r * 0.855, cy - Math.cos(a) * r * 0.855); g.rotate(a); g.fillText(t[i], 0, 0); g.restore(); }
    g.fillStyle = '#0b5f3e'; g.beginPath(); g.moveTo(w * 0.01, w * 0.84); g.lineTo(w * 0.99, w * 0.84); g.lineTo(w * 0.93, w * 0.91); g.lineTo(w * 0.99, w * 0.98); g.lineTo(w * 0.01, w * 0.98); g.lineTo(w * 0.07, w * 0.91); g.fill(); g.fillStyle = '#0f8a58'; g.fillRect(w * 0.12, w * 0.81, w * 0.76, w * 0.14); g.fillStyle = '#fff'; g.font = `700 ${w * 0.085}px Roboto,"Noto Sans Bengali",sans-serif`; g.fillText('সিলেট কৃষি বিশ্ববিদ্যালয়', c, w * 0.888, w * 0.72);
  };
  const glow = [], hedge = [];
  {
    const rest = det; det = bagAt('gate', G1.x, G1.y);
    const { ux, uy, px, py } = G1, z = H(G1.x, G1.y) + 0.05, C = col('#8d8274'), C2 = col('#7d7366'), J = col('#4b443c'), K = col('#c65a38'), R = col('#b5452c'), W0 = col('#a9bac1');
    const at = G1.at, Q = (s, d, e) => { const [x, y] = at(s, d); return [x, e, -y]; };
    // a slab whose foot and head sit at different places along the front: s0..s1 at the ground, t0..t1 at the top
    const fin = (s0, s1, t0, t1, d0, d1, e, c) => {
      const f = [Q(s0, d0, z - 1), Q(s1, d0, z - 1), Q(t1, d0, e), Q(t0, d0, e)], k = [Q(s0, d1, z - 1), Q(s1, d1, z - 1), Q(t1, d1, e), Q(t0, d1, e)];
      const n = (a, b, c) => { const v = new T.Vector3(...b).sub(new T.Vector3(...a)).cross(new T.Vector3(...c).sub(new T.Vector3(...a))).normalize(); return v.toArray(); };
      const mid = [0, 1, 2].map(i => (f[0][i] + f[2][i] + k[0][i] + k[2][i]) / 4);
      for (let q of [[f[0], f[1], f[2], f[3]], [k[0], k[1], k[2], k[3]], [f[0], k[0], k[3], f[3]], [f[1], k[1], k[2], f[2]], [f[3], f[2], k[2], k[3]]]) {
        let m = n(...q); const o = [0, 1, 2].map(i => (q[0][i] + q[2][i]) / 2 - mid[i]); if (m[0] * o[0] + m[1] * o[1] + m[2] * o[2] < 0) { q = [q[0], q[3], q[2], q[1]]; m = m.map(v => -v); }
        quad(det, ...q, m, c);
      }
    };
    // the same pier cast in panels, with a dark joint between them
    const pier = (s0, s1, t0, t1, d0, d1, e, c) => { fin(s0, s1, t0, t1, d0, d1, e, c); for (let k = 1.5; z + k < e - 0.4; k += 1.5) { const f = (k + 1) / (e - z + 1), a = s0 + (t0 - s0) * f, b = s1 + (t1 - s1) * f; boxOn(det, ...at((a + b) / 2, (d0 + d1) / 2), px, py, (b - a) / 2 + 0.015, (d1 - d0) / 2 + 0.015, z + k, z + k + 0.045, J); } };
    const top = z + 7.6, bays = [[-4.6, 4.2], [5.6, 14]]; // open bay over the road, barred bay to the south
    const o0 = bays[0][0], o1 = bays[1][1];
    [-1.75, 0.1, 1.95].forEach((d, i) => { const e = top + (i ? 0 : 0.95), c = i === 1 ? C2 : C; pier(o0 - 1.15, o0 + 0.45, o0 - 0.95, o0 - 0.1, d - 0.28, d + 0.28, e, c); pier(o1 - 0.45, o1 + 1.15, o1 + 0.1, o1 + 0.95, d - 0.28, d + 0.28, e, c); pier(3.15, 4.2, 3.7, 4.4, d - 0.28, d + 0.28, top - 0.5, c); pier(5.6, 6.65, 5.4, 6.1, d - 0.28, d + 0.28, top - 0.5, c); });
    const [vx, vy] = [px, py];
    for (const [a, b] of bays) {
      const m = (a + b) / 2, h = (b - a) / 2 + 0.4;
      // roof slab with two rows of slots and small lights underneath
      for (const [d, k] of [[-1.85, 0.3], [0.1, 0.3], [2.05, 0.3]]) boxOn(det, ...at(m, d), vx, vy, h + 0.3, k, top - 0.75, top, C);
      for (let i = 0; i <= 9; i++) { const s = a - 0.3 + i * (b - a + 0.6) / 9; boxOn(det, ...at(s, 0.1), vx, vy, 0.29, 1.9, top - 0.62, top - 0.06, C2); }
      for (let i = 0; i < 5; i++) for (const d of [-1.85, 0.1, 2.05]) { const [x, y] = at(a + 0.9 + i * (b - a - 1.8) / 4, d); glow.push({ x, y, z: top - 0.78, s: 0.11 }); }
    }
    boxOn(det, ...at(4.9, 0), vx, vy, 1.5, 1.7, z - 1, z + 0.55, R); 
    // guard booth between the centre piers: white frames, glass, brick at the back
    boxOn(det, ...at(4.9, 0.1), vx, vy, 0.8, 1.7, z + 0.5, z + 3.5, col('#5f7f8c')); boxOn(det, ...at(4.9, 1.3), vx, vy, 0.9, 0.55, z + 0.5, z + 2.9, R);
    for (const d of [-1.62, 1.86]) { for (const e of [0.55, 1.5, 2.45, 3.42]) boxOn(det, ...at(4.9, d), vx, vy, 0.8, 0.05, z + e, z + e + 0.1, col('#f1f3f2')); for (const k of [-0.72, 0.72]) boxOn(det, ...at(4.9 + k, d), vx, vy, 0.05, 0.05, z + 0.55, z + 3.5, col('#f1f3f2')); }
    // brick planters before and behind the centre pier
    for (const d of [-4.3, 4.4]) { boxOn(det, ...at(4.9, d), vx, vy, 1.9, 1.15, z - 1, z + 0.62, R); boxOn(det, ...at(4.9, d), vx, vy, 1.4, 1.6, z - 1, z + 0.6, R); for (let k = 0; k < 16; k++) { const [x, y] = at(4.9 + (k % 4 - 1.5) * 0.75, d + ((k >> 2) - 1.5) * 0.55); hedge.push({ x, y, z: z + 0.45, s: 0.42 + (k * 7 % 5) * 0.05, w: 1.1, r: k }); } }
    boxOn(det, ...at(-5.6, 0), vx, vy, 1.2, 1.6, z - 1, z + 0.5, R); boxOn(det, ...at(14.8, 0), vx, vy, 1.2, 1.6, z - 1, z + 0.5, R);
    for (let s = 6.3; s < 13.6; s += 0.24) boxOn(det, ...at(s, 0), vx, vy, 0.03, 0.03, z + 0.15, z + 2.95, W0);
    for (const e of [0.3, 0.7, 2.5]) boxOn(det, ...at(9.9, 0), vx, vy, 3.7, 0.045, z + e, z + e + 0.09, W0);
    // sliding leaf standing open beside the road, then the red mural walls
    for (const e of [0.3, 0.7, 2.5]) boxOn(det, ...at(-4.3, 5.4), ux, uy, 3, 0.045, z + e, z + e + 0.09, W0); for (let s = -2.9; s < 3; s += 0.24) boxOn(det, ...at(-4.3, 5.4 + s), ux, uy, 0.03, 0.03, z + 0.15, z + 2.95, W0);
    // low kerb with a dark railing at each end
    for (const s of [-8.4]) { boxOn(det, ...at(s, 0), vx, vy, 2.2, 0.3, z - 1, z + 0.55, R); for (const e of [0.7, 1.45]) boxOn(det, ...at(s, 0), vx, vy, 2.2, 0.03, z + e, z + e + 0.06, J); for (let k = -2.1; k <= 2.1; k += 0.3) boxOn(det, ...at(s + k, 0), vx, vy, 0.02, 0.02, z + 0.5, z + 1.5, J); }
    // the red relief wall with the university's name, south of the gate, and its railed flower bed
    { const red = col('#b3262b'), dk = col('#1f2328'), rail = col('#9c3b41'), P3 = [[16, 0.2], [20.2, 2.6], [27, 1.2]], seg = (p, q, h, y0, y1, c) => { const [x0, y00] = at(...p), [x1, y11] = at(...q), l = Math.hypot(x1 - x0, y11 - y00); boxOn(det, (x0 + x1) / 2, (y00 + y11) / 2, (x1 - x0) / l, (y11 - y00) / l, l / 2, h, z + y0, z + y1, c); return [(x0 + x1) / 2, (y00 + y11) / 2, (x1 - x0) / l, (y11 - y00) / l, l]; };
      const gold = t => (g, w, h) => { g.fillStyle = '#1f2328'; g.fillRect(0, 0, w, h); const l = g.createLinearGradient(0, 0, w, h); for (let i = 0; i <= 8; i++) l.addColorStop(i / 8, i % 2 ? '#f6e3a0' : '#b98d2e'); g.fillStyle = l; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 ${h * 0.86}px Arial,sans-serif`; g.fillText(t, w / 2, h * 0.55, w * 0.96); };
      const relief = (g, w, h) => { g.fillStyle = '#b3262b'; g.fillRect(0, 0, w, h); let q = 5; const R = () => (q = (q * 73 + 11) % 997) / 997; g.lineWidth = 3; for (let i = 0; i < 60; i++) { const x = R() * w, y = h * (0.3 + R() * 0.65), k = h * (0.05 + R() * 0.12); g.strokeStyle = i % 2 ? 'rgba(80,5,10,.45)' : 'rgba(255,120,110,.35)'; g.beginPath(); if (i % 3) g.arc(x, y, k, R() * 6, R() * 6 + 3); else { g.moveTo(x, y); g.quadraticCurveTo(x + k, y - k * 2, x + k * 3, y - k * 0.4); } g.stroke(); } };
      for (const [i, t] of [[0, 'UNIVERSITY'], [1, 'SYLHET AGRICULTURAL']]) { const [x, y, ax, ay, l] = seg(P3[i], P3[i + 1], 0.13, -1, 2.45, red); seg(P3[i], P3[i + 1], 0.16, 2.45, 2.54, col('#e9ecec')); seg(P3[i], P3[i + 1], 0.14, 2.54, 3.3, dk); let nx = ay, ny = -ax; if (nx * ux + ny * uy > 0) { nx = -nx; ny = -ny; } board(x + nx * 0.17, y + ny * 0.17, z + 2.92, nx, ny, l, 0.74, gold(t)); board(x + nx * 0.16, y + ny * 0.16, z + 1.3, nx, ny, l, 2.2, relief); }
      const F = [[15.9, -1], [18, -2.2], [21, -2.6], [24.5, -2.2], [27.2, -0.6]]; for (let i = 0; i < 4; i++) { seg(F[i], F[i + 1], 0.2, -1, 0.5, rail); for (const e of [0.75, 1.25]) seg(F[i], F[i + 1], 0.04, e, e + 0.09, rail); const n = Math.round(Math.hypot(F[i + 1][0] - F[i][0], F[i + 1][1] - F[i][1]) / 0.28); for (let k = 0; k < n; k++) boxOn(det, ...at(F[i][0] + (F[i + 1][0] - F[i][0]) * k / n, F[i][1] + (F[i + 1][1] - F[i][1]) * k / n), px, py, 0.025, 0.025, z + 0.5, z + (k % 2 ? 1.5 : 1.3), k % 2 ? dk : rail); }
      for (const [s, d] of [[18, -0.6], [21.4, -0.4], [24.4, -0.6]]) { const [x, y] = at(s, d); hedge.push({ x, y, z: z + 0.5, s: 0.5, w: 1, r: s }); } }
    // lettering: outside faces read across the road, d < 0 is the road side
    const sign = (s, d, out, w, hh, e, f, tw) => { const t = tex(tw, Math.round(tw * hh / w), f), m = new T.Mesh(new T.PlaneGeometry(w, hh), new T.MeshBasicMaterial({ map: t, transparent: true })), [x, y] = at(s, d), k = out ? -1 : 1; m.position.set(x, e, -y); m.rotation.y = Math.atan2(ux * k, -uy * k); scene.add(m); };
    const word = (a, b) => (g, w, hh) => { g.font = `700 ${hh * 0.72}px Roboto,"Noto Sans Bengali",sans-serif`; g.textBaseline = 'middle'; const A = g.measureText(a).width, B = g.measureText(b).width, x = (w - A - B) / 2; g.lineWidth = hh * 0.06; g.strokeStyle = '#f7f2e6'; g.lineJoin = 'round'; for (const [t, u, c] of [[a, x, '#d3222a'], [b, x + A, '#138a4a']]) { g.strokeText(t, u, hh / 2 + hh * 0.06); g.fillStyle = c; g.fillText(t, u, hh / 2 + hh * 0.06); } };
    sign(-0.75, -2.22, true, 6.6, 1.2, top + 0.1, word('জুলাই ৩৬ ', 'গেইট'), 900); sign(10.5, -2.22, true, 6.6, 1.2, top + 0.1, word('JULY 36 ', 'GATE'), 900);
    sign(-0.75, 2.42, false, 6.6, 1.2, top + 0.1, word('জুলাই ৩৬ ', 'গেইট'), 900); sign(10.5, 2.42, false, 6.6, 1.2, top + 0.1, word('JULY 36 ', 'GATE'), 900);
    // clock board on both faces, showing the time in Bangladesh
    {
      const cv = document.createElement('canvas'); cv.width = 512; cv.height = 100; const g = cv.getContext('2d'), t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace;
      const tick = () => { let v; try { v = new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Dhaka', hour12: false }); } catch (e) { v = new Date().toTimeString().slice(0, 8); } g.fillStyle = '#0d0f12'; g.fillRect(0, 0, 512, 100); g.fillStyle = '#ff4a2e'; g.font = '700 74px "Courier New",monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(v, 256, 54); g.fillStyle = 'rgba(13,15,18,.35)'; for (let i = 0; i < 512; i += 6) g.fillRect(i, 0, 1, 100); for (let i = 0; i < 100; i += 6) g.fillRect(0, i, 512, 1); t.needsUpdate = true; };
      tick(); setInterval(tick, 1000);
      for (const [d, k] of [[-2.28, -1], [2.48, 1]]) { boxOn(det, ...at(4.9, d), vx, vy, 1.85, 0.13, top - 0.42, top + 0.52, col('#1b1e22')); const m = new T.Mesh(new T.PlaneGeometry(3.6, 0.86), new T.MeshBasicMaterial({ map: t })), [x, y] = at(4.9, d + k * 0.14); m.position.set(x, top + 0.05, -y); m.rotation.y = Math.atan2(ux * k, -uy * k); scene.add(m); }
    }
    sign(4.9, -2.12, true, 2.5, 2.5, z + 4.75, crestArt, 512); sign(4.9, 2.32, false, 2.5, 2.5, z + 4.75, crestArt, 512);
    const [gx, gy] = at(0, 0); W.gate = { name: 'জুলাই ৩৬ গেইট (১ নং)', x: gx, y: gy, top: top + 1.6, k: 'gate', node: nearRoad(...at(0, 5)), a: Math.atan2(uy, ux) };
    W.places.unshift(W.gate); det = rest;
  }
  // ---------- gate 2, after Utso's photograph: blue name board on two rusty posts, mossy wall ends, steel lattice leaves standing open
  const gate2 = t => {
    const ux = Math.cos(t.a), uy = Math.sin(t.a), px = -uy, py = ux, w = t.w / 2 + 0.5, z = H(t.x, t.y), rust = col('#5e3b2b'), wall = col('#8a8674'), moss = col('#6d745c'), B = (s, d, hl, hw, a, b, c, al) => boxOn(det, t.x + px * s + ux * d, t.y + py * s + uy * d, al ? ux : px, al ? uy : py, hl, hw, z + a, z + b, c);
    const face = (s, d, wd, hh, e, m) => { const q = new T.Mesh(new T.PlaneGeometry(wd, hh), m); q.position.set(t.x + px * s + ux * d, z + e, -(t.y + py * s + uy * d)); q.rotation.y = Math.atan2(-ux, uy); scene.add(q); };
    const lat = new T.MeshLambertMaterial({ side: T.DoubleSide, alphaTest: 0.5, map: tex(256, 304, (g, a, b) => { g.strokeStyle = '#5e3b2b'; g.lineWidth = 11; for (let k = -b; k < a + b; k += 42) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + b, b); g.moveTo(k, b); g.lineTo(k + b, 0); g.stroke(); } }) });
    for (const s of [-1, 1]) {
      B(s * w, 0, 0.07, 0.07, -0.5, 6.5, rust); B(s * (w + 1.5), 0.1, 1.35, 0.16, -0.8, 1.95, wall); B(s * (w + 1.5), 0.1, 1.4, 0.21, 1.95, 2.08, moss);
      // open leaf, folded back along the road
      for (const d of [0.25, 2.1]) B(s * (w - 0.12), d, 0.04, 0.04, 0.05, 2.35, rust, 1); for (const e of [0.12, 0.85, 1.6, 2.3]) B(s * (w - 0.12), 1.17, 0.95, 0.03, e, e + 0.06, rust, 1);
      { const m = new T.Mesh(new T.PlaneGeometry(1.85, 2.2), lat), x = t.x + px * s * (w - 0.12) + ux * 1.17, y = t.y + py * s * (w - 0.12) + uy * 1.17; m.position.set(x, z + 1.22, -y); m.rotation.y = Math.atan2(uy, ux); m.castShadow = true; scene.add(m); }
    }
    B(0, 0, w + 0.05, 0.05, 5.2, 6.4, col('#1b46b5'));
    const bd = tex(1536, 288, (g, W2, hh) => { g.fillStyle = '#1b46c4'; g.fillRect(0, 0, W2, hh); g.save(); g.translate(26, 22); crestArt(g, 246); g.restore(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 142px Roboto,"Noto Sans Bengali",sans-serif'; g.fillText('সিলেট কৃষি বিশ্ববিদ্যালয়', 895, 112, 1180); g.font = '700 74px Arial,sans-serif'; g.fillText('SYLHET AGRICULTURAL UNIVERSITY', 895, 226, 1180); });
    face(0, -0.07, 2 * w, 1.2, 5.8, new T.MeshLambertMaterial({ map: bd, emissive: '#ffffff', emissiveMap: bd, emissiveIntensity: 0.35 }));
    const no = tex(256, 256, (g, a) => { g.fillStyle = '#23262a'; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill(); g.fillStyle = '#f4f4ef'; g.beginPath(); g.arc(128, 128, 112, 0, 7); g.fill(); g.fillStyle = '#1b1d20'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 62px Roboto,"Noto Sans Bengali",sans-serif'; g.fillText('গেইট', 128, 96); g.fillText('নং-২', 128, 164); });
    face(w + 1.6, -0.09, 0.95, 0.95, 1.3, new T.MeshLambertMaterial({ map: no, transparent: true }));
    W.places.push({ name: '২ নং গেইট', x: t.x, y: t.y, top: z + 7.6, k: 'gate', node: nearRoad(t.x, t.y) }); W.gate2 = t;
  };
  // ---------- closed gates of the walled places, with a sign on the outside
  SHUT.forEach(s => {
    clear.push([...s.at, 7]); const [x, y] = s.at, [ux, uy] = s.u, out = W.inside(s.p, x - uy, y + ux) ? 1 : -1, nx = uy * out, ny = -ux * out, z = H(x, y), B = (k, d, hl, hw, a, b, c) => boxOn(det, x + ux * k + nx * d, y + uy * k + ny * d, ux, uy, hl, hw, z + a, z + b, col(c));
    for (const k of [-2.6, 2.6]) { B(k, 0, 0.28, 0.28, -1, 2.5, '#dccfa6'); B(k, 0, 0.36, 0.36, 2.5, 2.65, '#c9bb92'); }
    for (const k of [-1.16, 1.16]) { B(k, 0, 1.14, 0.03, 0.12, 2.1, '#2f5d50'); for (const e of [0.12, 1.1, 2.04]) B(k, 0.05, 1.14, 0.03, e, e + 0.07, '#24483e'); }
    board(x + nx * 0.12, y + ny * 0.12, z + 1.6, nx, ny, 2.3, 0.72, plate('#a8141b', '#ffffff', 'সংরক্ষিত এলাকা', 'RESTRICTED AREA'), 640);
  });
  // ---------- gates 3 to 6, after Street View (2025). s runs along the wall, to the right for someone arriving; d into the campus
  D.gates.forEach(t => {
    if (t.n === '২') return gate2(t);
    const small = t.n === 'ব', ux = Math.cos(t.a), uy = Math.sin(t.a), px = uy, py = -ux, w = t.w / 2, z = H(t.x, t.y), cream = col('#dccfa6'), cap = col('#c9bb92'), brick = col('#a34a38');
    const at = (s, d) => [t.x + px * s + ux * d, t.y + py * s + uy * d], B = (s, d, hl, hw, a, b, c, al) => boxOn(det, ...at(s, d), al ? ux : px, al ? uy : py, hl, hw, z + a, z + b, c);
    // a cream leaf of flat bars, hinged at s and folded back into the campus, or left across the opening
    const leaf = (s, l, h, open, spike) => { const q = open ? (k, e0, e1, hl, hw) => B(s, 0.3 + k, hl, hw, e0, e1, cream, 1) : (k, e0, e1, hl, hw) => B(s + k * Math.sign(l), 0.25, hl, hw, e0, e1, cream), L = Math.abs(l); for (let e = 0.2; e < h; e += 0.17) if (e < h * 0.38 || e > h * 0.72) q(L / 2, e, e + 0.06, L / 2, 0.025); q(L / 2, h * 0.38, h * 0.72, L / 2, 0.02); for (const k of [0.04, L - 0.04]) q(k, 0.1, h, 0.05, 0.05); if (spike) for (let k = 0.2; k < L; k += 0.22) q(k, h, h + 0.9 + (k / L) * 0.4, 0.02, 0.02); };
    const name = small ? 'ছোট গেইট (পূবালী ব্যাংকের সামনে)' : t.n + ' নং গেইট'; let top = 4;
    if (small) for (const s of [-1, 1]) B(s * (w + 0.25), 0, 0.2, 0.2, -1, 2.3, col('#a59880'));
    if (t.n === '৩') { // an open lane between the walls, blue notice board on the right
      for (const s of [-1, 1]) B(s * (w + 1.2), 0, 0.2, 0.2, -1, 2, col('#978d78'));
      for (const s of [4.6, 7]) B(s, -1.6, 0.04, 0.04, -0.5, 2.7, col('#3c6a4d')); B(5.8, -1.6, 1.3, 0.03, 1.3, 2.6, col('#1d4aa8')); board(...at(5.8, -1.66), z + 1.95, -ux, -uy, 2.5, 1.24, plate('#1d4aa8', '#ffffff', 'সিলেট কৃষি বিশ্ববিদ্যালয়', 'আবাসিক এলাকা'), 640);
    }
    if (t.n === '৪') { // two broad cream piers, brick panel in the left one
      for (const s of [-1, 1]) { B(s * (w + 1), 0, 1, 0.35, -1, 2.9, cream); B(s * (w + 1), 0, 1.12, 0.47, 2.9, 3.05, cap); } B(-w - 0.95, -0.36, 0.55, 0.03, 0.1, 2.75, brick);
      board(...at(w + 1, -0.37), z + 2, -ux, -uy, 0.8, 0.8, crestArt, 256); leaf(-w, 3, 2.2, false); leaf(w, -2, 2.2, false);
    }
    if (t.n === '৫') { // square cream piers under wide caps
      for (const s of [-1, 1]) { B(s * (w + 0.7), 0, 0.7, 0.7, -1, 3.1, cream); B(s * (w + 0.7), 0, 1, 1, 3.1, 3.3, cap); B(s * (w + 0.7), 0, 0.85, 0.85, 2.95, 3.1, cap); }
      board(...at(w + 0.7, -0.72), z + 2.1, -ux, -uy, 0.8, 0.8, crestArt, 256); leaf(-w, 2.4, 2.1, true); leaf(w, -2.2, 2.1, false);
    }
    if (t.n === '৬') { // tall brick pier on the left, concrete post on the right, a beam with a blank board across
      const cc = col('#c9c1ae'), c2 = col('#857c6c'); top = 7.4; B(-w - 0.8, 0, 0.55, 0.5, -1, 5.7, brick); B(-w - 0.1, 0, 0.18, 0.55, -1, 5.8, cc); B(-w - 0.7, 0, 0.95, 0.75, 5.7, 5.95, c2); B(-w - 0.8, 0, 0.75, 0.7, 2.6, 2.8, cc); B(-w - 0.8, -0.2, 0.9, 0.8, -1, 0.35, brick);
      B(w + 0.35, 0, 0.35, 0.35, -1, 5.6, cc); B(0.3, 0, w + 1.3, 0.3, 4, 4.4, cc); B(0.3, 0, w + 1.5, 0.45, 4.4, 4.5, c2); B(-0.3, 0, w - 0.6, 0.14, 4.6, 5.7, col('#d8cfb4')); B(-0.3, 0, w - 0.4, 0.2, 5.7, 5.85, c2); B(-0.3, 0, w - 0.4, 0.2, 4.5, 4.62, c2);
      board(...at(-w - 0.8, -0.52), z + 2, -ux, -uy, 0.6, 0.6, crestArt, 256); leaf(-w + 0.2, 3, 2.1, true); leaf(w - 0.1, 3.4, 2.4, true, 1); leaf(-w - 1.4, -1.6, 2.1, false); B(-w - 3.2, 0, 0.2, 0.2, -1, 2.3, cc);
      B(w + 3, -1.5, 0.75, 0.15, -0.5, 1.6, col('#2b2826')); board(...at(w + 3, -1.67), z + 0.95, -ux, -uy, 0.8, 0.8, plate('#e6e4de', '#555555', '', ''), 128);
    }
    for (const s of [-1, 1]) for (const o of small || t.n === '৩' ? [0.3] : [0.3, 1.2]) posts.push([...at(s * (w + o + (small ? 0.8 : 0)), 0), 0.5]);
    clear.push([t.x, t.y, 9]); W.places.push({ name, x: t.x, y: t.y, top: z + top, k: 'gate', node: nearRoad(t.x, t.y) });
  });
  // one straight flight laid on the slope, from the top edge a down towards b
  const stairs = (a, b, top, half, cs = []) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L, c1 = cs[0] || col('#cfc9bb'), c2 = cs[1] || col('#b9b2a3'), e = cs[2] || col('#a9573f'); let last = top; for (let d = 0.2, i = 0; d < L; d += 0.4, i++) { const x = a[0] + ux * d, y = a[1] + uy * d, g = Math.max(...[-0.21, 0.21].flatMap(o => [-1, -0.5, 0, 0.5, 1].map(k => H(x + ux * o - uy * half * k, y + uy * o + ux * half * k)))), h = Math.min(last, g + 0.2); if (last - h > 0.005 && last - h < 0.13 && d < L - 0.5 && i % 2) { boxOn(det, x, y, ux, uy, 0.21, half, last - 1.5, last, c1); continue; } last = h; boxOn(det, x, y, ux, uy, 0.21, half, h - 1.5, h, i % 4 < 2 ? c1 : c2); for (const s of [-1, 1]) boxOn(det, x - uy * s * (half + 0.15), y + ux * s * (half + 0.15), ux, uy, 0.21, 0.15, h - 1.5, h + 0.2, e); } };
  { const h = D.b.find(b => (b.n || '').includes('শাহপরাণ')); if (h) stairs([-140.4, 111.2], [-119.5, 103], H(-141, 111.4) + 0.4, 2.4); }
  // ---------- Shaheed Minar, after the May 2026 photographs: straight brick steps, a long brick court between two walls of grey letters, grey uprights at the end
  {
    const x = -108, y = -166, fx = 0.255, fy = -0.967, rx = 0.967, ry = 0.255, z = H(x, y) + 0.4, w = col('#b9bab4'), w2 = col('#a7a9a4'), r = col('#a4452f'), r2 = col('#b4553c'), cp = col('#c4c5be'), ab = 'অআইঈউঊঋএঐওঔকখগঘঙচছজঝঞটঠডঢণতথদধনপফবভমযরলশষসহ', L = (a, b) => [x + fx * a + rx * b, y + fy * a + ry * b], B = (a, b, ha, hb, y0, y1, c) => boxOn(det, ...L(a, b), fx, fy, ha, hb, z + y0, z + y1, c);
    const F0 = -13, F1 = 6.6, HB = 5.4; B((F0 + F1) / 2, 0, (F1 - F0) / 2, HB, -7, 0, r); B((F0 + F1) / 2, 0, (F1 - F0) / 2 - 0.1, HB - 0.1, 0, 0.06, r2); for (let a = F0 + 1.4; a < F1; a += 1.4) B(a, 0, 0.02, HB - 0.1, 0.06, 0.07, r);
    stairs(L(F0, 0), [-117, -136], z, 3.4, [r2, r, cp]);
    // brick piers with grey caps at the head of the stairs, then the letter walls with a sloping cap
    const sheet = (n, h) => (g, W2, hh) => { g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#c9cac4'; g.strokeStyle = '#c9cac4'; g.lineWidth = 5; let q = 3; for (let i = 0; i < n; i++) for (let j = 0; j < h; j++) { q++; g.font = `800 ${hh / h * 1.15}px Roboto,"Noto Sans Bengali",sans-serif`; g.save(); g.translate((i + 0.5) * W2 / n, (j + 0.52) * hh / h); g.rotate(((q * 7) % 5 - 2) * 0.12); g.fillText(ab[(q * 11) % ab.length], 0, 0, W2 / n * 1.25); g.restore(); } };
    for (const s of [-1, 1]) {
      const b = s * (HB - 0.3); for (const [a, h] of [[F0 + 0.7, 1.5], [F0 + 2, 2.5]]) { B(a, b, 0.65, 0.6, 0, h, r); B(a, b, 0.78, 0.72, h, h + 0.14, cp); }
      const a0 = F0 + 2.7, a1 = 1.2, len = a1 - a0; B((a0 + a1) / 2, b, len / 2, 0.22, 0, 0.55, r); B(a1 + 0.3, b, 0.35, 0.35, 0, 1.9, r); B((a0 + a1) / 2, b, 0.3, 0.25, 0, 2.1, r); for (let k = 0; k < 10; k++) B(a0 + (k + 0.5) * len / 10, b, len / 20 + 0.02, 0.27, 2.45 - k * 0.055, 2.6 - k * 0.055, cp);
      for (const o of [-1, 1]) { const m = new T.Mesh(new T.PlaneGeometry(len, 1.75), new T.MeshLambertMaterial({ map: tex(1536, 240, sheet(20, 2)), alphaTest: 0.4 })), [p, q] = L((a0 + a1) / 2, b + o * 0.06); m.position.set(p, z + 1.42, -q); m.rotation.y = Math.atan2(rx * o, -ry * o); m.castShadow = true; scene.add(m); }
    }
    // the monument: narrow grey walls, tallest in the middle, on a stepped brick base
    for (let k = 0; k < 3; k++) B(4.4 + k * 0.35, 0, 2.2 - k * 0.35, 4.9 - k * 0.2, 0, 0.18 * (k + 1), k % 2 ? r : r2);
    const vs = [-4.3, -3.5, -2.75, -2, -1.35, -0.7, 0, 0.7, 1.35, 2, 2.75, 3.5, 4.3], hs = [3.6, 4.6, 4.2, 6, 7.2, 8.6, 9.6, 8.9, 7.6, 6.4, 4.8, 5, 3.8];
    clear.push([...L(-6, 0), 11]); for (const v of vs) posts.push([...L(4.4, v), 1]); for (const s of [-1, 1]) for (let a = F0; a < 5; a += 1) posts.push([...L(a, s * (HB - 0.2)), 0.6]);
    vs.forEach((v, i) => { B(4.6 + (i % 3) * 0.3, v, 0.75, 0.12, 0.5, hs[i], i % 2 ? w : w2); if (i % 3 === 0) B(4.2, v, 0.5, 0.3, 0.5, 1.5 + (i % 2) * 0.5, r); });
    for (const s of [-1, 1]) { B(4.6, s * 5, 0.8, 0.45, 0, 2.2, r); B(4.6, s * 5, 0.9, 0.55, 2.2, 2.35, cp); }
    for (const s of [-1, 1]) {
      const lt = tex(512, 512, (g, W2, hh) => { g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#a3a5a0'; let q = 0; for (let i = 0; i < 12; i++) { const cx = (s * (vs[i] + vs[i + 1]) / 2 + 5) / 10 * W2, lim = Math.min(hs[i], hs[i + 1]) / 9.6 * hh; let up = 26; while (up < lim - 26) { const k = 30 + (q * 13) % 16; g.font = `800 ${k}px Roboto,"Noto Sans Bengali",sans-serif`; g.fillText(ab[(q * 7) % ab.length], cx, hh - up - k / 2, 38); up += k * 0.9; q++; } } });
      const m = new T.Mesh(new T.PlaneGeometry(10, 9.6), new T.MeshLambertMaterial({ map: lt, alphaTest: 0.4 })), [a, b] = L(4.9 + s * 0.02, 0); m.position.set(a, z + 4.8, -b); m.rotation.y = Math.atan2(fx * s, -fy * s); scene.add(m);
    }
    W.places.push({ name: 'শহীদ মিনার (সূর্যালোকে বর্ণমালা)', x, y, top: z + 11, k: 'open', node: nearRoad(x, y) });
  }
  const spot = (name, x, y, up = 5) => W.places.push({ name, x, y, top: H(x, y) + up, k: 'open', node: nearRoad(x, y) });
  spot(W.cafe.name, W.cafe.x, W.cafe.y, 6.6);
  spot('কাঁঠাল চত্বর', -133, 25); spot('প্রেম চত্বর', 133, -133); spot('পানির ট্যাংক', ...TANK, 24); spot('স্বাধীনতা চত্বর', 13.5, -54, 7); spot('ছাগল উন্নয়ন কেন্দ্র', 292, -75, 9); spot('সিলেট ইঞ্জিনিয়ারিং কলেজ', 240, -255, 20); spot('জার্মান ঘাসের জমি', 187, -708, 4); spot('ইকো পার্ক', 235, 372, 9); spot('শাহ মাদানী ঈদগাহ মোড়', -247, -971, 8);
  // round brick court beside the road, east end of the lake
  {
    const x = 13.5, y = -54, z = Math.max(H(x, y), H(x + 5, y), H(x - 5, y), H(x, y + 5)), r = col('#a4452f'), r2 = col('#8f3a28'), p = col('#c08068'), cr = col('#d8d3bd'), arc = (R, a0, a1, h, hw, c, y0 = -1) => { const n = Math.ceil((a1 - a0) * R / 0.8); for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * (i + 0.5) / n; boxOn(det, x + Math.cos(a) * R, y + Math.sin(a) * R, -Math.sin(a), Math.cos(a), (a1 - a0) * R / n / 2 + 0.03, hw, z + y0, z + h, c); } };
    clear.push([x, y, 9]); for (let i = 0; i < 18; i++) { const a = i / 18 * 6.2832; if (a < 1.15 || a > 1.95) posts.push([x + Math.cos(a) * 7, y + Math.sin(a) * 7, 0.8]); }
    for (let R = 0.5; R < 6; R += 0.95) arc(R, 0, 6.2832, 0.06, 0.52, p);
    arc(4.6, 3.3, 5.6, 0.95, 0.3, r); arc(4.1, 3.3, 5.6, 0.5, 0.3, r2); arc(4.6, 0.1, 1.1, 0.8, 0.5, r); arc(4.6, 2, 2.9, 0.8, 0.5, r); arc(5.6, 5.75, 6.4, 5, 0.18, r); arc(5.2, 5.75, 6.4, 1.6, 0.3, r2);
    for (let i = 0; i < 26; i++) { const a = i / 26 * 6.2832; if (a > 1.15 && a < 1.95) continue; boxOn(det, x + Math.cos(a) * 7, y + Math.sin(a) * 7, 1, 0, 0.05, 0.05, z - 1, z + 1.05, cr); }
    for (const e of [0.45, 0.72, 1]) arc(7, 1.95, 7.43, e + 0.05, 0.03, cr, e);
  }
  // paved bank with seats at the east end of the lake, beside the brick court
  {
    const lake = D.ponds.find(q => inside(q.p, -62, -72)), cp = col('#cfc8b6'), br = col('#a4452f'), tl = [col('#c9b9a0'), col('#b98a72')], st = col('#dcd8cc');
    const along = (P, step, fn) => { for (let i = 1; i < P.length; i++) { const [a, c] = P[i - 1], L = Math.hypot(P[i][0] - a, P[i][1] - c), ux = (P[i][0] - a) / L, uy = (P[i][1] - c) / L, n = Math.max(1, Math.round(L / step)); for (let k = 0; k < n; k++) { const m = (k + 0.5) * L / n; fn(a + ux * m, c + uy * m, ux, uy, L / n / 2, k); } } };
    const E = [[-2.8, -50.7], [0.7, -74.4]], hi = (x, y, ux, uy, h) => Math.max(...[[-h, 0], [h, 0], [-h, 2.3], [h, 2.3]].map(([a, b]) => H(x + ux * a - uy * b, y + uy * a + ux * b)));
    let z1 = -9; along(E, 1.2, (x, y, ux, uy, h) => z1 = Math.max(z1, hi(x, y, ux, uy, h))); const z = Math.min(z1, lake.l + 1.5) + 0.06;
    along(E, 1.2, (x, y, ux, uy, h, k) => { boxOn(det, x - uy * 1.3, y + ux * 1.3, ux, uy, h - 0.015, 1.1, lake.l - 0.8, z, tl[k % 2]); });
    along(E, 2.4, (x, y, ux, uy, h) => { boxOn(det, x, y, ux, uy, h, 0.2, lake.l - 1.5, z + 0.32, br); boxOn(det, x, y, ux, uy, h + 0.02, 0.26, z + 0.32, z + 0.42, cp); });
    along(E, 4.6, (x, y, ux, uy) => { const X = x - uy * 1.75, Y = y + ux * 1.75; boxOn(det, X, Y, ux, uy, 0.95, 0.24, z + 0.38, z + 0.47, st); for (const e of [-0.65, 0.65]) boxOn(det, X + ux * e, Y + uy * e, ux, uy, 0.1, 0.2, z, z + 0.38, br); posts.push([X, Y, 0.6]); });
    along(E, 2, (x, y, ux, uy) => clear.push([x - uy * 1.3, y + ux * 1.3, 3]));
    // retaining wall going on round the south shore
    along([[1.6, -80.4], [-10.3, -84.3], [-16.1, -89.8], [-28.3, -95.6], [-45.6, -99.9]], 2.4, (x, y, ux, uy, h) => { const e = Math.max(H(x, y), lake.l + 0.7); boxOn(det, x, y, ux, uy, h + 0.03, 0.17, lake.l - 1.5, e + 0.4, cp); });
    // open drains round gate 2, where the satellite image shows them
    const kb = col('#9b988c'), dw = col('#2c3830');
    for (const P of [[[-180.2, 6.7], [-148.8, 16.2]], [[-206.5, -1.2], [-193.8, 7.9]], [[-259, -41.6], [-239, -30.4]]]) along(P, 1.6, (x, y, ux, uy, h) => { const e = H(x, y); boxOn(det, x, y, ux, uy, h + 0.02, 0.42, e - 0.6, e + 0.04, dw); for (const o of [-0.5, 0.5]) boxOn(det, x - uy * o, y + ux * o, ux, uy, h + 0.02, 0.09, e - 0.8, e + 0.2, kb); clear.push([x, y, 1.8]); });
    // the fisheries faculty's six small fish tanks, earth banks between them
    const bk = col('#8f9a5c'), G = Bag(), gw = col('#4f7d4a');
    for (const x of [-43.8, -35.4, -26.9]) for (const y of [40, 30.2]) { const w = 3.6, h = 3.9, e = Math.max(...[[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]].map(q => H(x + q[0] * w, y + q[1] * h))); boxOn(G, x, y, 1, 0, w, h, e - 1, e + 0.1, gw); for (const o of [-1, 1]) { boxOn(det, x + o * (w + 0.3), y, 0, 1, h + 0.6, 0.3, e - 1.5, e + 0.3, bk); boxOn(det, x, y + o * (h + 0.3), 1, 0, w + 0.6, 0.3, e - 1.5, e + 0.3, bk); } clear.push([x, y, 6.5]); for (const a of [-1.8, 1.8]) for (const b of [-2, 2]) posts.push([x + a, y + b, 2]); }
    mesh(G, new T.MeshPhongMaterial({ vertexColors: true, shininess: 90, specular: '#7fae90' }), false);
  }
  // drain along the far side of the Alurtol road
  {
    const kb = col('#a5a196'), dw = col('#2c3830');
    // concrete channel under cover slabs, with a dark opening between every two slabs
    const sl = ['#c9c4b6', '#bdb8a9', '#d0cbbd'].map(col); let n = 0;
    FAR.drain.forEach(p => { for (let i = 2; i < p.length + 1; i += 2) { const [a, b] = p[i - 2], [c, e] = p[Math.min(i, p.length - 1)], L = Math.hypot(c - a, e - b); if (L < 0.2) continue; const x = (a + c) / 2, y = (b + e) / 2, ux = (c - a) / L, uy = (e - b) / L, z = Math.max(H(x, y), (H(a, b) + H(c, e)) / 2); boxOn(det, x, y, ux, uy, L / 2 + 0.02, 0.6, z - 0.8, z + 0.1, dw); for (const o of [-0.7, 0.7]) boxOn(det, x - uy * o, y + ux * o, ux, uy, L / 2 + 0.02, 0.1, z - 0.9, z + 0.2, kb); if (n++ % 5) boxOn(det, x, y, ux, uy, L / 2 - 0.03, 0.6, z, z + 0.19, sl[n % 3]); (y < -507 ? late : clear).push([x, y, 1.6]); } });
    FAR.lamps.forEach(([x, y]) => { if (y < -507) late.push([x, y, 2.2, 0.3]); else { posts.push([x, y, 0.3]); clear.push([x, y, 2.2]); } });
  }
  // elevated water tower, west of the lane
  {
    // after the Street View pictures: thick upright columns tied by beams on a round slab, open in the middle; an inverted cone on top
    const x = TANK[0], y = TANK[1], z = H(x, y), c = col('#a9a498'), R0 = 2.8, K = 6, P = k => [x + Math.cos(k * Math.PI * 2 / K + 0.35) * R0, y + Math.sin(k * Math.PI * 2 / K + 0.35) * R0];
    for (let k = 0; k < K; k++) {
      const p = P(k), q = P(k + 1), dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy);
      boxOn(det, p[0], p[1], dx / l, dy / l, 0.4, 0.36, z - 1, z + 14.6, c); posts.push([p[0], p[1], 0.6]);
      for (const e of [2.75, 6.9, 11]) boxOn(det, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, dx / l, dy / l, l / 2, 0.17, z + e, z + e + 0.55, c);
      // paper notices pasted on the outer faces
      const o = [p[0] - x, p[1] - y].map(v => v / R0); [['#e9e4dc', 1.5], ['#d9a3a0', 2.1], ['#dfe3e6', 1.75]].forEach(([w, h], i) => { if ((k + i) % 3 === 0) boxOn(det, p[0] + o[0] * 0.44, p[1] + o[1] * 0.44, -o[1], o[0], 0.17, 0.02, z + h, z + h + 0.48, col(w)); });
    }
    const st = tex(1024, 256, (g, w, h) => { g.fillStyle = '#d2d0c6'; g.fillRect(0, 0, w, h); let q = 7; const R = () => (q = (q * 73 + 11) % 1009) / 1009; for (let i = 0; i < 260; i++) { const a = R() * w, l = h * (0.25 + R() * 0.75), k = g.createLinearGradient(0, 0, 0, l); k.addColorStop(0, 'rgba(38,36,34,.75)'); k.addColorStop(1, 'rgba(60,55,48,0)'); g.fillStyle = k; g.fillRect(a, 0, 3 + R() * 12, l); } g.fillStyle = '#4a4742'; g.fillRect(0, 0, w, 10); });
    const m = new T.MeshLambertMaterial({ map: st }), m2 = new T.MeshLambertMaterial({ color: '#c9c8c0' }), add = (g, e, k = m2, a = 0, d = 0) => { const o = new T.Mesh(g, k); o.position.set(x + a, e, -y - d); o.castShadow = o.receiveShadow = true; scene.add(o); };
    add(new T.CylinderGeometry(4.3, 4.3, 0.6, 40), z - 0.18, new T.MeshLambertMaterial({ map: slabT }));
    for (const [a, d] of [[0.2, 0.3], [-0.5, -0.2]]) add(new T.CylinderGeometry(0.09, 0.09, 14.4, 8), z + 7.3, new T.MeshLambertMaterial({ color: '#6d6a64' }), a, d);
    add(new T.CylinderGeometry(3.2, 3.2, 0.7, 32), z + 14.6); add(new T.CylinderGeometry(4.95, 3, 6, 40, 1, true), z + 17.9, m); add(new T.CylinderGeometry(5, 5, 0.35, 40), z + 21);
    add(new T.TorusGeometry(4.85, 0.03, 4, 40).rotateX(Math.PI / 2), z + 22.1); for (let k = 0; k < 24; k++) { const a = k * Math.PI / 12; boxOn(det, x + Math.cos(a) * 4.85, y + Math.sin(a) * 4.85, 1, 0, 0.025, 0.025, z + 21, z + 22.1, c); }
  }
  // ---------- the shady corner in front of the TSC, measured from the satellite and Street View pictures
  {
    const keep = seed; // the textures below must not shift the chance numbers that place the plants
    // a patch of any outline laid on the uneven ground: the outline is cut into small squares
    const lay = (poly, lift, mat, order, size, st = 1) => {
      paved.push(poly);
      if (poly.reduce((s, a, i) => { const b = poly[(i + 1) % poly.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) < 0) poly = poly.slice().reverse(); // always anticlockwise, so that it faces up
      const xs = poly.map(p => p[0]), ys = poly.map(p => p[1]), pos = [], uv = [], cut = (P, k, v, s) => { const o = []; P.forEach((a, i) => { const b = P[(i + 1) % P.length], A = (a[k] - v) * s >= 0, B = (b[k] - v) * s >= 0; if (A) o.push(a); if (A !== B) { const t = (v - a[k]) / (b[k] - a[k]); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } }); return o; };
      const x0 = Math.min(...xs), y0 = Math.min(...ys), x1 = Math.max(...xs), y1 = Math.max(...ys), W0 = size ? x1 - x0 : 3, H0 = size ? y1 - y0 : 3;
      for (let x = x0; x < x1; x += st) { const col1 = cut(cut(poly, 0, x, 1), 0, x + st, -1); for (let y = y0; y < y1 && col1.length > 2; y += st) { const q = cut(cut(col1, 1, y, 1), 1, y + st, -1); for (let i = 1; i < q.length - 1; i++) for (const a of [q[0], q[i], q[i + 1]]) { pos.push(a[0], H(a[0], a[1]) + lift, -a[1]); uv.push((a[0] - x0) / W0, (a[1] - y0) / H0); } } }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new T.Float32BufferAttribute(pos.map((v, i) => i % 3 === 1 ? 1 : 0), 3));
      mat.polygonOffset = true; mat.polygonOffsetFactor = -order; mat.polygonOffsetUnits = -order * 2; mat.side = T.DoubleSide; const m = new T.Mesh(g, mat); m.receiveShadow = true; m.renderOrder = order; scene.add(m);
    };
    // rounds the corners of an outline, with a slightly worn edge
    const soft = (p, k = 0) => { for (let n = 0; n < 3; n++) p = p.flatMap((a, i) => { const b = p[(i + 1) % p.length]; return [[a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]]; }); return p.map(([x, y], i) => [x + Math.sin(i * 2.3) * k, y + Math.cos(i * 1.7) * k]); };
    const conc = tex(512, 512, (g, w, h) => { g.fillStyle = '#c6c0b3'; g.fillRect(0, 0, w, h); speck(g, w, h, 9000, ['#bab4a6', '#d0cbbf', '#c1bbad', '#b1ab9d'], 3); for (let i = 0; i < 26; i++) { const x = rnd() * w, y = rnd() * h, r = 30 + rnd() * 70, k = g.createRadialGradient(x, y, 0, x, y, r); k.addColorStop(0, i % 2 ? 'rgba(178,150,112,.22)' : 'rgba(110,104,94,.16)'); k.addColorStop(1, 'rgba(120,110,95,0)'); g.fillStyle = k; g.fillRect(x - r, y - r, 2 * r, 2 * r); } }); conc.repeat.set(0.5, 0.5);
    lay(soft([[-139, -48.4], [-131, -48.8], [-128.4, -44], [-127.8, -38], [-123, -38], [-121.5, -46], [-115, -49], [-111.5, -53.8], [-117, -56], [-120.6, -60.5], [-121, -69], [-125.6, -69], [-129, -63.5], [-134, -59.8], [-145, -57.8], [-151.6, -57], [-153, -51], [-147, -48.8]]), 0.085, new T.MeshLambertMaterial({ map: conc }), 4);
    const soil = tex(512, 512, (g, w, h) => { g.fillStyle = '#b99a74'; g.fillRect(0, 0, w, h); speck(g, w, h, 9000, ['#ad8e68', '#c4a680', '#a88862', '#cbb08c'], 3); speck(g, w, h, 240, ['#8c6a42', '#a07a35', '#7d6a3a', '#d8c9ae'], 6); for (let i = 0; i < 16; i++) { const x = rnd() * w, y = rnd() * h, r = 25 + rnd() * 60, k = g.createRadialGradient(x, y, 0, x, y, r); k.addColorStop(0, i % 3 ? 'rgba(120,88,58,.25)' : 'rgba(118,128,66,.4)'); k.addColorStop(1, 'rgba(120,100,60,0)'); g.fillStyle = k; g.fillRect(x - r, y - r, 2 * r, 2 * r); } }); soil.repeat.set(0.6, 0.6);
    W.shade = [[-127.9, -36], [-128.1, -43.5], [-130, -48.6], [-138, -48.6], [-147, -48.8], [-149.5, -46], [-146, -41], [-141, -38], [-139.6, -31.5], [-135, -29], [-130.2, -29.6]];
    lay(soft(W.shade, 0.05), 0.1, new T.MeshLambertMaterial({ map: soil }), 5);
    lay(soft([[-121.4, -56.4], [-112, -54.6], [-95, -54.2], [-94, -62], [-103, -65.4], [-113, -65.4], [-118.6, -62.4]], 0.15), 0.06, new T.MeshLambertMaterial({ map: soil, color: '#e6dcc2' }), 2);
    // the painted alpona on the concrete, worn by traffic
    const alp = tex(512, 512, (g, w) => {
      g.translate(w / 2, w / 2); const red = '#b8463c', gr = '#3f8a62', ye = '#d8b04a', wh = '#efe9dc', leaf = (n, r, l, b, c, o = 0) => { for (let i = 0; i < n; i++) { g.save(); g.rotate(i / n * 6.2832 + o); g.beginPath(); g.moveTo(r, 0); g.quadraticCurveTo(r + l * 0.4, -b, r + l, 0); g.quadraticCurveTo(r + l * 0.4, b, r, 0); g.fillStyle = c; g.fill(); g.strokeStyle = wh; g.lineWidth = 4; g.stroke(); g.restore(); } }, disc = (r, c) => { g.beginPath(); g.arc(0, 0, r, 0, 7); g.fillStyle = c; g.fill(); g.strokeStyle = wh; g.lineWidth = 5; g.stroke(); };
      leaf(8, 150, 98, 34, gr); leaf(8, 150, 80, 20, ye, 0.3927); disc(158, red); leaf(16, 92, 62, 13, wh); disc(100, gr); leaf(8, 34, 62, 22, ye); leaf(8, 34, 48, 14, red, 0.3927); disc(38, red); disc(17, ye);
      for (let i = 0; i < 16; i++) { g.beginPath(); g.arc(Math.cos(i * 0.3927 + 0.196) * 200, Math.sin(i * 0.3927 + 0.196) * 200, 9, 0, 7); g.fillStyle = red; g.fill(); }
      g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 5200; i++) { g.fillStyle = 'rgba(0,0,0,' + (0.25 + rnd() * 0.6) + ')'; g.fillRect((rnd() - 0.5) * w, (rnd() - 0.5) * w, 2 + rnd() * 6, 1 + rnd() * 4); }
    });
    lay([[-129.7, -56.3], [-124.9, -56.3], [-124.9, -51.5], [-129.7, -51.5]], 0.11, new T.MeshLambertMaterial({ map: alp, transparent: true, opacity: 0.72, depthWrite: false }), 6, true);
    // plank benches in a square under the trees, on short stakes, with a mossy concrete block at the corner
    const wd = [col('#7d6248'), col('#8a6d50'), col('#6f5640')], q = [[-133.4, -45.1], [-134.5, -41.5], [-138.9, -41.2], [-137.9, -45.4]];
    q.forEach((a, i) => { const b = q[(i + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l, s0 = 0.45, s1 = l - 0.45, n = 3; const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, z = H(mx, my); boxOn(det, mx, my, ux, uy, (s1 - s0) / 2, 0.15, z + 0.42, z + 0.48, wd[i % 3]); for (let k = 0; k < n; k++) { const t = s0 + 0.25 + (s1 - s0 - 0.5) * k / (n - 1), x = a[0] + ux * t, y = a[1] + uy * t; boxOn(det, x, y, ux, uy, 0.06, 0.07, z - 0.4, z + 0.42, wd[(i + k) % 3]); posts.push([x, y, 0.4]); } });
    { const x = -133.9, y = -46.2, z = H(x, y); boxOn(det, x, y, 0.96, 0.28, 0.3, 0.3, z - 0.3, z + 0.72, col('#77765a')); boxOn(det, x, y, 0.96, 0.28, 0.31, 0.31, z + 0.6, z + 0.74, col('#5f6b43')); posts.push([x, y, 0.5]); }
    { const x = -129.6, y = -38.4, z = H(x, y); boxOn(det, x, y, 0.8, 0.6, 0.16, 0.13, z - 0.2, z + 0.42, col('#9a948a')); }
    // long concrete benches between the trees on the lake side
    for (const x of [-99.4, -102.8, -106.2, -109.6, -113]) { const y = -63.6, z = H(x, y), c = col('#aaa598'); boxOn(det, x, y, 1, 0, 1.2, 0.22, z + 0.38, z + 0.47, c); for (const o of [-0.8, 0.8]) boxOn(det, x + o, y, 1, 0, 0.1, 0.18, z - 0.4, z + 0.38, c); posts.push([x - 0.7, y, 0.5], [x + 0.7, y, 0.5]); }
    // forecourt between the lake, the auditorium and the steps of the Shaheed Minar
    const con = o => new T.MeshLambertMaterial({ map: conc, ...o });
    lay(soft([[-119.4, -121], [-115.2, -119], [-114, -126.4], [-108, -127.6], [-100, -127], [-100, -139.5], [-106, -140.5], [-112.4, -139.8], [-112.9, -135.6], [-120.6, -135.6], [-119.4, -131]]), 0.085, con(), 4);
    // ---------- the Shah Madani corner
    {
      const J = W.mj, sand = o => new T.MeshLambertMaterial({ map: soil, ...o }), mainp = (() => { const [a, b] = D.roads.filter(r => r.main); return a.p[a.p.length - 1][0] === b.p[0][0] ? [...a.p, ...b.p.slice(1)] : [...b.p, ...a.p.slice(1)]; })();
      // dusty shoulders, then the dark tarred main road with its worn white lines
      ribbon([{ p: mainp, w: 16 }], 0, 0.035, sand({ color: '#efe6d2' }), 1);
      const tar = tex(256, 256, (g, w, h) => { g.fillStyle = '#6f6c68'; g.fillRect(0, 0, w, h); speck(g, w, h, 6000, ['#67645f', '#7a7772', '#74706a', '#625f5b'], 3); g.fillStyle = 'rgba(160,140,112,.35)'; g.fillRect(0, 0, 12, h); g.fillRect(w - 12, 0, 12, h); g.fillStyle = 'rgba(232,230,222,.75)'; g.fillRect(w / 2 - 2, 0, 4, h * 0.42); }); tar.repeat.set(1, 0.33);
      ribbon([{ p: mainp, w: 8.5 }], 0, 0.1, new T.MeshLambertMaterial({ map: tar }), 5);
      lay(soft([J(-1, -10), J(14, -16), J(27, -14), J(24, -6), J(60, -4.4), J(92, -4.6), J(92, 8.6), J(60, 9.2), J(40, 9.4), J(39, 15), J(28, 14), J(26, 10.6), J(12, 10.6), J(2, 16), J(-4, 6)], 0.1), 0.05, sand({ color: '#f3e9d6' }), 2);
      lay(soft([J(3, -3), J(20, 0.6), J(33, 0.4), J(33, 8), J(38, 8.4), J(37.4, 14.2), J(29.8, 14.2), J(28.6, 8.4), J(16, 7), J(2, 9), J(-2, 3)]), 0.09, con({ color: '#e9dfcd' }), 4);
      // the prayer ground under reddish trees, and the college field across the main road
      const E0 = [-223.6, -971.8], idg = W.idg = [J(28, -5.6), J(95, -5.6), [-172, -940], [-160, -975], [-172, -1006], E0];
      lay(idg, 0.05, sand({ color: '#d8b49c' }), 2, false, 4); const field = W.field = [[-268, -966], [-284, -941], [-298, -919], [-313, -898], [-326, -883], [-345, -871], [-372, -866], [-440, -868], [-430, -960], [-400, -1030], [-330, -1034], [-310, -1000], [-286, -985]]; lay(soft(field), 0.05, sand({ color: '#fff6dc' }), 2, false, 6);
      // corner house of the eidgah: eight sides of pale blue tiles with white pointed arches, battlements, small minarets, green dome and crescent
      const X = -226.4, Y = -965.6, Z = H(X, Y), R = 4.1, h = 4.4, wh = col('#e9e8e2'), gl = new T.MeshLambertMaterial({ color: '#2e6b4c' }), wm = new T.MeshLambertMaterial({ color: '#dfe0dc' }), put = (g, m, x, y, e) => { const o = new T.Mesh(g, m); o.position.set(x, e, -y); o.castShadow = o.receiveShadow = true; scene.add(o); };
      const tile = name => tex(512, 660, (g, w, hh) => { g.fillStyle = '#8b9cc6'; g.fillRect(0, 0, w, hh); for (let i = 0; i < 420; i++) { g.fillStyle = ['#94a5cd', '#8193bf', '#9dacd0', '#8798c4'][(i * 7 + ((i / 20) | 0) * 3 + (i * i % 11)) % 4]; g.fillRect((i % 20) * 25.6, ((i / 20) | 0) * 32, 25, 31); } const arch = (k, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(96 + k, hh); g.lineTo(96 + k, 270 + k * 0.6); g.lineTo(150 + k * 0.7, 215 + k); g.lineTo(150 + k * 0.7, 190 + k); g.lineTo(w / 2, 120 + k * 1.4); g.lineTo(362 - k * 0.7, 190 + k); g.lineTo(362 - k * 0.7, 215 + k); g.lineTo(416 - k, 270 + k * 0.6); g.lineTo(416 - k, hh); g.fill(); }; arch(0, '#f1f0ea'); arch(34, '#7687b4'); g.save(); g.clip(); g.restore(); for (let i = 0; i < 60; i++) { g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(140 + (i % 9) * 26, 330 + ((i / 9) | 0) * 46, 24, 44); } g.fillStyle = '#5b6b98'; g.fillRect(0, hh - 26, w, 26); g.fillStyle = '#f1f0ea'; g.fillRect(0, 0, w, 40); if (name) { g.fillStyle = '#f7f6f0'; g.fillRect(150, 300, 212, 66); g.strokeStyle = '#8a8f9c'; g.lineWidth = 3; g.strokeRect(150, 300, 212, 66); g.fillStyle = '#1b1e28'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 40px Roboto,"Noto Sans Bengali",Arial,sans-serif'; g.fillText('শাহ্ মদনী ঈদগাহ', w / 2, 336, 196); } });
      const plainT = new T.MeshLambertMaterial({ map: tile(false) }), nameT = new T.MeshLambertMaterial({ map: tile(true) }), S = 2 * R * Math.tan(Math.PI / 8);
      for (let k = 0; k < 8; k++) {
        const a = Math.PI + 0.17 + k * Math.PI / 4, nx = Math.cos(a), ny = Math.sin(a), m = new T.Mesh(new T.PlaneGeometry(S, h), k === 0 || k === 7 ? nameT : plainT); m.position.set(X + nx * R, Z + h / 2, -(Y + ny * R)); m.rotation.y = Math.atan2(nx, -ny); m.castShadow = m.receiveShadow = true; scene.add(m);
        boxOn(det, X + nx * R, Y + ny * R, -ny, nx, S / 2 + 0.1, 0.12, Z + h, Z + h + 0.22, wh); for (let i = 0; i < 5; i++) { const o = (i - 2) * S / 5; boxOn(det, X + nx * R - ny * o, Y + ny * R + nx * o, -ny, nx, S / 11, 0.08, Z + h + 0.2, Z + h + 0.55, wh); boxOn(det, X + nx * R - ny * o, Y + ny * R + nx * o, -ny, nx, S / 22, 0.08, Z + h + 0.55, Z + h + 0.78, wh); }
        const b = a + Math.PI / 8, q = R / Math.cos(Math.PI / 8), cx = X + Math.cos(b) * q, cy = Y + Math.sin(b) * q; put(new T.CylinderGeometry(0.2, 0.24, h + 1.1, 8), wm, cx, cy, Z + h / 2 + 0.55); put(new T.LatheGeometry([[0.2, 0], [0.34, 0.12], [0.36, 0.3], [0.26, 0.5], [0.1, 0.72], [0.04, 1.05], [0, 1.1]].map(v => new T.Vector2(...v)), 10), wm, cx, cy, Z + h + 1.1);
      }
      put(new T.CylinderGeometry(R, R, 0.1, 8), wm, X, Y, Z + h + 0.1); put(new T.CylinderGeometry(2.2, 2.3, 0.7, 24), wm, X, Y, Z + h + 0.45); put(new T.SphereGeometry(2.2, 24, 14, 0, 6.3, 0, 1.6).scale(1, 0.95, 1), gl, X, Y, Z + h + 0.75); put(new T.LatheGeometry([[0.5, 0], [0.42, 0.2], [0.14, 0.45], [0.2, 0.65], [0.08, 0.85], [0.03, 1.5], [0, 1.55]].map(v => new T.Vector2(...v)), 10), gl, X, Y, Z + h + 2.8);
      put(new T.TorusGeometry(0.2, 0.035, 6, 14, 4.4).rotateZ(-0.6 + Math.PI / 2), gl, X, Y, Z + h + 4.5); for (const r of [0, 2, 3.6]) for (let i = 0; i < 8; i++) posts.push([X + Math.cos(i * 0.785) * r, Y + Math.sin(i * 0.785) * r, 0.9]);
      // low wall of pointed arches with green panels between brick-red posts, and small domed gateways
      const pan = tex(256, 192, (g, w, hh) => { g.clearRect(0, 0, w, hh); const f = (k, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(k, hh); g.lineTo(k, 88 + k * 0.5); g.lineTo(70 + k * 0.4, 44 + k); g.lineTo(w / 2, 6 + k * 1.2); g.lineTo(w - 70 - k * 0.4, 44 + k); g.lineTo(w - k, 88 + k * 0.5); g.lineTo(w - k, hh); g.fill(); }; f(0, '#a8523f'); f(9, '#eceae0'); f(34, '#3f6b45'); g.fillStyle = '#d9d6c8'; g.fillRect(0, hh - 22, w, 22); g.fillStyle = 'rgba(20,40,25,.35)'; for (let i = 0; i < 9; i++) g.fillRect(50 + i * 18, 76, 4, 92); }), pm = new T.MeshLambertMaterial({ map: pan, alphaTest: 0.5, side: T.DoubleSide }), brick = col('#a8523f'), cream = col('#e3d9c4');
      const arcade = (A, B, gates) => { const l = Math.hypot(B[0] - A[0], B[1] - A[1]), ux = (B[0] - A[0]) / l, uy = (B[1] - A[1]) / l, P = [], Q = [], U = [], open = s => gates.some(q => Math.abs(q - s) < 1.7), at = s => [A[0] + ux * s, A[1] + uy * s], n = Math.round(l / 2.1), w = l / n;
        for (let i = 0; i < n; i++) { const s0 = i * w, s1 = s0 + w, a = at(s0), b = at(s1), za = H(...a), zb = H(...b), up = 1.5; const [px, py] = a; boxOn(det, px, py, ux, uy, 0.13, 0.13, za - 0.4, za + 1.28, brick); boxOn(det, px, py, ux, uy, 0.07, 0.07, za + 1.28, za + 1.5, brick); if (open((s0 + s1) / 2)) continue;
          for (const o of [-0.05, 0.05]) { const f = q => [q[0] - uy * o, q[1] + ux * o], c = f(a), d = f(b); for (const [q, e, u, v] of [[c, za, 0, 0], [d, zb, 1, 0], [d, zb + up, 1, 1], [c, za, 0, 0], [d, zb + up, 1, 1], [c, za + up, 0, 1]]) { P.push(q[0], e, -q[1]); U.push(u, v); Q.push(uy, 0, ux); } } for (let k = 0; k < w; k += 0.7) posts.push([...at(s0 + k), 0.5]); }
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(Q, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); const m = new T.Mesh(g, pm); m.castShadow = m.receiveShadow = true; scene.add(m);
        const cm = new T.MeshLambertMaterial({ color: '#e3d9c4' }); gates.forEach(s => { const [x, y] = at(s), z = H(x, y), sh = new T.Shape([[-1.9, 0], [-1.9, 2.9], [1.9, 2.9], [1.9, 0], [1.05, 0], [1.05, 1.6], [0.7, 2.1], [0, 2.5], [-0.7, 2.1], [-1.05, 1.6], [-1.05, 0]].map(v => new T.Vector2(...v))), o = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: 1.5, bevelEnabled: false }).translate(0, 0, -0.75), cm); o.position.set(x, z - 0.1, -y); o.rotation.y = Math.atan2(uy, ux); o.castShadow = o.receiveShadow = true; scene.add(o);
          boxOn(det, x, y, ux, uy, 2.05, 0.9, z + 2.8, z + 3, cream); put(new T.SphereGeometry(0.95, 18, 10, 0, 6.3, 0, 1.75), gl, x, y, z + 3.25); put(new T.ConeGeometry(0.07, 0.7, 6), gl, x, y, z + 4.5); for (const e of [-1.5, 1.5]) { put(new T.SphereGeometry(0.36, 12, 8, 0, 6.3, 0, 1.75), gl, x + ux * e, y + uy * e, z + 3.1); posts.push([x + ux * e, y + uy * e, 0.6]); } }); };
      arcade(E0, [-172, -1006], [21, 36]); arcade(J(28, -5.6), J(95, -5.6), [34]);
      // three direction boards on the grass verge
      const face = (P, Q, top, low, f, back) => { const l = Math.hypot(Q[0] - P[0], Q[1] - P[1]), ux = (Q[0] - P[0]) / l, uy = (Q[1] - P[1]) / l, x = (P[0] + Q[0]) / 2, y = (P[1] + Q[1]) / 2, z = H(x, y), nx = uy, ny = -ux, st = col('#4a3f38'); for (const q of [P, Q]) { boxOn(det, q[0], q[1], ux, uy, 0.035, 0.035, z - 0.4, z + top, st); posts.push([q[0], q[1], 0.5]); } boxOn(det, x, y, ux, uy, l / 2 + 0.06, 0.02, z + low, z + top, col(back)); board(x + nx * 0.03, y + ny * 0.03, z + (top + low) / 2, nx, ny, l + 0.06, top - low - 0.04, f, 768); };
      const T1 = (g, t, x, y, k, c, w) => { g.fillStyle = c; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 ' + k + 'px Roboto,"Noto Sans Bengali",Arial,sans-serif'; g.fillText(t, x, y, w); }, arrow = (g, x, y, l, k, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x, y); g.lineTo(x + k * 2, y - k); g.lineTo(x + k * 2, y - k * 0.35); g.lineTo(x + l, y - k * 0.35); g.lineTo(x + l, y + k * 0.35); g.lineTo(x + k * 2, y + k * 0.35); g.lineTo(x + k * 2, y + k); g.fill(); };
      face([-229.9, -959.7], [-231, -962.1], 2.3, 0.75, (g, w, h) => { g.fillStyle = '#1f2468'; g.fillRect(0, 0, w, h); g.strokeStyle = '#3f8f4a'; g.lineWidth = 7; g.beginPath(); g.arc(w / 2, h * 0.17, h * 0.115, 0, 7); g.fillStyle = '#e8eee4'; g.fill(); g.stroke(); g.fillStyle = '#3f8f4a'; g.beginPath(); g.arc(w / 2, h * 0.17, h * 0.05, 0, 7); g.fill(); T1(g, 'সিলেট কৃষি বিশ্ববিদ্যালয়', w / 2, h * 0.45, h * 0.2, '#f4f4f2', w * 0.94); T1(g, 'SYLHET AGRICULTURAL UNIVERSITY', w / 2, h * 0.68, h * 0.12, '#f4f4f2', w * 0.94); arrow(g, w * 0.1, h * 0.87, w * 0.8, h * 0.055, '#f0d334'); }, '#1f2468');
      face([-227, -956.9], [-228.3, -959.2], 2.05, 0.7, (g, w, h) => { g.fillStyle = '#1f7fd0'; g.fillRect(0, 0, w, h); g.fillStyle = '#c23b2e'; g.beginPath(); g.arc(w / 2, h * 0.14, h * 0.1, 0, 7); g.fill(); T1(g, 'গণপ্রজাতন্ত্রী বাংলাদেশ সরকার', w / 2, h * 0.31, h * 0.085, '#fff', w * 0.6); T1(g, 'সিলেট ইঞ্জিনিয়ারিং কলেজ', w / 2, h * 0.5, h * 0.19, '#fff', w * 0.94); T1(g, 'SYLHET ENGINEERING COLLEGE', w / 2, h * 0.69, h * 0.115, '#fff', w * 0.92); arrow(g, w * 0.2, h * 0.88, w * 0.16, h * 0.05, '#fff'); T1(g, 'টিলাগড়, সিলেট', w * 0.55, h * 0.88, h * 0.09, '#fff'); }, '#1f7fd0');
      face([-223.3, -954.3], [-224.6, -956.6], 2, 0.8, (g, w, h) => { g.fillStyle = '#2f5a3c'; g.fillRect(0, 0, w, h); T1(g, 'বন্যপ্রাণী সংরক্ষণ কেন্দ্র', w / 2, h * 0.28, h * 0.24, '#f0f0e6', w * 0.95); T1(g, 'টিলাগড় ইকোপার্ক', w / 2, h * 0.58, h * 0.18, '#e4e6d6', w * 0.8); arrow(g, w * 0.18, h * 0.84, w * 0.64, h * 0.06, '#d9dcc8'); }, '#2f5a3c');
      // gate of girls' hostel 2 of MC College with its guard house
      {
        const gx = -227.8, gy = -937.2, ux = 0.83, uy = 0.558, nx = uy, ny = -ux, z = H(gx, gy), at = (s, o = 0) => [gx + ux * s + nx * o, gy + uy * s + ny * o], bl = col('#2f7ab8'), dk = col('#1f4f80'), pw = col('#d8d3c8');
        for (const s of [-3.3, 3.3]) { boxOn(det, ...at(s), ux, uy, 0.27, 0.27, z - 0.5, z + 4.1, pw); posts.push([...at(s), 0.6]); } for (const s of [-4.9, 4.9]) boxOn(det, ...at(s), ux, uy, 0.18, 0.18, z - 0.5, z + 2, pw);
        const leaf = (a, b, t) => { const m = (a + b) / 2, h2 = (b - a) / 2; boxOn(det, ...at(m), ux, uy, h2, 0.02, z + 0.45, z + t, bl); for (let s = a; s <= b; s += 0.16) boxOn(det, ...at(s), ux, uy, 0.012, 0.03, z + 0.08, z + t + 0.2, dk); for (const e of [0.12, 1.2, t]) boxOn(det, ...at(m), ux, uy, h2, 0.04, z + e, z + e + 0.06, dk); const o = Math.max(1, Math.round((b - a) / 1.45)), q = (b - a) / o; for (let i = 0; i < o; i++) for (const d of [-1, 1]) for (let k = 0; k < 10; k++) { const v = (k + 0.5) / 10; boxOn(det, ...at(a + q * (i + (d > 0 ? v : 1 - v))), ux, uy, q / 20 + 0.02, 0.035, z + 0.5 + v * (t - 0.6), z + 0.62 + v * (t - 0.6), dk); } };
        leaf(-3, -0.05, 2.1); leaf(0.05, 3, 2.1); leaf(-4.7, -3.6, 1.9); leaf(3.6, 4.7, 1.9); for (let s = -5; s <= 5; s += 0.7) posts.push([...at(s), 0.6]);
        boxOn(det, ...at(0), ux, uy, 3.65, 0.16, z + 3.75, z + 5.05, col('#1c62b0')); for (const d of [1, -1]) board(...at(0, d * 0.18), z + 4.4, nx * d, ny * d, 7.2, 1.2, (g, w, h) => { g.fillStyle = '#1c62b0'; g.fillRect(0, 0, w, h); g.fillStyle = '#e8e4c8'; g.beginPath(); g.moveTo(w * 0.17, h * 0.2); g.lineTo(w * 0.24, h * 0.8); g.lineTo(w * 0.1, h * 0.8); g.fill(); T1(g, 'ছাত্রী হোস্টেল-২', w * 0.6, h * 0.36, h * 0.46, '#fff', w * 0.6); T1(g, 'মুরারিচাঁদ কলেজ, সিলেট', w * 0.6, h * 0.78, h * 0.24, '#f0d060', w * 0.6); }, 1024);
        const [hx, hy] = J(25.4, 12.6), zz = H(hx, hy); boxOn(det, hx, hy, ux, uy, 2.4, 1.8, zz - 0.5, zz + 3, col('#cfc4b4')); boxOn(det, hx, hy, ux, uy, 2.75, 2.15, zz + 3, zz + 3.22, col('#8f3a30')); boxOn(det, hx, hy, ux, uy, 2.42, 1.82, zz - 0.5, zz + 0.9, col('#c9a89c')); boxOn(det, hx + nx * 1.8, hy + ny * 1.8, ux, uy, 0.75, 0.04, zz + 1, zz + 2.2, col('#3b3430')); boxOn(det, hx + nx * 1.95, hy + ny * 1.95, ux, uy, 1, 0.25, zz + 2.3, zz + 2.4, col('#8f3a30'));
        for (const a of [-1.6, -0.5, 0.6, 1.6]) for (const b of [-1.1, 0, 1.1]) posts.push([hx + ux * a + nx * b, hy + uy * a + ny * b, 0.8]);
      }
      // low mossy wall along the college field, and the blue and white water tank far behind it
      for (const [a, b] of field.slice(0, 7).map((q, i) => [q, field[i + 1]]).slice(0, 6)) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(l / 3), ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l; for (let i = 0; i < n; i++) { const s = (i + 0.5) * l / n, x = a[0] + ux * s, y = a[1] + uy * s, z = H(x, y); boxOn(det, x, y, ux, uy, l / n / 2, 0.08, z - 0.5, z + 0.95, col(i % 4 === 1 ? '#5f7a62' : i % 4 === 3 ? '#b5b0a2' : '#8f8a7c')); boxOn(det, x - ux * l / n / 2, y - uy * l / n / 2, ux, uy, 0.12, 0.12, z - 0.5, z + 1.1, col('#a09b8d')); for (const k of [-1, 0, 1]) posts.push([x + ux * k, y + uy * k, 0.5]); } }
      { const x = -431, y = -901, z = H(x, y), bm = new T.MeshLambertMaterial({ color: '#3f7fc4' }); for (let k = 0; k < 8; k++) boxOn(det, x + Math.cos(k * 0.785) * 2.6, y + Math.sin(k * 0.785) * 2.6, 1, 0, 0.3, 0.3, z - 1, z + 14, wh); put(new T.CylinderGeometry(3.7, 3, 1.4, 24), wm, x, y, z + 14.4); put(new T.CylinderGeometry(3.7, 3.7, 3.4, 24), bm, x, y, z + 16.8); put(new T.CylinderGeometry(3.75, 3.75, 0.7, 24), wm, x, y, z + 18.6); }
      // tall concrete poles and their many wires
      const pole = new T.MeshLambertMaterial({ color: '#9b958a' }), iron = col('#3f3d3a'), W1 = [], P9 = [[[-306, -881], [-283, -911.5], [-256.6, -950], [-232.4, -968.4], [-200.6, -992.4], [-168, -1014]], [[-232.4, -968.4], [-213, -947.6], [-190, -930.4], [-163.6, -912.6]], [J(37.5, 8.8), J(64, 8.7), J(92, 7.2)], [[-271.6, -955.6], [-256.6, -950]], [[-271.6, -955.6], [-291, -926], [-312, -893.5]]], done = new Set();
      P9.forEach(l => l.forEach((q, i) => {
        const a = l[Math.max(0, i - 1)], b = l[Math.min(l.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = -(b[1] - a[1]) / d, uy = (b[0] - a[0]) / d, z = H(q[0], q[1]);
        if (!done.has(q + '')) { done.add(q + ''); put(new T.CylinderGeometry(0.12, 0.2, 10, 8), pole, q[0], q[1], z + 4.8); posts.push([q[0], q[1], 0.5]); for (const [e, w] of [[9.3, 1.05], [8.5, 0.9]]) { boxOn(det, q[0], q[1], ux, uy, w, 0.05, z + e, z + e + 0.1, iron); for (const s of [-w + 0.08, 0, w - 0.08]) boxOn(det, q[0] + ux * s, q[1] + uy * s, 1, 0, 0.05, 0.05, z + e + 0.1, z + e + 0.32, iron); } }
        if (!i) return; const o = l[i - 1], zo = H(o[0], o[1]), L = Math.hypot(q[0] - o[0], q[1] - o[1]); for (const [e, s] of [[9.65, -0.95], [9.65, 0], [9.65, 0.95], [8.85, -0.8], [8.85, 0.8], [6.6, 0.12], [6.3, -0.12], [6, 0.1]]) { const at = t => [o[0] + (q[0] - o[0]) * t + ux * s, zo + (z - zo) * t + e - 4 * t * (1 - t) * L * 0.022, -(o[1] + (q[1] - o[1]) * t + uy * s)]; for (let k = 0; k < 10; k++) W1.push(...at(k / 10), ...at((k + 1) / 10)); }
      }));
      { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(W1, 3)); scene.add(new T.LineSegments(g, new T.LineBasicMaterial({ color: '#2a2a2c' }))); }
    }
    seed = keep;
    // brick-red end panel and blue name band of the veterinary faculty, on the side facing this corner
    { const ux = -0.966, uy = -0.256, nx = -0.256, ny = 0.966, X = -133.3, Y = -74.6, z = H(X, Y); boxOn(det, X + ux * 2 + nx * 0.1, Y + uy * 2 + ny * 0.1, ux, uy, 2, 0.12, z + 0.5, z + 16, col('#a4503a'));
      board(X + ux * 4.6 + nx * 0.3, Y + uy * 4.6 + ny * 0.3, z + 14.6, nx, ny, 6.6, 0.75, (g, w, h) => { g.fillStyle = '#2b2f8f'; g.fillRect(0, 0, w, h); g.fillStyle = '#f2c94c'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '600 ' + h * 0.42 + 'px Arial, sans-serif'; g.fillText('Faculty of Veterinary, Animal and Biomedical Sciences', w / 2, h / 2, w * 0.95); }); }
    // low stake fence round the lawn in front of the veterinary building
    const F = [[-126.6, -84], [-127.2, -75], [-128.6, -68], [-131.4, -63.6], [-136, -61], [-146.5, -59.6]], stake = col('#8c7a5e'); W.fence = F;
    F.slice(1).forEach((b, i) => { const a = F[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l, n = Math.ceil(l / 1.8); for (let k = 0; k < n; k++) { const t = l * k / n, t2 = l * (k + 1) / n, x = a[0] + ux * t, y = a[1] + uy * t, z = H(x, y); boxOn(det, x, y, ux, uy, 0.045, 0.045, z - 0.3, z + 0.95, stake); for (const e of [0.4, 0.78]) boxOn(det, a[0] + ux * (t + t2) / 2, a[1] + uy * (t + t2) / 2, ux, uy, (t2 - t) / 2, 0.018, z + e, z + e + 0.04, stake); posts.push([x, y, 0.5], [a[0] + ux * (t + t2) / 2, a[1] + uy * (t + t2) / 2, 0.5]); } });
  }
  mesh(det, plain);
  for (const [id, b] of cells) if (b.p.length) mesh(b, mm[id.split('|')[0]] || plain);

  // ---------- playground
  {
    let cx = 0, cy = 0; D.pitch.forEach(a => { cx += a[0] / D.pitch.length; cy += a[1] / D.pitch.length; });
    W.goal = { x: cx + 27, y: cy, hw: 2.6, h: 2.1 }; W.goal2 = { x: cx - 27, y: cy }; // the two goals, both used for penalties
    const gp = new T.MeshLambertMaterial({ color: '#fbfbf7' }); for (const s of [-1, 1]) { const x = cx + s * 27, z = H(x, cy), post = (l, t, h, r) => { const o = new T.Mesh(new T.CylinderGeometry(0.07, 0.07, l, 14), gp); o.position.set(x, h, -(cy + t)); o.rotation.x = r; o.castShadow = true; scene.add(o); }; for (const t of [-2.63, 2.63]) post(2.5, t, z + 0.92, 0); post(5.4, 0, z + 2.17, Math.PI / 2); }
    W.places.push({ name: 'কেন্দ্রীয় খেলার মাঠ', x: cx, y: cy, top: H(cx, cy) + 4, k: 'open', node: nearRoad(cx, cy) });
    const lx = -62, ly = -72, lake = D.ponds.find(q => inside(q.p, lx, ly));
    W.places.push({ name: 'লেক', x: lx, y: ly, top: lake.l + 3, k: 'open', node: nearRoad(lx, ly) });
  }

  // ---------- instanced props
  const inst = (geo, mat, list, shadow = true) => {
    const by = new Map(); list.forEach(t => { const k = Math.floor(t.x / 220) + '|' + Math.floor(t.y / 220); by.has(k) ? by.get(k).push(t) : by.set(k, [t]); });
    for (const l of by.values()) instOne(geo, mat, l, shadow);
  };
  const instOne = (geo, mat, list, shadow) => {
    const m = new T.InstancedMesh(geo, mat, list.length), o = new T.Object3D();
    list.forEach((t, i) => { o.position.set(t.x, t.z, -t.y); o.rotation.set(t.rx || 0, t.r || 0, 0); o.scale.set(t.s * (t.w || 1), t.s, t.s * (t.w || 1)); o.updateMatrix(); m.setMatrixAt(i, o.matrix); if (t.c) m.setColorAt(i, t.c); });
    m.castShadow = shadow; m.receiveShadow = true; m.computeBoundingSphere(); scene.add(m); return m;
  };
  inst(new T.CylinderGeometry(0.75, 0.75, 1.5, 12).translate(0, 0.95, 0), new T.MeshLambertMaterial({ color: '#23262a' }), tank.map(t => ({ x: t[0], z: t[1], y: t[2], s: 1 })));
  const round = [], palm = [], bush = [], fod = ['#7fae3f', '#8fba4a', '#6f9f38', '#9cc255'].map(col), green = ['#3f7d35', '#578f38', '#2f6b33', '#6c9f3c', '#477f2c'].map(col);
  // trunks and low crowns are solid; W.crown lets the camera stay out of the leaves
  const solid = W.solid = (x, y, r) => { for (let j = Math.floor(y - r); j <= y + r; j++) for (let i = Math.floor(x - r); i <= x + r; i++) if (Math.hypot(i + 0.5 - x, j + 0.5 - y) <= Math.max(r, 0.71)) { const a = i - D.x0, b = Math.floor(mh - (j + 0.5 - D.y0)); if (a > 0 && b > 0 && a < mw && b < mh) mask[b * mw + a] |= 1; } };
  // the mask before trees and posts are marked in it, for the grass
  const bare = mask.slice(); posts.forEach(p => W.solid(...p));
  const free = (x, y, r) => { if (clear.some(c => Math.hypot(x - c[0], y - c[1]) < c[2])) return false; for (const [a, b] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) if (M(x + a, y + b)) return false; return true; };
  for (let i = 0; i < 26000 && round.length < 3000; i++) {
    const x = D.x0 + rnd() * mw, y = D.y0 + rnd() * mh, u = inside(D.uni, x, y), z = H(x, y), pk = inside(D.park, x, y);
    if (!free(x, y, 2.5) || rnd() > (pk ? 0.8 : tila(x, y) ? 0.1 : u ? (y > 200 ? 0.12 : 0.35 + z / 14) : z > 8 ? 0.32 : 0.1)) continue;
    const core = u && !pk && z < 9, t = { x, y, z: z - 0.2, s: core ? 0.42 + rnd() * 0.3 : 0.75 + rnd() * 0.75, w: 0.85 + rnd() * 0.3, r: rnd() * 6, c: green[(rnd() * 5) | 0] };
    if (pk) t.s *= 1.35;
    if (!free(x, y, 2.7 * t.s * t.w + 0.3)) continue; // no crown hangs over a road, wall or roof
    (rnd() < (pk ? 0.03 : 0.2) ? palm : round).push(t);
  }
  // the row of small pointed trees on the south edge of the main road, spaced as in the satellite image
  const SL = D.roads.find(r => r.n.includes('দক্ষিণ')).p, onS = x => { for (let i = 0; i < SL.length - 1; i++) { const a = SL[i], b = SL[i + 1]; if ((x - a[0]) * (x - b[0]) <= 0) return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); } return 0; };
  const cone = []; for (let x = -57; x < 14; x += 3.1) { const y = onS(x) - 3.7; if (!(M(x, y) & 1) && !(M(x, y - 1.6) & 2)) cone.push({ x, y, z: H(x, y), s: 0.85 + rnd() * 0.25, r: rnd() * 6, c: green[(rnd() * 3) | 0] }); }
  // trees lining the lane inside gate 2
  { const t = W.gate2, ux = Math.cos(t.a), uy = Math.sin(t.a); for (let d = 6; d < 50; d += 5) for (const s of [-1, 1]) for (let o = 3.6; o < 6; o += 0.4) { const x = t.x + ux * d - uy * s * o, y = t.y + uy * d + ux * s * o; if (free(x, y, 0.7)) { round.push({ x, y, z: H(x, y) - 0.2, s: 0.5 + rnd() * 0.12, w: 0.9, r: rnd() * 6, c: green[(rnd() * 5) | 0] }); break; } } }
  D.trow.forEach(([x, y]) => round.push({ x, y, z: H(x, y) - 0.2, s: 0.5 + rnd() * 0.14, w: 0.8, r: rnd() * 6, c: green[(rnd() * 5) | 0] }));
  for (let i = 0; i < 5000 && bush.length < 900; i++) { const x = -160 + rnd() * 390, y = -515 + rnd() * 900; if (inside(D.uni, x, y) && free(x, y, 0.8)) bush.push({ x, y, z: H(x, y), s: 0.35 + rnd() * 0.6, r: rnd() * 6, w: 1.2, c: green[(rnd() * 5) | 0] }); }
  // big trees between the main road and the lake; smaller plants give way to them and to the water tower
  {
    // [x, y, height, crown radius, lean, kind]; kind 1 is the broad-leaved one, 0 the darker one
    var grand = [[-131.7, -43.3, 9.5, 4.3, 0.5, 1], [-132, -47.5, 7.5, 2.5, 0.9, 0], [-137.4, -40, 8.8, 3.4, -0.8, 1], [-143.6, -41.4, 12, 5.2, 0.2, 0], [-145.6, -45.2, 10, 3.8, -0.5, 1], [-147.4, -42, 10.5, 3.9, 0.4, 0], [-131, -39.6, 8, 2.8, 0.6, 1], [-141.6, -35.4, 11, 4.4, 0.4, 0], [-147.4, -33.4, 11, 4.6, -0.4, 0], [-135, -20.5, 11, 4.4, 0.7, 0],
      [-119.8, -66.8, 11, 3.8, 0.2, 0], [-117.4, -63.8, 10, 3.4, -0.6, 0], [-112.9, -61.8, 11, 4.2, 0.5, 0], [-112.4, -67, 10.5, 3.8, -0.3, 0], [-107.8, -61, 11.5, 4, 0.4, 0], [-104.4, -61.2, 10.5, 3.8, -0.5, 0], [-100.8, -61, 11, 4, 0.4, 0], [-96, -61, 11, 4.2, 0.3, 0], [-90, -60.5, 11.5, 4.4, -0.3, 0], [-81.5, -60, 11, 4.3, 0.4, 0], [-103, -68.5, 11, 4.2, 0.3, 0], [-94.5, -68, 11, 4.2, -0.4, 0], [-86, -67, 11, 4.2, 0.3, 0], [-77.5, -66, 10.5, 4, 0.2, 0],
      // Madani: dark trees by the college field, the half-bare rain tree on its wall, reddish trees in rows on the prayer ground
      [-262.5, -968.5, 12, 4.6, 0.4, 0], [-266.5, -973.5, 12, 4.6, -0.4, 0], [-262, -977, 11, 4.4, 0.4, 0], [-271.5, -965.5, 11, 4.2, 0.3, 0], [-287, -940.5, 8.5, 5.4, 0.9, 1, 0.22],
      ...[[34, -9], [41, -8.6], [48.5, -9.2], [56, -8.8], [69, -9], [77, -8.6], [40, -15.5], [48, -16], [56.5, -15.4], [66, -16]].map(([t, c], i) => [...W.mj(t, c), 6 + (i * 7 % 5) * 0.35, 2.9 + (i % 3) * 0.3, i % 2 ? 0.4 : -0.3, 2]), [-214, -983, 6.6, 3, 0.3, 2], [-206.5, -987.5, 6.2, 2.8, -0.3, 2], [-196, -991.5, 6.8, 3.2, 0.3, 2], [-186.5, -994.5, 6.2, 2.9, 0.3, 2]];
    const lawn = [...W.fence, [-150, -62], [-150, -72], [-134, -74], [-130, -84]], off = l => { for (let i = l.length; i--;) { const { x, y } = l[i]; if (Math.hypot(x - TANK[0], y - TANK[1]) < 9 || inside(W.shade, x, y) || inside(lawn, x, y) || Math.hypot(x + 140, y + 42) < 13 || inside(W.idg, x, y) || inside(W.field, x, y) || (Math.hypot(x + 240, y + 958) < 26 && !(x < -240 && y > -950)) || (x > -122 && x < -94 && y > -145 && y < -117) || grand.some(b => Math.hypot(x - b[0], y - b[1]) < 5)) l.splice(i, 1); } };
    [round, palm, bush].forEach(off);
    // young trees on the veterinary lawn and the row of clipped pointed shrubs along its road side
    [[-134.2, -65.6, 0.62], [-134.8, -63.4, 0.72], [-139, -62.8, 0.5], [-146.4, -63.6, 0.55]].forEach(([x, y, s], i) => round.push({ x, y, z: H(x, y) - 0.2, s, w: 0.7, r: i * 2, c: green[1] }));
    // small trees on the grass slope between the Minar and its road
    [[-128.5, -148.5, 0.42], [-133, -157, 0.5], [-131, -166, 0.45], [-126, -156, 0.38], [-132.5, -176, 0.55]].forEach(([x, y, s], i) => round.push({ x, y, z: H(x, y) - 0.2, s, w: 0.8, r: i * 2, c: green[i % 3] }));
    for (let y = -67.5; y > -84; y -= 3.1) { const x = -130.6 + (y + 67.5) * -0.13; cone.push({ x, y, z: H(x, y), s: 0.72, r: y, c: green[0] }); }
  }
  // German grass (fodder) beside the road to Madani, in the light green tufted strip of the satellite image
  const gp = [[178, -664], [190, -668], [194, -690], [201, -714], [198, -738], [187, -748], [183.5, -742], [184.5, -727], [177.5, -700], [174, -682]], fodder = [];
  for (let y = -748; y < -664; y += 0.85) for (let x = 173; x < 202; x += 0.85) { const a = x + Math.sin(x * 7.1 + y * 3.3) * 0.35, b = y + Math.cos(x * 4.7 - y * 5.9) * 0.35; if (!inside(gp, a, b) || M(a, b) & 3) continue; const k = Math.abs(Math.sin(x * 12.9 + y * 78.2) * 43758.5) % 1; fodder.push({ x: a, y: b, z: H(a, b) - 0.05, s: 0.8 + k * 0.45, r: k * 6.3, c: fod[(k * 40 | 0) % 4] }); }
  for (const l of [round, palm, bush]) for (let i = l.length; i--;) if (inside(gp, l[i].x, l[i].y) || late.some(c => Math.hypot(l[i].x - c[0], l[i].y - c[1]) < c[2] + (l === round ? 1 : 0))) l.splice(i, 1);
  late.forEach(c => c[3] && solid(c[0], c[1], c[3]));
  // crowns that hang low block the walker too, tall ones only at the trunk
  W.crown = new Map(); const crown = (t, r, lo, hi) => { const k = Math.floor(t.x / 8) + '_' + Math.floor(t.y / 8); W.crown.has(k) || W.crown.set(k, []); W.crown.get(k).push([t.x, t.y, t.z + lo, t.z + hi, r]); };
  round.forEach(t => { const r = 2.6 * t.s * (t.w || 1); solid(t.x, t.y, 2.9 * t.s < 2.1 ? r * 0.8 : 0.5); crown(t, r + 0.3, 2.5 * t.s, 7.2 * t.s); });
  grand.forEach(([x, y, h, r]) => { solid(x, y, 0.5); crown({ x, y, z: H(x, y) }, r, h * 0.36, h); });
  palm.forEach(t => solid(t.x, t.y, 0.4)); cone.forEach(t => { solid(t.x, t.y, 0.6); crown(t, 0.9, 0, 3.4 * t.s); }); bush.forEach(t => solid(t.x, t.y, t.s));
  const lump = (r, d) => { const g = new T.IcosahedronGeometry(r, d), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), f = 1 + 0.14 * Math.sin(x * 2.1 + y) * Math.cos(z * 1.9 - y * 1.3); p.setXYZ(i, x * f, y * f * 0.82, z * f); } g.computeVertexNormals(); return g; };
  const join = gs => { const o = new T.BufferGeometry(), p = [], n = []; gs.forEach(g => { g = g.index ? g.toNonIndexed() : g; p.push(...g.attributes.position.array); n.push(...g.attributes.normal.array); }); o.setAttribute('position', new T.Float32BufferAttribute(p, 3)); o.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); return o; };
  const bark = new T.MeshLambertMaterial({ color: '#7a5a3c' }), leaf = new T.MeshLambertMaterial({ color: '#ffffff' }), leaf2 = new T.MeshLambertMaterial({ color: '#ffffff', side: T.DoubleSide });
  // the way from the July 36 gate to the Shaheed Minar gets its own leafy shapes and a grown ground, see verge.js
  const sand = COURTS.map(c => ({ p: dens(c.p, 1), r: c.w / 2 })), G0 = G1.at(0, 3), V = W.verge = makeVerge({ D, H, scene, inside, lump, paved, tint: W.tint, from: G0, to: [-111, -152], bare: (x, y) => { const i = Math.floor(x - D.x0), j = Math.floor(mh - (y - D.y0)); return i < 2 || j < 2 || i >= mw - 2 || j >= mh - 2 ? 1 : bare[j * mw + i]; },
    keep: (x, y) => { const a = (x + 108) * 0.255 - (y + 166) * 0.967, b = (x + 108) * 0.967 + (y + 166) * 0.255; if (a > -14 && a < 8 && Math.abs(b) < 6.2) return true; const t = Math.max(0, Math.min(1, (y + 153.4) / 17.4)); if (y > -156 && y < -133 && Math.abs(x - (-111.3 - 5.7 * t)) < 2.6) return true; return sand.some(c => c.p.some(q => Math.hypot(q[0] - x, q[1] - y) < c.r)) || posts.some(p => Math.abs(p[0] - x) < 1 && Math.hypot(p[0] - x, p[1] - y) < p[2] * 0.7) || clear.some((c, i) => Math.hypot(c[0] - x, c[1] - y) < c[2] * 0.85 && Math.hypot(c[0] + 109, c[1] + 160) > 4); } });
  const trunks = round.map(t => [t.x, t.y, 2.4 * t.s]).concat(grand.map(g => [g[0], g[1], g[3] * 0.8])); V.trees(V.split(round, 60));
  inst(new T.CylinderGeometry(0.16, 0.3, 3.6, 7).translate(0, 1.8, 0), bark, round.map(t => ({ ...t, c: null })));
  inst(join([lump(2.1, 1).translate(0, 5, 0), lump(1.5, 0).translate(1.3, 4.2, 0.6), lump(1.4, 0).translate(-1.2, 4.3, -0.7)]), leaf, round);
  inst(new T.CylinderGeometry(0.06, 0.09, 0.6, 6).translate(0, 0.3, 0), bark, cone.map(t => ({ ...t, c: null })));
  const spike = join([new T.ConeGeometry(0.75, 1.5, 9).translate(0, 1.15, 0), new T.ConeGeometry(0.6, 1.4, 9).translate(0, 1.95, 0), new T.ConeGeometry(0.4, 1.2, 9).translate(0, 2.75, 0)]); V.spires(V.split(cone, 60), spike); if (cone.length) inst(spike, leaf, cone);
  inst(new T.CylinderGeometry(0.1, 0.16, 7, 6).translate(0, 3.5, 0), new T.MeshLambertMaterial({ color: '#b3a68c' }), palm.map(t => ({ ...t, c: null, w: 1 })));
  const fr = []; for (let k = 0; k < 9; k++) { const g = new T.PlaneGeometry(0.55, 2.6, 1, 5), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = (p.getY(i) + 1.3) / 2.6; p.setXYZ(i, p.getX(i) * (1 - v * 0.7), 7 + Math.sin(v * 2.4) * 0.9 - v * v * 0.9, v * 2.2); } g.rotateY(k / 9 * 6.283); g.computeVertexNormals(); fr.push(g); }
  inst(join(fr), leaf2, palm);
  V.hedges(V.split(bush, 60), 1); inst(lump(1, 1).translate(0, 0.5, 0), leaf, bush, false);
  { // a tuft: long blades bending outwards
    const g = []; for (let k = 0; k < 9; k++) { const h = 1.25 + (k * 5 % 4) * 0.16, q = new T.PlaneGeometry(0.1, 1, 1, 3), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const v = p.getY(i) + 0.5; p.setXYZ(i, p.getX(i) * (1 - v * 0.85), Math.sin(v * 1.9) * h, 0.06 + v * v * (0.45 + (k % 3) * 0.16)); } q.rotateY(k * 2.4); q.computeVertexNormals(); for (let i = 0, n = q.attributes.normal; i < n.count; i++) n.setXYZ(i, n.getX(i) * 0.3, 0.9, n.getZ(i) * 0.3); const w = q.clone(), x = Array.from(q.index.array); for (let i = 0; i < x.length; i += 3) [x[i], x[i + 1]] = [x[i + 1], x[i]]; w.setIndex(x); g.push(q, w); } // both faces drawn separately, so the back is as bright as the front
    inst(join(g), leaf, fodder, false);
  }
  // grown trees: crooked trunk painted white at the foot, forked branches, crowns made of leafy twigs
  {
    const wood = Bag(), twigs = [[], [], []], br = [col('#6b5540'), col('#7a6248'), col('#6a5a4c')], wh = col('#eeeae0'), V = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
    // a tapering limb through the given points; below the paint line it is white
    const limb = (pts, r0, r1, c, paint = -1e9) => { const cv = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), n = pts.length * 4, L = 7, ring = []; for (let i = 0; i <= n; i++) { const p = cv.getPoint(i / n), t = cv.getTangent(i / n), u = new T.Vector3(0, 0, 1).cross(t).normalize(), v = t.clone().cross(u), R = (r0 + (r1 - r0) * i / n) * (i === 0 && r0 > 0.12 ? 1.55 : 1); ring.push(Array.from({ length: L + 1 }, (_, k) => { const a = k / L * 6.2832, d = u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v, Math.sin(a)); return [[p.x + d.x * R, p.y + d.y * R, p.z + d.z * R], [d.x, d.y, d.z]]; })); }
      for (let i = 0; i < n; i++) for (let k = 0; k < L; k++) { const a = ring[i][k], b = ring[i][k + 1], d = ring[i + 1][k + 1], e = ring[i + 1][k], q = a[0][1] < paint + Math.sin(k * 2.1) * 0.07 ? wh : c; for (const s of [a, b, d, a, d, e]) { wood.p.push(...s[0]); wood.n.push(...s[1]); wood.c.push(q.r, q.g, q.b); wood.uv.push(0, 0); } } };
    grand.forEach(([x, y, h, R, lean, kind, full = 1], n) => {
      let q = n * 97 + 13; const rr = () => (q = (q * 171 + 77) % 30269) / 30269, z = H(x, y) - 0.15, a0 = n * 2.4, X = x, Z = -y, f = h * 0.34, at = (t, e) => [X + Math.cos(a0) * lean * t + Math.sin(t * 5 + n) * 0.16, z + e, Z + Math.sin(a0) * lean * t + Math.cos(t * 4 + n) * 0.16], c = br[kind], r0 = 0.1 + h * 0.013;
      const fork = at(1, f), mid = [X, z + h * 0.68, Z];
      limb([at(0, 0), at(0.3, f * 0.35), at(0.65, f * 0.7), fork], r0, r0 * 0.72, c, x > -160 ? z + 0.75 : undefined);
      const tips = []; for (let k = 0; k < 6; k++) { const a = k * 1.047 + rr() * 0.6, o = k === 5 ? 0.15 : 0.55 + rr() * 0.25, e = [X + Math.cos(a) * R * o, z + h * (k === 5 ? 0.86 : 0.56 + rr() * 0.2), Z + Math.sin(a) * R * o], m = V(fork, e, 0.5); m[1] += h * 0.05; m[0] += (rr() - 0.5) * 0.5; limb([fork, m, e], r0 * 0.5, 0.035, c); tips.push(e, m); }
      // leafy twigs fill a flattened, uneven crown, thicker towards the outside
      const N = Math.round(R * R * 9 * full); for (let i = 0; i < N; i++) { const u = rr() * 2 - 1, a = rr() * 6.2832, k = Math.sqrt(1 - u * u), bump = 0.86 + 0.16 * Math.sin(a * 3 + n) + 0.08 * Math.sin(u * 7 + a * 2), d = Math.cbrt(0.22 + rr() * 0.78) * bump, nx = Math.cos(a) * k, nz = Math.sin(a) * k; twigs[kind].push({ p: [mid[0] + nx * d * R, mid[1] + u * d * h * 0.33, mid[2] + nz * d * R], n: [nx, u, nz], r: [rr() * 6.28, rr() * 1.2 - 0.6, rr() * 1.2 - 0.6], s: 0.85 + rr() * 0.5, l: 0.62 + 0.38 * d * (0.6 + 0.4 * u) + rr() * 0.12 }); }
    });
    mesh(wood, plain);
    const spray = (big, cs) => tex(256, 256, (g, w) => { let q = 5; const R = () => (q = (q * 171 + 77) % 30269) / 30269, one = (x, y, a, l, b) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(l * 0.25, -b, l * 0.8, -b, l, 0); g.bezierCurveTo(l * 0.8, b, l * 0.25, b, 0, 0); g.fillStyle = cs[(R() * cs.length) | 0]; g.fill(); g.strokeStyle = 'rgba(235,240,190,.45)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(2, 0); g.lineTo(l * 0.9, 0); g.stroke(); g.restore(); };
      for (let i = 0; i < (big ? 62 : 90); i++) { const a = R() * 6.2832, d = Math.sqrt(R()) * w * (big ? 0.34 : 0.38); one(w / 2 + Math.cos(a) * d, w / 2 + Math.sin(a) * d, a + (R() - 0.5) * 2, big ? 24 + R() * 10 : 20 + R() * 8, big ? 9.5 : 6); } });
    const looks = [spray(false, ['#3c6a2e', '#4a7c35', '#335c2a', '#5b8a3c']), spray(true, ['#7c9a3f', '#93ab4c', '#688a38', '#a9b95e', '#5b7d33']), spray(true, ['#a4553a', '#8f4632', '#b8704a', '#7d5a36', '#6f7a3a'])];
    twigs.forEach((l, k) => { if (!l.length) return; const pos = [], nor = [], uv = [], co = [], E = new T.Euler(), v = new T.Vector3();
      for (const t of l) for (const turn of [0, 1.5708]) { E.set(t.r[1], t.r[0] + turn, t.r[2]); const c = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]; for (const [a, b] of c) { v.set(a * t.s, b * t.s, 0).applyEuler(E); pos.push(t.p[0] + v.x, t.p[1] + v.y, t.p[2] + v.z); nor.push(t.n[0] * 0.6, 0.55 + t.n[1] * 0.45, t.n[2] * 0.6); uv.push(a / 2 + 0.5, b / 2 + 0.5); co.push(t.l, t.l, t.l); } }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new T.Float32BufferAttribute(co, 3));
      const m = new T.Mesh(g, new T.MeshLambertMaterial({ map: looks[k], alphaTest: 0.5, side: T.DoubleSide, vertexColors: true })); m.material.onBeforeCompile = s => { s.fragmentShader = fullLeaf(s.fragmentShader).replace('#include <alphatest_fragment>', 'diffuseColor.rgb/=clamp(texture2D(map,vMapUv).a,.08,1.);\n#include <alphatest_fragment>'); }; m.castShadow = m.receiveShadow = true; scene.add(m); });
  }
  // lamp posts on both sides of the main road, alternating
  // median lamps, after Utso's photograph: tall silver pole, scrolled brass arms, five globes
  const lamps = [], mtree = []; D.bed.forEach(p => { const a = p[0][0], b = p[p.length - 1][0], n = Math.max(1, Math.round((b - a) / 13)), on = x => { for (let i = 0; i < p.length - 1; i++) if (x <= p[i + 1][0] + 0.01) return p[i][1] + (p[i + 1][1] - p[i][1]) * (x - p[i][0]) / (p[i + 1][0] - p[i][0]); return p[p.length - 1][1]; }; for (let i = 0; i < n; i++) { const x = a + (i + 0.5) * (b - a) / n, y = on(x); lamps.push({ x, y, z: H(x, y), s: 1, r: 0.4 }); if (i) { const u = a + i * (b - a) / n; mtree.push({ x: u, y: on(u), z: H(u, on(u)) + 0.4, s: 0.42 + rnd() * 0.1, w: 0.62, r: rnd() * 6, c: green[(rnd() * 5) | 0] }); } } });
  const arms = [[1.05, 6.35], [0.8, 5.75], [1.05, 6.35], [0.8, 5.75]].map(([r, h], k) => ({ r, h, a: k * Math.PI / 2 + 0.35 }));
  inst(join([new T.CylinderGeometry(0.055, 0.09, 5.4, 10).translate(0, 2.7, 0), new T.CylinderGeometry(0.17, 0.22, 0.7, 10).translate(0, 0.35, 0)]), new T.MeshLambertMaterial({ color: '#c9d0d4' }), lamps);
  inst(join([new T.CylinderGeometry(0.035, 0.05, 1.45, 8).translate(0, 6, 0), new T.CylinderGeometry(0.1, 0.1, 0.22, 10).translate(0, 5.4, 0), new T.CylinderGeometry(0.13, 0.06, 0.1, 10).translate(0, 6.72, 0), ...arms.flatMap(({ r, h, a }) => {
    const c = new T.CatmullRomCurve3([[0.05, 5.35], [r * 0.45, h - 0.5], [r * 0.85, h - 0.42], [r, h - 0.12]].map(p => new T.Vector3(p[0], p[1], 0))), g = new T.TubeGeometry(c, 14, 0.028, 6), q = new T.TorusGeometry(0.13, 0.022, 6, 14, 4.9).translate(r * 0.62, h - 0.62, 0), cup = new T.CylinderGeometry(0.13, 0.06, 0.1, 10).translate(r, h - 0.08, 0);
    return [g, q, cup].map(m => m.rotateY(a)); })]), new T.MeshLambertMaterial({ color: '#c9a04a' }), lamps);
  V.stems(mtree); mtree.forEach(t => crown(t, 1.1, 1, 3.4));
  W.lampMat = new T.MeshLambertMaterial({ color: '#fff6d8', emissive: '#ffcf6b', emissiveIntensity: 0 });
  inst(join([new T.SphereGeometry(0.27, 14, 10).translate(0, 7.0, 0), ...arms.map(({ r, h, a }) => new T.SphereGeometry(0.27, 14, 10).translate(r, h + 0.2, 0).rotateY(a))]), W.lampMat, lamps, false);
  // street lamps beside the drain: one curved arm over the road
  const street = FAR.lamps.map(([x, y, nx, ny]) => ({ x, y, z: H(x, y), s: 1, r: Math.atan2(ny, nx) + Math.PI, nx, ny }));
  {
    const c = new T.CatmullRomCurve3([[0, 6.2], [0.12, 6.9], [0.7, 7.35], [1.75, 7.45]].map(p => new T.Vector3(p[0], p[1], 0)));
    inst(join([new T.CylinderGeometry(0.06, 0.1, 6.3, 10).translate(0, 3.15, 0), new T.CylinderGeometry(0.17, 0.2, 0.5, 10).translate(0, 0.25, 0), new T.TubeGeometry(c, 12, 0.05, 6), new T.BoxGeometry(0.8, 0.12, 0.3).translate(2, 7.47, 0)]), new T.MeshLambertMaterial({ color: '#aeb6ba' }), street);
    inst(new T.BoxGeometry(0.66, 0.07, 0.24).translate(2, 7.385, 0), W.lampMat, street, false);
  }
  // evening and night: a pool of light on the ground and a soft halo at every lamp
  {
    let pos = [], cl = []; const hp = [], K = [[0, 1], [1.1, 0.86], [2.2, 0.58], [3.3, 0.35], [4.4, 0.19], [5.8, 0.07], [7.4, 0]], c0 = [0.62, 0.42, 0.17];
    const pool = (cx, cy) => { const v = (k, a) => { const x = cx + Math.cos(a) * K[k][0], y = cy + Math.sin(a) * K[k][0]; return [x, H(x, y) + 0.21, -y]; }, put = (p, k) => { pos.push(...p); cl.push(...c0.map(q => q * K[k][1])); };
      for (let i = 0; i < 14; i++) { const a = i / 14 * 6.2832, b = (i + 1) / 14 * 6.2832; for (let k = 1; k < K.length; k++) { put(v(k - 1, a), k - 1); put(v(k, a), k); put(v(k, b), k); if (k > 1) { put(v(k - 1, a), k - 1); put(v(k, b), k); put(v(k - 1, b), k - 1); } } } };
    street.forEach(t => { const x = t.x - t.nx * 2, y = t.y - t.ny * 2; pool(x, y); hp.push(x, t.z + 7.3, -y); }); lamps.forEach(t => { pool(t.x, t.y); hp.push(t.x, t.z + 6.7, -t.y); });
    doors.forEach(t => { pool(t.x, t.y); hp.push(t.x, t.z, -t.y); }); for (const s of [-0.2, 9.8]) pool(...G1.at(s, 0)); glow.forEach((t, i) => { if (i % 3 === 1) hp.push(t.x, t.z, -t.y); });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(cl, 3));
    const add = { transparent: true, depthWrite: false, fog: false, blending: T.AdditiveBlending, opacity: 0 }, m = new T.MeshBasicMaterial({ ...add, vertexColors: true, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -14, polygonOffsetUnits: -40 });
    const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(hp, 3));
    const dot = tex(64, 64, (g, w) => { const f = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); f.addColorStop(0, '#ffe2a8'); f.addColorStop(0.18, '#c98f45'); f.addColorStop(0.5, '#3a2610'); f.addColorStop(1, '#000'); g.fillStyle = f; g.fillRect(0, 0, w, w); }), n = new T.PointsMaterial({ ...add, map: dot, size: 4.2, sizeAttenuation: true });
    const bulb = tex(32, 32, (g, w) => { const f = g.createRadialGradient(16, 16, 0, 16, 16, 16); f.addColorStop(0, '#fff'); f.addColorStop(0.22, '#eee'); f.addColorStop(0.4, '#555'); f.addColorStop(1, '#000'); g.fillStyle = f; g.fillRect(0, 0, w, w); });
    const G = new T.Group(); const pm = new T.Mesh(g, m); pm.renderOrder = 5; G.add(pm, new T.Points(q, n)); scene.add(G);
    // New Year's night: strings of coloured lamps along the auditorium's roof and corners, light on the ground round it
    {
      const sets = [[[], []], [[], []]], C = ['#ffb13d', '#ff4d5e', '#4fd07f', '#59b7ff', '#ffe08a'].map(col), kp = pos, kc = cl; pos = []; cl = []; let n = 0; const lamp = (x, e, y) => { const s = sets[n % 2], c = C[n++ % 5]; s[0].push(x, e, -y); s[1].push(c.r, c.g, c.b); };
      halls.forEach(h => h.p.forEach((a, i) => { const q = h.p[(i + 1) % h.p.length], dx = q[0] - a[0], dy = q[1] - a[1], L = Math.hypot(dx, dy); if (L < 0.5) return; const ox = dy / L * 0.35, oy = -dx / L * 0.35, m = Math.max(1, Math.round(L / 0.9)), H1 = h.top - h.base;
        for (let k = 0; k < m; k++) { const t = k / m, x = a[0] + dx * t + ox, y = a[1] + dy * t + oy; lamp(x, h.top, y); if (h.big) { lamp(x, h.base + H1 * 0.62 - 0.55 * Math.abs(Math.sin(t * L / 5 * Math.PI)), y); if (k % 5 === 0) for (let e = h.base + 0.8; e < h.top - 0.5; e += 0.9) lamp(x, e, y); } }
        for (let s = 3; s < L; s += 6) pool(a[0] + dx * s / L + ox * 9, a[1] + dy * s / L + oy * 9); }));
      const F = new T.Group(), f = new T.BufferGeometry(); f.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); f.setAttribute('color', new T.Float32BufferAttribute(cl, 3)); pos = kp; cl = kc; const fm = new T.Mesh(f, m.clone()); fm.material.opacity = 1; fm.renderOrder = 5; F.add(fm);
      const pt = sets.map(s => { const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(s[0], 3)); q.setAttribute('color', new T.Float32BufferAttribute(s[1], 3)); const o = new T.PointsMaterial({ ...add, map: bulb, vertexColors: true, size: 1.5, sizeAttenuation: true }); F.add(new T.Points(q, o)); return o; }); F.visible = false; scene.add(F);
      W.fest = v => { fest.value = v; F.visible = v > 0; }; W.twinkle = t => { if (F.visible) pt.forEach((o, i) => { o.opacity = 0.8 + 0.2 * Math.sin(t * 2.2 + i * Math.PI); }); };
    }
    W.lit = k => { RLAMP(k); win.value = k > 0 ? Math.min(1, 0.25 + k * 0.75) : 0; G.visible = k > 0; m.opacity = k; n.opacity = Math.min(1, k * 1.2); }; W.lit(0);
  }
  // ---------- red-brick planters with hedge and yellow flowers along the main road
  {
    const b = Bag(), br = col('#a5543c'), cp = col('#c98a6c'), hd = [], fl = [], yel = ['#ffd23d', '#ffb81f', '#ffe36a'].map(col);
    D.bed.forEach(p => { for (let i = 0; i < p.length - 1; i++) { const [a, c] = p[i], [d, e] = p[i + 1], L = Math.hypot(d - a, e - c), n = Math.max(1, Math.round(L / 5)), ux = (d - a) / L, uy = (e - c) / L; if (L < 0.8) continue;
      for (let k = 0; k < n; k++) { const h = L / n / 2, s = (k * 2 + 1) * h, x = a + ux * s, y = c + uy * s, z = H(x, y), lo = Math.min(H(x + ux * h, y + uy * h), H(x - ux * h, y - uy * h), z) - 0.3; boxOn(b, x, y, ux, uy, h - 0.05, 0.8, lo, z + 0.42, br); boxOn(b, x, y, ux, uy, h - 0.04, 0.87, z + 0.42, z + 0.5, cp); }
      for (let s = 0.45; s < L - 0.2; s += 0.8) for (const o of [-0.36, 0.36]) { const x = a + ux * s - uy * o, y = c + uy * s + ux * o; hd.push({ x, y, z: H(x, y) + 0.42, s: 0.36 + rnd() * 0.14, w: 1.15, r: rnd() * 6, c: green[(rnd() * 5) | 0] }); for (let q = 0; q < 3; q++) { const e = rnd() * 6.3, f = 0.15 + rnd() * 0.3; fl.push({ x: x + Math.cos(e) * f, y: y + Math.sin(e) * f, z: H(x, y) + 1.02 - f * 0.5, s: 0.05 + rnd() * 0.035, c: yel[(rnd() * 3) | 0] }); } }
    } });
    mesh(b, plain); V.hedges(hd); V.flowers(fl);
    // three small seats on the pond's east bank at Prem Chottor, where the satellite image shows them
    const st = Bag(), rl = col('#c9d0d4'); for (const [x, y] of [[132.4, -133], [135, -146], [143, -179]]) { const z0 = H(x, y) + 0.15; boxOn(st, x, y, 0.97, 0.22, 1.5, 1.1, z0 - 1.6, z0, cp); for (const o of [-0.85, 0.85]) boxOn(st, x - 0.22 * o, y + 0.97 * o, 0.97, 0.22, 1.3, 0.2, z0, z0 + 0.45, br); for (const e of [0.5, 0.95]) boxOn(st, x - 1.45, y - 0.33, -0.22, 0.97, 1.1, 0.025, z0 + e, z0 + e + 0.05, rl); }
    mesh(st, plain);
    // pink water lilies on the lake
    const lake = D.ponds.find(q => inside(q.p, -62, -72)), pad = [], bl = [], pk = ['#f47fb0', '#ff9dc4', '#e8649c'].map(col), pg = ['#4f9a4a', '#6bb055', '#3f8647'].map(col);
    for (let i = 0; i < 4000 && pad.length < 260; i++) { const x = -112 + rnd() * 110, y = -112 + rnd() * 66; if (!inside(lake.p, x, y) || Math.sin(x * 0.13) + Math.cos(y * 0.17 + x * 0.05) < 0.2) continue; pad.push({ x, y, z: lake.l + 0.05, s: 0.3 + rnd() * 0.3, r: rnd() * 6, c: pg[(rnd() * 3) | 0] }); if (rnd() < 0.45) bl.push({ x, y, z: lake.l + 0.22, s: 0.13 + rnd() * 0.07, r: rnd() * 6, c: pk[(rnd() * 3) | 0] }); }
    inst(new T.CylinderGeometry(1, 1, 0.03, 12, 1, false, 0.3, 5.7), leaf, pad, false);
    inst(join([0, 1, 2, 3, 4, 5].map(k => new T.ConeGeometry(0.34, 1.2, 4).translate(0, 0.6, 0).rotateX(0.75).rotateY(k * 1.047)).concat(new T.ConeGeometry(0.3, 1.1, 5).translate(0, 0.5, 0))), leaf, bl, false);
  }
  inst(new T.SphereGeometry(1, 8, 6), W.lampMat, glow.concat(doors), false);
  inst(lump(1, 1).translate(0, 0.4, 0), leaf, hedge.map((t, i) => ({ ...t, c: green[i % 5] })), false);
  inst(new T.OctahedronGeometry(0.06), leaf, hedge.flatMap((t, i) => [0, 1, 2].map(k => ({ x: t.x + Math.cos(i + k * 2) * 0.25, y: t.y + Math.sin(i + k * 2) * 0.25, z: t.z + 0.52, s: 1, c: col('#ffffff') }))), false);
  V.ground(trunks.concat(mtree.map(t => [t.x, t.y, 1.6 * t.s])));
  // ---------- goats grazing at the goat farm
  {
    const bx = (w, hh, l, x, y, z) => new T.BoxGeometry(w, hh, l).translate(x, y, z), g = join([bx(0.3, 0.34, 0.8, 0, 0.56, 0), bx(0.17, 0.32, 0.16, 0, 0.78, 0.42), bx(0.16, 0.17, 0.3, 0, 0.94, 0.54), bx(0.04, 0.16, 0.04, -0.06, 1.08, 0.44), bx(0.04, 0.16, 0.04, 0.06, 1.08, 0.44), bx(0.05, 0.16, 0.05, 0, 0.76, -0.42), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(a => bx(0.07, 0.42, 0.07, a[0] * 0.1, 0.21, a[1] * 0.3))]), l = [], cs = ['#2b2522', '#2b2522', '#8a5a38', '#efe9dd'].map(col);
    for (let i = 0; i < 600 && l.length < 34; i++) { const x = 235 + rnd() * 140, y = -140 + rnd() * 105; if (!M(x, y)) l.push({ x, y, z: H(x, y), s: 0.85 + rnd() * 0.3, r: rnd() * 6.3, c: cs[(rnd() * 4) | 0] }); }
    inst(g, leaf, l);
  }
  return W;
}

// ---------- people and rickshaw, built from simple solids
const part = (geo, c, x, y, z, parent) => { const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: c })); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m; };
// a school bag with round edges, and the straps over the shoulders
const softBox = (w, h, d, r = 0.045) => { const g = new THREE.BoxGeometry(w, h, d, 6, 6, 4), p = g.attributes.position, v = new THREE.Vector3(), q = new THREE.Vector3(), k = (a, m) => Math.max(r - m / 2, Math.min(m / 2 - r, a)); r = Math.min(r, d / 2 - 0.004); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); q.set(k(v.x, w), k(v.y, h), k(v.z, d)); v.sub(q).setLength(r).add(q); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; };
const kept = f => { const m = new Map(); return k => { if (!m.has(k)) m.set(k, f(k)); return m.get(k); }; }, bagShape = kept(() => softBox(0.3, 0.42, 0.16));
const strapShape = kept(s => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.09, 0.15, 0.07], [0.095, 0.245, 0.15], [0.1, 0.235, 0.25], [0.11, 0.12, 0.325], [0.14, -0.02, 0.31], [0.165, -0.11, 0.2], [0.12, -0.15, 0.08]].map(p => new THREE.Vector3(p[0] * s, p[1], p[2]))), 22, 0.014, 5));
// faces +z
function makePerson(shirt, pants, bag, dupatta) {
  const T = THREE, g = new T.Group(), body = new T.Group(); g.add(body);
  const limb = (x, y, w, l, c) => { const p = new T.Group(); p.position.set(x, y, 0); part(new T.CapsuleGeometry(w, l, 3, 8), c, 0, -l / 2 - w * 0.5, 0, p); part(new T.SphereGeometry(w * 1.05, 8, 6), '#a8714a', 0, -l - w - 0.03, 0, p); body.add(p); return p; };
  const leg = x => { const p = new T.Group(), k = new T.Group(); p.position.set(x, 0.86, 0); k.position.y = -0.39; part(new T.CapsuleGeometry(0.083, 0.32, 3, 8), pants, 0, -0.18, 0, p); part(new T.CapsuleGeometry(0.076, 0.26, 3, 8), pants, 0, -0.17, 0, k); part(new T.BoxGeometry(0.11, 0.07, 0.25), '#2b2420', 0, -0.39, 0.05, k); p.add(k); p.knee = k; body.add(p); return p; };
  const L = leg(-0.1), R = leg(0.1);
  const t = part(new T.CapsuleGeometry(0.19, 0.36, 4, 12), shirt, 0, 1.13, 0, body); t.scale.z = 0.72;
  const a = limb(-0.235, 1.38, 0.055, 0.5, shirt), b = limb(0.235, 1.38, 0.055, 0.5, shirt);
  part(new T.CylinderGeometry(0.06, 0.07, 0.12, 8), '#a8714a', 0, 1.5, 0, body);
  part(new T.SphereGeometry(0.135, 14, 12), '#b57e55', 0, 1.65, 0, body).scale.y = 1.12;
  const hr = part(new T.SphereGeometry(0.15, 14, 10, 0, 6.3, 0, 1.75), '#17110f', 0, 1.69, -0.022, body); hr.rotation.x = -0.3;
  if (dupatta) { part(new T.CapsuleGeometry(0.1, 0.34, 3, 8), '#17110f', 0, 1.42, -0.12, body); const k = part(new T.CylinderGeometry(0.17, 0.27, 0.55, 12), shirt, 0, 0.8, 0, body); k.scale.z = 0.75; }
  const pack = bag ? part(bagShape(), bag, 0, 1.17, -0.2, body) : null; if (pack) { part(softBox(0.22, 0.17, 0.06), bag, 0, -0.08, -0.09, pack); for (const s of [-1, 1]) part(strapShape(s), '#2b2f36', 0, 0, 0, pack); }
  // joints that only the dressed shape of people.js has: back, head, elbows, ankles
  const more = o => { const q = new T.Group(); o.add(q); return q; }; for (const l of [L, R]) l.foot = more(l.knee); for (const q of [a, b]) q.elbow = more(q);
  g.userData = { L, R, a, b, body, pack, chest: more(body), head: more(body) }; FOLK.add(g.userData, !!dupatta, shirt, pants);
  return g;
}
// shirt, trousers, bag and long hair of a visitor's figure: a girl or a boy, me or somebody else
const LOOK = (girl, me) => girl ? [me ? '#b8386e' : '#c9672f', '#2c3550', null, 1] : me ? ['#0b6b5d', '#2c3550', '#ffc62e'] : ['#8a3f86', '#2f3440', '#ffc62e'];
const swing = (u, p, k) => { u.L.rotation.x = Math.sin(p) * k; u.R.rotation.x = -Math.sin(p) * k; u.a.rotation.x = -Math.sin(p) * k * 0.8; u.b.rotation.x = Math.sin(p) * k * 0.8; u.body.position.y = Math.abs(Math.cos(p)) * 0.05 * k; u.L.knee.rotation.x = Math.max(0, Math.cos(p)) * k * 0.9; u.R.knee.rotation.x = Math.max(0, -Math.cos(p)) * k * 0.9; for (const l of [u.L, u.R]) l.foot.rotation.x = -(l.rotation.x + l.knee.rotation.x) * 0.55; for (const q of [u.a, u.b]) q.elbow.rotation.x = -0.14 - k * 0.3 + q.rotation.x * 0.45; if (u.pack) u.pack.visible = true; };
// passenger on the rickshaw's seat: hips on the cushion, back against the rest, feet on the floor board. Joins the rickshaw, so it leans with it on slopes
const sit = (man, rk) => { if (man.parent !== rk) { rk.add(man); man.position.set(0, 0.11, -0.83); man.rotation.set(0, 0, 0); } const u = man.userData; u.L.rotation.x = u.R.rotation.x = -1.52; u.L.knee.rotation.x = u.R.knee.rotation.x = 1.3; u.a.rotation.x = u.b.rotation.x = -0.62; u.a.elbow.rotation.x = u.b.elbow.rotation.x = -0.12; u.L.foot.rotation.x = u.R.foot.rotation.x = 0.2; u.body.position.y = 0; if (u.pack) u.pack.visible = false; };
// The lamp at the front of every rickshaw: a lens, a halo and its light on the road. All rickshaws share these materials; RLAMP(k) sets how bright they are, 0 by day.
const RL = (() => { const T = THREE, dot = (a, b, y) => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, y, 1, 32, 32, 32); r.addColorStop(0, a); r.addColorStop(0.3, b); r.addColorStop(0.62, '#2a1c0a'); r.addColorStop(0.85, '#0a0602'); r.addColorStop(1, '#000'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; }, o = { transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false, opacity: 0 };
  return { lens: new T.MeshBasicMaterial({ color: '#cfc8b4' }), halo: new T.SpriteMaterial({ ...o, map: dot('#fff0c8', '#7a5a2a', 32) }), road: new T.MeshBasicMaterial({ ...o, map: dot('#ffe3a4', '#8a6a38', 44), polygonOffset: true, polygonOffsetFactor: -14, polygonOffsetUnits: -40 }), pool: new T.PlaneGeometry(3.4, 7.5).rotateX(-Math.PI / 2).translate(0, 0.09, 4.6) }; })();
const RLAMP = k => { RL.lens.color.set(k ? '#fff6dc' : '#cfc8b4'); RL.halo.opacity = k; RL.road.opacity = k * 0.8; RL.halo.visible = RL.road.visible = k > 0; };
function makeRickshaw() {
  const T = THREE, g = new T.Group(), wheels = [], M = (geo, c, x, y, z, p = g) => part(geo, c, x, y, z, p);
  const rod = (a, b, r, c, p = g) => { const v = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), m = M(new T.CylinderGeometry(r, r, v.length(), 7), c, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, p); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize()); return m; };
  const wheel = (x, z, p = g) => { const w = new T.Group(); w.position.set(x, 0.36, z); M(new T.TorusGeometry(0.33, 0.032, 6, 24).rotateY(Math.PI / 2), '#1b1b1b', 0, 0, 0, w); for (let i = 0; i < 6; i++) M(new T.BoxGeometry(0.012, 0.64, 0.012), '#c7ccd0', 0, 0, 0, w).rotation.x = i * Math.PI / 6; p.add(w); wheels.push(w); };
  wheel(-0.52, -0.75); wheel(0.52, -0.75);
  const front = new T.Group(); front.position.set(0, 0, 1.15); g.add(front); wheel(0, 0, front); rod([0, 0.36, 0], [0, 1.1, -0.18], 0.025, '#222', front); rod([-0.3, 1.12, -0.24], [0.3, 1.12, -0.24], 0.02, '#cfd4d8', front);
  M(new T.CylinderGeometry(0.075, 0.05, 0.12, 12).rotateX(Math.PI / 2), '#2a2a2a', 0, 1, -0.06, front); { const l = new T.Mesh(new T.CircleGeometry(0.068, 14), RL.lens), h = new T.Sprite(RL.halo), r = new T.Mesh(RL.pool, RL.road); l.position.set(0, 1, 0.005); h.position.set(0, 1, 0.06); h.scale.setScalar(0.9); r.renderOrder = 5; front.add(l, h, r); }
  rod([0, 0.95, 0.99], [0, 0.45, 0.3], 0.028, '#1f1f1f'); rod([0, 0.45, 0.3], [0, 0.9, 0.12], 0.028, '#1f1f1f'); rod([0, 0.45, 0.3], [0, 0.42, -0.75], 0.03, '#1f1f1f'); rod([-0.52, 0.36, -0.75], [0.52, 0.36, -0.75], 0.025, '#444');
  M(new T.BoxGeometry(0.2, 0.07, 0.28), '#2a2a2a', 0, 0.94, 0.1);
  M(new T.BoxGeometry(0.92, 0.07, 0.95), '#d3222a', 0, 0.53, -0.57); M(new T.BoxGeometry(0.9, 0.2, 0.46), '#0a57a5', 0, 0.69, -0.82); M(new T.BoxGeometry(0.88, 0.1, 0.46), '#ffc62e', 0, 0.86, -0.82); M(new T.BoxGeometry(0.88, 0.5, 0.09), '#d3222a', 0, 1.12, -1.06);
  for (const s of [-1, 1]) { M(new T.BoxGeometry(0.06, 0.34, 0.52), '#0b8a5f', s * 0.46, 0.95, -0.82); M(new T.CylinderGeometry(0.38, 0.38, 0.1, 16, 1, true, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(0), '#ffc62e', s * 0.52, 0.42, -0.75).material.side = T.DoubleSide; }
  // folding hood, in painted stripes
  const hood = (a0, a1, c, r) => { const m = M(new T.CylinderGeometry(r, r, 0.98, 10, 1, true, a0, a1 - a0).rotateZ(Math.PI / 2), c, 0, 1.12, -0.72); m.material.side = T.DoubleSide; };
  ['#0a57a5', '#d3222a', '#ffc62e', '#0b8a5f', '#d3222a'].forEach((c, i) => hood(Math.PI * (1 + i * 0.13), Math.PI * (1 + (i + 1) * 0.13), c, 0.66));
  const back = document.createElement('canvas'); back.width = 256; back.height = 128; { const c = back.getContext('2d'); c.fillStyle = '#0a57a5'; c.fillRect(0, 0, 256, 128); c.strokeStyle = '#ffc62e'; c.lineWidth = 10; c.strokeRect(8, 8, 240, 112); for (const [x, k] of [[62, '#ff5d73'], [194, '#ff5d73']]) { c.fillStyle = k; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(x + Math.cos(i * 1.047) * 16, 64 + Math.sin(i * 1.047) * 16, 13, 0, 7); c.fill(); } c.fillStyle = '#ffe98a'; c.beginPath(); c.arc(x, 64, 11, 0, 7); c.fill(); } c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = '700 40px Roboto,"Noto Sans Bengali",sans-serif'; c.fillText('সিকৃবি', 128, 78, 90); }
  const bt = new T.CanvasTexture(back); bt.colorSpace = T.SRGBColorSpace; const bp = new T.Mesh(new T.PlaneGeometry(0.88, 0.42), new T.MeshLambertMaterial({ map: bt })); bp.position.set(0, 0.98, -1.41); bp.rotation.y = Math.PI; g.add(bp);
  const puller = makePerson('#e8e4d4', '#3c6e8f'); puller.position.set(0, 0.12, -0.01); g.add(puller);
  puller.userData.busy = true; puller.userData.body.rotation.x = 0.16; puller.userData.a.rotation.x = puller.userData.b.rotation.x = -1.0;
  g.userData = { wheels, front, puller };
  return g;
}
