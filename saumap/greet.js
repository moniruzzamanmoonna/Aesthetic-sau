// "Happy New Year" from one visitor to another, on New Year's night only (party.js says when).
// A greeting is one of the ready lines below, never free text. It travels as h = {to, id: '~' + number of the line + letters}: to 'ny' is for everybody, 'ny:' + key for one person.
const GREETS = ['হ্যাপি নিউ ইয়ার!', 'অগ্রিম হ্যাপি নিউ ইয়ার!', 'তোমাকেও হ্যাপি নিউ ইয়ার!', 'নতুন বছর ভালো কাটুক!', 'দোয়া রইলো তোমার জন্য!', 'চলো আতশবাজি দেখি!', 'চলো একসাথে ঘুরি!', '২০২৭ হোক সবার সেরা বছর!'];
function makeGreet(X) {
  const T = THREE, { P, A, cam, $, el, others, nameOf, uidOf, figs } = X, S = () => performance.now(), heard = new Set(), bubs = [], v = new T.Vector3(), day = () => X.night(), early = () => X.now() < X.mid, first = () => early() ? 1 : 0;
  let on = null, last = null, sent = -1e6, docked = false; // on: the talk in the open box {to, n, bot}; last: who greeted me last
  const box = $('ny'), home = box.parentNode, next = box.nextSibling;
  const shut = () => { on = null; box.hidden = true; if (docked) { docked = false; box.classList.add('card', 'sm'); home.insertBefore(box, next); } };
  const line = (n, t, own) => { const d = el('p', own ? 'own' : ''); if (!own) d.append(el('b', '', n)); d.append(el('span', '', tr(t))); $('nc').append(d); while ($('nc').children.length > 12) $('nc').firstChild.remove(); $('nc').scrollTop = 1e6; };
  const draw = () => { if (!on) return; $('nt').textContent = on.to === 'ny' ? tr('সবাইকে শুভেচ্ছা জানাও') : tr('{n}-কে শুভেচ্ছা জানাও', { n: on.n }); $('nx').setAttribute('aria-label', tr('শুভেচ্ছা বন্ধ করো')); $('nq').replaceChildren(...GREETS.map((t, i) => [t, i]).filter(([, i]) => i !== (early() ? 0 : 1)).map(([t, i]) => { const b = el('button', '', tr(t)); b.type = 'button'; b.onclick = () => say(i); return b; })); };
  const open = (to, n, bot, dock) => { shut(); on = { to, n, bot, t: S() }; $('nc').replaceChildren(); if (dock) { docked = true; box.classList.remove('card', 'sm'); $('rend').append(box); } box.hidden = false; draw(); };
  // a line over somebody's head for a few seconds
  const over = (key, t) => { const b = bubs.find(q => q.key === key) || bubs[bubs.push({ key, e: el('span', 'say ny') }) - 1]; b.e.textContent = tr(t); b.e.style.display = 'none'; $('tags').append(b.e); b.to = S() + 5000; };
  const say = i => {
    if (!on || S() - sent < 1300) return; sent = S(); const o = on; line('', GREETS[i], 1); over('me', GREETS[i]); if (X.live()) X.tell(o.to === 'ny' ? 'ny' : 'ny:' + o.to, '~' + i.toString(36));
    if (o.bot && !o.done) { o.done = i !== 0 && i !== 1; setTimeout(() => { if (on === o) line(o.bot, i < 2 ? GREETS[2] : i === 5 ? 'চলো, আকাশে তাকাও!' : 'ধন্যবাদ, তোমারও ভালো কাটুক!'); }, 1100); }
  };
  $('nx').onclick = () => { shut(); A.focus(); };
  $('gy').onclick = () => { const l = last && S() - last.t < 15000 && last; last = null; if (l) { open(l.key, l.n); line(l.n, l.x); } else { open('ny', ''); say(first()); } $('gy').hidden = true; };
  onLang(draw);
  return {
    // after a race, a penalty shootout or the cafeteria: the box opens by itself and the first greeting goes out by itself
    after(key, n, bot, dock) { if (!day()) return; const p = key && others().some(q => q.key === key); open(p ? key : 'ny', n, p ? '' : bot || tr('কম্পিউটার'), dock); if (p) { sent = -1e6; say(first()); } else line(on.bot, GREETS[first()]); },
    hear() {
      others().forEach(p => { const h = p.d.h, me = X.key(); if (!h || (h.to !== 'ny' && h.to !== 'ny:' + me) || String(h.id)[0] !== '~' || heard.has(h.id)) return; heard.add(h.id); if (heard.size > 500) heard.clear(), heard.add(h.id);
        const t = GREETS[parseInt(String(h.id)[1], 36)]; if (!t || !day() || X.blocked(uidOf(p.key))) return; const mine = h.to !== 'ny', n = nameOf(p.d), f = figs.get(p.key), near = f && f.x != null && Math.hypot(f.x - P.x, f.y - P.y) < 70; if (near) over(p.key, t);
        if (on && (on.to === p.key || on.to === 'ny')) { on.t = S(); line(n, t); } else if (mine || near) last = { key: p.key, n, x: t, t: S() }; });
    },
    frame() {
      const now = S(), ok = day(), m = A.mode(); if (!ok && on) shut(); if (docked && $('rend').hidden) shut(); if (on && !docked && (X.busy() || m === 'cafe' || m === 'bus' || now - sent > 30000 && now - on.t > 30000 || !$('ask').hidden || !$('wait').hidden)) shut();
      const l = last && now - last.t < 15000 && last, near = ok && !on && !X.busy() && (m === 'walk' || m === 'ride' || m === 'bus') && (l || [...figs.values()].some(f => f.x != null && Math.hypot(f.x - P.x, f.y - P.y) < 35)); $('gy').hidden = !near; if (near) { const t = l ? tr('{n}: {t} উত্তর দাও', { n: l.n, t: tr(l.x) }) : tr(GREETS[first()]); if ($('gy').textContent !== t) $('gy').textContent = t; }
      for (let i = bubs.length - 1; i >= 0; i--) { const b = bubs[i], f = figs.get(b.key), me = b.key === 'me'; if (now > b.to || (!me && (!f || f.x == null))) { b.e.remove(); bubs.splice(i, 1); continue; }
        if (me) v.set(P.x, A.z() + (m === 'ride' ? 2.5 : 2.15), -P.y); else { v.copy(f.g.position); v.y += f.ride ? 2.9 : 2.6; } const far = v.distanceTo(cam.position); v.project(cam); const show = (m === 'walk' || m === 'ride' || (m === 'bus' && !me)) && v.z < 1 && Math.abs(v.x) < 1 && far < 80; b.e.style.display = show ? '' : 'none'; if (show) b.e.style.transform = `translate(${(v.x + 1) / 2 * innerWidth | 0}px,${(1 - v.y) / 2 * innerHeight | 0}px) translate(-50%,-100%)`; }
    }
  };
}
