/* Home: the film you pour by scrolling, and the fork. */
(function () {
  const OP = window.OP || {}, RM = OP.RM;
  const ok = !!(window.gsap && window.ScrollTrigger);

  /* the film: 145 real frames from the shop's bar, scrubbed by scroll */
  const film = document.querySelector('.film');
  if (film && ok && !RM) {
    const c = film.querySelector('canvas'), x = c.getContext('2d');
    const fw = innerWidth / innerHeight <= 0.75 ? Math.max(innerWidth, innerHeight * 0.5625) : innerHeight * 0.5625;
    const small = fw <= 360 || !!(navigator.connection && navigator.connection.saveData), dir = '../media/' + (small ? 'seq-s' : 'seq') + '/', N = 145;
    c.width = small ? 432 : 720; c.height = small ? 768 : 1280;
    const imgs = new Array(N), tEl = film.querySelector('[data-t]'), bar = film.querySelector('.clock b');
    const beats = [...film.querySelectorAll('.beat')].map((el) => ({ el, a: +el.dataset.a, b: +el.dataset.b }));
    const reel = [...film.querySelectorAll('.reel li')];
    let loaded = 0, want = 0, shown = -1, settled = false;
    const paint = () => {
      let i = want; while (i > 0 && !imgs[i]) i--;          // nearest frame already here
      if (!imgs[i] || i === shown) return;
      x.drawImage(imgs[i], 0, 0, c.width, c.height); shown = i;
    };
    const clock = (p) => {
      if (loaded < N && !settled) tEl.textContent = 'Loading film ' + Math.round((loaded / N) * 100) + '%';
      else { const s = want / 8; tEl.textContent = '00:' + (s < 10 ? '0' : '') + s.toFixed(1); }
      bar.style.setProperty('--p', p);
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
      for (let k = 0; k < order.length; k += 6) { await Promise.all(order.slice(k, k + 6).map(load)); clock(st.progress); }
      const missed = order.filter((i) => !imgs[i]);            // one more try for any frame the host dropped
      for (let k = 0; k < missed.length; k += 3) await Promise.all(missed.slice(k, k + 3).map(load));
      settled = true; clock(st.progress);
    })();
    const st = ScrollTrigger.create({
      trigger: film, start: 'top top', end: () => '+=' + innerHeight * 5, pin: true, scrub: 0.5, anticipatePin: 1,
      onUpdate: (self) => {
        const p = self.progress; want = Math.round(p * (N - 1)); paint(); clock(p);
        beats.forEach((b, i) => { const on = p >= b.a && p < b.b; b.el.classList.toggle('on', on); if (reel[i]) { reel[i].classList.toggle('on', on); reel[i].classList.toggle('done', p >= b.b); } });
      }
    });
    clock(0);
  }

  /* the fork: four hot chocolates, the colour floods in from above */
  const fork = document.querySelector('.fork');
  if (fork && window.CNM) {
    const hc = window.CNM.hotChocolate, btns = [...fork.querySelectorAll('[data-hc]')], imgs = [...fork.querySelectorAll('.cupw img')];
    const note = fork.querySelector('[data-note]'), flood = fork.querySelector('.flood');
    let cur = 0;
    const pick = (i) => {
      if (i === cur || !hc[i]) return; cur = i;
      btns.forEach((b, k) => b.setAttribute('aria-pressed', k === i));
      imgs.forEach((im, k) => im.classList.toggle('on', k === i));
      note.textContent = hc[i].note;
      if (ok && !RM) {
        flood.style.background = hc[i].tint;
        gsap.fromTo(flood, { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: 0.8, ease: 'power3.inOut', overwrite: true, onComplete: () => fork.style.setProperty('--tint', hc[i].tint) });
      } else fork.style.setProperty('--tint', hc[i].tint);
    };
    fork.style.setProperty('--tint', hc[0].tint);
    let st = null;
    if (ok && !RM) st = ScrollTrigger.create({ trigger: fork, start: 'top top', end: () => '+=' + innerHeight * 2.4, pin: true, onUpdate: (s) => pick(Math.min(3, Math.floor(s.progress * 4))) });
    btns.forEach((b, i) => b.addEventListener('click', () => {
      if (st) { const y = st.start + (st.end - st.start) * ((i + 0.5) / 4); OP.lenis ? OP.lenis.scrollTo(y, { duration: 0.9 }) : scrollTo(0, y); }
      else pick(i);
    }));
  }

  /* the sign brightens when the stream reaches it */
  const sign = document.querySelector('.last .sign');
  if (sign && ok && !RM) gsap.fromTo(sign, { filter: 'brightness(.45) saturate(.7)' }, { filter: 'brightness(1.08) saturate(1.1)', ease: 'none', scrollTrigger: { trigger: sign, start: 'top 85%', end: 'top 40%', scrub: true } });
})();
