(function () {
  var root = document.documentElement;
  var names = { neon: 'Neon Noir', sunset: 'Chrome Sunset' };
  function save(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function labels() {
    var other = root.dataset.theme === 'neon' ? 'sunset' : 'neon';
    var swap = document.getElementById('swap-theme');
    var mode = document.getElementById('toggle-mode');
    var sl = 'Switch theme to ' + names[other];
    var ml = root.dataset.mode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
    if (swap) { swap.setAttribute('aria-label', sl); swap.title = sl; }
    if (mode) { mode.setAttribute('aria-label', ml); mode.title = ml; }
  }
  labels();

  var swapBtn = document.getElementById('swap-theme');
  if (swapBtn) swapBtn.addEventListener('click', function () {
    root.dataset.theme = root.dataset.theme === 'neon' ? 'sunset' : 'neon';
    save('pc-theme', root.dataset.theme); labels();
  });
  var modeBtn = document.getElementById('toggle-mode');
  if (modeBtn) modeBtn.addEventListener('click', function () {
    root.dataset.mode = root.dataset.mode === 'dark' ? 'light' : 'dark';
    save('pc-mode', root.dataset.mode); labels();
  });

  // phone menu
  var menuBtn = document.getElementById('menu-btn');
  var menu = document.getElementById('mobile-nav');
  function setMenu(open) {
    if (!menuBtn || !menu) return;
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    menu.hidden = !open;
  }
  if (menuBtn) menuBtn.addEventListener('click', function () { setMenu(menu.hidden); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menu && !menu.hidden) { setMenu(false); menuBtn.focus(); } });
  window.addEventListener('resize', function () { if (window.innerWidth > 960) setMenu(false); });

  // reel: load the video in place on click
  document.querySelectorAll('.reel[data-video]').forEach(function (box) {
    var link = box.querySelector('.reel-play');
    if (!link) return;
    link.addEventListener('click', function (e) {
      e.preventDefault();
      var f = document.createElement('iframe');
      f.src = 'https://www.youtube-nocookie.com/embed/' + box.dataset.video + '?autoplay=1&rel=0';
      f.title = (link.getAttribute('aria-label') || 'Play video').replace(/^Play /, '');
      f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      f.allowFullscreen = true;
      box.innerHTML = '';
      box.appendChild(f);
    });
  });

  // home: newest Substack post, written to assets/latest-post.json by a GitHub Action
  var card = document.getElementById('latest-post');
  if (card && window.fetch) {
    fetch('assets/latest-post.json', { cache: 'no-cache' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (p) {
        if (!p || !p.title || !/^https:\/\/spaceacee\.substack\.com\//.test(p.url || '')) return;
        card.href = p.url;
        card.querySelector('.post-title').textContent = p.title;
        card.querySelector('.post-sum').textContent = p.summary || '';
        card.querySelector('.post-more').firstChild.nodeValue = 'Read the post ';
        var d = card.querySelector('.post-date');
        if (p.date) {
          var dt = new Date(p.date + 'T12:00:00');
          d.textContent = 'Latest post · ' + dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
        }
        if (/^https:\/\//.test(p.image || '')) {
          var box = card.querySelector('.post-img');
          box.querySelector('img').src = p.image;
          box.hidden = false;
        }
      })
      .catch(function () {});
  }

  // case file filter
  var chips = document.querySelectorAll('.chip[data-filter]');
  var rows = document.querySelectorAll('#cases li');
  var empty = document.getElementById('cases-empty');
  chips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      var f = chip.dataset.filter, shown = 0;
      chips.forEach(function (c) { c.setAttribute('aria-pressed', c === chip ? 'true' : 'false'); });
      rows.forEach(function (r) { var ok = f === 'All' || (' ' + (r.dataset.tags || '') + ' ').indexOf(' ' + f + ' ') > -1; r.hidden = !ok; if (ok) shown++; });
      if (empty) empty.hidden = shown > 0;
    });
  });

  // case file table of contents: mark the section in view
  var toc = document.querySelectorAll('.toc a');
  if (toc.length && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        toc.forEach(function (a) { a.classList.toggle('on', a.getAttribute('href') === '#' + en.target.id); });
      });
    }, { rootMargin: '-30% 0px -60% 0px' });
    document.querySelectorAll('.case-sec').forEach(function (s) { io.observe(s); });
  }
})();

// contact: copy email
document.querySelectorAll('.copy-btn[data-copy]').forEach(function (btn) {
  btn.addEventListener('click', function () {
    var status = document.querySelector('.copy-status');
    var text = btn.dataset.copy;
    var done = function () { if (status) status.textContent = 'Email copied.'; };
    var fail = function () { if (status) status.textContent = text; };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fail); else fail();
  });
});

// glitch art lightbox
(function () {
  var lb = document.getElementById('lightbox');
  if (!lb || typeof lb.showModal !== 'function') return;
  var img = lb.querySelector('img');
  document.querySelectorAll('.g-item').forEach(function (b) {
    b.addEventListener('click', function () {
      var t = b.querySelector('img');
      img.src = b.dataset.full; img.alt = t ? t.alt : '';
      lb.showModal();
    });
  });
  lb.querySelector('.lb-close').addEventListener('click', function () { lb.close(); });
  lb.addEventListener('click', function (e) { if (e.target === lb || e.target === img) lb.close(); });
})();

// resume menus: close on outside click or Escape, one open at a time
(function () {
  var menus = document.querySelectorAll('.resume-menu');
  if (!menus.length) return;
  document.addEventListener('click', function (e) {
    menus.forEach(function (m) { if (m.open && !m.contains(e.target)) m.open = false; });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    menus.forEach(function (m) { if (m.open) { m.open = false; m.querySelector('summary').focus(); } });
  });
  menus.forEach(function (m) {
    m.addEventListener('toggle', function () {
      if (m.open) menus.forEach(function (o) { if (o !== m) o.open = false; });
    });
  });
})();
