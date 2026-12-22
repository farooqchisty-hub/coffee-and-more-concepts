/* What Rises: the menu. Drawn from window.CNM, per house, by reason or as listed. */
(function () {
  'use strict';
  var CNM = window.CNM, WR = window.WR;
  if (!CNM) return;
  var box = document.getElementById('menu'), bar = document.getElementById('mbar'), note = document.getElementById('priceNote');

  /* Which listing category answers which reason. Every category appears exactly once per house. */
  var REASONS = [
    { verb: 'To wake', cats: { banjara: ['Hot coffee'], hitech: ['Coffee', 'Breakfast'] },
      pic: { banjara: ['espresso', 'An espresso with crema on a white saucer', 612, 760], hitech: ['frenchtoast', 'A stack of French toast with butter melting on top', 760, 510] } },
    { verb: 'To make', cats: { banjara: ['Hot chocolate', 'Bakes'], hitech: ['Pancakes, waffles, churros'] },
      pic: { banjara: ['hc-orange', 'Orange hot chocolate from above with a cookie stick', 760, 760], hitech: ['waffle', 'A waffle with ice cream and syrup', 612, 760] } },
    { verb: 'To catch', cats: { banjara: ['Milkshakes', 'Coolers'], hitech: ['Small plates', 'Pizza and burgers'] },
      pic: { banjara: ['coolers', 'Three tall coolers beaded with water', 760, 510], hitech: ['pizza', 'A Margherita pizza with one slice pulled away', 760, 760] } },
    { verb: 'To hole', cats: { banjara: [], hitech: ['Soup and salad', 'Pasta', 'Rolls and sandwiches', 'Rice plates'] },
      pic: { banjara: null, hitech: ['rice', 'A rice plate with a bowl of curry on a long counter', 760, 510] },
      empty: { banjara: 'The counter has no chairs, so there is nothing to hole up with here. The room in Hitech City has the chairs and the kitchen.' } },
    { verb: 'To stay', cats: { banjara: ['Cold coffee', 'From the grill'], hitech: ['Iced'] },
      pic: { banjara: ['coldcoffee', 'A tall glass of cold coffee, milk swirling into it', 612, 760], hitech: ['frappe', 'A frappe with chocolate running down the glass', 612, 760] } }
  ];
  ['banjara', 'hitech'].forEach(function (h) {
    var used = [].concat.apply([], REASONS.map(function (r) { return r.cats[h]; }));
    CNM.menu[h].forEach(function (c) { if (used.indexOf(c.cat) < 0) console.error('Menu category not sorted under a reason: ' + c.cat); });
    used.forEach(function (n) { if (!CNM.menu[h].some(function (c) { return c.cat === n; })) console.error('Reason names a category that is not listed: ' + n); });
  });

  var state = { house: location.hash === '#hitech' ? 'hitech' : 'banjara', sort: 'reason' };
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function catBlock(cat) {
    var d = el('div', 'mcat'); d.appendChild(el('h3', '', cat.cat));
    var ul = el('ul');
    cat.items.forEach(function (it) { var li = el('li'); li.appendChild(el('span', '', it[0])); li.appendChild(el('span', 'p', it[1])); ul.appendChild(li); });
    d.appendChild(ul); return d;
  }
  function build() {
    var frag = document.createDocumentFragment(), list = CNM.menu[state.house];
    var find = function (n) { return list.filter(function (c) { return c.cat === n; })[0]; };
    if (state.sort === 'listed') {
      var g = el('section', 'mgroup mgroup--flat'), fs = el('div', 'mside'); fs.appendChild(el('h2', '', 'As listed')); g.appendChild(fs);
      var cols = el('div', 'mcols'); list.forEach(function (c) { cols.appendChild(catBlock(c)); }); g.appendChild(cols); frag.appendChild(g);
      return frag;
    }
    REASONS.forEach(function (r) {
      var g = el('section', 'mgroup'), side = el('div', 'mside'), h = el('h2');
      h.appendChild(document.createTextNode(r.verb + ' ')); h.appendChild(el('em', 'up', 'up')); side.appendChild(h);
      var names = r.cats[state.house], pic = r.pic[state.house];
      if (pic) {
        var fig = el('figure'), im = new Image();
        im.loading = 'lazy'; im.decoding = 'async'; im.width = pic[2]; im.height = pic[3]; im.alt = pic[1]; im.src = '../media/gen/' + pic[0] + '-s.webp';
        fig.appendChild(im); side.appendChild(fig);
      }
      g.appendChild(side);
      if (!names.length) {
        var e = el('div', 'mempty'); e.appendChild(el('p', '', r.empty[state.house]));
        var b = el('button', 'btn btn--quiet', 'Show the room\u2019s menu'); b.type = 'button';
        b.addEventListener('click', function () { set({ house: 'hitech' }); }); e.appendChild(b); g.appendChild(e);
      } else {
        var cols = el('div', names.length === 1 ? 'mcols mcols--one' : 'mcols'); names.forEach(function (n) { cols.appendChild(catBlock(find(n))); }); g.appendChild(cols);
      }
      frag.appendChild(g);
    });
    return frag;
  }
  function paint() {
    box.textContent = ''; box.appendChild(build());
    note.textContent = CNM.priceNote[state.house];
    bar.querySelectorAll('[data-house-btn]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.houseBtn === state.house)); });
    bar.querySelectorAll('[data-sort-btn]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.sortBtn === state.sort)); });
    if (window.ScrollTrigger) ScrollTrigger.refresh();
  }
  var busy = false;
  function set(next) {
    if (busy) return;
    var changed = false; for (var k in next) if (state[k] !== next[k]) { state[k] = next[k]; changed = true; }
    if (!changed) return;
    if (next.house) history.replaceState(null, '', '#' + state.house);
    if (WR.RM || !window.gsap) return paint();
    // the old list drifts up and thins; the new one comes up from below
    busy = true;
    gsap.to(box, { opacity: 0, y: -18, duration: 0.28, ease: 'power1.in', onComplete: function () {
      paint();
      gsap.fromTo(box.children, { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: 0.8, ease: 'expo.out', stagger: 0.06, clearProps: 'transform,opacity' });
      gsap.set(box, { opacity: 1, y: 0 }); busy = false;
    } });
  }
  bar.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.houseBtn) set({ house: b.dataset.houseBtn });
    if (b.dataset.sortBtn) set({ sort: b.dataset.sortBtn });
  });
  bar.hidden = false;
  paint();

  /* the feed list is drawn from the same data */
  var feed = document.getElementById('feedList');
  if (feed) { feed.textContent = ''; CNM.fromTheFeed.forEach(function (n) { feed.appendChild(el('li', '', n)); }); }
})();
