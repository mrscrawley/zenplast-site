// Покадровое видео по прокрутке: единый фильм истории (ZP.storyP) и малые ролики (облёт тары, яйца, гранула).
// Ролики крутятся, только пока видны на экране; currentTime меняем, лишь когда цель сдвинулась.
(() => {
  const ZP = window.ZP || {};
  // источники: на телефоне и узких экранах — лёгкие версии роликов
  // лёгкие версии роликов: телефон, узкий экран или медленное соединение
  const conn = navigator.connection || {};
  const slowNet = conn.saveData || /(^|-)2g|3g/.test(conn.effectiveType || '');
  const small = slowNet || matchMedia('(max-width: 820px), (max-aspect-ratio: 11/10)').matches;
  // ролики ниже первого экрана (цех, яйца) и их постеры грузятся, только когда до них долистали
  const attach = v => { if (v.dataset.poster) v.poster = v.dataset.poster; v.src = (small && v.dataset.srcM) || v.dataset.src; v.preload = v.dataset.scrub ? 'auto' : 'metadata'; if (v.dataset.scrub) { const p = v.play(); if (p) p.then(() => v.pause()).catch(() => {}); } };
  const lazyIO = 'IntersectionObserver' in window && new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { lazyIO.unobserve(e.target); attach(e.target); } }), { rootMargin: '120% 0px' });
  document.querySelectorAll('video[data-src]').forEach(v => {
    if (v.id === 'storyfilmrev') return;
    if (v.hasAttribute('data-lazy') && lazyIO) return lazyIO.observe(v);
    v.src = (small && v.dataset.srcM) || v.dataset.src; v.preload = v.closest('.story') ? 'auto' : 'metadata';
  });
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  function scrubber(video, getP, watchEl) {
    let dur = 0, cur = -1, visible = false, raf = 0;
    video.muted = true; video.playsInline = true; video.preload = 'auto';
    const onMeta = () => { dur = video.duration || 0; };
    video.addEventListener('loadedmetadata', onMeta); if (video.readyState >= 1) onMeta();
    // iOS: видео должно «проснуться», прежде чем позволит перематывать
    const wake = () => { const p = video.play(); if (p) p.then(() => video.pause()).catch(() => {}); };
    wake(); addEventListener('touchstart', wake, { once: true, passive: true });
    function tick() {
      raf = 0;
      if (!visible || !dur) return;
      const target = clamp(getP()) * (dur - .05);
      const next = cur < 0 ? target : cur + (target - cur) * (ZP.reduce ? 1 : .2);
      if (Math.abs(target - cur) > .02) {
        if (!video.seeking) { cur = Math.abs(next - target) < .02 ? target : next; video.currentTime = cur; }
        raf = requestAnimationFrame(tick); // догоняем цель и засыпаем
      }
    }
    const kick = () => { if (!raf && visible) raf = requestAnimationFrame(tick); };
    addEventListener('scroll', kick, { passive: true });
    video.addEventListener('loadedmetadata', kick); video.addEventListener('seeked', kick);
    new IntersectionObserver(es => { visible = es[0].isIntersecting; kick(); }, { rootMargin: '20% 0px' }).observe(watchEl || video);
  }
  ZP.scrubber = scrubber;

  // --- единый фильм истории: пошагово. Глава = ключевой кадр; переход между главами
  // проигрывается как обычное видео (вперёд — film.mp4, назад — film-rev.mp4), без покадровой перемотки.
  const story = document.querySelector('.story'), film = document.getElementById('storyfilm'), rev = document.getElementById('storyfilmrev');
  if (story && film) {
    const K = 7;
    // скорость перехода по номеру отрезка: IML (отрезок 4) сжат при сборке втрое — играем почти в реальном темпе
    const RATE = [2.5, 2.5, 2.5, 2.5, 1.1, 2.5, 2.5];
    let dur = 0, seg = 0, curK = 0, tgtK = 0, busy = false, gen = 0;
    [film, rev].forEach(v => { if (!v) return; v.muted = true; v.playsInline = true; const w = () => { const p = v.play(); if (p) p.then(() => v.pause()).catch(() => {}); }; w(); addEventListener('touchstart', w, { once: true, passive: true }); });
    const meta = () => { dur = film.duration || 0; seg = dur / K; };
    // обратная копия (для шага назад) грузится позже: сначала основной фильм, потом она
    let revLoaded = false;
    const loadRev = () => { if (revLoaded || !rev) return; revLoaded = true; rev.src = (small && rev.dataset.srcM) || rev.dataset.src; rev.preload = 'auto'; rev.load(); };
    film.addEventListener('canplaythrough', () => setTimeout(loadRev, 1500), { once: true });
    setTimeout(loadRev, 8000);
    film.addEventListener('loadedmetadata', meta); if (film.readyState >= 1) meta();
    const seek = (v, t) => new Promise(r => { if (Math.abs(v.currentTime - t) < .01) return r(); const done = () => { clearTimeout(to); r(); }; const to = setTimeout(done, 1500); v.addEventListener('seeked', done, { once: true }); v.currentTime = t; });
    // ждём кадр-цель, но не дольше лимита: если видео не пошло, переход завершится мгновенно
    const until = (v, test, ms) => new Promise(r => { const t0 = performance.now(); const f = () => (test() || performance.now() - t0 > ms) ? r() : requestAnimationFrame(f); requestAnimationFrame(f); });
    async function run() {
      if (busy || !seg) return; busy = true; const my = gen; story.classList.remove('at-start');
      while (tgtK !== curK && my === gen) {
        const k = tgtK;
        // дальний прыжок: встаём на соседний с целью кадр и проигрываем только последний переход
        if (Math.abs(k - curK) > 1) { const pre = k > curK ? k - 1 : k + 1; await seek(film, pre * seg); curK = pre; }
        const rate = RATE[Math.min(k, curK)] || 2.5;
        if (k > curK || !rev || rev.readyState < 2) {
          if (k < curK) { await seek(film, k * seg); curK = k; break; }
          film.playbackRate = rate; story.classList.remove('is-rev');
          film.play().catch(() => {});
          await until(film, () => { if (tgtK !== k) film.playbackRate = 4; return film.currentTime >= k * seg - .03 || film.ended; }, seg / rate * 1000 + 1500);
          film.pause(); if (my !== gen) break; await seek(film, k * seg);
        } else {
          await seek(rev, dur - curK * seg);
          story.classList.add('is-rev'); rev.playbackRate = rate; rev.play().catch(() => {});
          await until(rev, () => { if (tgtK !== k) rev.playbackRate = 4; return rev.currentTime >= dur - k * seg - .03 || rev.ended; }, seg / rate * 1000 + 1500);
          rev.pause(); if (my !== gen) break; await seek(film, k * seg); story.classList.remove('is-rev');
        }
        if (my !== gen) break;
        curK = k;
      }
      busy = false; atStart();
      if (my === gen && tgtK !== curK) run();
    }
    // мгновенный переход (меню): без проигрывания, сразу кадр главы
    ZP.filmJump = k => {
      k = Math.max(0, Math.min(K, k)); gen++; tgtK = curK = k;
      film.pause(); if (rev) rev.pause(); story.classList.remove('is-rev');
      if (seg) film.currentTime = k * seg; busy = false; atStart();
    };
    ZP.filmGo = k => { tgtK = Math.max(0, Math.min(K, k)); if (ZP.reduce && seg) { film.currentTime = tgtK * seg; curK = tgtK; return; } run(); };
    film.addEventListener('loadedmetadata', () => { if (curK && seg) film.currentTime = curK * seg; ZP.filmGo(tgtK); });
    story.classList.add('has3d', 'is-film', 'at-start');
    const atStart = () => story.classList.toggle('at-start', curK === 0 && tgtK === 0 && !busy);
  }

  // --- малые ролики: прогресс считаем по самому ролику — на телефоне секция выше и картинка в ней сверху
  document.querySelectorAll('video[data-scrub]').forEach(v => {
    const box = v.parentElement, sec = v.closest('section') || box;
    scrubber(v, () => {
      const r = box.getBoundingClientRect(), h = innerHeight;
      const p = clamp((h - r.top) / (h + r.height)); // 0 — ролик снизу за экраном, .5 — по центру, 1 — ушёл вверх
      return clamp((p - .18) / .34); // яйца ложатся к моменту, когда картинка в центре экрана
    }, sec);
  });
})();
