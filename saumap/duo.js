// Going round together: ask one live person to walk or ride with you, stay together, and after ten seconds write to each other.
// What the two write goes into a private room of the Stranger page, so a report lands on that page's moderation.
// In the live list u = {k, to, id}: k 1 asks to walk, 2 asks to ride, 3 says yes, 4 says no, 5 is together. b = 1 takes no requests, f = 1 is the girl's figure.
const faceIcon = g => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><circle cx="20" cy="20" r="20" fill="${g ? '#f6c9d6' : '#bfe3d4'}"/>` + (g
  ? '<path d="M9 34V18a11 11 0 0 1 22 0v16z" fill="#1d1512"/><path d="M8 40a12 10 0 0 1 24 0z" fill="#b8386e"/><path d="M17 26h6v6l-3 2-3-2z" fill="#b57e55"/><ellipse cx="20" cy="20.500" rx="7" ry="8" fill="#c98f66"/><path d="M12.500 19c1-7 5-8 7.500-8s6.500 1 7.500 8c-3-1-5.500-3-7-5.500-1.500 2.500-5 4.500-8 5.500z" fill="#1d1512"/><circle cx="20" cy="14.800" r="1" fill="#d3222a"/>'
  : '<path d="M8 40a12 11 0 0 1 24 0z" fill="#0b6b5d"/><path d="M17 26h6v5l-3 2-3-2z" fill="#b57e55"/><ellipse cx="20" cy="19.500" rx="7.500" ry="8.500" fill="#c98f66"/><path d="M11.500 19c-1.500-8 3-11 8.500-11s10 3 8.500 11c-1-3-2-4.500-3-5.500-3 1-8 1-11 0-1 1-2 2.500-3 5.500z" fill="#1d1512"/>')
  + '<circle cx="17.200" cy="20.500" r="1" fill="#1d1512"/><circle cx="22.800" cy="20.500" r="1" fill="#1d1512"/><path d="M17.500 24.300q2.500 2 5 0" stroke="#7c3f2a" stroke-width="1.100" fill="none" stroke-linecap="round"/></svg>');

function makeDuo(X) {
  const T = THREE, { W, P, A, scene, cam, $, el, cut, num, store, others, nameOf, uidOf, sheet } = X, S = () => performance.now();
  document.documentElement.style.setProperty('--f0', `url("${faceIcon(0)}")`); document.documentElement.style.setProperty('--f1', `url("${faceIcon(1)}")`);
  const B = () => X.B(), list = k => { try { const v = JSON.parse(store.get(k) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };
  let girl = store.get('sau-fig') === '1', off = store.get('sau-noask') === '1', ask = null, yes = null, m = null, over = null, card = null; // ask: my request; yes: the one I accepted; m: the walk together
  const blocked = new Set(list('sau-block')), seen = new Set(), rest = new Map(), noes = new Map(); // rest: not again before this time
  const face = f => { const i = el('i', 'fc'); i.style.backgroundImage = `var(--f${f ? 1 : 0})`; return i; };
  const block = u => { blocked.add(u); store.set('sau-block', JSON.stringify([...blocked].slice(-200))); };
  const pick = g => { girl = g; store.set('sau-fig', g ? '1' : '0'); A.dress(g); for (const b of document.querySelectorAll('[data-fig]')) b.setAttribute('aria-pressed', (b.dataset.fig === '1') === g); if (B()) B().setMe({ f: g ? 1 : 0 }); };
  for (const b of document.querySelectorAll('[data-fig]')) { b.append(face(b.dataset.fig === '1')); b.onclick = e => { e.preventDefault(); pick(b.dataset.fig === '1'); }; }

  // ---------- who can be asked
  const paired = d => d.u && d.u.k === 5, can = p => p && !p.d.busy && !p.d.b && !paired(p.d) && typeof p.d.x === 'number' && p.d.m !== 'cafe' && p.d.m !== 'bus' && !blocked.has(uidOf(p.key));
  const free = () => A.mode() !== 'bus' && !X.ext.race && !X.ext.kick.on && !m && !ask && !yes, wait = u => (rest.get(u) || 0) - Date.now();
  const msg = s => { $('dm').textContent = s; };
  const drawList = () => {
    if ($('duos').hidden) return; const l = $('dl'), o = others(), r = o.filter(can).map(p => [Math.hypot(num(p.d.x) - P.x, num(p.d.y) - P.y), p]).sort((a, b) => a[0] - b[0]).slice(0, 40); $('dn').textContent = off ? tr('অনুরোধ নেওয়া চালু করো') : tr('অনুরোধ নেওয়া বন্ধ করো');
    const key = JSON.stringify([r.map(([d, p]) => [p.key, nameOf(p.d), p.d.f, Math.round(d / 20), wait(uidOf(p.key)) > 0]), document.documentElement.lang]); if (l.k === key) return; l.k = key; l.textContent = '';
    if (!r.length) l.append(el('p', '', o.length ? tr('লাইভে যারা আছে, তারা এখন অন্য কিছু করছে বা অনুরোধ নিচ্ছে না।') : tr('এখন আর কেউ লাইভে নেই। কেউ এলে এখানে দেখাবে।')));
    r.forEach(([d, p]) => { const e = el('div', 'dp'), t = el('div'); t.append(el('b', '', nameOf(p.d)), el('span', '', tr('{d} মি দূরে', { d: bn(Math.max(1, Math.round(d / 10)) * 10) }))); e.append(face(p.d.f), t); for (const [k, s] of [[1, 'হাঁটি'], [2, 'রিকশায় ঘুরি']]) { const b = el('button', k === 1 ? '' : 'y', tr(s)); b.disabled = wait(uidOf(p.key)) > 0; b.onclick = () => request(p.key, k); e.append(b); } l.append(e); });
  };
  const show = (kind, title, text, a, b, link) => { card = kind; $('dt').textContent = title; $('dd').textContent = text || ''; for (const [i, q] of [['dy', a], ['dw', b], ['dz', link]]) { $(i).hidden = !q; if (q) { $(i).textContent = q[0]; $(i).onclick = q[1]; } } $('dask').hidden = false; }, shut = () => { card = null; $('dask').hidden = true; };
  const tap = key => { // a touch on somebody's name
    const p = others().find(p => p.key === key); if (!p || !free() || $('intro').hidden === false) return; if (!can(p)) return A.hint(tr('{n} এখন অনুরোধ নিচ্ছে না।', { n: nameOf(p.d) }), 3000);
    show('tap', nameOf(p.d), tr('একসাথে ঘোরার অনুরোধ পাঠাবে?'), [tr('হাঁটি'), () => request(key, 1)], [tr('রিকশায় ঘুরি'), () => request(key, 2)], [tr('থাক'), shut]);
  };

  // ---------- asking
  const stopAsk = (s, pause) => { if (!ask) return; const u = uidOf(ask.to); clearTimeout(ask.h); if (pause) rest.set(u, Date.now() + pause); ask = null; shut(); B().setMe({ u: null }); if (s) A.hint(s, 5000); };
  const allowed = async () => { if (!B().allowed) return true; try { await B().allowed(); return true; } catch (e) { if (e.message !== 'banned') return true; A.hint(tr('অ্যাডমিন তোমার জন্য একসাথে ঘোরা আর লেখা বন্ধ রেখেছে।'), 7000); return false; } };
  const request = async (key, k) => {
    const p = others().find(p => p.key === key); if (!B() || !free() || !can(p)) return msg(tr('এখন অনুরোধ পাঠানো যাচ্ছে না।')); if (!X.named()) return; const u = uidOf(key); if (wait(u) > 0) return msg(tr('একই মানুষকে একটু পরে আবার বলো।'));
    const q = ask = { to: key, k, id: Math.random().toString(36).slice(2, 10), n: nameOf(p.d) }; sheet(null); X.quiet(); show('wait', tr('{n}-কে অনুরোধ পাঠানো হয়েছে', { n: q.n }), tr('রাজি হলেই একসাথে ঘোরা শুরু হবে।'), null, [tr('বাতিল'), () => stopAsk('', 20000)]);
    if (!await allowed()) return ask === q && stopAsk('', 1000); if (ask !== q) return; B().setMe({ o: null, j: null, g: null, u: { k, to: key, id: q.id } }); q.h = setTimeout(() => ask === q && stopAsk(tr('{n} এখন সাড়া দিচ্ছে না।', { n: q.n }), 60000), 45000);
  };
  const answer = (p, k) => { // yes or no to a request
    const u = uidOf(p.key), r = p.d.u; seen.add(r.id); shut();
    if (!k) { const n = (noes.get(u) || 0) + 1; noes.set(u, n); rest.set(u, Date.now() + (n > 1 ? 864e5 : 120000)); B().setMe({ u: { k: 4, to: p.key, id: r.id } }); setTimeout(() => { if (!m && !ask && !yes) B().setMe({ u: null }); }, 4000); return; }
    if (!X.named()) return; const q = yes = { key: p.key, id: r.id, k: r.k, n: nameOf(p.d), f: p.d.f }; X.quiet();
    allowed().then(ok => { if (yes !== q) return; if (!ok) { yes = null; B().setMe({ u: { k: 4, to: q.key, id: q.id } }); return; } B().setMe({ o: null, j: null, g: null, u: { k: 3, to: q.key, id: q.id } }); q.h = setTimeout(() => { if (yes !== q) return; yes = null; B().setMe({ u: null }); A.hint(tr('সাড়া পাওয়া গেল না।'), 4000); }, 12000); });
  };
  const look = () => { // runs when the live list changes
    if (!B()) return; const o = others(), my = B().key;
    if (m) { const p = o.find(p => p.key === m.key), t = S(); if (p && p.d.u && p.d.u.id === m.id) m.ok = t; else if (t - (m.ok || m.t0) > (p ? 4000 : 9000)) end(tr('{n} চলে গেছে।', { n: m.n })); return; }
    if (ask) { const p = o.find(p => p.key === ask.to), r = p && p.d.u; if (!p) return stopAsk(tr('{n} চলে গেছে।', { n: ask.n })); if (r && r.to === my && r.id === ask.id) { if (r.k === 3) { const q = ask; clearTimeout(q.h); ask = null; shut(); return start(q.id, q.to, q.n, p.d, 1, q.k === 2 ? 1 : 0); } if (r.k === 4) return stopAsk(tr('{n} এখন ঘুরতে পারছে না।', { n: ask.n }), 120000); } }
    if (yes) { const p = o.find(p => p.key === yes.key), r = p && p.d.u; if (r && r.k === 5 && r.to === my && r.id === yes.id) { const q = yes; clearTimeout(q.h); yes = null; return start(q.id, q.key, q.n, p.d, -1, q.k === 2 ? 1 : 0); } if (!p) { clearTimeout(yes.h); A.hint(tr('{n} চলে গেছে।', { n: yes.n }), 4000); yes = null; B().setMe({ u: null }); } }
    const c = !m && !ask && !yes && !off && !X.alone() && !X.ext.race && !X.ext.kick.on && A.mode() !== 'cafe' && $('intro').hidden && $('ask').hidden && $('wait').hidden && o.find(p => { const r = p.d.u, u = uidOf(p.key); return r && (r.k === 1 || r.k === 2) && r.to === my && typeof r.id === 'string' && !seen.has(r.id) && !blocked.has(u) && wait(u) <= 0; });
    if (!c) { if (card === 'in') shut(); return; } if (card === 'in' && $('dask').id2 === c.d.u.id) return; $('dask').id2 = c.d.u.id; const n = nameOf(c.d);
    show('in', tr(c.d.u.k === 1 ? '{n} তোমার সাথে হাঁটতে চায়' : '{n} তোমার সাথে রিকশায় ঘুরতে চায়', { n }), tr('রাজি হলে দুজন একসাথে থাকবে, ১০ সেকেন্ড পরে লেখাও যাবে।'), [tr('রাজি'), () => answer(c, 1)], [tr('এখন না'), () => answer(c, 0)], [tr('{n}-কে ব্লক করো', { n }), () => { block(uidOf(c.key)); answer(c, 0); }]);
  };

  // ---------- together. st = who drives: 0 nobody (on foot), 1 the one who asked, -1 the one who agreed; s counts the changes, the later one holds
  const mate = new T.Group(); mate.visible = false; scene.add(mate); let man = null, tag = null, bub = null;
  const start = (id, key, n, d, side, drv) => {
    over = null; const f = !!d.f; m = { id, key, n, f, side, drv, s: 1, x: num(d.x), y: num(d.y), a: num(d.a), v: 0, tx: num(d.x), ty: num(d.y), ta: num(d.a), trail: [], lag: null, wait: 200, play: null, at: null, goal: 0, left: 0, w: 0, i: 0, wi: 0, ph: 0, t0: S(), seen: S(), sent: 0, k: 0, room: null, msgs: [], unread: 0, open: false };
    if (man) man.removeFromParent(); man = makePerson(...X.look(f)); mate.add(man); if (!tag) { tag = el('span', 'p'); bub = el('span', 'say'); $('tags').append(tag, bub); } tag.textContent = n; tag.className = 'p f' + (f ? 1 : 0);
    X.quiet(); sheet(null); shut();
    if (side === 1 && A.mode() !== 'bus') { A.beside(m.x, m.y, m.a); P.cam = P.a; } turn(1); m.off = B().onFast(id, (k, q) => { if (m && k === m.key) hear(q); });
    $('duo').hidden = false; $('du').textContent = ''; $('du').append(face(f), el('b', '', n)); talkTo(false); $('dr').hidden = true; line(''); draw();
    if (B().talk && B().room) { const t = m.t = B().talk(key, id, side === 1, (k, r) => { if (!m || m.t !== t) return; if (k === 'go') { m.room = B().room(r, l => { got(l); }, () => { if (m) end(tr('অ্যাডমিন তোমার জন্য একসাথে ঘোরা আর লেখা বন্ধ রেখেছে।')); }); draw(); } else if (k !== 'asked') { m.nochat = 1; draw(); } }, true); if (t) t.yes().catch(() => { if (m) { m.nochat = 1; draw(); } }); else m.nochat = 1; } else m.nochat = 1;
    A.hint(tr(drv ? drv === side ? 'তুমি রিকশা চালাচ্ছো, {n} পাশে বসেছে।' : '{n} রিকশা চালাচ্ছে, তুমি পাশে বসেছো।' : 'এখন {n}-এর সাথে হাঁটছো।', { n }), 6000);
  };
  const driving = () => m && m.drv === m.side, riding = () => m && m.drv === -m.side;
  const tellAll = () => B().setMe({ u: { k: 5, to: m.key, id: m.id, ...(driving() ? { r: 1 } : {}) } }); // r marks the driver, so others see one rickshaw with two people
  const turn = first => { // take my place for who drives now
    m.own = 1; const w = m.drv ? 'ride' : 'walk'; if ((A.mode() !== w || first) && !(A.mode() === 'bus' && w === 'walk')) { const x = P.x, y = P.y, a = P.a; A.setMode(w, 1); if (riding()) { P.x = x; P.y = y; P.a = a; } } m.own = 0; tellAll(); X.ext.lock = X.ext.led = !!riding(); if (riding()) P.cam = P.a; X.ext.seat = m.drv ? driving() ? 0.21 : -0.21 : 0; if (riding()) A.snap(); m.sent = 0;
  };
  const change = drv => { m.drv = drv; m.s++; turn(); };
  const turned = v => { // a button or key changed how I move
    if (!m || m.own) return; if (v === 'kick') return end(tr('{n}-এর সাথে ঘোরা শেষ।', { n: m.n }), 1); if (v === 'ride') { if (!m.drv) { change(m.side); A.hint(tr('তুমি রিকশা চালাচ্ছো, {n} পাশে বসেছে।', { n: m.n }), 5000); } else turn(); } else if (v === 'walk' || v === 'cafe' || v === 'bus') { if (m.drv) { m.drv = 0; m.s++; tellAll(); X.ext.lock = X.ext.led = false; X.ext.seat = 0; m.sent = 0; } }
  };
  const hear = q => {
    m.seen = S(); if (num(q.q)) { m.gone = 1; return; } m.tx = num(q.x); m.ty = num(q.y); m.ta = num(q.a); m.v = num(q.v); m.inn = num(q.c); keep(q);
    if (num(q.i) > (m.wi || 0)) { m.wi = num(q.i); const p = W.places[num(q.w) - 1]; if (driving()) { if (p) { A.go(p); A.hint(tr('{n} {p} যেতে চায়। রিকশা নিজে নিজে যাচ্ছে।', { n: m.n, p: pn(p.name) }), 5000); } else { A.halt(); A.hint(tr('{n} রিকশা থামাতে বলেছে।', { n: m.n }), 4000); } draw(); } }
    if (riding() && m.goal !== num(q.g)) { const p = W.places[m.goal - 1]; m.goal = num(q.g); if (p && !m.goal && num(q.l) === 0 && Math.hypot(A.N[p.node][0] - m.tx, A.N[p.node][1] - m.ty) < 12) A.hint(pn(p.name) + tr(' চলে এসেছি।'), 5000); draw(); } m.left = num(q.l);
    const s = num(q.s), d = Math.sign(num(q.d));
    if (s > m.s || (s === m.s && d !== m.drv && m.side < 0)) { const was = m.drv; m.s = s; m.drv = d; if (was !== d) { if (A.mode() === 'cafe' || A.mode() === 'bus') { if (d) { m.drv = 0; m.s++; } } else { turn(); A.hint(tr(d ? '{n} রিকশা চালাচ্ছে, তুমি পাশে বসেছো।' : 'রিকশা থেকে নেমে গেছো। এখন {n}-এর সাথে হাঁটছো।', { n: m.n }), 5000); } } }
  };
  // The other's places come about ten times a second, never evenly. They are kept with the time they were sent, and drawn a moment later, moving evenly between two of them.
  const place = (now, dt) => {
    const l = m.trail, last = l[l.length - 1]; if (!last) return { x: m.tx, y: m.ty, a: m.ta, v: 0 }; const goal = now - m.lag - m.wait; m.play = m.play == null || Math.abs(goal - m.play) > 900 ? goal : m.play + dt * 1000 * (1 + Math.max(-0.2, Math.min(0.2, (goal - m.play) / 500)));
    while (l.length > 2 && l[1].t <= m.play) l.shift(); const p = l[0], q = l[1]; let x, y, a, v;
    if (!q || m.play >= last.t) { const s = Math.min(0.4, Math.max(0, m.play - last.t) / 1000); x = last.x + Math.cos(last.a) * last.v * s; y = last.y + Math.sin(last.a) * last.v * s; a = last.a; v = last.v; }
    else { const u = Math.max(0, Math.min(1, (m.play - p.t) / (q.t - p.t || 1))), far = Math.hypot(q.x - p.x, q.y - p.y) > 30 ? 1 : u; x = p.x + (q.x - p.x) * far; y = p.y + (q.y - p.y) * far; a = p.a + Math.atan2(Math.sin(q.a - p.a), Math.cos(q.a - p.a)) * far; v = p.v + (q.v - p.v) * far; }
    const z = m.at; if (!z || Math.hypot(x - z.x, y - z.y) > 30) return m.at = { x, y, a, v }; const k = 1 - Math.exp(-dt * 18); z.x += (x - z.x) * k; z.y += (y - z.y) * k; z.a += Math.atan2(Math.sin(a - z.a), Math.cos(a - z.a)) * k; z.v = v; return z;
  };
  const keep = q => {
    const now = S(), t = num(q.t) || now, l = m.trail, last = l[l.length - 1], o = { t, x: m.tx, y: m.ty, a: m.ta, v: m.v }, late = now - t; if (last && t <= last.t) return;
    if (m.lag == null || late < m.lag || Math.abs(late - m.lag) > 3000) m.lag = late; else m.lag += Math.min(1, (late - m.lag) * 0.01); // the quickest message shows the difference between the two clocks
    m.wait = Math.max(Math.min(500, late - m.lag + 130), m.wait - 2); // slow lines are drawn a little later
    if (last && t - last.t > 400) l.push({ ...last, v: 0, t: t - 120 }); l.push(o); if (l.length > 40) l.shift(); // nothing was sent while standing still
  };
  // where to: either of the two chooses, the driver's rickshaw goes there by itself
  const goal = () => m && m.drv ? driving() ? A.going() : W.places[m.goal - 1] : null;
  const want = p => { if (!riding()) return; m.w = p ? W.places.indexOf(p) + 1 : 0; m.i = (m.i || 0) + 1; m.sent = 0; A.hint(p ? tr('{n}-এর রিকশা এখন নিজে নিজে {p} যাবে।', { n: m.n, p: pn(p.name) }) : tr('রিকশা থামছে।'), 4000); };
  const frame = dt => {
    if (!m) { mate.visible = false; return; } const now = S(); if (m.gone || now - m.seen > 15000) return end(tr('{n} চলে গেছে।', { n: m.n }));
    if (now - m.sent > (m.drv && driving() ? 100 : 160)) { const to = driving() && A.going() ? W.places.indexOf(A.going()) + 1 : 0, o = [P.x.toFixed(2), P.y.toFixed(2), P.a.toFixed(2), m.s, A.mode(), to, m.i].join(); if (o !== m.was || now - m.sent > 1500 || !m.sent) { m.was = o; m.sent = now; B().fast(m.id, { x: +P.x.toFixed(2), y: +P.y.toFixed(2), a: +P.a.toFixed(3), v: +P.v.toFixed(1), s: m.s, d: m.drv, c: A.mode() === 'cafe' ? 1 : A.mode() === 'bus' ? 2 : 0, n: m.k++, t: Math.round(now), g: to, l: to ? Math.round(A.left()) : 0, w: m.w, i: m.i }); } }
    const k = 1 - Math.exp(-dt * 8), rk = A.rk; mate.visible = true;
    const g = place(now, dt);
    if (riding()) { const a = P.a; if (Math.hypot(g.x - P.x, g.y - P.y) > 30) A.snap(); P.x = g.x; P.y = g.y; P.a = g.a; P.v = g.v; P.steer = (P.steer || 0) + (Math.max(-0.45, Math.min(0.45, Math.atan2(Math.sin(g.a - a), Math.cos(g.a - a)) / Math.max(dt, 0.004) * 0.3)) - (P.steer || 0)) * k; m.x = P.x; m.y = P.y; }
    const v = new T.Vector3(); let on = A.mode() !== 'cafe' && !m.inn;
    if (m.drv) { sit(man, rk); man.position.x = driving() ? -0.21 : 0.21; m.x = P.x; m.y = P.y; on = on && rk.visible; man.visible = true; man.getWorldPosition(v); v.y += 1.75; }
    else {
      if (man.parent !== mate) { mate.add(man); man.position.set(0, 0, 0); man.rotation.set(0, 0, 0); if (man.userData.pack) man.userData.pack.visible = true; man.userData.a.rotation.set(0, 0, 0); man.userData.b.rotation.set(0, 0, 0); }
      const ox = m.x, oy = m.y; m.x = g.x; m.y = g.y; m.a = g.a; const d = Math.hypot(m.x - ox, m.y - oy); m.ph += d * 2.3; mate.position.set(m.x, W.H(m.x, m.y) + 0.08, -m.y); mate.rotation.y = m.a + Math.PI / 2; man.visible = on; A.swing(man.userData, m.ph, Math.min(1, d / Math.max(dt, 0.001) / 3.4) * 0.75); v.set(m.x, mate.position.y + 2.1, -m.y);
    }
    const far = v.distanceTo(cam.position), l = m.msgs[m.msgs.length - 1]; v.project(cam); const vis = on && v.z < 1 && Math.abs(v.x) < 1.1 && far < (A.mode() === 'top' ? 1e4 : 160), x = (v.x + 1) / 2 * innerWidth | 0, y = (1 - v.y) / 2 * innerHeight | 0; tag.style.display = vis ? '' : 'none'; if (vis) tag.style.transform = `translate(${x}px,${y - 14}px) translateX(-50%)`;
    const s = l && !m.open && !l.own && now - l.got < 7000 ? cut(l.t, 60) : ''; if (bub.textContent !== s) bub.textContent = s; bub.style.display = vis && s ? '' : 'none'; if (vis && s) bub.style.transform = `translate(${x}px,${y - 20}px) translate(-50%,-100%)`;
    if (now - (m.dr || 0) > 500) { m.dr = now; draw(); }
  };

  // ---------- the box: who you are with, the chat, leaving, reporting
  const line = s => { $('ds').textContent = s; };
  const talkTo = v => { const q = m || over; if (!q) return; q.open = v; $('dc').hidden = !v; $('duo').classList.toggle('big', v); $('db').setAttribute('aria-expanded', v); if (v) { q.unread = 0; drawMsgs(); if (!$('di').disabled && matchMedia('(pointer:fine)').matches) $('di').focus(); } draw(); };
  const draw = () => {
    const q = m || over; if (!q) return; const left = m ? Math.ceil((m.t0 + 10000 - S()) / 1000) : 0, ready = !!m && left <= 0 && !!m.room, d = m && !m.drv ? Math.hypot(m.tx - P.x, m.ty - P.y) : 0, last = q.msgs[q.msgs.length - 1];
    line(!m ? over.why : m.inn ? tr(m.inn === 2 ? 'বাসে আছে' : 'ক্যাফেটেরিয়ায় আছে') : m.drv && goal() ? tr('{p} যাচ্ছি, নিজে নিজে চলছে · {d} মি', { p: pn(goal().name), d: bn(Math.round((driving() ? A.left() : m.left) / 10) * 10) }) : m.drv ? driving() ? tr('তোমার পাশে রিকশায়') : tr('রিকশা চালাচ্ছে') : d > 25 ? tr('{d} মি দূরে', { d: bn(Math.round(d / 10) * 10) }) : tr('তোমার সাথে হাঁটছে'));
    const b = $('db'); b.hidden = (!m && !q.msgs.length) || !!q.nochat; b.disabled = !!m && !ready && !q.msgs.length; b.textContent = q.open ? tr('চ্যাট গুটাও') : m && left > 0 ? tr('{s} সে পরে লেখা যাবে', { s: bn(left) }) : q.unread ? tr('নতুন লেখা ({n})', { n: bn(q.unread) }) : tr('লেখো'); b.classList.toggle('hot', !!q.unread);
    $('dgo').hidden = !m || !m.drv; $('dgo').textContent = goal() ? tr('রিকশা থামাও') : tr('নিজে নিজে চলুক'); $('dgo').classList.toggle('hot', !goal());
    $('dnr').hidden = !m || !!m.drv || !!m.inn || d < 25; $('dx').textContent = m ? tr('ছাড়ো') : tr('বন্ধ'); $('dg').hidden = !q.room || !!q.told; $('di').disabled = $('dq').disabled = !ready; $('dl2').hidden = !(last && !last.own && !q.open && q.unread); if (last) $('dl2').textContent = cut(last.t, 80);
  };
  const drawMsgs = () => { const q = m || over, l = $('dh'); l.textContent = ''; l.append(el('p', 'none', tr('এই লেখা শুধু তোমরা দুজন দেখবে। কেউ রিপোর্ট করলে তবেই অ্যাডমিন পড়তে পারবে। ফোন নম্বর বা ঠিকানা দিও না।'))); q.msgs.forEach(x => { const d = el('div', x.own ? 'own' : ''); d.append(el('p', '', cut(x.t, 300))); l.append(d); }); l.scrollTop = 1e6; };
  const got = l => { const q = m || over; if (!q) return; const old = new Map(q.msgs.map(x => [x.id, x.got])); l.forEach(x => { x.got = old.get(x.id) || S(); if (!old.has(x.id) && !x.own && !q.open) q.unread++; }); q.msgs = l; if (q.open) drawMsgs(); draw(); };
  const end = (why, quiet) => { // the walk is over; the box stays while there is something to read or report
    if (!m) return; const q = m; m = null; clearTimeout(q.h); if (q.t) q.t.no(); if (q.off) q.off(); X.ext.lock = X.ext.led = false; X.ext.seat = 0; mate.visible = false; if (man) man.removeFromParent(); tag.style.display = bub.style.display = 'none'; B().setMe({ u: null }); q.why = why; over = q; $('dr').hidden = true;
    if (q.drv && A.mode() === 'ride' && q.drv !== q.side) A.setMode('walk'); if (quiet || !q.room) { close(); if (why) A.hint(why, 4000); } else draw();
  };
  const close = () => { const q = over; over = null; if (q && q.room) q.room.leave(); $('duo').hidden = true; $('duo').classList.remove('big'); };
  const leave = () => { if (!m) return close(); const id = m.id, n = m.n; B().fast(id, { q: 1 }); const q = m; $('dx').disabled = true; setTimeout(() => { $('dx').disabled = false; if (m === q) end(tr('{n}-এর সাথে ঘোরা শেষ।', { n }), 1); }, 350); };
  $('dx').onclick = leave; $('db').onclick = () => talkTo(!(m || over).open); $('dl2').onclick = () => talkTo(true); $('dnr').onclick = () => { if (m && !m.drv) { if (A.inBus()) return; A.beside(m.tx, m.ty, m.ta); P.cam = P.a; A.focus(); } };
  $('dgo').onclick = () => { if (!m || !m.drv) return; if (!goal()) return $('bp').onclick(); if (driving()) A.halt(); else want(null); draw(); };
  $('dg').onclick = () => { $('dr').hidden = !$('dr').hidden; };
  for (const b of $('dr').querySelectorAll('[data-r]')) b.onclick = async () => {
    const q = m || over; if (!q || !q.room || q.told) return; q.told = 1; $('dr').hidden = true;
    try { await q.room.report(b.dataset.r); } catch { q.told = 0; draw(); return A.hint(tr('রিপোর্ট পাঠানো গেল না। আবার চেষ্টা করো।'), 5000); }
    block(uidOf(q.key)); if (m === q) { B().fast(q.id, { q: 1 }); await new Promise(r => setTimeout(r, 350)); if (m === q) end('', 1); } else close(); A.hint(tr('রিপোর্ট পাঠানো হয়েছে, অ্যাডমিন দেখবে। {n} আর তোমাকে অনুরোধ পাঠাতে পারবে না।', { n: q.n }), 8000);
  };
  let said = 0; $('de').onsubmit = async e => { e.preventDefault(); const t = cut($('di').value, 300), q = m; if (!t || !q || !q.room || S() < q.t0 + 10000 || Date.now() - said < 700) return; said = Date.now(); $('di').value = ''; try { await q.room.send(t); } catch { if (!$('di').value) $('di').value = t; A.hint(tr('লেখাটা পাঠানো গেল না।'), 4000); } };
  $('bd').onclick = () => { if (X.ext.race) return; if (m) return A.hint(tr('এখন {n}-এর সাথে আছো। আগে "ছাড়ো" চাপো।', { n: m.n }), 4000); msg(B() ? '' : tr('একসাথে ঘোরা এখানে চালু নেই।')); $('dl').k = ''; sheet('duos'); drawList(); };
  $('dn').onclick = () => { off = !off; store.set('sau-noask', off ? '1' : ''); if (B()) B().setMe({ b: off ? 1 : null }); $('dl').k = ''; drawList(); msg(off ? tr('এখন কেউ তোমাকে অনুরোধ পাঠাতে পারবে না।') : tr('এখন অন্যরা তোমাকে অনুরোধ পাঠাতে পারবে।')); };
  const warn = (t, ok) => { $('wx2').textContent = t; $('warn').hidden = false; $('wk').onclick = () => { $('warn').hidden = true; ok(); }; $('wk').focus(); };
  pick(girl);
  return {
    get on() { return m; }, get busy() { return !!(m || ask || yes); }, get girl() { return girl; }, blocked: u => blocked.has(u), tap, look, frame, want, turned, warn, words() { $('dl').k = ''; drawList(); draw(); if ((m || over || {}).open) drawMsgs(); if (card === 'in') $('dask').id2 = ''; else if (card === 'tap') shut(); },
    live() { B().setMe({ f: girl ? 1 : 0, b: off ? 1 : null }); drawList(); }, tick() { drawList(); }, leave: () => { if (ask) stopAsk(''); if (m) { B().fast(m.id, { q: 1 }); end('', 1); } }, request
  };
}
