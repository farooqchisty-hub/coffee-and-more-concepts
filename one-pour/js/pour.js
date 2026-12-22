/* The pour, version 1.5: the same shaded liquid, laid down once instead of repainted for ever.
   A fragment shader builds the run of coffee as a height field (a bead for the stream, flat-topped pools, small drops
   beside it) and lights it like a photograph: a window in every curved edge, amber where it is thin, near black where
   it is deep, crema where it has slowed.
   What changed is where it lives. Version 1.4 drew it on a full-screen canvas on every scroll frame. Poured coffee
   lies still, so now it is painted once into strips that sit in the page itself and scroll with the stone for free.
   Only the few pixels around the moving front are ever redrawn, and strips far from the screen give their memory back. */
(function () {
  const old = document.getElementById('stream'); if (old) old.remove();
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* the room: one soft light whose colour follows the section, and a thin brass trim round the window */
  const mk = (c, h) => { const e = document.createElement('div'); e.className = c; e.setAttribute('aria-hidden', 'true'); if (h) e.innerHTML = h; document.body.prepend(e); return e; };
  const mood = mk('w-mood', '<i class="m-amber on"></i><i class="m-choc"></i><i class="m-gold"></i><i class="m-sign"></i>');
  mk('w-frame');
  window.__mood = (n) => mood.querySelectorAll('i').forEach((i) => i.classList.toggle('on', i.classList.contains('m-' + n)));

  const glc = document.createElement('canvas');
  const gl = glc.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false, powerPreference: 'low-power' });
  if (!gl) return;
  const host = mk('pour');

  const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  const FS = `precision highp float;
uniform vec2 uOrg; uniform float uDpr,uTop,uHead,uX0,uW,uAmp,uStart,uSX;
uniform vec3 uPool[8];
const vec3 L=vec3(-.46,-.52,.72);
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float wander(float y){return uAmp*(.55*sin(y*.00163+.7)+.30*sin(y*.0041+2.1)+.15*sin(y*.0093+4.));}
float cx(float y){float k=smoothstep(uStart,uStart+620.,y);return mix(uSX,uX0+wander(y),k*k*(3.-2.*k));}
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
float field(vec2 p){
  float c=cx(p.y),dx=p.x-c,sl=cx(p.y+1.)-c;
  float side=dx<0.?3.7:11.3;
  float wv1=vn(vec2(p.y*.0046,1.));float w=uW*(.46+1.05*wv1*wv1+.3*vn(vec2(p.y*.023,side))+.5*smoothstep(.72,.9,vn(vec2(p.y*.0105,9.))));
  float d=(abs(dx)-w)/sqrt(1.+sl*sl);
  d=max(d,p.y-uHead);d=max(d,uStart-p.y);
  d=smin(d,length((p-vec2(uSX,uStart+6.))*vec2(.5,1.25))-uW*1.35,uW*1.6);
  vec2 hp=vec2(cx(uHead),uHead);d=smin(d,length(p-hp)-uW*1.5,uW*1.3);
  for(int i=0;i<8;i++){vec3 q=uPool[i];if(q.z>0.){vec2 v=p-q.xy;float lim=q.z*1.5+40.;
    if(dot(v,v)<lim*lim){float g=smoothstep(q.y-60.,q.y+340.,uHead);if(g>0.){float a=atan(v.y,v.x);
      float r=q.z*g*(1.+.17*sin(a*3.+q.y)+.09*sin(a*5.+q.x*.01)+.05*sin(a*9.+1.7));
      d=smin(d,length(v*vec2(1.,1.14))-r,24.);}}}}
  if(abs(dx)<210.){vec2 g=floor(p/64.);
    for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 id=g+vec2(float(i),float(j));
      vec2 c2=(id+.5+(vec2(hash(id+3.1),hash(id+7.7))-.5)*.8)*64.;
      float nr=abs(c2.x-cx(c2.y));
      if(hash(id)<.5*exp(-nr/52.)&&nr>uW*1.6&&c2.y<uHead-24.&&c2.y>uStart+30.){d=min(d,length(p-c2)-(1.2+5.2*pow(hash(id+11.3),3.)));}}}
  return d;
}
float dome(float d){float s=clamp(-d/9.,0.,1.);return sqrt(1.-(1.-s)*(1.-s));}
void main(){
  vec2 p=vec2(gl_FragCoord.x,uTop-gl_FragCoord.y)/uDpr+uOrg;
  bool near=abs(p.x-cx(p.y))<230.;
  if(!near){for(int i=0;i<8;i++){vec3 q=uPool[i];if(q.z>0.&&length(p-q.xy)<q.z*1.5+44.)near=true;}}
  if(!near){gl_FragColor=vec4(0.);return;}
  float d=field(p);
  if(d>16.){gl_FragColor=vec4(0.);return;}
  float dX=field(p+vec2(1.,0.)),dY=field(p+vec2(0.,1.));
  float h=dome(d);
  vec3 n=normalize(vec3(-(dome(dX)-h)*6.6,-(dome(dY)-h)*6.6,1.));
  n.xy+=(vec2(vn(p*.045),vn(p*.045+17.))-.5)*.075*h;n=normalize(n);
  vec3 Hh=normalize(L+vec3(0.,0.,1.));float nh=max(dot(n,Hh),0.);
  float spec=pow(nh,180.)*1.9+pow(nh,22.)*.12;
  vec3 R=vec3(2.*n.z*n.xy,2.*n.z*n.z-1.);
  vec2 wv=(R.xy-vec2(-.47,-.38))/vec2(.2,.36);
  float win=smoothstep(1.,.84,abs(wv.x))*smoothstep(1.,.9,abs(wv.y));
  win*=.2+.8*smoothstep(.04,.12,abs(wv.x))*smoothstep(.03,.09,abs(wv.y+.12));
  float lamp=smoothstep(.2,.05,length(R.xy-vec2(.4,-.5)));
  float fres=.03+.97*pow(1.-n.z,4.);
  float s=-d;float deep=smoothstep(9.,46.,s);
  vec3 body=mix(vec3(.86,.45,.10),vec3(.30,.12,.03),smoothstep(0.,.42,h));
  body=mix(body,vec3(.085,.034,.014),smoothstep(.34,.92,h));
  body=mix(body,vec3(.04,.017,.009),deep);
  float back=max(dot(normalize(n.xy+1e-4),-L.xy),0.)*(1.-h);
  body+=vec3(.6,.27,.05)*back*.55;
  float alpha=mix(mix(.62,.95,smoothstep(.04,.55,h)),.985,deep);
  vec3 col=body*(.6+.4*max(dot(n,L),0.));
  col+=vec3(1.,.95,.86)*win*mix(.5,1.,fres)+vec3(1.,.72,.38)*lamp*.7+vec3(.30,.18,.09)*fres+vec3(1.,.93,.8)*spec;
  alpha=max(alpha,min(1.,win+spec));
  /* crema: where the coffee has slowed, a tan foam of small bubbles gathers just inside the edge */
  float fm=smoothstep(.56,.74,vn(p*.022)*.6+vn(p*.085)*.4)*smoothstep(13.,22.,s)*smoothstep(70.,30.,s);
  if(fm>.01){vec2 q=p/2.7,qi=floor(q);float f1=9.;
    for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 o=vec2(float(i),float(j));vec2 c=qi+o+.5+(vec2(hash(qi+o),hash(qi+o+5.3))-.5)*.95;f1=min(f1,length(q-c)/(.55+.75*hash(qi+o+9.1)));}
    fm*=.55+.45*vn(p*.4);
    float bub=.7+.36*smoothstep(.7,.0,f1)-.22*smoothstep(.5,.8,f1);
    vec3 fo=vec3(.74,.55,.33)*bub*(.7+.3*max(dot(n,L),0.))+vec3(1.,.95,.85)*pow(max(1.-f1*1.9,0.),6.)*.55;
    col=mix(col,fo,fm*.8);alpha=max(alpha,fm*.9);}
  float inside=smoothstep(.8,-.8,d);
  /* outside the edge: a contact shadow, and on the side away from the light the warm glow coffee throws on stone */
  float od=max(d,0.);
  vec2 gd=normalize(vec2(dX-d,dY-d)+1e-5);
  float ca=max(dot(gd,-normalize(L.xy)),0.)*exp(-od/5.5)*.26;
  float sh=exp(-od/4.2)*.55*(1.-.6*max(dot(gd,-normalize(L.xy)),0.));
  vec4 outc=vec4(vec3(.95,.46,.1)*ca,sh);
  gl_FragColor=mix(outc,vec4(col*alpha,alpha),inside);
}`;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const al = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(al); gl.vertexAttribPointer(al, 2, gl.FLOAT, false, 0, 0);
  const U = {}; ['uOrg', 'uDpr', 'uTop', 'uHead', 'uX0', 'uW', 'uAmp', 'uStart', 'uSX', 'uPool'].forEach((k) => (U[k] = gl.getUniformLocation(pr, k)));
  gl.enable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0);

  const TH = 512;                                            // height of one strip, in CSS pixels
  let W = 0, H = 0, dpr = 1, x0 = 0, bw = 0, amp = 0, start = -40, sx = 0, end = 1e9, head = 0, laid = 0, lastS = -1, lastT = 0, lastHead = -1;
  let tiles = [];
  const pools = new Float32Array(24);
  const wander = (y) => amp * (0.55 * Math.sin(y * 0.00163 + 0.7) + 0.30 * Math.sin(y * 0.0041 + 2.1) + 0.15 * Math.sin(y * 0.0093 + 4));
  const cx = (y) => { let k = Math.min(1, Math.max(0, (y - start) / 620)); k = k * k * (3 - 2 * k); k = k * k * (3 - 2 * k); return sx + (x0 + wander(y) - sx) * k; };
  const pageY = (el, f) => { const r = el.getBoundingClientRect(); return r.top + scrollY + r.height * f; };
  const poolR = (i) => pools[i * 3 + 2] * 1.5 + 46;

  function measure() {
    W = document.documentElement.clientWidth; H = innerHeight; dpr = Math.min(devicePixelRatio || 1, 2);
    const nw = W <= 720;
    x0 = nw ? 26 : W * 0.5; bw = nw ? 7.5 : Math.min(17, Math.max(12, W * 0.0105)); amp = nw ? 6 : Math.min(74, Math.max(30, W * 0.045));
    const s = document.querySelector('[data-stream-start]');
    if (s && !nw) { const r = s.getBoundingClientRect(); start = r.top + scrollY + r.height * (+s.dataset.streamStart || 0.9); sx = r.left + r.width * (+s.dataset.streamX || 0.5); }
    else { start = -40; sx = x0; }
    const e = document.querySelector('[data-stream-end]'); end = e ? pageY(e, 0.5) : document.documentElement.scrollHeight - 200;
    pools.fill(0);
    [...document.querySelectorAll('[data-pool]')].slice(0, 7).forEach((el, i) => {
      const y = pageY(el, +el.dataset.poolY || 0.5), r = (+el.dataset.pool || 70) * (nw ? 0.34 : 1);
      pools[i * 3] = cx(y) + (nw ? 4 : (i % 2 ? 1 : -1) * r * 0.35); pools[i * 3 + 1] = y; pools[i * 3 + 2] = r;
    });
    if (e) { pools[21] = nw ? x0 + 6 : (e.getBoundingClientRect().left + e.getBoundingClientRect().width / 2); pools[22] = end; pools[23] = nw ? 20 : 46; }

    /* cut the run into strips, each only as wide as the coffee that crosses it */
    host.textContent = ''; tiles = [];
    const m = nw ? 100 : 190, top = Math.floor(start - 70), bottom = end + poolR(7) + 20;
    let maxW = 0;
    for (let y = top; y < bottom; y += TH) {
      let a = 1e9, b = -1e9;
      for (let yy = y - 20; yy <= y + TH + 20; yy += 16) { const c = cx(Math.max(start, yy)); if (c < a) a = c; if (c > b) b = c; }
      a -= m; b += m;
      for (let i = 0; i < 8; i++) if (pools[i * 3 + 2] > 0 && pools[i * 3 + 1] + poolR(i) > y && pools[i * 3 + 1] - poolR(i) < y + TH) { a = Math.min(a, pools[i * 3] - poolR(i)); b = Math.max(b, pools[i * 3] + poolR(i)); }
      a = Math.max(0, Math.floor(a)); b = Math.min(W, Math.ceil(b)); if (b <= a) continue;
      const cv = document.createElement('canvas'); cv.width = cv.height = 0;
      cv.style.cssText = 'left:' + a + 'px;top:' + y + 'px;width:' + (b - a) + 'px;height:' + TH + 'px';
      host.appendChild(cv); tiles.push({ y, x: a, w: b - a, cv, ctx: null, live: false }); if (b - a > maxW) maxW = b - a;
    }
    glc.width = Math.ceil(maxW * dpr) + 2; glc.height = Math.ceil(TH * dpr) + 2;
    gl.uniform1f(U.uDpr, dpr); gl.uniform1f(U.uX0, x0); gl.uniform1f(U.uW, bw); gl.uniform1f(U.uAmp, amp); gl.uniform1f(U.uStart, start); gl.uniform1f(U.uSX, sx); gl.uniform3fv(U.uPool, pools);
    lastS = lastHead = -1;
  }

  /* paint the part of one strip that lies between two page heights */
  function paint(t, ya, yb) {
    const r0 = Math.max(0, Math.floor((ya - t.y) * dpr)), r1 = Math.min(t.cv.height, Math.ceil((yb - t.y) * dpr)), ph = r1 - r0, pw = t.cv.width;
    if (ph <= 0 || !pw) return;
    gl.viewport(0, 0, pw, ph); gl.scissor(0, 0, pw, ph);
    gl.uniform2f(U.uOrg, t.x, t.y + r0 / dpr); gl.uniform1f(U.uTop, ph); gl.uniform1f(U.uHead, head);
    gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    t.ctx.clearRect(0, r0, pw, ph); t.ctx.drawImage(glc, 0, glc.height - ph, pw, ph, 0, r0, pw, ph);
  }
  const span = (ya, yb) => { for (const t of tiles) if (t.live && t.y < yb && t.y + TH > ya) paint(t, ya, yb); };

  function frame(now) {
    const s = scrollY, dt = Math.min(0.1, lastT ? (now - lastT) / 1000 : 0.016); lastT = now;
    const want = RM ? end : Math.min(end, s + H * (s < 4 ? 0.985 : 0.76));
    if (want > laid) laid = want;                            // poured coffee does not climb back up the counter
    if (laid - head > H * 1.3) head = laid - H * 1.3;         // far behind (a jump down the page): catch up from just above
    const dh = laid - head; if (Math.abs(dh) > 0.3) head += RM ? dh : dh * (1 - Math.exp(-dt * 4.2));
    if (s !== lastS) {                                        // strips near the screen come alive, far ones hand back their memory
      lastS = s;
      for (const t of tiles) {
        const on = t.y + TH > s - H * 2.5 && t.y < s + H * 3.5;
        if (on && !t.live) { t.cv.width = Math.round(t.w * dpr); t.cv.height = Math.round(TH * dpr); t.ctx = t.cv.getContext('2d'); t.live = true; if (t.y < head + 100) paint(t, t.y, t.y + TH); }
        else if (!on && t.live) { t.cv.width = t.cv.height = 0; t.live = false; }
      }
    }
    if (head !== lastHead) {                                  // only the front moves: redraw a band around it, and any pool still spreading
      const a = lastHead < 0 ? start - 70 : Math.min(lastHead, head) - 96, b = Math.max(lastHead, head) + 96;
      span(a, b);
      for (let i = 0; i < 8; i++) {
        const y = pools[i * 3 + 1], r = poolR(i);
        if (pools[i * 3 + 2] > 0 && b > y - 60 && a < y + 350 && (y + r < a || y - r > b)) span(y - r, y + r);
        else if (pools[i * 3 + 2] > 0 && b > y - 60 && a < y + 350) span(Math.min(a, y - r), Math.max(b, y + r));
      }
      lastHead = head;
    }
    requestAnimationFrame(frame);
  }
  measure(); head = laid = RM ? end : Math.min(end, scrollY + innerHeight * 0.6);
  let rt = 0; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(measure, 150); });
  addEventListener('load', measure);
  if (window.ScrollTrigger) ScrollTrigger.addEventListener('refresh', measure);
  window.__pour = { measure, state: () => ({ head, laid, end, start, sx, x0, bw, amp, tiles: tiles.length, live: tiles.filter((t) => t.live).length, pools: Array.from(pools) }) };
  requestAnimationFrame(frame);
})();
