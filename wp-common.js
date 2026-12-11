// Общее для всех страниц: язык, шрифт из лаборатории, облегчённый режим, меню, прокрутка, словарь каталога
(() => {
  const ZP = window.ZP = {};
  // адреса WordPress (functions.php → window.ZP_CFG)
  const CFG = window.ZP_CFG || {};
  ZP.home = CFG.home || './';
  ZP.asset = p => (CFG.assets || '') + p;
  ZP.productUrl = slug => ZP.home + 'products/' + encodeURIComponent(slug) + '/';
  const root = document.documentElement;
  const qs = new URLSearchParams(location.search);
  const store = {
    get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} }
  };

  // --- облегчённый режим для слабых устройств (п.18)
  const nav = navigator, conn = nav.connection || {};
  const touch = matchMedia('(pointer: coarse)').matches;
  ZP.reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  ZP.lite = ZP.reduce || conn.saveData === true || /2g/.test(conn.effectiveType || '') ||
    (nav.deviceMemory && nav.deviceMemory <= 2) || qs.has('lite');
  if (ZP.lite) {
    root.classList.add('is-lite');
    document.querySelectorAll('video.lp-video').forEach(v => { v.removeAttribute('autoplay'); v.pause(); v.preload = 'none'; });
  }

  // --- шрифт из лаборатории (п.14): ?font=a|b|c|d, запоминается
  const fonts = { a: 'Manrope', b: 'Inter Tight', c: 'Onest', d: 'Unbounded' };
  let font = qs.get('font'); if (font && fonts[font]) store.set('zp-font', font); else font = store.get('zp-font');
  if (font === 'b') font = null;
  if (font && fonts[font]) root.dataset.font = font;

  // --- язык (п.15): ru по умолчанию, ?lang=en или кнопка, выбор запоминается
  const dict = {
    // ключи характеристик
    'Размер паллеты, мм': 'Pallet size, mm', 'На паллете, шт': 'Per pallet, pcs', 'В коробке, шт': 'Per box, pcs',
    'Объём': 'Volume', 'Материал': 'Material', 'Вес': 'Weight', 'Вес, кг': 'Weight, kg', 'Размеры, мм': 'Dimensions, mm',
    'Диаметр, мм': 'Diameter, mm', 'Ширина': 'Width', 'Толщина': 'Thickness',
    // значения
    'по желанию заказчика': 'on request', 'По желанию заказчика': 'on request', 'ПЭТ': 'PET',
    'PP, полипропилен': 'PP, polypropylene', 'PS, полистирол': 'PS, polystyrene', 'PP, полипропилен, PE': 'PP, polypropylene, PE'
  };
  const words = [['Стаканчик', 'Cup'], ['Стакан', 'Cup'], ['Крышка', 'Lid'], ['Лоток', 'Tray'], ['Ящик', 'Crate'], ['Контейнер', 'Container'],
    ['Плёнка', 'Film'], ['Упаковка мелкоштучная под яйцо перепелиное', 'Small pack for quail eggs'], ['овальный', 'oval'], ['прозрачный', 'clear'],
    ['белый', 'white'], ['джамбо', 'jumbo'], ['двухсекционный', 'two-compartment'], ['молочный', 'dairy'], ['колбасный', 'sausage'],
    ['сырково-творожный', 'curd'], ['Лоток хлебный с боковой стенкой', 'bread tray with side wall'], ['овощной', 'vegetable'], ['ягодный', 'berry'],
    ['исполнения', 'versions'], ['грибок', 'mushroom cap'], ['мл', 'ml'], ['г', 'g'], ['мм', 'mm'], ['мкм', 'µm'], ['кг', 'kg'], ['ПЭТ', 'PET'], ['ПП', 'PP'], ['Айран', 'ayran'], ['Экспонента', 'Exponenta'], ['Мираторг', 'Miratorg']];
  ZP.lang = ['ru', 'be', 'en'].includes(qs.get('lang')) ? qs.get('lang') : (store.get('zp-lang') || 'ru');
  // беларуская: слоўнік data/be.js, ключ — рускі тэкст (непарыўныя прабелы нармалізуюцца)
  const norm = s => String(s).replace(/&shy;|\u00ad/g, '').replace(/&nbsp;|\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
  const BE = {}; for (const [k, v] of Object.entries(window.ZP_BE || {})) BE[norm(k)] = v;
  const be = s => { const v = BE[norm(s)]; return v === undefined ? s : v; };
  ZP.be = be;
  ZP.t = (ru, en) => ZP.lang === 'en' ? en : ZP.lang === 'be' ? be(ru) : ru;
  ZP.tr = s => {
    if (!s || ZP.lang === 'ru') return s;
    if (ZP.lang === 'be') {
      const d = window.ZP_BE_DICT || {}; if (d[s]) return d[s];
      if (BE[norm(s)] !== undefined) return BE[norm(s)];
      let o = s; for (const [a, b] of (window.ZP_BE_WORDS || [])) o = o.split(a).join(b);
      return o;
    }
    if (dict[s]) return dict[s];
    let out = s.replace('Лоток хлебный с боковой стенкой', 'bread tray with side wall');
    for (const [a, b] of words) out = out.replace(new RegExp('(^|[^А-Яа-яЁё])' + a + '(?=$|[^А-Яа-яЁё])', 'g'), '$1' + b);
    out = out.replace(/№/g, 'No.')
      .replace(/[фФ]\s?(\d{2,3})/g, 'Ø$1').replace(/(\d{2,3})\s?[фФ]/g, 'Ø$1')
      .replace(/(\d)\s?[хx×*]\s?(?=\d)/g, '$1×').replace(/(\d),(\d)/g, '$1.$2').replace(/грибок/gi, 'mushroom cap');
    // артикулы и остатки кириллицы — латиницей (КЛ-1 → KL-1, ЛС-8 → LS-8, ТС/PР → TS/PP)
    const T = { А:'A',Б:'B',В:'V',Г:'G',Д:'D',Е:'E',Ё:'E',Ж:'Zh',З:'Z',И:'I',Й:'Y',К:'K',Л:'L',М:'M',Н:'N',О:'O',П:'P',Р:'R',С:'S',Т:'T',У:'U',Ф:'F',Х:'Kh',Ц:'Ts',Ч:'Ch',Ш:'Sh',Щ:'Shch',Ы:'Y',Э:'E',Ю:'Yu',Я:'Ya',Ь:'',Ъ:'' };
    out = out.replace(/ТС\//g, 'TS/').replace(/\/PР\//g, '/PP/');
    return out.replace(/[А-ЯЁЬЪ]/g, ch => T[ch] ?? ch).replace(/[а-яё]/g, ch => { const u = T[ch.toUpperCase()]; return u === undefined ? ch : u.toLowerCase(); });
  };
  const nodes = [...document.querySelectorAll('[data-en]')];
  nodes.forEach(n => n.dataset.ru = n.innerHTML);
  // атрибуты (alt, aria-label, title) и заголовок вкладки — тоже на английском
  const ATTR = { 'Зен Пласт':'Zen Plast','Зен Пласт, на главную':'Zen Plast, home','Разделы':'Sections','Меню':'Menu','Быстрые действия':'Quick actions','От гранулы до упаковки':'From granule to packaging','Главы':'Chapters','Производство':'Production','Цех Зен Пласт':'Zen Plast factory floor','Тара наших клиентов':"Our clients' packaging",'Контейнер Sveza «Фета нежная»':'Sveza feta container','Контейнеры «Карат»':'Karat containers','Стакан «Антарктик криль»':'Antarctic Krill cup','Контейнеры для сыра фета':'Feta cheese containers','Контейнеры для плавленого сыра':'Processed cheese containers','Стаканы для продукции из криля':'Cups for krill products','Каталог':'Catalogue','Упаковка для яиц':'Egg packaging','Качество':'Quality','Партнёры':'Partners','Савушкин':'Savushkin','Санта Бремор':'Santa Bremor','Карат':'Karat','Экспонента':'Exponenta','Серволюкс':'Servolux','Джинн':'Dzhinn','Агрокомбинат Дзержинский':'Dzerzhinsky Agro Plant','1М Молочный':'1M Dairy','Солигорская птицефабрика':'Soligorsk Poultry Farm','Мираторг':'Miratorg','Концерн Протэк':'Protek Concern','Брестское мороженое':'Brest Ice Cream','Несвижский завод детского питания':'Nesvizh Baby Food Plant','Упаксервис':'Upakservis','Островецкая индейка':'Ostrovets Turkey','Берестейский пекарь':'Beresteysky Pekar','Милкавита':'Milkavita','География поставок':'Delivery geography','Страны поставок':'Supply countries','Карта поставок: Беларусь, Россия и страны СНГ':'Delivery map: Belarus, Russia and the CIS','Вакансии':'Careers','Обсудим вашу упаковку':"Let's talk about your packaging",'Навигация':'Breadcrumbs','Фото':'Photo' };
  const attrEls = [...document.querySelectorAll('[alt],[aria-label],[title]')].filter(e => ['alt','aria-label','title'].some(a => /[А-Яа-яЁё]/.test(e.getAttribute(a) || '')));
  attrEls.forEach(e => ['alt','aria-label','title'].forEach(a => { const v = e.getAttribute(a); if (v && /[А-Яа-яЁё]/.test(v)) e.dataset['ru' + a.replace('-', '')] = v; }));
  const docTitle = document.title;
  ZP.applyLang = () => {
    root.lang = ZP.lang;
    nodes.forEach(n => n.innerHTML = ZP.lang === 'en' ? n.dataset.en : ZP.lang === 'be' ? (n.dataset.be !== undefined ? n.dataset.be : be(n.dataset.ru)) : n.dataset.ru);
    attrEls.forEach(e => ['alt','aria-label','title'].forEach(a => { const ru = e.dataset['ru' + a.replace('-', '')]; if (ru) e.setAttribute(a, ZP.lang === 'en' ? (ATTR[ru] || ZP.tr(ru)) : ZP.lang === 'be' ? be(ru) : ru); }));
    if (docTitle.startsWith('Зен Пласт —')) document.title = ZP.lang === 'en' ? 'Zen Plast — polymer packaging manufacturer' : ZP.lang === 'be' ? 'Зэн Пласт — вытворца палімернай тары і ўпакоўкі' : docTitle;
    document.querySelectorAll('[data-lang]').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === ZP.lang));
    document.dispatchEvent(new CustomEvent('zp:lang'));
  };
  document.querySelectorAll('[data-lang]').forEach(b => b.addEventListener('click', () => {
    ZP.lang = b.dataset.lang; store.set('zp-lang', ZP.lang); ZP.applyLang(); closeMenu();
  }));
  ZP.applyLang();

  // --- cookie: «Принять» / «Отклонить» рядом (Закон РБ № 99-З, позиция НЦЗПД); Метрика — только после «Принять»
  const ck = document.getElementById('ck-bar');
  const loadYm = () => {
    const id = +CFG.ym; if (!id || window.ym) return;
    window.ym = function () { (window.ym.a = window.ym.a || []).push(arguments); }; window.ym.l = +new Date();
    const t = document.createElement('script'); t.async = true; t.src = 'https://mc.yandex.ru/metrika/tag.js'; document.head.appendChild(t);
    window.ym(id, 'init', { clickmap: true, trackLinks: true, accurateTrackBounce: true });
  };
  ZP.consent = store.get('zp-cookie');
  if (ZP.consent === 'all') loadYm();
  else if (!ZP.consent && ck) ck.hidden = false;
  if (ck) ck.querySelectorAll('[data-ck]').forEach(b => b.addEventListener('click', () => {
    ZP.consent = b.dataset.ck; store.set('zp-cookie', ZP.consent); ck.hidden = true;
    if (ZP.consent === 'all') loadYm();
  }));
  // отзыв согласия: стереть выбор и cookie Метрики, показать баннер заново
  document.querySelectorAll('[data-cookie-reset]').forEach(b => b.addEventListener('click', () => {
    const had = ZP.consent === 'all';
    try { localStorage.removeItem('zp-cookie'); } catch (e) {}
    ZP.consent = null;
    if (had) {
      const host = location.hostname.replace(/^www\./, '');
      document.cookie.split(';').map(c => c.split('=')[0].trim()).filter(n => /^_ym/.test(n))
        .forEach(n => ['', host, '.' + host].forEach(d => { document.cookie = n + '=;max-age=0;path=/' + (d ? ';domain=' + d : ''); }));
      location.reload(); return;
    }
    if (ck) { ck.hidden = false; const f = ck.querySelector('[data-ck]'); if (f) f.focus(); }
  }));

  // --- шапка со стеклом
  const hdr = document.getElementById('hdr');
  const onScroll = () => hdr && hdr.classList.toggle('is-glass', window.scrollY > 40 || document.body.classList.contains('page-product'));
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  // --- мобильное меню (п.16)
  const burger = document.querySelector('.burger'), menu = document.getElementById('mmenu');
  ZP.closeMenu = () => closeMenu();
  function closeMenu() { if (!menu) return; menu.hidden = true; burger.setAttribute('aria-expanded', 'false'); root.classList.remove('menu-open'); }
  if (burger && menu) {
    burger.addEventListener('click', () => {
      const open = menu.hidden; menu.hidden = !open; burger.setAttribute('aria-expanded', String(open)); root.classList.toggle('menu-open', open);
    });
    menu.querySelectorAll('a').forEach(a => a.addEventListener('click', closeMenu));
    addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });
  }

  // --- плавная прокрутка
  ZP.lenis = null;
  if (!ZP.lite && window.Lenis) {
    ZP.lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
    if (window.gsap && window.ScrollTrigger) {
      ZP.lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(t => ZP.lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
    } else { const raf = t => { ZP.lenis.raf(t); requestAnimationFrame(raf); }; requestAnimationFrame(raf); }
  }
  // плавная прокрутка, которая работает и на телефоне (анимированный scrollTo у Lenis на тач-устройствах игнорируется)
  let scrollTw = null;
  ZP.scrollTo = (y, o = {}) => {
    y = Math.max(0, Math.min(y, document.documentElement.scrollHeight - innerHeight));
    const set = v => ZP.lenis ? ZP.lenis.scrollTo(v, { immediate: true, force: true }) : scrollTo(0, v);
    if (scrollTw) scrollTw.kill();
    if (o.immediate || ZP.reduce || !window.gsap) { set(y); return; }
    const s = { v: scrollY };
    scrollTw = gsap.to(s, { v: y, duration: o.duration ?? Math.min(1.4, .6 + Math.abs(y - scrollY) / 4000), ease: o.ease || 'power3.inOut', onUpdate: () => set(s.v) });
  };
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]'); if (!a) return;
    const id = a.getAttribute('href'); const el = id.length > 1 && document.querySelector(id); if (!el) return;
    e.preventDefault();
    ZP.scrollTo(el.getBoundingClientRect().top + scrollY + (id === '#top' ? 0 : -70));
  });

  // --- каталог: поиск позиции
  ZP.find = slug => {
    for (const g of window.CATALOG || []) for (const s of g.subs) for (const it of s.items) if (it.slug === slug) return { g, s, it };
    return null;
  };
  // значки свойств изделия (из таблицы продукции): холодное, горячее, PP 5, IML
  const IC = {
    cold: ['Для холодного', 'For cold products', '<path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9"/><path d="M9.5 4.5 12 7l2.5-2.5M9.5 19.5 12 17l2.5 2.5"/>'],
    hot: ['Для горячего', 'For hot products', '<path d="M8 20c-2-2.5 1.5-4 0-7.5M12 20c-2-2.5 1.5-4 0-7.5M16 20c-2-2.5 1.5-4 0-7.5"/><path d="M5 9.5h14"/>'],
    pp5: ['PP 5 — перерабатывается', 'PP 5, recyclable', '<path d="M9.2 5.2 12 3.5l2.8 1.7M17.6 9.4l1.6 2.9-1.4 2.6M6.4 9.4l-1.6 2.9 1.4 2.6M8.5 19.5h7"/><text x="12" y="15.2" text-anchor="middle" font-size="7" font-family="inherit" stroke="none" fill="currentColor" font-weight="600">5</text>'],
    iml: ['IML-этикетка', 'IML label', '<path d="M4 7.5 12 4l8 3.5v9L12 20l-8-3.5z"/><path d="M8 10.5h8M8 13.5h5"/>']
  };
  ZP.iconSvg = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${IC[k][2]}</svg>`;
  ZP.iconLabel = k => ZP.t(IC[k][0], IC[k][1]);
  ZP.iconKeys = list => (list || []).filter(k => IC[k]);
  ZP.esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
})();
