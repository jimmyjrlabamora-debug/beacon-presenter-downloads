// The User Guide window: the contents (made from the sections), the part being read lit up, a search that keeps only the
// sections with every word typed, and a click on a picture shows it large. No internet, no access to Beacon's data.
(() => {
  const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
  const sections = $$('main section');
  $('#tocList').innerHTML = sections.map((s) => `<li><a href="#${s.id}" data-id="${s.id}">${s.dataset.title}</a></li>`).join('');
  const links = $$('#tocList a');

  // the section being read
  const light = (id) => links.forEach((a) => a.classList.toggle('on', a.dataset.id === id));
  const seen = new Map();
  const io = new IntersectionObserver((list) => {
    list.forEach((e) => seen.set(e.target.id, e.isIntersecting ? e.intersectionRatio : 0));
    const top = sections.find((s) => (seen.get(s.id) || 0) > 0);
    if (top) light(top.id);
  }, { threshold: [0, 0.01, 0.25] });
  sections.forEach((s) => io.observe(s));

  // Help ▸ User Guide may name a section (#bible …): go there
  const go = () => { const id = decodeURIComponent(location.hash.slice(1)); const s = id && document.getElementById(id); if (s) { s.scrollIntoView(); light(id); } };
  window.addEventListener('hashchange', go);
  go();

  // search: every word must be in the section (its title or its words); the words found are marked
  const plain = sections.map((s) => s.innerHTML);
  const find = $('#find');
  function search() {
    const words = find.value.toLowerCase().split(/\s+/).filter((w) => w.length > 1);
    let hits = 0;
    sections.forEach((s, i) => {
      s.innerHTML = plain[i];
      const ok = !words.length || words.every((w) => (s.dataset.title + ' ' + s.textContent).toLowerCase().includes(w));
      s.classList.toggle('hidden', !ok); links[i].parentElement.classList.toggle('hidden', !ok);
      if (ok) { hits++; if (words.length) mark(s, words); }
    });
    $('#noHits').classList.toggle('hidden', hits > 0);
    if (words.length) window.scrollTo(0, 0);
  }
  function mark(root, words) {
    const src = '(' + words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')';
    const re = new RegExp(src, 'gi'), has = new RegExp(src, 'i');   // has: no lastIndex to trip over
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), nodes = [];
    while (walk.nextNode()) if (has.test(walk.currentNode.nodeValue)) nodes.push(walk.currentNode);
    nodes.forEach((n) => {   // the text split around the words found (a capturing split: every second part is a word)
      const frag = document.createDocumentFragment();
      n.nodeValue.split(re).forEach((part, i) => {
        if (!part) return;
        if (i % 2) { const m = document.createElement('mark'); m.textContent = part; frag.appendChild(m); } else frag.appendChild(document.createTextNode(part));
      });
      n.replaceWith(frag);
    });
  }
  let t = 0;
  find.addEventListener('input', () => { clearTimeout(t); t = setTimeout(search, 150); });
  find.addEventListener('keydown', (e) => { if (e.key === 'Escape') { find.value = ''; search(); } });

  // a picture, large
  const zoom = $('#zoom'), zimg = zoom.querySelector('img');
  document.addEventListener('click', (e) => {
    const img = e.target.closest('figure img');
    if (img) { zimg.src = img.src; zimg.alt = img.alt; zoom.classList.remove('hidden'); return; }
    if (e.target.closest('#zoom')) zoom.classList.add('hidden');
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !zoom.classList.contains('hidden')) zoom.classList.add('hidden');
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') { e.preventDefault(); find.focus(); find.select(); }
  });
})();
