// Dressed people for the map: a young man and a young woman from people.json, built from MakeHuman's CC0 (public domain) data.
// The simple figures of world.js stay as they are and keep their joints; near the camera one skinned shape is laid over those same joints and the simple solids are hidden. One picture and one material per person, so near people cost fewer draw calls than before.
const FOLK = (() => {
  const T = THREE, all = new Set(), kinds = {}, touch = matchMedia('(pointer: coarse)').matches, NEAR = touch ? 26 : 42, MOST = touch ? 7 : 14, p = new T.Vector3(), stamp = (document.currentScript.src.match(/\?v=\w+$/) || [''])[0]; let ready = false, wait = null, last = 0;
  const bytes = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; };
  const kind = async d => {
    const g = new T.BufferGeometry(), put = (n, a, k, norm) => g.setAttribute(n, new T.BufferAttribute(a, k, norm));
    put('position', new Float32Array(new Int16Array(bytes(d.v))).map(q => q / 16000), 3); put('normal', new Int8Array(bytes(d.m)), 3, true); put('uv', new Uint16Array(bytes(d.t)), 2, true); put('skinIndex', new Uint8Array(bytes(d.b)), 4); put('skinWeight', new Uint8Array(bytes(d.w)), 4, true); put('kind', new Uint8Array(bytes(d.k)), 1); g.setIndex(new T.BufferAttribute(new Uint16Array(bytes(d.i)), 1));
    g.boundingSphere = new T.Sphere(new T.Vector3(0, 0.95, 0), 1.3);
    const i = new Image(); await new Promise((ok, no) => { i.onload = ok; i.onerror = no; i.src = d.p; }); const map = new T.Texture(i); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4; map.needsUpdate = true;
    return { g, map, j: d.j.map(q => new T.Vector3(...q)) };
  };
  const load = src => wait || (wait = fetch(src).then(r => { if (!r.ok) throw Error('people.json'); return r.json(); }).then(async d => { [kinds.boy, kinds.girl] = await Promise.all([kind(d.boy), kind(d.girl)]); ready = true; }).catch(e => { wait = null; throw e; }));

  // colours by part: shirt, trousers, skin, hair, scarf, shoes, eyes
  const material = (map, cs, glow) => {
    const m = new T.MeshLambertMaterial({ map, alphaTest: 0.4, side: T.DoubleSide }), tint = { value: cs.map(c => new T.Color(c)) };
    m.onBeforeCompile = s => { s.uniforms.tint = tint; s.uniforms.glow = glow;
      s.vertexShader = 'attribute float kind;uniform vec3 tint[7];varying vec3 vTint;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvTint=tint[int(kind+.5)];');
      s.fragmentShader = 'uniform float glow;varying vec3 vTint;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb*=vTint;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*glow;'); };
    m.customProgramCacheKey = () => 'folk'; return m;
  };
  const SKIN = ['#f0d3b8', '#d9b594', '#e6c4a4', '#c79f7d', '#f4dcc6'], SCARF = ['#f3e6c4', '#d8434f', '#2f7f86', '#f0b83c', '#8b3f7a'];
  // a scarf that stands out from the kameez
  const scarf = f => { const s = new T.Color(f.shirt); for (let i = 0; i < 5; i++) { const c = new T.Color(SCARF[(f.n + i) % 5]); if (Math.hypot(c.r - s.r, c.g - s.g, c.b - s.b) > 0.5) return c; } return SCARF[0]; };
  // f: {u: joints, girl, shirt, pants, n: a number that picks skin and scarf}
  const dress = f => {
    const k = kinds[f.girl ? 'girl' : 'boy'], J = k.j, u = f.u, set = (o, a, b) => o.position.copy(J[a]).sub(b === undefined ? p.set(0, 0, 0) : J[b]); f.glow = { value: u.glow || 0 };
    set(u.L, 3); set(u.R, 6); set(u.L.knee, 4, 3); set(u.R.knee, 7, 6); set(u.a, 9); set(u.b, 11); set(u.L.foot, 5, 4); set(u.R.foot, 8, 7); set(u.a.elbow, 10, 9); set(u.b.elbow, 12, 11); set(u.chest, 1); set(u.head, 2);
    const bones = [u.body, u.chest, u.head, u.L, u.L.knee, u.L.foot, u.R, u.R.knee, u.R.foot, u.a, u.a.elbow, u.b, u.b.elbow], inv = bones.map((b, i) => { const q = i ? J[i] : p.set(0, 0, 0); return new T.Matrix4().makeTranslation(-q.x, -q.y, -q.z); });
    const m = f.skin = new T.SkinnedMesh(k.g, material(k.map, [f.shirt, f.pants, SKIN[f.n % 5], '#2a211d', scarf(f), '#6b4a35', '#ffffff'], f.glow)); m.bind(new T.Skeleton(bones, inv), new T.Matrix4()); m.castShadow = m.receiveShadow = true; m.boundingSphere = k.g.boundingSphere; u.body.add(m);
  };
  const show = (f, on) => { if (f.on === on) return; f.on = on; f.skin.visible = on; for (const m of f.solids) m.visible = !on; if (!on) f.skin.skeleton.dispose(); };
  const world = o => { for (let q = o; q; q = q.parent) { if (!q.visible) return false; if (q.isScene) return true; } return false; };
  let count = 0;
  return {
    // every simple figure is told here when it is made
    add(u, girl, shirt, pants) { u.folk = { u, girl, shirt, pants, n: count++, on: false, skin: null, solids: [] }; all.add(new WeakRef(u.folk)); },
    // a few times a second: who is near enough to be dressed
    tick(cam, now) {
      if (now - last < 0.12) return; last = now; if (!wait) { load('people.json' + stamp).catch(() => {}); return; } if (!ready) return;
      const l = []; for (const r of all) { const f = r.deref(); if (!f) { all.delete(r); continue; } let d = 1e9; if (world(f.u.body)) { p.setFromMatrixPosition(f.u.body.matrixWorld); d = p.distanceTo(cam.position); } if (d < NEAR * (f.on ? 1.12 : 1)) l.push([d, f]); else if (f.on) show(f, false); }
      l.sort((a, b) => a[0] - b[0]); let made = 0;
      l.forEach(([, f], i) => { if (i >= MOST) { if (f.on) show(f, false); return; } if (!f.skin) { if (made++ > 2) return; dress(f); f.skin.visible = false; f.u.body.traverse(o => { if (o.isMesh && o !== f.skin && o !== f.u.pack && o.parent !== f.u.pack && !o.userData.keep) f.solids.push(o); }); if (f.u.fit) f.u.fit(); } show(f, true); });
    },
    dressed: () => [...all].map(r => r.deref()).filter(f => f && f.on),
  };
})();
