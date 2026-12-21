/* What Rises: the cup. Hero steam, the words that leave the cup. */
(function () {
  'use strict';
  var WR = window.WR, RM = WR.RM;
  var hero = document.querySelector('.hero');

  /* The hero copy arrives the way everything here does: from below, sharpening. */
  function heroIntro() {
    var parts = hero.querySelectorAll('.hero__h span, .hero__sub, .hero__cta');
    if (RM || !window.gsap) return;
    gsap.fromTo(parts, { opacity: 0, y: 34 }, { opacity: 1, y: 0, duration: 1.5, ease: 'expo.out', stagger: 0.16, delay: 0.15, clearProps: 'transform' });
  }

  /* Live steam over the real pour. The emitter sits on the cup in the film. */
  function heroSteam() {
    if (RM || !window.WRSteam) return;
    var canvas = hero.querySelector('.hero__steam'), film = hero.querySelector('.hero__film');
    var steam = WRSteam.create(canvas, { gain: 0.62, onLost: function () { hero.classList.remove('has-steam'); } });
    if (!steam) return;
    window.__steam = steam;
    function place() {
      var h = hero.getBoundingClientRect(), f = film.getBoundingClientRect();
      // the film is 720 by 1280, fitted to cover its box and anchored to the bottom edge
      var s = Math.max(f.width / 720, f.height / 1280), dw = 720 * s, dh = 1280 * s;
      var cx = f.left - h.left + f.width / 2, cy = f.top - h.top + f.height - dh * (1 - 0.74);
      steam.setEmit(cx / h.width, 1 - cy / h.height, (dw * 0.2) / h.width);
    }
    place();
    hero.classList.add('has-steam');
    var size = { w: hero.clientWidth, h: hero.clientHeight };
    if ('ResizeObserver' in window) new ResizeObserver(function () {
      var w = hero.clientWidth, hh = hero.clientHeight;
      // a phone's address bar changes the height constantly; only a real resize rebuilds the solver
      if (w === size.w && Math.abs(hh - size.h) < 140) { place(); return; }
      size.w = w; size.h = hh; steam.resize(); place();
    }).observe(hero);
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { steam.setVisible(e[0].isIntersecting); }, { threshold: 0.02 }).observe(hero);
    var px = null, py = null;
    hero.addEventListener('pointermove', function (e) {
      var r = hero.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      if (px !== null) { var dx = x - px, dy = y - py; if (Math.abs(dx) + Math.abs(dy) > 0.0006) steam.wind(x, 1 - y, dx, -dy); }
      px = x; py = y;
    }, { passive: true });
    hero.addEventListener('pointerleave', function () { px = py = null; });
    hero.addEventListener('pointerdown', function (e) { var r = hero.getBoundingClientRect(); px = (e.clientX - r.left) / r.width; py = (e.clientY - r.top) / r.height; }, { passive: true });
  }

  /* Words leave the cup one after another and thin out as they climb. Scroll drives it. */
  function rises() {
    var sec = document.querySelector('.rises');
    if (!sec || RM || !window.gsap || !window.ScrollTrigger || !window.SplitText) return;
    sec.classList.add('is-live');
    ScrollTrigger.config({ ignoreMobileResize: true });
    var stage = sec.querySelector('.rises__stage'), words = sec.querySelectorAll('.rises__words li');
    var lead = sec.querySelector('.rises__lead'), end = sec.querySelector('.rises__end');
    var climb = function () { return -stage.clientHeight * (window.innerWidth >= 900 ? 0.5 : 0.4); };
    var tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: sec, start: 'top top', end: '+=340%', pin: stage, scrub: 0.7, anticipatePin: 1, invalidateOnRefresh: true } });
    words.forEach(function (li, i) {
      var split = SplitText.create(li, { type: 'chars', charsClass: 'chr' });
      var n = split.chars.length, dir = i % 2 ? 1 : -1, t0 = i * 1.05;
      var drift = Math.min(window.innerWidth * 0.07, 70), spread = Math.min(window.innerWidth * 0.02, 22);
      gsap.set(li, { xPercent: -50 });
      tl.fromTo(li, { y: 0, scale: 0.5, opacity: 0 }, { y: function () { return climb() * 0.5; }, scale: 1, opacity: 1, duration: 1.1, ease: 'sine.out' }, t0)
        .to(li, { y: climb, opacity: 0, duration: 1.2, ease: 'sine.in' }, t0 + 1.1)
        .fromTo(li, { x: -dir * drift * 0.4 }, { x: dir * drift, duration: 2.3, ease: 'sine.inOut' }, t0)
        .to(split.chars, { x: function (k) { return (k - (n - 1) / 2) * spread; }, duration: 1.3, ease: 'power1.in' }, t0 + 1.0);
    });
    var total = (words.length - 1) * 1.05 + 2.3;
    tl.to(lead, { opacity: 0, duration: 0.8 }, total - 1.0)
      .fromTo(end, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 1.0, ease: 'sine.out' }, total - 0.5)
      .to({}, { duration: 0.6 });
  }

  function start() { heroIntro(); rises(); if (window.ScrollTrigger) ScrollTrigger.refresh(); }
  heroSteam();
  if (window.__ready) start(); else document.addEventListener('wr:ready', start, { once: true });
})();
