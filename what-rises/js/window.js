/* What Rises: the window.
   Photographs sit behind a pane of steamed glass. The steam is a canvas: a blurred,
   whitened copy of each photograph, cut out by a mask. Wiping erases the mask. Water that
   a wipe pushes aside runs down. Left alone, the glass mists back. */
(function () {
  'use strict';
  var WR = window.WR, RM = WR.RM;
  var stage = document.getElementById('stage');
  if (!stage) return;
  var panes = [].slice.call(stage.querySelectorAll('.pane'));
  var canvas = stage.querySelector('.win__fog'), bar = document.getElementById('winbar'), hint = document.getElementById('winhint');

  /* ---------- the photograph, opened ---------- */
  var lb = document.getElementById('lb'), lbFig = lb.querySelector('.cond'), lbFog = lb.querySelector('.cond__fog'), lbImg = lb.querySelector('.cond__img'), lbCap = lb.querySelector('.lb__cap');
  function openPane(p) {
    if (!lb.showModal) { location.href = p.href; return; }
    lbFig.classList.remove('is-clear');
    lbFog.src = p.dataset.fog;
    lbFig.style.setProperty('--arn', p.dataset.ar || '.5625');
    lbImg.alt = p.querySelector('img').alt; lbImg.src = p.getAttribute('href');
    lbCap.textContent = p.dataset.cap;
    lb.showModal();
    if (WR.lenis) WR.lenis.stop();
    requestAnimationFrame(function () { WR.clearFig(lbFig); });
  }
  panes.forEach(function (p) { p.addEventListener('click', function (e) { e.preventDefault(); openPane(p); }); });
  lb.querySelector('.lb__close').addEventListener('click', function () { lb.close(); });
  lb.addEventListener('click', function (e) { if (e.target === lb) lb.close(); });
  lb.addEventListener('close', function () { if (WR.lenis) WR.lenis.start(); });

  var ctx = canvas.getContext && canvas.getContext('2d');
  if (RM || !ctx) { stage.classList.add('is-ready'); return; }   // reduced motion: the window starts clear

  /* ---------- the glass ---------- */
  var mask = document.createElement('canvas'), mctx = mask.getContext('2d', { willReadFrequently: true });
  var tex = document.createElement('canvas'), tctx = tex.getContext('2d');
  var MS = 0.5;                       // the mask is kept at half size; soft edges cost nothing that way
  var W = 0, H = 0, dpr = 1, rects = [], drips = [];
  var mode = 'wipe', coarse = window.matchMedia('(pointer: coarse)').matches;
  var ink = 0, inkRow = 0;   // until the glass is first touched, the greeting reads as dark glass, the way a window does at night
  var raf = 0, lastT = 0, touched = 0, mistLeft = 0, mistAcc = 0, hold = 0, sweep = null, breath = 0;
  var fogImgs = panes.map(function (p) { var i = new Image(); i.src = p.dataset.fog; return i; });

  function panePath(c, r, s) {   // each pane keeps its own shape: an arch or a soft rectangle
    var x = r.x * s, y = r.y * s, w = r.w * s, h = r.h * s, rt = Math.min(r.rt, r.w / 2) * s, rb = Math.min(r.rb, r.w / 2) * s;
    c.moveTo(x, y + h - rb); c.lineTo(x, y + rt); c.arc(x + rt, y + rt, rt, Math.PI, 1.5 * Math.PI);
    c.lineTo(x + w - rt, y); c.arc(x + w - rt, y + rt, rt, 1.5 * Math.PI, 0);
    c.lineTo(x + w, y + h - rb); c.arc(x + w - rb, y + h - rb, rb, 0, 0.5 * Math.PI);
    c.lineTo(x + rb, y + h); c.arc(x + rb, y + h - rb, rb, 0.5 * Math.PI, Math.PI); c.closePath();
  }
  function measure() {
    var b = canvas.getBoundingClientRect();
    W = b.width; H = b.height; dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = tex.width = Math.round(W * dpr); canvas.height = tex.height = Math.round(H * dpr);
    rects = [];
    panes.forEach(function (p, i) {
      var r = p.getBoundingClientRect(); if (!r.width) return;
      var cs = getComputedStyle(p);
      rects.push({ i: i, el: p, x: r.left - b.left, y: r.top - b.top, w: r.width, h: r.height, rt: cs.clipPath && cs.clipPath !== 'none' ? r.width / 2 : parseFloat(cs.borderTopLeftRadius) || 0, rb: parseFloat(cs.borderBottomLeftRadius) || 0 });
    });
  }
  function buildTex() {
    tctx.setTransform(1, 0, 0, 1, 0, 0); tctx.clearRect(0, 0, tex.width, tex.height);
    rects.forEach(function (r) {
      var im = fogImgs[r.i], x = r.x * dpr, y = r.y * dpr, w = r.w * dpr, h = r.h * dpr;
      tctx.save(); tctx.beginPath(); panePath(tctx, r, dpr); tctx.clip();
      tctx.fillStyle = '#3a322b'; tctx.fillRect(x, y, w, h);
      if (im.naturalWidth) { var s = Math.max(w / im.naturalWidth, h / im.naturalHeight) * 1.12, dw = im.naturalWidth * s, dh = im.naturalHeight * s; tctx.imageSmoothingQuality = 'high'; tctx.drawImage(im, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh); }
      var g = tctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, 'rgba(222,215,204,.6)'); g.addColorStop(1, 'rgba(206,198,186,.72)');
      tctx.fillStyle = g; tctx.fillRect(x, y, w, h);
      // the fine beading that makes steam on glass look wet rather than flat
      var n = Math.round(r.w * r.h / 110);
      for (var k = 0; k < n; k++) {
        tctx.beginPath(); tctx.arc(x + Math.random() * w, y + Math.random() * h, (0.35 + Math.random() * 1.1) * dpr, 0, 6.2832);
        tctx.fillStyle = 'rgba(255,250,242,' + (0.03 + Math.random() * 0.11) + ')'; tctx.fill();
      }
      tctx.restore();
    });
  }
  function resetMask(keep) {
    var old = null;
    if (keep && mask.width) { old = document.createElement('canvas'); old.width = mask.width; old.height = mask.height; old.getContext('2d').drawImage(mask, 0, 0); }
    mask.width = Math.max(2, Math.ceil(W * MS)); mask.height = Math.max(2, Math.ceil(H * MS));
    mctx.globalCompositeOperation = 'source-over';
    if (old) mctx.drawImage(old, 0, 0, mask.width, mask.height); else { mctx.fillStyle = '#000'; mctx.fillRect(0, 0, mask.width, mask.height); }
  }
  function render() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'copy'; ctx.drawImage(tex, 0, 0);
    ctx.globalCompositeOperation = 'destination-in'; ctx.drawImage(mask, 0, 0, canvas.width, canvas.height);
    if (ink > 0) {
      ctx.globalCompositeOperation = 'destination-over'; ctx.fillStyle = 'rgba(9,7,6,' + (0.9 * ink) + ')'; ctx.beginPath();
      rects.forEach(function (r) { if (Math.round(r.y) === inkRow) panePath(ctx, r, dpr); }); ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
    for (var i = 0; i < drips.length; i++) {       // a bead of water at the head of each run
      var d = drips[i];
      ctx.beginPath(); ctx.ellipse(d.x * dpr, d.y * dpr, d.w * 0.95 * dpr, d.w * 1.5 * dpr, 0, 0, 6.2832);
      ctx.fillStyle = 'rgba(255,250,240,' + (0.5 * d.life) + ')'; ctx.fill();
    }
  }

  /* ---------- touching it ---------- */
  function stamp(x, y, r) {
    var g = mctx.createRadialGradient(x * MS, y * MS, r * MS * 0.3, x * MS, y * MS, r * MS);
    g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    mctx.globalCompositeOperation = 'destination-out'; mctx.fillStyle = g;
    mctx.beginPath(); mctx.arc(x * MS, y * MS, r * MS, 0, 6.2832); mctx.fill();
  }
  function line(x0, y0, x1, y1, width, alpha) {
    mctx.globalCompositeOperation = 'destination-out'; mctx.lineCap = 'round'; mctx.lineJoin = 'round';
    mctx.strokeStyle = 'rgba(0,0,0,' + alpha + ')'; mctx.lineWidth = width * MS;
    mctx.beginPath(); mctx.moveTo(x0 * MS, y0 * MS); mctx.lineTo(x1 * MS, y1 * MS); mctx.stroke();
  }
  var travel = 0, nextDrip = 120;
  function strokeTo(x0, y0, x1, y1) {
    var d = Math.hypot(x1 - x0, y1 - y0), brush = coarse ? 30 : 42;
    if (mode === 'write') { var pen = coarse ? 13 : 11; line(x0, y0, x1, y1, pen * 1.7, 0.3); line(x0, y0, x1, y1, pen, 1); }
    else { var n = Math.max(1, Math.ceil(d / (brush * 0.3))); for (var i = 1; i <= n; i++) stamp(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, brush); }
    travel += d;
    if (travel > nextDrip) {
      travel = 0; nextDrip = (mode === 'write' ? 70 : 130) + Math.random() * 190;
      spawnDrip(x1 + (Math.random() - 0.5) * (mode === 'write' ? 4 : brush), y1 + (mode === 'write' ? 4 : brush * 0.55));
    }
    if (ink === 1) ink = 0.99;
    touched = performance.now(); mistLeft = 150; kick();
  }
  function paneAt(x, y) { for (var i = 0; i < rects.length; i++) { var r = rects[i]; if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return r; } return null; }
  function spawnDrip(x, y) {
    var r = paneAt(x, y); if (!r || drips.length > 60) return;
    drips.push({ x: x, y: y, v: 16 + Math.random() * 44, w: 1 + Math.random() * 1.4, left: Math.min(r.y + r.h - y - 3, 30 + Math.random() * 230), pause: 0, life: 1, seed: Math.random() * 9, t: 0 });
  }
  function fogAt(x, y) {   // 0 clear .. 255 fully steamed
    var px = Math.max(0, Math.min(mask.width - 3, Math.round(x * MS) - 1)), py = Math.max(0, Math.min(mask.height - 3, Math.round(y * MS) - 1));
    var d = mctx.getImageData(px, py, 3, 3).data, s = 0; for (var i = 3; i < d.length; i += 4) s += d[i]; return s / 9;
  }

  function tick(now) {
    raf = 0;
    var dt = lastT ? Math.min((now - lastT) / 1000, 0.05) : 0.016; lastT = now;
    var busy = false, i;
    for (i = drips.length - 1; i >= 0; i--) {
      var d = drips[i]; d.t += dt;
      if (d.left > 0) {
        busy = true;
        if (d.pause > 0) d.pause -= dt;
        else {
          var dy = d.v * dt, nx = d.x + Math.sin(d.t * 2.6 + d.seed) * 0.22;
          line(d.x, d.y, nx, d.y + dy, d.w * 2.2, 0.9);
          d.x = nx; d.y += dy; d.left -= dy; d.v = Math.min(d.v + 26 * dt, 120);
          if (Math.random() < 0.018) d.pause = 0.12 + Math.random() * 0.55;   // water sticks, then lets go
        }
      } else { d.life -= dt / 5; if (d.life <= 0) drips.splice(i, 1); else busy = true; }
    }
    if (ink > 0 && ink < 1) { busy = true; ink = Math.max(0, ink - dt / 0.8); }
    if (sweep) {            // the squeegee: one pass, left to right
      busy = true; sweep.p = Math.min(1, sweep.p + dt / 1.15);
      var e = 1 - Math.pow(1 - sweep.p, 3), x = e * (W + 60) - 30;
      mctx.globalCompositeOperation = 'destination-out';
      var g = mctx.createLinearGradient((x - 46) * MS, 0, x * MS, 0); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      mctx.fillStyle = '#000'; mctx.fillRect(sweep.x * MS - 1, 0, Math.max(0, x - 46 - sweep.x) * MS + 2, mask.height);
      mctx.fillStyle = g; mctx.fillRect((x - 46) * MS, 0, 46 * MS, mask.height);
      if (x - sweep.last > 70) { sweep.last = x; spawnDrip(x - 50, Math.random() * H * 0.7); }
      sweep.x = Math.max(sweep.x, x - 46);
      if (sweep.p >= 1) { sweep = null; hold = now + 9000; touched = now; mistLeft = 150; }
    }
    if (breath > 0) {       // a breath on the glass: it steams over again, fast
      busy = true; breath -= dt;
      mctx.globalCompositeOperation = 'lighter'; mctx.fillStyle = 'rgba(0,0,0,.07)'; mctx.fillRect(0, 0, mask.width, mask.height);
      if (breath <= 0) { mistLeft = 0; drips.length = 0; }
    } else if (mistLeft > 0 && !sweep) {
      busy = true;
      if (!down && now - touched > 2600 && now > hold) {
        mistAcc += dt;
        if (mistAcc > 0.3) { mistAcc = 0; mistLeft--; mctx.globalCompositeOperation = 'lighter'; mctx.fillStyle = 'rgba(0,0,0,' + (2 / 255) + ')'; mctx.fillRect(0, 0, mask.width, mask.height); }
      }
    }
    render();
    if (busy || down) raf = requestAnimationFrame(tick); else lastT = 0;
  }
  function kick() { if (!raf && !document.hidden) raf = requestAnimationFrame(tick); }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) { lastT = 0; kick(); } });

  var down = null, last = null;
  function pos(e) { var b = canvas.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; }
  canvas.addEventListener('pointerdown', function (e) {
    if (e.button) return;
    var p = pos(e); try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
    down = { t: performance.now(), moved: 0, clear: fogAt(p.x, p.y) < 105 }; last = p;
    if (!down.clear || mode === 'write') strokeTo(p.x, p.y, p.x + 0.1, p.y + 0.1);
    kick(); e.preventDefault();
  });
  canvas.addEventListener('pointermove', function (e) {
    var p = pos(e);
    if (!down) { if (!coarse) canvas.style.cursor = (mode === 'wipe' && fogAt(p.x, p.y) < 105 && paneAt(p.x, p.y)) ? 'zoom-in' : ''; return; }
    down.moved += Math.hypot(p.x - last.x, p.y - last.y);
    if (down.moved > 3) strokeTo(last.x, last.y, p.x, p.y);
    last = p;
  });
  function up(e) {
    if (!down) return;
    var tap = e.type === 'pointerup' && down.moved < 8 && performance.now() - down.t < 450 && down.clear && mode === 'wipe';
    var p = last; down = null;
    if (tap) { var r = paneAt(p.x, p.y); if (r) openPane(r.el); }
  }
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);

  /* ---------- the controls ---------- */
  var HINTS = { wipe: 'It mists back on its own.', write: 'One finger. Letters run if you leave them.' };
  bar.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.mode) {
      mode = b.dataset.mode; stage.classList.toggle('is-write', mode === 'write'); hint.textContent = HINTS[mode];
      bar.querySelectorAll('[data-mode]').forEach(function (m) { m.setAttribute('aria-pressed', String(m === b)); });
    }
    if (ink === 1) ink = 0.99;
    if (b.dataset.act === 'clear' && !sweep) { breath = 0; sweep = { p: 0, x: -30, last: 0 }; kick(); }
    if (b.dataset.act === 'breathe') { sweep = null; hold = 0; breath = 0.55; kick(); }
  });

  /* A fingertip message is already on the glass when you arrive, the way one usually is. */
  function greet() {
    // written inside one row of panes, so the crossbar does not cut through the words
    var rows = []; rects.forEach(function (r) { if (rows.indexOf(Math.round(r.y)) < 0) rows.push(Math.round(r.y)); });
    var rowH = rects[0].h, row = rows[Math.min(rows.length - 1, Math.round((rows.length - 1) * 0.6))], cy = row + rowH * 0.5;
    var size = W < 520 ? Math.min(rowH * 0.5, W * 0.21) : Math.min(rowH * 0.56, W * 0.3), text = 'wipe me';
    mctx.save(); mctx.globalCompositeOperation = 'destination-out'; mctx.textAlign = 'center'; mctx.textBaseline = 'middle';
    mctx.font = '700 ' + (size * MS) + 'px Caveat, cursive'; mctx.translate(W * MS / 2, cy * MS); mctx.rotate(-0.045);
    mctx.shadowColor = '#000'; mctx.shadowBlur = W < 520 ? 1 : 3; mctx.fillStyle = mctx.strokeStyle = 'rgba(0,0,0,.94)'; mctx.lineJoin = mctx.lineCap = 'round'; mctx.lineWidth = size * MS * 0.045;
    mctx.fillText(text, 0, 0); mctx.strokeText(text, 0, 0);   // a fingertip is wider than a pen
    mctx.restore();
    for (var k = 0, n = W < 520 ? 1 : 4; k < n; k++) spawnDrip(W / 2 + (Math.random() - 0.5) * size * 2.4, cy + size * (0.05 + Math.random() * 0.2));
    ink = 1; inkRow = row;
    touched = performance.now() + 60000;   // the greeting stays until you touch the glass
    mistLeft = 150;
  }

  function init() {
    stage.classList.add('has-fog');
    measure(); if (!W || !H) { stage.classList.remove('has-fog'); stage.classList.add('is-ready'); return; }
    buildTex(); resetMask(false);
    stage.classList.add('is-ready'); bar.hidden = false;
    greet(); render(); kick();
    window.__glass = { mask: mask, rects: rects, fogAt: fogAt, drips: drips, state: function () { return { drips: drips.length, mistLeft: mistLeft, w: W, h: H, rects: rects.length }; } };
    var rw = W, rh = H, timer = 0;
    if ('ResizeObserver' in window) new ResizeObserver(function () {
      clearTimeout(timer); timer = setTimeout(function () {
        var b = canvas.getBoundingClientRect(); if (Math.abs(b.width - rw) < 2 && Math.abs(b.height - rh) < 2) return;
        measure(); rw = W; rh = H; buildTex(); resetMask(true); drips.length = 0; window.__glass.rects = rects; render();
      }, 180);
    }).observe(stage);
  }
  var waits = fogImgs.map(function (i) { return i.decode ? i.decode().catch(function () {}) : new Promise(function (res) { i.onload = i.onerror = res; }); });
  if (document.fonts && document.fonts.load) waits.push(document.fonts.load('600 64px Caveat').catch(function () {}));
  var started = false, start = function () { if (!started) { started = true; init(); } };
  Promise.all(waits).then(start, start);
  setTimeout(start, 2500);
})();
