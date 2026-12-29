// Shared data for the map: comments, visit count, who is here, race messages.
// On Firebase Hosting it uses the Realtime Database under /saumap; inside Claude it uses the artifact's own store.
async function openBackend() {
  const withTimeout = (p, ms) => Promise.race([p, new Promise(r => setTimeout(() => r(null), ms))]);
  if (window.claude && window.claude.use) return withTimeout(claudeBackend(), 75000).catch(() => null);
  return withTimeout(firebaseBackend(), 20000).catch(e => { console.warn('live features are off:', e.message); return null; });
}

async function firebaseBackend() {
  let cfg = window.SAU_FIREBASE; const emu = window.SAU_EMULATOR;
  if (!cfg) { const r = await fetch('/__/firebase/init.json'); if (!r.ok) throw Error('no Firebase config'); cfg = await r.json(); }
  if (!cfg.databaseURL) throw Error('Realtime Database is not switched on');
  const add = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(Error(src)); document.head.append(s); });
  const V = 'https://www.gstatic.com/firebasejs/10.14.1/firebase-';
  await add(V + 'app-compat.js'); await Promise.all([add(V + 'auth-compat.js'), add(V + 'database-compat.js')]);
  const app = firebase.initializeApp(cfg, 'saumap'), auth = app.auth(), db = app.database(), SV = firebase.database.ServerValue;
  if (emu) { auth.useEmulator(emu.auth, { disableWarnings: true }); db.useEmulator(emu.host, emu.port); }
  const user = await new Promise((ok, no) => { const off = auth.onAuthStateChanged(u => { if (u) { off(); ok(u); } else auth.signInAnonymously().catch(no); }); });
  const root = db.ref('saumap'), uid = user.uid, key = uid + '_' + Math.random().toString(36).slice(2, 8);
  // The site's admins open /saumap/?admin and sign in with Google; the database rules check the address.
  const isAdmin = async u => { if (u.isAnonymous) return false; try { return (await root.child('admin').get()).val() !== undefined; } catch { return false; } };
  const owner = await isAdmin(user);
  await root.child('stats').get(); // throws while the rules for /saumap are not live yet
  // one visit per opened page; one person per browser
  const plus = { '.sv': { increment: 1 } };
  const seen = root.child('seen/' + uid);
  seen.get().then(async s => { await root.child('stats/visits').set(plus); if (!s.exists()) { await seen.set(SV.TIMESTAMP); await root.child('stats/people').set(plus); } }).catch(() => {});
  let ahead = 0; db.ref('.info/serverTimeOffset').on('value', s => { ahead = s.val() || 0; });
  const mine = root.child('live/' + key); let me = {}, up = false;
  const push = () => up && mine.set({ ...me, t: SV.TIMESTAMP }).catch(() => {});
  db.ref('.info/connected').on('value', s => { up = !!s.val(); if (up) mine.onDisconnect().remove().then(push); });
  const fastRefs = new Map();
  // Stranger chat: stranger.html keeps its own anonymous sign-in in an app named 'stranger'. The same name and key here give the same person.
  let sg = null, onWarn = null; const stranger = async () => {
    if (!sg) { const c = window.SAU_FIREBASE || { apiKey: 'AIzaSyD5Ee8qZulCbxGPa3w7UdgEwYscfb8pxck', authDomain: 'aesthetic-sau.firebaseapp.com', databaseURL: 'https://aesthetic-sau-default-rtdb.firebaseio.com', projectId: 'aesthetic-sau', appId: '1:584202645287:web:7893dd0af00cdb04d30302' }, a = firebase.initializeApp(c, 'stranger'); sg = { auth: a.auth(), db: a.database() }; if (emu) { sg.auth.useEmulator(emu.auth, { disableWarnings: true }); sg.db.useEmulator(emu.host, emu.port); } sg.fresh = 1; }
    const u = await new Promise((ok, no) => { const off = sg.auth.onAuthStateChanged(u => { off(); u ? ok(u) : sg.auth.signInAnonymously().then(c => ok(c.user), no); }); });
    if (sg.fresh) { sg.fresh = 0; const w = sg.db.ref('stranger-warnings/' + u.uid); w.on('value', s => { const v = s.val(), t = typeof v === 'string' ? v : v && v.msg; if (t && onWarn) onWarn(String(t).slice(0, 300), () => w.remove().catch(() => {})); }, () => {}); }
    const b = (await sg.db.ref('stranger-bans/' + u.uid).get()).val(); if (b && (typeof b !== 'object' || !b.until || b.until > Date.now())) throw Error('banned');
    return { uid: u.uid, db: sg.db };
  };
  return {
    key, owner, canWrite: true, now: () => Date.now() + ahead,
    signIn: !owner && /[?&]admin\b/.test(location.search) ? async () => { up = false; await mine.onDisconnect().cancel(); await mine.remove(); await auth.signInWithPopup(new firebase.auth.GoogleAuthProvider()); location.reload(); } : null,
    setMe(p) { me = { ...me, ...p }; for (const k in me) if (me[k] == null) delete me[k]; push(); },
    onPeers(cb) { root.child('live').on('value', s => { const v = s.val() || {}; cb(Object.keys(v).map(k => ({ key: k, me: k === key, d: v[k] || {} }))); }); },
    fast(rid, o) { let r = fastRefs.get(rid); if (!r) { r = root.child('race/' + rid + '/' + key); r.onDisconnect().remove(); fastRefs.set(rid, r); } r.set(o).catch(() => {}); },
    onFast(rid, cb) { const r = root.child('race/' + rid), h = r.on('value', s => { const v = s.val() || {}; for (const k in v) if (k !== key) cb(k, v[k]); }); return () => { r.off('value', h); const m = fastRefs.get(rid); if (m) { m.remove().catch(() => {}); fastRefs.delete(rid); } }; },
    // who is playing penalties and who waits: t came at, h last sign of life, s goal 0 or 1 (-1 waits, -2 is somebody's opponent), r match
    pitch: (() => { const all = root.child('race/pitch'), own = all.child(key); let last = null; const put = o => { last = o; return own.set({ ...o, h: SV.TIMESTAMP }); };
      db.ref('.info/connected').on('value', s => { if (s.val() && last) own.onDisconnect().remove(); });
      return { join(o) { own.onDisconnect().remove(); return put({ ...o, t: SV.TIMESTAMP }); }, put, leave() { last = null; own.remove().catch(() => {}); }, watch(cb) { all.on('value', s => { const v = s.val() || {}; cb(Object.keys(v).map(k => ({ ...v[k], key: k }))); }, () => {}); } }; })(),
    // Two racers agree to talk. Only the two of them can read saumap/talk/<one>~<other>; nothing opens unless both said yes.
    talk(foe, rid, first, cb, stay) { // stay: a chat that stays on the map; an admin can read it only after a report
      const fu = foe.slice(0, foe.lastIndexOf('_')); if (!fu || fu === uid) return null;
      const pair = root.child('talk/' + (first ? uid + '~' + fu : fu + '~' + uid)), own = pair.child(uid), his = pair.child(fu); let me = null, v = null, over = false, busy = false;
      const put = o => own.set({ q: rid, t: SV.TIMESTAMP, ...o });
      const end = (k, r) => { if (over) return; over = true; his.off('value', h); cb(k, r); };
      const step = async () => {
        if (over || !v || !me) return;
        if (!first) { if (typeof v.r === 'string' && /^[-\w]{10,40}$/.test(v.r)) end('go', v.r); return; }
        if (busy || !v.y || typeof v.s !== 'string') return; busy = true;
        try { const r = me.db.ref('stranger-rooms').push().key; await me.db.ref('stranger-rooms/' + r).set({ c: SV.TIMESTAMP, members: { a: me.uid, b: v.s }, ...(stay ? { map: 1 } : {}) }); await put({ y: true, s: me.uid, r }); end('go', r); } catch { end('fail'); }
      };
      const h = his.on('value', s => { const w = s.val(); if (over) return; if (!w || w.q !== rid) { if (v) end('gone'); return; } v = w; if (!v.y) return end('no'); if (!me) cb('asked'); step(); }, () => end('fail'));
      return {
        async yes() { const m = await stranger(); if (over) return; own.onDisconnect().remove(); await put({ y: true, s: m.uid }); me = m; step(); },
        no() { if (over) return; over = true; his.off('value', h); own.onDisconnect().remove(); put({ y: false }).catch(() => {}); }
      };
    },
    // two people going round together: throws 'banned' for somebody the Stranger moderators have banned
    allowed: () => stranger(), set warned(f) { onWarn = f; },
    // their private chat, a room of the Stranger page. It is deleted once both have left, unless it was reported.
    room(r, cb, stopped) {
      const { db } = sg, me = sg.auth.currentUser.uid, R = db.ref('stranger-rooms/' + r), M = R.child('msgs'), gone = R.child('gone/' + me), ban = db.ref('stranger-bans/' + me); let over = false; gone.onDisconnect().set(SV.TIMESTAMP);
      const h = M.on('value', s => { const l = []; s.forEach(c => { const v = c.val(); l.push({ id: c.key, t: v.x, own: v.u === me }); }); cb(l); }, () => {}), k = ban.on('value', s => { const v = s.val(); if (v && (typeof v !== 'object' || !v.until || v.until > Date.now() + ahead)) stopped(); }, () => {});
      const off = () => { over = true; M.off('value', h); ban.off('value', k); };
      return {
        send: t => M.push().set({ u: me, x: t, t: SV.TIMESTAMP }),
        async report(why) { await R.child('reported/' + me).set(SV.TIMESTAMP); await db.ref('stranger-reports').push({ r: why, t: SV.TIMESTAMP, rid: r, by: me }); },
        async leave() { if (over) return; off(); gone.onDisconnect().cancel(); try { await R.child('left/' + me).set(SV.TIMESTAMP); await gone.set(SV.TIMESTAMP); await R.remove(); } catch {} } // the last to leave deletes it
      };
    },
    addNote(n) { return root.child('notes').push({ ...n, u: uid, at: SV.TIMESTAMP }); },
    onNotes(cb) { let notes = {}, st = {}, re = {}; const go = () => cb(Object.keys(notes).map(id => ({ ...notes[id], id, own: notes[id].u === uid, s: st[id] || 'new', r: re[id] || null }))); root.child('replies').on('value', s => { re = s.val() || {}; go(); }, () => {}); root.child('notes').limitToLast(300).on('value', s => { notes = s.val() || {}; go(); }); root.child('state').on('value', s => { st = s.val() || {}; go(); }); },
    setState: (id, s) => root.child('state/' + id).set(s === 'new' ? null : s),
    reply: (id, t) => root.child('replies/' + id).set(t ? { t, at: SV.TIMESTAMP } : null),
    async delNote(n) { if (owner) { await root.child('replies/' + n.id).remove(); await root.child('state/' + n.id).remove(); } await root.child('notes/' + n.id).remove(); },
    // all-time best: one entry for each browser, which can only go up; an admin can remove one
    myBest: async () => (await root.child('best/' + uid).get()).val(),
    setBest: o => root.child('best/' + uid).set({ ...o, t: SV.TIMESTAMP }),
    onBest(cb) { const q = root.child('best').orderByChild('p').limitToLast(50), h = q.on('value', s => { const v = s.val() || {}; cb(Object.keys(v).map(k => ({ ...v[k], id: k, me: k === uid }))); }, () => cb([])); return () => q.off('value', h); },
    delBest: id => root.child('best/' + id).remove(),
    // cafeteria chat: open to everyone; the rules allow one message every two seconds, and none from a blocked visitor
    say: (n, t) => root.update({ ['chat/' + root.child('chat').push().key]: { u: uid, n, t, at: SV.TIMESTAMP }, ['chatlast/' + uid]: SV.TIMESTAMP }),
    onChat(cb) { const q = root.child('chat').limitToLast(60), h = q.on('value', s => { const l = []; s.forEach(c => { l.push({ ...c.val(), id: c.key, own: c.val().u === uid }); }); cb(l); }, () => cb([])); return () => q.off('value', h); },
    delChat: m => root.child('chat/' + m.id).remove(),
    ban: u => root.child('ban/' + u).set(SV.TIMESTAMP),
    onVisits(cb) { root.child('stats').on('value', s => { const v = s.val() || {}; if ((v.visits || 0) >= (v.people || 0)) cb(v); }); /* our own +1 can show up before the real total */ },
    uid
  };
}

async function claudeBackend() {
  const [db, room, user] = await Promise.all([claude.use('db'), claude.use('room'), claude.use('user')]);
  const uid = user ? await user.id() : null, owner = user ? !!(await user.isOwner()) : false;
  if (!db && !room) return null;
  let states = {}; const putState = (id, o) => db.doc('state/' + id).set({ s: 'new', ...states[id], ...o });
  let canWrite = !!(db && uid && await user.can('data.write')), mineDoc = null;
  const keyOf = () => { const p = room && room.peers().find(p => p.sameTab); return p ? p.peer : 'me'; };
  if (canWrite) { const d = db.doc('visits/' + uid); d.get().then(s => d.set({ ...(s.exists ? s.data() : {}), n: ((s.exists && s.data().n) || 0) + 1 })).catch(() => {}); }
  return {
    get key() { return keyOf(); }, now: () => Date.now(), owner, get canWrite() { return canWrite; }, uid,
    setMe(p) { room && room.presence(p).catch(() => {}); },
    onPeers(cb) { room && room.onPeers(c => cb(c.peers.filter(p => p.kind === 'viewer').map(p => ({ key: p.peer, me: p.sameTab, d: p.presence }))), () => cb([])); },
    pitch: room && { join(o) { return this.put({ ...o, t: Date.now() }); }, put: o => room.presence({ pq: { ...o, h: Date.now() } }), leave() { room.presence({ pq: null }).catch(() => {}); }, watch(cb) { room.onPeers(c => cb(c.peers.filter(p => p.presence.pq).map(p => ({ ...p.presence.pq, key: p.peer }))), () => {}); } },
    fast(rid, o) { room && room.presence({ q: { rid, ...o } }).catch(() => {}); },
    onFast(rid, cb) { if (!room) return () => {}; const off = room.onPeers(c => c.updated.concat(c.joined).forEach(p => { const q = p.presence.q; if (!p.sameTab && q && q.rid === rid) cb(p.peer, q); })); return () => { off(); room.presence({ q: null }).catch(() => {}); }; },
    async addNote(n) { const list = (mineDoc && mineDoc.list) || []; if (mineDoc === null) throw Error('not loaded'); const id = uid.slice(0, 12) + '-' + Date.now().toString(36); await db.doc('notes/' + uid).set({ list: [...list, { ...n, id, at: Date.now() }].slice(-60) }); },
    onNotes(cb) {
      if (!db) return cb([]); let notes = [], st = {};
      const go = () => cb(notes.map(n => ({ ...n, s: (st[n.id] && st[n.id].s) || 'new', r: (st[n.id] && st[n.id].r) || null })).sort((a, b) => a.at - b.at));
      db.collection('notes').onSnapshot(s => { notes = s.docs.flatMap(d => (d.data().list || []).map(n => ({ ...n, u: d.id, own: d.id === uid }))); const m = s.docs.find(d => d.id === uid); if (m) mineDoc = m.data(); else if (!s.metadata.fromCache) mineDoc = {}; go(); }, () => { canWrite = false; go(); });
      db.collection('state').onSnapshot(s => { st = {}; s.docs.forEach(d => st[d.id] = d.data()); states = st; go(); }, () => {});
    },
    setState: (id, s) => putState(id, { s }),
    reply: (id, t) => putState(id, { r: t ? { t, at: Date.now() } : null }),
    async delNote(n) { const d = db.doc('notes/' + n.u), s = await d.get(); if (s.exists) await d.set({ list: (s.data().list || []).filter(m => m.id !== n.id) }); },
    async myBest() { if (!canWrite) throw Error('read only'); const s = await db.doc('visits/' + uid).get(); return (s.exists && s.data().b) || null; },
    async setBest(o) { const d = db.doc('visits/' + uid), s = await d.get(); await d.set({ ...(s.exists ? s.data() : {}), b: o }); },
    onBest(cb) { if (!db) { cb([]); return () => {}; } return db.collection('visits').onSnapshot(s => cb(s.docs.filter(d => d.data().b).map(d => ({ ...d.data().b, id: d.id, me: d.id === uid }))), () => cb([])) || (() => {}); },
    async say(n, t) { if (!canWrite) throw Error('read only'); const d = db.doc('visits/' + uid), s = await d.get(), v = s.exists ? s.data() : {}; await d.set({ ...v, c: [...(v.c || []), { n, t, at: Date.now(), id: Math.random().toString(36).slice(2, 10) }].slice(-15) }); },
    onChat(cb) { if (!db) { cb([]); return () => {}; } return db.collection('visits').onSnapshot(s => cb(s.docs.flatMap(d => (d.data().c || []).map(m => ({ ...m, u: d.id, own: d.id === uid }))).sort((a, b) => a.at - b.at).slice(-60)), () => cb([])) || (() => {}); },
    async delChat(m) { const d = db.doc('visits/' + m.u), s = await d.get(), v = s.data(); await d.set({ ...v, c: (v.c || []).filter(q => q.id !== m.id) }); },
    async delBest(id) { const d = db.doc('visits/' + id), s = await d.get(), v = { ...s.data() }; delete v.b; await d.set(v); },
    onVisits(cb) { db && db.collection('visits').onSnapshot(s => cb({ visits: s.docs.reduce((a, d) => a + (+d.data().n || 0), 0), people: s.size }), () => {}); }
  };
}
