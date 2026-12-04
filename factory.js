// Страница «Производство»: просмотр фото в полный экран (стрелки, Esc, свайп) и появление при прокрутке.
(() => {
  const ZP = window.ZP || {};
  const links = [...document.querySelectorAll('[data-lb]')], lb = document.getElementById('lb');
  if (lb && links.length) {
    const img = lb.querySelector('img'); let i = 0;
    const show = k => { i = (k + links.length) % links.length; img.src = links[i].getAttribute('href'); };
    const open = k => { show(k); lb.hidden = false; document.documentElement.classList.add('lb-open'); ZP.lenis && ZP.lenis.stop(); };
    const close = () => { lb.hidden = true; document.documentElement.classList.remove('lb-open'); ZP.lenis && ZP.lenis.start(); };
    links.forEach((a, k) => a.addEventListener('click', e => { e.preventDefault(); open(k); }));
    lb.querySelector('.lb-x').addEventListener('click', close);
    lb.querySelector('.lb-p').addEventListener('click', () => show(i - 1));
    lb.querySelector('.lb-n').addEventListener('click', () => show(i + 1));
    lb.addEventListener('click', e => { if (e.target === lb) close(); });
    addEventListener('keydown', e => { if (lb.hidden) return; if (e.key === 'Escape') close(); if (e.key === 'ArrowLeft') show(i - 1); if (e.key === 'ArrowRight') show(i + 1); });
    let sx = null; lb.addEventListener('touchstart', e => sx = e.touches[0].clientX, { passive: true });
    lb.addEventListener('touchend', e => { if (sx === null) return; const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 40) show(i + (dx < 0 ? 1 : -1)); sx = null; });
  }
  if (window.gsap && window.ScrollTrigger && !ZP.reduce) {
    gsap.registerPlugin(ScrollTrigger);
    gsap.from('.fx-hero-img img', { scale: 1.08, duration: 1.6, ease: 'power3.out' });
    gsap.utils.toArray('.fx-grid').forEach(g => gsap.from(g.querySelectorAll('.fx-ph'), { y: 50, opacity: 0, duration: 1, ease: 'power3.out', stagger: .07, scrollTrigger: { trigger: g, start: 'top 85%' } }));
    gsap.utils.toArray('.fx-sec-head').forEach(h => gsap.from(h.children, { y: 26, opacity: 0, duration: .9, ease: 'power3.out', stagger: .08, scrollTrigger: { trigger: h, start: 'top 85%' } }));
    gsap.fromTo('.fx-site-img img', { scale: 1.12 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.fx-site', start: 'top bottom', end: 'bottom top', scrub: true } });
  }
})();
