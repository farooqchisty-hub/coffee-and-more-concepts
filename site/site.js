/* Coffee & More, the full site. No libraries. No scroll listeners: sections report themselves with IntersectionObserver,
   and every animation loop stops when it has settled or its section is off screen. */
(() => {
  'use strict';
  const root = document.documentElement, $ = id => document.getElementById(id), M = '../media/';
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, small = matchMedia('(max-width: 860px)'), coarse = matchMedia('(pointer: coarse)').matches;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const hooks = {}, api = {};

  /* ---------- the page colour follows the section in the middle of the screen ---------- */
  const theme = {
    top: ['#ffc57c', '#2b160d'], hello: ['#ffce88', '#2b160d'], menu: ['#17695b', '#fff4e2'], inside: ['#2f1a11', '#fff1d8'],
    pour: ['#fde3b8', '#2b160d'], night: ['#080d0e', '#fff1d8'], find: ['#3a2217', '#ffe7c0'], bye: ['#0c0b07', '#fff1d8']
  };
  let active = 'top', easeT = 0;
  function paint(animate) {
    const t = theme[active];
    clearTimeout(easeT);
    if (animate && !calm) { root.classList.add('ease'); easeT = setTimeout(() => root.classList.remove('ease'), 950); } else root.classList.remove('ease');
    root.style.setProperty('--page', t[0]); root.style.setProperty('--pink', t[1]);
  }
  function setRoom(id, bg, animate) { theme[id][0] = bg; if (active === id) paint(animate); }
  const links = [...document.querySelectorAll('.nav li a')];
  const mid = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting || !theme[e.target.id] || active === e.target.id) return;
    active = e.target.id; paint(true);
    links.forEach(a => a.getAttribute('href') === '#' + active ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
  }), { rootMargin: '-50% 0px -50% 0px' });
  const seen = new IntersectionObserver(es => es.forEach(e => {
    e.target.classList.toggle('away', !e.isIntersecting);
    const f = hooks[e.target.id]; if (f) f(e.isIntersecting);
  }), { threshold: .15 });
  // a section gets ready (loads its pictures) one screen before it arrives
  const nearFns = {};
  const near = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; near.unobserve(e.target); const f = nearFns[e.target.id]; if (f) f(); }), { rootMargin: '100% 0px 100% 0px' });

  /* ---------- 1. worlds ---------- */
  (function worlds() {
    const D = [
      { src: 'site/w-home', name: 'Home', line: 'Your usual, in the brown cup. Two houses in Hyderabad, lights on till 3 am.', c: '#ffc57c', alt: 'A Coffee & More takeaway cup standing on a tiny evening street with an auto-rickshaw, scooters and fairy lights',
        spots: [[27, 69, 'The auto will wait. Finish your coffee.'], [73, 41, 'These lights stay on till 3 am.']] },
      { src: 'g18/w-hotchoc', name: 'Cocoa Alps', line: 'Hot chocolate, four ways: classic, orange, Nutella or Snickers. Yes, Snickers.', c: '#f5b1be', alt: 'A hot chocolate in the brown Coffee & More cup, standing in a tiny snowy village with a cable car',
        spots: [[30, 44, 'The cable car stops at the cream.'], [63, 67, 'That ski run is solid chocolate.']] },
      { src: 'g18/w-cappuccino', name: 'Foam Hills', line: 'Cappuccino. The foam is the best part and you know it.', c: '#bde1c5', alt: 'A cappuccino in the brown Coffee & More cup, standing on a tiny green coffee farm',
        spots: [[27, 66, 'Coffee bushes, cherries and all.'], [73, 33, 'Foam clouds. No rain forecast.']] },
      { src: 'g18/w-lagoon', name: 'Lagoon Bay', line: 'Blue lagoon cooler. For when Hyderabad turns the heat up.', c: '#fbcd5e', alt: 'A blue lagoon cooler in a tall glass, standing on a tiny tropical island',
        spots: [[31, 64, 'Smooth sailing, zero waves.'], [41, 27, 'Lemon, mint and a lot of ice.']] },
      { src: 'g18/w-shake', name: 'Shake Fair', line: 'Chocolate shake. One of fifteen on the menu, so pace yourself.', c: '#a8d3fd', alt: 'A chocolate milkshake with a cherry on top, standing in a tiny fairground',
        spots: [[35, 55, 'The big wheel is made of wafers.'], [50, 22, 'The cherry is not optional.']] },
      { src: 'g18/w-espresso', name: 'Mount Crema', line: 'Double espresso. For the 2 am deadline crowd.', c: '#ff8647', alt: 'A double espresso in a glass, sitting in the crater of a tiny volcano made of coffee beans',
        spots: [[49, 56, 'Crema on top, lava underneath.'], [31, 50, 'Up all night, like us.']] }
    ];
    const n = D.length, room = $('top'), box = $('w-box'), cue = $('w-cue'), pick = $('w-pick'), swap = $('w-swap'), pname = $('w-name'), pline = $('w-line');
    const els = D.map((d, i) => {
      const f = document.createElement('figure'); f.className = 'world'; f.dataset.i = i;
      f.innerHTML = `<div class="orb"><img src="${M}${d.src}.webp" alt="${d.alt}" width="1400" height="1400" ${i > 1 ? 'loading="lazy"' : ''} draggable="false"></div>` +
        d.spots.map(s => `<button class="spot" type="button" style="left:${s[0]}%;top:${s[1]}%" aria-label="${s[2]}"><span>${s[2]}</span></button>`).join('');
      box.appendChild(f); return f;
    });
    const imgs = els.map(e => e.querySelector('img'));
    const btns = D.map((d, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'dot'; b.setAttribute('aria-label', d.name); b.innerHTML = `<img src="${M}${d.src}-s.webp" alt="" width="160" height="160">`; b.onclick = () => { touch(); go(i); }; pick.appendChild(b); return b; });
    let pos = 0, vel = 0, target = 0, drag = null, px = 0, py = 0, tx = 0, ty = 0, geo = null, lastBg = '', raf = 0, last = 0, touched = false, shown = -1;
    function touch() { if (!touched) { touched = true; cue.classList.add('off'); } }
    function go(i) { target = clamp(i, 0, n - 1); kick(); }
    function measure() {
      const r = box.getBoundingClientRect(), m = small.matches;
      geo = { S: m ? Math.min(r.width * 1.04, r.height) : Math.min(r.height * .9, r.width * .6), cx: m ? r.width * .5 : r.width * .655, cy: m ? r.height * .5 : r.height * .5 + 14 };
      geo.step = geo.S * (m ? .74 : .66);
      els.forEach(e => { e.style.width = e.style.height = geo.S + 'px'; e.style.left = (geo.cx - geo.S / 2) + 'px'; e.style.top = (geo.cy - geo.S / 2) + 'px'; });
      render();
    }
    function label(i) {
      if (i === shown) return; shown = i;
      btns.forEach((b, j) => b.setAttribute('aria-pressed', j === i));
      box.querySelectorAll('.spot.open').forEach(s => s.classList.remove('open'));
      const set = () => { pname.textContent = D[i].name; pline.textContent = D[i].line; swap.classList.remove('out'); };
      if (calm || !pname.textContent) set(); else { swap.classList.add('out'); setTimeout(set, 190); }
    }
    function render() {
      const i0 = clamp(Math.floor(pos), 0, n - 1), i1 = Math.min(n - 1, i0 + 1), f = clamp(pos - i0, 0, 1);
      const g = clamp((f - .22) / .56, 0, 1), m = g * g * (3 - 2 * g);   // hold each world's colour near its own end of the drag
      const bg = m <= 0 ? D[i0].c : m >= 1 ? D[i1].c : `color-mix(in oklch, ${D[i0].c} ${((1 - m) * 100).toFixed(1)}%, ${D[i1].c})`;
      if (bg !== lastBg) { room.style.setProperty('--world', lastBg = bg); setRoom('top', bg, false); }
      els.forEach((e, i) => {
        const d = i - pos, ad = Math.abs(d);
        if (ad > 2.3) { e.style.visibility = 'hidden'; return; }
        e.style.visibility = '';
        const s = 1 - .44 * Math.min(1, ad) - .1 * Math.max(0, ad - 1), k = Math.max(0, 1 - ad);
        const o = d < 0 ? Math.max(0, 1 + d * 1.5) : Math.max(0, 1 - Math.max(0, ad - 1) * 1.1);
        e.style.transform = `translate3d(${d * geo.step + px * 12 * k}px,${Math.pow(ad, 1.5) * geo.S * .09 + py * 9 * k}px,0) rotate(${d * 5}deg) scale(${s})`;
        e.style.opacity = o; e.style.zIndex = ad < .5 ? 2 : 1;
        e.classList.toggle('on', ad < .2);
        imgs[i].style.transform = `translate3d(${-px * 16 * k}px,${-py * 12 * k}px,0)`;
      });
      label(clamp(Math.round(pos), 0, n - 1));
    }
    function frame(t) {
      const dt = Math.min(.034, (t - last) / 1000 || .016); last = t;
      if (!drag) {
        if (calm) { pos = target; vel = 0; }
        else { const acc = -95 * (pos - target) - 17 * vel; vel += acc * dt; pos += vel * dt; }
      }
      const e = 1 - Math.pow(.0009, dt); px += (tx - px) * e; py += (ty - py) * e;
      render();
      const still = !drag && Math.abs(pos - target) < .0006 && Math.abs(vel) < .002 && Math.abs(tx - px) + Math.abs(ty - py) < .002;
      if (still) { pos = target; vel = 0; render(); raf = 0; } else raf = requestAnimationFrame(frame);
    }
    function kick() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }
    box.addEventListener('pointerdown', e => {
      if (e.button || e.target.closest('.spot')) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, p: pos, on: false, lx: e.clientX, lt: e.timeStamp, v: 0, el: e.target.closest('.world') };
    });
    box.addEventListener('pointermove', e => {
      if (e.pointerType === 'mouse' && !calm) { const r = box.getBoundingClientRect(); tx = clamp((e.clientX - r.left - geo.cx) / (geo.S * .6), -1, 1); ty = clamp((e.clientY - r.top - geo.cy) / (geo.S * .6), -1, 1); kick(); }
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.on) { if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy)) return; drag.on = true; box.setPointerCapture(e.pointerId); box.classList.add('grab'); touch(); }
      let p = drag.p - dx / geo.step;
      if (p < 0) p *= .35; else if (p > n - 1) p = n - 1 + (p - (n - 1)) * .35;
      const dtm = Math.max(1, e.timeStamp - drag.lt); drag.v = drag.v * .6 + (-(e.clientX - drag.lx) / geo.step / dtm * 1000) * .4; drag.lx = e.clientX; drag.lt = e.timeStamp;
      pos = p; kick();
    });
    const end = e => {
      if (!drag || e.pointerId !== drag.id) return;
      const d = drag; drag = null; box.classList.remove('grab');
      if (d.on) { vel = calm ? 0 : clamp(d.v, -9, 9); target = clamp(Math.round(pos + vel * .2), 0, n - 1); }
      else if (d.el && e.type === 'pointerup') { const i = +d.el.dataset.i; if (i !== Math.round(pos)) { touch(); target = i; } }
      kick();
    };
    box.addEventListener('pointerup', end); box.addEventListener('pointercancel', end);
    box.addEventListener('pointerleave', () => { tx = ty = 0; kick(); });
    box.addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); touch(); go(Math.round(target) + (e.key === 'ArrowRight' ? 1 : -1)); } });
    box.addEventListener('click', e => { const s = e.target.closest('.spot'); box.querySelectorAll('.spot.open').forEach(o => o !== s && o.classList.remove('open')); if (s) s.classList.toggle('open'); });
    addEventListener('resize', measure);
    measure();
    // one small nudge so the next world visibly moves: it shows the row can be dragged
    if (!calm) setTimeout(() => { if (touched) return; target = .2; kick(); setTimeout(() => { if (!touched) { target = 0; kick(); } }, 520); }, 1300);
    api.worlds = { go, get pos() { return pos; }, get target() { return target; }, get bg() { return lastBg; } };
  })();

  /* ---------- 3. the table ---------- */
  (function table() {
    const SETS = {
      drinks: [
        { src: 'g18/t-cappuccino', name: 'Cappuccino', line: 'Foam first, coffee right behind it. Poured from 7 in the morning.', table: '#17695b' },
        { src: 'g18/t-espresso', name: 'Double espresso', line: 'Small cup, long night. We pour these till 3 am.', table: '#c43a22' },
        { src: 'g18/t-hotchoc', name: 'Hot chocolate', line: 'Comes four ways: classic, orange, Nutella or Snickers.', table: '#7b2440' },
        { src: 'g18/t-icedcoffee', name: 'Cold coffee', line: 'Cold, creamy, and usually gone before the ice melts.', table: '#96501b' },
        { src: 'g18/t-lagoon', name: 'Blue lagoon', line: 'Lemon, mint and way more ice than seems sensible.', table: '#1c44d8' },
        { src: 'g18/t-shake', name: 'Chocolate shake', line: 'One of fifteen milkshakes. The cherry stays.', table: '#3f2418' }
      ],
      food: [
        { src: 'site/p-waffle', name: 'Waffle', line: 'Hot off the iron, ice cream already melting. Do not offer anyone "a bite".', table: '#0f5e6b' },
        { src: 'site/p-momos', name: 'Momos', line: 'Steamed, with the red chutney. There is never an even number, sorry.', table: '#b8321f' },
        { src: 'site/p-pasta', name: 'Pasta', line: 'Creamy, saucy, and somehow always the first plate to go.', table: '#4d6420' },
        { src: 'site/p-burger', name: 'Burger', line: 'Crispy chicken, melted cheese, fries on the side. Needs both hands.', table: '#a35f0c' },
        { src: 'site/p-fries', name: 'Loaded fries', line: 'Cheese on top, more cheese underneath. "For the table." Sure.', table: '#223a8f' },
        { src: 'site/p-churros', name: 'Churros', line: 'Cinnamon sugar outside, chocolate for dipping. Double dipping allowed.', table: '#4a2416' }
      ]
    };
    const HOME = [[.11, .22], [.9, .26], [.1, .78], [.9, .76], [.1, .5], [.93, .52]], MX = [.17, .83, .17, .83, .5, .5], MY = [.12, .12, .88, .88, .06, .94];
    const room = $('menu'), play = $('t-play'), dock = $('t-dock'), rt = $('t-ring'), cue = $('t-cue'), cuet = $('t-cuet'), light = $('t-light');
    const swap = $('t-swap'), pname = $('t-name'), pline = $('t-line'), pick = $('t-pick'), bD = $('t-drinks'), bF = $('t-food');
    let set = 'drinks', D = SETS.drinks, switching = false;
    const B = D.map((d, i) => {
      const el = document.createElement('div'); el.className = 'cup'; el.tabIndex = 0; el.setAttribute('role', 'button');
      el.innerHTML = `<img alt="" width="900" height="900" draggable="false">`;
      play.appendChild(el);
      return { i, el, img: el.firstChild, x: 0, y: 0, vx: 0, vy: 0, r: 0, rot: (i * 47) % 360 - 180, held: null, hx: 0, hy: 0 };
    });
    const btns = D.map((d, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'dot'; b.innerHTML = `<img alt="" width="90" height="90">`; b.onclick = () => { touch(); setDock(i); }; pick.appendChild(b); return b; });
    function dress() { B.forEach((b, i) => { b.img.src = M + D[i].src + '.webp'; b.el.setAttribute('aria-label', D[i].name + '. Press Enter to slide it into the ring.'); btns[i].firstChild.src = M + D[i].src + '.webp'; btns[i].setAttribute('aria-label', D[i].name); }); }

    let G = null, dk = -1, raf = 0, last = 0, touched = false, intro = 0, lx = 0, ly = 0, ltx = 0, lty = 0, shownKey = '', demoT = 0, started = false, vis = false;
    function touch() { if (!touched) { touched = true; cue.classList.add('off'); } clearTimeout(demoT); }
    function place() {   // everything waits off to the right, ready to slide in
      const m = G.m;
      B.forEach(b => { b.r = G.rs; b.vx = b.vy = 0; b.x = calm ? b.hx : b.hx + (b.hx > G.dx ? (m ? 240 : 520) : (m ? 748 : 804)); b.y = calm ? b.hy : b.hy + (b.i % 2 ? 160 : -160); });
    }
    function measure(first) {
      const r = play.getBoundingClientRect(), m = small.matches, old = G;
      G = m ? { L: 0, R: r.width, T: 0, Bt: r.height, dx: r.width * .5, dy: r.height * .5, rb: r.width * .29, rs: r.width * .125 }
            : { L: r.width * .425, R: r.width - 16, T: 82, Bt: r.height - 8, dx: r.width * .7, dy: r.height * .5 + 16, rb: Math.min(r.height * .225, r.width * .145), rs: 0 };
      if (!m) G.rs = G.rb * .44;
      G.m = m; G.w = r.width; G.h = r.height;
      const dsz = G.rb * 2 * 1.3; dock.style.width = dock.style.height = dsz + 'px'; dock.style.left = (G.dx - dsz / 2) + 'px'; dock.style.top = (G.dy - dsz / 2) + 'px';
      B.forEach(b => {
        b.el.style.width = b.el.style.height = (G.rb * 2) + 'px';
        b.hx = G.L + (G.R - G.L) * (m ? MX[b.i] : HOME[b.i][0]); b.hy = G.T + (G.Bt - G.T) * (m ? MY[b.i] : HOME[b.i][1]);
        if (!first && old && started) { b.x = G.L + (b.x - old.L) / (old.R - old.L) * (G.R - G.L); b.y = G.T + (b.y - old.T) / (old.Bt - old.T) * (G.Bt - G.T); }
      });
      if (first || !started) { place(); draw(); }
      kick();
    }
    function ringText(name) { const unit = name + ' & more & '; let s = ''; while (s.length < 58) s += unit; rt.textContent = s; }
    function label() {
      const key = set + dk; if (key === shownKey) return; shownKey = key;
      btns.forEach((b, j) => b.setAttribute('aria-pressed', j === dk)); dock.classList.toggle('full', dk >= 0);
      const d = dk >= 0 ? D[dk] : null;
      const put = () => { if (d) { pname.textContent = d.name; pline.textContent = d.line; ringText(d.name); } else { pname.textContent = 'Nothing yet'; pline.textContent = 'Slide something over and it will introduce itself.'; ringText('Coffee'); } swap.classList.remove('out'); };
      if (d) { room.style.setProperty('--table', d.table); setRoom('menu', d.table, true); }
      if (calm) put(); else { swap.classList.add('out'); setTimeout(put, 190); }
    }
    function setDock(i) {
      if (i === dk || switching) return;
      if (dk >= 0 && i >= 0) {   // push the old one out, away from the newcomer
        const o = B[dk], nb = B[i]; let ax = o.x - nb.x, ay = o.y - nb.y;
        if (Math.hypot(ax, ay) < 4) { ax = o.hx - o.x; ay = o.hy - o.y; } const l2 = Math.hypot(ax, ay) || 1; o.vx = ax / l2 * 760; o.vy = ay / l2 * 760;
      }
      dk = i; label(); kick();
    }
    function draw() {
      for (const b of B) {
        b.el.style.transform = `translate3d(${b.x - G.rb}px,${b.y - G.rb}px,0) scale(${b.r / G.rb})`;
        b.img.style.transform = `rotate(${b.rot}deg)`; b.el.style.zIndex = b.held ? 5 : b.i === dk ? 3 : 2;
      }
    }
    function frame(t) {
      const dt = Math.min(.03, (t - last) / 1000 || .016); last = t; let moving = false;
      if (intro > 0) intro -= dt;
      for (const b of B) {
        const docked = b.i === dk;
        if (b.held) { const k = 620, c = 46; b.vx += (k * (b.held.tx - b.x) - c * b.vx) * dt; b.vy += (k * (b.held.ty - b.y) - c * b.vy) * dt; }
        else if (docked) { const k = 130, c = 19; b.vx += (k * (G.dx - b.x) - c * b.vx) * dt; b.vy += (k * (G.dy - b.y) - c * b.vy) * dt; }
        else if (intro > 0) { const k = 46, c = 11; b.vx += (k * (b.hx - b.x) - c * b.vx) * dt; b.vy += (k * (b.hy - b.y) - c * b.vy) * dt; }
        else { const f = Math.exp(-2.4 * dt); b.vx *= f; b.vy *= f; }
        if (calm && !b.held) { if (docked) { b.x = G.dx; b.y = G.dy; } b.vx = b.vy = 0; }
        b.x += b.vx * dt; b.y += b.vy * dt; b.rot += b.vx * dt * .13;
        const want = docked ? G.rb : G.rs; b.r += (want - b.r) * (calm ? 1 : 1 - Math.exp(-9 * dt));
        if (intro <= 0 || calm) {   // table edges
          if (b.x < G.L + b.r) { b.x = G.L + b.r; b.vx = Math.abs(b.vx) * .42; } else if (b.x > G.R - b.r) { b.x = G.R - b.r; b.vx = -Math.abs(b.vx) * .42; }
          if (b.y < G.T + b.r) { b.y = G.T + b.r; b.vy = Math.abs(b.vy) * .42; } else if (b.y > G.Bt - b.r) { b.y = G.Bt - b.r; b.vy = -Math.abs(b.vy) * .42; }
        }
      }
      if (intro <= 0) for (let a = 0; a < B.length; a++) for (let c2 = a + 1; c2 < B.length; c2++) {   // they nudge each other
        const p = B[a], q = B[c2]; let dx = q.x - p.x, dy = q.y - p.y; const d = Math.hypot(dx, dy) || .01, min = p.r + q.r + 4;
        if (d >= min) continue; dx /= d; dy /= d;
        const mp = p.held ? 30 : p.i === dk ? 7 : 1, mq = q.held ? 30 : q.i === dk ? 7 : 1, ov = min - d, tp = mq / (mp + mq), tq = mp / (mp + mq);
        p.x -= dx * ov * tp; p.y -= dy * ov * tp; q.x += dx * ov * tq; q.y += dy * ov * tq;
        const rel = (q.vx - p.vx) * dx + (q.vy - p.vy) * dy; if (rel < 0) { const j = -1.35 * rel / (1 / mp + 1 / mq); p.vx -= j / mp * dx; p.vy -= j / mp * dy; q.vx += j / mq * dx; q.vy += j / mq * dy; }
      }
      let nearRing = false;
      for (const b of B) {
        const dd = Math.hypot(b.x - G.dx, b.y - G.dy), sp = Math.hypot(b.vx, b.vy);
        if (b.i !== dk && !b.held && dk < 0 && intro <= 0 && dd < G.rb * .62 && sp < 900) setDock(b.i);
        if (b.held && b.i !== dk && dd < G.rb * 1.05) nearRing = true;
        if (sp > 3 || Math.abs((b.i === dk ? G.rb : G.rs) - b.r) > .3 || b.held || (b.i === dk && dd > .4)) moving = true;
      }
      draw();
      dock.classList.toggle('near', nearRing);
      const e = 1 - Math.pow(.002, dt); lx += (ltx - lx) * e; ly += (lty - ly) * e; light.style.transform = `translate3d(${lx}px,${ly}px,0)`;
      if (Math.abs(ltx - lx) + Math.abs(lty - ly) > .5) moving = true;
      if ((moving || intro > 0) && vis) raf = requestAnimationFrame(frame); else raf = 0;
    }
    function kick() { if (!raf && vis && started) { last = performance.now(); raf = requestAnimationFrame(frame); } }
    function begin() {   // things slide in, then the first one docks by itself: that is the demonstration
      if (calm) { setDock(0); draw(); return; }
      intro = 1.7; kick(); clearTimeout(demoT);
      demoT = setTimeout(() => { if (dk < 0 && !B.some(b => b.held)) setDock(0); }, 1500);
    }
    function useSet(name) {
      if (name === set || switching || !started) return; switching = true; clearTimeout(demoT);
      set = name; D = SETS[name]; bD.setAttribute('aria-pressed', name === 'drinks'); bF.setAttribute('aria-pressed', name === 'food');
      cuet.textContent = name === 'drinks' ? 'Drag a cup into the ring' : 'Drag a plate into the ring';
      const apply = () => { dress(); dk = -1; label(); place(); draw(); play.classList.remove('swapping'); switching = false; begin(); };
      if (calm) apply(); else { play.classList.add('swapping'); setTimeout(apply, 280); }
    }
    bD.onclick = () => useSet('drinks'); bF.onclick = () => useSet('food');
    B.forEach(b => {
      b.el.addEventListener('pointerdown', ev => {
        if (ev.button || switching) return; ev.preventDefault(); b.el.setPointerCapture(ev.pointerId); touch(); intro = 0;
        const r = play.getBoundingClientRect(); b.held = { id: ev.pointerId, ox: ev.clientX - r.left - b.x, oy: ev.clientY - r.top - b.y, tx: b.x, ty: b.y, sx: ev.clientX, sy: ev.clientY, moved: false }; kick();
      });
      b.el.addEventListener('pointermove', ev => {
        const h = b.held; if (!h || ev.pointerId !== h.id) return; const r = play.getBoundingClientRect();
        h.tx = ev.clientX - r.left - h.ox; h.ty = ev.clientY - r.top - h.oy;
        if (Math.hypot(ev.clientX - h.sx, ev.clientY - h.sy) > 7) h.moved = true;
        if (b.i === dk && Math.hypot(b.x - G.dx, b.y - G.dy) > G.rb * .7) { dk = -1; label(); }   // pulled out of the ring
        kick();
      });
      const up = ev => {
        const h = b.held; if (!h || ev.pointerId !== h.id) return; b.held = null;
        if (!h.moved && ev.type === 'pointerup') setDock(b.i);   // a plain click sends it to the ring
        else { const qx = b.x + b.vx * .16, qy = b.y + b.vy * .16; if (Math.hypot(qx - G.dx, qy - G.dy) < G.rb * .95) setDock(b.i); }
        kick();
      };
      b.el.addEventListener('pointerup', up); b.el.addEventListener('pointercancel', up);
      b.el.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); touch(); setDock(b.i); } });
    });
    play.addEventListener('pointermove', ev => { if (ev.pointerType !== 'mouse' || calm) return; const r = play.getBoundingClientRect(); ltx = ev.clientX - r.left; lty = ev.clientY - r.top; kick(); });
    addEventListener('resize', () => measure(false));
    ringText('Coffee'); measure(true);
    lx = ltx = G.dx - 180; ly = lty = G.dy - 200; light.style.transform = `translate3d(${lx}px,${ly}px,0)`;
    nearFns.menu = dress;
    hooks.menu = v => { vis = v; if (!v) return; if (!started) { started = true; measure(true); begin(); } else kick(); };
    api.table = { setDock, useSet, get dk() { return dk; }, get set() { return set; }, get table() { return room.style.getPropertyValue('--table'); }, pos: i => [Math.round(B[i].x), Math.round(B[i].y), Math.round(B[i].r)], get G() { return G; }, get moving() { return !!raf; } };
  })();

  /* ---------- 4. taken apart ---------- */
  (function apart() {
    // parts: where each floating part sits in the taken-apart picture (fractions of its height), its name and a note
    const D = [
      { k: 'hotchoc', name: 'Hot chocolate', ghost: 'HOT\nCHOCOLATE', line: 'Five parts. The chocolate comes classic, orange, Nutella or Snickers.', cy: .59, sc: .96,
        parts: [[.04, .197, 'Chocolate shavings', 'the last touch'], [.197, .39, 'Whipped cream', 'a tall swirl of it'], [.39, .50, 'Melted chocolate', 'four kinds to pick from'], [.50, .623, 'Steamed milk', 'with fine foam'], [.623, .96, 'The brown cup', 'ours, with the gold seal']] },
      { k: 'icedcoffee', name: 'Cold coffee', ghost: 'COLD\nCOFFEE', line: 'Five parts, and most of them are cold. Good news for Hyderabad.', cy: .566, sc: 1.06,
        parts: [[.04, .267, 'Cold cream', 'the swirl on top'], [.267, .38, 'Double espresso', 'the reason you came'], [.38, .522, 'Ice', 'lots of it'], [.522, .643, 'Cold milk', 'and plenty'], [.643, .965, 'A tall glass', 'holds it together']] },
      { k: 'shake', name: 'Chocolate shake', ghost: 'CHOCOLATE\nSHAKE', line: 'Five parts. The cherry is the important one.', cy: .495, sc: .9,
        parts: [[.04, .173, 'A cherry', 'not optional'], [.173, .314, 'Whipped cream', 'with chocolate drizzle'], [.314, .442, 'Chocolate ice cream', 'two scoops'], [.442, .618, 'Milk and chocolate sauce', 'blended thick'], [.618, .96, 'A footed glass', 'tall for a reason']] }
    ];
    const rig = $('a-rig'), zone = $('a-zone'), cue = $('a-cue'), cuet = $('a-cuet'), ghost = $('a-ghost'), swap = $('a-swap'), pname = $('a-name'), pline = $('a-line'), pick = $('a-pick');
    const whole = new Image(); whole.className = 'whole'; whole.alt = ''; whole.draggable = false; rig.appendChild(whole);
    const bands = [], tags = [];
    for (let i = 0; i < 5; i++) {
      const b = document.createElement('div'); b.className = 'band'; rig.appendChild(b); bands.push(b);
      const t = document.createElement('div'); t.className = 'tag'; t.innerHTML = '<i></i><div><b></b><span></span></div>'; rig.appendChild(t); tags.push(t);
    }
    const btns = D.map((d, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'pill'; b.textContent = d.name; b.onclick = () => choose(i); pick.appendChild(b); return b; });
    const tog = document.createElement('button'); tog.type = 'button'; tog.className = 'pill tog'; tog.onclick = () => { touch(); cue.classList.add('off'); setOpen(!open); }; pick.appendChild(tog);
    let cur = -1, H = 0, open = false, goal = 0, drag = null, touched = false, raf = 0, last = 0, clock = 0, px = 0, tx = 0, vis = false, busy = false, ready = false, started = false;
    const e = [0, 0, 0, 0, 0], v = [0, 0, 0, 0, 0];
    const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
    function touch() { touched = true; }
    function say() {
      tog.textContent = open ? 'Put it back together' : 'Take it apart';
      cuet.textContent = coarse ? (open ? 'Tap to close it' : 'Tap to take it apart') : (open ? 'Drag up to close it' : 'Drag down to take it apart');
    }
    function setOpen(o) { open = o; goal = o ? 1 : 0; say(); rig.setAttribute('aria-label', D[cur].name + (o ? ', taken apart: ' + D[cur].parts.map(p => p[2]).join(', ') : ', in one piece')); kick(); }
    function layout() {
      if (cur < 0) return;
      H = rig.getBoundingClientRect().height; const d = D[cur];
      d.parts.forEach((p, i) => {
        bands[i].style.top = (p[0] * H) + 'px'; bands[i].style.height = ((p[1] - p[0]) * H + 1) + 'px';
        bands[i].style.backgroundSize = `100% ${H}px`; bands[i].style.backgroundPosition = `0 ${-p[0] * H}px`;
        tags[i].style.top = ((p[0] + p[1]) / 2 * H - 20) + 'px';
      });
      whole.style.transformOrigin = `50% ${d.cy * 100}%`;
      render();
    }
    function show(i) {
      cur = i; const d = D[i];
      if (ready) { whole.src = `${M}g18/a-${d.k}.jpg`; bands.forEach(b => b.style.backgroundImage = `url(${M}g18/x-${d.k}.jpg)`); }
      bands.forEach((b, j) => { tags[j].querySelector('b').textContent = d.parts[j][2]; tags[j].querySelector('span').textContent = d.parts[j][3]; });
      btns.forEach((b, j) => b.setAttribute('aria-pressed', j === i));
      pname.textContent = d.name; pline.textContent = d.line; ghost.textContent = d.ghost;
      layout();
    }
    function choose(i) {
      if (i === cur || busy) return; touch();
      if (calm) { show(i); setOpen(true); for (let j = 0; j < 5; j++) e[j] = 1; render(); return; }
      busy = true; setOpen(false); swap.classList.add('out'); ghost.classList.add('out');
      const pre = new Image(); pre.src = `${M}g18/x-${D[i].k}.jpg`;
      setTimeout(() => { whole.style.transition = 'opacity .22s ease-out'; whole.style.opacity = 0; }, 420);
      setTimeout(() => { show(i); swap.classList.remove('out'); ghost.classList.remove('out'); whole.style.transition = ''; busy = false; setOpen(true); }, 660);
    }
    function render() {
      const d = D[cur]; let avg = 0;
      for (let i = 0; i < 5; i++) {
        const p = d.parts[i], c = (p[0] + p[1]) / 2, x = e[i]; avg += x / 5;
        const bob = calm ? 0 : Math.sin(clock * .9 + i * 1.7) * 5 * clamp(x, 0, 1), sway = px * (i % 2 ? 9 : -9) * clamp(x, 0, 1);
        const y = (d.cy - c) * H * (1 - x) + bob, s = 1.22 - .22 * Math.min(x, 1.04);
        bands[i].style.transform = `translate3d(${sway}px,${y}px,0) scale(${s})`;
        bands[i].style.opacity = ss(.06, .42, x);
        const o = ss(.72, .97, x); tags[i].style.opacity = o; tags[i].style.transform = `translate3d(${sway + (1 - o) * -14}px,${y}px,0)`;
      }
      if (!busy || whole.style.transition === '') whole.style.opacity = 1 - ss(.04, .34, avg);
      whole.style.transform = `scale(${d.sc * (1 + .05 * clamp(avg, 0, 1))})`;
    }
    function frame(t) {
      const dt = Math.min(.034, (t - last) / 1000 || .016); last = t; clock += dt;
      let moving = false; const g = drag && drag.on ? drag.t : goal;
      for (let i = 0; i < 5; i++) {
        if (calm) { e[i] = g; v[i] = 0; continue; }
        const k = (drag && drag.on ? 420 : 150) - i * 13, zeta = drag && drag.on ? 1 : .62, c = 2 * zeta * Math.sqrt(k);
        v[i] += (-k * (e[i] - g) - c * v[i]) * dt; e[i] += v[i] * dt;
        if (Math.abs(e[i] - g) > .0008 || Math.abs(v[i]) > .004) moving = true;
      }
      px += (tx - px) * (1 - Math.pow(.001, dt)); if (Math.abs(tx - px) > .002) moving = true;
      render();
      // keep the idle float going only while it is open and on screen
      if (moving || (drag && drag.on) || (!calm && open && vis)) raf = requestAnimationFrame(frame); else raf = 0;
    }
    function kick() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }
    zone.addEventListener('pointerdown', ev => { if (ev.button || busy) return; drag = { id: ev.pointerId, y: ev.clientY, x: ev.clientX, t0: open ? 1 : 0, t: open ? 1 : 0, on: false, touch: ev.pointerType !== 'mouse', ly: ev.clientY, lt: ev.timeStamp, vy: 0 }; });
    zone.addEventListener('pointermove', ev => {
      if (ev.pointerType === 'mouse' && !calm) { const r = rig.getBoundingClientRect(); tx = clamp((ev.clientX - r.left - r.width / 2) / 320, -1, 1); if (open) kick(); }
      if (!drag || ev.pointerId !== drag.id || drag.touch) return;
      const dy = ev.clientY - drag.y;
      if (!drag.on) { if (Math.abs(dy) < 6) return; drag.on = true; zone.setPointerCapture(ev.pointerId); zone.classList.add('grab'); touch(); cue.classList.add('off'); }
      let t = drag.t0 + dy / (H * .36);
      if (t < 0) t *= .25; else if (t > 1) t = 1 + (t - 1) * .25;   // rubber band past either end
      const dtm = Math.max(1, ev.timeStamp - drag.lt); drag.vy = drag.vy * .6 + ((ev.clientY - drag.ly) / dtm * 1000 / (H * .36)) * .4; drag.ly = ev.clientY; drag.lt = ev.timeStamp;
      drag.t = t; kick();
    });
    const end = ev => {
      if (!drag || ev.pointerId !== drag.id) return; const d = drag; drag = null; zone.classList.remove('grab');
      if (d.on) setOpen(d.t + d.vy * .18 > .5);
      else if (ev.type === 'pointerup' && Math.abs(ev.clientY - d.y) < 10 && Math.abs(ev.clientX - d.x) < 10) { touch(); cue.classList.add('off'); setOpen(!open); }
    };
    zone.addEventListener('pointerup', end); zone.addEventListener('pointercancel', end);
    zone.addEventListener('pointerleave', () => { tx = 0; });
    addEventListener('resize', layout);
    rig.setAttribute('role', 'img');
    show(0); say();
    nearFns.inside = () => { ready = true; show(cur); };
    hooks.inside = vv => {
      vis = vv; if (!vv) return;
      if (!started) {   // it opens itself once, the first time you reach it
        started = true;
        if (calm) { for (let i = 0; i < 5; i++) e[i] = 1; setOpen(true); render(); cue.classList.remove('off'); }
        else setTimeout(() => { if (touched) return; setOpen(true); setTimeout(() => { if (!touched) cue.classList.remove('off'); }, 900); }, 450);
      } else kick();
    };
    api.apart = { setOpen, choose, get open() { return open; }, get e() { return e.map(x => +x.toFixed(3)); }, get cur() { return cur; }, get busy() { return busy; } };
  })();

  /* ---------- 5. perfect pour ---------- */
  (function pour() {
    // rate: glass per second at full flow. lag: seconds the pour keeps running after you let go.
    const D = [
      { name: 'Espresso', note: 'Short and fast. Let go early.', c: '#3b1c0b', f: '#c8894a', rate: .50, lag: .14, target: .34 },
      { name: 'Cappuccino', note: 'Steady pour, foam on top.', c: '#9a6a43', f: '#f4e6cf', rate: .56, lag: .22, target: .70 },
      { name: 'Hot chocolate', note: 'Thick. It keeps running after you let go.', c: '#4d2413', f: '#7a4a30', rate: .46, lag: .42, target: .80 },
      { name: 'Blue lagoon', note: 'Thin and quick. Watch your timing.', c: '#1e9be6', f: '#8fd6ff', rate: .86, lag: .12, target: .58 },
      { name: 'Chocolate shake', note: 'Slowest of all, and it does not stop fast.', c: '#7b4b36', f: '#b98a70', rate: .40, lag: .62, target: .88 }
    ];
    const room = $('pour'), col = $('p-col'), fill = $('p-fill'), foam = $('p-foam'), mark = $('p-mark'), stream = $('p-stream'), mo = $('p-mo'), say = $('p-say'), hold = $('p-hold'), holdt = $('p-holdt'), spout = $('p-spout'), queue = $('p-queue'), snd = $('snd');
    const MO = { wave: M + 'g17/mo-wave.webp', cheer: M + 'g17/mo-cheer.webp', oops: M + 'g17/mo-oops.webp' };
    let i = 0, lvl = 0, flow = 0, state = 'idle', score = 0, last = 0, geo = null, buzz = 0, raf = 0, vis = false, greeted = false;
    // sound: a few short synthesised notes, off until asked for
    let ctx = null, on = false;
    function tone(freq, dur, type, vol) {
      if (!on || !ctx) return; const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
      o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t); g.gain.setValueAtTime(vol || .12, t); g.gain.exponentialRampToValueAtTime(.0001, t + (dur || .12));
      o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + (dur || .12) + .02);
    }
    const chord = (list, gap) => list.forEach((f, k) => setTimeout(() => tone(f, .16, 'triangle'), k * (gap || 70)));
    snd.addEventListener('click', () => { on = !on; if (on && !ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (_) { on = false; } } snd.textContent = on ? 'Sound on' : 'Sound off'; snd.setAttribute('aria-pressed', on); if (on) tone(660, .08); });
    function best(s) { let b = 0; try { b = +localStorage.getItem('cm-pour-best') || 0; } catch (_) {} if (s > b) { b = s; try { localStorage.setItem('cm-pour-best', b); } catch (_) {} } return b; }

    function measure() {
      const s = room.getBoundingClientRect(), g = col.getBoundingClientRect(), sp = spout.getBoundingClientRect();
      if (!g.height) return;
      geo = { tip: sp.bottom - s.top - sp.height * .02, floor: g.top - s.top + g.height * .805, span: g.height * .755 };
      stream.style.top = geo.tip + 'px'; stream.style.height = (geo.floor - geo.tip) + 'px';
    }
    function btn(mode) { hold.classList.toggle('down', mode === 'down'); hold.classList.toggle('wait', mode === 'wait'); holdt.textContent = mode === 'down' ? 'Let go on the line' : mode === 'wait' ? 'Next one coming' : 'Hold to pour'; }
    function setup() {
      const d = D[i]; lvl = 0; flow = 0; state = 'idle';
      fill.style.background = d.c; foam.style.background = d.f; stream.style.background = d.c;
      $('p-dl').style.background = $('p-dr').style.background = $('p-pud').style.background = d.c;
      mark.style.top = (5 + (1 - d.target) * 75.5) + '%';
      $('p-no').textContent = 'Order ' + (i + 1) + ' of 5'; $('p-tname').textContent = d.name; $('p-note').textContent = d.note;
      [...queue.children].forEach((p, k) => { p.className = k < i ? 'done' : k === i ? 'now' : ''; if (k >= i) p.lastElementChild.textContent = k === i ? 'now' : ''; });
      col.classList.remove('spilled'); btn('idle'); draw();
    }
    function draw() {
      fill.style.transform = 'translateY(' + ((1 - Math.min(lvl, 1)) * 100).toFixed(2) + '%)';
      if (geo) { const len = geo.floor - geo.tip, surf = len - Math.min(lvl, 1) * geo.span; stream.style.transform = flow > .01 ? 'scaleY(' + (surf / len).toFixed(4) + ') scaleX(' + (.45 + .55 * Math.min(1, flow / D[i].rate)).toFixed(2) + ')' : 'scaleY(0)'; }
    }
    function face(k, cls) { mo.src = MO[k]; mo.classList.remove('hop', 'shake'); void mo.offsetWidth; if (cls) mo.classList.add(cls); }
    function talk(text, pts) { say.textContent = text; if (pts != null) { const em = document.createElement('em'); em.textContent = '+' + pts; say.append(em); } say.classList.add('on'); }
    function judge(spilt) {
      state = 'judged'; room.classList.remove('pouring'); btn('wait');
      const d = D[i], err = Math.abs(lvl - d.target);
      const pts = spilt ? 0 : err <= .018 ? 100 : Math.max(0, Math.round(100 - (err - .018) * 480));
      const short = lvl < d.target;
      const word = spilt ? 'Spilled it.' : pts === 100 ? 'Perfect pour!' : pts >= 80 ? 'So close.' : pts >= 45 ? (short ? 'A bit short.' : 'A bit much.') : (short ? 'Way short.' : 'Way over.');
      score += pts; $('p-score').textContent = String(score).padStart(3, '0'); queue.children[i].lastElementChild.textContent = pts;
      talk(word, pts);
      if (spilt) { col.classList.add('spilled'); face('oops', 'shake'); tone(140, .3, 'sawtooth', .08); }
      else if (pts >= 80) { face('cheer', 'hop'); chord(pts === 100 ? [660, 880, 1320] : [660, 880]); }
      else if (pts < 45) { face('oops', 'shake'); tone(200, .2, 'square', .06); }
      else { face('wave', 'hop'); tone(520, .12); }
      setTimeout(next, calm ? 900 : 1500);
    }
    function next() {
      say.classList.remove('on');
      if (i === D.length - 1) return finish();
      col.classList.add('out');
      setTimeout(() => { i++; col.classList.remove('out'); col.classList.add('in'); setup(); face('wave'); void col.offsetWidth; col.classList.remove('in'); }, calm ? 0 : 420);
    }
    function finish() {
      state = 'done';
      const b = best(score);
      $('p-final').textContent = score;
      $('p-rank').textContent = score >= 450 ? 'Head barista' : score >= 350 ? 'Barista' : score >= 220 ? 'Trainee' : 'Maybe stick to ordering';
      $('p-best').textContent = score >= b ? 'That is your best yet.' : 'Your best: ' + b;
      $('p-endmo').src = score >= 220 ? MO.cheer : MO.oops;
      $('p-end').hidden = false; chord([523, 659, 784, 1047], 90); $('p-again').focus({ preventScroll: true });
    }
    function restart() { i = 0; score = 0; $('p-score').textContent = '000'; $('p-end').hidden = true; face('wave'); setup(); hold.focus({ preventScroll: true }); }
    function down() { if (state !== 'idle') return; if (!geo) measure(); state = 'pour'; say.classList.remove('on'); room.classList.add('pouring'); btn('down'); }
    function up() { if (state === 'pour') { state = 'settle'; room.classList.remove('pouring'); btn('wait'); } }
    function tick(t) {
      const dt = Math.min(.05, (t - last) / 1000); last = t; const d = D[i];
      if (state === 'pour') { flow = Math.min(d.rate, flow + d.rate * dt / .2); if ((buzz += dt) > .09) { buzz = 0; tone(180 + lvl * 260, .07, 'sine', .04); } }
      else if (state === 'settle') { flow = Math.max(0, flow - d.rate * dt / d.lag); if (flow === 0) judge(false); }
      if (flow > 0 && (state === 'pour' || state === 'settle')) { lvl += flow * dt; if (lvl >= 1.02) { lvl = 1.02; flow = 0; judge(true); } }
      draw();
      raf = vis ? requestAnimationFrame(tick) : 0;
    }
    [hold, col].forEach(el => {
      el.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch (_) {} down(); });
      el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('lostpointercapture', up);
      el.addEventListener('contextmenu', e => e.preventDefault());
    });
    hold.addEventListener('keydown', e => { if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat) { e.preventDefault(); down(); } });
    hold.addEventListener('keyup', e => { if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); up(); } });
    hold.addEventListener('blur', up); addEventListener('blur', up);
    $('p-again').addEventListener('click', restart);
    addEventListener('resize', measure);
    setup();
    nearFns.pour = () => Object.values(MO).forEach(s => { const im = new Image(); im.src = s; });
    hooks.pour = v => {
      vis = v; if (!v) { up(); return; }
      measure();
      if (!greeted) { greeted = true; setTimeout(() => { if (state === 'idle' && i === 0) talk('Hold the button. I\'ll watch.'); }, 500); }
      if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
    };
    api.pour = { down, up, measure, get state() { return state; }, get lvl() { return lvl; }, get score() { return score; }, get i() { return i; }, target: () => D[i].target, get running() { return !!raf; } };
  })();

  /* ---------- photographs: a little depth under the pointer, and clips that only play on screen ---------- */
  if (!calm && !coarse) document.querySelectorAll('[data-film]').forEach(f => {
    f.addEventListener('pointermove', e => { const r = f.getBoundingClientRect(); f.style.setProperty('--fx', (((e.clientX - r.left) / r.width - .5) * -22).toFixed(1) + 'px'); f.style.setProperty('--fy', (((e.clientY - r.top) / r.height - .5) * -16).toFixed(1) + 'px'); });
    f.addEventListener('pointerleave', () => { f.style.setProperty('--fx', '0px'); f.style.setProperty('--fy', '0px'); });
  });
  const reels = new IntersectionObserver(es => es.forEach(e => { const v = e.target; if (e.isIntersecting && !calm) { const p = v.play(); if (p && p.catch) p.catch(() => {}); } else v.pause(); }), { threshold: .2 });
  document.querySelectorAll('video[data-reel]').forEach(v => reels.observe(v));

  /* ---------- open or closed, by Hyderabad time ---------- */
  (function hours() {
    let m; try { const p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date()); m = (+p.find(x => x.type === 'hour').value % 24) * 60 + +p.find(x => x.type === 'minute').value; } catch (_) { return; }
    const b = m >= 420 || m < 180, h = m >= 630 && m < 1380;
    const put = (el, open, yes, no) => { if (!el) return; el.hidden = false; el.classList.toggle('shut', !open); el.lastElementChild.textContent = open ? yes : no; };
    put($('s-b'), b, 'Open now, till 3 am', 'Closed right now. Back at 7 am');
    put($('s-h'), h, 'Open now, till 11 pm', 'Closed right now. Opens 10:30 am');
    put($('now'), b, 'Open now', 'Opens 7 am');
  })();

  /* ---------- start watching ---------- */
  Object.keys(theme).forEach(id => { const el = $(id); if (!el) return; mid.observe(el); seen.observe(el); near.observe(el); });
  const rv = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); rv.unobserve(e.target); } }), { threshold: .2 });
  document.querySelectorAll('.rv').forEach(el => rv.observe(el));
  Object.defineProperties(api, { active: { get: () => active }, page: { get: () => root.style.getPropertyValue('--page') } });
  window.__site = api;
})();
