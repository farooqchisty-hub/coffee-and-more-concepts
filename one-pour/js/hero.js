/* The hero, version 1.5: a 24 hour dial round the cup.
   The gold arc is the counter's real opening hours on Road No. 1 (7 am round to 3 am). Turn the hand and three things
   follow the hour: the light in the room, the line of copy, and whether the machine is pouring at all.
   The steam is drawn live by a small shader, so it rises at the speed steam rises and bends when a hand goes through it. */
(function () {
  const dial = document.querySelector('[data-dial]'); if (!dial) return;
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hero = dial.closest('.s-hero'), wrap = dial.parentElement;
  const hand = dial.querySelector('.dial-hand'), knob = dial.querySelector('.knob'), done = dial.querySelector('.d-done'), nowDot = dial.querySelector('.dial-now');
  const wordEl = hero.querySelector('[data-h-word]'), timeEl = hero.querySelector('[data-h-time]'), ledeEl = hero.querySelector('[data-h-lede]');
  const cue = hero.querySelector('[data-h-cue]'), nowBtn = hero.querySelector('[data-h-now]'), pourImg = dial.querySelector('.cup.pour');
  const L = {}; hero.querySelectorAll('[data-l]').forEach((e) => (L[e.dataset.l] = e));

  /* what the room says at each stretch of the day. Hours are the listed ones: Road No. 1 from 7 am to 3 am, Hitech City 10:30 am to 11 pm. */
  const lede = (h) =>
    h >= 4 && h <= 6 ? 'Four hours off. Even the espresso machine sleeps. It is back on at seven.'
    : h >= 7 && h <= 10 ? 'Seven sharp on Road No. 1. The first shot of the day goes to whoever beat the traffic.'
    : h >= 11 && h <= 16 ? 'Hitech City opened at half past ten. From here on, both houses are pouring.'
    : h >= 17 && h <= 22 ? 'Evening belongs to the & More: waffles, momos, pasta and four kinds of hot chocolate.'
    : h === 23 || h <= 2 ? 'Hitech City shut at eleven. Road No. 1 keeps the machine on.'
    : 'Hyderabad sleeps. Road No. 1 doesn’t. Coffee from seven in the morning, and everything after it, until three.';
  const label = (h) => (h % 12 || 12) + ' ' + (h < 12 ? 'am' : 'pm');
  const open = (h) => h >= 7 || h <= 3;
  /* a soft plateau on the 24 hour circle: rises a to b, holds to c, falls to d */
  const tz = (h, a, b, c, d) => {
    const x = (((h - a) % 24) + 24) % 24, up = b - a, hold = c - b, dn = d - c;
    const v = x < up ? x / up : x < up + hold ? 1 : x < up + hold + dn ? 1 - (x - up - hold) / dn : 0;
    return v * v * (3 - 2 * v);
  };

  let hf = 3, shown = -1, steamAim = 1, day = 0;
  function set(h) {
    hf = ((h % 24) + 24) % 24;
    hand.style.transform = 'rotate(' + (hf * 15).toFixed(2) + 'deg)';
    done.style.strokeDasharray = Math.min(20, (hf - 7 + 24) % 24).toFixed(2) + ' 40';
    const off = tz(hf, 3.1, 3.6, 6.3, 7), dayA = tz(hf, 8.4, 10.5, 15.5, 17.2), dusk = tz(hf, 15.8, 17.6, 18.4, 19.8);
    L.off.style.opacity = off.toFixed(3);
    L.dawn.style.opacity = tz(hf, 6.2, 7.2, 8, 10).toFixed(3);
    L.day.style.opacity = dayA.toFixed(3); L.panes.style.opacity = dayA.toFixed(3);
    L.dusk.style.opacity = dusk.toFixed(3); L.panes2.style.opacity = dusk.toFixed(3);
    L.night.style.opacity = tz(hf, 18, 19.6, 27.1, 27.6).toFixed(3);
    pourImg.style.opacity = (1 - tz(hf, 3.15, 3.5, 6.6, 6.95)).toFixed(3);
    steamAim = 1 - 0.88 * off; day = dayA;
    const hi = Math.round(hf) % 24;
    if (hi !== shown) {
      shown = hi;
      wordEl.textContent = open(hi) ? 'Still' : 'Not';
      timeEl.textContent = label(hi).replace(' ', '\u00a0') + '.';
      ledeEl.textContent = lede(hi);
      knob.setAttribute('aria-valuenow', hi); knob.setAttribute('aria-valuetext', label(hi) + (open(hi) ? ', pouring' : ', closed'));
    }
  }

  /* moving the hand */
  let raf = 0;
  const halt = () => { cancelAnimationFrame(raf); raf = 0; };
  const glide = (from, to, ms, ease) => new Promise((res) => {
    halt(); const t0 = performance.now();
    const step = (t) => { const u = Math.min(1, (t - t0) / ms); set(from + (to - from) * ease(u)); if (u < 1) raf = requestAnimationFrame(step); else { raf = 0; res(); } };
    raf = requestAnimationFrame(step);
  });
  const outC = (u) => 1 - Math.pow(1 - u, 3), inOut = (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
  const goTo = (h) => { let d = (((h - hf) % 24) + 36) % 24 - 12; return RM ? set(h) : glide(hf, hf + d, 520, outC); };
  const used = () => { wrap.classList.add('used'); if (cue) cue.classList.add('done'); };
  const at = (e) => { const r = dial.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2); return { h: ((Math.atan2(dx, -dy) * 180 / Math.PI + 360) % 360) / 15, rr: Math.hypot(dx, dy) / (r.width / 2) }; };
  let drag = false;
  knob.addEventListener('pointerdown', (e) => { drag = true; used(); halt(); knob.setPointerCapture(e.pointerId); dial.classList.add('drag'); e.preventDefault(); });
  knob.addEventListener('pointermove', (e) => { if (drag) set(at(e).h); });
  const up = () => { if (!drag) return; drag = false; dial.classList.remove('drag'); goTo(Math.round(hf)); };
  knob.addEventListener('pointerup', up); knob.addEventListener('pointercancel', up);
  knob.addEventListener('keydown', (e) => {
    const k = e.key, d = k === 'ArrowRight' || k === 'ArrowUp' ? 1 : k === 'ArrowLeft' || k === 'ArrowDown' ? -1 : 0;
    if (d) { used(); halt(); set(Math.round(hf) + d); e.preventDefault(); }
    else if (k === 'Home') { used(); goTo(7); e.preventDefault(); } else if (k === 'End') { used(); goTo(3); e.preventDefault(); }
  });
  dial.addEventListener('click', (e) => { if (e.target === knob) return; const a = at(e); if (a.rr > 0.8 && a.rr < 1.1) { used(); goTo(Math.round(a.h)); } });

  /* the time on Road No. 1 right now */
  let nowH = 3;
  try {
    const p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date());
    const hh = +p.find((x) => x.type === 'hour').value % 24, mm = +p.find((x) => x.type === 'minute').value;
    nowH = hh + mm / 60;
    nowDot.style.transform = 'rotate(' + (nowH * 15).toFixed(1) + 'deg)'; nowDot.classList.add('on');
    nowBtn.innerHTML = '<span class="wide">Now in Hyderabad: </span><span class="narrow">Now: </span>' + (hh % 12 || 12) + ':' + String(mm).padStart(2, '0') + ' ' + (hh < 12 ? 'am' : 'pm');
    nowBtn.hidden = false;
    nowBtn.addEventListener('click', () => { used(); goTo(Math.floor(nowH)); });
  } catch (e) {}

  /* the page opens at the real hour and the hand runs on to three in the morning, which shows what it does */
  if (RM) set(3);
  else {
    set(nowH);
    const target = nowH <= 3 ? 3 : 27, ms = Math.min(2600, 900 + (target - nowH) * 85);
    setTimeout(() => { if (!wrap.classList.contains('used') && !drag) glide(nowH, target, ms, inOut); }, 1250);
  }

  /* ---- steam ---- */
  const cv = dial.querySelector('canvas.steam');
  const gl = cv && cv.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false, powerPreference: 'low-power' });
  if (!gl) return;
  const FS = `precision highp float;
uniform vec2 uRes,uVel;uniform float uT,uAmt;uniform vec3 uPtr,uTint;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+vec2(17.1,9.2);a*=.5;}return s;}
void main(){
  vec2 p0=(gl_FragCoord.xy-vec2(.5*uRes.x,0.))/uRes.y;            /* y runs from the mouth of the cup (0) to the top (1) */
  vec2 p=p0,dp=p-uPtr.xy;float push=exp(-dot(dp,dp)/.02)*uPtr.z;
  p-=uVel*push*.5;
  float y=max(p.y,0.),t=uT;
  /* the column leans and snakes more the higher it climbs */
  float lean=(fbm(vec2(y*1.3-t*.33,t*.08))-.47)*.95*y*y+(fbm(vec2(y*3.1-t*.9,7.+t*.15))-.47)*.24*y;
  float x=p.x-lean;
  vec2 q=vec2(x*2.5,y*1.8-t*.66);
  vec2 w=vec2(fbm(q*1.3+vec2(0.,t*.14)),fbm(q*1.3+vec2(4.7,-t*.11)))-.47;
  q+=w*(.3+1.7*y);
  float sheet=fbm(q*1.55);
  float fil=fbm(vec2(q.x*3.7,q.y*1.15-t*.42)+w*2.3);
  float d=sheet*.58+fil*.56;
  float wd=.16+.36*y;
  float env=1.-smoothstep(wd*.1,wd,abs(x));
  float rise=smoothstep(0.,.09,y)*pow(1.-smoothstep(.3,1.,y),1.25);
  float a=smoothstep(.47,.7,d)*env*rise;
  a+=smoothstep(.5,.72,fil)*smoothstep(.44,.6,sheet)*env*rise*.55*(1.-.7*y);   /* brighter threads inside the veil */
  a=1.-exp(-a*1.5);
  a*=smoothstep(.6,.42,abs(p0.x))*uAmt*.78;
  gl_FragColor=vec4(uTint*a,a);
}`;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}')); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const al = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(al); gl.vertexAttribPointer(al, 2, gl.FLOAT, false, 0, 0);
  const U = {}; ['uRes', 'uVel', 'uT', 'uAmt', 'uPtr', 'uTint'].forEach((k) => (U[k] = gl.getUniformLocation(pr, k)));
  let cw = 0, ch = 0, T = 11, amt = 1, seen = true, live = false, last = 0;
  const ptr = [9, 9, 0], vel = [0, 0], lastP = [0, 0, 0];
  const size = () => { const r = cv.getBoundingClientRect(); cw = Math.max(2, Math.round(r.width * 0.6)); ch = Math.max(2, Math.round(r.height * 0.6)); cv.width = cw; cv.height = ch; gl.viewport(0, 0, cw, ch); gl.uniform2f(U.uRes, cw, ch); };
  function draw(now) {
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016); last = now; T += dt;
    amt += (steamAim - amt) * Math.min(1, dt * 1.6);
    ptr[2] *= Math.pow(0.04, dt); vel[0] *= Math.pow(0.02, dt); vel[1] *= Math.pow(0.02, dt);
    gl.uniform1f(U.uT, T); gl.uniform1f(U.uAmt, amt); gl.uniform3f(U.uPtr, ptr[0], ptr[1], ptr[2]); gl.uniform2f(U.uVel, vel[0], vel[1]);
    gl.uniform3f(U.uTint, 1 - 0.04 * day, 0.93 + 0.05 * day, 0.83 + 0.17 * day);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (live) requestAnimationFrame(draw);
  }
  const run = () => { const want = seen && !document.hidden && !RM; if (want && !live) { live = true; last = 0; requestAnimationFrame(draw); } else if (!want) live = false; };
  size(); draw(0);
  if ('IntersectionObserver' in window) new IntersectionObserver((es) => { seen = es[0].isIntersecting; run(); }).observe(cv);
  document.addEventListener('visibilitychange', run);
  let rt = 0; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { size(); if (!live) draw(0); }, 150); });
  /* a hand through the steam drags it along */
  if (!RM && matchMedia('(pointer:fine)').matches) hero.addEventListener('pointermove', (e) => {
    const r = cv.getBoundingClientRect(), x = (e.clientX - r.left - r.width / 2) / r.height, y = (r.bottom - e.clientY) / r.height, t = performance.now();
    if (y > -0.15 && y < 1.1 && Math.abs(x) < 0.8) {
      const dt = Math.max(8, t - lastP[2]) / 1000;
      if (t - lastP[2] < 120) { vel[0] += ((x - lastP[0]) / dt * 0.05 - vel[0]) * 0.35; vel[1] += ((y - lastP[1]) / dt * 0.05 - vel[1]) * 0.35; const sp = Math.hypot(vel[0], vel[1]); if (sp > 0.5) { vel[0] *= 0.5 / sp; vel[1] *= 0.5 / sp; } ptr[2] = Math.min(1, ptr[2] + 0.25); }
      ptr[0] = x; ptr[1] = y;
    }
    lastP[0] = x; lastP[1] = y; lastP[2] = t;
  }, { passive: true });
  run();
  window.__hero = { set, state: () => ({ hf, shown, amt, live }) };
})();
