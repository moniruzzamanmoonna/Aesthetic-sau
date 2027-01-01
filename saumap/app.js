{
const T = THREE, $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const touch = matchMedia('(pointer: coarse)').matches; if (touch) document.body.classList.add('touch');
const lerpA = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;

async function load() {
  const r = await fetch('campus.json?v=' + document.getElementById('ver').dataset.v); if (!r.ok) throw Error(r.status);
  const rd = r.body.getReader(), parts = []; let n = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; $('lt').textContent = tr('ম্যাপ নামছে… ') + bn(Math.round(n / 1024)) + ' KB'; }
  $('lt').textContent = tr('ক্যাম্পাস বানানো হচ্ছে…');
  await Promise.race([Promise.all([document.fonts.load('700 40px "Noto Sans Bengali"', 'সিকৃবি ১'), document.fonts.load('700 40px Roboto', 'SAU')]), new Promise(r => setTimeout(r, 2500))]).catch(() => {});
  await new Promise(r => setTimeout(r, 30));
  await start(JSON.parse(await new Blob(parts).text()));
}

async function start(D) {
  const cv = $('v');
  let R;
  try { R = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); }
  catch { $('lt').textContent = tr('এই ব্রাউজারে 3D (WebGL) চলছে না। Chrome দিয়ে খুলে দেখো।'); return; }
  let ratio = Math.min(devicePixelRatio, touch ? 1.5 : 2);
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(58, 1, 0.15, 3000);
  scene.fog = new T.Fog('#cfe6ee', 180, 1100);
  const sky = new T.Mesh(new T.SphereGeometry(2400, 24, 16), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false,
    uniforms: { a: { value: new T.Color() }, b: { value: new T.Color() }, s: { value: new T.Vector3() }, sc: { value: new T.Color() }, cl: { value: 1 }, mo: { value: 0 } },
    vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;uniform vec3 a,b,s,sc;uniform float cl,mo;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(b,a,pow(y,.55));
      float k=max(dot(v,s),0.);c+=sc*(pow(k,700.)*2.+pow(k,8.)*.22);
      vec2 q=v.xz/(y+.12)*1.5;float f=n(q)*.55+n(q*2.3)*.3+n(q*5.1)*.15;c=mix(c,mix(vec3(1.),sc,.25)*cl,smoothstep(.55,.85,f)*smoothstep(.02,.25,y)*.8);
      if(mo>0.){vec3 m=normalize(vec3(-.86,.22,-.2)),e=normalize(cross(vec3(0.,1.,0.),m)),t=cross(m,e);float r=.042,veil=1.-.6*smoothstep(.55,.85,f);vec2 p=vec2(dot(v,e),dot(v,t))/r;float o=length(p),front=step(0.,dot(v,m));
      vec2 g=vec2(atan(v.z,v.x)*70.,v.y*90.),i=floor(g);float st=h(i);c+=vec3(.8,.88,1.)*step(.965,st)*smoothstep(.16,.02,length(fract(g)-.5-.3*(vec2(h(i+3.),h(i+7.))-.5)))*smoothstep(.04,.3,y)*veil*step(1.1,max(o,2.-2.*front))*(.35+.65*h(i+11.));
      c+=front*mo*veil*vec3(.75,.82,1.)*(.3*exp(-max(o-1.,0.)*.9)+.1*exp(-max(o-1.,0.)*.18));
      float sea=smoothstep(.42,.72,n(p*1.7+3.)*.65+n(p*4.+9.)*.35);c=mix(c,vec3(1.,.97,.88)*(1.-.3*sea)*(1.-.18*o*o),front*mo*(1.-smoothstep(.96,1.02,o))*mix(1.,veil,.6));}
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
      }` }));
  sky.frustumCulled = false; scene.add(sky);
  const hemi = new T.HemisphereLight('#dff1ff', '#8a9a62', 1.7), sun = new T.DirectionalLight('#fff1d2', 2.6);
  sun.castShadow = true; sun.shadow.mapSize.set(touch ? 1024 : 2048, touch ? 1024 : 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.06;
  scene.add(hemi, sun, sun.target);
  const TOD = {
    day: { a: '#3f93d2', b: '#d3eaf2', fog: '#cfe6ee', sun: '#fff1d2', si: 2.7, hs: '#dff1ff', hg: '#8a9a62', hi: 1.7, d: [0.5, 0.8, 0.42], l: 0 },
    eve: { a: '#4a5f9c', b: '#ffbf86', fog: '#f0b98e', sun: '#ff9c55', si: 2.6, hs: '#c4b3d8', hg: '#8a7458', hi: 1.9, d: [-0.82, 0.42, 0.3], l: 1.6, g: 0.3 },
    night: { a: '#070d20', b: '#1d2a48', fog: '#141d33', sun: '#9db4e6', si: 0.55, hs: '#5a6f9e', hg: '#2a3040', hi: 0.75, d: [0.45, 0.6, -0.5], l: 2.4, g: 1, c: 0.12 }
  };
  const X0 = D.x0, Y0 = D.y0, MW = (D.nx - 1) * D.s, MH = (D.ny - 1) * D.s, X1 = X0 + MW, Y1 = Y0 + MH;
  const sd = new T.Vector3(); let tod = 'day';
  // the work of opening comes in short pieces with a breath between them; n is the share done
  let t0 = performance.now(); const say = n => { $('lt').textContent = tr('ক্যাম্পাস বানানো হচ্ছে…') + ' ' + bn(Math.round(n * 100)) + '%'; }, pause = async n => { say(n * 0.6); if (performance.now() - t0 < 30) return; await new Promise(r => setTimeout(r)); t0 = performance.now(); };
  const W = await buildWorld(D, scene, pause), { H, M } = W; await pause(1);
  const setTod = k => { tod = k; const t = TOD[k], u = sky.material.uniforms; u.a.value.set(t.a); u.b.value.set(t.b); u.sc.value.set(t.sun); sd.set(...t.d).normalize(); u.s.value.copy(sd); scene.fog.color.set(t.fog); sun.color.set(t.sun); sun.intensity = t.si; hemi.color.set(t.hs); hemi.groundColor.set(t.hg); hemi.intensity = t.hi; u.cl.value = t.c || 1; u.mo.value = k === 'night' ? 1 : 0; W.lampMat.emissiveIntensity = t.l; W.lit(t.g || 0); $('bt').textContent = { day: tr('বিকাল করো'), eve: tr('রাত করো'), night: tr('দিন করো') }[k]; };
  setTod('day');

  // ---------- routing on the real road network
  const N = D.nodes, adj = N.map(() => []);
  D.edges.forEach(([a, b]) => { const l = Math.hypot(N[a][0] - N[b][0], N[a][1] - N[b][1]); adj[a].push([b, l]); adj[b].push([a, l]); });
  const spread = s => { // shortest distance from one node to all, with a binary heap
    const d = new Float64Array(N.length).fill(1e9), pr = new Int32Array(N.length).fill(-1), q = [[0, s]]; d[s] = 0;
    while (q.length) {
      const [c, u] = q[0], z = q.pop(); if (q.length) { let i = 0; for (;;) { let k = 2 * i + 1; if (k >= q.length) break; if (k + 1 < q.length && q[k + 1][0] < q[k][0]) k++; if (q[k][0] >= z[0]) break; q[i] = q[k]; i = k; } q[i] = z; }
      if (c > d[u]) continue;
      for (const [v, l] of adj[u]) if (c + l < d[v]) { d[v] = c + l; pr[v] = u; const n = [d[v], v]; let i = q.length; while (i) { const k = (i - 1) >> 1; if (q[k][0] <= n[0]) break; q[i] = q[k]; i = k; } q[i] = n; }
    }
    return { d, pr };
  };
  const route = (s, e) => {
    const { d, pr } = spread(s);
    const p = []; for (let i = e; i >= 0; i = pr[i]) p.unshift(N[i]);
    return { p, d: d[e] };
  };

  // ---------- actors
  const me = makePerson(...LOOK(0, 1)), rk = makeRickshaw(); scene.add(me, rk);
  const G = W.gate, P = { x: G.x - Math.cos(G.a) * 15, y: G.y - Math.sin(G.a) * 15, a: G.a, v: 0, ph: 0 };
  let mode = 'intro', prev = 'walk', auto = null, yaw = 0, pitch = 0.2, dist = 5, lastDrag = 0;
  const top = { x: 20, y: 30, d: 470 };
  const npc = [];
  { let s = 5; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
    const campus = N.map((n, i) => i).filter(i => W.inside(D.uni, N[i][0], N[i][1]) && adj[i].length);
    const cs = ['#c8402f', '#f2f0e6', '#3a6fb0', '#8a3f86', '#e0a526', '#4c8a55', '#d86f8e'];
    for (let i = 0; i < 34; i++) { const f = i % 2, g = makePerson(cs[i % 7], f ? cs[(i + 3) % 7] : '#2f3440', i % 3 ? null : '#553322', f), a = campus[(r() * campus.length) | 0]; scene.add(g); npc.push({ g, a, b: adj[a][0][0], t: r(), v: 1 + r() * 0.5, ph: r() * 6, o: 0.9 + r() * 0.5, h: 0 }); }
    for (let i = 0; i < 3; i++) { const g = makeRickshaw(), a = campus[(r() * campus.length) | 0]; scene.add(g); npc.push({ g, a, b: adj[a][0][0], t: 0, v: 2.8, ph: 0, o: 1.2, h: 0, rk: 1 }); }
  }
  const free = (x, y, r) => { for (let k = 0; k < 8; k++) if (M(x + Math.cos(k * 0.785) * r, y + Math.sin(k * 0.785) * r) & 1) return false; return true; };
  // how deep a spot is in something solid: 0 is free ground
  const depth = (x, y, r) => { let n = M(x, y) & 1 ? 8 : 0; for (let k = 0; k < 8; k++) if (M(x + Math.cos(k * 0.785) * r, y + Math.sin(k * 0.785) * r) & 1) n++; return n; };
  // road points that touch something solid step aside a little, so a rickshaw fits past
  N.forEach(n => { if (!depth(n[0], n[1], 0.8)) return; for (const q of [0.4, 0.8, 1.2, 1.6, 2]) for (let k = 0; k < 8; k++) { const x = n[0] + Math.cos(k * 0.785) * q, y = n[1] + Math.sin(k * 0.785) * q; if (!depth(x, y, 0.8)) { n[0] = x; n[1] = y; return; } } });
  // moves in short steps, so no speed can jump a wall; whoever is already stuck may only move outwards. 0 clear, 1 slid along, 2 stopped
  const shift = (dx, dy, r) => {
    const n = Math.ceil(Math.hypot(dx, dy) / 0.25) || 1; let hit = 0; dx /= n; dy /= n;
    for (let i = 0; i < n; i++) { const now = depth(P.x, P.y, r), ok = (x, y) => { const d = depth(x, y, r); return !d || d <= now; };
      if (ok(P.x + dx, P.y + dy)) { P.x += dx; P.y += dy; continue; } hit = 1; if (ok(P.x + dx, P.y)) P.x += dx; else if (ok(P.x, P.y + dy)) P.y += dy; else return 2; }
    return hit;
  };
  // how squarely a direction runs into what is ahead: 1 head on, 0 along it
  const facing = (c, s, r) => { let x = 0, y = 0; for (let k = 0; k < 24; k++) { const a = k * Math.PI / 12, u = Math.cos(a), v = Math.sin(a); for (const q of [r + 0.3, r + 1]) if (M(P.x + u * q, P.y + v * q) & 1) { x += u; y += v; } } const l = Math.hypot(x, y); return l < 0.5 ? 1 : (x * c + y * s) / l; };
  const shut = () => W.shut.some(s => { let d = 1e9; s.p.forEach((a, i) => { const b = s.p[(i + 1) % s.p.length], ux = b[0] - a[0], uy = b[1] - a[1], t = Math.max(0, Math.min(1, ((P.x - a[0]) * ux + (P.y - a[1]) * uy) / (ux * ux + uy * uy))); d = Math.min(d, Math.hypot(P.x - a[0] - ux * t, P.y - a[1] - uy * t)); }); return d < 3.5; });
  // free way from here to the nearest road, around buildings and walls
  const toRoad = r => {
    const x0 = Math.floor(P.x) + 0.5, y0 = Math.floor(P.y) + 0.5, K = (i, j) => i * 1000 + j, from = new Map([[K(0, 0), null]]), q = [[0, 0]]; let at = null;
    for (let n = 0; n < q.length && n < 90000; n++) { const [i, j] = q[n], x = x0 + i, y = y0 + j; if (M(x, y) & 2 && !(M(x, y) & 1)) { const m = W.nearNode(x, y); if (Math.hypot(N[m][0] - x, N[m][1] - y) < 3.2) { at = [i, j, m]; break; } }
      const d = depth(x, y, r); for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const a = i + u, b = j + v, k = K(a, b); if (Math.abs(a) > 400 || Math.abs(b) > 400 || from.has(k)) continue; const e = depth(x0 + a, y0 + b, r); if (e && e > d) continue; from.set(k, [i, j]); q.push([a, b]); } }
    if (!at) return null; const p = []; for (let c = [at[0], at[1]]; c; c = from.get(K(c[0], c[1]))) p.unshift([x0 + c[0], y0 + c[1]]);
    return { p: p.filter((_, i) => i % 3 === 2), node: at[2] };
  };

  // a rickshaw's way: the road's corners and kinks smoothed out, one line a little to the left of the middle wherever there is room, so that it runs straight
  const lane = p => {
    if (p.length < 2) return p; const q = [p[0].slice()]; for (let i = 1; i < p.length; i++) { const [a, b] = p[i - 1], [c, d] = p[i], n = Math.max(1, Math.round(Math.hypot(c - a, d - b) / 1.5)); for (let k = 1; k <= n; k++) q.push([a + (c - a) * k / n, b + (d - b) * k / n]); }
    const blur = (get, put, w, times) => { for (let t = 0; t < times; t++) { const v = q.map((_, i) => { const m = Math.min(w, i, q.length - 1 - i); let s = 0; for (let k = -m; k <= m; k++) s += get(i + k); return s / (2 * m + 1); }); v.forEach((x, i) => put(i, x)); } };
    const X = q.map(a => a[0]), Y = q.map(a => a[1]), raw = q.map(a => a.slice()); blur(i => X[i], (i, x) => { X[i] = x; }, 4, 3); blur(i => Y[i], (i, x) => { Y[i] = x; }, 4, 3);
    const side = X.map((x, i) => { const j = Math.min(X.length - 1, i + 1), k = Math.max(0, i - 1), l = Math.hypot(X[j] - X[k], Y[j] - Y[k]) || 1; return [-(Y[j] - Y[k]) / l, (X[j] - X[k]) / l]; }), off = X.map((x, i) => { const u = x + side[i][0] * 1.1, v = Y[i] + side[i][1] * 1.1; return M(u, v) & 2 && !depth(u, v, 0.9) ? 1.1 : 0; }); blur(i => off[i], (i, x) => { off[i] = x; }, 8, 2);
    return X.map((x, i) => { const e = i > X.length - 3 ? 0 : off[i], a = [x + side[i][0] * e, Y[i] + side[i][1] * e]; return !depth(a[0], a[1], 1) ? a : !depth(x, Y[i], 1) ? [x, Y[i]] : raw[i]; });
  };
  // ---------- input
  const keys = {}, joy = { x: 0, y: 0 };
  const map = { ArrowUp: 'f', KeyW: 'f', ArrowDown: 'b', KeyS: 'b', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ShiftLeft: 'run', ShiftRight: 'run' };
  addEventListener('keydown', e => {
    if (mode === 'intro' || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'Escape') { more(false); document.querySelectorAll('.sheet').forEach(s => s.hidden = true); return; }
    if (e.target.closest && e.target.closest('.sheet,.card,input,textarea')) return;
    if (mode === 'kick' || mode === 'bus') return;
    const k = map[e.code]; if (k) { keys[k] = 1; e.preventDefault(); }
    else if (!e.repeat && e.code === 'KeyR') setMode(mode === 'ride' ? 'walk' : 'ride');
    else if (e.code === 'Space' && mode === 'ride') { e.preventDefault(); boost(); }
    else if ((e.code === 'Space' || e.code === 'KeyF') && mode === 'walk') { e.preventDefault(); if (!e.repeat) ext.fight.punch(); }
    else if (!e.repeat && e.code === 'KeyM') setMode(mode === 'top' ? prev : 'top');
  });
  addEventListener('keyup', e => { const k = map[e.code]; if (k) keys[k] = 0; });
  addEventListener('blur', () => { for (const k in keys) keys[k] = 0; });
  const ptr = new Map(); let pinch = 0;
  cv.addEventListener('pointerdown', e => { cv.focus(); cv.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); pinch = 0; });
  cv.addEventListener('pointermove', e => {
    const p = ptr.get(e.pointerId); if (!p || mode === 'intro') return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY;
    if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom(pinch / d); pinch = d; return; }
    if (mode === 'top') { const k = top.d * 1.1 / innerHeight; top.x -= dx * k; top.y += dy * k * 1.2; top.x = Math.max(X0 + 100, Math.min(X1 - 100, top.x)); top.y = Math.max(Y0 + 100, Math.min(Y1 - 100, top.y)); }
    else { yaw -= dx * 0.006; pitch = Math.max(-0.12, Math.min(1.1, pitch + dy * 0.004)); lastDrag = performance.now(); }
  });
  for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, e => { ptr.delete(e.pointerId); pinch = 0; });
  const zoom = k => { if (mode === 'top') top.d = Math.max(90, Math.min(1500, top.d * k)); else dist = Math.max(mode === 'bus' ? 9 : 2.6, Math.min(mode === 'bus' ? 24 : 16, dist * k)); };
  cv.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(e.deltaY * 0.001)); }, { passive: false });
  { const j = $('joy'), b = j.firstElementChild; let id = null;
    const mv = e => { const r = j.getBoundingClientRect(); let x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } joy.x = x; joy.y = -y; b.style.transform = `translate(${x * 36}px,${y * 36}px)`; };
    j.addEventListener('pointerdown', e => { id = e.pointerId; j.setPointerCapture(id); mv(e); }); j.addEventListener('pointermove', e => e.pointerId === id && mv(e));
    for (const t of ['pointerup', 'pointercancel']) j.addEventListener(t, () => { id = null; joy.x = joy.y = 0; b.style.transform = ''; }); }

  // ---------- modes and HUD
  let hintT; const hint = (s, ms = 6000) => { $('hint').textContent = tr(s); $('hint').hidden = !s; clearTimeout(hintT); if (s && ms) hintT = setTimeout(() => $('hint').hidden = true, ms); };
  const ctl = { walk: 'গোল জয়স্টিকটা চেপে সামনে ঠেলো, ডানে-বাঁয়ে ঠেললে ঘুরবে। পুরোটা ঠেললে দৌড়াবে।', ride: 'জয়স্টিক সামনে ঠেললে রিকশা চলবে, ডানে-বাঁয়ে ঠেললে ঘুরবে। জোরে যেতে নাইট্রো চাপো।', top: 'টেনে সরাও, জুম করো। কোনো জায়গার নামে চাপ দিলে সেখানে যাবে।' };
  // ---------- drone tour: circles each place, then flies on to the next one by itself
  const drone = { t: 0, i: 0, stop: false, x: 0, y: 0, a: 0, z: 0 };
  const tour = (() => {
    const at = (s, r, h) => { const p = W.places.find(p => p.name.includes(s)); if (!p) return null; const b = D.b.find(b => b.n === p.name), e = b ? Math.max(...b.p.map(a => Math.hypot(a[0] - p.x, a[1] - p.y))) : 0; return { name: p.name, x: p.x, y: p.y, gz: H(p.x, p.y), top: p.top, r: Math.max(r || 50, e + 34), h: h || 13 }; };
    const L = [at('জুলাই ৩৬', 36, 7), at('বায়োটেকনোলজি অনুষদ'), at('প্রফেসরস'), at('প্রশাসনিক', 56), at('কৃষি প্রকৌশল', 56), at('কৃষি অর্থনীতি', 56), at('ভেটেরিনারি অনুষদ (পুরোনো'), at('কৃষি অনুষদ', 56), at('মাৎস্য', 56), at('সাইফুর'), at('ওসমানী', 56), at('জিয়া', 56), at('শাহজালাল', 56), at('শাহপরাণ', 62), at('পানির ট্যাংক', 48, 8), at('ভেটেরিনারি অনুষদ (নতুন', 56), at('কেন্দ্রীয় অডিটোরিয়াম'), at('দুররে সামাদ', 56), at('সুহাসিনী', 56)].filter(Boolean);
    const turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)), n = L.length;
    L.forEach((s, i) => { const q = L[(i + n - 1) % n]; s.d = Math.hypot(s.x - q.x, s.y - q.y); s.f = i ? Math.atan2(q.y - s.y, q.x - s.x) : G.a + Math.PI; }); // stand on the side we come from
    let t = 0; L.forEach((s, i) => { s.turn = turn(s.f, L[(i + 1) % n].f); s.t0 = t; s.stay = Math.max(3.2, Math.abs(s.turn) / 0.5, Math.abs(s.turn) * s.r / 35); const q = L[(i + 1) % n]; s.fly = 1.6 + (q.d + Math.abs(q.r - s.r)) / 24; t += s.stay + s.fly; });
    return { L, len: t };
  })();
  const ease = t => t * t * (3 - 2 * t);
  const roof = (x, y) => { let z = H(x, y) + 24; for (const [u, v] of [[0, 0], [9, 0], [-9, 0], [0, 9], [0, -9]]) for (const b of cell.get(Math.floor((x + u) / 20) + '_' + Math.floor((y + v) / 20)) || []) if (z < b.top + 7 && W.inside(b.p, x + u, y + v)) z = b.top + 7; return z; };
  const flyTo = dt => {
    if (!drone.stop) drone.t = (drone.t + dt) % tour.len; const L = tour.L; let i = 0; while (i < L.length - 1 && L[i + 1].t0 <= drone.t) i++;
    const s = L[i], e = L[(i + 1) % L.length], u = drone.t - s.t0, k = u < s.stay ? 0 : ease((u - s.stay) / s.fly), mix = (a, b) => a + (b - a) * k;
    if (performance.now() - lastDrag > 1500 && !ptr.size) yaw *= Math.exp(-dt * 1.5);
    const f = s.f + s.turn * ease(Math.min(1, u / s.stay)) + yaw, r = mix(s.r, e.r) * (cam.aspect < 0.8 ? 1.15 : 1), x = mix(s.x, e.x), y = mix(s.y, e.y); drone.x = x; drone.y = y;
    const px = x + Math.cos(f) * r, py = y + Math.sin(f) * r; cp.set(px, Math.max(mix(s.top + s.h, e.top + e.h), i || k ? roof(px, py) : 0), -py); ct.set(x, mix((s.gz + s.top) / 2, (e.gz + e.top) / 2), -y);
    const j = k > 0.5 ? (i + 1) % L.length : i; if (drone.i !== j || drone.fresh) { drone.i = j; drone.fresh = false; $('wn').textContent = pn(L[j].name); $('ws').textContent = tr('ড্রোন ভিউ ') + bn(j + 1) + '/' + bn(L.length); }
  };
  const ext = { lock: false, path: null, race: null, frame: null }; // set by live.js while a race is on
  // the side buttons fade to half after 10 s, and come back when touched
  let dimT; const wake = () => { $('side').classList.remove('dim'); clearTimeout(dimT); if ($('more').hidden) dimT = setTimeout(() => $('side').classList.add('dim'), 10000); };
  // everything but the four main buttons sits behind the three dots; a choice or a touch anywhere else closes them
  const more = on => { $('more').hidden = !on; $('bm').setAttribute('aria-expanded', on); wake(); };
  $('bm').onclick = () => more($('more').hidden); $('more').addEventListener('click', () => more(false));
  addEventListener('pointerdown', e => { if (!$('more').hidden && !$('mb').contains(e.target)) more(false); }, true);
  for (const e of ['pointerdown', 'pointerleave', 'focusin']) $('side').addEventListener(e, wake);
  const setMode = (m, force) => { // force: the way out of the bus once it stands, or a game that has begun
    if (ext.race && (m === 'walk' || m === 'drone' || m === 'cafe')) return hint(tr('রেস চলছে। আগে রেস শেষ করো বা ছেড়ে দাও।'), 4000);
    if (mode === 'bus' && m !== 'bus' && !force && ext.bus.seat >= 0) return m === 'walk' || m === 'ride' ? ext.bus.ask() : hint(tr('বাসে আছো। আগে "বাস থেকে নামো" চাপো।'), 4000);
    const inBus = m === 'bus'; if (mode === 'bus' && !inBus) { mode = 'walk'; ext.bus.off(); snap = true; }
    const air = m === 'top' || m === 'drone' || m === 'cafe' || m === 'kick', inn = m === 'cafe'; if (mode === 'kick' && m !== 'kick') { ext.kick.leave(); snap = true; } if (inn || mode === 'cafe') { snap = true; yaw = 0; pitch = 0.2; } if (ext.cafe && inn !== (mode === 'cafe')) ext.cafe.turn(inn); if (!air && !inBus) prev = m; if (inBus) prev = 'walk'; mode = m; P.v = 0;
    $('hud').classList.toggle('incafe', inn); $('hud').classList.toggle('inkick', m === 'kick'); if (inn || inBus || m === 'kick') auto = null;
    kn.t = kn.r = kn.z = P.bump = 0; if (m === 'drone') { drone.t = 0; drone.stop = false; drone.fresh = snap = true; yaw = 0; auto = null; $('dp').textContent = tr('থামাও'); } $('dp').hidden = m !== 'drone'; $('nb').hidden = m !== 'ride'; if (m === 'ride') { nitro.on = 0; nitro.full = 1; Snd.play('bell', { vol: 0.5, same: 1 }); }
    $('intro').hidden = true; $('hud').hidden = false; wake(); for (const [i, k] of [['mw', 'walk'], ['mr', 'ride'], ['mt', 'top'], ['md', 'drone']]) $(i).setAttribute('aria-pressed', k === m);
    $('joy').classList.toggle('on', !air && !inBus); $('mini').hidden = m === 'top'; if (m === 'top') where();
    if (m === 'ride') { // put the rickshaw on the road
      const n = W.nearNode(P.x, P.y), o = adj[n][0][0]; if (Math.hypot(N[n][0] - P.x, N[n][1] - P.y) > 4) { P.x = N[n][0]; P.y = N[n][1]; P.a = Math.atan2(N[o][1] - P.y, N[o][0] - P.x); } }
    if (!air) { yaw = 0; pitch = inBus ? 0.34 : 0.2; dist = inBus ? 17 : m === 'ride' ? 6.5 : 5; }
    if (!auto || air) hint(ctl[m] || '', 7000); if (ext.duo) ext.duo.turned(m); cv.focus();
  };
  const go = pl => {
    if (ext.race) return; if (mode === 'bus') { $('places').hidden = true; return hint(tr('বাসে আছো। আগে "বাস থেকে নামো" চাপো।'), 4000); } if (ext.led) { $('places').hidden = true; return ext.duo.want(pl); } if (ext.lock) { $('places').hidden = true; return hint(tr('এখন রিকশা চালাচ্ছে অন্যজন। নিজে চালাতে আগে "হাঁটা", তারপর "রিকশা" চাপো।'), 5000); }
    $('places').hidden = true; if (mode === 'top' || mode === 'intro' || mode === 'drone' || mode === 'cafe' || mode === 'kick') setMode(prev);
    const w = toRoad(prev === 'ride' ? 0.8 : 0.35), s = w ? w.node : W.nearNode(P.x, P.y), r = route(s, pl.node); if (!w) { P.x = N[s][0]; P.y = N[s][1]; snap = true; } const way = (w ? w.p : []).concat(r.p); auto = { p: prev === 'ride' ? lane([[P.x, P.y]].concat(way)) : way, i: 0, pl, st: 0 }; yaw = 0; hint(pn(pl.name) + tr(' যাচ্ছি। নিজে চালাতে যেকোনো দিকে চাপ দাও।'), 5000);
  };
  $('gw').onclick = () => setMode('walk'); $('gr').onclick = () => setMode('ride'); $('mw').onclick = () => setMode('walk'); $('mr').onclick = () => setMode('ride');
  $('mt').onclick = () => setMode('top'); $('mini').onclick = () => setMode('top'); $('bt').onclick = () => setTod({ day: 'eve', eve: 'night', night: 'day' }[tod]);
  $('md').onclick = $('gd').onclick = () => setMode('drone'); $('dp').onclick = () => { drone.stop = !drone.stop; $('dp').textContent = drone.stop ? tr('আবার চালাও') : tr('থামাও'); };
  $('nb').addEventListener('pointerdown', e => { e.preventDefault(); boost(); }); $('nb').onclick = () => boost();
  $('px').onclick = () => { $('places').hidden = true; $('bp').focus(); };
  $('bp').onclick = () => {
    if (ext.race) return; document.querySelectorAll('.sheet').forEach(s => s.hidden = true);
    const { d: far } = spread(W.nearNode(P.x, P.y)), l = $('plist'); l.textContent = '';
    W.places.map(p => ({ p, d: far[p.node] })).sort((a, b) => a.d - b.d).forEach(({ p, d }) => { const b = document.createElement('button'), n = document.createElement('span'), i = document.createElement('i'); n.textContent = p.num ? pn(p.name) + tr(' (নাম বসানো বাকি)') : pn(p.name); i.textContent = bn(Math.round(d / 10) * 10) + tr(' মি'); b.append(n, i); b.onclick = () => go(p); l.append(b); });
    $('places').hidden = false; l.firstChild.focus();
  };
  // floating names
  const tags = W.places.map(p => { const e = document.createElement('span'); e.textContent = p.num ? bn(p.num) : pn(p.name); e.className = p.num ? 'n' : p.k === 'gate' ? 'g' : ''; e.onclick = () => mode === 'top' && go(p); $('tags').append(e); return { p, e, v: new T.Vector3(p.x, p.top, -p.y), w: 0 }; });
  const drawTags = () => {
    const w = innerWidth, h = innerHeight, far = mode === 'walk' || mode === 'ride' || mode === 'bus' ? 130 : mode === 'drone' ? 260 : mode === 'cafe' || mode === 'kick' ? 0 : 1e4, used = [];
    tags.forEach(t => { if (!t.w) t.w = t.e.offsetWidth; t.d = cam.position.distanceTo(t.v); });
    [...tags].sort((a, b) => (a.p.num ? 1 : 0) - (b.p.num ? 1 : 0) || a.d - b.d).forEach(t => {
      const q = t.v.clone().project(cam), x = (q.x + 1) / 2 * w - t.w / 2, y = (1 - q.y) / 2 * h - 14;
      let ok = q.z < 1 && t.d < (t.p.num && far < 1e4 ? 70 : far) && x > -t.w && x < w && y > -20 && y < h && !(mode === 'intro' && t.p.num);
      if (ok && used.some(u => x < u[0] + u[2] + 4 && x + t.w + 4 > u[0] && Math.abs(y - u[1]) < 28)) ok = false;
      if (ok) used.push([x, y, t.w]);
      t.e.style.display = ok ? '' : 'none'; t.e.style.pointerEvents = mode === 'top' ? 'auto' : 'none'; if (ok) t.e.style.transform = `translate(${x | 0}px,${y | 0}px)`;
    });
  };
  // minimap: static picture once, arrow each frame
  const mc = $('mc'), mg = mc.getContext('2d'), base = document.createElement('canvas'), K = 1.5; base.width = MW * K; base.height = MH * K;
  { const g = base.getContext('2d'); g.fillStyle = '#a9b98a'; g.fillRect(0, 0, base.width, base.height); g.setTransform(K, 0, 0, -K, -D.x0 * K, base.height + D.y0 * K); g.lineCap = g.lineJoin = 'round';
    W.path(g, D.uni, 1); g.fillStyle = '#8fc068'; g.fill(); W.path(g, D.park, 1); g.fillStyle = '#6fa352'; g.fill(); W.path(g, D.pitch, 1); g.fillStyle = '#b7e07c'; g.fill(); D.ponds.forEach(q => { W.path(g, q.p, 1); g.fillStyle = '#4ba3b5'; g.fill(); });
    D.roads.forEach(r => { W.path(g, r.p); g.strokeStyle = '#fffdf4'; g.lineWidth = r.w + 1; g.stroke(); }); D.b.forEach(b => { W.path(g, b.p, 1); g.fillStyle = b.u ? '#c8402f' : '#8d927c'; g.fill(); }); }
  const drawMini = () => {
    const Q = P; { const P = mode === 'drone' ? { x: cam.position.x, y: -cam.position.z, a: Math.atan2(cam.position.z - look.z, look.x - cam.position.x) } : Q;
    const w = mc.clientWidth, h = mc.clientHeight, r = Math.min(2, devicePixelRatio); if (mc.width !== (w * r | 0)) { mc.width = w * r | 0; mc.height = h * r | 0; }
    const z = 0.55 * r; mg.setTransform(1, 0, 0, 1, 0, 0); mg.fillStyle = '#a9b98a'; mg.fillRect(0, 0, mc.width, mc.height); mg.translate(mc.width / 2, mc.height / 2); mg.scale(z, z);
    mg.drawImage(base, -(P.x - D.x0), -(Y1 - P.y), MW, MH);
    if (auto) { mg.strokeStyle = '#d3222a'; mg.lineWidth = 6; mg.beginPath(); mg.moveTo(0, 0); for (let i = auto.i; i < auto.p.length; i++) mg.lineTo(auto.p[i][0] - P.x, P.y - auto.p[i][1]); mg.stroke(); }
    if (ext.path) { mg.strokeStyle = '#d3222a'; mg.lineWidth = 6; mg.beginPath(); ext.path.forEach((p, i) => i ? mg.lineTo(p[0] - P.x, P.y - p[1]) : mg.moveTo(p[0] - P.x, P.y - p[1])); mg.stroke(); }
    mg.rotate(-P.a); mg.scale(1 / z * r, 1 / z * r); mg.fillStyle = '#12261c'; mg.strokeStyle = '#fff'; mg.lineWidth = 2; mg.beginPath(); mg.moveTo(9, 0); mg.lineTo(-7, 6); mg.lineTo(-3, 0); mg.lineTo(-7, -6); mg.closePath(); mg.fill(); mg.stroke(); }
  };
  const segD = (p, x, y) => { let m = 1e9; for (let i = 0; i < p.length - 1; i++) { const [a, b] = p[i], dx = p[i + 1][0] - a, dy = p[i + 1][1] - b, t = Math.max(0, Math.min(1, ((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy || 1))); m = Math.min(m, Math.hypot(x - a - dx * t, y - b - dy * t)); } return m; };
  const where = () => {
    let r = null, d = 7; D.roads.forEach(q => { const k = segD(q.p, P.x, P.y); if (k < d && (q.n || !r)) { r = q; if (!q.n) return; d = k; } });
    const inU = W.inside(D.uni, P.x, P.y), pl = W.places.filter(p => !p.num).map(p => [Math.hypot(p.x - P.x, p.y - P.y), p]).sort((a, b) => a[0] - b[0])[0];
    $('wn').textContent = r && pn(r.n) || (r ? (inU ? tr('ক্যাম্পাসের ভেতরের রাস্তা') : tr('ক্যাম্পাসের বাইরের রাস্তা')) : inU ? tr('ক্যাম্পাসের ভেতরে') : tr('ক্যাম্পাসের বাইরে'));
    $('ws').textContent = tr('কাছেই: ') + pn(pl[1].name) + ', ' + bn(Math.round(pl[0] / 5) * 5) + tr(' মি');
  };

  // ---------- movement
  const nitro = { on: 0, full: 1 }; // seconds left, and how full the tank is (0 to 1)
  const boost = () => { if (mode !== 'ride' || ext.lock || nitro.on > 0) return; if (nitro.full < 1) return; nitro.on = 3; Snd.play('swish', { rate: 0.55, vol: 0.9 }); };
  const nitroTick = dt => {
    if (nitro.on > 0) { nitro.on = Math.max(0, nitro.on - dt); nitro.full = nitro.on / 3; } else nitro.full = Math.min(1, nitro.full + dt / 6);
    const b = $('nb'), hot = nitro.on > 0; b.style.setProperty('--f', Math.round(nitro.full * 100) + '%'); if (b.classList.contains('hot') !== hot) b.classList.toggle('hot', hot); const off = !hot && nitro.full < 1; if (b.disabled !== off) b.disabled = off;
    const f = (cam.aspect < 0.8 ? 70 : 58) + (hot && !calm ? 14 : 0) - (mode === 'kick' ? ext.kick.zoom : 0); if (Math.abs(cam.fov - f) > 0.05) { cam.fov += (f - cam.fov) * (1 - Math.exp(-dt * 4)); cam.updateProjectionMatrix(); }
  };
  // crashes: whoever is hit is thrown aside. A rickshaw spins, somebody on foot stays upright and slides away
  const kn = { t: 0, len: 1, x: 0, y: 0, r: 0, z: 0, turn: 0, safe: 0 };
  const knock = (dx, dy, v) => {
    if (kn.safe > 0) return false; const l = Math.hypot(dx, dy) || 1, foot = mode === 'walk', q = foot ? 5 + Math.min(17, v) * 0.15 : 7 + Math.min(17, v) * 0.4;
    kn.x = dx / l * q; kn.y = dy / l * q; kn.t = kn.len = 0.9; kn.safe = 1.4; kn.turn = calm || foot ? 0 : (dx * Math.sin(P.a) - dy * Math.cos(P.a) > 0 ? -1 : 1) * Math.PI * 2; P.v = 0; nitro.on = 0; Snd.play(foot ? 'fall' : 'crash', { vol: foot ? 0.8 : 0.6 }); Snd.say('dekhe', { gap: 8 }); return true;
  };
  const fly = dt => {
    kn.t = Math.max(0, kn.t - dt); const u = kn.t / kn.len; shift(kn.x * u * dt, kn.y * u * dt, mode === 'ride' ? 0.8 : 0.35);
    kn.r = kn.turn * (1 - u * u); kn.z = kn.turn ? Math.sin(Math.PI * u) * 0.5 : mode === 'walk' ? Math.sin(Math.PI * u) * 0.18 : 0; if (!kn.t) kn.r = kn.z = 0;
  };
  // does my rickshaw touch another one standing at angle h, or, without h, somebody on foot?
  const hits = (x, y, h) => {
    const dx = x - P.x, dy = y - P.y, foot = h == null, apart = (a, o) => { const c = Math.cos(a), s = Math.sin(a), k = Math.abs(Math.cos(o)), q = Math.abs(Math.sin(o)); return Math.abs(dx * c + dy * s) > 1.25 + (foot ? 0.45 : 1.25 * k + 0.65 * q) || Math.abs(dy * c - dx * s) > 0.65 + (foot ? 0.45 : 1.25 * q + 0.65 * k); };
    return !apart(P.a, (h || 0) - P.a) && (foot || !apart(h, P.a - h));
  };
  // am I the one driving into the other, or are they driving into me? Counts only the speed towards each other
  const rams = (x, y, h, w) => { const l = Math.hypot(x - P.x, y - P.y) || 1, ux = (x - P.x) / l, uy = (y - P.y) / l; return P.v * (Math.cos(P.a) * ux + Math.sin(P.a) * uy) >= -w * (Math.cos(h) * ux + Math.sin(h) * uy) - 0.3; };
  const crashNpc = () => npc.forEach(n => {
    if (!n.g.visible || n.hit > 0) return; const x = n.g.position.x, y = -n.g.position.z, v = Math.abs(P.v); if (v < 0.5 || !hits(x, y, n.rk ? n.h : null)) return;
    if (!n.rk || rams(x, y, n.h, n.v)) { n.hit = 1.8; Snd.play(n.rk ? 'crash' : 'fall', { vol: 0.55 }); const dx = x - P.x + Math.cos(P.a), dy = y - P.y + Math.sin(P.a), l = Math.hypot(dx, dy) || 1; n.kx = dx / l * 3.2; n.ky = dy / l * 3.2; P.v *= 0.88; } else knock(P.x - x + Math.cos(n.h), P.y - y + Math.sin(n.h), n.v);
  });
  const step = dt => {
    if (ext.led) { P.ph += Math.abs(P.v) * dt * 1.6; auto = null; return; } // beside the driver: duo.js moves me
    kn.safe = Math.max(0, kn.safe - dt); if (kn.t > 0) { fly(dt); if (kn.turn || mode === 'walk') { P.v = 0; return; } }
    P.bump = Math.max(0, (P.bump || 0) - dt);
    if (mode === 'ride' && !ext.lock) crashNpc();
    let f = (keys.f || 0) - (keys.b || 0) + joy.y, s = (keys.r || 0) - (keys.l || 0) + joy.x; if (ext.lock || (ext.fight && ext.fight.down)) { f = s = 0; auto = null; } const man = Math.abs(f) + Math.abs(s) > 0.15, ride = mode === 'ride';
    if (man && auto) { auto = null; hint(ctl[mode], 4000); }
    let want = 0, dir = P.a;
    if (auto) {
      const p = auto.p; while (auto.i < p.length && Math.hypot(p[auto.i][0] - P.x, p[auto.i][1] - P.y) < (ride ? 3 : 1.8)) auto.i++;
      if (ride) { let j = auto.i, b = 1e9; for (let i = auto.i; i < Math.min(p.length, auto.i + 9); i++) { const l = Math.hypot(p[i][0] - P.x, p[i][1] - P.y); if (l < b) { b = l; j = i; } } if (b < 6) auto.i = j; } // a corner cut short is not driven back to
      if (auto.i >= p.length) { hint(pn(auto.pl.name) + tr(' চলে এসেছি।'), 5000); auto = null; }
      else if (ride) { // looks a few metres ahead along the way, so corners become curves
        let q = p[auto.i]; for (const far of auto.st > 0.15 ? [0] : [5, 3.6, 2.4]) { // as far ahead as the straight line there is free
          let x = P.x, y = P.y, left = far; q = p[auto.i]; for (let i = auto.i; left && i < p.length; i++) { const l = Math.hypot(p[i][0] - x, p[i][1] - y); if (l >= left) { q = [x + (p[i][0] - x) * left / l, y + (p[i][1] - y) * left / l]; break; } left -= l; q = p[i]; [x, y] = p[i]; }
          const u = q[0] - P.x, v = q[1] - P.y; if (![0.25, 0.5, 0.75, 1].some(k => depth(P.x + u * k, P.y + v * k, 0.95))) break; }
        dir = Math.atan2(q[1] - P.y, q[0] - P.x); const d = Math.atan2(Math.sin(dir - P.a), Math.cos(dir - P.a)); want = (nitro.on > 0 ? 13 : 8) * Math.max(0.25, Math.min(1, 1.15 - Math.abs(d) * 0.9)); P.a += Math.max(-dt * 2, Math.min(dt * 2, d * (1 - Math.exp(-dt * 4)))); P.steer = Math.max(-0.45, Math.min(0.45, d * 0.8));
      } else { dir = Math.atan2(p[auto.i][1] - P.y, p[auto.i][0] - P.x); const off = Math.abs(Math.atan2(Math.sin(dir - P.a), Math.cos(dir - P.a))); want = 3.4 * (off > 1 ? 0.25 : off > 0.4 ? 0.6 : 1); P.a = lerpA(P.a, dir, 1 - Math.exp(-dt * 7)); }
    } else if (ride) {
      want = f > 0 ? 9 * Math.min(1, f) : f < 0 ? 2 * f : 0; if (nitro.on > 0 && f >= 0) want = 17; if (ext.race && !(M(P.x, P.y) & 2)) want *= 0.5; /* grass slows a racer */ P.a -= s * dt * 1.5 * Math.min(1, Math.abs(P.v) / 2.5) * (P.v < 0 ? -1 : 1); rk.userData.front.rotation.y = -s * 0.45;
    } else if (man) {
      // sideways turns walker and view together, so one stick is enough
      P.cam = (P.cam ?? P.a) - s * Math.abs(s) * dt * 2.1; P.a = lerpA(P.a, P.cam, 1 - Math.exp(-dt * 10));
      want = f > 0.12 ? (keys.run || joy.y > 0.9 ? 6.5 : 3.4 * Math.min(1, f + 0.2)) : f < -0.3 ? -1.8 : 0;
    }
    if (P.bump > 0) want = 0;
    P.v += (want - P.v) * (1 - Math.exp(-dt * (ride ? (nitro.on > 0 ? 3.5 : 1.8) : 9)));
    const m = P.v * dt, r = ride ? 0.8 : 0.35, was = P.v, ox = P.x, oy = P.y, hit = m ? shift(Math.cos(P.a) * m, Math.sin(P.a) * m, r) : 0;
    if (hit) {
      const g = Math.sign(m), sq = facing(Math.cos(P.a) * g, Math.sin(P.a) * g, r);
      if (auto) { auto.st += dt * (Math.hypot(P.x - ox, P.y - oy) < Math.abs(m) * 0.4 ? 1 : 0.2); if (auto.st > 1.2) { auto.st = 0; const q = auto.p[auto.i]; if (q) { P.x = q[0]; P.y = q[1]; } } }
      else if (ride && Math.abs(was) > 2.5 && (hit === 2 || sq > 0.6)) { Snd.play('crash', { vol: 0.4 }); P.v = -g * Math.max(3.2, Math.min(7, Math.abs(was) * 0.45)); P.bump = 0.55; nitro.on = 0; } // bounces back
      else if (hit === 2) P.v = 0; else if (ride) P.v *= Math.exp(-dt * 2.5 * Math.max(0, sq));
      if (!auto && shut()) hint(tr('এটা সংরক্ষিত এলাকা। ভেতরে ঢোকা যাবে না।'), 3000);
    } else if (auto) auto.st = Math.max(0, auto.st - dt * 0.3);
    P.x = Math.max(X0 + 6, Math.min(X1 - 6, P.x)); P.y = Math.max(Y0 + 6, Math.min(Y1 - 6, P.y));
    { const w = Math.floor(P.ph / Math.PI); P.ph += Math.abs(m) * (ride ? 1.6 : 2.3); if (!ride && Math.floor(P.ph / Math.PI) !== w) Snd.play('step', { vol: 0.22 }); }
  };
  const tilt = (o, x, y, a, l) => { const p = Math.atan2(H(x + Math.cos(a) * l, y + Math.sin(a) * l) - H(x - Math.cos(a) * l, y - Math.sin(a) * l), 2 * l); o.rotation.order = 'YXZ'; o.rotation.x = -p; };
  const roll = (u, ph) => { u.wheels.forEach(w => w.rotation.x = ph * 1.8); const q = u.puller.userData, s = Math.sin(ph) * 0.36; q.L.rotation.x = -0.95 + s; q.R.rotation.x = -0.95 - s; q.L.knee.rotation.x = 0.8 - Math.cos(ph) * 0.3 - s * 0.6; q.R.knee.rotation.x = 0.8 + Math.cos(ph) * 0.3 + s * 0.6; };
  const actors = dt => {
    const ride = mode === 'ride' || ((mode === 'top' || mode === 'drone') && prev === 'ride'), z = H(P.x, P.y) + 0.08 + kn.z, fa = P.a + kn.r;
    rk.visible = ride; if (ride) { rk.position.set(P.x, z, -P.y); rk.rotation.y = fa + Math.PI / 2; tilt(rk, P.x, P.y, P.a, 1); roll(rk.userData, P.ph); if (auto || ext.led) rk.userData.front.rotation.y = P.steer || 0; }
    const u = me.userData;
    me.visible = mode !== 'kick'; if (ride) { sit(me, rk); me.position.x = ext.seat || 0; } else if (mode === 'bus') ext.bus.mine(me);
    else { if (me.parent !== scene) scene.add(me); me.position.set(P.x, z, -P.y); me.rotation.y = P.a + Math.PI / 2; me.rotation.order = 'YXZ'; me.rotation.x = kn.t > 0 ? -0.22 * Math.sin(Math.PI * kn.t / kn.len) : 0; swing(u, P.ph, Math.min(1, Math.abs(P.v) / 3.4) * 0.75); }
    npc.forEach(n => {
      const A = N[n.a], B = N[n.b], L = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1; n.t += n.v * dt / L; n.ph += n.v * dt * (n.rk ? 1.6 : 2.6);
      if (n.t >= 1) { n.t = 0; const o = adj[n.b].map(e => e[0]).filter(i => i !== n.a && W.inside(D.uni, N[i][0], N[i][1])); const nx = o.length ? o[(n.ph * 97 | 0) % o.length] : n.a; n.a = n.b; n.b = nx; return; }
      const a = Math.atan2(B[1] - A[1], B[0] - A[0]); n.h = n.h ? lerpA(n.h, a, Math.min(1, dt * 5)) : a;
      const x = A[0] + (B[0] - A[0]) * n.t + Math.sin(n.h) * n.o, y = A[1] + (B[1] - A[1]) * n.t - Math.cos(n.h) * n.o; let h = n.h; if (n.rk) { const u = x - n.x, v = y - n.y, l = Math.hypot(u, v); if (l > 0.004 && l < 1) n.d = n.d == null ? n.h : lerpA(n.d, Math.atan2(v, u), Math.min(1, dt * 8)); n.x = x; n.y = y; h = n.d ?? n.h; } // a rickshaw points where it goes
      n.g.position.set(x, H(x, y) + 0.08, -y); n.g.rotation.y = h + Math.PI / 2;
      if (n.hit > 0) { n.hit = Math.max(0, n.hit - dt); const u = 1 - n.hit / 1.8, o = Math.sin(Math.PI * Math.sqrt(u)); n.g.position.x += n.kx * o; n.g.position.z -= n.ky * o; if (n.rk && !calm && u < 0.5) n.g.rotation.y += u * 4 * Math.PI; }
      n.g.visible = Math.hypot(x - cam.position.x, y + cam.position.z) < 160; if (n.g.visible) n.rk ? (tilt(n.g, x, y, h, 1), roll(n.g.userData, n.ph)) : swing(n.g.userData, n.ph, 0.55);
    });
  };
  const cp = new T.Vector3(), ct = new T.Vector3(), look = new T.Vector3(); let snap = true, orb = 2.2;
  const camera = dt => {
    let k = 1 - Math.exp(-dt * 5);
    if (mode === 'intro') { if (!calm) orb += dt * 0.035; cp.set(-10 + Math.cos(orb) * 215, 105, 20 - Math.sin(orb) * 215); ct.set(-10, innerWidth > innerHeight ? -45 : -60, 20); snap = true; }
    else if (mode === 'top') { cp.set(top.x, top.d, -top.y + top.d * 0.35); ct.set(top.x, 0, -top.y); k = 1 - Math.exp(-dt * 7); }
    else if (mode === 'cafe') { if (performance.now() - lastDrag > 4000 && !ptr.size) yaw *= Math.exp(-dt); ext.cafe.eye(yaw, pitch, cp, ct); k = 1 - Math.exp(-dt * 8); }
    else if (mode === 'kick') { ext.kick.eye(cp, ct); k = 1 - Math.exp(-dt * 6); }
    else if (mode === 'bus' && ext.bus.inside) { ext.bus.eye(yaw, pitch, cp, ct); snap = true; }
    else if (mode === 'drone') { flyTo(dt); k = 1 - Math.exp(-dt * 1.8); }
    else {
      const moving = Math.abs(P.v) > 0.4;
      if (P.cam == null) P.cam = P.a;
      if (mode === 'ride' || mode === 'bus' || auto) P.cam = lerpA(P.cam, P.a, 1 - Math.exp(-dt * 2.6));
      if (mode === 'walk' && !auto) { P.cam += yaw; yaw = 0; } else if (moving && !ptr.size && performance.now() - lastDrag > 1500) yaw *= Math.exp(-dt * 1.5);
      const a = P.cam + yaw, hy = H(P.x, P.y) + (mode === 'bus' ? 2.5 : mode === 'ride' ? 1.7 : 1.55); let d = dist;
      const at = q => [P.x - Math.cos(a) * Math.cos(pitch) * q, P.y - Math.sin(a) * Math.cos(pitch) * q];
      for (let q = 0.8; q <= dist; q += 0.4) { const [x, y] = at(q); if (blocked(x, y, hy + Math.sin(pitch) * q) || leafy(x, y, hy + Math.sin(pitch) * q)) { d = Math.max(0.9, q - 0.5); break; } }
      const [x, y] = at(d); cp.set(x, Math.max(hy + Math.sin(pitch) * d + 0.25, H(x, y) + 0.5), -y); ct.set(P.x + Math.cos(a) * 2, hy, -(P.y + Math.sin(a) * 2)); k = 1 - Math.exp(-dt * 12);
    }
    if (snap) { cam.position.copy(cp); look.copy(ct); snap = mode === 'intro'; } else { cam.position.lerp(cp, k); look.lerp(ct, k); }
    cam.lookAt(look); sky.position.copy(cam.position);
    const wide = mode === 'intro' || mode === 'top' || mode === 'drone', s = wide ? 300 : mode === 'kick' ? 18 : 70, c = sun.shadow.camera;
    if (c.right !== s) { c.left = c.bottom = -s; c.right = c.top = s; c.near = 10; c.far = 1400; c.updateProjectionMatrix(); }
    // snap the shadow frame to whole steps so shadows do not shimmer
    const st = s / 64, fx = Math.round((wide ? look.x : P.x) / st) * st, fz = Math.round((wide ? look.z : -P.y) / st) * st; sun.target.position.set(fx, 0, fz); sun.position.set(fx + sd.x * 600, sd.y * 600, fz + sd.z * 600);
    scene.fog.near = wide ? 700 : 150; scene.fog.far = wide ? 3200 : 900;
  };
  const cell = new Map(); D.b.forEach(b => { const xs = b.p.map(a => a[0]), ys = b.p.map(a => a[1]); for (let i = Math.floor(Math.min(...xs) / 20); i <= Math.max(...xs) / 20; i++) for (let j = Math.floor(Math.min(...ys) / 20); j <= Math.max(...ys) / 20; j++) { const k = i + '_' + j; cell.has(k) || cell.set(k, []); cell.get(k).push(b); } });
  const leafy = (x, y, z) => { const i = Math.floor(x / 8), j = Math.floor(y / 8); for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) for (const c of W.crown.get((i + u) + '_' + (j + v)) || []) if (z > c[2] && z < c[3] && Math.hypot(x - c[0], y - c[1]) < c[4]) return true; return false; };
  const blocked = (x, y, z) => (cell.get(Math.floor(x / 20) + '_' + Math.floor(y / 20)) || []).some(b => z < b.top + 1.2 && W.inside(b.p, x, y));

  const size = () => { R.setPixelRatio(ratio); R.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.fov = cam.aspect < 0.8 ? 70 : 58; cam.updateProjectionMatrix(); tags.forEach(t => t.w = 0); };
  addEventListener('resize', size); size(); document.fonts.ready.then(() => tags.forEach(t => t.w = 0));
  let last = 0, fr = 0, slow = 0;
  // what a rickshaw sounds like: the wheels, and the bell when somebody is close ahead
  let rang = 0, met = 0, sing = 0; const sounds = () => {
    const ride = mode === 'ride', a = mode === 'walk' || ride || mode === 'bus' ? P.cam ?? P.a : P.a; Snd.hear(P.x, P.y, a + yaw); const v = Math.abs(P.v); Snd.loop('roll', ride && v > 0.5 ? { vol: Math.min(0.3, 0.06 + v * 0.02), rate: 0.45 + v * 0.07 } : null);
    // birds by the lake, the ponds, the hillocks and other quiet places; they sleep at night
    if ((mode === 'walk' || ride || mode === 'drone') && tod !== 'night' && last > sing) { const e = mode === 'drone' ? drone : P; let q = 0; for (const [x, y, r] of W.quiet) q = Math.max(q, 1 - Math.max(0, Math.hypot(e.x - x, e.y - y) - r) / 35); sing = last + (q > 0 ? 500 + Math.random() * 2600 : 1500); if (q > 0) { const b = Math.random() * 6.3, d = 7 + Math.random() * 22; Snd.bird({ x: e.x + Math.cos(b) * d, y: e.y + Math.sin(b) * d, vol: 0.35 + 0.65 * q }); } }
    if (mode === 'walk' && last - met > 25000 && npc.some(n => !n.rk && n.g.visible && Math.hypot(n.g.position.x - P.x, n.g.position.z + P.y) < 2.4)) { met = last; Snd.say('obostha'); } // somebody passing says hello
    if (ride && v > 2.5 && !ext.lock && last - rang > 4500) { const c = Math.cos(P.a), s = Math.sin(P.a), near = (x, y) => { const u = (x - P.x) * c + (y - P.y) * s; return u > 1.5 && u < 13 && Math.abs((y - P.y) * c - (x - P.x) * s) < 1.8; }; if (npc.some(n => n.g.visible && near(n.g.position.x, -n.g.position.z)) || (ext.near && ext.near(near))) { rang = last; Snd.play('bell', { vol: 0.55, same: 1 }); setTimeout(() => Snd.say('shoren', { gap: 12 }), 500); } }
  };
  // the shadows are drawn on every second frame, on phones every third; none in the cafeteria, which casts none
  R.shadowMap.autoUpdate = false; let shade = '';
  const frame = (dt) => { W.verge.tick(cam, dt); if (mode === 'walk' || mode === 'ride') step(dt); actors(dt); camera(dt); nitroTick(dt); if (ext.frame) ext.frame(dt); sounds(); for (const m of W.fodder) m.visible = m.boundingSphere.center.distanceTo(cam.position) < 260; W.water.color.setHSL(0.42, 0.32, 0.27 + 0.015 * Math.sin(last / 900)); if (mode !== 'cafe' && (fr % (touch ? 3 : 2) === 0 || shade !== mode + tod)) { shade = mode + tod; R.shadowMap.needsUpdate = true; } R.render(scene, cam); drawTags(); if (mode !== 'intro' && mode !== 'top' && mode !== 'cafe' && mode !== 'kick') { drawMini(); if (fr % 20 === 0 && mode !== 'drone') where(); } fr++; };
  const loop = t => {
    const raw = (t - last) / 1000; last = t; frame(Math.min(0.05, raw || 0.016));
    // drop resolution when the device cannot keep up
    if (raw < 0.5) { slow = raw > 0.034 ? slow + 1 : Math.max(0, slow - 1); if (slow > 25 && W.verge.less()) slow = 0; else if (slow > 25 && ratio > 0.8) { ratio = Math.max(0.75, ratio * 0.8); slow = 0; size(); } }
    if (!window.__hold) requestAnimationFrame(loop);
  };
  // Shaders are compiled and shapes handed to the graphics card before the first picture, a few at a time: otherwise the page stands still at the start, and again whenever something new comes into view. Phones take only what is near the start.
  const warm = async () => {
    camera(0.01); cam.updateMatrixWorld(); scene.updateMatrixWorld(); if (R.extensions.has('KHR_parallel_shader_compile')) await Promise.race([R.compileAsync(scene, cam), new Promise(r => setTimeout(r, 8000))]);
    const all = [], lights = [hemi, sun], v = new T.Vector3(), away = o => { const b = o.boundingSphere || o.geometry.boundingSphere; v.copy(b ? b.center : v.set(0, 0, 0)).applyMatrix4(o.matrixWorld); return v.distanceTo(cam.position) - (b ? b.radius : 0) > 350; };
    scene.traverseVisible(o => { if ((o.isMesh || o.isPoints || o.isSprite || o.isLine) && !(touch && away(o))) all.push(o); });
    const mask = cam.layers.mask; lights.forEach(l => l.layers.enable(5));
    for (let i = 0; i < all.length;) {
      const l = []; for (let n = 0; i < all.length && l.length < 60 && n < 120000; i++) { const o = all[i], g = o.geometry; n += (g.index ? g.index.count : g.attributes.position.count) * (o.isInstancedMesh ? 0.1 * o.count : 1); l.push([o, o.layers.mask, o.frustumCulled]); o.layers.set(5); o.frustumCulled = false; }
      try { cam.layers.set(5); R.setViewport(0, 0, 8, 8); R.shadowMap.needsUpdate = true; R.render(scene, cam); } finally { cam.layers.mask = mask; for (const [o, m, f] of l) { o.layers.mask = m; o.frustumCulled = f; } }
      say(0.65 + 0.35 * i / all.length); await new Promise(r => setTimeout(r));
    }
    lights.forEach(l => l.layers.disable(5));
  };
  try { await warm(); } catch (e) { console.warn(e); } size(); snap = true;
  const hot = window.claude && window.claude.hot;
  const back = d => { if (d && isFinite(d.x) && isFinite(d.y)) { P.x = d.x; P.y = d.y; P.a = +d.a || 0; if (d.m === 'walk' || d.m === 'ride') setMode(d.m); } };
  hot && hot.snapshot && hot.snapshot(() => ({ x: P.x, y: P.y, a: P.a, m: mode === 'intro' ? 'intro' : prev }));
  if (hot && hot.ready) hot.ready(back); else back(hot && hot.data);
  window.__c = { kn, knock, npc, nitro, boost, drone, tour, cam, P, W, R, frame, setMode, go, route, setTod, top, D, keys, get auto() { return auto; }, get mode() { return mode; } };
  if (mode === 'intro') $('intro').hidden = false;
  startLive({ rk, knock, hits, dress(g) { const n = makePerson(...LOOK(g, 1)); me.clear(); me.add(...n.children); Object.assign(me.userData, n.userData); if (me.parent !== scene) me.removeFromParent(); },
    shove: (dx, dy) => shift(dx, dy, mode === 'ride' ? 0.8 : 0.35), npc, go, me, look: y => { yaw = y; pitch = y ? 0.2 : 0.34; }, z: () => H(P.x, P.y) + 0.08, stop: () => { auto = null; P.v = 0; }, halt: () => { auto = null; }, going: () => auto && auto.pl, left() { if (!auto) return 0; let x = P.x, y = P.y, s = 0; for (let i = auto.i; i < auto.p.length; i++) { const q = auto.p[i]; s += Math.hypot(q[0] - x, q[1] - y); [x, y] = q; } return s; },
    beside(x, y, a, far) { let best = null; for (const r of far || [1.1, 1.6, 2.4]) for (const k of [1, -1, 2, 0]) { const b = a + k * Math.PI / 2, u = x + Math.cos(b) * r, v = y + Math.sin(b) * r; if (!best && !depth(u, v, 0.35)) best = [u, v]; } [P.x, P.y] = best || [x, y]; P.a = a; P.v = 0; snap = true; auto = null; },
     P, W, N, scene, cam, ext, route, setMode, hint, roll, swing, tilt, rams, eye: () => mode === 'drone' ? drone : P, dark: () => tod === 'night', mode: () => mode === 'drone' ? 'top' : mode, prev: () => prev, focus: () => cv.focus(), snap: () => { snap = true; auto = null; },
    inBus: () => { if (mode !== 'bus') return false; hint(tr('বাসে আছো। আগে "বাস থেকে নামো" চাপো।'), 4000); return true; },
    teleport: (x, y) => { if (mode === 'bus') return hint(tr('বাসে আছো। আগে "বাস থেকে নামো" চাপো।'), 4000); x = Math.max(X0 + 6, Math.min(X1 - 6, x)); y = Math.max(Y0 + 6, Math.min(Y1 - 6, y)); auto = null; if (mode !== 'walk') setMode('walk'); P.x = x; P.y = y; P.v = 0; snap = true; } }).catch(e => console.error(e));
  onLang(() => { tags.forEach(t => { t.e.textContent = t.p.num ? bn(t.p.num) : pn(t.p.name); t.w = 0; }); setTod(tod); $('dp').textContent = tr(drone.stop ? 'আবার চালাও' : 'থামাও'); drone.fresh = true; $('places').hidden = true; if (mode !== 'intro') { if (mode !== 'cafe' && mode !== 'kick') where(); hint(ctl[mode] || '', 6000); } });
  // whoever opens a new version for the first time gets a few seconds to read what it added; a touch goes on at once
  const l = $('load'), v = $('ver').dataset.v, on = () => { l.remove(); try { localStorage.setItem('sau-ver', v); } catch {} }; let old; try { old = localStorage.getItem('sau-ver') === v; } catch {}
  if (old || window.__hold) on(); else { $('lt').textContent = tr('তৈরি। ঢুকতে চাপ দাও।'); l.onclick = on; setTimeout(on, Math.max(0, 5000 - performance.now())); }
  requestAnimationFrame(loop);
}
load().catch(e => { $('lt').textContent = tr('ম্যাপ খুলল না। পেজটা আবার লোড করো।'); console.error(e); });
}
