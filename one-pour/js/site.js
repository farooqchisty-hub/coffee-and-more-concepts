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

  /* the pour: one run of coffee down the counter of every page.
     It is drawn as a liquid, not a line: its two edges wander separately, it necks and swells, beads travel down it,
     the lamp breaks along it, crema gathers where it slows, it pools where a section starts, small rivulets run off it,
     it leaves a light scatter of drops on the wood, and fast scrolling flicks more off that land and dry to rings.
     Everything is placed in page coordinates, so the spill stays where it fell. */
  const cv = document.getElementById('stream');
  if (cv && cv.getContext) {
    const ctx = cv.getContext('2d');
    const endEl = document.querySelector('[data-stream-end]');
    let W = 0, H = 0, endY = Infinity, endX = 0, vel = 0, last = scrollY, t0 = performance.now(), pools = [];
    const st = { head: RM ? 1 : 0 };
    const fly = [], stains = [];
    const narrow = () => W <= 720;
    const spine = () => (narrow() ? 30 : W / 2);
    const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
    const noise = (x) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return hash(i) * (1 - u) + hash(i + 1) * u; };
    const sn = (x) => noise(x) * 2 - 1;
    const sm = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
    const measure = () => {
      if (endEl) { const r = endEl.getBoundingClientRect(); endY = r.top + scrollY + 6; endX = r.left + r.width / 2; }
      pools = [...document.querySelectorAll('[data-pool]')].map((el, i) => {
        const r = el.getBoundingClientRect();
        return { y: r.top + scrollY + (parseFloat(el.dataset.pool) || 0), side: hash(i * 3.7 + 1) < 0.5 ? -1 : 1, seed: i * 17.3 };
      });
    };
    const size = () => {
      const d = Math.min(devicePixelRatio || 1, 2);
      W = innerWidth; H = innerHeight;
      cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0);
      measure(); if (RM) draw();
    };
    let base = 14, amp = 16, poolR = 34;
    // centre line and the two half-widths of the run at page height dy
    function at(dy, t, av) {
      const bend = narrow() ? 150 : H * 0.75, k = endEl ? sm((dy - (endY - bend)) / bend) : 0;
      let x = spine() + (sn(dy * 0.0016 + 3.1) * amp + sn(dy * 0.0057 + 9.7) * amp * 0.42 + sn(dy * 0.019 + 1.9) * amp * 0.1) * (1 - k) + (endX - spine()) * k;
      let w = base * (0.52 + 0.74 * noise(dy * 0.0041 + 1.3) * noise(dy * 0.0013 + 7.7) * 1.7 + 0.22 * noise(dy * 0.021 + 5.5));
      if (!RM) {
        x += Math.sin(dy * 0.012 + t * 1.7) * (0.3 + av * 0.2);
        const p1 = (((dy - t * 118) % 760) + 760) % 760 - 380, p2 = (((dy - t * 71 + 300) % 1130) + 1130) % 1130 - 565;
        w += base * 0.5 * Math.exp(-(p1 * p1) / 820) + base * 0.36 * Math.exp(-(p2 * p2) / 1500);   // beads running down
        w += av * 0.1;
      }
      let l = w * (0.5 + 0.17 * sn(dy * 0.013 + 21.3)), r = w * (0.5 + 0.17 * sn(dy * 0.011 + 67.9));
      for (let i = 0; i < pools.length; i++) {
        const d = dy - pools[i].y; if (d > -poolR * 3 && d < poolR * 3) {
          const g = Math.exp(-(d * d) / (poolR * poolR * 0.66)), s = pools[i].seed, sd = pools[i].side;
          const big = poolR * 1.25 * g * (0.8 + 0.32 * sn(dy * 0.045 + s)), small = poolR * 0.55 * g * (0.8 + 0.4 * sn(dy * 0.06 + s + 40));
          if (sd < 0) { l += big; r += small; } else { r += big; l += small; }
        }
      }
      return [x, l, r];
    }
    function bubble(x, y, r, a) {
      if (a <= 0.02 || r < 0.4) return;
      ctx.globalAlpha = a;
      ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fillStyle = '#dcb681'; ctx.fill();
      ctx.lineWidth = Math.max(0.6, r * 0.24); ctx.strokeStyle = '#fbe9c9'; ctx.stroke();
      if (r > 1.3) { ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.34, r * 0.26, 0, 6.2832); ctx.fillStyle = '#fffaf0'; ctx.fill(); }
      ctx.globalAlpha = 1;
    }
    function bead(x, y, r, wet) {   // a drop sitting on the counter; wet 1 = fresh, 0 = dried to a ring
      if (wet > 0.02) {
        ctx.globalAlpha = Math.min(1, wet * 1.4);
        ctx.beginPath(); ctx.arc(x + 0.8, y + 1.3, r * 1.1, 0, 6.2832); ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fill();
        ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fillStyle = '#2b1206'; ctx.fill();
        ctx.beginPath(); ctx.arc(x + r * 0.08, y + r * 0.1, r * 0.7, 0, 6.2832); ctx.fillStyle = '#7a4114'; ctx.fill();
        ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.34, Math.max(0.5, r * 0.24), 0, 6.2832); ctx.fillStyle = '#ffe9c6'; ctx.fill();
      }
      ctx.globalAlpha = (1 - wet) * 0.55;
      ctx.beginPath(); ctx.arc(x, y, r * 0.92, 0, 6.2832); ctx.lineWidth = Math.max(0.7, r * 0.2); ctx.strokeStyle = '#8a5527'; ctx.stroke();
      ctx.globalAlpha = 1;
    }
    function draw() {
      const sy = scrollY, t = (performance.now() - t0) / 1000;
      const raw = sy - last; last = sy;
      vel += (raw - vel) * 0.14;
      const av = Math.min(Math.abs(vel), 60), nw = narrow();
      const gap = nw ? 60 : Math.max(56, Math.min(150, W * 0.09));
      base = nw ? 9.5 : Math.max(13, Math.min(18, W * 0.0118));
      amp = nw ? 4.5 : Math.min(21, gap * 0.17);
      poolR = nw ? 15 : Math.min(38, gap * 0.31);
      const y1 = Math.min(H + 30, endY - sy, st.head * (H + 60)), headDoc = y1 + sy;
      ctx.clearRect(0, 0, W, H);

      // what the pour has already left on the wood: a light scatter of drops, some of them dried
      const SC = 360;
      for (let c = Math.floor((sy - 120) / SC); c <= Math.floor((sy + H + 120) / SC); c++) {
        if (hash(c * 9.17) < 0.4) continue;
        const m = 2 + Math.floor(hash(c * 4.3) * 5);
        for (let j = 0; j < m; j++) {
          const dy = (c + hash(c * 3.1 + j * 7.7)) * SC; if (dy > headDoc - 20 || dy > endY - 60) continue;
          const a = at(dy, 0, 0), side = hash(c * 6.3 + j * 1.9) < 0.5 ? -1 : 1, q = hash(c * 2.7 + j * 5.1);
          const dist = 7 + Math.pow(hash(c * 8.9 + j * 3.3), 1.7) * (nw ? 14 : 96), r = (1.1 + q * q * 4.1) * (nw ? 0.75 : 1);
          bead(a[0] + side * ((side < 0 ? a[1] : a[2]) + dist), dy - sy, r, hash(c * 1.3 + j * 9.9) < 0.3 ? 0 : 0.92);
        }
      }
      // drops flicked off by scrolling, resting and drying
      for (let i = stains.length - 1; i >= 0; i--) {
        const s = stains[i], y = s.y - sy; if (y < -30 || y > H + 30) continue;
        const age = t - s.born; bead(s.x, y, s.r * (age < 5 ? 1 : 1 - 0.12 * sm((age - 5) / 4)), 1 - sm((age - 4) / 5));
      }
      // rivulets: thin runs that leave the pour and stop in a bead
      if (!nw) {
        const RC = 1180;
        for (let c = Math.floor((sy - 200) / RC); c <= Math.floor((sy + H + 200) / RC); c++) {
          if (hash(c * 5.71) < 0.42) continue;
          const dy0 = (c + 0.2 + 0.6 * hash(c * 2.9)) * RC; if (dy0 > headDoc - 90 || dy0 > endY - H * 0.8) continue;
          const a = at(dy0, 0, 0), side = hash(c * 7.7) < 0.5 ? -1 : 1, len = 40 + hash(c * 3.9) * 62, fall = len * (0.55 + hash(c * 1.7) * 0.7);
          const x0 = a[0] + side * (side < 0 ? a[1] : a[2]) * 0.6, y0 = dy0 - sy, x2 = x0 + side * len, y2 = y0 + fall, x1 = x0 + side * len * 0.8, y1c = y0 + fall * 0.12;
          const pts = [];
          for (let i = 0; i <= 14; i++) { const u = i / 14, v = 1 - u; pts.push([v * v * x0 + 2 * v * u * x1 + u * u * x2, v * v * y0 + 2 * v * u * y1c + u * u * y2, (6.4 - 3.9 * u) * (0.85 + 0.3 * noise(u * 5 + c))]); }
          const rib = (k, col) => { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1] - p[2] * k) : ctx.moveTo(p[0], p[1] - p[2] * k))); for (let i = 14; i >= 0; i--) ctx.lineTo(pts[i][0], pts[i][1] + pts[i][2] * k); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); };
          rib(0.62, '#1f0d04'); rib(0.44, '#6a3510'); rib(0.2, '#a5642a');
          bead(x2, y2, 4.6 + hash(c * 6.1) * 2.6, 1);
        }
      }

      if (y1 > 0) {
        const X = [], Lw = [], Rw = [], Y = [];
        for (let y = -24; y <= y1; y += 4) {
          const a = at(y + sy, t, av);
          let k = 1; if (y1 < H && y > y1 - 46) k = 0.5 + 0.5 * ((y1 - y) / 46);      // taper to the leading drop
          X.push(a[0]); Lw.push(a[1] * k); Rw.push(a[2] * k); Y.push(y);
        }
        const n = X.length, ex = (i, f) => X[i] - Lw[i] + (Lw[i] + Rw[i]) * f;
        const band = (a, b, fill, alpha) => {
          ctx.beginPath();
          for (let i = 0; i < n; i++) i ? ctx.lineTo(ex(i, a), Y[i]) : ctx.moveTo(ex(i, a), Y[i]);
          for (let i = n - 1; i >= 0; i--) ctx.lineTo(ex(i, b), Y[i]);
          ctx.closePath(); ctx.globalAlpha = alpha; ctx.fillStyle = fill; ctx.fill(); ctx.globalAlpha = 1;
        };
        // the wet shadow it throws on the wood, a thin amber rim where it is shallow, then the body, roast-dark at the edge
        ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.7)'; ctx.shadowBlur = 12; ctx.shadowOffsetX = 3; ctx.shadowOffsetY = 4; band(0, 1, '#1a0b04', 1); ctx.restore();
        band(-0.03, 1.03, '#b9742c', 0.2);
        band(0.02, 0.98, '#1e0d04', 1);
        band(0.07, 0.94, '#44200a', 1);
        band(0.13, 0.86, '#683410', 1);
        band(0.2, 0.72, '#874a18', 0.95);
        band(0.5, 0.8, '#a9662a', 0.5);      // light coming up through the far side
        // crema riding on it in long broken streaks
        ctx.lineCap = 'round';
        for (let i = 0; i < n - 4; i += 4) {
          const dy = Y[i] + sy, a = Math.max(0, Math.min(1, noise(dy * 0.0052 + 31.7) * 2.6 - 1.25));
          if (a < 0.05) continue;
          ctx.beginPath(); for (let j = i; j <= i + 4; j++) { const x = ex(j, 0.6 + 0.12 * sn(dy * 0.02)); j === i ? ctx.moveTo(x, Y[j]) : ctx.lineTo(x, Y[j]); }
          ctx.strokeStyle = 'rgba(226,186,132,' + (0.62 * a).toFixed(3) + ')'; ctx.lineWidth = Math.max(1.4, (Lw[i] + Rw[i]) * 0.3); ctx.stroke();
        }
        // the lamp caught along it: a broken bright line, never continuous
        for (let i = 0; i < n - 3; i += 3) {
          const dy = Y[i] + sy, a = Math.max(0, Math.min(1, noise(dy * 0.013 + (RM ? 0 : t * 0.25)) * 1.9 - 0.42));
          if (a < 0.04) continue;
          ctx.beginPath(); for (let j = i; j <= i + 3; j++) { j === i ? ctx.moveTo(ex(j, 0.27), Y[j]) : ctx.lineTo(ex(j, 0.27), Y[j]); }
          ctx.strokeStyle = 'rgba(255,238,208,' + (0.9 * a).toFixed(3) + ')'; ctx.lineWidth = Math.max(1.2, (Lw[i] + Rw[i]) * 0.085); ctx.stroke();
        }
        // foam: clusters of bubbles where the run slows, and a rim of them round every pool
        const CELL = 420, c0 = Math.floor((sy - 80) / CELL), c1 = Math.floor((sy + H + 80) / CELL);
        for (let c = c0; c <= c1; c++) {
          if (hash(c * 7.31) < 0.24) continue;
          const cy = (c + 0.2 + 0.6 * hash(c * 1.71)) * CELL, m = 9 + Math.floor(hash(c * 3.13) * 16), sd = hash(c * 4.9) < 0.5 ? -1 : 1;
          for (let j = 0; j < m; j++) {
            const dy = cy + (hash(c * 11.1 + j * 5.3) - 0.5) * 96, y = dy - sy; if (y < -10 || y > y1) continue;
            const a = at(dy, t, av), side = hash(c * 13.7 + j * 2.1) < 0.78 ? sd : -sd, q = hash(c * 5.9 + j * 8.3);
            const r = (0.9 + q * q * 4.3) * (nw ? 0.72 : 1);
            const life = RM ? 1 : sm(Math.sin(t * (0.25 + hash(j * 3.3 + c) * 0.35) + hash(c + j * 9.1) * 6.28) * 1.6 + 1.1);
            bubble(a[0] + side * (side < 0 ? a[1] : a[2]) * (0.62 + hash(c * 2.3 + j * 7.7) * 0.5), y, r * (0.7 + 0.3 * life), 0.94 * life);
          }
        }
        for (let p = 0; p < pools.length; p++) {
          const py = pools[p].y - sy; if (py < -poolR * 3 || py > Math.min(H + poolR * 3, y1)) continue;
          for (let j = 0; j < 30; j++) {
            const off = (hash(pools[p].seed + j * 4.1) - 0.5) * poolR * 2.5, dy = pools[p].y + off; if (dy - sy > y1) continue;
            const a = at(dy, t, av), side = j % 4 === 0 ? -pools[p].side : pools[p].side, q = hash(pools[p].seed + j * 6.7);
            const life = RM ? 1 : sm(Math.sin(t * (0.2 + q * 0.3) + j * 1.9) * 1.6 + 1.2);
            bubble(a[0] + side * (side < 0 ? a[1] : a[2]) * (0.74 + hash(j * 2.9 + pools[p].seed) * 0.26), dy - sy, (1 + q * q * 4.4) * (nw ? 0.72 : 1) * (0.7 + 0.3 * life), 0.95 * life);
          }
        }
        // the leading drop
        if (y1 < H) bead(X[n - 1], y1 + base * 0.2, base * 0.62, 1);
        // fast scrolling flicks drops off the run
        if (!RM && av > 15 && fly.length < 14 && Math.random() < 0.5) {
          const i = (Math.random() * n) | 0, dir = Math.random() < 0.5 ? -1 : 1;
          fly.push({ x: X[i] + dir * (dir < 0 ? Lw[i] : Rw[i]), y: Y[i] + sy, vx: dir * (2.5 + Math.random() * 6.5) * (nw ? 0.45 : 1), vy: Math.sign(vel) * (1 + Math.random() * 3), r: 1.4 + Math.random() * Math.random() * 4.2 });
        }
      }
      for (let i = fly.length - 1; i >= 0; i--) {
        const d = fly[i]; d.x += d.vx; d.y += d.vy; d.vx *= 0.9; d.vy *= 0.9;
        if (Math.abs(d.vx) + Math.abs(d.vy) < 0.5) { fly.splice(i, 1); stains.push({ x: d.x, y: d.y, r: d.r, born: t }); if (stains.length > 44) stains.shift(); continue; }
        bead(d.x, d.y - sy, d.r, 1);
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
      if (hasGsap) gsap.to(st, { head: 1, duration: 1.7, ease: 'power2.in', delay: 0.15 }); else st.head = 1;
    }
    OP.stream = { measure };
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
