// Comments, visitor count, other visitors on the map, and the two-player rickshaw race.
async function startLive(A) {
  const T = THREE, $ = id => document.getElementById(id), { P, W, N, scene, cam, ext } = A;
  const el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s != null) e.textContent = s; return e; };
  const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
  const cut = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g, ' ').trim().slice(0, n);
  const num = v => typeof v === 'number' && isFinite(v) ? v : 0;
  let tried = false, myName = cut(store.get('sau-name'), 24).replace(/^অতিথি( [০-৯]+)?$/, ''), B = null, peers = [];
  const nameOf = d => cut(d && d.n, 24) || tr('একজন');
  const inputs = [$('nm'), $('fn'), $('rn')];
  const setName = v => { v = cut(v, 24); if (v && v !== myName) { myName = v; store.set('sau-name', v); B && B.setMe({ n: v }); } for (const i of inputs) if (i.value !== myName && document.activeElement !== i) i.value = myName; };
  const named = () => {
    if ($('intro').hidden) return true; setName($('nm').value); const ok = !!cut($('nm').value, 24);
    $('ne').textContent = ok ? '' : tr('আগে একটা নাম লেখো, যেকোনো নাম চলবে।'); $('nm').setAttribute('aria-invalid', !ok); if (!ok) $('nm').focus(); return ok;
  };
  // the first page asks for a name before any of its start buttons works
  $('go').addEventListener('click', e => {
    if (e.target.closest('button') && !named()) e.stopPropagation();
  }, true);
  $('nm').addEventListener('input', () => { $('ne').textContent = ''; $('nm').removeAttribute('aria-invalid'); });
  $('nm').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) $('gw').click(); });
  for (const i of inputs) { i.value = myName; i.addEventListener('change', () => setName(i.value)); }
  const sheets = ['places', 'notes', 'race', 'top', 'kick', 'duos'], open = id => { sheets.forEach(s => $(s).hidden = s !== id); if (id) $(id).querySelector('button,input').focus(); };
  document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => { open(null); A.focus(); });

  // ---------- comments
  const LAB = { new: 'নতুন', todo: 'করা হবে', done: 'হয়ে গেছে', no: 'বাদ' }; let notes = [], filter = 'all', at = null;
  const spotNow = () => { const P = A.eye(), p = W.places.filter(p => !p.num).map(p => [Math.hypot(p.x - P.x, p.y - P.y), p]).sort((a, b) => a[0] - b[0])[0][1]; return { p: p.name, x: Math.round(P.x), y: Math.round(P.y) }; };
  const msg = (s, bad) => { $('fm').textContent = s; $('fm').className = bad ? 'bad' : ''; };
  let draft = null; // the reply the admin is writing; kept while the list redraws
  const replyBox = n => {
    const f = el('form', 'rf'), t = el('textarea'), s = el('button', 'main', tr('রিপ্লাই পাঠাও')), x = el('button', 'alt', tr('বাতিল')), w = el('div', 'row'); t.id = 'fr'; t.rows = 2; t.maxLength = 500; t.value = draft.t; t.setAttribute('aria-label', tr('তোমার রিপ্লাই')); x.type = 'button';
    t.oninput = () => { draft.t = t.value; }; x.onclick = () => { draft = null; drawNotes(); };
    f.onsubmit = async e => { e.preventDefault(); s.disabled = true; try { await B.reply(n.id, cut(t.value, 500)); draft = null; } catch { msg(tr('রিপ্লাই পাঠানো গেল না।'), 1); } drawNotes(); };
    w.append(s, x); f.append(t, w); return f;
  };
  const drawNotes = () => {
    $('bn').textContent = tr('মতামত') + (notes.length ? ' (' + bn(notes.length) + ')' : '');
    if ($('notes').hidden) return;
    const c = { all: notes.length }; notes.forEach(n => c[n.s] = (c[n.s] || 0) + 1);
    $('fa').hidden = !(B && B.signIn); if (B && B.signIn) $('fa').onclick = () => B.signIn().catch(() => msg(tr('সাইন ইন হয়নি।'), 1));
    const f = $('ff'); f.textContent = ''; for (const k of ['all', 'new', 'todo', 'done', 'no']) { if (k !== 'all' && !c[k]) continue; const b = el('button', '', (k === 'all' ? tr('সব') : tr(LAB[k])) + ' ' + bn(c[k] || 0)); b.setAttribute('aria-pressed', filter === k); b.onclick = () => { filter = k; drawNotes(); }; f.append(b); }
    const typing = document.activeElement && document.activeElement.id === 'fr' ? document.activeElement.selectionStart : -1;
    const l = $('fl'); l.textContent = ''; const show = notes.filter(n => filter === 'all' || n.s === filter).reverse();
    if (!show.length) l.append(el('p', 'none', B ? tr('এখনও কোনো মতামত নেই। প্রথমটা তুমিই লেখো।') : ''));
    show.forEach(n => {
      const a = el('article', 's-' + n.s), h = el('header'); h.append(el('b', '', nameOf(n)), el('i', '', ago(num(n.at)))); if (n.s !== 'new') h.append(el('em', '', tr(LAB[n.s] || '')));
      a.append(h, el('p', '', cut(n.t, 500))); const r = el('div', 'row');
      if (n.r && cut(n.r.t, 500)) { const q = el('div', 'rep'); q.append(el('b', '', tr('অ্যাডমিন রিপ্লাই দিয়েছে')), el('i', '', ago(num(n.r.at))), el('p', '', cut(n.r.t, 500))); a.append(q); }
      if (n.p) { const b = el('button', 'lk', tr('{p} দেখো', { p: pn(cut(n.p, 60)) })); b.onclick = () => { if (ext.race) return; open(null); A.teleport(num(n.x), num(n.y)); }; r.append(b); }
      if (B.owner) for (const k of ['todo', 'done', 'no']) { const b = el('button', 'st', tr(LAB[k])); b.setAttribute('aria-pressed', n.s === k); b.onclick = () => B.setState(n.id, n.s === k ? 'new' : k).catch(() => msg(tr('বদলানো গেল না।'), 1)); r.append(b); }
      if (n.own || B.owner) { const b = el('button', 'lk', tr('মুছে ফেলো')); let sure; b.onclick = () => { if (!sure) { sure = 1; b.textContent = tr('সত্যি মুছবে?'); return; } B.delNote(n).catch(() => msg(tr('মোছা গেল না।'), 1)); }; r.append(b); }
      if (B.owner) { const b = el('button', 'lk', n.r ? tr('রিপ্লাই বদলাও') : tr('রিপ্লাই দাও')); b.onclick = () => { draft = { id: n.id, t: n.r ? cut(n.r.t, 500) : '' }; drawNotes(); $('fr').focus(); }; r.append(b); }
      a.append(r); if (B.owner && draft && draft.id === n.id) a.append(replyBox(n)); l.append(a);
    });
    if (typing >= 0 && $('fr')) { $('fr').focus(); $('fr').setSelectionRange(typing, typing); }
  };
  $('bn').onclick = () => { if (ext.race) return; at = spotNow(); $('fp').textContent = tr('কাছের জায়গা: ') + pn(at.p); msg(B ? (B.canWrite ? '' : tr('এই পেজ থেকে তুমি মতামত পড়তে পারবে, লিখতে পারবে না।')) : (tried ? tr('মতামতের ব্যবস্থা এখানে চালু নেই।') : tr('যুক্ত হচ্ছে, একটু পরে আবার খোলো।')), !B); open('notes'); drawNotes(); };
  let lastSent = 0;
  $('fform').onsubmit = async e => {
    e.preventDefault(); const t = cut($('ft').value, 500), n = cut($('fn').value, 24);
    if (!n) { msg(tr('তোমার নামটা লেখো।'), 1); return $('fn').focus(); } if (t.length < 4) { msg(tr('কী পাল্টাতে চাও, একটু লিখে দাও।'), 1); return $('ft').focus(); }
    if (!B || !B.canWrite) return msg(tr('এখান থেকে মতামত পাঠানো যাচ্ছে না।'), 1); if (Date.now() - lastSent < 15000) return msg(tr('একটু পরে আবার পাঠাও।'), 1);
    setName(n); $('fs').disabled = true; msg(tr('পাঠানো হচ্ছে…'));
    try { await B.addNote({ n, t, ...at }); lastSent = Date.now(); $('ft').value = ''; filter = 'all'; msg(tr('পাঠানো হয়েছে। ধন্যবাদ!')); drawNotes(); } catch { msg(tr('পাঠানো গেল না। ইন্টারনেট দেখে আবার চেষ্টা করো।'), 1); }
    $('fs').disabled = false;
  };

  // ---------- race courses, on the real roads
  const pl = s => W.places.find(p => p.name.includes(s));
  const C = [['জুলাই ৩৬', 'কাঁঠাল চত্বর'], ['জুলাই ৩৬', 'দুররে সামাদ'], ['২ নং', '৩ নং'], ['জুলাই ৩৬', '৬ নং'], ['জুলাই ৩৬', 'মাদানী']].map(([a, b]) => { const s = pl(a), e = pl(b), r = A.route(s.node, e.node); let d = 0; const cum = r.p.map((p, i) => d += i ? Math.hypot(p[0] - r.p[i - 1][0], p[1] - r.p[i - 1][1]) : 0); return { s, e, p: r.p, cum, len: d, get name() { return pn(s.name) + tr(' থেকে ') + pn(e.name); } }; });
  let course = 0;
  const secs = ms => { const s = ms / 1000; return (s >= 60 ? bn(Math.floor(s / 60)) + tr(' মি ') : '') + bn((s % 60).toFixed(1)) + tr(' সে'); };
  const bestKey = i => 'sau-best-' + i + (i === 1 ? 'b' : ''); // course 1 got a new finish, so its old best time no longer counts
  const drawCourses = () => { const l = $('rc'); l.textContent = ''; C.forEach((c, i) => { const b = el('button'), best = +store.get(bestKey(i)); b.append(el('b', '', c.name), el('i', '', bn(Math.round(c.len / 10) * 10) + tr(' মি') + (best ? tr(' · সেরা ') + secs(best) : ''))); b.setAttribute('aria-pressed', course === i); b.onclick = () => { course = i; drawCourses(); }; l.append(b); }); };
  // guide arrows on the road and a finish arch
  const arrow = new T.InstancedMesh(new T.ShapeGeometry(new T.Shape([[-0.9, -0.7], [0, 0.5], [0.9, -0.7], [0.9, 0.1], [0, 1.3], [-0.9, 0.1]].map(a => new T.Vector2(...a)))), new T.MeshBasicMaterial({ color: '#ffc62e', side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), 260); arrow.visible = false; arrow.frustumCulled = false; scene.add(arrow);
  const arch = new T.Group(); { const m = new T.MeshLambertMaterial({ color: '#d3222a' }); for (const s of [-3.6, 3.6]) { const q = new T.Mesh(new T.BoxGeometry(0.35, 5, 0.35), m); q.position.set(s, 2.5, 0); arch.add(q); } const cv = el('canvas'); cv.width = 1024; cv.height = 144; const g = cv.getContext('2d'); g.fillStyle = '#d3222a'; g.fillRect(0, 0, 1024, 144); for (let i = 0; i < 64; i++) for (const y of [0, 128]) { g.fillStyle = (i + (y ? 1 : 0)) % 2 ? '#fff' : '#12261c'; g.fillRect(i * 16, y, 16, 16); } g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 84px Roboto,"Noto Sans Bengali",sans-serif'; g.fillText('FINISH · শেষ সীমানা', 512, 76); const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; for (const o of [0, Math.PI]) { const q = new T.Mesh(new T.PlaneGeometry(7.5, 1.05), new T.MeshBasicMaterial({ map: t })); q.position.set(0, 4.6, o ? -0.02 : 0.02); q.rotation.y = o; arch.add(q); } } arch.visible = false; scene.add(arch);
  const pointAt = (c, d) => { let i = 1; while (i < c.cum.length - 1 && c.cum[i] < d) i++; const a = c.p[i - 1], b = c.p[i], t = Math.max(0, Math.min(1, (d - c.cum[i - 1]) / (c.cum[i] - c.cum[i - 1] || 1))); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, Math.atan2(b[1] - a[1], b[0] - a[0])]; };
  const progress = (c, x, y, from) => { // furthest point of the course near the rider; never jumps far ahead
    let bd = 14, bp = from; for (let i = 1; i < c.p.length; i++) { if (c.cum[i] < from - 15 || c.cum[i - 1] > from + 25) continue; const [a, b] = [c.p[i - 1], c.p[i]], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))), k = Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t); if (k < bd) { bd = k; bp = c.cum[i - 1] + (c.cum[i] - c.cum[i - 1]) * t; } } return bp; };
  let race = null; // {c, i, rid, foe, foeName, side, t0, prog, fp, foeF, mine, end}
  const big = s => { $('rb').textContent = s; $('rb').hidden = !s; };
  const begin = (i, rid, foe, foeName, side) => {
    if (duo.on) duo.leave(); pit.quit(); const c = C[i]; open(null); $('ask').hidden = true; endTalk(); $('rend').hidden = true; if (race) stop();
    A.setMode('ride', 1); const [x, y, a] = pointAt(c, 1), o = foe ? side * 1.25 : 0; P.x = x - Math.sin(a) * o; P.y = y + Math.cos(a) * o; P.a = P.cam = a; P.v = 0; A.snap();
    race = ext.race = { c, i, rid, foe, foeName, side, prog: 0, fp: 0, seen: performance.now(), n: 0, hits: 0, fh: 0, go: performance.now() + 4000 }; ext.lock = true; ext.path = c.p; ext.done = () => race ? race.prog : 0;
    const q = new T.Object3D(), up = new T.Vector3(0, 0, 1); let k = 0; for (let d = 14; d < c.len - 4 && k < 260; d += 12) { const [u, v, b] = pointAt(c, d); q.position.set(u, W.H(u, v) + 0.16, -v); q.rotation.set(-Math.PI / 2, 0, b - Math.PI / 2, 'YXZ'); q.updateMatrix(); arrow.setMatrixAt(k++, q.matrix); } arrow.count = k; arrow.instanceMatrix.needsUpdate = true; arrow.visible = true;
    const [u, v, b] = pointAt(c, c.len - 0.5); arch.position.set(u, W.H(u, v), -v); arch.rotation.y = b + Math.PI / 2; arch.visible = true;
    $('rh').hidden = false; $('hud').classList.add('racing'); A.hint('');
    if (foe) { race.off = B.onFast(rid, (k, d) => { if (!race || k !== race.foe) return; race.seen = performance.now(); race.fd = d; if (num(d.h) > race.fh) { race.fh = num(d.h); const f = figs.get(k); if (f) thrown(f, k, 1); } race.fp = Math.max(race.fp, num(d.p)); if (d.f && !race.foeF) race.foeF = num(d.f); if (d.q) race.gone = 1; }); B.setMe({ o: null, busy: 1 }); }
  };
  const stop = () => { if (!race) return; race.off && race.off(); race = ext.race = ext.path = null; ext.lock = false; arrow.visible = arch.visible = false; $('rh').hidden = true; big(''); $('hud').classList.remove('racing'); if (B) B.setMe({ o: null, j: null, g: null, busy: null }); };
  const finish = text => { const r = race, m = r.mine; $('rt').textContent = text; $('rd').textContent = (m ? tr('তোমার সময় ') + secs(m) : '') + (r.foeF ? (m ? ' · ' : '') + r.foeName + ': ' + secs(r.foeF) : ''); if (m) Snd.play('clap', { same: 1, vol: 0.7 }); const again = !!r.foe; stop(); $('rend').hidden = false; $('ra').textContent = again ? tr('আবার রেসে ডাকো') : tr('আবার চালাও'); $('ra').onclick = () => { endTalk(); $('rend').hidden = true; again ? offer(r.i) : begin(r.i); }; $('ra').focus(); if (again && m && r.foeF) askTalk(r); greet.after(r.foe, r.foeName, tr('সিকৃবি ম্যাপ'), 1); };
  $('rx').onclick = () => { endTalk(); $('rend').hidden = true; A.focus(); };
  // after a race both finished: talk on the Stranger page, only if both want to
  let talk = null, talkT;
  const say = (s, y, n) => { $('tt').textContent = s; $('ty').hidden = !y; $('ty').textContent = y || ''; $('tn').hidden = !n; $('tk').hidden = false; };
  const endTalk = () => { clearTimeout(talkT); if (talk) talk.no(); talk = null; $('tk').hidden = true; };
  const askTalk = r => {
    if (!B || !B.talk) return; const n = r.foeName; let mine = false, asked = false;
    const over = s => { clearTimeout(talkT); talk = null; say(s); };
    const t = talk = B.talk(r.foe, r.rid, r.side === 1, (k, room) => {
      if (talk !== t) return;
      if (k === 'asked') { asked = true; if (!mine) say(n + tr(' তোমার সাথে কথা বলতে চায়। রাজি হলে দুজনের জন্য Stranger পেজে আলাদা চ্যাট খুলবে।'), tr('রাজি'), 1); }
      else if (k === 'go') { over(tr('চ্যাট খুলছে…')); location.href = '/stranger.html#room=' + room; }
      else if (k === 'no') over(mine ? n + tr(' বলেছে, এখন না।') : ''), $('tk').hidden = !mine;
      else if (mine || asked) over(k === 'gone' ? n + tr(' চলে গেছে।') : tr('চ্যাট খোলা গেল না।'));
      else endTalk();
    });
    if (!t) return;
    say(n + tr('-এর সাথে কথা বলবে?'), tr('কথা বলো'));
    $('ty').onclick = async () => {
      mine = true; say(asked ? tr('চ্যাট খুলছে…') : n + tr('-কে জিজ্ঞেস করা হয়েছে। রাজি হলে দুজনেই Stranger চ্যাটে যাবে।'));
      clearTimeout(talkT); talkT = setTimeout(() => { if (talk !== t) return; t.no(); over(tr('সাড়া পাওয়া গেল না।')); }, 60000);
      try { await t.yes(); } catch (e) { if (talk === t) { t.no(); over(e.message === 'banned' ? tr('Stranger চ্যাটে তুমি এখন কথা বলতে পারবে না।') : tr('চ্যাট খোলা গেল না।')); } }
    };
    $('tn').onclick = endTalk;
  };
  $('rq').onclick = () => { if (!race) return; if (race.foe && B) B.fast(race.rid, { q: 1, p: race.prog }); const r = race; setTimeout(() => { if (race === r) { stop(); A.hint(tr('রেস থেকে বের হয়ে গেছো।'), 4000); } }, r.foe ? 350 : 0); };
  const raceFrame = now => {
    const r = race, left = r.go - now;
    if (left > 0) { big(left > 3000 ? tr('রেডি?') : bn(Math.ceil(left / 1000))); }
    else {
      if (ext.lock && !r.mine) { ext.lock = false; big(tr('চলো!')); Snd.whistle(0.6); setTimeout(() => race === r && !r.mine && big(''), 900); }
      if (!r.mine) { r.prog = progress(r.c, P.x, P.y, r.prog); if (r.prog > r.c.len - 3) { r.mine = Math.round(now - r.go); ext.lock = true; P.v = 0; const k = bestKey(r.i), b = +store.get(k); if (!b || r.mine < b) store.set(k, r.mine); r.fin = now; if (r.foe) big(r.foeF && r.foeF < r.mine ? tr('পৌঁছে গেছো') : tr('সবার আগে!')); } }
    }
    const t = r.mine || Math.max(0, now - r.go); $('r1').textContent = secs(t); const lm = Math.max(0, Math.round((r.c.len - r.prog) / 5) * 5);
    $('r2').textContent = r.foe ? (Math.abs(r.prog - r.fp) < 2 ? tr('সমান সমান') : r.prog > r.fp ? tr('তুমি ') + bn(Math.round(r.prog - r.fp)) + tr(' মি এগিয়ে') : r.foeName + ' ' + bn(Math.round(r.fp - r.prog)) + tr(' মি এগিয়ে')) + tr(' · বাকি ') + bn(lm) + tr(' মি') : tr('বাকি ') + bn(lm) + tr(' মি');
    if (!r.foe) { if (r.mine && now - r.fin > 700) finish(tr('পৌঁছে গেছো!')); return; }
    if (now - (r.sent || 0) > 110) { r.sent = now; B.fast(r.rid, { x: +P.x.toFixed(2), y: +P.y.toFixed(2), a: +P.a.toFixed(3), v: +P.v.toFixed(1), h: r.hits, p: Math.round(r.prog), n: r.n++, ...(r.mine ? { f: r.mine } : {}) }); }
    if (r.mine && r.foeF) { if (now - r.fin > 900) finish(r.mine === r.foeF ? tr('একদম সমান সমান!') : r.mine < r.foeF ? tr('তুমি জিতেছো!') : r.foeName + tr(' জিতেছে!')); }
    else if (r.gone || now - r.seen > 12000) finish(r.foeName + tr(' রেস ছেড়ে গেছে।') + (r.mine ? tr(' তুমি জিতেছো!') : ''));
    else if (r.mine && now - r.fin > 90000) finish(tr('তুমি জিতেছো!'));
  };

  // ---------- penalty shootout: same invitation as a race, under a course number that no race has
  const PEN = 99, pen = ext.kick = makeKick({ W, P, A, scene, cam, calm: matchMedia('(prefers-reduced-motion:reduce)').matches, $, el, cut, big, fast: (r, o) => B && B.fast(r, o), onFast: (r, f) => B.onFast(r, f), free: () => { pit.leave(); },
    done(r, text) { $('rt').textContent = text; $('rd').textContent = tr('তুমি {a} · {n} {b}', { a: bn(r.a), n: r.foeName, b: bn(r.b) }); $('ra').textContent = r.foe ? tr('আবার ডাকো') : tr('আবার খেলো'); $('ra').onclick = () => { endTalk(); $('rend').hidden = true; r.foe ? offer(PEN) : kickOff(); }; $('rend').hidden = false; $('ra').focus(); if (r.foe) askTalk(r); greet.after(r.foe, r.foeName, '', 1); } });
  const kickOff = (rid, foe, foeName, side) => { if (duo.on) duo.leave(); open(null); endTalk(); for (const i of ['ask', 'wait', 'rend']) $(i).hidden = true; if (!foe) cancel(); else B.setMe({ o: null }); pit.join({ rid, foe, foeName, side }); };
  // Two goals, so at most two shootouts at a time; everybody else waits in line and can walk about meanwhile.
  // Each match has one entry in the line (the caller's); the opponent's entry only says that they are still there. An entry without a sign of life for 25 s no longer counts.
  const pit = (() => {
    const DEAD = 25000; let w = null, list = [], seen = 0, watching = false;
    const live = () => list.filter(e => B.now() - num(e.h) < DEAD), games = l => l.filter(e => e.s === 0 || e.s === 1), line = l => l.filter(e => e.s === -1).sort((a, b) => a.t - b.t || (a.key < b.key ? -1 : 1));
    const leave = () => { if (w) { w = null; $('wait').hidden = true; if (B && B.pitch) B.pitch.leave(); } if (B) B.setMe({ o: null, j: null, g: null, busy: alone ? 2 : null }); };
    const quit = text => { if (!w || w.on) return; leave(); if (text) A.hint(text, 5000); };
    const start = goal => { const q = w; q.on = 1; q.s = q.foe && q.side === -1 ? -2 : goal; if (duo.on) duo.leave(); open(null); endTalk(); for (const i of ['ask', 'wait', 'rend', 'pop', 'pg']) $(i).hidden = true; pen.begin(q.rid, q.foe, q.foeName, q.side, goal); if (q.foe) B.setMe({ o: null, busy: 1 }); };
    const look = () => {
      if (!B || !B.pitch) return; const l = live(), g = games(l), q = line(l);
      if (!$('kick').hidden) $('km').textContent = g.length < 2 && !q.length ? '' : tr('দুই গোলপোস্টেই খেলা চলছে, ওয়েটিংয়ে {n}টা খেলা। তোমার সিরিয়াল এলেই শুরু হবে।', { n: bn(q.length) });
      if (!w) return; const own = l.find(e => e.key === B.key); if (own) w.t = own.t;
      if (w.on) { if (own && own.s >= 0 && g.some(e => e.s === own.s && e.key !== own.key && (e.t < own.t || (e.t === own.t && e.key < own.key)))) { A.setMode('walk'); A.hint(tr('এই গোলপোস্টে আরেকটা খেলা চলছে। আবার সিরিয়াল নাও।'), 6000); } return; }
      const p = w.foe && l.find(e => e.key === w.foe && e.r === w.r); if (p) w.met = 1; else if (w.foe && (w.met || performance.now() - w.at > 15000)) return quit(w.foeName + tr(' চলে গেছে।'));
      if (w.foe && w.side === -1) { if (p && p.s >= 0) return start(p.s); }
      else if (w.ok && !w.claim && (!w.foe || p) && q[0] && q[0].key === B.key) {
        const free = [0, 1].filter(i => !g.some(e => e.s === i)).sort((a, b) => pen.far(a) - pen.far(b));
        if (free.length) { const n = w; n.claim = 1; B.pitch.put({ t: n.t, s: free[0], r: n.r }).then(() => { if (w === n) start(free[0]); }, () => { n.claim = 0; }); return; }
      }
      const i = q.findIndex(e => e.key === (w.side === -1 ? w.foe : B.key)); if (i < 0 || (g.length < 2 && !i)) return;
      $('wt').textContent = tr('দুই গোলপোস্টেই খেলা চলছে। তোমার সিরিয়াল {n}। ততক্ষণ ঘুরতে পারো, পালা এলে নিজেই শুরু হবে।', { n: bn(i + 1) }); $('wait').hidden = false;
    };
    return {
      get on() { return !!w && !w.on; }, get list() { return list; }, leave, quit, look,
      join(o) {
        if (w) leave(); if (!B || !B.pitch) { w = { ...o }; return start(0); } if (!watching) this.watch();
        const n = w = { ...o, r: o.rid ? parseInt(o.rid, 36) % 1e9 || 1 : 0, at: performance.now(), sent: performance.now(), t: 0 }; pen.bring();
        B.pitch.join({ s: o.foe && o.side === -1 ? -2 : -1, r: n.r }).then(() => { n.ok = 1; if (w === n) look(); }, () => { if (w === n) quit(tr('এখন খেলা শুরু করা যাচ্ছে না। একটু পরে আবার চেষ্টা করো।')); });
      },
      watch() { if (watching || !B || !B.pitch) return; watching = true; B.pitch.watch(l => { list = l; look(); }); },
      // runs with the picture, so a page in the background stops giving signs of life and loses its place to somebody who is there
      frame(now) {
        if (now - seen < 1000) return; seen = now; if (w && w.t) { const gap = now - w.sent; if (w.on && gap > DEAD) { A.setMode('walk'); return A.hint(tr('অনেকক্ষণ বাইরে ছিলে, তাই খেলা শেষ হয়ে গেছে।'), 6000); } if (gap > 8000 && (w.on || !w.claim)) { w.sent = now; B.pitch.put({ t: w.t, s: w.on ? w.s : w.foe && w.side === -1 ? -2 : -1, r: w.r }).catch(() => {}); } } look();
      }
    };
  })();
  // ---------- going round together with one chosen person
  ext.clock = () => B ? B.now() : Date.now();
  const bus = ext.bus = makeBus({ W, P, A, N, scene, cam, ext, $, el, num, nameOf, others: () => others(), alone: () => alone, look: g => LOOK(g), tap: k => duo.tap(k), key: () => B && B.key, now: () => B ? B.now() : Date.now(), B: () => B, sheet: id => open(id), busy: () => pit.on || pen.on || duo.busy && ext.lock });
  const cars = ext.cars = makeTraffic({ W, P, A, scene, cam, ext, num, others: () => others(), alone: () => alone, now: () => B ? B.now() : Date.now() });
  const tunes = makeTunes({ $, cam, tv: () => A.mode() === 'cafe' ? room && room.tv : bus.tv, now: () => B ? B.now() : Date.now(), focus: () => A.focus(), where: () => A.mode() === 'cafe' ? 'cafe' : bus.seat >= 0 ? 'bus' : '' }); Snd.spoken = s => tunes.duck(s * 1000 + 300);
  const duo = ext.duo = makeDuo({ B: () => B, W, P, A, scene, cam, ext, $, el, cut, num, store, nameOf, named: () => named(), sheet: id => open(id), others: () => others(), uidOf: k => uidOf(k), alone: () => alone, look: g => LOOK(g), quiet: () => { pit.quit(); if (mineO || joined) cancel(); for (const i of ['ask', 'wait', 'rend', 'pop']) $(i).hidden = true; } });

  const enter = (c, ...a) => c === PEN ? kickOff(...a) : begin(c, ...a);
  $('pg').onclick = $('bk').onclick = () => { if (ext.race || A.inBus()) return; $('kl').disabled = !B; $('km').textContent = B ? '' : tr('দুইজনের খেলা এখানে চালু নেই, কম্পিউটারের সাথে খেলা যাবে।'); open('kick'); pen.bring(); if (B) pit.look(); };
  $('ks').onclick = () => kickOff(); $('kl').onclick = () => offer(PEN);

  // ---------- asking for a race: an open call to everyone who is on the map now
  let mineO = null, joined = null, ignored = new Set(), offT;
  const rmsg = s => { $('rm').textContent = s; };
  const others = () => peers.filter(p => !p.me);
  const cancel = quiet => { clearTimeout(offT); if (mineO || joined) B.setMe({ o: null, j: null, g: null }); mineO = joined = null; $('wait').hidden = true; if (quiet) A.hint(quiet, 5000); };
  const waiting = () => { const n = others().length; $('wt').textContent = n ? mineO && mineO.c === PEN ? tr('লাইভের {n} জনকে শুটআউটে ডাকা হয়েছে। কেউ রাজি হলেই শুরু।', { n: bn(n) }) : tr('লাইভের ') + bn(n) + tr(' জনকে রেসে ডাকা হয়েছে। কেউ রাজি হলেই শুরু।') : tr('এখন আর কেউ লাইভে নেই। কেউ ঢুকলেই ডাক দেখবে।'); };
  const offer = i => {
    if (!B) return; if (duo.busy) return A.hint(tr('আগে একসাথে ঘোরা শেষ করো, তারপর ডাকো।'), 4000); if (i !== PEN) course = i; open(null); pit.quit(); cancel();
    mineO = { id: Math.random().toString(36).slice(2, 10), c: i }; B.setMe({ o: mineO, j: null, g: null }); waiting(); $('wait').hidden = false; offT = setTimeout(() => cancel(tr('কেউ সাড়া দেয়নি। একটু পরে আবার ডেকো।')), 180000);
  };
  $('wx').onclick = () => pit.on ? pit.quit(tr('ওয়েটিং থেকে বের হয়ে গেছো।')) : cancel(tr('আহ্বান তুলে নেওয়া হয়েছে।'));
  $('ro').onclick = () => { setName($('rn').value); if (!cut($('rn').value, 24)) { rmsg(tr('তোমার নামটা লেখো, যাতে অন্যরা চিনতে পারে।')); return $('rn').focus(); } offer(course); };
  $('rs').onclick = () => { setName($('rn').value); cancel(); begin(course); };
  $('br').onclick = () => { if (ext.race || A.inBus()) return; rmsg(B ? '' : tr('দুইজনের রেস এখানে চালু নেই, একা চালানো যাবে।')); $('ro').disabled = !B; drawCourses(); count(); open('race'); };
  $('ai').onclick = () => { const p = $('ask').p; ignored.add(p.d.o.id); $('ask').hidden = true; };
  $('ay').onclick = () => { if (!named()) return; const p = $('ask').p, o = p.d.o; ignored.add(o.id); $('ask').hidden = true; cancel(); joined = { id: o.id, c: o.c, key: p.key, n: nameOf(p.d) }; B.setMe({ j: { id: o.id } }); $('wt').textContent = joined.n + tr('-এর সাথে জোড়া লাগানো হচ্ছে…'); $('wait').hidden = false; offT = setTimeout(() => cancel(tr('সাড়া পাওয়া গেল না।')), 10000); };
  const negotiate = () => {
    if (race || pen.on || pit.on || duo.busy) { $('ask').hidden = true; return; }
    if (mineO) { const q = others().find(p => p.d.j && p.d.j.id === mineO.id); if (q) { const m = mineO; clearTimeout(offT); mineO = null; $('wait').hidden = true; B.setMe({ o: null, g: { id: m.id, to: q.key } }); enter(m.c, m.id, q.key, nameOf(q.d), 1); return; } }
    if (joined) { const h = peers.find(p => p.key === joined.key), g = h && h.d.g; if (g && g.id === joined.id) { const j = joined; clearTimeout(offT); joined = null; $('wait').hidden = true; if (g.to === B.key) enter(j.c, j.id, j.key, j.n, -1); else { B.setMe({ j: null }); A.hint(tr('একটু দেরি হয়ে গেছে, আরেকজন আগে রাজি হয়েছে।'), 5000); } return; } if (!h) return cancel(joined.n + tr(' চলে গেছে।')); }
    const a = $('ask'), c = !joined && !mineO && others().find(p => p.d.o && (C[p.d.o.c] || p.d.o.c === PEN) && typeof p.d.o.id === 'string' && !ignored.has(p.d.o.id));
    if (!c) { a.hidden = true; return; }
    a.p = c; if (c.d.o.c === PEN) { $('at').textContent = nameOf(c.d) + tr(' পেনাল্টি শুটআউটে ডাকছে'); $('ad').textContent = tr('একজন শট দেবে, একজন গোলী'); a.hidden = false; return; }
    $('at').textContent = nameOf(c.d) + tr(' রেসে ডাকছে'); $('ad').textContent = pn(C[c.d.o.c].e.name) + tr(' পর্যন্ত, ') + bn(Math.round(C[c.d.o.c].len / 10) * 10) + tr(' মিটার'); a.hidden = false;
  };

  // ---------- points: one for each live person hit, one for each full minute on the site; a new round every five minutes by the clock
  const RND = 3e5, clock = () => B ? B.now() : Date.now(), uidOf = k => k.includes('_') ? k.slice(0, k.lastIndexOf('_')) : k;
  let round = 0, mine = 0, since = 0, beat = 0, table = [], last = null, toast = 0; const lastHit = new Map();
  const point = (k, n, sure) => { const t = Date.now(), u = uidOf(k); if (!B || u === uidOf(B.key) || (!sure && t - (lastHit.get(u) || 0) < 10000)) return false; lastHit.set(u, t); mine = Math.min(999, mine + n); B.setMe({ k: mine, w: round }); return true; }; // the same person counts again after 10 s
  const rank = t => {
    const best = new Map(); peers.forEach(p => {
      const d = p.me ? { n: myName, c: since, k: mine, w: round } : p.d, n = cut(d.n, 24); if (!n || !num(d.c)) return;
      const c = Math.min(t, Math.max(num(d.c), t - 864e5)), h = d.w === round ? Math.max(0, Math.min(999, Math.floor(num(d.k)))) : 0, m = Math.max(0, Math.floor((t - Math.max(c, round * RND)) / 6e4)), r = { n, me: p.me, h, m, on: t - c, pts: h + m }, u = uidOf(p.key), o = best.get(u);
      if (!o || (r.me && !o.me) || (!o.me && r.pts > o.pts)) best.set(u, r);
    });
    return [...best.values()].sort((a, b) => b.pts - a.pts || b.h - a.h || b.on - a.on);
  };
  const stay = ms => { const m = Math.floor(ms / 6e4), h = Math.floor(m / 60); return h ? tr('{h} ঘণ্টা {m} মিনিট', { h: bn(h), m: bn(m % 60) }) : m ? tr('{m} মিনিট', { m: bn(m) }) : tr('১ মিনিটের কম'); };
  // all-time best: the most points in one round and the longest stay, kept for good
  let view = 'live', best = null, offBest = null, own, saving = false;
  const keepBest = async () => {
    if (own === undefined) { own = null; try { own = await B.myBest() || {}; } catch { own = null; } } const r = table.find(r => r.me); if (!own || !r || saving) return;
    const m = Math.min(1440, Math.floor(r.on / 6e4)), z = last && last.find(r => r.me), q = z && z.pts > r.pts ? z : r, up = q.pts > num(own.p), o = { n: r.n, p: up ? Math.min(300, q.pts) : num(own.p), h: up ? Math.min(300, q.h) : num(own.h), m: Math.max(m, num(own.m)) }; if (!o.p || (o.p === own.p && o.m === own.m && o.n === own.n)) return;
    saving = true; try { await B.setBest(o); own = o; } catch { own = null; } saving = false;
  };
  const drawBest = () => {
    const l = $('to'), list = (best || []).map(r => ({ n: nameOf(r), p: num(r.p), h: num(r.h), m: num(r.m), id: r.id, me: r.me })).filter(r => r.p > 0).sort((a, b) => b.p - a.p || b.h - a.h || b.m - a.m), a = list[0]; l.textContent = '';
    $('tl').textContent = a ? tr('রেকর্ড: ৫ মিনিটে {p} পয়েন্ট, {n}', { p: bn(a.p), n: a.n }) : best ? tr('এখনও কোনো রেকর্ড নেই।') : tr('আনা হচ্ছে…');
    list.forEach((r, i) => { const e = el('li', r.me ? 'me' : ''), d = el('div'); d.append(el('b', '', r.n + (r.me ? tr(' (তুমি)') : '')), el('i', '', tr('সবচেয়ে বেশি টানা {t} · ধাক্কা আর ঘুষিতে {h} পয়েন্ট', { t: stay(r.m * 6e4), h: bn(r.h) }))); if (B.owner) { const x = el('button', 'lk', tr('মুছে ফেলো')); let sure; x.onclick = () => { if (!sure) { sure = 1; x.textContent = tr('সত্যি মুছবে?'); return; } B.delBest(r.id).catch(() => {}); }; d.append(x); } e.append(el('span', '', bn(i + 1)), d, el('em', '', bn(r.p))); l.append(e); });
    $('tp').textContent = '';
  };
  const showBoard = v => {
    view = v; $('vl').setAttribute('aria-pressed', v === 'live'); $('vb').setAttribute('aria-pressed', v === 'best'); $('nl2').hidden = v !== 'live'; $('nb2').hidden = v !== 'best';
    if (v === 'best' && !offBest && B) offBest = B.onBest(l => { best = l; if (view === 'best') drawBest(); }); if (v === 'best') drawBest(); else drawTop();
  };
  $('vl').onclick = () => showBoard('live'); $('vb').onclick = () => showBoard('best');
  const drawTop = () => {
    const me = table.find(r => r.me); $('bl').textContent = tr('লিডারবোর্ড') + (me ? ' · ' + bn(me.pts) : ''); $('bl').hidden = !B; if ($('top').hidden) { if (offBest) { offBest(); offBest = best = null; } return; } if (view !== 'live') return;
    const s = Math.max(0, Math.ceil(((round + 1) * RND - clock()) / 1000)); $('tl').textContent = tr('নতুন র‍্যাংকিং {t} পরে', { t: bn(Math.floor(s / 60)) + ':' + bn(String(s % 60).padStart(2, '0')) });
    const l = $('to'); l.textContent = ''; table.slice(0, 50).forEach((r, i) => { const e = el('li', r.me ? 'me' : ''), d = el('div'); d.append(el('b', '', r.n + (r.me ? tr(' (তুমি)') : '')), el('i', '', tr('টানা {t} · ধাক্কা আর ঘুষিতে {h} পয়েন্ট', { t: stay(r.on), h: bn(r.h) }))); e.append(el('span', '', bn(i + 1)), d, el('em', '', bn(r.pts))); l.append(e); });
    if (!table.length) l.append(el('p', '', tr('নাম দিয়ে ম্যাপে ঢুকলে এখানে দেখাবে।')));
    $('tp').textContent = last && last.length ? tr('আগের র‍্যাংকিং: ') + last.slice(0, 5).map((r, i) => bn(i + 1) + '. ' + r.n + ' (' + bn(r.pts) + ')').join(', ') : '';
  };
  const tick = () => {
    const t = clock(), now = Date.now(), w = Math.floor(t / RND); if (!since || now - beat > 90000) since = t; beat = now; // a page that slept starts its time again
    if (w !== round) { if (round && w === round + 1) { last = rank(w * RND); if (last.length) toast = now; } round = w; mine = 0; }
    if (since !== tick.c || round !== tick.w) { tick.c = since; tick.w = round; B.setMe({ c: Math.round(since), k: mine, w: round }); }
    table = rank(t); drawTop(); keepBest();
    if (toast && now - toast > 30000) toast = 0;
    if (toast && tick.skip) toast = 0;
    if (toast && !pen.on && $('ask').hidden && $('wait').hidden && $('rend').hidden && $('top').hidden) { toast = 0; const l = $('pl'); l.textContent = ''; last.slice(0, 5).forEach((r, i) => l.append(el('span', r.me ? 'me' : '', bn(i + 1) + '. ' + r.n + ' · ' + bn(r.pts)))); const i = last.findIndex(r => r.me); if (i > 4) l.append(el('span', 'me', tr('তুমি {i} নম্বরে · {p}', { i: bn(i + 1), p: bn(last[i].pts) }))); $('pop').hidden = false; clearTimeout(tick.h); tick.h = setTimeout(() => { $('pop').hidden = true; }, 12000); }
    if (!$('ask').hidden || !$('wait').hidden) $('pop').hidden = true;
  };
  // cut away once, the top five stay away for the rest of the visit; the leaderboard button is still there
  $('py').onclick = () => { tick.skip = true; $('pop').hidden = true; A.focus(); };
  $('bl').onclick = () => { if (ext.race) return; $('pop').hidden = true; open('top'); showBoard('live'); };

  // ---------- other visitors on the map
  let alone = store.get('sau-alone') === '1'; const drawHide = () => { $('bh').hidden = !alone && !others().length; $('bm').toggleAttribute('data-on', alone); $('bh').textContent = alone ? tr('অন্যদের দেখাও') : tr('অন্যদের লুকাও'); $('bh').setAttribute('aria-pressed', alone); };
  const drawMute = () => { $('bs2').textContent = Snd.off ? tr('আওয়াজ চালু করো') : tr('আওয়াজ বন্ধ করো'); $('bs2').setAttribute('aria-pressed', Snd.off); };
  $('bs2').onclick = () => { Snd.mute(!Snd.off); drawMute(); A.focus(); };
  $('bh').onclick = () => { alone = !alone; store.set('sau-alone', alone ? '1' : ''); if (B && !race) B.setMe({ busy: alone ? 2 : null }); drawHide(); A.hint(alone ? tr('লাইভে থাকা অন্যদের আর দেখাবে না। রেস দিলে শুধু প্রতিপক্ষকে দেখবে।') : tr('লাইভে থাকা সবাইকে আবার দেখাবে।'), 4000); A.focus(); };
  const figs = new Map();
  const fig = k => { let f = figs.get(k); if (!f) { const g = new T.Group(), man = makePerson(...LOOK(0)), rk = makeRickshaw(); g.add(man, rk); scene.add(g); const e = el('span', 'p'); $('tags').append(e); e.onclick = () => duo.tap(k); figs.set(k, f = { g, man, rk, e, x: null, ph: 0, v: 0, hit: -1e4, spin: -1e4 }); } return f; };
  // Whoever drives into the other throws them, on the other's own screen: it is told so, in case it saw no touch itself. Until its new place arrives, the figure here is pushed aside too.
  const heard = new Set();
  const tell = (k, mark) => { sentAt = performance.now(); B.setMe({ h: { to: k, id: mark + Math.random().toString(36).slice(2, 10) }, x: +P.x.toFixed(1), y: +P.y.toFixed(1), v: +P.v.toFixed(1) }); clearTimeout(tell.t); tell.t = setTimeout(() => B.setMe({ h: null }), 1500); }; // the mark ! says: you hit me
  ext.near = t => { for (const f of figs.values()) if (f.x != null && f.g.visible && t(f.x, f.y)) return true; return false; };
  const struck = (f, k) => { const n = f.ride ? 2 : 1; Snd.play(f.ride ? 'crash' : 'fall', { vol: 0.6 }); f.hit = performance.now(); A.hint(tr(point(k, n) ? 'তুমি {n}-কে ধাক্কা দিলে! +{p} পয়েন্ট' : 'তুমি {n}-কে ধাক্কা দিলে! একই মানুষে আবার পয়েন্ট ১০ সেকেন্ড পরে।', { n: f.t, p: bn(n) }), 2500); };
  const thrown = (f, k, told) => { const now = performance.now(); if ((!told && now - f.hit < 1200) || ext.lock || (A.mode() !== 'ride' && A.mode() !== 'walk') || Math.hypot(f.x - P.x, f.y - P.y) > 30) return; f.hit = now; sentAt = 0; if (!A.knock(P.x - f.x + Math.cos(f.a), P.y - f.y + Math.sin(f.a), f.v)) return; A.hint(f.t + tr('-এর ধাক্কায় ছিটকে গেলে!'), 2500); if (!told && !race && B) tell(k, '!'); };
  const crash = now => {
    if (A.mode() !== 'ride' || ext.lock) return;
    figs.forEach((f, k) => {
      if (f.busy || f.x == null || now - f.hit < 1200 || !A.hits(f.x, f.y, f.ride ? f.a : null)) return; const w = f.ride ? f.v : 0; if (Math.abs(P.v) + Math.abs(w) < 1) return;
      if (f.ride && !A.rams(f.x, f.y, f.a, w)) return thrown(f, k);
      const dx = f.x - P.x + Math.cos(P.a), dy = f.y - P.y + Math.sin(P.a), l = Math.hypot(dx, dy) || 1, far = f.ride ? 3 : 2.2; f.spin = now; f.kx = dx / l * far; f.ky = dy / l * far; P.v *= 0.8;
      struck(f, k); if (race) race.hits++; else if (B) tell(k, '');
    });
  };
  const hearHits = () => { if (alone) return; greet.hear(); if (race) return; if (A.mode() === 'cafe') others().forEach(p => { const h = p.d.h; if (!h || h.to !== 'cafe' || p.d.m !== 'cafe' || String(h.id)[0] !== '%' || heard.has(h.id)) return; heard.add(h.id); callOut(p.key, parseInt(String(h.id)[1], 36)); }); fight.hear(); others().forEach(p => { const h = p.d.h; if (!h || h.to !== B.key || String(h.id)[0] === '*' || heard.has(h.id)) return; heard.add(h.id); const f = figs.get(p.key); if (!f || f.x == null) return; if (String(h.id)[0] !== '!') thrown(f, p.key, 1); else if (A.mode() === 'ride' && performance.now() - f.hit > 1200) struck(f, p.key); }); };
  // fists on foot, see fight.js
  const fight = ext.fight = makeFight({ P, A, cam, ext, $, el, num, nameOf, figs, peers: () => others(), key: () => B && B.key, off: () => alone || pit.on || pen.on, tell: (k, m) => B && tell(k, m), score: (k, n) => point(k, n, 1), soon: () => { sentAt = 0; } });
  // New Year's greetings, see greet.js
  const greet = ext.greet = makeGreet({ P, A, cam, $, el, others: () => alone ? [] : others(), nameOf, uidOf: k => uidOf(k), figs, tell, live: () => !!B, key: () => B && B.key, now: () => ext.clock(), mid: Party.mid, night: () => Party.night(ext.clock()), blocked: u => duo.blocked(u), busy: () => !!race || pit.on || !!pen.on });
  const drawPeers = dt => {
    const live = new Set();
    others().slice(0, 20).forEach(p => {
      const r = race && race.foe === p.key && race.fd, d = r ? race.fd : p.d; if (typeof d.x !== 'number' || (!r && (d.m === 'cafe' || (d.m === 'bus' && bus.now.on))) || (pen.on && (pen.on.foe === p.key || pen.inside(d.x, d.y))) || (duo.on && duo.on.key === p.key) || ((race || alone) && !r)) return; live.add(p.key);
      const f = fig(p.key), pal = !r && p.d.u && p.d.u.k === 5 && peers.find(q => q.key === p.d.u.to && q.d.u && q.d.u.k === 5 && q.d.u.to === p.key), ride = r || p.d.m === 'ride', two = pal && ride && pal.d.m === 'ride', guest = two && !p.d.u.r, lead = guest ? pal.d : d, x = num(lead.x), y = num(lead.y), a = num(lead.a), girl = num(p.d.f) === 1;
      if (f.girl !== girl) { const n = makePerson(...LOOK(girl)); f.man.clear(); f.man.add(...n.children); Object.assign(f.man.userData, n.userData); f.man.removeFromParent(); f.girl = girl; f.e.className = 'p f' + (girl ? 1 : 0); } if (f.x == null || Math.hypot(f.x - x, f.y - y) > 40) { f.x = x; f.y = y; f.a = a; }
      f.ride = !!ride; f.busy = !r && (!!p.d.busy || !!guest); f.v = num(d.v); f.near = Math.hypot(x - P.x, y - P.y) < 35; const k = 1 - Math.exp(-dt * (r ? 7 : f.near ? 4 : 1.6)), ox = f.x, oy = f.y; f.x += (x - f.x) * k; f.y += (y - f.y) * k; f.a += Math.atan2(Math.sin(a - f.a), Math.cos(a - f.a)) * k; const v = Math.hypot(f.x - ox, f.y - oy); f.ph += v * (ride ? 1.6 : 2.3);
      const up = (performance.now() - f.spin) / 1200, po = up < 1 ? Math.sin(Math.PI * Math.sqrt(up)) : 0, px = f.x + (f.kx || 0) * po, py = f.y + (f.ky || 0) * po; f.g.position.set(px, W.H(px, py) + 0.08, -py); { const u = (performance.now() - f.spin) / 900; f.g.rotation.y = f.a + Math.PI / 2 + (u < 1 && ride && !calm ? u * 2 * Math.PI : 0); } f.rk.visible = !!ride && !guest;
      if (ride) { A.roll(f.rk.userData, f.ph); A.tilt(f.rk, f.x, f.y, f.a, 1); const w = guest && figs.get(p.d.u.to), h = w && w.rk.visible && w.g.visible ? w.rk : f.rk; f.rk.visible = f.rk.visible || h === f.rk; sit(f.man, h); f.man.position.x = two ? guest ? -0.21 : 0.21 : 0; } else { if (f.man.parent !== f.g) { f.g.add(f.man); f.man.position.set(0, 0, 0); } f.man.rotation.x = -0.22 * po; A.swing(f.man.userData, f.ph, Math.min(1, v / Math.max(dt, 0.001) / 3.4) * 0.75); }
      if (!r) fight.peer(f, d);
      const q = new T.Vector3(f.x, f.g.position.y + (ride ? 2.7 : 2.1), -f.y), dist = q.distanceTo(cam.position); q.project(cam); const on = q.z < 1 && dist < (A.mode() === 'top' ? 1e4 : 160) && Math.abs(q.x) < 1.1; f.e.style.display = on ? '' : 'none'; f.g.visible = dist < 400; const t = nameOf(p.d); if (f.t !== t) f.e.textContent = f.t = t; if (on) f.e.style.transform = `translate(${((q.x + 1) / 2 * innerWidth) | 0}px,${((1 - q.y) / 2 * innerHeight - (guest ? 44 : 14)) | 0}px) translateX(-50%)`;
    });
    figs.forEach((f, k) => { if (!live.has(k)) { f.g.visible = false; if (f.man.parent !== f.rk && f.man.parent !== f.g) f.g.add(f.man), f.man.position.set(0, 0, 0); f.e.style.display = 'none'; f.x = null; if (!peers.some(p => p.key === k)) { scene.remove(f.g); f.e.remove(); figs.delete(k); } } });
  };
  // ---------- the TSC cafeteria: sit down, drink tea, one chat for everyone
  let room = null, seat = 0, teas = 0, chat = [], offChat = null, saidAt = 0, tagsC = [];
  // calls across the room: a button says a line, everybody inside hears it and sees it over the caller's head; the man at the counter answers.
  // It travels as h = {to: 'cafe', id: '%' + number of the line + letters}. The voices are v_c1, v_c2 and so on in sounds.json, his answers v_m1 to v_m4; a line without a voice is only read.
  const CALLS = [['মামা, কেমন আছো?', 1], ['মামা, একটা চা দিও!', 2], ['মামা, একটা মুরগি দিয়া ভাত!', 2], ['মামা, চায়ে চিনি কম!', 2], ['মামা, তাড়াতাড়ি করো, ক্লাস আছে!', 3], ['মামা, বিলটা ওর কাছ থেকে নিও!', 4], ['কিরে, এতদিন কই ছিলি?', 0], ['আজকে কে খাওয়াবে?', 0], ['হ্যাপি নিউ ইয়ার!', 5]], MAMA = ['ভালো আছি মামা, বসো!', 'দিতেছি মামা, একটু বসো!', 'এই তো হইয়া গেছে মামা!', 'আচ্ছা মামা, লিখা রাখলাম!', 'হ্যাপি নিউ ইয়ার মামা! আসো, চা খাও!'];
  const calls = []; let turn = 0, spoke = {}, mama = null, calledAt = -1e6;
  const voice = n => { const b = Snd.bank['v_' + n]; Snd.say(n, { gap: 0.3 }); return Math.max(1300, b ? b.duration * 1000 + 250 : 0); };
  const callOut = (key, i) => { if (CALLS[i] && calls.length < 4) calls.push([key, i]); };
  const callTick = now => { // one voice at a time
    if (now < turn || !calls.length) return; const [key, i] = calls.shift(); if (key === null) { mama = { t: tr(MAMA[i]), to: now + 3500 }; turn = now + voice('m' + (i + 1)); return; }
    spoke[key] = { t: tr(CALLS[i][0]), to: now + 4000 }; turn = now + voice('c' + (i + 1)); if (CALLS[i][1]) calls.unshift([null, CALLS[i][1] - 1]);
  };
  CALLS.forEach(([t], i) => { const b = el('button', '', tr(t)); b.type = 'button'; b.dataset.t = t; b.onclick = () => { const now = performance.now(); if (now - calledAt < 4000) { cmsg(tr('একটু থামো, আগেরটা শেষ হোক।')); setTimeout(() => cmsg(''), 2500); return; } calledAt = now; cmsg(''); callOut('me', i); if (B) tell('cafe', '%' + i.toString(36)); }; i === 8 ? $('cv').prepend(b) : $('cv').append(b); });
  onLang(() => { for (const b of $('cv').children) b.textContent = tr(b.dataset.t); });
  const inCafe = () => others().filter(p => p.d.m === 'cafe' && !alone).slice(0, 31);
  const freeSeat = () => { const t = new Set(others().filter(p => p.d.m === 'cafe').map(p => num(p.d.s))); let i = 0; while (t.has(i) && i < 31) i++; return i; };
  const cafeFrame = dt => {
    const now = performance.now(); callTick(now);
    const l = [{ key: 'me', me: true, seat, tea: teas, n: myName, girl: duo.girl, u: B ? uidOf(B.key) : '' }, ...inCafe().map(p => ({ key: p.key, seat: Math.max(0, Math.min(31, Math.floor(num(p.d.s)))), tea: num(p.d.e), girl: num(p.d.f) === 1, n: nameOf(p.d), u: uidOf(p.key) }))], h = room.show(l, dt, A.dark()); if (mama && mama.to > now) { l.push({ key: 'mama', n: tr('মামা'), said: mama.t }); h.push(room.mama()); } const t = B ? B.now() : 0;
    while (tagsC.length < l.length) { const e = el('span', 'p'), b = el('span', 'say'); $('tags').append(e, b); tagsC.push([e, b]); }
    tagsC.forEach(([e, b], i) => {
      const p = l[i]; if (!p) { e.style.display = b.style.display = 'none'; return; }
      const q = h[i].project(cam), on = q.z < 1 && Math.abs(q.x) < 1.05 && Math.abs(q.y) < 1.1, x = (q.x + 1) / 2 * innerWidth | 0, y = (1 - q.y) / 2 * innerHeight | 0, m = B && chat.findLast ? chat.findLast(c => c.u === p.u) : null, v = spoke[p.key], s = p.said || (v && v.to > now ? v.t : m && !p.me && t - num(m.at) < 7000 ? cut(m.t, 60) : '');
      if (e.textContent !== p.n) e.textContent = p.n; e.style.display = on && !p.me ? '' : 'none'; e.style.transform = `translate(${x}px,${y - 26}px) translateX(-50%)`; if (b.textContent !== s) b.textContent = s; b.style.display = on && s ? '' : 'none'; b.style.transform = `translate(${x}px,${y - 34}px) translate(-50%,-100%)`;
    });
  };
  const cafeHead = () => { if (A.mode() !== 'cafe') return; $('cv').firstChild.hidden = !Party.night(ext.clock()); $('wn').textContent = tr('টিএসসি ক্যাফেটেরিয়া'); $('ws').textContent = tr('{n} জন বসে আছে', { n: bn(inCafe().length + 1) }); $('ct').textContent = teas ? tr('চা খাও ({n})', { n: bn(teas) }) : tr('চা খাও'); };
  let shut = store.get('sau-chat') === '0', readTo = 0;
  const unread = () => { if (!shut) readTo = chat.reduce((m, c) => Math.max(m, num(c.at)), B ? B.now() : 0); const n = shut ? chat.filter(c => !c.own && num(c.at) > readTo).length : 0; $('co').textContent = tr('আড্ডা') + (n ? ' · ' + bn(n) : ''); };
  const fold = v => { unread(); shut = v; store.set('sau-chat', v ? '0' : '1'); $('chat').classList.toggle('shut', v); unread(); };
  const drawChat = () => {
    unread();
    const l = $('cl'), low = l.scrollHeight - l.scrollTop - l.clientHeight < 60; l.textContent = ''; if (!chat.length) l.append(el('p', 'none', B ? tr('এখনও কেউ কিছু লেখেনি। আড্ডা তুমিই শুরু করো।') : tr('চ্যাট এখানে চালু নেই।')));
    chat.forEach(m => { const d = el('div', m.own ? 'own' : ''), h = el('b', '', nameOf(m)); h.append(el('i', '', ago(num(m.at)))); d.append(h, el('p', '', cut(m.t, 200)));
      if (m.own || B.owner) { const r = el('div', 'row'), x = el('button', 'lk', tr('মুছে ফেলো')); let sure; x.onclick = () => { if (!sure) { sure = 1; x.textContent = tr('সত্যি মুছবে?'); return; } B.delChat(m).catch(() => cmsg(tr('মোছা গেল না।'))); }; r.append(x); if (B.owner && !m.own && B.ban) { const k = el('button', 'lk', tr('ব্লক করো')); let ok; k.onclick = () => { if (!ok) { ok = 1; k.textContent = tr('সত্যি ব্লক করবে?'); return; } B.ban(m.u).then(() => cmsg(tr('ব্লক করা হয়েছে।')), () => cmsg(tr('ব্লক করা গেল না।'))); }; r.append(k); } d.append(r); } l.append(d); });
    if (low) l.scrollTop = l.scrollHeight;
  };
  const cmsg = s => { $('cm').textContent = s; };
  ext.cafe = {
    turn(v) { // in or out of the room
      if (v) { room = room || makeCafe(scene, calm); seat = freeSeat(); room.on(true); cmsg(''); if (B) offChat = B.onChat(c => { chat = c; drawChat(); }); readTo = B ? B.now() : 0; $('chat').classList.toggle('shut', shut); $('chat').hidden = false; drawChat(); $('cl').scrollTop = 1e6; setTimeout(() => { cafeHead(); $('cl').scrollTop = 1e6; }, 60); }
      else { room.on(false); calls.length = 0; spoke = {}; mama = null; if (offChat) offChat(); offChat = null; $('chat').hidden = true; cam.clearViewOffset(); tagsC.forEach(t => t.forEach(e => { e.style.display = 'none'; })); setTimeout(() => { if (A.mode() === 'walk' || A.mode() === 'ride') greet.after(null, '', tr('মামা')); }, 700); }
    },
    eye(yaw, pitch, cp, ct) { const w = innerWidth, h = innerHeight, low = h < 481; cam.setViewOffset(w, h, shut ? 0 : w > 760 ? 170 : low ? w * 0.25 : 0, low ? -h * 0.24 : w < 761 && !shut ? h * 0.2 : 0, w, h); room.eye(seat, yaw, pitch, cp, ct); }
  };
  // The way in: the door on the TSC's ground floor, on foot, or the button. Going out leaves you in front of that door.
  const door = W.cafe; let armed = true, told = 0;
  const goIn = () => { if (ext.race || A.inBus()) return; open(null); cancel(); if (A.mode() !== 'walk') A.setMode('walk'); P.x = door.x + door.ox * 3; P.y = door.y + door.oy * 3; P.a = P.cam = Math.atan2(door.oy, door.ox); armed = false; A.setMode('cafe'); A.hint(tr('টেনে চারপাশ দেখো। বাইরে যেতে "বের হও" চাপো।'), 6000); };
  const atDoor = now => {
    const m = A.mode(); if (ext.race || (m !== 'walk' && m !== 'ride')) return; const d = Math.hypot(P.x - door.x, P.y - door.y);
    if (d > 2.2) armed = true; else if (armed && m === 'walk') return goIn();
    if (d > 25) told = 0; else if (d < (m === 'ride' ? 5 : 14) && told !== m) { told = m; const n = inCafe().length; A.hint(m === 'ride' ? tr('রিকশা নিয়ে ক্যাফেটেরিয়ায় ঢোকা যায় না। নিচের "হাঁটা" চেপে নেমে হেঁটে ঢোকো।') : n ? tr('ক্যাফেটেরিয়ায় {n} জন বসে আছে। দরজা দিয়ে হেঁটে ঢুকে পড়ো।', { n: bn(n) }) : tr('এটা ক্যাফেটেরিয়া। দরজা দিয়ে হেঁটে ঢুকে পড়ো।'), 5000); }
  };
  $('bc').onclick = goIn; $('cx').onclick = () => A.setMode('walk');
  // the chat can be folded away; the choice is remembered
  $('ck').onclick = () => { fold(true); A.focus(); }; $('co').onclick = () => { fold(false); $('cl').scrollTop = 1e6; };
  $('ct').onclick = () => { const n = Date.now(); if (n - (ext.cafe.sip || 0) < 2700) return; ext.cafe.sip = n; Snd.play('tea', { vol: 0.7, same: 1 }); Snd.say('cha', { gap: 20 }); teas = Math.min(999, teas + 1); cafeHead(); };
  $('cf').onsubmit = async e => {
    e.preventDefault(); const t = cut($('ci').value, 200); if (!t) return; if (!B) return cmsg(tr('চ্যাট এখানে চালু নেই।')); if (!myName) return cmsg(tr('আগে একটা নাম লেখো, যেকোনো নাম চলবে।')); if (Date.now() - saidAt < 2500) return cmsg(tr('একটু আস্তে, দুই সেকেন্ড পরে আবার পাঠাও।'));
    saidAt = Date.now(); $('ci').value = ''; cmsg(''); try { await B.say(myName, t); $('cl').scrollTop = 1e6; } catch { if (!$('ci').value) $('ci').value = t; cmsg(tr('লেখাটা পাঠানো গেল না।')); }
  };
  const cafeTick = () => { if (A.mode() !== 'cafe') return; if (B && others().some(p => p.d.m === 'cafe' && num(p.d.s) === seat && p.key < B.key)) seat = freeSeat(); cafeHead(); };

  let vis = {}; const count = () => { const n = Math.max(1, peers.length), t = tr('এখন ') + bn(n) + tr(' জন') + (vis.visits ? tr(' · মোট ') + bn(vis.visits) + tr(' বার দেখা, ') + bn(vis.people || 1) + tr(' জন মানুষ') : ''); $('iv').textContent = B ? t : '';
    $('lv').hidden = !B; $('lv').textContent = tr('এখন লাইভে ') + bn(n) + tr(' জন') + (n > 1 ? tr(' (তোমাকে নিয়ে)') : tr(', শুধু তুমি')); if (mineO) waiting(); };
  let sentAt = 0, was = ''; const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  ext.frame = dt => {
    const now = performance.now(); if (A.mode() === 'cafe') cafeFrame(dt); else atDoor(now); pit.frame(now); pen.frame(); $('pg').hidden = !!ext.race || !!pen.on || pit.on || (A.mode() !== 'walk' && A.mode() !== 'ride') || !pen.near() || !$('kick').hidden; if (race) raceFrame(now); bus.frame(dt); cars.frame(dt); duo.frame(dt); drawPeers(dt); fight.frame(dt); greet.frame(); tunes.frame(); crash(now); if (!B || race) return; let close = false; if (A.mode() === 'ride') figs.forEach(f => { if (f.near && f.x != null) close = true; }); else if (A.mode() === 'walk') figs.forEach(f => { if (f.x != null && Math.hypot(f.x - P.x, f.y - P.y) < 8) close = true; }); if (now - sentAt < (close ? 250 : 900)) return;
    if (A.mode() === 'intro') return; const s = [P.x.toFixed(1), P.y.toFixed(1), P.a.toFixed(1), P.v.toFixed(0), A.mode(), seat, teas, bus.seat, fight.hurt].join(); if (s !== was) { was = s; sentAt = now; B.setMe({ x: +P.x.toFixed(1), y: +P.y.toFixed(1), a: +P.a.toFixed(2), v: +P.v.toFixed(1), busy: alone ? 2 : null, m: A.mode() === 'top' ? A.prev() : A.mode(), s: A.mode() === 'cafe' ? seat : bus.seat >= 0 ? bus.seat : null, e: A.mode() === 'cafe' ? teas : fight.hurt || null }); }
  };
  onLang(() => { drawCourses(); drawHide(); drawMute(); drawNotes(); count(); drawTop(); if (view === 'best') drawBest(); cafeHead(); drawChat(); pen.words(); duo.words(); bus.words(); tunes.draw(); if (race) return; $('ne').textContent = ''; $('pop').hidden = true; });
  drawCourses(); drawHide(); drawMute(); drawTop();
  window.__l = { get race() { return race; }, get B() { return B; }, get peers() { return peers; }, get table() { return table; }, get last() { return last; }, tick, point, pen, pit, duo, bus, cars, tunes, fight, greet, get notes() { return notes; }, C, begin };
  B = await openBackend(); tried = true; if (!B) { count(); return; }
  B.setMe({ n: myName }); duo.live(); B.warned = duo.warn;
  pit.watch(); B.onPeers(l => { peers = l; count(); drawHide(); hearHits(); negotiate(); duo.look(); }); B.onNotes(l => { notes = l; drawNotes(); }); B.onVisits(v => { vis = v; count(); });
  tick(); setInterval(() => { negotiate(); duo.look(); duo.tick(); bus.tick(); tick(); cafeTick(); }, 1000);
}
