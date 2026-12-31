// Fists: anybody on foot can hit anybody near them, and the other one can hit back. A punch goes through the live list's h = {to, id} with an id that starts with *, the same way a rickshaw hit does.
// Everyone counts the blows they take: e = that number while outside the cafeteria. At the last one they fall, lie a few seconds and get up fresh. No blood. Whoever lands the last blow gets 5 points: the one who falls says so with an id that starts with *#.
function makeFight(X) {
  const { P, A, ext, $, el, num, figs, peers } = X, T = THREE, S = () => performance.now(), FULL = 5, LIE = 4000, SAFE = 6000;
  let hurt = 0, last = 0, fall = -1e6, up = 0, sw = -1e6, arm = 0, jolt = null, aim = null; const seen = new Set(), from = new Map(), pops = [];
  const able = () => A.mode() === 'walk' && !ext.race && !X.off() && S() - fall > LIE;
  // the comic word at the place of the blow
  const pop = (x, y, z) => { let p = pops.find(p => S() - p.t > 700); if (!p) { if (pops.length > 7) return; p = { e: el('span', 'pow') }; $('tags').append(p.e); pops.push(p); } Snd.play('punch', { x, y, reach: 45 }); p.e.textContent = tr('ঢিশুম!'); p.t = S(); p.v = new T.Vector3(x, z, -y); };
  const punch = () => {
    const t = S(); if (!able() || t - sw < 600) return; sw = t; arm ^= 1; let best = null, bd = 9; const at = (x, y, far, o, q = 0) => { const dx = x - P.x, dy = y - P.y, d = Math.hypot(dx, dy); if (d > far || d + q > bd) return; const w = Math.atan2(dy, dx) - P.a; if (d > 0.5 && Math.cos(w) < 0.2) return; bd = d + q; best = o; best.d = d; best.a = Math.atan2(dy, dx); };
    figs.forEach((f, k) => { if (f.x != null && !f.busy && f.g.visible && !f.lying) at(f.x, f.y, f.ride ? 3.4 : 3, { f, k }); }); A.npc.forEach(n => { if (n.g.visible && !(n.hit > 0)) at(n.g.position.x, -n.g.position.z, n.rk ? 2.4 : 2.2, { n }, 2); });
    Snd.play('swish', { vol: 0.5 }); if (!best) return; P.a = P.cam = best.a; const c = Math.cos(best.a), s = Math.sin(best.a); if (best.d > 1.3) jolt = { x: c, y: s, left: best.d - 1.2 }; // steps in to reach
    if (best.n) { best.n.hit = 1.8; best.n.kx = c * 1.6; best.n.ky = s * 1.6; const g = best.n.g.position; setTimeout(() => pop(g.x, -g.z, g.y + 1.7), 130); return; }
    aim = { k: best.k, t }; X.tell(best.k, '*'); setTimeout(() => { best.f.fl = S(); best.f.fx = c; best.f.fy = s; pop(best.f.x, best.f.y, best.f.g.position.y + 1.7); }, 130);
  };
  const hear = () => { // blows in the live list: mine to feel, others' to see
    const t = S(); peers().forEach(p => {
      const h = p.d.h, f = figs.get(p.key);
      if (!h || String(h.id)[0] !== '*' || seen.has(h.id)) return; seen.add(h.id); if (seen.size > 400) seen.clear(), seen.add(h.id); if (!f || f.x == null) return;
      if (String(h.id)[1] === '#') { if (h.to === X.key() && aim && aim.k === p.key && t - aim.t < 6000) { aim = null; Snd.play('bell', { vol: 0.5, same: 1 }); A.hint(tr(X.score(p.key, 5) ? 'তুমি {n}-কে ফেলে দিয়েছো! +{p} পয়েন্ট' : 'তুমি {n}-কে ফেলে দিয়েছো!', { n: X.nameOf(p.d), p: bn(5) }), 4000); } return; } // the fallen one names who did it
      f.sw = t; f.arm = !f.arm;
      if (h.to !== X.key()) { const o = figs.get(h.to); if (o && o.x != null && Math.hypot(o.x - f.x, o.y - f.y) < 6) { const l = Math.hypot(o.x - f.x, o.y - f.y) || 1; o.fl = t; o.fx = (o.x - f.x) / l; o.fy = (o.y - f.y) / l; pop(o.x, o.y, o.g.position.y + 1.7); } return; }
      const m = A.mode(); if ((m !== 'walk' && m !== 'ride') || ext.race || ext.lock || X.off() || t < up || t - (from.get(p.key) || -1e6) < 450 || Math.hypot(f.x - P.x, f.y - P.y) > 7) return; from.set(p.key, t);
      hurt = Math.min(FULL, hurt + 1); last = t; Snd.say('uh', { gap: 3 }); const l = Math.hypot(P.x - f.x, P.y - f.y) || 1; jolt = { x: (P.x - f.x) / l, y: (P.y - f.y) / l, left: 0.6 }; pop(P.x, P.y, A.z() + 1.7); $('ouch').classList.remove('on'); void $('ouch').offsetWidth; $('ouch').classList.add('on');
      if (hurt >= FULL) { if (m === 'ride') A.setMode('walk'); A.stop(); Snd.play('fall', { rate: 1.1 }); fall = t; up = t + LIE + SAFE; X.tell(p.key, '*#'); A.hint(tr('{n} তোমাকে ফেলে দিয়েছে! মারামারি না চাইলে তিন ডট থেকে "অন্যদের লুকাও" চাপো।', { n: X.nameOf(p.d) }), 6000); }
      else A.hint(tr('{n} তোমাকে ঘুষি মারলো! কাছে গিয়ে "ঘুষি" চাপলে পাল্টা মারতে পারবে।', { n: X.nameOf(p.d) }), 3000); X.soon();
    });
  };
  const bar = () => { const h = $('hp'), on = hurt > 0 && (A.mode() === 'walk' || A.mode() === 'ride'); if (h.hidden === on) h.hidden = !on; if (on) h.style.setProperty('--h', (1 - hurt / FULL) * 100 + '%'); };
  const throwArm = (u, t, right) => { const k = t / 320; if (k < 0 || k > 1) return; u.fist = performance.now(); const s = Math.sin(Math.PI * Math.min(1, k * 1.15)), q = right ? u.a : u.b; q.rotation.x = -1.65 * s; q.rotation.z = (right ? 1 : -1) * 0.12 * s; q.elbow.rotation.x *= 1 - s; u.body.rotation.y = (right ? 1 : -1) * 0.45 * s; };
  const rest = u => { u.body.rotation.y = 0; u.a.rotation.z = u.b.rotation.z = 0; };
  $('fb').addEventListener('pointerdown', e => { e.preventDefault(); punch(); }); $('fb').onclick = e => { if (!e.detail) punch(); };
  return {
    punch, hear, get hurt() { return hurt; }, get down() { return S() - fall < LIE; },
    // somebody else's figure, after the map has posed it
    peer(f, d) {
      const t = S(), n = d.m === 'walk' || d.m === 'ride' ? Math.min(FULL, num(d.e)) : 0; f.lying = n >= FULL && d.m === 'walk'; if (f.lying && f.dmg < FULL) Snd.play('fall', { x: f.x, y: f.y, rate: 1.1 }); if (f.dmg !== n) { f.dmg = n; f.e.classList.toggle('hurt', n > 0); f.e.style.setProperty('--h', (1 - n / FULL) * 100 + '%'); }
      if (f.man.parent !== f.g) return; const u = f.man.userData; if (f.sw && t - f.sw < 340) { rest(u); throwArm(u, t - f.sw, f.arm); f.posed = 1; } else if (f.posed) { rest(u); f.posed = 0; }
      const k = (t - (f.fl || -1e6)) / 420; if (k >= 0 && k < 1) { const s = Math.sin(Math.PI * k); f.g.position.x += f.fx * 0.35 * s; f.g.position.z -= f.fy * 0.35 * s; f.man.rotation.x = -0.35 * s; }
      f.lay = (f.lay || 0) + ((f.lying ? 1 : 0) - (f.lay || 0)) * 0.16; if (f.lay > 0.01) { f.man.rotation.x = -1.5 * f.lay; f.man.position.y = 0.16 * f.lay; } else f.man.position.y = 0;
    },
    frame(dt) {
      const t = S(), me = A.me, u = me.userData; if (hurt >= FULL && t - fall > LIE) { hurt = 0; last = t; X.soon(); } else if (hurt && t - last > 15000) { hurt = 0; X.soon(); }
      if (jolt) { const q = Math.min(jolt.left, dt * 5); A.shove(jolt.x * q, jolt.y * q); jolt.left -= q; if (jolt.left < 0.01) jolt = null; }
      if (A.mode() === 'walk') { const w = t - sw; if (w < 340) { rest(u); throwArm(u, w, arm); me.posed = 1; } else if (me.posed) { rest(u); me.posed = 0; }
        const q = t - fall, k = q < LIE ? Math.min(1, q / 260) * Math.min(1, (LIE - q) / 500) : 0; if (k > 0) { me.rotation.x = -1.5 * k; me.position.y += 0.16 * k; } }
      const b = able() && $('kick').hidden; if ($('fb').hidden === b) $('fb').hidden = !b; bar();
      const v = new T.Vector3(); pops.forEach(p => { const k = (t - p.t) / 700; if (k > 1) { p.e.style.display = 'none'; return; } v.copy(p.v); v.y += k * 0.5; const near = v.distanceTo(X.cam.position) < 60; v.project(X.cam); const on = near && v.z < 1 && Math.abs(v.x) < 1; p.e.style.display = on ? '' : 'none'; if (on) { p.e.style.opacity = Math.min(1, 3 - 3 * k); p.e.style.transform = `translate(${(v.x + 1) / 2 * innerWidth | 0}px,${(1 - v.y) / 2 * innerHeight | 0}px) translate(-50%,-50%) rotate(-8deg) scale(${Math.min(1, 0.5 + k * 4)})`; } });
    }
  };
}
