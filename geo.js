// География поставок: вся Беларусь, вся Россия и страны СНГ. Страны подсвечиваются, маршруты из Буда-Кошелево прорисовываются по прокрутке.
(() => {
  const svg = document.getElementById('geo-map');
  if (!svg || !window.d3 || !window.topojson) return;
  const ZP = window.ZP;
  const HUB = { ru: 'Буда-Кошелево', en: 'Buda-Kashalyova', c: [30.57, 52.72] };
  // страны поставок (ISO numeric): Беларусь, Россия, Казахстан, Узбекистан, Кыргызстан, Таджикистан, Туркменистан, Азербайджан, Армения
  const SUPPLY = new Set(['112', '643', '398', '860', '417', '762', '795', '031', '051']);
  // точки маршрутов — опорные города регионов (без подписей: подписаны страны)
  const ROUTES = [
    [37.62, 55.76], [30.32, 59.94], [39.72, 47.22], [49.11, 55.79], [60.60, 56.84], [82.92, 55.03],
    [92.87, 56.01], [104.28, 52.29], [135.07, 48.48], [131.89, 43.12],
    [71.43, 51.13], [76.89, 43.24], [69.24, 41.30], [74.59, 42.87], [68.79, 38.56], [58.38, 37.95], [49.87, 40.41], [44.51, 40.18]
  ];
  // Беларусь — вся страна, точки областных центров без дуг
  const BY = [[27.56, 53.90], [23.83, 53.68], [23.69, 52.10], [30.20, 55.19], [30.33, 53.90], [30.98, 52.44]];
  const LABELS = [
    ['Россия', 'Russia', 96, 62.5, 'xl'], ['Казахстан', 'Kazakhstan', 67, 48.2, 'l'],
    ['Центральная Азия', 'Central Asia', 66, 36.2, 'm'], ['Кавказ', 'Caucasus', 45.5, 42.6, 'm'], ['Беларусь', 'Belarus', 27.8, 56.6, 'by']
  ];
  const W = 1200, H = 680;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const proj = d3.geoConicConformal().parallels([48, 66]).rotate([-82, 0]);
  const path = d3.geoPath(proj);
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs, parent) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); (parent || svg).appendChild(n); return n; };

  const defs = el('defs', {});
  const rg = el('radialGradient', { id: 'geoFill', gradientUnits: 'userSpaceOnUse', cx: W / 2, cy: H / 2, r: W / 2, gradientTransform: `translate(0 ${H / 2}) scale(1 ${H / W}) translate(0 ${-H / 2})` }, defs);
  el('stop', { offset: '45%', 'stop-color': '#e6eef5' }, rg); el('stop', { offset: '96%', 'stop-color': '#e6eef5', 'stop-opacity': 0 }, rg);
  const gLand = el('g', { class: 'geo-land' }), gSup = el('g', { class: 'geo-sup' }), gArcs = el('g', { class: 'geo-arcs' }), gDots = el('g', { class: 'geo-dots' }), gLab = el('g', { class: 'geo-labels' });

  // без сети карта всё равно рисуется по точкам; контуры стран — когда придут
  const arcs = [];
  let hub;
  function build(fc) {
    const sup = fc ? fc.features.filter(f => SUPPLY.has(String(f.id).padStart(3, '0'))) : [];
    if (sup.length) proj.fitExtent([[40, 30], [W - 30, H - 20]], { type: 'FeatureCollection', features: sup });
    else proj.fitExtent([[40, 30], [W - 30, H - 20]], { type: 'MultiPoint', coordinates: [HUB.c, ...ROUTES, ...BY] });
    // обрезаем контуры по рамке карты: без этого Антарктида и страны за полюсом коническая проекция растягивает
    // в путь на сотни миллионов пикселей, и браузер замирает на полсекунды, отрисовывая его
    proj.clipExtent([[-60, -60], [W + 60, H + 60]]);
    [gLand, gSup, gArcs, gDots, gLab].forEach(g => g.replaceChildren());
    arcs.length = 0;
    if (fc) {
      const [[x0, y0], [x1, y1]] = [[-60, -60], [W + 60, H + 60]];
      fc.features.forEach(f => {
        const id = String(f.id).padStart(3, '0');
        if (SUPPLY.has(id) || id === '010') return; // 010 — Антарктида
        const b = path.bounds(f);
        if (b[1][0] < x0 || b[0][0] > x1 || b[1][1] < y0 || b[0][1] > y1) return;
        el('path', { d: path(f), class: 'geo-country' }, gLand);
      });
      sup.forEach(f => { const id = String(f.id).padStart(3, '0'); const p = el('path', { d: path(f), class: 'geo-sup-c' + (id === '112' ? ' is-by' : '') }, gSup); p.dataset.id = id; });
    }
    hub = proj(HUB.c);
    ROUTES.forEach(c => {
      const p = proj(c);
      const dx = p[0] - hub[0], dy = p[1] - hub[1], len = Math.hypot(dx, dy);
      // дуга чуть выгнута вверх, как авиамаршрут
      const cx = (hub[0] + p[0]) / 2 + dy * .12, cy = (hub[1] + p[1]) / 2 - Math.abs(dx) * .14 - len * .04;
      const a = el('path', { d: `M${hub[0]},${hub[1]} Q${cx},${cy} ${p[0]},${p[1]}`, class: 'geo-arc' }, gArcs);
      const g = el('g', { class: 'geo-city', transform: `translate(${p[0]},${p[1]})` }, gDots);
      el('circle', { r: 6 }, g);
      arcs.push({ a, g, len });
    });
    arcs.sort((u, v) => u.len - v.len);
    BY.forEach(c => { const p = proj(c); el('circle', { cx: p[0], cy: p[1], r: 3.2, class: 'geo-by-dot' }, gDots); });
    LABELS.forEach(([ru, en, lon, lat, size]) => {
      const p = proj([lon, lat]);
      const t = el('text', { x: p[0], y: p[1], 'text-anchor': size === 'by' ? 'end' : 'middle', class: 'geo-lab geo-lab--' + size }, gLab);
      t.dataset.ru = ru; t.dataset.en = en; t.textContent = ZP.t(ru, en);
    });
    const gh = el('g', { class: 'geo-hub', transform: `translate(${hub[0]},${hub[1]})` }, gDots);
    el('circle', { r: 20, class: 'pulse' }, gh); el('circle', { r: 8 }, gh);
    const ht = el('text', { x: -14, y: 30, 'text-anchor': 'end' }, gh); ht.dataset.ru = HUB.ru; ht.dataset.en = HUB.en; ht.textContent = ZP.t(HUB.ru, HUB.en);
    arcs.forEach(({ a }) => { const L = a.getTotalLength(); a.style.strokeDasharray = L; a.style.strokeDashoffset = L; a.dataset.l = L; });
    show(last);
  }
  document.addEventListener('zp:lang', () => svg.querySelectorAll('text[data-ru]').forEach(t => t.textContent = ZP.t(t.dataset.ru, t.dataset.en)));

  let last = 0;
  function show(p) {
    last = p;
    const n = arcs.length;
    arcs.forEach(({ a, g }, i) => {
      const k = Math.max(0, Math.min(1, p * (n * .5 + 1) - i * .5));
      a.style.strokeDashoffset = a.dataset.l * (1 - k);
      g.classList.toggle('is-on', k > .9);
    });
    svg.classList.toggle('is-lit', p > .02);
    svg.classList.toggle('is-done', p > .98);
  }

  build(null);
  fetch('vendor/countries-110m.json').then(r => r.json()).then(topo => build(topojson.feature(topo, topo.objects.countries))).catch(() => {});

  if (ZP.reduce || !window.ScrollTrigger) { show(1); return; }
  show(0);
  ScrollTrigger.create({ trigger: '.geo', start: 'top 85%', end: 'top 25%', scrub: .5, onUpdate: s => show(s.progress) });
})();
