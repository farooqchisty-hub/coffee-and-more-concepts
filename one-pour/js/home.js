/* Home, version 1.5. Everything you can touch says so first: each interactive thing carries the same small brass cue,
   shows once what it does, and the cue goes away when you have used it. */
(function () {
  const OP = window.OP || {}, RM = OP.RM;
  const ok = !!(window.gsap && window.ScrollTrigger);
  const fine = matchMedia('(pointer:fine)').matches, wide = () => innerWidth > 900;
  const seen = (el, fn, th) => { if (!el) return; if (!('IntersectionObserver' in window)) return fn(); const io = new IntersectionObserver((es) => { if (es[0].isIntersecting) { io.disconnect(); fn(); } }, { threshold: th || 0.5 }); io.observe(el); };
  const go = (y) => scrollTo({ top: y, behavior: RM ? 'auto' : 'smooth' });

  /* the film: 145 real frames from the shop's bar, scrubbed by scroll. Frames are fetched only once the page is idle. */
  const film = document.querySelector('.s-film');
  if (film && ok && !RM) {
    const c = film.querySelector('canvas'), x = c.getContext('2d');
    const small = innerWidth <= 420 || !!(navigator.connection && navigator.connection.saveData), dir = '../media/' + (small ? 'seq-s' : 'seq') + '/', N = 145;
    c.width = small ? 432 : 720; c.height = small ? 768 : 1280;
    const imgs = new Array(N), tEl = film.querySelector('[data-t]'), cue = film.querySelector('[data-film-cue]');
    const beats = [...film.querySelectorAll('.fbeat')].map((el) => ({ el, a: +el.dataset.a, b: +el.dataset.b }));
    const reel = [...film.querySelectorAll('.freel li')];
    let loaded = 0, want = 0, shown = -1, settled = false, state = -2;
    const paint = () => {
      let i = want; while (i > 0 && !imgs[i]) i--;          // nearest frame already here
      if (!imgs[i] || i === shown) return;
      x.drawImage(imgs[i], 0, 0, c.width, c.height); shown = i;
    };
    const clock = () => {
      if (loaded < N && !settled) tEl.textContent = 'Loading film ' + Math.round((loaded / N) * 100) + '%';
      else { const s = want / 8; tEl.textContent = '00:' + (s < 10 ? '0' : '') + s.toFixed(1) + ' / 00:18.0'; }
    };
    const load = (i) => new Promise((res) => {
      if (imgs[i]) return res();
      const im = new Image(); im.decoding = 'async';
      im.onload = () => { imgs[i] = im; loaded++; if (i <= want) paint(); res(); };
      im.onerror = res; im.src = dir + String(i).padStart(3, '0') + '.webp';
    });
    const fetchAll = async () => {                           // coarse pass first, then fill in
      const order = [];
      for (let i = 0; i < N; i += 8) order.push(i);
      for (let i = 0; i < N; i++) if (i % 8) order.push(i);
      for (let k = 0; k < order.length; k += 6) { await Promise.all(order.slice(k, k + 6).map(load)); clock(); }
      const missed = order.filter((i) => !imgs[i]);            // one more try for any frame the host dropped
      for (let k = 0; k < missed.length; k += 3) await Promise.all(missed.slice(k, k + 3).map(load));
      settled = true; clock();
    };
    load(0);
    const idle = window.requestIdleCallback || ((f) => setTimeout(f, 600));
    if (document.readyState === 'complete') idle(fetchAll); else addEventListener('load', () => idle(fetchAll));
    const st = ScrollTrigger.create({
      trigger: film, start: 'top top', end: () => '+=' + innerHeight * 3, pin: true, scrub: 0.35, anticipatePin: 1,
      onUpdate: (self) => {
        const p = self.progress; want = Math.round(p * (N - 1)); paint(); clock();
        let cur = -1; beats.forEach((b, i) => { if (p >= b.a && p < b.b) cur = i; });
        const key = cur * 100 + beats.filter((b) => p >= b.b).length;
        if (key !== state) { state = key; beats.forEach((b, i) => { b.el.classList.toggle('on', i === cur); if (reel[i]) { reel[i].classList.toggle('on', i === cur); reel[i].classList.toggle('done', p >= b.b); } }); }
        if (cue && p > 0.12) cue.classList.add('done');
      }
    });
    film.querySelectorAll('[data-step]').forEach((b) => b.addEventListener('click', () => {
      const s = beats[+b.dataset.step]; if (!s) return;
      if (cue) cue.classList.add('done');
      go(st.start + (st.end - st.start) * Math.min(0.995, s.a + (Math.min(1, s.b) - s.a) * 0.45));
    }));
    clock();
  }

  /* four short films in brass medallions. One plays at a time: the one nearest the middle of the screen, or the one under your hand. */
  const meds = [...document.querySelectorAll('[data-med]')].map((el) => ({ el, v: el.querySelector('video'), r: 0 }));
  if (meds.length) {
    const cue = document.querySelector('[data-med-cue]');
    let pick = null, held = null;
    const play = (m) => {
      meds.forEach((o) => { const on = o === m; o.el.classList.toggle('playing', on); if (on) { const p = o.v.play(); p && p.catch(() => {}); } else o.v.pause(); });
    };
    const settle = () => { if (RM) return; play(held || pick); };
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((es) => {
        es.forEach((e) => { const m = meds.find((o) => o.el === e.target); m.r = e.isIntersecting ? e.intersectionRatio : 0; });
        pick = meds.reduce((a, b) => (b.r > (a ? a.r : 0.55) ? b : a), null);
        if (held && held.r === 0) held = null;
        settle();
      }, { threshold: [0, 0.3, 0.6, 0.8, 1] });
      meds.forEach((m) => io.observe(m.el));
    }
    meds.forEach((m) => {
      if (fine) { m.el.addEventListener('pointerenter', () => { held = m; if (cue) cue.classList.add('done'); play(m); }); m.el.addEventListener('pointerleave', () => { held = null; settle(); }); }
      m.el.addEventListener('click', () => { if (cue) cue.classList.add('done'); if (m.el.classList.contains('playing') && !fine) { held = null; pick = null; play(null); } else { held = m; play(m); } });
    });
  }

  /* hot chocolate: four cups, and the light in the room changes with each. It runs through them once to show that it can. */
  const choc = document.querySelector('.s-choc');
  if (choc && window.CNM) {
    const hc = window.CNM.hotChocolate, btns = [...choc.querySelectorAll('[data-hc]')], imgs = [...choc.querySelectorAll('.ccup img')];
    const note = choc.querySelector('[data-note]'), cue = choc.querySelector('[data-choc-cue]');
    let cur = -1, demo = 0;
    const pick = (i) => {
      if (i === cur || !hc[i]) return; cur = i;
      btns.forEach((b, k) => b.setAttribute('aria-pressed', k === i));
      imgs.forEach((im, k) => im.classList.toggle('on', k === i));
      note.textContent = hc[i].note; choc.style.setProperty('--tint', hc[i].tint);
    };
    const mine = (i) => { clearInterval(demo); demo = 0; if (cue) cue.classList.add('done'); pick(i); };
    pick(0);
    btns.forEach((b, i) => { b.addEventListener('click', () => mine(i)); if (fine) b.addEventListener('pointerenter', () => mine(i)); b.addEventListener('focus', () => { if (b.matches(':focus-visible')) mine(i); }); });
    if (!RM) seen(choc, () => { let k = 0; demo = setInterval(() => { k++; pick(k % 4); if (k >= 4) { clearInterval(demo); demo = 0; } }, 950); }, 0.6);
  }

  /* the table: plates drift at their own pace as the counter passes. With a mouse you can push them around; on a phone a tap spins one. */
  const dishes = [...document.querySelectorAll('.dish')], hint = document.querySelector('[data-drag-hint]'), tidy = document.querySelector('[data-tidy]');
  if (dishes.length && !RM && fine && ok) {
    const st8 = dishes.map((el) => ({ el, dx: 0, dy: 0, py: 0, rot: 0, k: +el.dataset.par || 0.6 }));
    const put = (d) => { d.el.style.transform = 'translate3d(' + d.dx.toFixed(1) + 'px,' + (d.dy + d.py).toFixed(1) + 'px,0) rotate(' + d.rot.toFixed(2) + 'deg)'; };
    ScrollTrigger.create({
      trigger: '.s-table', start: 'top bottom', end: 'bottom top',
      onUpdate: (s) => { if (!wide()) return; st8.forEach((d) => { d.py = (0.5 - s.progress) * 150 * d.k; put(d); }); }
    });
    st8.forEach((d) => {
      let sx = 0, sy = 0, ox = 0, oy = 0, lx = 0, on = false;
      d.el.addEventListener('pointerdown', (e) => { if (!wide()) return; on = true; sx = e.clientX; sy = e.clientY; ox = d.dx; oy = d.dy; lx = e.clientX; d.el.setPointerCapture(e.pointerId); d.el.classList.add('drag'); e.preventDefault(); });
      d.el.addEventListener('pointermove', (e) => { if (!on) return; d.dx = ox + e.clientX - sx; d.dy = oy + e.clientY - sy; d.rot += (e.clientX - lx) * 0.12; lx = e.clientX; put(d); });
      const up = () => { if (!on) return; on = false; d.el.classList.remove('drag'); if (hint) hint.classList.add('done'); if (tidy) tidy.hidden = false; };
      d.el.addEventListener('pointerup', up); d.el.addEventListener('pointercancel', up);
    });
    if (tidy) tidy.addEventListener('click', () => {
      st8.forEach((d) => { d.el.classList.add('tidying'); d.dx = d.dy = d.rot = 0; put(d); });
      setTimeout(() => st8.forEach((d) => d.el.classList.remove('tidying')), 800); tidy.hidden = true;
    });
    /* one plate slides out and back on its own, once, so nobody has to guess */
    seen(document.querySelector('.s-table'), () => { if (!wide() || (hint && hint.classList.contains('done'))) return; const d = dishes[1]; d.classList.add('nudge'); setTimeout(() => d.classList.remove('nudge'), 1700); }, 0.3);
  } else if (dishes.length && !fine) {
    if (hint) hint.lastElementChild.textContent = 'Tap a plate to spin it';
    dishes.forEach((el) => el.addEventListener('click', () => { el.classList.toggle('spin'); if (hint) hint.classList.add('done'); }));
  } else if (hint) hint.remove();

  /* posters lean toward the pointer and the foil catches the light */
  if (fine && !RM) document.querySelectorAll('[data-tilt]').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect(), u = (e.clientX - r.left) / r.width - 0.5, v = (e.clientY - r.top) / r.height - 0.5;
      el.style.transform = 'perspective(1200px) rotateY(' + (u * 9).toFixed(2) + 'deg) rotateX(' + (-v * 7).toFixed(2) + 'deg)';
      el.style.setProperty('--gx', (120 - (u + 0.5) * 140).toFixed(1) + '%');
    });
    el.addEventListener('pointerleave', () => { el.style.transform = ''; el.style.setProperty('--gx', '120%'); });
  });

  /* the sign at the end has a switch. It comes on by itself when the pour gets there, the way a neon tube does: it stutters first. */
  const sign = document.querySelector('[data-sign]'), sw = document.querySelector('[data-sign-switch]');
  if (sign && sw) {
    let touched = false;
    const lit = (on, flick) => {
      sign.classList.toggle('off', !on); sign.classList.toggle('flick', !!(on && flick && !RM));
      sw.setAttribute('aria-pressed', on); document.documentElement.classList.toggle('sign-off', !on);
    };
    if (!RM) { lit(false); seen(sign, () => setTimeout(() => { if (!touched) lit(true, true); }, 500), 0.55); }
    sw.addEventListener('click', () => { touched = true; sw.classList.add('used'); lit(sw.getAttribute('aria-pressed') !== 'true', true); });
  }

  /* the light in the room follows the section you are in */
  if (ok && !RM) {
    const moods = [...document.querySelectorAll('[data-mood]')], mts = [];
    const pickMood = () => { let m = moods[0].dataset.mood; mts.forEach((s, i) => { if (scrollY >= s.start) m = moods[i].dataset.mood; }); if (window.__mood) window.__mood(m); };
    moods.forEach((el) => mts.push(ScrollTrigger.create({ trigger: el, start: 'top 55%', end: 'max', onToggle: pickMood })));
  }
})();
