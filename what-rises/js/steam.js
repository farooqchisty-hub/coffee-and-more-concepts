/* What Rises: live steam.
   A small stable-fluids solver on the GPU: vapour is emitted at the cup, warm vapour
   is lighter so it climbs (buoyancy), it curls (vorticity), it thins as it goes
   (dissipation), and the pointer pushes it like a draught.
   WRSteam.create(canvas) returns null when the browser cannot run it. */
(function () {
  'use strict';

  var VS = 'precision highp float;attribute vec2 aPos;uniform vec2 texel;varying vec2 vUv;varying vec2 vL;varying vec2 vR;varying vec2 vT;varying vec2 vB;' +
    'void main(){vUv=aPos*.5+.5;vL=vUv-vec2(texel.x,0.);vR=vUv+vec2(texel.x,0.);vT=vUv+vec2(0.,texel.y);vB=vUv-vec2(0.,texel.y);gl_Position=vec4(aPos,0.,1.);}';
  var HEAD = 'precision highp float;precision highp sampler2D;varying vec2 vUv;varying vec2 vL;varying vec2 vR;varying vec2 vT;varying vec2 vB;';
  var FS = {
    splat: 'uniform sampler2D uTarget;uniform float aspect;uniform vec3 color;uniform vec2 point;uniform float radius;' +
      'void main(){vec2 p=vUv-point;p.x*=aspect;vec3 s=exp(-dot(p,p)/radius)*color;gl_FragColor=vec4(texture2D(uTarget,vUv).xyz+s,1.);}',
    advect: 'uniform sampler2D uVel;uniform sampler2D uSrc;uniform vec2 simTexel;uniform float dt;uniform float diss;' +
      'void main(){vec2 c=vUv-dt*texture2D(uVel,vUv).xy*simTexel;gl_FragColor=vec4(texture2D(uSrc,c).xyz/(1.+diss*dt),1.);}',
    force: 'uniform sampler2D uVel;uniform sampler2D uDye;uniform float dt;uniform float buoy;uniform float sway;uniform float time;' +
      'void main(){vec2 v=texture2D(uVel,vUv).xy;float d=min(texture2D(uDye,vUv).x,1.6);v.y+=dt*buoy*d;v.x+=dt*sway*d*sin(vUv.y*8.+time*.55)*cos(vUv.x*5.-time*.31);gl_FragColor=vec4(v,0.,1.);}',
    curl: 'uniform sampler2D uVel;void main(){float L=texture2D(uVel,vL).y;float R=texture2D(uVel,vR).y;float T=texture2D(uVel,vT).x;float B=texture2D(uVel,vB).x;gl_FragColor=vec4(.5*(R-L-T+B),0.,0.,1.);}',
    vort: 'uniform sampler2D uVel;uniform sampler2D uCurl;uniform float curl;uniform float dt;' +
      'void main(){float L=texture2D(uCurl,vL).x;float R=texture2D(uCurl,vR).x;float T=texture2D(uCurl,vT).x;float B=texture2D(uCurl,vB).x;float C=texture2D(uCurl,vUv).x;' +
      'vec2 f=.5*vec2(abs(T)-abs(B),abs(R)-abs(L));f/=length(f)+.0001;f*=curl*C;f.y*=-1.;vec2 v=texture2D(uVel,vUv).xy+f*dt;gl_FragColor=vec4(clamp(v,-900.,900.),0.,1.);}',
    div: 'uniform sampler2D uVel;void main(){float L=texture2D(uVel,vL).x;float R=texture2D(uVel,vR).x;float T=texture2D(uVel,vT).y;float B=texture2D(uVel,vB).y;gl_FragColor=vec4(.5*(R-L+T-B),0.,0.,1.);}',
    clear: 'uniform sampler2D uTex;uniform float value;void main(){gl_FragColor=value*texture2D(uTex,vUv);}',
    pressure: 'uniform sampler2D uP;uniform sampler2D uDiv;void main(){float L=texture2D(uP,vL).x;float R=texture2D(uP,vR).x;float T=texture2D(uP,vT).x;float B=texture2D(uP,vB).x;float d=texture2D(uDiv,vUv).x;gl_FragColor=vec4((L+R+B+T-d)*.25,0.,0.,1.);}',
    grad: 'uniform sampler2D uP;uniform sampler2D uVel;void main(){float L=texture2D(uP,vL).x;float R=texture2D(uP,vR).x;float T=texture2D(uP,vT).x;float B=texture2D(uP,vB).x;vec2 v=texture2D(uVel,vUv).xy-vec2(R-L,T-B);gl_FragColor=vec4(v,0.,1.);}',
    show: 'uniform sampler2D uDye;uniform float gain;' +
      'void main(){float d=texture2D(uDye,vUv).x;float a=1.-exp(-d*1.35);a*=1.-smoothstep(.72,1.,vUv.y);a*=smoothstep(0.,.05,vUv.x)*smoothstep(1.,.95,vUv.x);gl_FragColor=vec4(vec3(1.,.95,.87)*a*gain,1.);}'
  };

  function Steam(canvas, o) {
    o = o || {};
    var params = { alpha: false, depth: false, stencil: false, antialias: false, preserveDrawingBuffer: false, powerPreference: 'low-power' };
    var gl = canvas.getContext('webgl2', params), gl2 = !!gl;
    if (!gl) gl = canvas.getContext('webgl', params) || canvas.getContext('experimental-webgl', params);
    if (!gl) throw new Error('no webgl');
    var type, internal;
    if (gl2) {
      if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) throw new Error('no float targets');
      type = gl.HALF_FLOAT; internal = gl.RGBA16F;
    } else {
      var hf = gl.getExtension('OES_texture_half_float');
      if (!hf || !gl.getExtension('OES_texture_half_float_linear')) throw new Error('no half float');
      gl.getExtension('EXT_color_buffer_half_float');
      type = hf.HALF_FLOAT_OES; internal = gl.RGBA;
    }
    this.gl = gl; this.canvas = canvas; this.frames = 0; this.ok = true;

    function compile(kind, src) { var s = gl.createShader(kind); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
    var vs = compile(gl.VERTEX_SHADER, VS);
    function program(fs) {
      var p = gl.createProgram(); gl.attachShader(p, vs); gl.attachShader(p, compile(gl.FRAGMENT_SHADER, HEAD + fs)); gl.bindAttribLocation(p, 0, 'aPos'); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (var i = 0; i < n; i++) { var name = gl.getActiveUniform(p, i).name; u[name] = gl.getUniformLocation(p, name); }
      return { p: p, u: u };
    }
    var P = {}; for (var k in FS) P[k] = program(FS[k]);
    var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    function target(w, h) {
      var tex = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, internal, w, h, 0, gl.RGBA, type, null);
      var fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('target incomplete');
      gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
      return { tex: tex, fbo: fbo, w: w, h: h };
    }
    function pair(w, h) { var a = target(w, h), b = target(w, h); return { get read() { return a; }, get write() { return b; }, swap: function () { var t = a; a = b; b = t; }, w: w, h: h }; }
    function use(pr) { gl.useProgram(pr.p); return pr.u; }
    function tex(unit, t) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t.tex); return unit; }
    function draw(dest) { if (dest) { gl.bindFramebuffer(gl.FRAMEBUFFER, dest.fbo); gl.viewport(0, 0, dest.w, dest.h); } else { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); } gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }

    var S = this, vel, dye, curlT, divT, pres, simW, simH, aspect, K;
    var emit = { x: 0.5, y: 0.3, w: 0.05 };
    var iters = 16, time = 0, last = 0, raf = 0, visible = true, slow = 0;

    this.resize = function () {
      var r = canvas.getBoundingClientRect(); if (!r.width || !r.height) return;
      var scale = o.scale || 0.6;
      canvas.width = Math.max(2, Math.round(r.width * scale)); canvas.height = Math.max(2, Math.round(r.height * scale));
      aspect = r.width / r.height;
      var simShort = 128, dyeShort = r.width < 700 ? 320 : 448;
      simW = aspect >= 1 ? Math.round(simShort * aspect) : simShort; simH = aspect >= 1 ? simShort : Math.round(simShort / aspect);
      var dW = aspect >= 1 ? Math.round(dyeShort * aspect) : dyeShort, dH = aspect >= 1 ? dyeShort : Math.round(dyeShort / aspect);
      K = simH / 128;
      vel = pair(simW, simH); dye = pair(dW, dH); curlT = target(simW, simH); divT = target(simW, simH); pres = pair(simW, simH);
    };
    this.setEmit = function (x, y, w) { emit.x = x; emit.y = y; emit.w = w; };

    function splat(tp, x, y, r, c) {
      var u = use(P.splat);
      gl.uniform2f(u.texel, 1 / tp.w, 1 / tp.h); gl.uniform1i(u.uTarget, tex(0, tp.read)); gl.uniform1f(u.aspect, aspect);
      gl.uniform2f(u.point, x, y); gl.uniform3f(u.color, c[0], c[1], c[2]); gl.uniform1f(u.radius, r);
      draw(tp.write); tp.swap();
    }
    /* a draught: x, y and the push are in 0..1 of the canvas, y up */
    this.wind = function (x, y, dx, dy) { if (!vel) return; splat(vel, x, y, 0.006, [dx * 2600 * K * (aspect >= 1 ? aspect : 1), dy * 2600 * K, 0]); };

    function step(dt) {
      var u, st = [1 / simW, 1 / simH];
      // emit at the cup: a few thin threads rather than one plume
      for (var i = 0; i < 2; i++) {
        var ex = emit.x + (Math.random() - 0.5) * emit.w * 1.5, pulse = 0.55 + 0.45 * Math.sin(time * 1.3 + i * 2.1) * Math.sin(time * 0.37 + i);
        splat(vel, ex, emit.y, 0.0009, [(Math.random() - 0.5) * 26 * K, (10 + Math.random() * 14) * K, 0]);
        splat(dye, ex, emit.y, 0.0007, [0.085 * (0.4 + pulse), 0, 0]);
      }
      u = use(P.force); gl.uniform2f(u.texel, st[0], st[1]); gl.uniform1i(u.uVel, tex(0, vel.read)); gl.uniform1i(u.uDye, tex(1, dye.read));
      gl.uniform1f(u.dt, dt); gl.uniform1f(u.buoy, 30 * K); gl.uniform1f(u.sway, 9 * K); gl.uniform1f(u.time, time); draw(vel.write); vel.swap();

      u = use(P.curl); gl.uniform2f(u.texel, st[0], st[1]); gl.uniform1i(u.uVel, tex(0, vel.read)); draw(curlT);
      u = use(P.vort); gl.uniform2f(u.texel, st[0], st[1]); gl.uniform1i(u.uVel, tex(0, vel.read)); gl.uniform1i(u.uCurl, tex(1, curlT)); gl.uniform1f(u.curl, 11); gl.uniform1f(u.dt, dt); draw(vel.write); vel.swap();

      u = use(P.div); gl.uniform2f(u.texel, st[0], st[1]); gl.uniform1i(u.uVel, tex(0, vel.read)); draw(divT);
      u = use(P.clear); gl.uniform2f(u.texel, st[0], st[1]); gl.uniform1i(u.uTex, tex(0, pres.read)); gl.uniform1f(u.value, 0.8); draw(pres.write); pres.swap();
      u = use(P.pressure); gl.uniform2f(u.texel, st[0], st[1]); gl.uniform1i(u.uDiv, tex(0, divT));
      for (var j = 0; j < iters; j++) { gl.uniform1i(u.uP, tex(1, pres.read)); draw(pres.write); pres.swap(); }
      u = use(P.grad); gl.uniform2f(u.texel, st[0], st[1]); gl.uniform1i(u.uP, tex(0, pres.read)); gl.uniform1i(u.uVel, tex(1, vel.read)); draw(vel.write); vel.swap();

      u = use(P.advect); gl.uniform2f(u.texel, st[0], st[1]); gl.uniform2f(u.simTexel, st[0], st[1]); gl.uniform1f(u.dt, dt);
      gl.uniform1i(u.uVel, tex(0, vel.read)); gl.uniform1i(u.uSrc, tex(0, vel.read)); gl.uniform1f(u.diss, 0.3); draw(vel.write); vel.swap();
      gl.uniform1i(u.uVel, tex(0, vel.read)); gl.uniform1i(u.uSrc, tex(1, dye.read)); gl.uniform1f(u.diss, 0.42); draw(dye.write); dye.swap();
    }
    function show() { var u = use(P.show); gl.uniform2f(u.texel, 1 / dye.w, 1 / dye.h); gl.uniform1i(u.uDye, tex(0, dye.read)); gl.uniform1f(u.gain, o.gain || 0.6); draw(null); }

    function frame(now) {
      raf = 0;
      if (!visible || document.hidden || !vel) return;
      var dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60;
      // a slow machine gets a cheaper solve rather than a slow page
      if (last && now - last > 34) { if (++slow > 40 && iters > 6) { iters = 6; slow = 0; } } else if (slow > 0) slow--;
      last = now; time += dt;
      step(dt); show(); S.frames++;
      raf = requestAnimationFrame(frame);
    }
    function kick() { if (!raf && visible && !document.hidden) { last = 0; raf = requestAnimationFrame(frame); } }
    this.setVisible = function (v) { visible = v; if (v) kick(); };
    this._vis = function () { kick(); };
    document.addEventListener('visibilitychange', this._vis);
    canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); S.ok = false; visible = false; if (o.onLost) o.onLost(); });
    this.resize();
    if (!vel) throw new Error('no size');
    // let it run a moment before it is shown, so the first frame already has vapour in it
    for (var w = 0; w < 90; w++) { time += 1 / 60; step(1 / 60); }
    show();
    kick();
  }

  window.WRSteam = {
    create: function (canvas, opts) {
      try { return new Steam(canvas, opts); } catch (e) { return null; }
    }
  };
})();
