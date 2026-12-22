/* One Pour: shared behaviour. One rule for all motion on this site: it pours.
   Things arrive from above and settle; the stream reacts to how fast you scroll. */
(function () {
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGsap = !!(window.gsap && window.ScrollTrigger);
  if (hasGsap) gsap.registerPlugin(ScrollTrigger);
  const OP = (window.OP = { RM, lenis: null });

  /* smooth scroll (off for reduced motion) */
  if (!RM && hasGsap && window.Lenis) {
    const lenis = new Lenis({ lerp: 0.11 });
    OP.lenis = window.__lenis = lenis;
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  /* nav */
  const nav = document.querySelector('.nav');
  const tog = document.querySelector('.nav-t');
  if (nav && tog) {
    const set = (open) => {
      nav.classList.toggle('open', open);
      tog.setAttribute('aria-expanded', open);
      tog.textContent = open ? 'Close' : 'Menu';
      if (OP.lenis) open ? OP.lenis.stop() : OP.lenis.start();
    };
    tog.addEventListener('click', () => set(!nav.classList.contains('open')));
    addEventListener('keydown', (e) => e.key === 'Escape' && set(false));
  }

  /* settle-in reveals */
  const ins = document.querySelectorAll('[data-in]');
  if (RM || !('IntersectionObserver' in window)) ins.forEach((el) => el.classList.add('on'));
  else {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
    // anything on the first screen settles at once; the rest waits until it is scrolled to
    ins.forEach((el) => (el.getBoundingClientRect().top < innerHeight ? requestAnimationFrame(() => el.classList.add('on')) : io.observe(el)));
    setTimeout(() => ins.forEach((el) => el.getBoundingClientRect().top < innerHeight && el.classList.add('on')), 600);
  }

  /* headlines pour in line by line */
  const pours = document.querySelectorAll('[data-pour]');
  const show = () => pours.forEach((el) => (el.style.visibility = 'visible'));
  if (RM || !hasGsap || !window.SplitText) show();
  else {
    gsap.registerPlugin(SplitText);
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => {
      pours.forEach((el) => {
        el.style.visibility = 'visible';
        SplitText.create(el, {
          type: 'lines', mask: 'lines', linesClass: 'ln', autoSplit: true,
          onSplit: (s) => gsap.from(s.lines, { yPercent: -150, duration: 1.15, ease: 'expo.out', stagger: 0.09, delay: +el.dataset.pour || 0, scrollTrigger: { trigger: el, start: 'top 90%', once: true } })
        });
      });
    });
    setTimeout(show, 2500);
  }

  /* videos play only while on screen */
  const vids = document.querySelectorAll('video[data-auto]');
  if (vids.length && 'IntersectionObserver' in window) {
    const vo = new IntersectionObserver((es) => es.forEach((e) => {
      const v = e.target;
      if (e.isIntersecting && !RM) { const p = v.play(); p && p.catch(() => {}); } else v.pause();
    }), { threshold: 0.25 });
    vids.forEach((v) => vo.observe(v));
  }

  /* things left on the counter drift a little slower than the page, so the counter has depth */
  if (!RM && hasGsap) document.querySelectorAll('[data-drift]').forEach((el) => {
    gsap.fromTo(el, { y: 60 * +el.dataset.drift }, { y: -60 * +el.dataset.drift, ease: 'none', scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
  });

  /* open or closed right now, worked out from the listed hours in Hyderabad time */
  const OPEN = { banjara: [7 * 60, 27 * 60, '3 am', '7 am'], hitech: [10 * 60 + 30, 23 * 60, '11 pm', '10:30 am'] };
  try {
    const p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date());
    const now = (+p.find((x) => x.type === 'hour').value % 24) * 60 + +p.find((x) => x.type === 'minute').value;
    document.querySelectorAll('[data-open]').forEach((el) => {
      const o = OPEN[el.dataset.open]; if (!o) return;
      const open = (now >= o[0] && now < o[1]) || now + 1440 < o[1];
      el.textContent = open ? 'Open now by its listed hours, until ' + o[2] : 'Closed now by its listed hours, opens ' + o[3];
      el.classList.toggle('shut', !open);
    });
  } catch (e) {}

  /* footer facts, from the one data file */
  const C = window.CNM;
  if (C) document.querySelectorAll('[data-house]').forEach((el) => {
    const h = C.houses.find((x) => x.id === el.dataset.house); if (!h) return;
    const f = el.dataset.f;
    if (f === 'hours') el.textContent = h.hours;
    if (f === 'note') el.textContent = h.hoursNote;
  });
})();
