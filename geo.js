// География поставок: единый силуэт стран поставок (без границ, соседей и линий) и ряд «пилюль» со странами.
// Наведение на пилюлю подсвечивает страну на карте, наведение на страну — пилюлю. Без анимации.
(() => {
  const svg = document.getElementById('geo-map'), list = document.getElementById('geo-chips');
  if (!svg || !list || !window.d3 || !window.topojson) return;
  const ZP = window.ZP;
  const asset = p => (ZP && ZP.asset ? ZP.asset(p) : p);
  // ISO numeric, ru, en — Беларусь первой (страна завода)
  const C = [['112', 'Беларусь', 'Belarus'], ['643', 'Россия', 'Russia'], ['398', 'Казахстан', 'Kazakhstan'], ['860', 'Узбекистан', 'Uzbekistan'],
    ['417', 'Кыргызстан', 'Kyrgyzstan'], ['762', 'Таджикистан', 'Tajikistan'], ['795', 'Туркменистан', 'Turkmenistan'], ['031', 'Азербайджан', 'Azerbaijan'], ['051', 'Армения', 'Armenia']];
  const W = 1200, H = 560, NS = 'http://www.w3.org/2000/svg';
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const items = {};

  // пилюли — сразу, карта — когда придут контуры
  C.forEach(([id, ru, en]) => {
    const li = document.createElement('li'), b = document.createElement('button');
    b.type = 'button'; b.className = 'geo-chip' + (id === '112' ? ' is-by' : '');
    b.dataset.ru = ru; b.dataset.en = en; b.textContent = ZP.t(ru, en);
    li.appendChild(b); list.appendChild(li);
    items[id] = { chip: b };
  });
  // подсветка: страну не переставляем в DOM (иначе теряется mouseleave и подсветка «залипает»),
  // а рисуем её копию в верхнем слое без событий мыши
  let cur = null, over = null;
  const hl = (id, on) => {
    if (on && cur && cur !== id) hl(cur, false);
    const it = items[id]; if (!it) return;
    it.chip.classList.toggle('is-hl', on);
    if (it.path) it.path.classList.toggle('is-hl', on);
    if (over) {
      if (on && it.path) { over.setAttribute('d', it.path.getAttribute('d')); over.setAttribute('class', 'geo-c is-hl' + (id === '112' ? ' is-by' : '')); over.style.display = ''; }
      else over.style.display = 'none';
    }
    cur = on ? id : (cur === id ? null : cur);
  };
  C.forEach(([id]) => {
    const b = items[id].chip;
    b.addEventListener('mouseenter', () => hl(id, true)); b.addEventListener('mouseleave', () => hl(id, false));
    b.addEventListener('focus', () => hl(id, true)); b.addEventListener('blur', () => hl(id, false));
  });
  document.addEventListener('zp:lang', () => list.querySelectorAll('[data-ru]').forEach(b => b.textContent = ZP.t(b.dataset.ru, b.dataset.en)));

  function build(topo) {
    const fc = topojson.feature(topo, topo.objects.countries);
    const feats = C.map(([id]) => fc.features.find(f => String(f.id).padStart(3, '0') === id)).filter(Boolean);
    const proj = d3.geoConicConformal().parallels([48, 66]).rotate([-82, 0])
      .fitExtent([[20, 10], [W - 20, H - 10]], { type: 'FeatureCollection', features: feats });
    const path = d3.geoPath(proj), g = document.createElementNS(NS, 'g');
    feats.forEach(f => {
      const id = String(f.id).padStart(3, '0'), p = document.createElementNS(NS, 'path');
      p.setAttribute('d', path(f)); p.setAttribute('class', 'geo-c' + (id === '112' ? ' is-by' : ''));
      p.addEventListener('mouseenter', () => hl(id, true)); p.addEventListener('mouseleave', () => hl(id, false));
      g.appendChild(p); items[id].path = p;
    });
    // Беларусь поверх, чтобы её край не перекрывала обводка соседей
    g.appendChild(items['112'].path);
    over = document.createElementNS(NS, 'path'); over.style.pointerEvents = 'none'; over.style.display = 'none';
    svg.replaceChildren(g, over);
    svg.addEventListener('mouseleave', () => cur && hl(cur, false));
  }
  const load = () => fetch(asset('vendor/countries-110m.json')).then(r => r.json()).then(build).catch(() => {});
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); load(); } }, { rootMargin: '600px 0px' });
    io.observe(svg);
  } else load();
})();
