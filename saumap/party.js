// New Year 2027. All night long the map stays dark; from midnight to six in the morning (Bangladesh time) fireworks, sparklers and a greeting in the sky.
// Everything switches on and off by the clock, also on a page left open, and afterwards nothing of it runs any more.
const Party = (() => {
  const T = THREE, DUSK = Date.UTC(2026, 11, 31, 12), MID = Date.UTC(2026, 11, 31, 18), DAWN = Date.UTC(2027, 0, 1), show = document.currentScript.dataset.show === 'now';
  const touch = matchMedia('(pointer: coarse)').matches, calm = matchMedia('(prefers-reduced-motion: reduce)').matches; let shift = 0;
  const night = t => show || t + shift >= DUSK && t + shift < DAWN, lit = t => show || t + shift >= MID && t + shift < DAWN;
  const dice = s => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  const make = (scene, H) => {
    // ---------- one cloud of sparks for all fireworks; a spark finds its own way in the shader, so only new ones are written
    const MAX = touch ? 5200 : 11000, TAIL = 3, geo = new T.BufferGeometry(), A = {}; for (const [n, k] of [['position', 3], ['vel', 3], ['tint', 3], ['inf', 4], ['born', 1]]) { A[n] = new T.BufferAttribute(new Float32Array(MAX * k), k); A[n].setUsage(T.DynamicDrawUsage); geo.setAttribute(n, A[n]); }
    A.born.array.fill(-99); geo.boundingSphere = new T.Sphere(new T.Vector3(), 1e5);
    const U = { tm: { value: 0 }, px: { value: 600 } };
    const mat = new T.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false,
      // inf: life, size, way (0 flies out and sinks, 1 heavy gold rain, 2 rocket, 3 crackling), lag behind the head of the tail
      vertexShader: `attribute vec3 vel,tint;attribute vec4 inf;attribute float born;uniform float tm,px;varying vec4 c;
        void main(){float a=tm-born-inf.w,q=a/inf.x;if(a<0.||q>=1.){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=0.;c=vec4(0.);return;}
        vec3 p=position;float w=inf.z;if(w>1.5&&w<2.5){float e=1.-q;p+=vel*(1.-e*e);}else{float k=w>.5&&w<1.5?1.1:1.9;p+=vel*(1.-exp(-k*a))/k;p.y-=(w>.5&&w<1.5?3.4:2.2)*a*a;}
        float f=w>1.5&&w<2.5?.8:1.-q*q;f*=1.-smoothstep(0.,.5,inf.w)*.8;if(w>2.5)f*=q>.35?step(.45,fract(sin(dot(vel,vec3(12.9,78.2,37.7))+floor(tm*14.))*4375.5))*1.7:1.;
        c=vec4(mix(vec3(1.),tint,smoothstep(0.,.16,q)*.95+.05),f);vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=clamp(inf.y*1.7*px/-m.z,2.,34.);}`,
      fragmentShader: `varying vec4 c;void main(){float d=length(gl_PointCoord-.5)*2.;float g=max(0.,1.-d);gl_FragColor=vec4(c.rgb*(g*g*1.5+smoothstep(.45,.1,d)),1.)*c.a;}` });
    const cloud = new T.Points(geo, mat); cloud.frustumCulled = false; cloud.renderOrder = 6; scene.add(cloud);
    let at = 0, from = MAX, to = -1; const put = (p, v, c, life, size, way, lag, t0) => { const i = at; at = (at + 1) % MAX; A.position.setXYZ(i, p.x, p.y, p.z); A.vel.setXYZ(i, v.x, v.y, v.z); A.tint.setXYZ(i, c.r, c.g, c.b); A.inf.setXYZW(i, life, size, way, lag); A.born.setX(i, t0); from = Math.min(from, i); to = Math.max(to, i); };
    const send = () => { if (to < 0) return; for (const n in A) { const a = A[n]; a.addUpdateRange(from * a.itemSize, (to - from + 1) * a.itemSize); a.needsUpdate = true; } from = MAX; to = -1; };

    const HUES = ['#ff4a5e', '#ffc23d', '#46e08a', '#4bb8ff', '#c77dff', '#ff7ac8', '#fff1c9', '#ff8a3c'].map(c => new T.Color(c)), GOLD = new T.Color('#ffbe55'), v = new T.Vector3(), X = new T.Vector3(), Y = new T.Vector3(), Z = new T.Vector3(), UP = new T.Vector3(0, 1, 0);
    const booms = [];
    // one firework: a rocket climbs for a little over a second, then its flower opens at c; far = how far away, which sets the size on screen
    const fire = (c, cam, r, t) => {
      const T1 = 1.15, S = 0.95 + r() * 0.75, kind = Math.floor(r() * 8), h1 = HUES[Math.floor(r() * 8)], h2 = HUES[Math.floor(r() * 8)], n = Math.round((touch ? 62 : 110) * S), open = t + T1, tails = calm ? 1 : TAIL;
      X.set((r() - 0.5) * 14, 0, (r() - 0.5) * 14); const g = X.clone().add(c).setY(Math.max(H(c.x + X.x, -(c.z + X.z)), c.y - 75)), d = c.clone().sub(g); for (let i = 0; i < 10; i++) put(g, d, GOLD, T1, 1.1 - i * 0.07, 2, i * 0.03, t - 0.02);
      Z.copy(cam.position).sub(c).normalize(); X.crossVectors(UP, Z).normalize(); Y.crossVectors(Z, X);
      const star = (sp, col, life, size, way, lags = tails, gap = 0.07) => { for (let l = 0; l < lags; l++) put(c, v, col, life, size * (1 - l * 0.13), way, l * gap, open); };
      const ball = sp => { const z = r() * 2 - 1, a = r() * 6.2832, q = Math.sqrt(1 - z * z); v.set(q * Math.cos(a), z, q * Math.sin(a)).multiplyScalar(sp); }, plane = (x, y) => v.copy(X).multiplyScalar(x).addScaledVector(Y, y);
      if (kind === 0) for (let i = 0; i < n; i++) { ball(62 * S); star(0, h1, 2.1 + r() * 0.5, 2.5, 0); } // round flower
      else if (kind === 1) for (let i = 0; i < n; i++) { const out = i % 2; ball((out ? 66 : 34) * S); star(0, out ? h1 : h2, 2.2, 2.5, 0); } // one flower in another
      else if (kind === 2) for (let i = 0; i < n * 0.8; i++) { ball((30 + r() * 20) * S); star(0, GOLD, 3.6 + r() * 0.8, 2.1, 1, tails + 1, 0.12); } // golden rain
      else if (kind === 3) { const u = r() * 0.9 + 0.2; for (let i = 0; i < n * 0.55; i++) { const a = i / (n * 0.55) * 6.2832; plane(Math.cos(a) * 60 * S, Math.sin(a) * 60 * S * u); star(0, h1, 2, 2.7, 0); } for (let i = 0; i < n * 0.4; i++) { ball(24 * S); star(0, h2, 1.9, 2.3, 0); } } // ring
      else if (kind === 4) for (let i = 0; i < 13; i++) { ball(58 * S); v.y = Math.abs(v.y) * 0.9 + 6; star(0, h1, 2.8, 4.2, 1, touch ? 9 : 14, 0.05); } // palm
      else if (kind === 5) for (let i = 0; i < n; i++) { ball(55 * S * (0.6 + r() * 0.4)); star(0, i % 3 ? HUES[6] : h1, 2.9 + r() * 0.6, 2.5, 3, 1); } // crackle
      else if (kind === 6) for (let i = 0; i < n * 0.7; i++) { const a = i / (n * 0.7) * 6.2832, s = Math.sin(a); plane(16 * s * s * s * 3.3 * S, (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * 3.3 * S); star(0, HUES[r() < 0.7 ? 0 : 5], 2.4, 2.8, 0); } // heart
      else for (let i = 0; i < n; i++) { ball((40 + r() * 28) * S); star(0, HUES[i % 7], 2.3, 2.5, i % 4 ? 0 : 3); } // many colours
      booms.push({ t: open, c: c.clone(), h: h1, s: 0 });
    };

    // ---------- the greeting, written in lights; it hangs in the sky ahead and follows the view slowly
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512; const g2 = cv.getContext('2d'), tex = new T.CanvasTexture(cv), W = { map: { value: tex }, tm: U.tm, al: { value: 0 } };
    const words = new T.Mesh(new T.PlaneGeometry(1, 0.5), new T.ShaderMaterial({ uniforms: W, transparent: true, depthWrite: false, fog: false, blending: T.AdditiveBlending, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 u;uniform sampler2D map;uniform float tm,al;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
        void main(){vec4 m=texture2D(map,u);float w=u.x*2.6+u.y*.8-tm*${calm ? '0.' : '.22'};vec3 a=vec3(1.,.5,.05),b=vec3(1.,.13,.3),e=vec3(.12,.5,1.);float s=fract(w/3.)*3.;vec3 c=s<1.?mix(a,b,s):s<2.?mix(b,e,s-1.):mix(e,a,s-2.);
        vec2 q=floor(u*vec2(150.,75.));float k=h(q),tw=${calm ? '0.' : 'pow(max(0.,sin(tm*(2.+3.*k)+k*40.)),10.)*step(.72,h(q+9.))'};gl_FragColor=vec4((c*(m.r*1.15+m.g*.3)+vec3(1.)*m.r*tw)*al,1.);
        #include <colorspace_fragment>
        }` })); words.renderOrder = 5; words.frustumCulled = false; scene.add(words);
    let said = ''; const write = (a, b) => { if (said === a + b) return; said = a + b; g2.globalCompositeOperation = 'source-over'; g2.fillStyle = '#000'; g2.fillRect(0, 0, 1024, 512); g2.textAlign = 'center'; g2.textBaseline = 'middle'; g2.globalCompositeOperation = 'lighter';
      const line = (s, y, z) => { if (!s) return; g2.font = `700 ${z}px 'Noto Sans Bengali',Roboto,sans-serif`; const w = g2.measureText(s).width; if (w > 940) g2.font = `700 ${z * 940 / w}px 'Noto Sans Bengali',Roboto,sans-serif`; g2.shadowColor = '#0f0'; g2.shadowBlur = 34; g2.fillStyle = '#0a0'; g2.fillText(s, 512, y); g2.shadowBlur = 0; g2.fillStyle = '#f00'; g2.fillText(s, 512, y); };
      b ? (line(a, 165, 150), line(b, 365, 190)) : line(a, 256, a.length < 4 ? 380 : 150); tex.needsUpdate = true; };

    // ---------- sparklers in the hands of the people near by
    const HANDS = touch ? 5 : 9, EACH = 34, sg = new T.BufferGeometry(), sp = new T.BufferAttribute(new Float32Array(HANDS * EACH * 3), 3), ss = new T.BufferAttribute(new Float32Array(HANDS * EACH), 1); sp.setUsage(T.DynamicDrawUsage); ss.setUsage(T.DynamicDrawUsage); sg.setAttribute('position', sp); sg.setAttribute('size', ss); sg.boundingSphere = new T.Sphere(new T.Vector3(), 1e5);
    const sparks = new T.Points(sg, new T.ShaderMaterial({ uniforms: { px: U.px }, transparent: true, depthWrite: false, fog: false, blending: T.AdditiveBlending, vertexShader: 'attribute float size;uniform float px;varying float k;void main(){k=size;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=size<=0.?0.:clamp(size*px/-m.z,1.,90.);}', fragmentShader: 'varying float k;void main(){float d=length(gl_PointCoord-.5)*2.,g=max(0.,1.-d);vec3 c=k>.2?vec3(1.,.72,.34)*g*g*.75:vec3(1.,.88,.6)*(g*g+step(d,.35));gl_FragColor=vec4(c,1.);}' })); sparks.frustumCulled = false; sparks.renderOrder = 7; scene.add(sparks);
    const stick = new T.InstancedMesh(new T.CylinderGeometry(0.004, 0.004, 0.3, 4).translate(0, 0.15, 0), new T.MeshBasicMaterial({ color: '#8d8478' }), HANDS), M4 = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), P1 = new T.Vector3(), ONE = new T.Vector3(1, 1, 1); stick.frustumCulled = false; scene.add(stick);
    const hold = t => { let n = 0; const l = FOLK.dressed().filter(f => { if (f.skin.visible === false || f.u.glow || f.u.busy || performance.now() - (f.u.fist || -9e9) < 900 || f.u.body.matrixWorld.elements[5] < 0.75) return false; for (let q = f.u.body; q; q = q.parent) if (!q.visible) return false; return true; }).slice(0, HANDS);
      for (const f of l) { const b = f.u.b, w = Math.sin(t * 3.1 + f.n * 1.7) * (calm ? 0 : 1); b.rotation.set(-1.95 + 0.16 * w, 0, 0.32 + 0.2 * Math.sin(t * 2.3 + f.n)); b.elbow.rotation.x = -0.35 - 0.12 * w; b.elbow.updateWorldMatrix(true, false); b.elbow.localToWorld(P1.set(0.01, -0.33, 0.03)); Q.setFromEuler(E.set(0.12 * w, 0, 0.16 * w)); stick.setMatrixAt(n, M4.compose(P1, Q, ONE)); P1.add(v.set(0, 0.3, 0).applyQuaternion(Q));
        for (let i = 0; i < EACH; i++) { const j = n * EACH + i; if (!i) { sp.setXYZ(j, P1.x, P1.y, P1.z); ss.setX(j, 0.62 + 0.14 * Math.random()); continue; } const a = Math.random() * 6.2832, z = Math.random() * 2 - 1, q = Math.sqrt(1 - z * z), d = 0.03 + Math.random() ** 1.5 * 0.34; sp.setXYZ(j, P1.x + q * Math.cos(a) * d, P1.y + z * d - d * d * 0.8, P1.z + q * Math.sin(a) * d); ss.setX(j, 0.042 - d * 0.075); } n++; }
      for (let j = n * EACH; j < HANDS * EACH; j++) ss.setX(j, 0); stick.count = n; stick.instanceMatrix.needsUpdate = sp.needsUpdate = ss.needsUpdate = true; };

    const drop = () => { for (const f of FOLK.dressed()) f.u.b.rotation.z = 0; };
    let was = '', slot = -1, face = null, t0 = performance.now(), flash = 0; const D = new T.Vector3(), C = new T.Vector3();
    const all = [cloud, words, sparks, stick], parts = { all, booms };
    parts.tick = (now, dt, cam, mode, count) => { // returns how bright the bursts make the ground just now
      const t = (performance.now() - t0) / 1000, sky = mode !== 'cafe', wide = mode === 'top'; U.tm.value = t; U.px.value = innerHeight * Math.min(devicePixelRatio, 2) * 0.62; for (const o of all) o.visible = sky; sparks.visible = stick.visible = sky && !wide && mode !== 'kick' && count == null; if (mode !== was) { was = mode; if (mode === 'kick') drop(); } words.visible = sky && !wide; if (!sky) { booms.length = 0; return 0; }
      cam.getWorldDirection(D); const el = Math.asin(D.y), a = Math.atan2(D.x, -D.z), half = cam.fov * Math.PI / 360, side = Math.atan(Math.tan(half) * cam.aspect), top = el + half;
      // the greeting, a little to the left, beside the buttons
      if (count == null) cam.aspect > 1.1 ? write(tr('হ্যাপি নিউ ইয়ার') + ' ' + bn(2027), '') : write(tr('হ্যাপি নিউ ইয়ার'), bn(2027)); else write(count, ''); const aim = a - (side * (cam.aspect > 1.1 ? 0.12 : 0.24)); if (face == null) face = aim; face += Math.atan2(Math.sin(aim - face), Math.cos(aim - face)) * (1 - Math.exp(-dt * 1.1)); const F = 620, w = Math.min(0.42, side * (cam.aspect > 1.1 ? 0.54 : 0.68)), y = Math.max(0.09, Math.min(0.5, top - (cam.aspect > 1.1 ? half * 0.3 : half * 0.52))); words.position.set(cam.position.x + Math.sin(face) * F, cam.position.y + Math.tan(y) * F, cam.position.z - Math.cos(face) * F); words.lookAt(cam.position); const wd = 2 * F * Math.tan(w); words.scale.set(wd, wd, 1); W.al.value = Math.min(1, W.al.value + dt * 0.7);
      // rockets: the same moments, kinds and colours for everybody, placed in each one's own sky
      const s = Math.floor(now / 620); if (count == null && s !== slot) { const r = dice(s); if (slot >= 0) { const big = s % 50 > 40, n = calm ? (r() < 0.5 ? 1 : 0) : big ? 3 : r() < 0.55 ? 1 : 2; for (let i = 0; i < n; i++) {
        if (wide) C.set(cam.position.x + (r() - 0.5) * cam.position.y * 1.1, 40 + r() * 40, cam.position.z + (r() - 0.75) * cam.position.y); else { const far = 190 + r() * 200, b = a + (r() < 0.8 ? (r() - 0.5) * 2 * Math.max(side * 1.15, 0.5) : (r() - 0.5) * 6.28), e = Math.max(0.1, Math.min(0.7, top - half * (0.06 + r() * 0.42))); C.set(cam.position.x + Math.sin(b) * far, cam.position.y + Math.tan(e) * far, cam.position.z - Math.cos(b) * far); }
        fire(C, cam, r, t + i * 0.25); } send(); } slot = s; }
      // bang and glow
      flash *= Math.exp(-dt * 3.2); for (let i = booms.length - 1; i >= 0; i--) { const b = booms[i], d = b.c.distanceTo(cam.position); if (!b.s && t >= b.t) { b.s = 1; if (!calm) flash = Math.min(0.45, flash + 60 / Math.max(120, d)); } if (t >= b.t + Math.min(1.1, d / 340)) { Snd.boom({ x: b.c.x, y: -b.c.z, vol: 0.55 * Math.min(1, 170 / d) }); booms.splice(i, 1); } }
      if (sparks.visible) hold(t); return flash; };
    parts.end = () => { drop(); for (const o of all) { o.removeFromParent(); o.geometry.dispose(); o.material.dispose(); } tex.dispose(); };
    return parts;
  };

  // The countdown to midnight: a small line that stays in view in every part of the map, below whatever stands at the top just then
  let pill = null, drawn = 0; const count = (now, mode) => {
    const left = MID - now - shift, on = left > 0 && left <= MID - DUSK; if (!on) { if (pill) { pill.remove(); pill = null; document.body.classList.remove('cd'); } return; } if (performance.now() - drawn < 200) return; drawn = performance.now();
    if (!pill) { pill = document.createElement('div'); pill.id = 'cd'; pill.setAttribute('role', 'timer'); pill.setAttribute('aria-live', 'off'); pill.append(document.createElement('span'), document.createElement('b')); document.body.append(pill); document.body.classList.add('cd'); }
    const s = Math.ceil(left / 1000), h = s / 3600 | 0, m = (s / 60 | 0) % 60, two = n => bn(String(n).padStart(2, '0')), at = id => { const e = document.getElementById(id), r = e && e.getBoundingClientRect(); return r && r.height ? r : null; }, slim = mode === 'cafe' && innerWidth < 761, a = slim ? '' : tr('নতুন বছর আসতে'), b = slim ? (h ? bn(h) + ':' : '') + two(m) + ':' + two(s % 60) : (h ? bn(h) + tr('ঘ') + ' ' : '') + (h || m ? (h ? two(m) : bn(m)) + tr('মি') + ' ' : '') + (h || m ? two(s % 60) : bn(s)) + tr('সে');
    if (pill.firstChild.textContent !== a) pill.firstChild.textContent = a; if (pill.lastChild.textContent !== b) pill.lastChild.textContent = b;
    const top = at('pk') || at('rh'), mid = mode === 'intro' || (top && (innerWidth > 760 || at('pk'))), w = at('where'), t = at('tr'), y = mid ? (top ? top.bottom + 6 : 12) : slim ? 14 : Math.max(w ? w.bottom : top ? top.bottom : 6, t && t.left < 230 && mode !== 'cafe' ? t.bottom : 0) + 6; pill.style.cssText = mid ? `left:50%;transform:translateX(-50%);top:${y}px` : `left:${slim ? 10 : 14}px;top:${y}px`;
  };
  let parts = null, was = null;
  return {
    // how much the view looks up, so that there is more sky
    get up() { return parts ? 1 : 0; }, night, mid: MID, at(ms) { shift = ms - Date.now(); }, get parts() { return parts; },
    // called every frame after the people have moved; X: scene, H, cam, mode, hint, dawn (what to do when the night is over). Returns the extra light
    tick(now, dt, X) {
      count(now, X.mode()); const n = night(now); if (was !== n) { if (was !== null || n) X.turn(n); was = n; } if (!n) { if (parts) { parts.end(); parts = null; } return 0; }
      const left = show ? 0 : MID - now - shift, big = left > 0 && left <= 10000 ? bn(Math.ceil(left / 1000)) : null; if (left > 10000) return 0;
      if (!parts) { if (!FOLK) return 0; parts = make(X.scene, X.H); } if (parts.on !== (big == null) && big == null) { parts.on = true; X.hint(tr('হ্যাপি নিউ ইয়ার ২০২৭! আকাশে তাকাও।'), 7000); } return parts.tick(now, dt, X.cam, X.mode(), big);
    }
  };
})();
