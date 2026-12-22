/* Menu: the surface of the cup (a live crema shader) and the lists, from the one data file. */
(function () {
  const OP = window.OP || {}, C = window.CNM; if (!C) return;
  const list = document.querySelector('.mlist'), cats = document.querySelector('.cats'), pnote = document.querySelector('[data-pnote]');
  const slug = (s) => 'm-' + s.toLowerCase().replace(/[^a-z]+/g, '-');
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  function render(id) {
    const groups = C.menu[id];
    list.innerHTML = groups.map((g) => `<section class="mgroup" id="${slug(g.cat)}"><h2>${esc(g.cat)}</h2><ul>${g.items.map(([n, p]) => `<li><span>${esc(n)}</span><span>${p}</span></li>`).join('')}</ul></section>`).join('');
    cats.innerHTML = groups.map((g) => `<a href="#${slug(g.cat)}">${esc(g.cat)}</a>`).join('');
    pnote.textContent = C.priceNote[id];
    document.querySelectorAll('[data-house-btn]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.houseBtn === id));
    if (window.ScrollTrigger) ScrollTrigger.refresh();
  }
  document.querySelectorAll('[data-house-btn]').forEach((b) => b.addEventListener('click', () => {
    render(b.dataset.houseBtn);
    const y = pnote.getBoundingClientRect().top + scrollY - 170;
    if (scrollY > y) OP.lenis ? OP.lenis.scrollTo(y, { immediate: true }) : scrollTo(0, y);
  }));
  cats.addEventListener('click', (e) => {
    const a = e.target.closest('a'); if (!a) return; e.preventDefault();
    const el = document.querySelector(a.getAttribute('href')); if (!el) return;
    OP.lenis ? OP.lenis.scrollTo(el, { offset: -150 }) : el.scrollIntoView();
  });
  render(location.hash === '#hitech' ? 'hitech' : 'banjara');

  document.querySelector('[data-range]').innerHTML = C.hotChocolate.map((h) => `<li><img src="../media/gen/${h.img}-s.webp" alt="${esc(h.name)} hot chocolate, seen from above" loading="lazy" width="760" height="760"><h3>${esc(h.name)}</h3><p class="small">${esc(h.note)}</p></li>`).join('');
  document.querySelector('[data-feed]').innerHTML = C.fromTheFeed.map((n) => `<li>${esc(n)}</li>`).join('');

  /* crema shader: the photograph of the cup's surface, slowly turning, rippling under the pointer */
  const wrap = document.querySelector('.surface'), cv = wrap && wrap.querySelector('canvas');
  if (!cv || OP.RM) return;
  const gl = cv.getContext('webgl', { antialias: false, alpha: false }); if (!gl) return;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}'));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, `precision mediump float;uniform sampler2D t;uniform vec2 r;uniform vec2 ir;uniform float time;uniform vec3 m;varying vec2 v;
    void main(){float ca=r.x/r.y,ia=ir.x/ir.y;vec2 s=ca>ia?vec2(1.,ia/ca):vec2(ca/ia,1.);vec2 c=(v-.5)*s*.86+.5;
      vec2 q=c-.5;float a=time*.035+length(q)*.9*sin(time*.11);c=.5+mat2(cos(a),-sin(a),sin(a),cos(a))*q;
      vec2 p=c*5.;vec2 d=vec2(sin(p.y*1.7+time*.5)+sin(p.x*1.1-time*.36),cos(p.x*1.9-time*.42)+cos(p.y*1.3+time*.3))*.007;
      vec2 k=v-m.xy;k.x*=ca;float l=length(k);float rip=sin(l*46.-time*7.)*exp(-l*6.)*m.z;d+=normalize(k+1e-4)*rip*.02;
      vec3 col=texture2D(t,c+d).rgb;col+=rip*.22*vec3(1.,.86,.62);gl_FragColor=vec4(col,1.);}`));
  gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = (n) => gl.getUniformLocation(pr, n), m = { x: 0.5, y: 0.5, z: 0, tz: 0 };
  const im = new Image();
  im.onload = () => {
    const tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
    [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT], [gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT]].forEach(([a, b]) => gl.texParameteri(gl.TEXTURE_2D, a, b));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.uniform2f(U('ir'), im.width, im.height);
    const size = () => { const d = Math.min(devicePixelRatio || 1, 1.5); cv.width = wrap.clientWidth * d; cv.height = wrap.clientHeight * d; gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(U('r'), cv.width, cv.height); };
    size(); addEventListener('resize', size);
    wrap.addEventListener('pointermove', (e) => { const b = wrap.getBoundingClientRect(); m.x = (e.clientX - b.left) / b.width; m.y = 1 - (e.clientY - b.top) / b.height; m.tz = 1; });
    let vis = true; new IntersectionObserver((es) => (vis = es[0].isIntersecting)).observe(wrap);
    const t0 = performance.now();
    (function loop() { requestAnimationFrame(loop); if (!vis || document.hidden) return; m.z += (m.tz - m.z) * 0.08; m.tz *= 0.97; gl.uniform1f(U('time'), (performance.now() - t0) / 1000); gl.uniform3f(U('m'), m.x, m.y, m.z); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); })();
  };
  im.src = '../media/img/crema-top.webp';
})();
