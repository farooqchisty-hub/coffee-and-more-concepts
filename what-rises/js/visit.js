/* What Rises: visit. The mist parts and the sign catches. */
(function () {
  'use strict';
  var WR = window.WR;
  if (WR.RM || !window.gsap) return;
  var on = document.querySelector('.glow__on'), mist = document.querySelectorAll('.glow__mist i'), copy = document.querySelectorAll('.glow__copy > *');
  if (!on) return;
  gsap.set(copy, { opacity: 0, y: 30 });
  var tl = gsap.timeline({ delay: 0.25 });
  tl.to(mist[0], { xPercent: -34, opacity: 0.12, duration: 3, ease: 'power2.out' }, 0)
    .to(mist[1], { xPercent: 34, opacity: 0.12, duration: 3, ease: 'power2.out' }, 0)
    .to(mist[2], { yPercent: 26, opacity: 0.18, duration: 3.4, ease: 'power2.out' }, 0)
    .to(on, { opacity: 0.75, duration: 0.07 }, 0.7).to(on, { opacity: 0.1, duration: 0.09 }).to(on, { opacity: 0.9, duration: 0.06 }).to(on, { opacity: 0.35, duration: 0.14 }).to(on, { opacity: 1, duration: 0.6, ease: 'power2.out' })
    .to(copy, { opacity: 1, y: 0, duration: 1.4, ease: 'expo.out', stagger: 0.14, clearProps: 'transform' }, 1.0);
})();
