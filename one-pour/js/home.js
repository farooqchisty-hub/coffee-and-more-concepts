/* Home, version 1.4: the film in its arch, the hot chocolates, the plates you can push, the posters. */
(function () {
  const OP = window.OP || {}, RM = OP.RM;
  const ok = !!(window.gsap && window.ScrollTrigger);
  const fine = matchMedia('(pointer:fine)').matches, wide = () => innerWidth > 900;

  /* the film: 145 real frames from the shop's bar, scrubbed by scroll */
  const film = document.querySelector('.s-film');
  if (film && ok && !RM) {
    const c = film.querySelector('canvas'), x = c.getContext('2d');
    const small = innerWidth <= 420 || !!(navigator.connection && navigator.connection.saveData), dir = '../media/' + (small ? 'seq-s' : 'seq') + '/', N = 145;
    c.width = small ? 432 : 720; c.height = small ? 768 : 1280;
    const imgs = new Array(N), tEl = film.querySelector('[data-t]');
    const beats = [...film.querySelectorAll('.fbeat')].map((el) => ({ el, a: +el.dataset.a, b: +el.dataset.b }));
    const reel = [...film.querySelectorAll('.freel li')];
    let loaded = 0, want = 0, shown = -1, settled = false;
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
      im.onload = () => { imgs[i] = im; loaded++; paint(); res(); };
      im.onerror = res; im.src = dir + String(i).padStart(3, '0') + '.webp';
    });
    (async () => {                                           // coarse pass first, then fill in
      await load(0);
      const order = [];
      for (let i = 0; i < N; i += 8) order.push(i);
      for (let i = 0; i < N; i++) if (i % 8) order.push(i);
      for (let k = 0; k < order.length; k += 6) { await Promise.all(order.slice(k, k + 6).map(load)); clock(); }
      const missed = order.filter((i) => !imgs[i]);            // one more try for any frame the host dropped
      for (let k = 0; k < missed.length; k += 3) await Promise.all(missed.slice(k, k + 3).map(load));
      settled = true; clock();
    })();
    ScrollTrigger.create({
      trigger: film, start: 'top top', end: () => '+=' + innerHeight * 5, pin: true, scrub: 0.5, anticipatePin: 1,
      onUpdate: (self) => {
        const p = self.progress; want = Math.round(p * (N - 1)); paint(); clock();
        beats.forEach((b, i) => { const on = p >= b.a && p < b.b; b.el.classList.toggle('on', on); if (reel[i]) { reel[i].classList.toggle('on', on); reel[i].classList.toggle('done', p >= b.b); } });
      }
    });
    clock();
  }

  /* hot chocolate: four cups, and the light in the room changes with each */
  const choc = document.querySelector('.s-choc');
  if (choc && window.CNM) {
    const hc = window.CNM.hotChocolate, btns = [...choc.querySelectorAll('[data-hc]')], imgs = [...choc.querySelectorAll('.ccup img')];
    const note = choc.querySelector('[data-note]');
    let cur = -1;
    const pick = (i) => {
      if (i === cur || !hc[i]) return; cur = i;
      btns.forEach((b, k) => b.setAttribute('aria-pressed', k === i));
      imgs.forEach((im, k) => im.classList.toggle('on', k === i));
      note.textContent = hc[i].note; choc.style.setProperty('--tint', hc[i].tint);
    };
    pick(0);
    let st = null;
    if (ok && !RM) st = ScrollTrigger.create({ trigger: choc, start: 'top top', end: () => '+=' + innerHeight * 2.2, pin: true, onUpdate: (s) => pick(Math.min(3, Math.floor(s.progress * 4))) });
    btns.forEach((b, i) => b.addEventListener('click', () => {
      if (st) { const y = st.start + (st.end - st.start) * ((i + 0.5) / 4); OP.lenis ? OP.lenis.scrollTo(y, { duration: 0.9 }) : scrollTo(0, y); }
      else pick(i);
    }));
  }

  /* the table: plates drift at their own pace as the counter passes, and on a desktop you can push them around */
  const dishes = [...document.querySelectorAll('.dish')], hint = document.querySelector('[data-drag-hint]');
  if (dishes.length && ok && !RM && fine) {
    const st8 = dishes.map((el) => ({ el, dx: 0, dy: 0, py: 0, rot: 0, k: +el.dataset.par || 0.6 }));
    const put = (d) => { d.el.style.transform = 'translate3d(' + d.dx.toFixed(1) + 'px,' + (d.dy + d.py).toFixed(1) + 'px,0) rotate(' + d.rot.toFixed(2) + 'deg)'; };
    ScrollTrigger.create({
      trigger: '.s-table', start: 'top bottom', end: 'bottom top',
      onUpdate: (s) => { if (!wide()) return; st8.forEach((d) => { d.py = (0.5 - s.progress) * 190 * d.k; put(d); }); }
    });
    st8.forEach((d) => {
      let sx = 0, sy = 0, ox = 0, oy = 0, lx = 0, on = false;
      d.el.addEventListener('pointerdown', (e) => { if (!wide()) return; on = true; sx = e.clientX; sy = e.clientY; ox = d.dx; oy = d.dy; lx = e.clientX; d.el.setPointerCapture(e.pointerId); d.el.classList.add('drag'); e.preventDefault(); });
      d.el.addEventListener('pointermove', (e) => { if (!on) return; d.dx = ox + e.clientX - sx; d.dy = oy + e.clientY - sy; d.rot += (e.clientX - lx) * 0.12; lx = e.clientX; put(d); });
      const up = () => { if (!on) return; on = false; d.el.classList.remove('drag'); if (hint) hint.textContent = 'Careful with the coffee.'; };
      d.el.addEventListener('pointerup', up); d.el.addEventListener('pointercancel', up);
    });
  } else if (hint) hint.remove();

  /* posters lean toward the pointer and the foil catches the light */
  if (fine && !RM) document.querySelectorAll('[data-tilt]').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect(), u = (e.clientX - r.left) / r.width - 0.5, v = (e.clientY - r.top) / r.height - 0.5;
      el.style.transform = 'rotateY(' + (u * 9).toFixed(2) + 'deg) rotateX(' + (-v * 7).toFixed(2) + 'deg)';
      el.style.setProperty('--gx', (120 - (u + 0.5) * 140).toFixed(1) + '%');
    });
    el.addEventListener('pointerleave', () => { el.style.transform = ''; el.style.setProperty('--gx', '120%'); });
  });

  if (ok && !RM) {
    /* sunbursts turn a few degrees as you pass, the way a pattern shifts when you walk by it */
    document.querySelectorAll('[data-spin]').forEach((el) => gsap.fromTo(el, { rotate: -14 }, { rotate: 14, ease: 'none', scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } }));
    /* the light in the room follows the section you are in */
    const moods = [...document.querySelectorAll('[data-mood]')];
    const mts = [];
    const pickMood = () => { let m = moods[0].dataset.mood; mts.forEach((s, i) => { if (scrollY >= s.start) m = moods[i].dataset.mood; }); if (window.__mood) window.__mood(m); };
    moods.forEach((el) => mts.push(ScrollTrigger.create({ trigger: el, start: 'top 55%', end: 'max', onToggle: () => pickMood() })));
    /* the sign comes up as the pour reaches it */
    const sign = document.querySelector('.s-last .lsign img');
    if (sign) gsap.fromTo(sign, { filter: 'brightness(.4) saturate(.7)' }, { filter: 'brightness(1.08) saturate(1.1)', ease: 'none', scrollTrigger: { trigger: sign, start: 'top 90%', end: 'top 35%', scrub: true } });
  }
})();
