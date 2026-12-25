/* Coffee & More, the full site. No libraries. No scroll listeners: sections report themselves with IntersectionObserver,
   one shared frame loop plays the scroll-driven parts (and only runs while one of them is on screen),
   and every other animation loop stops when it has settled or its section is off screen. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id), M = '../media/';
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, small = matchMedia('(max-width: 860px)'), coarse = matchMedia('(pointer: coarse)').matches;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const hooks = {}, liveFns = {}, nearFns = {}, api = {};

  /* ---------- the stage: one backdrop behind everything, dissolving from scene to scene ---------- */
  const secs = [...document.querySelectorAll('[data-stage]')], layers = {};
  document.querySelectorAll('.st').forEach(l => { layers[l.dataset.st] = l; });
  const links = [...document.querySelectorAll('.nav li a')], clock = $('clock'), video = $('st-video');
  let active = '', stageNow = '', zTop = 1, offT = 0, clockT = 0;
  function loadLayer(name) { const l = layers[name]; if (l && l.dataset.bg) { l.style.backgroundImage = `url(${l.dataset.bg})`; delete l.dataset.bg; } }
  function reel() {   // the street clip only runs while the night is on stage
    if (!video) return;
    if (stageNow === 'night' && !calm && video.getAttribute('src')) { const p = video.play(); if (p && p.catch) p.catch(() => {}); } else video.pause();
  }
  function setStage(name) {
    if (name === stageNow || !layers[name]) return;
    stageNow = name; loadLayer(name);
    const l = layers[name]; l.style.zIndex = ++zTop; l.classList.add('on');   // the new scene fades in on top; the old one stays lit underneath until it is covered
    clearTimeout(offT); offT = setTimeout(() => { for (const k in layers) if (k !== stageNow) layers[k].classList.remove('on'); }, calm ? 0 : 1450);
    reel();
  }
  function setClock(t) {
    if (!clock || !t || clock.textContent === t) return;
    clearTimeout(clockT);
    if (calm) { clock.textContent = t; return; }
    clock.classList.add('out'); clockT = setTimeout(() => { clock.textContent = t; clock.classList.remove('out'); }, 240);
  }
  function setLive(el) {
    if (active === el.id) return;
    const was = active; active = el.id;
    secs.forEach(s => s.classList.toggle('live', s === el));
    setStage(el.dataset.stage); setClock(el.dataset.hour);
    links.forEach(a => a.getAttribute('href') === '#' + active ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
    if (liveFns[was]) liveFns[was](false); if (liveFns[active]) liveFns[active](true);
  }
  const line = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) setLive(e.target); }), { rootMargin: '-50% 0px -50% 0px' });
  const seen = new IntersectionObserver(es => es.forEach(e => {
    e.target.classList.toggle('away', !e.isIntersecting);
    const f = hooks[e.target.id]; if (f) f(e.isIntersecting);
  }), { threshold: .12 });
  // a section gets ready (loads its pictures) one screen before it arrives
  const near = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; near.unobserve(e.target); loadLayer(e.target.dataset.stage); const f = nearFns[e.target.id]; if (f) f(); }), { rootMargin: '100% 0px 100% 0px' });
  if (video) {
    video.addEventListener('playing', () => video.classList.add('playing'));
    addEventListener('load', () => { if (calm) return; video.src = video.dataset.src; reel(); });
  }

  /* ---------- scroll-played motion: one frame loop, alive only while a scrubbed section is on screen ---------- */
  const scrubs = new Map(), onScreen = new Set();
  let ticking = 0, lastY = -1, lastH = 0;
  function tick() {
    const y = scrollY, h = innerHeight;
    if (y !== lastY || h !== lastH) { lastY = y; lastH = h; onScreen.forEach(el => scrubs.get(el)(el.getBoundingClientRect(), h)); }
    ticking = onScreen.size ? requestAnimationFrame(tick) : 0;
  }
  const scrubIO = new IntersectionObserver(es => {
    es.forEach(e => e.isIntersecting ? onScreen.add(e.target) : onScreen.delete(e.target));
    lastY = -1;   // whatever just came on screen gets one update even if the page is not moving
    if (onScreen.size && !ticking) ticking = requestAnimationFrame(tick);
  });
  const scrub = (el, fn) => { if (calm || !el) return; scrubs.set(el, fn); scrubIO.observe(el); };

  /* ---------- 1. the hook: the headline lifts away and the camera leans in as you leave ---------- */
  (function hero() {
    const sec = $('top'), box = sec.querySelector('.hero-in'), kb = layers.night.querySelector('.kb');
    scrub(sec, (r, h) => {
      const p = clamp(-r.top / h, 0, 1);
      box.style.transform = `translate3d(0,${(-p * 110).toFixed(1)}px,0)`; box.style.opacity = (1 - clamp(p * 1.7, 0, 1)).toFixed(3);
      kb.style.transform = `scale(${(1.03 + p * .07).toFixed(4)})`;
    });
  })();

  /* ---------- 2. the story: the sentence lights up word by word, the pictures drift at their own speeds ---------- */
  (function story() {
    const sec = $('hello'), say = $('say'), pics = sec.querySelector('.story-pics'), ws = [];
    (function wrap(node) {   // every word gets its own span; bold words keep their weight
      [...node.childNodes].forEach(c => {
        if (c.nodeType === 3) {
          const f = document.createDocumentFragment();
          c.textContent.split(/(\s+)/).forEach(t => { if (!t) return; if (/^\s+$/.test(t)) { f.append(' '); return; } const sp = document.createElement('span'); sp.className = 'w'; sp.textContent = t; ws.push(sp); f.append(sp); });
          c.replaceWith(f);
        } else if (c.nodeType === 1) wrap(c);
      });
    })(say);
    let lit = -1, lastP = '';
    function light(n) { if (n === lit) return; lit = n; ws.forEach((w, i) => w.classList.toggle('lit', i < n)); }
    if (calm) { light(ws.length); return; }
    scrub(sec, (r, h) => {
      const s = say.getBoundingClientRect(), p = (h * .84 - s.top) / (h * .42 + s.height);
      light(Math.round(clamp(p, 0, 1) * (ws.length + 1)));
      const q = pics.getBoundingClientRect(), v = clamp((q.top + q.height / 2 - h / 2) / h, -1, 1).toFixed(3);
      if (v !== lastP) pics.style.setProperty('--p', lastP = v);
    });
    api.story = { get lit() { return lit; }, get words() { return ws.length; } };
  })();

  /* ---------- 5. worlds: five photographs take turns on the stage, by themselves ---------- */
  (function worlds() {
    const D = [
      { k: 'home', name: 'Home', line: 'Your usual, in the brown cup. Two houses in Hyderabad, lights on till 3 am.' },
      { k: 'hotchoc', name: 'Cocoa Alps', line: 'Hot chocolate, four ways: classic, orange, Nutella or Snickers. Yes, Snickers.' },
      { k: 'cappuccino', name: 'Foam Hills', line: 'Cappuccino. The foam is the best part and you know it.' },
      { k: 'shake', name: 'Shake Fair', line: 'Chocolate shake. One of fifteen on the menu, so pace yourself.' },
      { k: 'espresso', name: 'Mount Crema', line: 'Double espresso. For the 2 am deadline crowd.' }
    ];
    const n = D.length, DUR = 5600, sec = $('worlds'), layer = layers.world, pick = $('w-pick'), swap = $('w-swap'), pname = $('w-name'), pline = $('w-line');
    const imgs = [];
    const btns = D.map((d, i) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', d.name); b.innerHTML = '<i></i>'; b.onclick = () => show(i); pick.appendChild(b); return b; });
    let cur = -1, zi = 1, timer = 0, offT2 = 0, on = false, down = null;
    const load = i => { if (imgs[i]) return; const im = imgs[i] = new Image(); im.alt = ''; im.decoding = 'async'; im.src = `${M}site/wp-${D[i].k}.webp`; layer.appendChild(im); };
    function run() {   // the bar under the current world fills, then the next one comes
      clearTimeout(timer); btns.forEach((b, j) => { b.classList.remove('run'); b.classList.toggle('done', j < cur); b.setAttribute('aria-pressed', j === cur); });
      if (!on || calm) { btns[cur].classList.add('done'); return; }
      void btns[cur].offsetWidth; btns[cur].classList.add('run');
      timer = setTimeout(() => show((cur + 1) % n), DUR);
    }
    function show(i) {
      i = (i + n) % n; load(i); load((i + 1) % n);
      if (i !== cur) {
        cur = i; const im = imgs[i]; im.style.zIndex = ++zi; im.classList.add('on');
        clearTimeout(offT2); offT2 = setTimeout(() => imgs.forEach((o, j) => o && j !== cur && o.classList.remove('on')), calm ? 0 : 1300);
        const set = () => { pname.textContent = D[i].name; pline.textContent = D[i].line; swap.classList.remove('out'); };
        if (calm || !pname.textContent) set(); else { swap.classList.add('out'); setTimeout(set, 200); }
      }
      run();
    }
    pick.addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); const j = (cur + (e.key === 'ArrowRight' ? 1 : -1) + n) % n; show(j); btns[j].focus(); } });
    // a sideways swipe or drag also changes the world
    sec.addEventListener('pointerdown', e => { if (!e.button) down = { x: e.clientX, y: e.clientY }; });
    sec.addEventListener('pointerup', e => { if (!down) return; const dx = e.clientX - down.x, dy = e.clientY - down.y; down = null; if (Math.abs(dx) > 46 && Math.abs(dx) > Math.abs(dy) * 1.4) show(cur + (dx < 0 ? 1 : -1)); });
    sec.addEventListener('pointercancel', () => { down = null; });
    document.addEventListener('visibilitychange', () => { if (document.hidden) clearTimeout(timer); else if (on) run(); });
    nearFns.worlds = () => { load(0); load(1); if (cur < 0) show(0); };
    liveFns.worlds = v => { on = v; if (cur < 0) show(0); else run(); };
    api.worlds = { go: show, get cur() { return cur; }, get name() { return pname.textContent; }, get on() { return on; } };
  })();

  /* ---------- 3. the table ---------- */
  (function table() {
    const SETS = {
      drinks: [
        { src: 'site/c-cappuccino', name: 'Cappuccino', line: 'Foam first, coffee right behind it. Poured from 7 in the morning.' },
        { src: 'site/c-espresso', name: 'Double espresso', line: 'Small cup, long night. We pour these till 3 am.' },
        { src: 'site/c-hotchoc', name: 'Hot chocolate', line: 'Comes four ways: classic, orange, Nutella or Snickers.' },
        { src: 'site/c-icedcoffee', name: 'Cold coffee', line: 'Cold, creamy, and usually gone before the ice melts.' },
        { src: 'site/c-boba', name: 'Brown sugar boba', line: 'Milk tea, brown sugar, and pearls you have to chase with the straw.' },
        { src: 'site/c-shake', name: 'Chocolate shake', line: 'One of fifteen milkshakes. The cherry stays.' }
      ],
      food: [
        { src: 'site/p-waffle', name: 'Waffle', line: 'Hot off the iron, ice cream already melting. Do not offer anyone "a bite".' },
        { src: 'site/p-momos', name: 'Momos', line: 'Steamed, with the red chutney. There is never an even number, sorry.' },
        { src: 'site/p-pasta', name: 'Pasta', line: 'Creamy, saucy, and somehow always the first plate to go.' },
        { src: 'site/p-burger', name: 'Burger', line: 'Crispy chicken, melted cheese, fries on the side. Needs both hands.' },
        { src: 'site/p-fries', name: 'Loaded fries', line: 'Cheese on top, more cheese underneath. "For the table." Sure.' },
        { src: 'site/p-churros', name: 'Churros', line: 'Cinnamon sugar outside, chocolate for dipping. Double dipping allowed.' }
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
    lx = ltx = G.dx - 220; ly = lty = G.dy - 120; light.style.transform = `translate3d(${lx}px,${ly}px,0)`;
    nearFns.menu = () => { dress(); room.classList.add('rdy'); };
    hooks.menu = v => { vis = v; if (v) kick(); };
    liveFns.menu = v => { if (v && !started) { started = true; vis = true; measure(true); begin(); } };   // the cups slide in when the table takes the stage
    api.table = { setDock, useSet, get dk() { return dk; }, get set() { return set; }, pos: i => [Math.round(B[i].x), Math.round(B[i].y), Math.round(B[i].r)], get G() { return G; }, get moving() { return !!raf; } };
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
    const sec = $('inside'), rig = $('a-rig'), zone = $('a-zone'), ghost = $('a-ghost'), swap = $('a-swap'), pname = $('a-name'), pline = $('a-line'), pick = $('a-pick');
    const whole = new Image(); whole.className = 'whole'; whole.alt = ''; whole.draggable = false; rig.appendChild(whole);
    const bands = [], tags = [];
    for (let i = 0; i < 5; i++) {
      const b = document.createElement('div'); b.className = 'band'; rig.appendChild(b); bands.push(b);
      const t = document.createElement('div'); t.className = 'tag'; t.innerHTML = '<i></i><div><b></b><span></span></div>'; rig.appendChild(t); tags.push(t);
    }
    const btns = D.map((d, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'pill'; b.textContent = d.name; b.onclick = () => choose(i); pick.appendChild(b); return b; });
    let cur = -1, H = 0, open = false, goal = 0, want = calm ? 1 : 0, raf = 0, last = 0, clock = 0, px = 0, tx = 0, vis = false, busy = false, ready = false;
    const e = [0, 0, 0, 0, 0], v = [0, 0, 0, 0, 0];
    const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
    // "want" is how far open the scroll says the drink should be; while a new drink is being swapped in it closes first
    function aim() {
      const g = busy ? 0 : want; if (g === goal) return; goal = g;
      const o = g > .5; if (o !== open) { open = o; rig.setAttribute('aria-label', D[cur].name + (o ? ', taken apart: ' + D[cur].parts.map(p => p[2]).join(', ') : ', in one piece')); }
      kick();
    }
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
      if (i === cur || busy) return;
      if (calm) { show(i); for (let j = 0; j < 5; j++) e[j] = 1; render(); return; }
      busy = true; aim(); swap.classList.add('out'); ghost.classList.add('out');
      const pre = new Image(); pre.src = `${M}g18/x-${D[i].k}.jpg`;
      setTimeout(() => { whole.style.transition = 'opacity .22s ease-out'; whole.style.opacity = 0; }, 420);
      setTimeout(() => { show(i); swap.classList.remove('out'); ghost.classList.remove('out'); whole.style.transition = ''; busy = false; aim(); }, 660);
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
      let moving = false; const g = goal;
      for (let i = 0; i < 5; i++) {
        if (calm) { e[i] = g; v[i] = 0; continue; }
        const k = 170 - i * 14, c = 2 * .7 * Math.sqrt(k);
        v[i] += (-k * (e[i] - g) - c * v[i]) * dt; e[i] += v[i] * dt;
        if (Math.abs(e[i] - g) > .0008 || Math.abs(v[i]) > .004) moving = true;
      }
      px += (tx - px) * (1 - Math.pow(.001, dt)); if (Math.abs(tx - px) > .002) moving = true;
      render();
      // keep the idle float going only while it is open and on screen
      if (moving || (!calm && open && vis)) raf = requestAnimationFrame(frame); else raf = 0;
    }
    function kick() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }
    zone.style.pointerEvents = 'auto';
    zone.addEventListener('pointermove', ev => { if (ev.pointerType !== 'mouse' || calm) return; const r = rig.getBoundingClientRect(); tx = clamp((ev.clientX - r.left - r.width / 2) / 320, -1, 1); if (open) kick(); });
    zone.addEventListener('pointerleave', () => { tx = 0; });
    addEventListener('resize', layout);
    rig.setAttribute('role', 'img');
    show(0);
    if (calm) { for (let i = 0; i < 5; i++) e[i] = 1; goal = 1; open = true; render(); }
    nearFns.inside = () => { ready = true; show(cur); };
    hooks.inside = vv => { vis = vv; if (vv) kick(); };
    // the drink comes apart as the section rises into view, and goes back together if you scroll back up
    scrub(sec, (r, h) => { const t = small.matches ? zone.getBoundingClientRect().top : r.top; want = +smooth(.3, small.matches ? .82 : .94, (h * .86 - t) / (h * .86)).toFixed(3); aim(); });
    api.apart = { choose, setWant: w => { want = w; aim(); }, get open() { return open; }, get want() { return want; }, get e() { return e.map(x => +x.toFixed(3)); }, get cur() { return cur; }, get busy() { return busy; } };
  })();

  /* ---------- 5. perfect pour ---------- */
  (function pour() {
    // rate: glass per second at full flow. lag: seconds the pour keeps running after you let go.
    const D = [
      { name: 'Espresso', note: 'Short and fast. Let go early.', c: '#3b1c0b', f: '#c8894a', rate: .50, lag: .14, target: .34 },
      { name: 'Cappuccino', note: 'Steady pour, foam on top.', c: '#9a6a43', f: '#f4e6cf', rate: .56, lag: .22, target: .70 },
      { name: 'Hot chocolate', note: 'Thick. It keeps running after you let go.', c: '#4d2413', f: '#7a4a30', rate: .46, lag: .42, target: .80 },
      { name: 'Cold coffee', note: 'Thin and quick. Watch your timing.', c: '#7a4a2b', f: '#e2c9a6', rate: .86, lag: .12, target: .58 },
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
    nearFns.pour = () => { room.classList.add('rdy'); Object.values(MO).forEach(s => { const im = new Image(); im.src = s; }); };
    hooks.pour = v => {
      vis = v; if (!v) { up(); return; }
      measure();
      if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
    };
    liveFns.pour = v => { if (v && !greeted) { greeted = true; setTimeout(() => { if (state === 'idle' && i === 0) talk('Hold the button. I\'ll watch.'); }, 700); } };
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
  })();

  /* ---------- start watching ---------- */
  secs.forEach(el => { line.observe(el); seen.observe(el); near.observe(el); });
  const rv = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); rv.unobserve(e.target); } }), { threshold: .2 });
  document.querySelectorAll('.rv').forEach(el => rv.observe(el));
  Object.defineProperties(api, { active: { get: () => active }, stage: { get: () => stageNow }, ticking: { get: () => !!ticking } });
  window.__site = api;
})();
