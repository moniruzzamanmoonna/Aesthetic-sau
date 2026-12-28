// Replies to the map's comments. The database rules decide who is an admin; this page only shows or hides things.
(async () => {
  const $ = id => document.getElementById(id), bn = n => Number(n).toLocaleString('bn-BD');
  const el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s != null) e.textContent = s; return e; };
  const say = (s, bad) => { $('msg').textContent = s; $('msg').className = bad ? 'bad' : ''; };
  const LAB = { todo: 'করা হবে', done: 'হয়ে গেছে', no: 'বাদ' };
  const when = t => new Date(t).toLocaleString('bn-BD', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

  let cfg = window.SAU_FIREBASE; const emu = window.SAU_EMULATOR;
  try { if (!cfg) cfg = await (await fetch('/__/firebase/init.json')).json(); } catch { return say('খোলা গেল না। ইন্টারনেট দেখে আবার চেষ্টা করো।', 1); }
  // same app name as the map, so signing in here also signs in there
  const app = firebase.initializeApp(cfg, 'saumap'), auth = app.auth(), db = app.database(), NOW = firebase.database.ServerValue.TIMESTAMP;
  if (emu) { auth.useEmulator(emu.auth, { disableWarnings: true }); db.useEmulator(emu.host, emu.port); }
  const root = db.ref('saumap');

  let notes = {}, state = {}, replies = {}, filter = 'wait', on = false; const drafts = {}, open = {};
  const act = async (b, f, ok) => { b.disabled = true; try { await f(); say(ok); } catch { say('কাজটা হলো না। আবার চেষ্টা করো।', 1); } b.disabled = false; };

  const card = (id, n) => {
    const a = el('article'), h = el('div'), re = replies[id]; h.append(el('b', '', n.n), el('span', 'dim', when(n.at) + (n.p ? ' · ' + n.p : ''))); a.append(h, el('p', '', n.t));
    if (re) { const q = el('div', 'rep'); q.append(el('b', '', 'অ্যাডমিন রিপ্লাই দিয়েছে'), el('span', 'dim', ' ' + when(re.at)), el('p', '', re.t)); a.append(q); }
    const row = el('div', 'row');
    if (!re || open[id]) {
      const t = el('textarea'), s = el('button', 'main', re ? 'রিপ্লাই বদলাও' : 'রিপ্লাই পাঠাও'); t.rows = 2; t.maxLength = 500; t.id = 'r' + id; t.placeholder = 'রিপ্লাই লেখো'; t.setAttribute('aria-label', n.n + '-কে রিপ্লাই'); t.value = drafts[id] != null ? drafts[id] : re ? re.t : '';
      t.oninput = () => { drafts[id] = t.value; };
      s.onclick = () => { const v = t.value.trim(); if (!v) { say('আগে রিপ্লাই লেখো।', 1); return t.focus(); } act(s, async () => { await root.child('replies/' + id).set({ t: v, at: NOW }); delete drafts[id]; delete open[id]; draw(); }, 'রিপ্লাই গেছে। ম্যাপে সবাই দেখতে পাবে।'); };
      a.append(t); row.append(s);
    } else {
      const c = el('button', '', 'রিপ্লাই বদলাও'), d = el('button', '', 'রিপ্লাই মুছো'); c.onclick = () => { open[id] = 1; draw(); $('r' + id).focus(); }; d.onclick = () => act(d, () => root.child('replies/' + id).remove(), 'রিপ্লাই মুছে গেছে।'); row.append(c, d);
    }
    for (const k in LAB) { const b = el('button', 'st', LAB[k]); b.setAttribute('aria-pressed', state[id] === k); b.onclick = () => act(b, () => root.child('state/' + id).set(state[id] === k ? null : k), 'ঠিক আছে।'); row.append(b); }
    const x = el('button', 'del', 'মতামত মুছো'); let sure = false;
    x.onclick = () => { if (!sure) { sure = true; x.textContent = 'সত্যি মুছবে?'; return; } act(x, async () => { await root.child('replies/' + id).remove(); await root.child('state/' + id).remove(); await root.child('notes/' + id).remove(); }, 'মতামত মুছে গেছে।'); };
    row.append(x); a.append(row); return a;
  };
  const draw = () => {
    if (!on) return; const ids = Object.keys(notes).sort((a, b) => notes[b].at - notes[a].at), F = { wait: ['রিপ্লাই বাকি', id => !replies[id]], ok: ['রিপ্লাই দেওয়া', id => replies[id]], all: ['সব', () => true] };
    const f = $('filters'); f.hidden = false; f.textContent = ''; for (const k in F) { const b = el('button', '', F[k][0] + ' ' + bn(ids.filter(F[k][1]).length)); b.setAttribute('aria-pressed', filter === k); b.onclick = () => { filter = k; draw(); }; f.append(b); }
    const act = document.activeElement, was = act && act.tagName === 'TEXTAREA' ? [act.id, act.selectionStart] : null, l = $('list'), show = ids.filter(F[filter][1]); l.textContent = '';
    if (!show.length) l.append(el('p', 'dim', filter === 'wait' ? 'সব মতামতের রিপ্লাই দেওয়া হয়ে গেছে।' : 'এখানে কিছু নেই।')); show.forEach(id => l.append(card(id, notes[id])));
    if (was && $(was[0])) { $(was[0]).focus(); $(was[0]).setSelectionRange(was[1], was[1]); }
  };

  const stop = () => { on = false; for (const k of ['notes', 'state', 'replies']) root.child(k).off(); $('list').textContent = ''; $('filters').hidden = $('out').hidden = true; };
  auth.onAuthStateChanged(async u => {
    stop(); const real = u && !u.isAnonymous; let ok = false;
    if (real) try { await root.child('admin').get(); ok = true; } catch {}
    $('login').hidden = ok; $('out').hidden = !real;
    if (!ok) return say(real ? 'এই অ্যাকাউন্ট অ্যাডমিন নয়। অন্য অ্যাকাউন্ট দিয়ে ঢোকো।' : '', 1);
    on = true; say(''); const lost = () => say('মতামত পড়া গেল না। পাতাটা রিফ্রেশ করো।', 1);
    root.child('notes').limitToLast(300).on('value', s => { notes = s.val() || {}; draw(); }, lost); root.child('state').on('value', s => { state = s.val() || {}; draw(); }, lost); root.child('replies').on('value', s => { replies = s.val() || {}; draw(); }, lost);
  });
  $('in').onclick = () => { const p = new firebase.auth.GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' }); auth.signInWithPopup(p).catch(e => { if (!/popup-closed|cancelled/.test(e.code || '')) say('ঢোকা গেল না। আবার চেষ্টা করো।', 1); }); };
  $('out').onclick = () => auth.signOut();
  if (emu) window.__auth = auth;
})();
