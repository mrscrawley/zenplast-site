// География поставок: статичная карта в светлой палитре сайта. Страны поставок подсвечены, маршруты из Буда-Кошелево светятся от завода к городам.
// Без анимации и прокрутки: карта рисуется один раз (вариант D со страницы geo-variants.html).
(() => {
  const svg = document.getElementById('geo-map');
  if (!svg || !window.d3 || !window.topojson) return;
  const ZP = window.ZP;
  const asset = p => (ZP && ZP.asset ? ZP.asset(p) : p);
  const HUB = { ru: 'Буда-Кошелево', en: 'Buda-Kashalyova', c: [30.57, 52.72] };
  // страны поставок (ISO numeric): Беларусь, Россия, Казахстан, Узбекистан, Кыргызстан, Таджикистан, Туркменистан, Азербайджан, Армения
  const SUPPLY = new Set(['112', '643', '398', '860', '417', '762', '795', '031', '051']);
  // точки маршрутов — опорные города регионов (без подписей: подписаны страны)
  const ROUTES = [
    [37.62, 55.76], [30.32, 59.94], [39.72, 47.22], [49.11, 55.79], [60.60, 56.84], [82.92, 55.03],
    [92.87, 56.01], [104.28, 52.29], [135.07, 48.48], [131.89, 43.12],
    [71.43, 51.13], [76.89, 43.24], [69.24, 41.30], [74.59, 42.87], [68.79, 38.56], [58.38, 37.95], [49.87, 40.41], [44.51, 40.18]
  ];
  const LABELS = [
    ['Россия', 'Russia', 96, 62.5, 'xl'], ['Казахстан', 'Kazakhstan', 67, 48.2, 'l'],
    ['Центральная Азия', 'Central Asia', 66, 36.2, 'm'], ['Кавказ', 'Caucasus', 45.5, 42.6, 'm']
  ];
  const W = 1200, H = 680, CLIP = [[-60, -60], [W + 60, H + 60]];
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const proj = d3.geoConicConformal().parallels([48, 66]).rotate([-82, 0]);
  const path = d3.geoPath(proj);
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs, parent) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); (parent || svg).appendChild(n); return n; };

  function build(fc) {
    svg.replaceChildren();
    const sup = fc ? fc.features.filter(f => SUPPLY.has(String(f.id).padStart(3, '0'))) : [];
    proj.clipExtent(null);
    if (sup.length) proj.fitExtent([[40, 30], [W - 30, H - 20]], { type: 'FeatureCollection', features: sup });
    else proj.fitExtent([[40, 30], [W - 30, H - 20]], { type: 'MultiPoint', coordinates: [HUB.c, ...ROUTES] });
    // обрезаем контуры по рамке: иначе Антарктида и страны за полюсом в конической проекции дают огромные пути
    proj.clipExtent(CLIP);
    const defs = el('defs', {});
    const halo = el('radialGradient', { id: 'geoHalo' }, defs);
    el('stop', { offset: '0', 'stop-color': '#014e9e', 'stop-opacity': .3 }, halo); el('stop', { offset: '1', 'stop-color': '#014e9e', 'stop-opacity': 0 }, halo);
    const gLand = el('g', { class: 'geo-land' }), gArcs = el('g', { class: 'geo-arcs' }), gDots = el('g', { class: 'geo-dots' }), gLab = el('g', { class: 'geo-labels' });
    if (fc) {
      const [[x0, y0], [x1, y1]] = CLIP;
      fc.features.forEach(f => {
        const id = String(f.id).padStart(3, '0');
        if (SUPPLY.has(id) || id === '010') return; // 010 — Антарктида
        const b = path.bounds(f);
        if (b[1][0] < x0 || b[0][0] > x1 || b[1][1] < y0 || b[0][1] > y1) return;
        el('path', { d: path(f), class: 'geo-country' }, gLand);
      });
      sup.forEach(f => el('path', { d: path(f), class: 'geo-sup-c' + (f.id === '112' || String(f.id).padStart(3, '0') === '112' ? ' is-by' : '') }, gLand));
    }
    const hub = proj(HUB.c);
    ROUTES.forEach((c, i) => {
      const p = proj(c);
      const dx = p[0] - hub[0], dy = p[1] - hub[1], len = Math.hypot(dx, dy);
      // дуга чуть выгнута вверх, как авиамаршрут; свет гаснет от завода к городу
      const cx = (hub[0] + p[0]) / 2 + dy * .12, cy = (hub[1] + p[1]) / 2 - Math.abs(dx) * .14 - len * .04;
      const lg = el('linearGradient', { id: 'geoR' + i, gradientUnits: 'userSpaceOnUse', x1: hub[0], y1: hub[1], x2: p[0], y2: p[1] }, defs);
      el('stop', { offset: '0', 'stop-color': '#013a77', 'stop-opacity': .95 }, lg); el('stop', { offset: '1', 'stop-color': '#014e9e', 'stop-opacity': .4 }, lg);
      el('path', { d: `M${hub[0]},${hub[1]} Q${cx},${cy} ${p[0]},${p[1]}`, class: 'geo-arc', stroke: `url(#geoR${i})` }, gArcs);
      el('circle', { cx: p[0], cy: p[1], r: 3.6, class: 'geo-end' }, gDots);
    });
    LABELS.forEach(([ru, en, lon, lat, size]) => {
      const p = proj([lon, lat]);
      const t = el('text', { x: p[0], y: p[1], 'text-anchor': 'middle', class: 'geo-lab geo-lab--' + size }, gLab);
      t.dataset.ru = ru; t.dataset.en = en; t.textContent = ZP.t(ru, en);
    });
    const gh = el('g', { class: 'geo-hub', transform: `translate(${hub[0]},${hub[1]})` }, gDots);
    el('circle', { r: 26, class: 'halo' }, gh); el('circle', { r: 7 }, gh);
    const ht = el('text', { x: -16, y: 30, 'text-anchor': 'end' }, gh); ht.dataset.ru = HUB.ru; ht.dataset.en = HUB.en; ht.textContent = ZP.t(HUB.ru, HUB.en);
  }
  document.addEventListener('zp:lang', () => svg.querySelectorAll('text[data-ru]').forEach(t => t.textContent = ZP.t(t.dataset.ru, t.dataset.en)));

  build(null);
  // контуры стран грузим, только когда блок близко к экрану
  const load = () => fetch(asset('vendor/countries-110m.json')).then(r => r.json()).then(topo => build(topojson.feature(topo, topo.objects.countries))).catch(() => {});
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); load(); } }, { rootMargin: '600px 0px' });
    io.observe(svg);
  } else load();
})();
