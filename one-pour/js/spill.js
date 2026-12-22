/* The Spill: photographs pour into frame, lean with your scroll speed, and open from the point you touch. */
(function () {
  const OP = window.OP || {}, RM = OP.RM, ok = !!(window.gsap && window.ScrollTrigger);
  const drops = [...document.querySelectorAll('.drop .ph')];
  if (ok && !RM) {
    drops.forEach((ph) => {
      gsap.timeline({ scrollTrigger: { trigger: ph, start: 'top 86%', once: true } })
        .to(ph, { '--m': '128%', duration: 1.05, ease: 'power3.out' }, 0)
        .to(ph, { '--e': '100%', duration: 1.25, ease: 'power3.inOut' }, 0.08);
      gsap.fromTo(ph.querySelector('img'), { yPercent: -5 }, { yPercent: 5, ease: 'none', scrollTrigger: { trigger: ph, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
  } else drops.forEach((ph) => { ph.style.setProperty('--e', '100%'); ph.style.setProperty('--m', '100%'); });

  const lb = document.querySelector('.lightbox'); if (!lb) return;
  const im = lb.querySelector('img'), cap = lb.querySelector('figcaption'); let from = null;
  const close = () => { lb.classList.remove('open'); document.documentElement.style.overflow = ''; from && from.focus(); setTimeout(() => (lb.hidden = !lb.classList.contains('open')), 820); };
  drops.forEach((ph) => ph.addEventListener('click', (e) => {
    const src = ph.querySelector('img'); from = ph;
    im.src = src.currentSrc || src.src; im.alt = src.alt; cap.textContent = src.alt;
    lb.style.setProperty('--x', e.clientX + 'px'); lb.style.setProperty('--y', e.clientY + 'px');
    lb.hidden = false; lb.getBoundingClientRect(); lb.classList.add('open'); document.documentElement.style.overflow = 'hidden'; lb.querySelector('.x').focus();
  }));
  lb.addEventListener('click', close);
  addEventListener('keydown', (e) => e.key === 'Escape' && lb.classList.contains('open') && close());
})();
