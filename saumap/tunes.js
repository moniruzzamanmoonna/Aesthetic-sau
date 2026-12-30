// Songs in the cafeteria and in the bus. The recordings belong to others, so nothing is stored here: YouTube's own small player shows the official uploads, stays in full view and is never covered (its rules ask for that).
// Short pieces from the middle of a song, in an order that is shuffled anew every round. All of it follows from the server's clock, so everybody in the room, or on the bus, hears the same moment. Each entry: the video, the name, its length in seconds.
const PIECE = 45, SONGS = {
  cafe: [['Q_vrGCz9TXw', 'নাসেক নাসেক', 262], ['IJq0yyWug1k', 'Tum Hi Ho', 310], ['O8yq399dsyk', 'দেওরা', 227], ['gvyUuxdRdR4', 'Raataan Lambiyan', 151], ['a7V9bUwc4cU', 'কথা কইয়ো না', 347], ['BddP6PYo2gs', 'Kesariya', 172], ['T-LuAzezBMo', 'তোমাকে চাই', 173], ['uRAZJtbzAHs', 'বলতে বলতে চলতে চলতে', 192], ['8PbIHTX8QZE', 'Saiyaara', 369]],
  bus: [['4pbwSAWfRvQ', 'আমি রজনীগন্ধা ফুলের মতো', 230], ['lN4vbH9FGKY', 'পড়ে না চোখের পলক', 360], ['4lHK8bagiTg', 'তুমি আমার এমনই একজন', 285], ['FmE9DQgdNm8', 'ফিরিয়ে দাও, মাইলস', 293], ['H5sheEWfsOQ', 'Ek Ladki Ko Dekha', 274], ['U5TDBu_hsbQ', 'চলো বদলে যাই, আইয়ুব বাচ্চু', 328], ['lZ2PhyBF3GQ', 'Dil To Pagal Hai', 347], ['86OFfPhQsNY', 'মন শুধু মন ছুঁয়েছে', 284], ['Oc9E71akp5M', 'Pehla Nasha', 314], ['WmbWJihuJu0', 'ঐ বাঁশির সুরে', 335], ['IuiN0aoP7O4', 'আমি কার জন্যে', 262], ['1CBPZvW09Xk', 'তুমি আমার জীবন', 443], ['c8tXY9KC-X4', 'তুমি চাঁদের জোছনা নও', 303], ['GQtR7gcL0ts', 'তুমি আমার জীবন মরণ', 283], ['oX4jAHhLxM0', 'ও সাথী রে', 279], ['PUO7_Gi6ipg', 'Baazigar O Baazigar', 459], ['Zxgvob1Ew0c', 'Mere Khwabon Mein', 238]]
};
// A television set, w metres wide, hanging from the ceiling. Its screen looks along +z. While no video lies on it, it shows a note.
const makeTV = (w, rod) => {
  const T = THREE, g = new T.Group(), h = w * 9 / 16, M = c => new T.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: 0.4 }), box = (x, y, z, c, X, Y, Z) => { const b = new T.Mesh(new T.BoxGeometry(x, y, z), M(c)); b.position.set(X, Y, Z); g.add(b); }, e = w * 0.035;
  box(w + e * 2, h + e * 2, 0.05, '#121416', 0, 0, -0.03); box(w * 0.5, h * 0.5, 0.06, '#25292c', 0, 0, -0.08); for (const s of [-1, 1]) box(0.03, rod, 0.03, '#3b4144', s * w * 0.2, h / 2 + e + rod / 2, -0.07);
  const cv = document.createElement('canvas'); cv.width = 320; cv.height = 180; const c = cv.getContext('2d'), q = c.createLinearGradient(0, 0, 320, 180); q.addColorStop(0, '#16324a'); q.addColorStop(1, '#0b6b5d'); c.fillStyle = q; c.fillRect(0, 0, 320, 180); c.fillStyle = '#ffc62e'; c.font = '700 96px Roboto,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('♪', 160, 94);
  const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; g.add(new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: t }))); g.userData = { w, h }; return g;
};
const makeTunes = X => {
  const { $ } = X, bad = new Set(), store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
  let off = store.get('sau-tune') === '0', vol = Math.min(100, Math.max(5, +(store.get('sau-tune-vol') || 35))), P = null, ready = false, asked = false, gone = false, cur = '', low = 0, over = '', seen = 0, idle = 0, again = '';
  const rnd = n => { let h = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); h = Math.imul(h ^ h >>> 13, 0xc2b2ae35); return ((h ^ h >>> 16) >>> 0) / 4294967296; }; // the same number for everybody
  const order = (N, r) => { const o = Array.from({ length: N }, (_, i) => i); for (let i = N - 1; i > 0; i--) { const j = Math.floor(rnd(r * 101 + i) * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; };
  // what should be heard now: song, seconds into it, seconds into this piece, and a key that changes with every piece
  const now = () => {
    const w = X.where(), L = SONGS[w]; if (!L) return null; const t = X.now() / 1000, n = Math.floor(t / PIECE), r = Math.floor(n / L.length), i = n % L.length, o = order(L.length, r), q = t % PIECE;
    if (o[0] === order(L.length, r - 1)[L.length - 1]) [o[0], o[1]] = [o[1], o[0]]; // never the same song twice in a row
    let s = null; for (let k = 0; k < L.length && !s; k++) { const c = L[o[(i + k) % L.length]]; if (!bad.has(c[0])) s = c; } if (!s) return { w }; // a video that may not be shown here gives way to the next one
    return { w, s, q, at: Math.floor(Math.min(s[2] * (0.18 + 0.45 * rnd(n)), Math.max(0, s[2] - PIECE - 8))) + q, key: w + n };
  };
  const load = () => {
    if (asked) return; asked = true; const fail = () => { if (!ready) { gone = true; draw(); } };
    window.onYouTubeIframeAPIReady = () => {
      P = new YT.Player('tplay', { width: '100%', height: '100%', host: 'https://www.youtube-nocookie.com', playerVars: { controls: 0, disablekb: 1, playsinline: 1, rel: 0, fs: 0, iv_load_policy: 3, origin: location.origin }, events: {
        onReady: () => { ready = true; draw(); },
        onError: () => { if (cur) bad.add(cur.split('|')[1]); cur = ''; },
        onStateChange: e => { if (e.data === 0) over = cur; if (e.data === 1) { if (!cur) return P.stopVideo(); const n = now(); if (!n || !n.s || cur !== n.key + '|' + n.s[0]) return; if (P.getDuration() && n.at > P.getDuration() - 2) { over = cur; return P.stopVideo(); } if (P.getDuration() > n.at + 5 && Math.abs(P.getCurrentTime() - n.at) > 2.5 && Date.now() - seen > 4000) { seen = Date.now(); P.seekTo(n.at, true); } } }
      } });
    };
    const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.onerror = fail; document.head.append(s); setTimeout(fail, 20000);
  };
  const quiet = () => { if (cur && ready) { cur = ''; try { P.stopVideo(); } catch {} } };
  const say = (e, t) => { if (e.textContent !== t) e.textContent = t; };
  const draw = () => {
    const n = gone ? null : now(), shown = !!n && !off; if (shown) load();
    $('tune').hidden = !n; if (!n) return quiet(); $('tune').classList.toggle('off', off); $('tune').dataset.in = n.w; say($('tb'), tr(off ? 'গান চালাও' : 'গান বন্ধ')); if (off) return quiet(); if (!ready) return say($('tn2'), tr('গান আসছে…'));
    // never while it cannot be seen, and never behind a sheet
    if (document.hidden || Snd.off || document.querySelector('.sheet:not([hidden])')) { say($('tn2'), Snd.off ? tr('আওয়াজ বন্ধ করা আছে') : ''); return quiet(); }
    if (!n.s) { say($('tn2'), tr('এখন গান নেই')); return quiet(); }
    const k = n.key + '|' + n.s[0]; if (cur !== k) { cur = k; seen = 0; idle = Date.now(); P.loadVideoById({ videoId: n.s[0], startSeconds: Math.max(0, Math.floor(n.at)) }); }
    const st = P.getPlayerState(); if (st === 1) idle = Date.now(); else if ((st === -1 || st === 3) && again !== k && Date.now() - idle > 10000) { again = k; cur = ''; return; } // hung: load it once more
    say($('tn2'), over === k ? tr('একটু পরে পরের গান') : st === 1 || st === 3 ? tr(n.s[1]) : tr('চালাতে ভিডিওতে চাপো')); P.setVolume(Math.round(vol * (Date.now() < low ? 0.3 : 1) * Math.min(1, Math.max(0.05, (PIECE - n.q) / 2))));
  };
  // The player lies exactly on the screen of the television: its four corners are carried along with the camera, as a matrix3d. Out of sight, too small to watch or behind a button it goes to its fixed place at the edge, so that the song goes on.
  const M4 = THREE.Matrix4, view = new M4(), flat = new M4(), port = new M4(), BW = 480, BH = 270; let inTv = false, since = 0, walls = [], checked = 0;
  const frame = () => {
    if ($('tune').hidden || off) { if (inTv) put(false); return; } const tv = X.tv(), t = performance.now(); let ok = false, x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    if (tv) {
      const { w, h } = tv.userData, W = innerWidth, H = innerHeight, cam = X.cam; cam.updateMatrixWorld(); tv.updateWorldMatrix(true, false);
      port.set(W / 2, 0, 0, W / 2, 0, -H / 2, 0, H / 2, 0, 0, 0, 0, 0, 0, 0, 1); flat.set(w / BW, 0, 0, -w / 2, 0, -h / BH, 0, h / 2, 0, 0, 1, 0.002, 0, 0, 0, 1);
      view.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(tv.matrixWorld).multiply(flat); const v = view.elements; let front = true;
      for (const [a, b] of [[0, 0], [BW, 0], [0, BH], [BW, BH]]) { const k = v[3] * a + v[7] * b + v[15]; if (k < 0.1) { front = false; break; } const x = ((v[0] * a + v[4] * b + v[12]) / k + 1) * W / 2, y = (1 - (v[1] * a + v[5] * b + v[13]) / k) * H / 2; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      if (front) { // is anything of the page in its way?
        if (t - checked > 300) { checked = t; walls = [...document.querySelectorAll('#where,#mini,#side>button,#mb,#chat,#bar,#bx,#nb,.card')].filter(e => !e.hidden && e.id !== 'pop').map(e => e.getBoundingClientRect()).filter(r => r.width && r.height); }
        ok = x1 - x0 >= 170 && x0 > 2 && x1 < W - 2 && y0 > 40 && y1 < H - 2 && !walls.some(r => (r.left < x1 && r.right > x0 && r.top < y1 && r.bottom > y0) || (r.left < (x0 + x1) / 2 + 118 && r.right > (x0 + x1) / 2 - 118 && r.top < y0 && r.bottom > y0 - 40));
      }
    }
    if (ok === inTv) since = t; else if (t - since > (ok ? 500 : 60)) { put(ok); since = t; }
    if (inTv && x1 > x0) { const n = $('tr').offsetWidth; if (ok) { port.multiply(view); const m = port.elements; m[2] = m[6] = m[10] = m[14] = 0; m[10] = 1; $('tw').style.transform = 'matrix3d(' + m.map(e => +e.toFixed(9)).join() + ')'; $('tr').style.transform = `translate(${Math.max(4, (x0 + x1 - n) / 2) | 0}px,${y0 - 40 | 0}px)`; } }
  };
  const put = v => { inTv = v; $('tune').classList.toggle('tv', v); if (!v) $('tw').style.transform = $('tr').style.transform = ''; };
  $('tb').onclick = () => { off = !off; store.set('sau-tune', off ? '0' : '1'); draw(); X.focus(); };
  $('tvol').value = vol; $('tvol').oninput = () => { vol = +$('tvol').value; store.set('sau-tune-vol', vol); draw(); };
  document.addEventListener('visibilitychange', draw); setInterval(draw, 400);
  return { draw, frame, get inTv() { return inTv; }, duck(ms) { low = Math.max(low, Date.now() + ms); draw(); }, now, get player() { return P; }, get cur() { return cur; }, bad }; // duck: softer while somebody speaks
};
