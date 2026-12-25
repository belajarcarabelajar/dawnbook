(function () {
  var statusEl = document.getElementById('profil-status');
  if (!statusEl) return;

  function byId(id) { return document.getElementById(id); }

  function el(tag, className, text, i18nKey) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    if (i18nKey) node.setAttribute('data-i18n', i18nKey);
    return node;
  }

  function localize() { if (window.applyLocale) window.applyLocale(); }

  function showStatus(node) {
    statusEl.textContent = '';
    if (node) statusEl.appendChild(node);
    localize();
  }

  /* Number and word apart, so the locale can change the word alone. */
  function amount(value, word, i18nKey) {
    var span = el('span', 'profil-jumlah', value + ' ');
    span.appendChild(el('span', null, word, i18nKey));
    return span;
  }

  function chapterNumber(path) {
    var m = /\/(\d+)_[^/]*$/.exec(path);
    return m ? Number(m[1]) : null;
  }

  function bookLink(row, books) {
    var link = el('a', null, books[row.book_slug] ? books[row.book_slug].title : row.book_slug);
    link.setAttribute('href', '/books/' + row.book_slug + '/');
    return link;
  }

  function bookItem(row, books) {
    var li = el('li');
    li.appendChild(bookLink(row, books));
    var chapters = books[row.book_slug] ? books[row.book_slug].chapters : 0;
    /* A renamed chapter can leave more chapters read than the book has now. */
    var read = chapters ? Math.min(row.chapters_read, chapters) : row.chapters_read;
    if (chapters) {
      var bar = el('progress');
      bar.setAttribute('max', String(chapters));
      bar.setAttribute('value', String(read));
      bar.setAttribute('aria-hidden', 'true');
      li.appendChild(bar);
    }
    var info = el('p', 'profil-rincian');
    info.appendChild(amount(chapters ? read + '/' + chapters : read, 'bab', 'profil.unit.chapters'));
    info.appendChild(amount(row.quizzes_taken, 'kuis', 'profil.unit.quizzes'));
    info.appendChild(amount(row.points, 'poin', 'profil.unit.points'));
    li.appendChild(info);
    return li;
  }

  var KINDS = {
    read: ['Selesai membaca', 'profil.kind.read'],
    quiz: ['Kuis', 'profil.kind.quiz'],
    quiz_retake: ['Kuis diulang', 'profil.kind.retake']
  };

  function eventItem(row, books) {
    var li = el('li', 'profil-kejadian');
    var what = el('span');
    var kind = KINDS[row.kind] || [row.kind];
    what.appendChild(el('span', null, kind[0], kind[1]));
    var n = chapterNumber(row.chapter_path);
    if (n !== null) {
      what.appendChild(document.createTextNode(' '));
      what.appendChild(el('span', null, 'bab', 'profil.unit.chapter'));
      what.appendChild(document.createTextNode(' ' + n));
    }
    what.appendChild(document.createTextNode(', '));
    what.appendChild(bookLink(row, books));
    li.appendChild(what);
    li.appendChild(el('strong', null, '+' + row.points));
    return li;
  }

  function fill(listEl, rows, makeItem, books) {
    listEl.textContent = '';
    rows.forEach(function (row) { listEl.appendChild(makeItem(row, books)); });
    if (rows.length === 0) listEl.appendChild(el('li', null, 'Belum ada. Baca satu bab sampai akhir untuk mulai mengumpulkan poin.', 'profil.empty'));
  }

  function render(data) {
    var books = {};
    try { books = JSON.parse(byId('profil-data-buku').textContent) || {}; } catch (e) { console.warn('profile books:', e); }
    byId('profil-nama').textContent = data.name || '';
    if (data.picture) {
      byId('profil-foto').src = data.picture;
      byId('profil-foto').hidden = false;
    }
    byId('profil-poin').textContent = data.points;
    byId('profil-bulan').textContent = data.month_points;
    byId('profil-bab').textContent = data.chapters_read;
    byId('profil-kuis').textContent = data.quizzes_taken;
    fill(byId('profil-buku'), data.books, bookItem, books);
    fill(byId('profil-riwayat'), data.recent, eventItem, books);
    byId('profil-isi').hidden = false;
    showStatus(null);
  }

  function boot() {
    fetch('/api/profile', { credentials: 'same-origin', cache: 'no-store' })
      .then(function (r) {
        if (r.status === 401) {
          var link = el('a', 'btn-primary', 'Masuk untuk melihat poinmu', 'profil.signin');
          link.setAttribute('href', '/sign-in?redirect_url=/profil');
          showStatus(link);
          return;
        }
        if (!r.ok) throw new Error('profile ' + r.status);
        return r.json().then(render);
      })
      .catch(function (err) {
        console.warn('profile load error:', err);
        showStatus(el('p', null, 'Profil belum bisa dimuat. Coba lagi nanti.', 'profil.error'));
      });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
