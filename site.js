/* Realms of Legacy — site.js */
(function () {
  'use strict';

  /* ── Nav toggle ──────────────────────────────────────────── */
  var nav     = document.getElementById('sidenav');
  var overlay = document.getElementById('nav-overlay');
  var btn     = document.getElementById('menu-btn');
  var content = document.getElementById('content');

  function isMobile() { return window.innerWidth < 769; }

  function openNav() {
    if (isMobile()) {
      nav.classList.add('open');
      overlay.classList.add('active');
    } else {
      nav.classList.remove('collapsed');
      if (content) content.classList.remove('full-width');
      localStorage.setItem('nav-open', '1');
    }
  }

  function closeNav() {
    if (isMobile()) {
      nav.classList.remove('open');
      overlay.classList.remove('active');
    } else {
      nav.classList.add('collapsed');
      if (content) content.classList.add('full-width');
      localStorage.setItem('nav-open', '0');
    }
  }

  function toggleNav() {
    if (isMobile()) {
      nav.classList.contains('open') ? closeNav() : openNav();
    } else {
      nav.classList.contains('collapsed') ? openNav() : closeNav();
    }
  }

  if (btn) btn.addEventListener('click', toggleNav);
  if (overlay) overlay.addEventListener('click', closeNav);

  // Restore desktop preference
  window.addEventListener('DOMContentLoaded', function () {
    if (!isMobile()) {
      var pref = localStorage.getItem('nav-open');
      // default open on desktop
      if (pref === '0') {
        nav.classList.add('collapsed');
        if (content) content.classList.add('full-width');
      }
    }
  });

  // Close nav on mobile when a link is clicked
  if (nav) {
    nav.addEventListener('click', function (e) {
      if (e.target.tagName === 'A' && isMobile()) closeNav();
    });
  }

  /* ── Highlight active nav link ───────────────────────────── */
  window.addEventListener('DOMContentLoaded', function () {
    var current = location.pathname.split('/').pop() || 'index.html';
    document.querySelectorAll('#sidenav a').forEach(function (a) {
      var href = a.getAttribute('href');
      if (href === current || (current === '' && href === 'index.html')) {
        a.classList.add('active');
      }
    });
  });

  /* ── Search ──────────────────────────────────────────────── */
  var searchIndex = null;

  function loadIndex(cb) {
    if (searchIndex) { cb(searchIndex); return; }
    // Determine base path
    var base = location.pathname.replace(/\/[^/]*$/, '/');
    fetch(base + 'search-index.json')
      .then(function (r) { return r.json(); })
      .then(function (data) { searchIndex = data; cb(data); })
      .catch(function () { cb([]); });
  }

  function escapeRe(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function highlight(text, query) {
    if (!query) return text;
    var words = query.trim().split(/\s+/).filter(Boolean);
    var re = new RegExp('(' + words.map(escapeRe).join('|') + ')', 'gi');
    return text.replace(re, '<mark>$1</mark>');
  }

  function snippet(body, query, len) {
    len = len || 160;
    if (!query) return body.slice(0, len) + (body.length > len ? '…' : '');
    var words = query.trim().split(/\s+/).filter(Boolean);
    var re    = new RegExp(words.map(escapeRe).join('|'), 'i');
    var idx   = body.search(re);
    if (idx < 0) return body.slice(0, len) + '…';
    var start = Math.max(0, idx - 60);
    var chunk = body.slice(start, start + len);
    return (start > 0 ? '…' : '') + chunk + (start + len < body.length ? '…' : '');
  }

  function doSearch(query) {
    if (!query || query.trim().length < 2) return [];
    var q     = query.trim().toLowerCase();
    var words = q.split(/\s+/).filter(Boolean);
    var results = [];
    (searchIndex || []).forEach(function (entry) {
      var haystack = (entry.title + ' ' + entry.body).toLowerCase();
      var score = 0;
      words.forEach(function (w) {
        if (entry.title.toLowerCase().indexOf(w) >= 0) score += 3;
        var count = (haystack.match(new RegExp(escapeRe(w), 'g')) || []).length;
        score += count;
      });
      if (score > 0) results.push({ entry: entry, score: score });
    });
    results.sort(function (a, b) { return b.score - a.score; });
    return results.slice(0, 40);
  }

  /* Live search dropdown */
  var searchInput = document.getElementById('search-input');
  var searchForm  = document.getElementById('search-form');
  var dropdown    = null;

  function buildDropdown() {
    if (dropdown) return dropdown;
    dropdown = document.createElement('div');
    dropdown.id = 'search-dropdown';
    dropdown.style.cssText = [
      'position:fixed',
      'top:var(--top-h)',
      'right:0',
      'width:360px',
      'max-width:90vw',
      'max-height:60vh',
      'overflow-y:auto',
      'background:#fff',
      'border:1px solid #ddd',
      'border-top:none',
      'box-shadow:0 8px 24px rgba(0,0,0,.15)',
      'z-index:200',
      'border-radius:0 0 8px 8px',
      'font-family:var(--ui-font)',
    ].join(';');
    document.body.appendChild(dropdown);
    return dropdown;
  }

  function hideDropdown() {
    if (dropdown) dropdown.innerHTML = '';
  }

  function showDropdown(results, query) {
    var dd = buildDropdown();
    if (!results.length) {
      dd.innerHTML = '<div style="padding:16px 18px;color:#888;font-size:.88rem">No results</div>';
      return;
    }
    var base = location.pathname.replace(/\/[^/]*$/, '/');
    dd.innerHTML = results.slice(0, 10).map(function (r) {
      var url   = base + r.entry.page + '.html#' + r.entry.anchor;
      var snip  = highlight(snippet(r.entry.body, query), query);
      var title = highlight(r.entry.title, query);
      return '<a href="' + url + '" style="display:block;padding:12px 18px;border-bottom:1px solid #f0f0f0;text-decoration:none;color:#1c1c24;transition:background .1s" onmouseover="this.style.background=\'#f5f4ff\'" onmouseout="this.style.background=\'\'"><div style="font-weight:600;font-size:.9rem;color:#2e2660">' + title + '</div><div style="font-size:.8rem;color:#888;margin-bottom:3px">' + r.entry.page.replace(/-/g,' ') + '</div><div style="font-size:.82rem;color:#555;line-height:1.4">' + snip + '</div></a>';
    }).join('');
  }

  if (searchInput) {
    var debounceTimer;
    searchInput.addEventListener('input', function () {
      clearTimeout(debounceTimer);
      var q = searchInput.value.trim();
      if (q.length < 2) { hideDropdown(); return; }
      debounceTimer = setTimeout(function () {
        loadIndex(function () {
          var results = doSearch(q);
          showDropdown(results, q);
        });
      }, 180);
    });

    searchInput.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { hideDropdown(); searchInput.blur(); }
      if (e.key === 'Enter') {
        e.preventDefault();
        var q = searchInput.value.trim();
        if (q) {
          var base = location.pathname.replace(/\/[^/]*$/, '/');
          location.href = base + 'search.html?q=' + encodeURIComponent(q);
        }
      }
    });

    document.addEventListener('click', function (e) {
      if (!searchForm.contains(e.target)) hideDropdown();
    });
  }

  if (searchForm) {
    searchForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var q = searchInput ? searchInput.value.trim() : '';
      if (q) {
        var base = location.pathname.replace(/\/[^/]*$/, '/');
        location.href = base + 'search.html?q=' + encodeURIComponent(q);
      }
    });
  }

  /* Full search page */
  var resultsContainer = document.getElementById('search-results');
  if (resultsContainer) {
    var params = new URLSearchParams(location.search);
    var q      = params.get('q') || '';
    var qInput = document.getElementById('search-page-input');
    if (qInput) qInput.value = q;

    var countEl = document.getElementById('search-count');
    var queryEl = document.getElementById('search-query-label');
    if (queryEl) queryEl.textContent = q ? '"' + q + '"' : '';

    if (q) {
      loadIndex(function () {
        var results = doSearch(q);
        if (countEl) countEl.textContent = results.length + ' result' + (results.length !== 1 ? 's' : '');
        if (!results.length) {
          resultsContainer.innerHTML = '<div class="no-results"><p>No results for <strong>"' + q + '"</strong>.</p></div>';
          return;
        }
        var base = location.pathname.replace(/\/[^/]*$/, '/');
        resultsContainer.innerHTML = results.map(function (r) {
          var url   = base + r.entry.page + '.html#' + r.entry.anchor;
          var snip  = highlight(snippet(r.entry.body, q, 220), q);
          var title = highlight(r.entry.title, q);
          return '<div class="result-item"><div class="result-section">' + r.entry.page.replace(/-/g,' ') + '</div><a href="' + url + '">' + title + '</a><div class="result-snippet">' + snip + '</div></div>';
        }).join('');
      });
    } else {
      if (countEl) countEl.textContent = '';
      resultsContainer.innerHTML = '<div class="no-results"><p>Enter a search term above.</p></div>';
    }
  }

})();
