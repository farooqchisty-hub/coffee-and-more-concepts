/* Shared helpers for the three game concepts: sound (off until asked for), best score, reduced motion. */
(function(){
  const P = window.Play = {};
  P.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let ctx = null, on = false;
  const btn = document.getElementById('snd');
  function label(){ if(btn){ btn.textContent = on ? 'Sound on' : 'Sound off'; btn.setAttribute('aria-pressed', on); } }
  if(btn){ btn.addEventListener('click', e => { e.stopPropagation(); on = !on; if(on && !ctx){ try{ ctx = new (window.AudioContext||window.webkitAudioContext)(); }catch(_){ on = false; } } label(); if(on) P.tone(660,.08); }); btn.addEventListener('pointerdown', e => e.stopPropagation()); label(); }
  // one short synthesised note; no audio files
  P.tone = function(freq, dur, type, vol){
    if(!on || !ctx) return;
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(vol || .12, t); g.gain.exponentialRampToValueAtTime(.0001, t + (dur || .12));
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + (dur || .12) + .02);
  };
  P.chord = function(list, gap){ list.forEach((f,i) => setTimeout(() => P.tone(f,.16,'triangle'), i*(gap||70))); };
  P.best = function(key, score){
    let b = 0; try{ b = +localStorage.getItem(key) || 0; }catch(_){}
    if(score > b){ b = score; try{ localStorage.setItem(key, b); }catch(_){} }
    return b;
  };
})();
