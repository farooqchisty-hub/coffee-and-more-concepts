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

  /* the stream: one line of coffee down the spine of every page */
  const cv = document.getElementById('stream');
  if (cv && cv.getContext) {
    const ctx = cv.getContext('2d');
    const endEl = document.querySelector('[data-stream-end]');
    let W = 0, H = 0, endY = Infinity, endX = 0, vel = 0, last = scrollY, t0 = performance.now();
    const st = { head: RM ? 1 : 0 };
    const drops = [];
    const spine = () => (W <= 720 ? 28 : W / 2);
    const measure = () => {
      if (!endEl) return;
      const r = endEl.getBoundingClientRect();
      endY = r.top + scrollY + 6; endX = r.left + r.width / 2;
    };
    const size = () => {
      const d = Math.min(devicePixelRatio || 1, 2);
      W = innerWidth; H = innerHeight;
      cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0);
      measure(); if (RM) draw();
    };
    const sm = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
    function draw() {
      const sy = scrollY, t = (performance.now() - t0) / 1000;
      const raw = sy - last; last = sy;
      vel += (raw - vel) * 0.14;
      const av = Math.min(Math.abs(vel), 60);
      const amp = RM ? 0 : 1.2 + av * 0.5;
      const base = (W <= 720 ? 3 : 4.4) + av * 0.09;
      const y1 = Math.min(H, endY - sy, st.head * (H + 40));
      ctx.clearRect(0, 0, W, H);
      if (y1 > 0) {
        const sx = spine(), L = [], R = [];
        for (let y = -10; y <= y1; y += 8) {
          const dy = y + sy;
          const k = endEl ? sm((dy - (endY - H * 0.75)) / (H * 0.75)) : 0;
          const x = sx + (endX - sx) * k + Math.sin(dy * 0.011 + t * 1.6) * amp + Math.sin(dy * 0.031 - t * 2.4) * amp * 0.3;
          const w = base * (1 + 0.22 * Math.sin(dy * 0.019 + t * 2.1)) * (y > y1 - 60 && y1 < H ? 0.55 + 0.45 * ((y1 - y) / 60) : 1);
          L.push([x - w / 2, y]); R.push([x + w / 2, y]);
        }
        const body = () => { ctx.beginPath(); L.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); for (let i = R.length - 1; i >= 0; i--) ctx.lineTo(R[i][0], R[i][1]); ctx.closePath(); };
        ctx.shadowColor = 'rgba(220,139,59,.45)'; ctx.shadowBlur = 14; ctx.fillStyle = '#dc8b3b'; body(); ctx.fill();
        ctx.shadowBlur = 0;
        ctx.beginPath(); L.forEach((p, i) => { const x = p[0] + (R[i][0] - p[0]) * 0.3; i ? ctx.lineTo(x, p[1]) : ctx.moveTo(x, p[1]); });
        ctx.strokeStyle = 'rgba(255,214,160,.75)'; ctx.lineWidth = Math.max(1, base * 0.22); ctx.stroke();
        if (y1 < H) { const p = L[L.length - 1], q = R[R.length - 1], cx = (p[0] + q[0]) / 2; ctx.beginPath(); ctx.ellipse(cx, y1 + 2, base * 0.75, base * 1.15, 0, 0, 6.3); ctx.fillStyle = '#dc8b3b'; ctx.fill(); }
        if (!RM && av > 16 && drops.length < 26) { const i = (Math.random() * L.length) | 0; drops.push({ x: (L[i][0] + R[i][0]) / 2, y: L[i][1], vx: (Math.random() - 0.5) * 3.4, vy: -Math.sign(vel) * (1 + Math.random() * 2), r: 1 + Math.random() * 1.8, a: 1 }); }
      }
      for (let i = drops.length - 1; i >= 0; i--) {
        const d = drops[i]; d.vy += 0.22; d.x += d.vx; d.y += d.vy - raw; d.a -= 0.022;
        if (d.a <= 0) { drops.splice(i, 1); continue; }
        ctx.globalAlpha = d.a; ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, 6.3); ctx.fillStyle = '#dc8b3b'; ctx.fill(); ctx.globalAlpha = 1;
      }
    }
    size();
    addEventListener('resize', size);
    addEventListener('load', () => { measure(); if (hasGsap) ScrollTrigger.addEventListener('refresh', measure); });
    if (RM) { if (hasGsap) ScrollTrigger.create({ start: 0, end: 'max', onUpdate: draw }); draw(); }
    else {
      let on = true;
      const loop = () => { if (on) draw(); requestAnimationFrame(loop); };
      document.addEventListener('visibilitychange', () => (on = !document.hidden));
      requestAnimationFrame(loop);
      if (hasGsap) gsap.to(st, { head: 1, duration: 1.5, ease: 'power2.in', delay: 0.15 }); else st.head = 1;
    }
    OP.stream = { measure };
  }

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
