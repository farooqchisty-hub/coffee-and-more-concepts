/* What Rises: the story. The sign switches on when you reach it; the plates drift at their own speeds. */
(function () {
  'use strict';
  var WR = window.WR, RM = WR.RM;
  // the big hours are set by hand for the type; make sure they still match the data
  var late = document.getElementById('lateHours');
  if (late && window.CNM && CNM.houses[0].hours.indexOf('7 am to 3 am') !== 0) console.error('Story hours are stale: ' + CNM.houses[0].hours);
  if (RM || !window.gsap) return;

  var lit = document.getElementById('lit');
  if (lit && 'IntersectionObserver' in window) {
    var on = lit.querySelector('.lit__on');
    new IntersectionObserver(function (e, io) {
      if (!e[0].isIntersecting) return; io.disconnect();
      // a tube sign does not fade in; it catches
      gsap.timeline({ delay: 0.35 }).to(on, { opacity: 0.75, duration: 0.07 }).to(on, { opacity: 0.1, duration: 0.09 }).to(on, { opacity: 0.9, duration: 0.06 }).to(on, { opacity: 0.35, duration: 0.14 }).to(on, { opacity: 1, duration: 0.5, ease: 'power2.out' });
    }, { threshold: 0.55 }).observe(lit);
  }

  function pile() {
    if (!window.ScrollTrigger) return;
    var box = document.querySelector('.pile'); if (!box) return;
    var speeds = [6, -5, 9, -8];
    box.querySelectorAll('.cond').forEach(function (c, i) {
      gsap.fromTo(c, { yPercent: speeds[i] }, { yPercent: -speeds[i], ease: 'none', scrollTrigger: { trigger: box, start: 'top bottom', end: 'bottom top', scrub: 0.6 } });
    });
  }
  if (window.__ready) pile(); else document.addEventListener('wr:ready', pile, { once: true });
})();
