(function () {
  var listEl = document.getElementById('kuis-list');
  if (!listEl) return;

  function readTitles() {
    var node = document.getElementById('kuis-book-titles');
    if (!node) return {};
    try {
      return JSON.parse(node.textContent) || {};
    } catch (e) {
      return {};
    }
  }

  /* A slug missing from the build's title list still gets a readable name. */
  function slugTitle(slug) {
    return String(slug).split('-').map(function (w) {
      return w ? w.charAt(0).toUpperCase() + w.slice(1) : w;
    }).join(' ');
  }

  function chapterLabel(path) {
    var name = path.slice(path.lastIndexOf('/') + 1);
    var m = /^(\d+)_/.exec(name);
    return m ? 'Bab ' + m[1] : name.replace(/\.html$/, '');
  }

  function el(tag, text, i18nKey) {
    var node = document.createElement(tag);
    if (text != null) node.textContent = text;
    if (i18nKey) node.setAttribute('data-i18n', i18nKey);
    return node;
  }

  function show(nodes) {
    listEl.textContent = '';
    for (var i = 0; i < nodes.length; i++) listEl.appendChild(nodes[i]);
    if (window.applyLocale) window.applyLocale();
  }

  function signInPrompt() {
    var p = el('p');
    var a = el('a', 'Masuk untuk melihat skor kuismu', 'kuis.signin');
    a.setAttribute('href', '/sign-in?redirect_url=/kuis');
    a.className = 'btn-primary';
    p.appendChild(a);
    return p;
  }

  function scoreSpan(i18nKey, label, value, total) {
    var span = el('span');
    span.className = 'kuis-skor';
    span.appendChild(el('span', label, i18nKey));
    span.appendChild(document.createTextNode(' ' + Number(value) + '/' + Number(total)));
    return span;
  }

  function render(scores, titles) {
    var books = {};
    var slugs = [];
    for (var i = 0; i < scores.length; i++) {
      var row = scores[i];
      if (!row || typeof row.book_slug !== 'string' || typeof row.chapter_path !== 'string') continue;
      if (!books[row.book_slug]) {
        books[row.book_slug] = [];
        slugs.push(row.book_slug);
      }
      books[row.book_slug].push(row);
    }
    function titleOf(slug) {
      return typeof titles[slug] === 'string' ? titles[slug] : slugTitle(slug);
    }
    slugs.sort(function (a, b) { return titleOf(a).localeCompare(titleOf(b)); });
    return slugs.map(function (slug) {
      var section = el('section');
      section.className = 'kuis-book';
      section.appendChild(el('h3', titleOf(slug)));
      var ul = el('ul');
      books[slug].sort(function (a, b) {
        return a.chapter_path < b.chapter_path ? -1 : a.chapter_path > b.chapter_path ? 1 : 0;
      }).forEach(function (row) {
        var li = el('li');
        var a = el('a', chapterLabel(row.chapter_path));
        a.setAttribute('href', row.chapter_path.replace(/\.html$/, ''));
        li.appendChild(a);
        li.appendChild(document.createTextNode(' '));
        li.appendChild(scoreSpan('kuis.latest', 'Terakhir', row.latest_score, row.total));
        li.appendChild(document.createTextNode(' '));
        li.appendChild(scoreSpan('kuis.best', 'Terbaik', row.best_score, row.best_total));
        ul.appendChild(li);
      });
      section.appendChild(ul);
      return section;
    });
  }

  function boot() {
    fetch('/api/quiz', { credentials: 'same-origin', cache: 'no-store' })
      .then(function (r) {
        if (r.status === 401) {
          show([signInPrompt()]);
          return;
        }
        if (!r.ok) throw new Error('quiz scores ' + r.status);
        return r.json().then(function (data) {
          var scores = data && Array.isArray(data.scores) ? data.scores : [];
          var nodes = scores.length ? render(scores, readTitles()) : [];
          show(nodes.length ? nodes : [el('p', 'Kamu belum mengerjakan kuis.', 'kuis.empty')]);
        });
      })
      .catch(function () {
        show([el('p', 'Skor kuis belum bisa dimuat. Coba lagi nanti.', 'kuis.error')]);
      });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
