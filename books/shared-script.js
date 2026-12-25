// MathJax 2 inline-math config: enable $...$ as inline delimiter.
// Must be defined BEFORE the MathJax script loads.
// pulldown-cmark (mdBook's markdown parser) strips \( as an escape sequence,
// rendering it as plain (, so \(...\) never reaches MathJax.
// Using $...$ avoids this because dollar signs are not markdown escape characters.
window.MathJax = {
    tex2jax: {
        inlineMath: [['$', '$'], ['\\(', '\\)']],
        displayMath: [['$$', '$$'], ['\\[', '\\]']],
        processEscapes: true,
        skipTags: ['script', 'noscript', 'style', 'textarea', 'pre', 'code']
    },
    TeX: {
        equationNumbers: { autoNumber: 'AMS' }
    }
};

// MathJax re-render safety net.
//
// WHY THIS EXISTS:
// MathJax is loaded with `defer` in head.hbs, which guarantees it executes
// after full HTML parse. To guarantee automatic typesetting on all chapter
// navigations (next/prev buttons, swipe gestures, bfcache restoration, popstate):
//   1. Runs on DOMContentLoaded / readyState
//   2. Runs on window load
//   3. Runs on `pageshow` ONLY when e.persisted (bfcache restore, Rule 10)
//   4. Runs on `popstate` and `hashchange` (history navigation)
//   5. Registers MathJax Startup Hook for initial load
// Debounce (~100ms trailing) guards against double typeset on rapid
// navigation events (load + pageshow + popstate firing together).
(function() {
    function retypeset() {
        if (window.MathJax && window.MathJax.Hub) {
            try {
                if (window.MathJax.Hub.inputJax && window.MathJax.ElementJax) {
                    window.MathJax.Hub.Queue(['Typeset', window.MathJax.Hub]);
                } else if (window.MathJax.Hub.Register && window.MathJax.Hub.Register.StartupHook) {
                    window.MathJax.Hub.Register.StartupHook("End", function() {
                        try {
                            window.MathJax.Hub.Queue(['Typeset', window.MathJax.Hub]);
                        } catch(err) {
                            console.warn('MathJax StartupHook typeset error:', err);
                        }
                    });
                }
            } catch(e) {
                console.warn('MathJax retypeset error:', e);
            }
        }
    }

    // Trailing debounce (~100ms): collapse bursts of nav events into one typeset.
    var retypesetTimer = null;
    function debouncedRetypeset() {
        if (retypesetTimer) { clearTimeout(retypesetTimer); }
        retypesetTimer = setTimeout(retypeset, 100);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', retypeset);
    } else {
        retypeset();
    }

    window.addEventListener('load', function() {
        if (window.MathJax && window.MathJax.Hub) {
            window.MathJax.Hub.Queue(['Typeset', window.MathJax.Hub]);
        } else {
            debouncedRetypeset();
        }
    });
    window.addEventListener('pageshow', function(e) {
        if (e && e.persisted) {
            debouncedRetypeset();
        }
    });
    window.addEventListener('popstate', debouncedRetypeset);
    window.addEventListener('hashchange', debouncedRetypeset);
})();


// Client-side gating & checkpoint system
//
// Replaces the previous Clerk-based gating. Instead of injecting Clerk's
// JS, we call /api/auth/me (which reads the __Host-session_id cookie) to decide
// whether the visitor is signed in. For non-public pages, signed-out
// visitors are redirected to /sign-in. This avoids a flash of unauth'd
// content because the auth check resolves before the page is revealed.
(function() {
    var icon = document.querySelector("link[rel~='icon']");
    if (!icon) { icon = document.createElement('link'); icon.rel = 'icon'; document.head.appendChild(icon); }
    icon.type = 'image/svg+xml';
    icon.href = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">📓</text></svg>';

    var currentPath = window.location.pathname;
    var path = decodeURIComponent(currentPath);
    var basename = path.split('/').pop() || '';

    // Gating rule: dynamic SEO-first gating based on entry point.
    // Public pages reveal immediately; gated pages stay hidden until the
    // auth check resolves.
    var freeChapter = null;
    try { freeChapter = sessionStorage.getItem('free_chapter_viewed'); } catch(e) { console.error('sessionStorage getItem error', e); }
    var isPublic = (freeChapter === currentPath) || (freeChapter && decodeURIComponent(freeChapter) === path) || basename === 'index.html' || basename === '' || basename === 'toc.html' || basename === '404.html' || !!document.querySelector('meta[name="dawnbook-free-chapter"]');

    // Internal chapter-to-chapter navigation detection (same pattern as
    // isInternalNavigation in handleCheckpoint below): if the referrer is a
    // page of the same book, this is a chapter hop, not a cold entry.
    // Computed here so the hide decision below can use it synchronously.
    var gatingPathParts = currentPath.split('/').filter(Boolean);
    var gatingBookIndex = gatingPathParts.indexOf('books');
    var gatingBookSlug = (gatingBookIndex !== -1 && gatingPathParts.length > gatingBookIndex + 1) ? gatingPathParts[gatingBookIndex + 1] : null;
    var isInternalChapterNav = !!(gatingBookSlug && document.referrer && document.referrer.indexOf('/books/' + gatingBookSlug + '/') !== -1);

    function reveal() {
        if (!isPublic) {
            document.documentElement.style.opacity = '1';
            document.documentElement.style.visibility = 'visible';
        }
    }

    function redirectToSignIn() {
        window.location.href = '/sign-in?redirect_url=' + encodeURIComponent(window.location.pathname);
    }

    function handleCheckpoint() {
        var pathParts = currentPath.split('/').filter(Boolean);
        var bookIndex = pathParts.indexOf('books');
        if (bookIndex === -1 || pathParts.length <= bookIndex + 1) return;
        
        var bookSlug = pathParts[bookIndex + 1];
        var isRoot = (currentPath === '/books/' + bookSlug) || (currentPath === '/books/' + bookSlug + '/') || (currentPath === '/books/' + bookSlug + '/index.html');
        var hasRedirected = new URLSearchParams(window.location.search).get('redirected');
        var isInternalNavigation = document.referrer && document.referrer.indexOf('/books/' + bookSlug + '/') !== -1;

        var bookInfo = isRoot ? document.querySelector('.dawnbook-buku') : null;
        var savedPath = null;

        function withHtml(p) {
            return !p.endsWith('.html') && p.indexOf('/content/') !== -1 ? p + '.html' : p;
        }

        window.saveProgress = function(isCompleted) {
            var cleanPath = withHtml(currentPath);
            if (isRoot) {
                // The main page shows the text of chapter 1, so finishing it counts as chapter 1.
                var firstChapter = document.querySelector('.sidebar a');
                if (!firstChapter || !firstChapter.pathname) return;
                cleanPath = withHtml(firstChapter.pathname);
            }
            var payload = { bookSlug: bookSlug, path: savedPath || cleanPath };
            if (isCompleted) {
                payload.completed_path = cleanPath;
            }
            fetch('/api/progress', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'same-origin',
                body: JSON.stringify(payload),
                keepalive: true
            }).then(function(res) {
                if (!res.ok) { console.error('Save progress failed: HTTP ' + res.status); }
                return res.json();
            }).then(function(data) {
                if (data && data.completed_paths && window.updateBookProgress) {
                    window.updateBookProgress(data.completed_paths);
                }
            }).catch(function(e) { console.error('Save progress network error', e); });
        };

        // Turn the start button of the cover block (scripts/builder/book-info.ts) into a resume button.
        function showReadingPlace(completedPaths) {
            var done = completedPaths.map(withHtml);
            var rows = Array.from(bookInfo.querySelectorAll('.dawnbook-buku-bab li'));
            var paths = rows.map(function(row) { return withHtml(row.querySelector('a').pathname); });
            var isDone = function(p) { return done.indexOf(p) !== -1; };
            var last = paths.indexOf(savedPath);
            var place = last !== -1 && isDone(savedPath) && last + 1 < rows.length ? last + 1 : last;

            rows.forEach(function(row, i) {
                row.classList.toggle('dawnbook-buku-kini', i === place);
                if (isDone(paths[i])) {
                    row.querySelector('.dawnbook-buku-menit').innerHTML = '<svg role="img" aria-label="Selesai" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"></path></svg>';
                }
            });
            if (place === -1) return;

            var link = rows[place].querySelector('a');
            var button = bookInfo.querySelector('.dawnbook-buku-tombol');
            bookInfo.querySelector('.dawnbook-buku-lanjut-teks').textContent = (place === last ? 'Terakhir kamu baca bab ' : 'Berikutnya bab ') + (place + 1) + ',';
            bookInfo.querySelector('.dawnbook-buku-lanjut strong').textContent = link.textContent;
            bookInfo.querySelector('.dawnbook-buku-lanjut-ket').textContent = paths.filter(isDone).length + ' dari ' + rows.length + ' bab selesai';
            button.textContent = 'Lanjut baca';
            button.href = link.pathname;
        }

        function loadReadingPlace() {
            fetch('/api/progress?bookSlug=' + encodeURIComponent(bookSlug), {
                credentials: 'same-origin'
            })
            .then(function(res) { return res.ok ? res.json() : null; })
            .then(function(data) {
                // Signed out or an error: checkpointHandled stays false, so this page never overwrites a saved place it could not read.
                if (!data) return;
                var completedPaths = data.completed_paths || [];
                if (window.updateBookProgress) window.updateBookProgress(completedPaths);
                savedPath = data.path && data.path.indexOf('/content/') !== -1 ? withHtml(data.path) : null;
                if (bookInfo) {
                    showReadingPlace(completedPaths);
                } else if (savedPath && !isInternalNavigation) {
                    // Premium books have no cover block, so they open the last chapter read.
                    window.location.replace(savedPath + '?redirected=true');
                    return;
                }
                window.checkpointHandled = true;
            })
            .catch(function(e) { console.error('Failed to load progress', e); });
        }

        window.checkpointHandled = false;
        
        // If we are on the root page (table of contents) and we haven't been redirected here
        if (isRoot && !hasRedirected) {
            try {
                if (!sessionStorage.getItem('viewed_' + bookSlug)) {
                    fetch('/api/books/' + encodeURIComponent(bookSlug) + '/view', { method: 'POST', headers: { 'X-Requested-With': 'XMLHttpRequest' }, credentials: 'same-origin', keepalive: true }).catch(function(e){ console.error('view API error', e); });
                    sessionStorage.setItem('viewed_' + bookSlug, '1');
                }
            } catch(e) { console.error('sessionStorage setItem error', e); }
            
            loadReadingPlace();
            window.addEventListener('pageshow', function(e) {
                if (e.persisted) loadReadingPlace();
            });
        } else {
            // If we are NOT on the root page (i.e. we are on a Chapter page), OR we've been redirected here...
            window.checkpointHandled = true;
            if (!isRoot) {
                // Only save progress if we are actually on a chapter page!
                // Never save the root page as progress.
                window.saveProgress();
            }
        }
    }

    // Bootstrap: ask the server if the visitor is signed in, then either
    // reveal the page (public or signed-in) or bounce to /sign-in.
    function checkAuth() {
        fetch('/api/auth/me', { credentials: 'same-origin', cache: 'no-store' })
            .then(function(r) {
                if (r.ok) return r.json();
                return null;
            })
            .then(function(user) {
                if (!user || !user.id) {
                    if (!isPublic) {
                        redirectToSignIn();
                        return;
                    }
                    reveal();
                    handleCheckpoint();
                } else {
                    reveal();
                    handleCheckpoint();
                }
            })
            .catch(function() {
                // Network failure: fall back to public behaviour (reveal
                // and continue), so the page is at least readable.
                reveal();
                if (isPublic) handleCheckpoint();
                else redirectToSignIn();
            });
    }

    // Gating rule: dynamic SEO-first gating based on entry point.
    // Public pages reveal immediately; gated pages stay hidden until the
    // auth check resolves — EXCEPT on internal chapter-to-chapter hops
    // within the same book, where the page is never hidden (no white flash
    // while checkAuth resolves async). checkAuth still runs and redirects
    // to /sign-in when the session is invalid; the edge middleware
    // (functions/_middleware.ts:143-155) remains the real enforcer.
    if (!isPublic && !isInternalChapterNav) {
        document.documentElement.style.opacity = '0';
        document.documentElement.style.visibility = 'hidden';
    }

    checkAuth();
})();

document.addEventListener('DOMContentLoaded', function() {
    const rightButtons = document.querySelector('.right-buttons');
    if (rightButtons) {
        const backToHub = document.createElement('a');
        backToHub.href = '/';
        backToHub.className = 'icon-button';
        backToHub.title = 'Back to Hub';
        backToHub.setAttribute('aria-label', 'Back to Hub');
        backToHub.innerHTML = `<span class="fa-svg"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path><polyline points="9 22 9 12 15 12 15 22"></polyline></svg></span>`;
        rightButtons.appendChild(backToHub);
    }

    // Auto-close sidebar on mobile after clicking a chapter link
    const sidebar = document.querySelector('.sidebar');
    if (sidebar) {
        sidebar.addEventListener('click', function(e) {
            const link = e.target.closest('a');
            // Only trigger if it's an actual link with an href (not just a toggle)
            if (link && link.getAttribute('href')) {
                if (window.innerWidth < 1080) {
                    const htmlTag = document.documentElement;
                    htmlTag.classList.remove('sidebar-visible');
                    htmlTag.classList.add('sidebar-hidden');

                    const toggle = document.getElementById('mdbook-sidebar-toggle-anchor');
                    if (toggle) {
                        toggle.checked = false;
                    }

                    try {
                        localStorage.setItem('mdbook-sidebar', 'hidden');
                    } catch(err) { console.error('localStorage setItem error', err); }
                }
            }
        });
    }

    // Book Progress Bar Setup
    const bookProgressBar = document.createElement('div');
    bookProgressBar.id = 'book-progress-bar';
    document.body.appendChild(bookProgressBar);

    function normalizePath(p) {
        if (!p) return '';
        p = p.split('#')[0].split('?')[0];
        if (p.endsWith('/')) p += 'index.html';
        if (!p.endsWith('.html') && p.includes('/content/')) p += '.html';
        return p;
    }

    let totalChapterCount = 0;
    const sidebarLinks = document.querySelectorAll('.sidebar a');
    const validChapters = new Set();
    sidebarLinks.forEach(link => {
        if (link.pathname) {
            validChapters.add(normalizePath(link.pathname));
        }
    });
    totalChapterCount = validChapters.size;

    window.updateBookProgress = function(completedPaths) {
        if (totalChapterCount === 0 || !completedPaths) return;
        let completedCount = 0;
        const normalizedCompleted = completedPaths.map(normalizePath);
        validChapters.forEach(ch => {
            if (normalizedCompleted.includes(ch)) {
                completedCount++;
            }
        });
        const progress = Math.min((completedCount / totalChapterCount) * 100, 100);
        bookProgressBar.style.width = progress + '%';
    };

    // Scroll Progress Bar
    const progressBar = document.createElement('div');
    progressBar.id = 'scroll-progress-bar';
    document.body.appendChild(progressBar);

    let isCompleted = false;

    function updateProgress() {
        const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
        const scrollHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;
        const progress = scrollHeight > 0 ? (scrollTop / scrollHeight) * 100 : 100;
        
        progressBar.style.width = progress + '%';

        if (progress >= 98 && !isCompleted) {
            if (window.saveProgress && window.checkpointHandled !== false) {
                isCompleted = true;
                window.saveProgress(true);
            }
        }
    }
    
    window.addEventListener('scroll', updateProgress, { passive: true });
    window.addEventListener('resize', updateProgress, { passive: true });
    updateProgress();
});

// T2 visual bridge + next/prev prefetch hints (progressive enhancement).
// NOTE (honest): prefetch hints are best-effort under the platform no-store
// CDN policy (Rule 3); the browser may still revalidate or skip the
// prefetched response, so this only shortens DNS/TCP/TLS setup in the best
// case and does not guarantee instant chapter loads.
(function() {
    var prefetchedUrls = new Set();

    function addPrefetch(href) {
        if (!href || prefetchedUrls.has(href)) return;
        prefetchedUrls.add(href);
        try {
            var link = document.createElement('link');
            link.rel = 'prefetch';
            link.href = href;
            document.head.appendChild(link);
        } catch (err) {
            console.warn('prefetch hint error:', err);
        }
    }

    function ensureOverlay() {
        var overlay = document.getElementById('chapter-loading-overlay');
        if (overlay) return overlay;
        overlay = document.createElement('div');
        overlay.id = 'chapter-loading-overlay';
        overlay.setAttribute('aria-hidden', 'true');
        var spinner = document.createElement('span');
        spinner.className = 'chapter-spinner';
        overlay.appendChild(spinner);
        document.body.appendChild(overlay);
        return overlay;
    }

    function showChapterOverlay() {
        try {
            ensureOverlay().classList.add('is-visible');
        } catch (err) {
            console.warn('chapter overlay error:', err);
        }
    }

    function prefetchNavChapters() {
        var next = document.querySelector('a.nav-chapters.next');
        var prev = document.querySelector('a.nav-chapters.prev, a.nav-chapters.previous');
        if (next && next.href) addPrefetch(next.href);
        if (prev && prev.href) addPrefetch(prev.href);
    }

    document.addEventListener('click', function(e) {
        var link = e.target && e.target.closest
            ? e.target.closest('a[rel="next"], a[rel="prev"], .sidebar a, a.nav-chapters')
            : null;
        if (link && link.href) showChapterOverlay();
    });

    document.addEventListener('mouseover', function(e) {
        var link = e.target && e.target.closest
            ? e.target.closest('.sidebar a')
            : null;
        if (link && link.href) addPrefetch(link.href);
    });
    document.addEventListener('focusin', function(e) {
        var link = e.target && e.target.closest
            ? e.target.closest('.sidebar a')
            : null;
        if (link && link.href) addPrefetch(link.href);
    });

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', prefetchNavChapters);
    } else {
        prefetchNavChapters();
    }
})();


// Chapter quiz (spec 2026-12-26-poin-pembaca). scripts/quiz/inject-quiz.ts writes an empty
// section.dawnbook-kuis into the chapter HTML at build time. A signed-in reader gets the questions
// from /api/quiz/questions; the server grades the answers, so the page never holds the key.
(function() {
    function el(tag, className, text) {
        var node = document.createElement(tag);
        if (className) node.className = className;
        if (text) node.textContent = text;
        return node;
    }

    function button(label) {
        var node = el('button', 'dawnbook-kuis-tombol', label);
        node.type = 'button';
        return node;
    }

    function signInLink(label) {
        var link = el('a', null, label);
        link.href = '/sign-in?redirect_url=' + encodeURIComponent(window.location.pathname);
        return link;
    }

    function initQuiz() {
        var section = document.querySelector('section.dawnbook-kuis');
        if (!section || section.getAttribute('data-kuis-siap')) return;
        var book = section.getAttribute('data-kuis-book');
        var key = section.getAttribute('data-kuis-key');
        if (!book || !key) return;
        section.setAttribute('data-kuis-siap', '1');
        var chapterPath = '/books/' + book + '/' + key;

        section.appendChild(el('h2', 'dawnbook-kuis-judul', 'Kuis bab'));
        var body = el('div', 'dawnbook-kuis-isi');
        section.appendChild(body);

        function load() {
            body.textContent = '';
            body.appendChild(el('p', 'dawnbook-kuis-catatan', 'Memuat soal...'));
            fetch('/api/quiz/questions?bookSlug=' + encodeURIComponent(book) + '&chapterPath=' + encodeURIComponent(chapterPath), { credentials: 'same-origin' })
                .then(function(res) {
                    if (res.status === 401) { showInvitation(); return; }
                    if (res.status === 404) { section.hidden = true; return; }
                    if (!res.ok) throw new Error('HTTP ' + res.status);
                    return res.json().then(showQuestions);
                })
                .catch(function(err) {
                    console.warn('quiz load error:', err);
                    showLoadError();
                });
        }

        function showInvitation() {
            body.textContent = '';
            var count = section.getAttribute('data-kuis-jumlah');
            body.appendChild(el('p', 'dawnbook-kuis-hasil', count + ' soal menunggumu'));
            body.appendChild(el('p', 'dawnbook-kuis-catatan', 'Masuk untuk mengerjakan kuis bab ini dan mengumpulkan poin.'));
            var link = signInLink('Masuk');
            link.className = 'dawnbook-kuis-tombol';
            body.appendChild(link);
        }

        function showLoadError() {
            body.textContent = '';
            body.appendChild(el('p', 'dawnbook-kuis-catatan', 'Soal kuis belum bisa dimuat.'));
            var retry = button('Coba lagi');
            retry.addEventListener('click', load);
            body.appendChild(retry);
        }

        function showQuestions(quiz) {
            body.textContent = '';
            var saved = el('p', 'dawnbook-kuis-tersimpan');
            body.appendChild(saved);
            showSaved(quiz.saved);

            var items = quiz.questions.map(function(q, i) {
                var fieldset = el('fieldset', 'dawnbook-kuis-soal');
                fieldset.appendChild(el('legend', null, (i + 1) + '. ' + q.question));
                var inputs = [];
                var labels = q.options.map(function(option, j) {
                    var label = el('label', 'dawnbook-kuis-pilihan');
                    var input = document.createElement('input');
                    input.type = 'radio';
                    input.name = 'dawnbook-kuis-' + i;
                    input.value = String(j);
                    label.appendChild(input);
                    label.appendChild(el('span', null, option));
                    fieldset.appendChild(label);
                    inputs.push(input);
                    return label;
                });
                var verdict = el('p', 'dawnbook-kuis-status');
                verdict.hidden = true;
                fieldset.appendChild(verdict);
                var explanation = el('p', 'dawnbook-kuis-penjelasan');
                explanation.hidden = true;
                fieldset.appendChild(explanation);
                body.appendChild(fieldset);
                return { options: q.options, fieldset: fieldset, inputs: inputs, labels: labels, marks: [], verdict: verdict, explanation: explanation };
            });

            var result = el('p', 'dawnbook-kuis-hasil');
            // Focus lands here after checking, because the button that had it goes away.
            result.setAttribute('tabindex', '-1');
            body.appendChild(result);
            var note = el('p', 'dawnbook-kuis-catatan');
            note.setAttribute('aria-live', 'polite');
            body.appendChild(note);
            var actions = el('div', 'dawnbook-kuis-aksi');
            var checkButton = button('Periksa jawaban');
            var resetButton = button('Ulangi');
            resetButton.hidden = true;
            actions.appendChild(checkButton);
            actions.appendChild(resetButton);
            body.appendChild(actions);

            function showSaved(row) {
                saved.textContent = row
                    ? 'Skor terakhir ' + row.latest_score + '/' + row.total + ', terbaik ' + row.best_score + '/' + row.best_total
                    : '';
            }

            function pickOf(item) {
                for (var j = 0; j < item.inputs.length; j++) if (item.inputs[j].checked) return j;
                return null;
            }

            function openItems() {
                return items.filter(function(item) { return pickOf(item) === null; });
            }

            function showCount() {
                note.textContent = (items.length - openItems().length) + ' dari ' + items.length + ' soal terjawab';
            }

            // shared-header.css draws the icon; the hidden words say the same to a screen reader.
            function markOption(item, index, className, words) {
                var label = item.labels[index];
                label.classList.add(className);
                var mark = el('span', 'dawnbook-kuis-tanda');
                mark.appendChild(el('span', 'dawnbook-kuis-tanda-teks', ' (' + words + ')'));
                label.appendChild(mark);
                item.marks.push(mark);
            }

            function showResult(graded) {
                items.forEach(function(item, i) {
                    var answer = graded.results[i];
                    var pick = pickOf(item);
                    item.fieldset.classList.add(answer.correct ? 'is-benar' : 'is-salah');
                    markOption(item, answer.answer_index, 'is-jawaban-benar', answer.correct ? 'jawabanmu, benar' : 'jawaban yang benar');
                    if (!answer.correct) markOption(item, pick, 'is-jawaban-salah', 'jawabanmu, salah');
                    item.verdict.textContent = answer.correct ? 'Benar.' : 'Salah. Jawaban yang benar: ' + item.options[answer.answer_index] + '.';
                    item.verdict.hidden = false;
                    item.explanation.textContent = answer.explanation;
                    item.explanation.hidden = false;
                    item.inputs.forEach(function(input) { input.disabled = true; });
                });
                showSaved(graded.saved);
                note.textContent = '';
                var link = el('a', null, 'Lihat poinmu di profil');
                link.href = '/profil';
                note.appendChild(link);
                result.textContent = graded.score + ' dari ' + graded.total + ' benar' + (graded.points_earned > 0 ? ', +' + graded.points_earned + ' poin' : '');
                checkButton.hidden = true;
                resetButton.hidden = false;
                result.focus();
            }

            function showCheckError(status) {
                note.textContent = '';
                if (status === 401) note.appendChild(signInLink('Masuk lagi untuk memeriksa jawabanmu'));
                else if (status === 409) note.textContent = 'Soal kuis ini baru diperbarui. Muat ulang halaman untuk mengerjakan versi terbarunya.';
                else note.textContent = 'Jawabanmu belum bisa diperiksa. Coba lagi sebentar lagi.';
            }

            body.addEventListener('change', showCount);

            checkButton.addEventListener('click', function() {
                var open = openItems();
                if (open.length > 0) {
                    note.textContent = 'Masih ada ' + open.length + ' soal yang belum kamu jawab.';
                    open[0].inputs[0].focus();
                    return;
                }
                checkButton.disabled = true;
                fetch('/api/quiz', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    credentials: 'same-origin',
                    body: JSON.stringify({ bookSlug: book, chapterPath: chapterPath, version: quiz.version, answers: items.map(pickOf) })
                }).then(function(res) {
                    if (!res.ok) { showCheckError(res.status); return; }
                    return res.json().then(showResult);
                }).catch(function(err) {
                    console.warn('quiz check error:', err);
                    showCheckError(0);
                }).then(function() { checkButton.disabled = false; });
            });

            resetButton.addEventListener('click', function() {
                items.forEach(function(item) {
                    item.fieldset.classList.remove('is-benar', 'is-salah');
                    item.labels.forEach(function(label) { label.classList.remove('is-jawaban-benar', 'is-jawaban-salah'); });
                    item.marks.forEach(function(mark) { mark.remove(); });
                    item.marks = [];
                    item.inputs.forEach(function(input) { input.checked = false; input.disabled = false; });
                    item.verdict.hidden = true;
                    item.explanation.hidden = true;
                });
                result.textContent = '';
                showCount();
                resetButton.hidden = true;
                checkButton.hidden = false;
                items[0].inputs[0].focus();
            });

            showCount();
        }

        load();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initQuiz);
    } else {
        initQuiz();
    }
})();
