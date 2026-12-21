// The User Guide window: numbers the parts and the chapters, makes the list on the left, lights the chapter being read, and
// searches (only the chapters with every word typed stay, the best one opens, Enter goes to the next place). A click on a
// picture shows it large. No internet, no access to Beacon's data.
(() => {
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const sections = $$('main section'), list = $('#tocList'), nav = $('#toc');

  // ---- the numbers: the first page has none; a chapter with data-part starts a part ----
  const chapter = new Map(), partOf = new Map(), links = new Map();
  let n = 0, p = 0;
  sections.forEach((s) => {
    const title = s.dataset.title, h = $('h2', s);
    if (s.dataset.part) {
      p += 1; const head = el('p', 'part'); head.append(el('small', '', `Part ${p}`), s.dataset.part); s.prepend(head);
      const li = el('li', 'part'); li.append(el('small', '', `Part ${p}`), s.dataset.part); list.append(li);
    }
    partOf.set(s.id, p);
    if (h) { chapter.set(s.id, ++n); h.prepend(el('span', 'no', `${n}. `)); }
    const li = el('li'), a = el('a'); a.href = '#' + s.id; a.append(el('span', 'no', h ? String(n) : '✦'), el('span', '', title), el('small')); li.append(a); list.append(li);
    links.set(s.id, a);
  });
  $$('a.ch').forEach((a) => { const id = a.hash.slice(1), s = document.getElementById(id); a.textContent = `Chapter ${chapter.get(id)}`; a.title = s ? s.dataset.title : ''; });
  $$('a.pt').forEach((a) => { const id = a.hash.slice(1); a.textContent = `Part ${partOf.get(id)}`; a.title = ($(`#${id}`) || { dataset: {} }).dataset.part || ''; });

  // ---- the chapter being read ----
  let now = '';
  function light(id) {
    if (!links.has(id) || id === now) return;
    now = id; links.forEach((a, k) => a.classList.toggle('on', k === id));
    const a = links.get(id).getBoundingClientRect(), box = nav.getBoundingClientRect();   // keep it in sight in the list
    if (nav.scrollHeight > nav.clientHeight && (a.top < box.top + 40 || a.bottom > box.bottom - 40)) nav.scrollTop += a.top - box.top - box.height / 2;
  }
  const seen = new Map();
  const io = new IntersectionObserver((changes) => {
    changes.forEach((e) => seen.set(e.target.id, e.isIntersecting));
    const top = sections.find((s) => seen.get(s.id) && !s.classList.contains('hidden')); if (top) light(top.id);
  }, { rootMargin: '-60px 0px -55% 0px' });
  sections.forEach((s) => io.observe(s));

  // Help ▸ User Guide may name a chapter (#bible …), and the chapters link to each other
  function go(id) {
    const s = id && document.getElementById(id); if (!s) return;
    const home = s.closest('section'); if (home && home.classList.contains('hidden')) { find.value = ''; search(); }   // not among what was searched
    s.scrollIntoView(); light(home ? home.id : id);
  }
  const back = $('#back'); let from = null;
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]'); if (!a) return;
    e.preventDefault(); const id = decodeURIComponent(a.hash.slice(1));
    if (a.closest('main') && now) { from = { y: window.scrollY, q: find.value }; back.textContent = `◂ Back to ${chapter.has(now) ? 'Chapter ' + chapter.get(now) : 'the start'}`; back.classList.remove('hidden'); }
    else back.classList.add('hidden');
    try { history.replaceState(null, '', '#' + id); } catch { /* fine */ }
    go(id);
  });
  back.addEventListener('click', () => { back.classList.add('hidden'); if (!from) return; if (from.q !== find.value) { find.value = from.q; search(); } window.scrollTo(0, from.y); from = null; });
  window.addEventListener('hashchange', () => go(decodeURIComponent(location.hash.slice(1))));

  // ---- the search ----
  const find = $('#find'), hits = $('#hits');
  const words = sections.map((s) => { const c = s.cloneNode(true); return { title: `${s.dataset.title} ${s.dataset.part || ''}`.toLowerCase(), also: (s.dataset.also || '').toLowerCase(), text: c.textContent.toLowerCase() }; });
  let marks = [], at = -1;
  function unmark() {
    $$('mark').forEach((m) => { const up = m.parentNode; m.replaceWith(document.createTextNode(m.textContent)); up.normalize(); });
    $$('details[data-found]').forEach((d) => { d.open = false; delete d.dataset.found; });
    marks = []; at = -1;
  }
  function mark(root, ws) {
    const src = '(' + ws.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')';
    const re = new RegExp(src, 'gi'), has = new RegExp(src, 'i');   // has: no lastIndex to trip over
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), nodes = [];
    while (walk.nextNode()) if (has.test(walk.currentNode.nodeValue)) nodes.push(walk.currentNode);
    nodes.forEach((t) => {   // the text split around the words found (a capturing split: every second part is a word)
      const frag = document.createDocumentFragment();
      t.nodeValue.split(re).forEach((part, i) => { if (part) frag.append(i % 2 ? el('mark', '', part) : document.createTextNode(part)); });
      t.replaceWith(frag);
    });
  }
  function count() {
    const k = marks.length;
    hits.textContent = !k ? 'The chapter that opened is about this.' : (at < 0 ? `Found in ${k} place${k === 1 ? '' : 's'}` : `${at + 1} of ${k}`) + (k > 1 ? ' · Enter: the next one' : '');
  }
  function search() {
    const ws = [...new Set(find.value.toLowerCase().split(/\s+/).filter((w) => w.length > 1))], stay = now;
    unmark();
    const ok = words.map((x) => ws.every((w) => x.title.includes(w) || x.also.includes(w) || x.text.includes(w)));
    sections.forEach((s, i) => { s.classList.toggle('hidden', !ok[i]); links.get(s.id).parentElement.classList.toggle('hidden', !ok[i]); $('small', links.get(s.id)).textContent = ''; });
    $$('li.part', list).forEach((li) => { let x = li.nextElementSibling, any = false; while (x && !x.classList.contains('part')) { if (!x.classList.contains('hidden')) any = true; x = x.nextElementSibling; } li.classList.toggle('hidden', !any); });
    $('#noHits').classList.toggle('hidden', ok.some(Boolean)); hits.classList.toggle('hidden', !ws.length || !ok.some(Boolean));
    if (!ws.length) { if (stay) { const s = document.getElementById(stay); if (s) s.scrollIntoView(); } return; }
    sections.forEach((s, i) => {
      if (!ok[i]) return; mark(s, ws);
      const k = $$('mark', s).length; $('small', links.get(s.id)).textContent = k || '';
      $$('details:not([open])', s).forEach((d) => { if ($('mark', d)) { d.open = true; d.dataset.found = '1'; } });
    });
    marks = $$('main mark'); count();
    // the best chapter: every word in its title, else in the other words for it, else the one with the most places
    const all = (key) => sections.findIndex((_s, i) => ok[i] && ws.every((w) => words[i][key].includes(w)));
    let best = all('title'); if (best < 0) best = all('also');
    if (best < 0) { let most = -1; sections.forEach((s, i) => { const k = ok[i] ? $$('mark', s).length : -1; if (k > most) { most = k; best = i; } }); }
    if (best >= 0) { now = ''; sections[best].scrollIntoView(); light(sections[best].id); }
  }
  function step(by) {
    if (!marks.length) return;
    if (at < 0) { at = Math.max(0, marks.findIndex((m) => m.getBoundingClientRect().top >= 0)); if (by < 0) at = (at + marks.length - 1) % marks.length; }   // from where the reader is
    else { marks[at].classList.remove('at'); at = (at + by + marks.length) % marks.length; }
    marks[at].classList.add('at'); marks[at].scrollIntoView({ block: 'center' }); light(marks[at].closest('section').id); count();
  }
  let t = 0;
  find.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { t = 0; search(); }, 180); });
  find.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); clearTimeout(t); t = 0; find.value = ''; search(); }
    if (e.key === 'Enter') { e.preventDefault(); if (t) { clearTimeout(t); t = 0; search(); } step(e.shiftKey ? -1 : 1); }
  });

  // ---- a picture, large ----
  const zoom = $('#zoom'), zimg = $('img', zoom);
  document.addEventListener('click', (e) => {
    const img = e.target.closest('figure img');
    if (img) { zimg.src = img.src; zimg.alt = img.alt; $('p', zoom).textContent = `${img.alt} Click anywhere or press Esc to close.`; zoom.classList.remove('hidden'); return; }
    if (e.target.closest('#zoom')) zoom.classList.add('hidden');
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !zoom.classList.contains('hidden')) zoom.classList.add('hidden');
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') { e.preventDefault(); find.focus(); find.select(); }
  });

  light('start'); go(decodeURIComponent(location.hash.slice(1)));
})();
