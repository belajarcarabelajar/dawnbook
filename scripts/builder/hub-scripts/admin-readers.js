(function () {
  var table = document.getElementById('pembaca-tabel');
  if (!table) return;
  var statusEl = document.getElementById('pembaca-status');
  var form = document.getElementById('pembaca-periode');
  /* Only the newest request may fill the table. */
  var latest = 0;

  function showStatus(text, i18nKey) {
    statusEl.textContent = '';
    if (text) {
      var p = document.createElement('p');
      p.textContent = text;
      p.setAttribute('data-i18n', i18nKey);
      statusEl.appendChild(p);
    }
    if (window.applyLocale) window.applyLocale();
  }

  function cell(text) {
    var td = document.createElement('td');
    if (text != null) td.textContent = text;
    return td;
  }

  function readerRow(reader, i) {
    var tr = document.createElement('tr');
    tr.appendChild(cell(i + 1));
    var who = cell(null);
    if (reader.name) {
      var name = document.createElement('strong');
      name.textContent = reader.name;
      who.appendChild(name);
    }
    var email = document.createElement('span');
    email.textContent = reader.email;
    who.appendChild(email);
    tr.appendChild(who);
    tr.appendChild(cell(reader.points));
    tr.appendChild(cell(reader.chapters_read));
    tr.appendChild(cell(reader.quizzes_taken));
    return tr;
  }

  function render(readers) {
    var body = table.querySelector('tbody');
    body.textContent = '';
    readers.forEach(function (reader, i) { body.appendChild(readerRow(reader, i)); });
    table.hidden = readers.length === 0;
    if (readers.length === 0) showStatus('Belum ada poin pada periode ini.', 'pembaca.empty');
    else showStatus(null);
  }

  function load() {
    var request = ++latest;
    var query = [];
    [['from', 'pembaca-dari'], ['to', 'pembaca-sampai']].forEach(function (pair) {
      var value = document.getElementById(pair[1]).value;
      if (value) query.push(pair[0] + '=' + encodeURIComponent(value));
    });
    table.hidden = true;
    showStatus('Memuat daftar...', 'pembaca.loading');
    fetch('/api/admin/readers' + (query.length ? '?' + query.join('&') : ''), { credentials: 'same-origin', cache: 'no-store' })
      .then(function (r) {
        if (request !== latest) return;
        if (r.status === 401 || r.status === 403) { showStatus('Halaman ini khusus admin.', 'pembaca.forbidden'); return; }
        if (r.status === 400) { showStatus('Periksa lagi tanggalnya. Tanggal akhir tidak boleh sebelum tanggal awal.', 'pembaca.period'); return; }
        if (!r.ok) throw new Error('readers ' + r.status);
        return r.json().then(function (data) { if (request === latest) render(data.readers); });
      })
      .catch(function (err) {
        console.warn('readers load error:', err);
        if (request === latest) showStatus('Daftar belum bisa dimuat. Coba lagi nanti.', 'pembaca.error');
      });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    load();
  });
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', load);
  } else {
    load();
  }
})();
