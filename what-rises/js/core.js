/* What Rises: shared behaviour.
   1. facts are bound from window.CNM (the HTML carries the same text as a no-script fallback)
   2. smooth scroll
   3. photographs condense out of a blurred twin
   4. headings rise from under a mask, once */
(function () {
  'use strict';
  var RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var WR = window.WR = { RM: RM, lenis: null };
  var has = { gsap: !!window.gsap, st: !!window.ScrollTrigger, split: !!window.SplitText, lenis: !!window.Lenis };
  if (has.gsap && has.st) gsap.registerPlugin(ScrollTrigger);
  if (has.gsap && has.split) gsap.registerPlugin(SplitText);

  /* ---------- 1. facts ---------- */
  function get(path) { return path.split('.').reduce(function (o, k) { return o == null ? o : o[k]; }, window.CNM); }
  function norm(s) { return String(s).replace(/\s+/g, ' ').trim(); }
  WR.price = function (house, name) {
    var cats = (window.CNM && CNM.menu[house]) || [];
    for (var i = 0; i < cats.length; i++) for (var j = 0; j < cats[i].items.length; j++) if (cats[i].items[j][0] === name) return cats[i].items[j][1];
    return null;
  };
  function bindFacts() {
    if (!window.CNM) { console.error('What Rises: shared data did not load.'); return; }
    document.querySelectorAll('[data-cnm]').forEach(function (el) {
      var v = get(el.dataset.cnm);
      if (v == null) { console.error('No such fact: ' + el.dataset.cnm); return; }
      var lines = Array.isArray(v) ? v : [v];
      if (norm(el.textContent) !== norm(lines.join(' '))) console.error('Fallback text is stale for ' + el.dataset.cnm + ': "' + norm(el.textContent) + '"');
      el.textContent = '';
      lines.forEach(function (line, i) { if (i) el.appendChild(document.createElement('br')); el.appendChild(document.createTextNode(i < lines.length - 1 ? line + ' ' : line)); });
    });
    document.querySelectorAll('[data-cnm-href]').forEach(function (el) {
      var v = get(el.dataset.cnmHref);
      if (v == null) { console.error('No such link: ' + el.dataset.cnmHref); return; }
      var href = el.hasAttribute('data-tel') ? 'tel:' + v : v;
      if (el.getAttribute('href') !== href) console.error('Fallback link is stale for ' + el.dataset.cnmHref);
      el.setAttribute('href', href);
    });
    document.querySelectorAll('[data-item]').forEach(function (li) {
      var house = li.closest('[data-house]');
      var p = li.querySelector('.p');
      var price = house ? WR.price(house.dataset.house, li.dataset.item) : null;
      if (price == null) { console.error('Not on the listing: ' + li.dataset.item); return; }
      if (norm(p.textContent) !== String(price)) console.error('Fallback price is stale for ' + li.dataset.item);
      p.textContent = price;
    });
  }

  /* ---------- 2. smooth scroll ---------- */
  function startScroll() {
    if (RM || !has.lenis || !has.gsap || !has.st) return;
    var lenis = new Lenis({ anchors: true });
    WR.lenis = window.__lenis = lenis;
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
  }

  /* ---------- 3. condensation ---------- */
  function clearFig(fig) {
    var el = fig.querySelector('.cond__img');
    var go = function () { fig.classList.add('is-clear'); };
    if (!el || el.tagName !== 'IMG') return go();
    if (el.complete && el.naturalWidth) return el.decode ? el.decode().then(go, go) : go();
    el.addEventListener('load', go, { once: true });
    el.addEventListener('error', go, { once: true });
  }
  WR.clearFig = clearFig;
  function watchConds(scope) {
    var figs = (scope || document).querySelectorAll('.cond:not(.is-clear):not([data-manual])');
    if (RM || !('IntersectionObserver' in window)) { figs.forEach(function (f) { f.classList.add('is-clear'); }); return; }
    var canHover = window.matchMedia('(hover: hover)').matches;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); clearFig(e.target); } });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.18 });
    figs.forEach(function (f) {
      var holder = f.hasAttribute('data-hold') && canHover ? f.closest('a') : null;
      if (!holder) return io.observe(f);
      // a fogged teaser: it clears only while you are on it
      var on = function () { clearFig(f); }, off = function () { f.classList.remove('is-clear'); };
      holder.addEventListener('pointerenter', on); holder.addEventListener('focus', on);
      holder.addEventListener('pointerleave', off); holder.addEventListener('blur', off);
    });
  }
  WR.watchConds = watchConds;

  /* ---------- 4. rise ---------- */
  function watchRise() {
    var fades = document.querySelectorAll('[data-fade]');
    var rises = document.querySelectorAll('[data-rise]');
    if (RM || !('IntersectionObserver' in window)) { fades.forEach(function (f) { f.classList.add('is-in'); }); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        if (e.target._rise) e.target._rise(); else e.target.classList.add('is-in');
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.2 });
    fades.forEach(function (f) { io.observe(f); });
    if (!has.gsap || !has.split) { rises.forEach(function (el) { el.classList.add('is-set', 'is-up'); }); return; }
    rises.forEach(function (el) {
      var split = SplitText.create(el, { type: 'lines', mask: 'lines', linesClass: 'ln' });
      gsap.set(split.lines, { yPercent: 115 });
      el.classList.add('is-set');
      el._rise = function () {
        el.classList.add('is-up');
        gsap.to(split.lines, { yPercent: 0, duration: 1.35, ease: 'expo.out', stagger: 0.1, delay: parseFloat(el.dataset.rise) || 0, onComplete: function () { split.revert(); } });
      };
      io.observe(el);
    });
  }

  /* ---------- film plays only while it is on screen ---------- */
  function watchFilm() {
    var vids = document.querySelectorAll('video[data-inview]');
    if (!vids.length) return;
    if (RM || !('IntersectionObserver' in window)) { vids.forEach(function (v) { v.removeAttribute('autoplay'); v.pause(); }); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var v = e.target; v._on = e.isIntersecting;
        if (v._on && !document.hidden) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } else v.pause();
      });
    }, { threshold: 0.1 });
    vids.forEach(function (v) { io.observe(v); });
    document.addEventListener('visibilitychange', function () {
      vids.forEach(function (v) { if (document.hidden) v.pause(); else if (v._on) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } });
    });
  }

  /* ---------- the world behind the glass drifts as you move down the page ---------- */
  function driftWorld() {
    if (RM || !has.gsap || !has.st) return;
    var lamps = document.querySelector('.world__lamps'), glass = document.querySelector('.world__glass');
    if (!lamps) return;
    gsap.to(lamps, { yPercent: -5, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: 1.2 } });
    gsap.to(glass, { yPercent: -6, xPercent: -1.5, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: 0.8 } });
  }

  function boot() {
    bindFacts();
    startScroll();
    driftWorld();
    watchConds();
    watchFilm();
    var fontsReady = (document.fonts && document.fonts.ready) || Promise.resolve();
    var done = false;
    var go = function () {
      if (done) return; done = true;
      watchRise();
      window.__ready = true;
      document.dispatchEvent(new CustomEvent('wr:ready'));
      if (has.st) ScrollTrigger.refresh();
    };
    fontsReady.then(go, go);
    setTimeout(go, 1800);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
