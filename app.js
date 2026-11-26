// Reading Log — all data is kept in this browser's localStorage.
(function () {
  'use strict';

  const GENRES = [
    'Fiction', 'Non-fiction', 'Fantasy', 'Science Fiction', 'Mystery & Thriller',
    'Romance', 'Historical', 'Biography & Memoir', 'Graphic Novel', 'Poetry'
  ];
  const FORMATS = ['Paperback', 'Hardcover', 'Ebook', 'Audiobook'];
  const FORMAT_ICONS = { Paperback: '📕', Hardcover: '📘', Ebook: '📱', Audiobook: '🎧' };
  const STATUSES = { finished: '✅ Finished', reading: '📖 Reading', want: '🔖 Want to read' };
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const STORE_KEY = 'readingLog.v1';
  const THEME_KEY = 'readingLog.theme';
  const PARAMS = new URLSearchParams(location.search);
  // Demo mode (index.html?demo): sample books, nothing read from or written to your saved log.
  const DEMO = PARAMS.has('demo');
  const URL_THEME = ['light', 'dark'].includes(PARAMS.get('theme')) ? PARAMS.get('theme') : null;
  // ?frame: shown inside the phone mockup, so hide desktop scrollbars like a phone would.
  if (PARAMS.has('frame')) document.documentElement.classList.add('in-frame');

  function demoState() {
    const Y = new Date().getFullYear(), P = Y - 1;
    let t = Date.now() - 1e9;
    const b = (title, author, pages, genre, format, status, rating, dateFinished, extra = {}) =>
      ({ id: 'demo' + (t += 1000), createdAt: t, title, author, pages, genre, format, status, rating, dateFinished, ...extra });
    return {
      name: 'Alex',
      goals: { [Y]: 20, [P]: 12 },
      earned: [],
      books: [
        b('The Hobbit', 'J.R.R. Tolkien', 310, 'Fantasy', 'Paperback', 'finished', 4, `${P}-02-11`),
        b('Becoming', 'Michelle Obama', 448, 'Biography & Memoir', 'Audiobook', 'finished', 5, `${P}-05-03`),
        b('Rebecca', 'Daphne du Maurier', 410, 'Mystery & Thriller', 'Paperback', 'finished', 4, `${P}-07-21`),
        b('The Martian', 'Andy Weir', 369, 'Science Fiction', 'Ebook', 'finished', 5, `${P}-09-14`),
        b('Little Women', 'Louisa May Alcott', 449, 'Fiction', 'Hardcover', 'finished', 3, `${P}-12-02`),
        b('The Name of the Wind', 'Patrick Rothfuss', 662, 'Fantasy', 'Paperback', 'finished', 5, `${Y}-01-14`, { notes: 'Beautiful prose. Straight on to book two!' }),
        b("The Wise Man's Fear", 'Patrick Rothfuss', 994, 'Fantasy', 'Hardcover', 'finished', 4, `${Y}-02-20`),
        b('Project Hail Mary', 'Andy Weir', 476, 'Science Fiction', 'Audiobook', 'finished', 5, `${Y}-03-08`, { notes: 'Best audiobook narration I have heard.' }),
        b('Educated', 'Tara Westover', 334, 'Biography & Memoir', 'Ebook', 'finished', 5, `${Y}-03-29`),
        b('Gone Girl', 'Gillian Flynn', 415, 'Mystery & Thriller', 'Paperback', 'finished', 4, `${Y}-04-18`),
        b('Pride and Prejudice', 'Jane Austen', 432, 'Romance', 'Paperback', 'finished', 5, `${Y}-05-10`, { quotes: ['I declare after all there is no enjoyment like reading!'] }),
        b('Dune', 'Frank Herbert', 612, 'Science Fiction', 'Paperback', 'finished', 4, `${Y}-06-02`),
        b('Persepolis', 'Marjane Satrapi', 153, 'Graphic Novel', 'Paperback', 'finished', 4, `${Y}-06-21`),
        b('The Midnight Library', 'Matt Haig', 288, 'Fiction', 'Ebook', 'finished', 3, `${Y}-07-15`),
        b('Sapiens', 'Yuval Noah Harari', 443, 'Non-fiction', 'Audiobook', 'finished', 4, `${Y}-08-09`),
        b('Milk and Honey', 'Rupi Kaur', 204, 'Poetry', 'Paperback', 'finished', 3, `${Y}-08-30`),
        b('The Pillars of the Earth', 'Ken Follett', 973, 'Historical', 'Hardcover', 'finished', 5, `${Y}-09-24`),
        b('The Thursday Murder Club', 'Richard Osman', 382, 'Mystery & Thriller', 'Ebook', 'finished', 4, `${Y}-10-19`),
        b('Klara and the Sun', 'Kazuo Ishiguro', 303, 'Science Fiction', 'Hardcover', 'finished', 4, `${Y}-11-12`),
        b('Middlemarch', 'George Eliot', 880, 'Historical', 'Ebook', 'reading', 0, '', { currentPage: 412 }),
        b('Tomorrow, and Tomorrow, and Tomorrow', 'Gabrielle Zevin', 416, 'Fiction', 'Hardcover', 'reading', 0, '', { currentPage: 287 }),
        b('The Three-Body Problem', 'Cixin Liu', 400, 'Science Fiction', 'Paperback', 'want', 0, ''),
        b('Circe', 'Madeline Miller', 393, 'Fantasy', 'Paperback', 'want', 0, '')
      ].map(normaliseBook)
    };
  }

  // ---------- Storage ----------
  function emptyState() { return { name: '', books: [], goals: {}, earned: [] }; }
  const cleanName = (n) => (typeof n === 'string' ? n.trim().replace(/\s+/g, ' ').slice(0, 40) : '');

  // Fill in fields added after v1 so older saved data and exports keep working.
  function normaliseBook(b) {
    const status = ['finished', 'reading', 'want'].includes(b.status) ? b.status : 'finished';
    const pages = Math.max(0, Math.round(Number(b.pages) || 0));
    return {
      id: String(b.id || newId()),
      createdAt: Number(b.createdAt) || Date.now(),
      title: String(b.title || '').trim(),
      author: String(b.author || '').trim(),
      pages,
      genre: GENRES.includes(b.genre) ? b.genre : 'Fiction',
      format: FORMATS.includes(b.format) ? b.format : 'Paperback',
      status,
      currentPage: status === 'finished' ? pages : Math.min(pages || Infinity, Math.max(0, Math.round(Number(b.currentPage) || 0))),
      rating: Math.min(5, Math.max(0, Math.round(Number(b.rating) || 0))),
      dateFinished: status === 'finished' && /^\d{4}-\d{2}-\d{2}$/.test(b.dateFinished) ? b.dateFinished : '',
      notes: String(b.notes || ''),
      quotes: Array.isArray(b.quotes) ? b.quotes.map(String).filter((q) => q.trim()) : [],
      coverId: Number.isInteger(Number(b.coverId)) && Number(b.coverId) > 0 ? Number(b.coverId) : null
    };
  }

  function load() {
    if (DEMO) return demoState();
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (!raw) return emptyState();
      const data = JSON.parse(raw);
      return {
        name: cleanName(data.name),
        books: Array.isArray(data.books) ? data.books.map(normaliseBook).filter((b) => b.title && b.author) : [],
        goals: data.goals && typeof data.goals === 'object' ? data.goals : {},
        earned: Array.isArray(data.earned) ? data.earned : []
      };
    } catch (e) {
      return emptyState();
    }
  }
  function save() {
    if (DEMO) return; // demo changes live only until the page is reloaded
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); }
    catch (e) { toast('⚠️ Could not save — browser storage is unavailable.'); }
  }

  // ---------- Helpers ----------
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const todayStr = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  const yearOf = (b) => Number(String(b.dateFinished).slice(0, 4));
  const monthOf = (b) => Number(String(b.dateFinished).slice(5, 7)) - 1;
  const fmt = (n) => n.toLocaleString();
  const plural = (n, word) => `${fmt(n)} ${word}${n === 1 ? '' : 's'}`;
  const starsText = (n) => '★'.repeat(n) + '☆'.repeat(5 - n);
  function newId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  const normAuthor = (a) => a.trim().replace(/\s+/g, ' ').toLowerCase();
  const finished = () => state.books.filter((b) => b.status === 'finished' && b.dateFinished);
  const finishedIn = (year) => finished().filter((b) => yearOf(b) === year);
  const coverUrl = (id, size) => `https://covers.openlibrary.org/b/id/${Number(id)}-${size}.jpg`;
  const coverHtml = (b, cls = '') => b.coverId
    ? `<img class="cover ${cls}" src="${coverUrl(b.coverId, 'M')}" alt="" loading="lazy">`
    : `<span class="cover ${cls}" aria-hidden="true">${FORMAT_ICONS[b.format] || '📕'}</span>`;

  let state = load();
  let selectedYear = new Date().getFullYear();
  let currentRating = 0;
  let statusFilter = '';

  // ---------- Stats ----------
  function computeStats(books) {
    const count = books.length;
    const pages = books.reduce((s, b) => s + b.pages, 0);
    const rated = books.filter((b) => b.rating > 0);
    const avgRating = rated.length ? rated.reduce((s, b) => s + b.rating, 0) / rated.length : null;

    // Most-read author: most books; ties broken by most pages.
    const authors = new Map();
    books.forEach((b) => {
      const key = normAuthor(b.author);
      const a = authors.get(key) || { name: b.author.trim(), books: 0, pages: 0 };
      a.books += 1; a.pages += b.pages;
      authors.set(key, a);
    });
    let topAuthor = null;
    authors.forEach((a) => {
      if (!topAuthor || a.books > topAuthor.books || (a.books === topAuthor.books && a.pages > topAuthor.pages)) topAuthor = a;
    });

    const genres = {};
    GENRES.forEach((g) => { genres[g] = 0; });
    books.forEach((b) => { if (b.genre in genres) genres[b.genre] += 1; });
    let topGenre = null;
    GENRES.forEach((g) => { if (genres[g] > 0 && (!topGenre || genres[g] > genres[topGenre])) topGenre = g; });

    const months = Array(12).fill(0);
    const monthPages = Array(12).fill(0);
    books.forEach((b) => { const m = monthOf(b); if (m >= 0 && m < 12) { months[m] += 1; monthPages[m] += b.pages; } });

    const formats = {};
    books.forEach((b) => { formats[b.format] = (formats[b.format] || 0) + 1; });

    const byPages = [...books].sort((a, b) => b.pages - a.pages);
    const favourite = [...rated].sort((a, b) => b.rating - a.rating || b.dateFinished.localeCompare(a.dateFinished))[0] || null;

    return {
      count, pages, avgLen: count ? Math.round(pages / count) : null, avgRating,
      topAuthor, genres, topGenre, months, monthPages, formats,
      longest: byPages[0] || null, shortest: byPages[byPages.length - 1] || null, favourite
    };
  }

  // ---------- Badges ----------
  // Only finished books count. Count/page/genre badges use all-time totals; goal badges are met if any year's goal was reached.
  const BADGES = [
    { id: 'first',     icon: '📖', name: 'First Chapter',  desc: 'Finish your first book',      test: (c) => c.all.count >= 1 },
    { id: 'books10',   icon: '🔟', name: 'Bookworm',       desc: 'Read 10 books',               test: (c) => c.all.count >= 10 },
    { id: 'books25',   icon: '🐉', name: 'Book Dragon',    desc: 'Read 25 books',               test: (c) => c.all.count >= 25 },
    { id: 'books100',  icon: '💯', name: 'Centurion',      desc: 'Read 100 books',              test: (c) => c.all.count >= 100 },
    { id: 'pages1k',   icon: '📚', name: 'Page Turner',    desc: 'Read 1,000 pages',            test: (c) => c.all.pages >= 1000 },
    { id: 'pages10k',  icon: '🏔️', name: 'Page Mountain',  desc: 'Read 10,000 pages',           test: (c) => c.all.pages >= 10000 },
    { id: 'goalHalf',  icon: '🎯', name: 'Halfway There',  desc: 'Reach 50% of a yearly goal',  test: (c) => c.goalBest >= 0.5 },
    { id: 'goalDone',  icon: '🏆', name: 'Goal Crusher',   desc: 'Hit a yearly goal',           test: (c) => c.goalBest >= 1 },
    { id: 'genres5',   icon: '🌈', name: 'Genre Explorer', desc: 'Read 5 different genres',     test: (c) => c.genreCount >= 5 },
    { id: 'genres10',  icon: '🧭', name: 'Well-Read',      desc: 'Read all 10 genres',          test: (c) => c.genreCount >= 10 },
    { id: 'doorstop',  icon: '🧱', name: 'Doorstopper',    desc: 'Finish a 500+ page book',     test: (c) => c.maxPages >= 500 },
    { id: 'critic',    icon: '🧐', name: 'Tough Critic',   desc: 'Give a book 1 star',          test: (c) => c.ratings.has(1) },
    { id: 'fan',       icon: '⭐', name: 'Big Fan',        desc: 'Give a book 5 stars',         test: (c) => c.ratings.has(5) }
  ];

  function badgeContext() {
    const done = finished();
    const all = computeStats(done);
    let goalBest = 0;
    Object.entries(state.goals).forEach(([year, goal]) => {
      if (goal > 0) goalBest = Math.max(goalBest, finishedIn(Number(year)).length / goal);
    });
    return {
      all, goalBest,
      genreCount: Object.values(all.genres).filter((n) => n > 0).length,
      maxPages: done.reduce((m, b) => Math.max(m, b.pages), 0),
      ratings: new Set(done.map((b) => b.rating))
    };
  }

  // Returns badges newly earned since last check, and records them.
  function checkBadges() {
    const ctx = badgeContext();
    const nowEarned = BADGES.filter((b) => b.test(ctx)).map((b) => b.id);
    const fresh = nowEarned.filter((id) => !state.earned.includes(id));
    state.earned = nowEarned; // badges can be lost again if books are deleted
    save();
    return fresh;
  }

  // ---------- Rendering ----------
  function allYears() {
    const years = new Set(finished().map(yearOf));
    years.add(new Date().getFullYear());
    Object.keys(state.goals).forEach((y) => years.add(Number(y)));
    return [...years].filter(Boolean).sort((a, b) => b - a);
  }

  function renderYearSelect() {
    $('yearSelect').innerHTML = allYears().map((y) => `<option value="${y}"${y === selectedYear ? ' selected' : ''}>${y}</option>`).join('');
  }

  function renderGoal(n) {
    const goal = Number(state.goals[selectedYear]) || 0;
    $('goalYear').textContent = selectedYear;
    $('goalInput').value = goal || '';
    const bar = $('goalBar');
    if (!goal) {
      bar.style.width = '0%';
      bar.classList.remove('done');
      $('goalText').textContent = `You've read ${plural(n, 'book')} in ${selectedYear}. Set a goal to track your progress.`;
      return;
    }
    const pct = Math.min(100, Math.round((n / goal) * 100));
    bar.style.width = pct + '%';
    bar.classList.toggle('done', n >= goal);
    let text = `${n} / ${goal} books — ${pct}%`;
    if (n >= goal) {
      text += ' 🎉 Goal reached!';
    } else {
      const now = new Date();
      if (selectedYear === now.getFullYear()) {
        const start = new Date(selectedYear, 0, 1);
        const end = new Date(selectedYear + 1, 0, 1);
        const diff = n - goal * ((now - start) / (end - start));
        const r = Math.round(Math.abs(diff));
        if (diff >= 0.5) text += ` · ${plural(r, 'book')} ahead of pace`;
        else if (diff <= -0.5) text += ` · ${plural(r, 'book')} behind pace`;
        else text += ' · right on pace';
      } else if (selectedYear < now.getFullYear()) {
        text += ` · finished ${goal - n} short`;
      }
    }
    $('goalText').textContent = text;
  }

  function renderStats(s) {
    $('statBooks').textContent = fmt(s.count);
    $('statPages').textContent = fmt(s.pages);
    $('statAvgLen').textContent = s.avgLen ? `${fmt(s.avgLen)} pp` : '–';
    $('statAvgRating').textContent = s.avgRating ? `${s.avgRating.toFixed(1)} ★` : '–';
    $('statAuthor').textContent = s.topAuthor ? `${s.topAuthor.name} (${plural(s.topAuthor.books, 'book')})` : '–';

    const max = Math.max(1, ...Object.values(s.genres));
    $('genreChart').innerHTML = GENRES.map((g) => {
      const n = s.genres[g];
      return `<li><span>${esc(g)}</span><span class="bar"><span style="width:${(n / max) * 100}%"></span></span><span class="n">${n}</span></li>`;
    }).join('');
  }

  function renderMonthChart(s) {
    $('monthYear').textContent = selectedYear;
    const max = Math.max(1, ...s.months);
    $('monthChart').innerHTML = s.months.map((n, i) => `
      <div class="month-col" title="${MONTHS_LONG[i]}: ${plural(n, 'book')}, ${plural(s.monthPages[i], 'page')}">
        <span class="count">${n || ''}</span>
        <span class="mbar${n ? '' : ' zero'}" style="height:${n ? Math.max(6, (n / max) * 100) : 2}%"></span>
        <span class="label">${MONTHS[i].charAt(0)}<span class="sr-only">${MONTHS[i].slice(1)}</span></span>
      </div>`).join('');
  }

  function renderReading() {
    const reading = state.books.filter((b) => b.status === 'reading').sort((a, b) => b.createdAt - a.createdAt);
    $('readingCard').hidden = reading.length === 0;
    $('readingList').innerHTML = reading.map((b) => {
      const pct = b.pages ? Math.min(100, Math.round((b.currentPage / b.pages) * 100)) : 0;
      return `<li class="reading-item">
        ${coverHtml(b)}
        <div class="body">
          <div><div class="book-title">${esc(b.title)}</div><div class="book-meta">by ${esc(b.author)}</div></div>
          <div class="progress thin"><div class="progress-bar" style="width:${pct}%"></div></div>
          <form class="page-form" data-progress="${b.id}">
            <span>Page</span>
            <input type="number" min="0" max="${b.pages}" value="${b.currentPage}" aria-label="Current page of ${esc(b.title)}">
            <span>of ${fmt(b.pages)} · ${pct}%</span>
            <button type="submit" class="btn ghost small">Update</button>
            <button type="button" class="btn small" data-finish="${b.id}">Finished!</button>
          </form>
        </div>
      </li>`;
    }).join('');
  }

  function renderBadges(fresh = []) {
    const earned = new Set(state.earned);
    $('badgeCount').textContent = `(${earned.size} / ${BADGES.length})`;
    $('badges').innerHTML = BADGES.map((b) => {
      const got = earned.has(b.id);
      const cls = ['badge', got ? 'earned' : '', fresh.includes(b.id) ? 'pop' : ''].join(' ');
      return `<div class="${cls}" title="${got ? 'Earned!' : 'Locked'}">
        <span class="icon" aria-hidden="true">${b.icon}</span>
        <span class="name">${esc(b.name)}</span>
        <span class="desc">${esc(b.desc)}</span>
      </div>`;
    }).join('');
  }

  // ---------- Compare years ----------
  function yearSummary(year) {
    const s = computeStats(finishedIn(year));
    const goal = Number(state.goals[year]) || 0;
    return { ...s, goal, goalPct: goal ? Math.round((s.count / goal) * 100) : null };
  }

  function renderCompare() {
    const years = allYears();
    const a = $('compareA'), b = $('compareB');
    let ya = Number(a.value) || selectedYear;
    let yb = Number(b.value) || years.find((y) => y !== ya) || ya - 1;
    if (!years.includes(ya)) ya = selectedYear;
    if (!years.includes(yb)) years.push(yb);
    const opts = (sel) => years.sort((x, y) => y - x).map((y) => `<option value="${y}"${y === sel ? ' selected' : ''}>${y}</option>`).join('');
    a.innerHTML = opts(ya);
    b.innerHTML = opts(yb);

    const A = yearSummary(ya), B = yearSummary(yb);
    const diff = (x, y, digits = 0) => {
      if (x == null || y == null) return '';
      const d = x - y;
      if (Math.abs(d) < (digits ? 0.05 : 0.5)) return '<span class="muted">=</span>';
      const txt = (d > 0 ? '+' : '−') + (digits ? Math.abs(d).toFixed(digits) : fmt(Math.round(Math.abs(d))));
      return `<span class="${d > 0 ? 'up' : 'down'}">${txt}</span>`;
    };
    const rows = [
      ['Books read', fmt(A.count), fmt(B.count), diff(A.count, B.count)],
      ['Pages read', fmt(A.pages), fmt(B.pages), diff(A.pages, B.pages)],
      ['Average length', A.avgLen ? `${fmt(A.avgLen)} pp` : '–', B.avgLen ? `${fmt(B.avgLen)} pp` : '–', diff(A.avgLen, B.avgLen)],
      ['Average rating', A.avgRating ? A.avgRating.toFixed(1) + ' ★' : '–', B.avgRating ? B.avgRating.toFixed(1) + ' ★' : '–', diff(A.avgRating, B.avgRating, 1)],
      ['Top genre', esc(A.topGenre || '–'), esc(B.topGenre || '–'), ''],
      ['Most-read author', esc(A.topAuthor ? A.topAuthor.name : '–'), esc(B.topAuthor ? B.topAuthor.name : '–'), ''],
      ['Goal reached', A.goal ? `${A.goalPct}% of ${A.goal}` : '–', B.goal ? `${B.goalPct}% of ${B.goal}` : '–', diff(A.goalPct, B.goalPct)]
    ];
    $('compareTable').innerHTML = `
      <thead><tr><th></th><th>${ya}</th><th>${yb}</th><th>Change</th></tr></thead>
      <tbody>${rows.map((r) => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td><td>${r[3]}</td></tr>`).join('')}</tbody>`;
  }

  // ---------- Book list ----------
  const SORTS = {
    finishedDesc: (a, b) => (b.dateFinished || '9999').localeCompare(a.dateFinished || '9999') || b.createdAt - a.createdAt,
    finishedAsc: (a, b) => (a.dateFinished || '9999').localeCompare(b.dateFinished || '9999') || a.createdAt - b.createdAt,
    recent: (a, b) => b.createdAt - a.createdAt,
    title: (a, b) => a.title.localeCompare(b.title, undefined, { sensitivity: 'base' }),
    author: (a, b) => a.author.localeCompare(b.author, undefined, { sensitivity: 'base' }) || a.title.localeCompare(b.title),
    ratingDesc: (a, b) => b.rating - a.rating || a.title.localeCompare(b.title),
    pagesDesc: (a, b) => b.pages - a.pages,
    pagesAsc: (a, b) => (a.pages || Infinity) - (b.pages || Infinity)
  };

  function renderTabs() {
    const counts = { '': state.books.length, reading: 0, want: 0, finished: 0 };
    state.books.forEach((b) => { counts[b.status] += 1; });
    const tabs = [['', 'All'], ['reading', 'Reading'], ['want', 'Want to read'], ['finished', 'Finished']];
    $('statusTabs').innerHTML = tabs.map(([v, label]) =>
      `<button type="button" class="tab" role="tab" data-tab="${v}" aria-selected="${statusFilter === v}">${label} (${counts[v]})</button>`
    ).join('');
  }

  function bookStatusLine(b) {
    if (b.status === 'finished') {
      return `<span class="stars" aria-label="${b.rating} of 5 stars">${b.rating ? starsText(b.rating) : 'unrated'}</span> · ${esc(b.dateFinished)}`;
    }
    if (b.status === 'reading') {
      const pct = b.pages ? Math.round((b.currentPage / b.pages) * 100) : 0;
      return `<span class="tag status-reading">Reading · ${pct}%</span>`;
    }
    return '<span class="tag status-want">Want to read</span>';
  }

  function renderList() {
    renderTabs();
    const q = $('search').value.trim().toLowerCase();
    const g = $('genreFilter').value;
    const sort = SORTS[$('sortSelect').value] || SORTS.finishedDesc;
    const books = state.books
      .filter((b) => (!statusFilter || b.status === statusFilter)
        && (!g || b.genre === g)
        && (!q || b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q)))
      .sort(sort);

    $('bookList').innerHTML = books.map((b) => {
      const extra = (b.notes || b.quotes.length) ? `
        <details class="book-extra">
          <summary>${[b.notes ? 'Notes' : '', b.quotes.length ? plural(b.quotes.length, 'quote') : ''].filter(Boolean).join(' & ')}</summary>
          ${b.notes ? `<p>${esc(b.notes)}</p>` : ''}
          ${b.quotes.map((q) => `<blockquote>“${esc(q)}”</blockquote>`).join('')}
        </details>` : '';
      return `<li>
        ${coverHtml(b, 'sm')}
        <div class="book-main">
          <div class="book-top">
            <div>
              <div class="book-title">${esc(b.title)}</div>
              <div class="book-meta">
                by ${esc(b.author)} · ${b.pages ? plural(b.pages, 'page') + ' · ' : ''}<span class="tag">${esc(b.genre)}</span>
                · ${FORMAT_ICONS[b.format]} ${esc(b.format)} · ${bookStatusLine(b)}
              </div>
            </div>
            <div class="book-actions">
              ${b.status === 'want' ? `<button type="button" class="btn small" data-start="${b.id}">Start reading</button>` : ''}
              <button type="button" class="btn ghost small" data-edit="${b.id}">Edit</button>
              <button type="button" class="btn ghost small" data-del="${b.id}">Delete</button>
            </div>
          </div>
          ${extra}
        </div>
      </li>`;
    }).join('');

    const empty = $('emptyList');
    empty.hidden = books.length > 0;
    empty.textContent = state.books.length ? 'No books match these filters.' : 'No books yet. Add your first one above!';

    const names = [...new Set(state.books.map((b) => b.author.trim()))].sort();
    $('authorList').innerHTML = names.map((n) => `<option value="${esc(n)}">`).join('');
  }

  // "Angela" → "Angela's", "James" → "James'"
  const possessive = (n) => (/s$/i.test(n) ? `${n}'` : `${n}'s`);

  function renderName() {
    const n = state.name;
    const title = n ? `${possessive(n)} Reading Log` : 'Reading Log';
    $('appTitle').textContent = '📚 ' + title;
    document.title = title;
    $('nameBtn').textContent = n ? '✏️' : '✏️ Add your name';
    $('nameBtn').setAttribute('aria-label', n ? 'Change your name' : 'Add your name');
    $('nameBtn').title = n ? 'Change your name' : 'Add your name';
  }

  function render(fresh) {
    renderName();
    renderYearSelect();
    const yearStats = computeStats(finishedIn(selectedYear));
    renderGoal(yearStats.count);
    renderStats(yearStats);
    renderMonthChart(yearStats);
    renderReading();
    renderCompare();
    renderBadges(fresh);
    renderList();
  }

  // Re-check badges after any data change and celebrate new ones.
  function afterChange() {
    const fresh = checkBadges();
    render(fresh);
    if (fresh.length) {
      const names = fresh.map((id) => { const b = BADGES.find((x) => x.id === id); return `${b.icon} ${b.name}`; });
      setTimeout(() => toast(`Badge unlocked! ${names.join(', ')}`), 900);
    }
  }

  // ---------- Toast ----------
  let toastTimer;
  function toast(msg) {
    const t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 3500);
  }

  // ---------- Theme ----------
  const THEME_LABELS = { auto: '🌓 Auto', light: '☀️ Light', dark: '🌙 Dark' };
  let themeOverride = URL_THEME;
  function getTheme() {
    if (themeOverride) return themeOverride;
    try { return localStorage.getItem(THEME_KEY) || 'auto'; } catch (e) { return 'auto'; }
  }
  function applyTheme(t) {
    if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t;
    else delete document.documentElement.dataset.theme;
    $('themeBtn').textContent = THEME_LABELS[t] || THEME_LABELS.auto;
    $('themeBtn').title = 'Theme: ' + t + ' (click to change)';
  }
  $('themeBtn').addEventListener('click', () => {
    const order = ['auto', 'light', 'dark'];
    const next = order[(order.indexOf(getTheme()) + 1) % order.length];
    themeOverride = next;
    if (!DEMO) { try { localStorage.setItem(THEME_KEY, next); } catch (e) { /* still switch for this visit */ } }
    applyTheme(next);
  });

  // ---------- Star picker ----------
  function renderStarPicker() {
    $('starPicker').innerHTML = [1, 2, 3, 4, 5].map((n) =>
      `<button type="button" role="radio" aria-checked="${n === currentRating}" aria-label="${n} star${n > 1 ? 's' : ''}" data-star="${n}" class="${n <= currentRating ? 'on' : ''}">★</button>`
    ).join('');
  }
  $('starPicker').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-star]');
    if (!btn) return;
    const n = Number(btn.dataset.star);
    currentRating = currentRating === n ? 0 : n; // click again to clear
    renderStarPicker();
  });

  // ---------- Book form ----------
  function syncStatusFields() {
    const status = $('status').value;
    document.querySelectorAll('[data-show]').forEach((el) => { el.hidden = el.dataset.show !== status; });
    $('pages').required = status !== 'want';
    $('dateFinished').required = status === 'finished';
    if (status === 'finished' && !$('dateFinished').value) $('dateFinished').value = todayStr();
  }
  $('status').addEventListener('change', syncStatusFields);

  function showCoverPreview(id, label) {
    const box = $('coverPreview');
    $('coverId').value = id || '';
    if (!id) { box.hidden = true; box.innerHTML = ''; return; }
    box.hidden = false;
    box.innerHTML = `<img class="cover" src="${coverUrl(id, 'M')}" alt=""><span class="muted">${esc(label || 'Cover from Open Library')}</span>
      <button type="button" class="btn ghost small" id="removeCover">Remove cover</button>`;
  }
  $('coverPreview').addEventListener('click', (e) => { if (e.target.id === 'removeCover') showCoverPreview(null); });

  function resetForm() {
    $('bookForm').reset();
    $('bookId').value = '';
    $('dateFinished').value = todayStr();
    showCoverPreview(null);
    $('lookupStatus').hidden = true;
    $('lookupResults').innerHTML = '';
    currentRating = 0;
    renderStarPicker();
    syncStatusFields();
    $('formTitle').textContent = 'Add a book';
    $('saveBtn').textContent = 'Add book';
    $('cancelEdit').hidden = true;
  }

  function fillForm(b) {
    $('bookId').value = b.id;
    $('status').value = b.status;
    $('title').value = b.title;
    $('author').value = b.author;
    $('pages').value = b.pages || '';
    $('format').value = b.format;
    $('genre').value = b.genre;
    $('currentPage').value = b.status === 'reading' ? b.currentPage : '';
    $('dateFinished').value = b.dateFinished || todayStr();
    $('notes').value = b.notes;
    $('quotes').value = b.quotes.join('\n');
    showCoverPreview(b.coverId, 'Cover');
    currentRating = b.rating;
    renderStarPicker();
    syncStatusFields();
    $('formTitle').textContent = 'Edit book';
    $('saveBtn').textContent = 'Save changes';
    $('cancelEdit').hidden = false;
    $('formCard').scrollIntoView({ behavior: 'smooth', block: 'start' });
    $('title').focus({ preventScroll: true });
  }

  $('bookForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const status = $('status').value;
    const pages = Math.round(Number($('pages').value)) || 0;
    const book = {
      status,
      title: $('title').value.trim(),
      author: $('author').value.trim().replace(/\s+/g, ' '),
      pages,
      format: $('format').value,
      genre: $('genre').value,
      rating: currentRating,
      dateFinished: status === 'finished' ? $('dateFinished').value : '',
      currentPage: status === 'finished' ? pages : status === 'reading' ? Math.round(Number($('currentPage').value)) || 0 : 0,
      notes: $('notes').value.trim(),
      quotes: $('quotes').value.split('\n').map((q) => q.trim()).filter(Boolean),
      coverId: Number($('coverId').value) || null
    };

    const problems = [];
    if (!book.title) problems.push('a title');
    if (!book.author) problems.push('an author');
    if (!GENRES.includes(book.genre)) problems.push('a genre');
    if (status !== 'want' && !(pages > 0)) problems.push('the number of pages');
    if (status === 'finished' && !book.dateFinished) problems.push('the date you finished');
    if (problems.length) { toast(`Please add ${problems.join(', ')}.`); return; }
    if (status === 'reading' && book.currentPage > pages) { toast(`Current page can't be more than ${pages}.`); return; }

    const id = $('bookId').value;
    const existing = id && state.books.find((b) => b.id === id);
    if (existing) {
      Object.assign(existing, book);
      toast(`Updated “${book.title}”`);
    } else {
      state.books.push(normaliseBook({ id: newId(), createdAt: Date.now(), ...book }));
      toast(`Added “${book.title}”`);
    }
    if (status === 'finished') selectedYear = yearOf(book);
    save();
    resetForm();
    afterChange();
  });

  $('cancelEdit').addEventListener('click', resetForm);

  function markFinished(b) {
    b.status = 'finished';
    b.currentPage = b.pages;
    b.dateFinished = todayStr();
    selectedYear = yearOf(b);
    save();
    afterChange();
    fillForm(b); // open it so a rating and notes can be added
    toast(`🎉 Finished “${b.title}”! Add a rating if you like.`);
  }

  // Book list: edit / delete / start reading
  $('bookList').addEventListener('click', (e) => {
    const t = e.target.closest('button');
    if (!t) return;
    const find = (id) => state.books.find((x) => x.id === id);
    if (t.dataset.edit) {
      const b = find(t.dataset.edit);
      if (b) fillForm(b);
    } else if (t.dataset.del) {
      const b = find(t.dataset.del);
      if (!b || !confirm(`Delete “${b.title}”? This can't be undone.`)) return;
      state.books = state.books.filter((x) => x.id !== b.id);
      if ($('bookId').value === b.id) resetForm();
      save();
      afterChange();
    } else if (t.dataset.start) {
      const b = find(t.dataset.start);
      if (!b) return;
      if (!b.pages) { fillForm(b); $('status').value = 'reading'; syncStatusFields(); toast('Add the page count to start tracking progress.'); $('pages').focus(); return; }
      b.status = 'reading';
      b.currentPage = 0;
      save();
      afterChange();
      toast(`Started “${b.title}” — happy reading!`);
    }
  });

  // Currently reading: update page / finish
  $('readingList').addEventListener('submit', (e) => {
    e.preventDefault();
    const b = state.books.find((x) => x.id === e.target.dataset.progress);
    if (!b) return;
    const page = Math.round(Number(e.target.querySelector('input').value));
    if (!(page >= 0)) return;
    if (page >= b.pages) {
      if (confirm(`Page ${page} is the end of “${b.title}”. Mark it as finished?`)) markFinished(b);
      return;
    }
    b.currentPage = page;
    save();
    render();
    toast(`📖 Page ${page} of ${b.pages}`);
  });
  $('readingList').addEventListener('click', (e) => {
    const id = e.target.dataset && e.target.dataset.finish;
    const b = id && state.books.find((x) => x.id === id);
    if (b) markFinished(b);
  });

  // ---------- Book lookup (Open Library) ----------
  const GENRE_HINTS = [
    ['Graphic Novel', /graphic novel|comic|manga/i],
    ['Poetry', /\bpoetry\b|\bpoems\b/i],
    ['Biography & Memoir', /biograph|memoir/i],
    ['Science Fiction', /science fiction|sci-fi/i],
    ['Fantasy', /fantasy|magic|dragons|wizards/i],
    ['Mystery & Thriller', /mystery|thriller|detective|crime|suspense/i],
    ['Romance', /romance|love stories/i],
    ['Historical', /historical fiction/i],
    ['Non-fiction', /nonfiction|non-fiction|self-help|psychology|business|history|science/i],
    ['Fiction', /fiction|novel/i]
  ];
  const guessGenre = (subjects) => {
    const text = (subjects || []).slice(0, 40).join(' | ');
    const hit = GENRE_HINTS.find(([, re]) => re.test(text));
    return hit ? hit[0] : '';
  };

  let lookupResults = [];
  let lookupSeq = 0;
  async function lookup() {
    const q = $('lookupInput').value.trim();
    const status = $('lookupStatus');
    if (q.length < 2) { status.hidden = false; status.textContent = 'Type at least 2 characters.'; return; }
    const seq = ++lookupSeq;
    status.hidden = false;
    status.textContent = 'Searching Open Library…';
    $('lookupResults').innerHTML = '';
    try {
      const url = `https://openlibrary.org/search.json?q=${encodeURIComponent(q)}&fields=title,author_name,number_of_pages_median,cover_i,subject,first_publish_year&limit=8`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      if (seq !== lookupSeq) return; // a newer search started
      lookupResults = (data.docs || []).filter((d) => d.title);
      if (!lookupResults.length) { status.textContent = 'No matches — try different words, or fill the form in yourself.'; return; }
      status.textContent = 'Pick a match to fill in the form:';
      $('lookupResults').innerHTML = lookupResults.map((d, i) => `
        <li><button type="button" data-pick="${i}">
          ${d.cover_i ? `<img class="cover sm" src="${coverUrl(d.cover_i, 'S')}" alt="" loading="lazy">` : '<span class="cover sm" aria-hidden="true">📕</span>'}
          <span><strong>${esc(d.title)}</strong><br>
          <span class="meta">${esc((d.author_name || ['Unknown author']).slice(0, 2).join(', '))}${d.first_publish_year ? ' · ' + d.first_publish_year : ''}${d.number_of_pages_median ? ' · ' + d.number_of_pages_median + ' pages' : ''}</span></span>
        </button></li>`).join('');
    } catch (err) {
      if (seq !== lookupSeq) return;
      status.textContent = "⚠️ Couldn't reach Open Library. Check your internet connection, or fill the form in yourself.";
    }
  }
  $('lookupBtn').addEventListener('click', lookup);
  $('lookupInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); lookup(); } });
  $('lookupResults').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-pick]');
    if (!btn) return;
    const d = lookupResults[Number(btn.dataset.pick)];
    if (!d) return;
    $('title').value = d.title;
    if (d.author_name && d.author_name[0]) $('author').value = d.author_name[0];
    if (d.number_of_pages_median) $('pages').value = d.number_of_pages_median;
    const g = guessGenre(d.subject);
    if (g) $('genre').value = g;
    showCoverPreview(d.cover_i || null, 'Cover from Open Library');
    $('lookupResults').innerHTML = '';
    $('lookupStatus').textContent = `Filled in “${d.title}”. Check the details, then save.`;
    $('lookupInput').value = '';
  });

  // ---------- Year in review ----------
  function buildReview(year) {
    const s = yearSummary(year);
    const who = state.name ? esc(possessive(state.name)) + ' ' : '';
    if (!s.count) {
      return { html: `<div class="review-hero"><h2>✨ ${who}${year} in books</h2><p class="muted">No finished books in ${year} yet. Your review will appear here once you finish one.</p></div>`, text: '' };
    }
    const books = finishedIn(year);
    const busiest = s.months.indexOf(Math.max(...s.months));
    const quotes = books.flatMap((b) => b.quotes.map((q) => ({ q, b })));
    const quote = quotes.length ? quotes[Math.floor(Math.random() * quotes.length)] : null;
    const formats = Object.entries(s.formats).sort((a, b) => b[1] - a[1]).map(([f, n]) => `${FORMAT_ICONS[f]} ${f} ${n}`).join(' · ');
    const goalLine = s.goal ? `${s.count} of ${s.goal} (${s.goalPct}%)${s.count >= s.goal ? ' 🏆' : ''}` : 'No goal set';

    const tiles = [
      ['Pages read', fmt(s.pages)],
      ['Average length', `${fmt(s.avgLen)} pages`],
      ['Average rating', s.avgRating ? `${s.avgRating.toFixed(1)} ★` : 'No ratings'],
      ['Yearly goal', goalLine],
      ['Top genre', `${s.topGenre} (${s.genres[s.topGenre]})`],
      ['Most-read author', `${s.topAuthor.name} (${plural(s.topAuthor.books, 'book')})`],
      ['Busiest month', `${MONTHS_LONG[busiest]} (${plural(s.months[busiest], 'book')})`],
      ['Formats', formats],
      ['Longest book', `${s.longest.title} (${fmt(s.longest.pages)} pp)`],
      ['Shortest book', `${s.shortest.title} (${fmt(s.shortest.pages)} pp)`]
    ];
    if (s.favourite) tiles.unshift(['Favourite book', `${s.favourite.title} by ${s.favourite.author} ${starsText(s.favourite.rating)}`]);

    const html = `
      <div class="review-hero">
        <h2>✨ ${who}${year} in books</h2>
        <div class="big">${s.count}</div>
        <div class="muted">${s.count === 1 ? 'book' : 'books'} finished</div>
      </div>
      <div class="review-grid">
        ${tiles.map(([k, v], i) => `<div class="review-tile${i === 0 && s.favourite ? ' full' : ''}"><div class="k">${esc(k)}</div><div class="v">${esc(v)}</div></div>`).join('')}
        ${quote ? `<div class="review-tile full"><div class="k">A favourite quote</div><blockquote class="v" style="margin:.2rem 0;font-style:italic">“${esc(quote.q)}”</blockquote><div class="k">— ${esc(quote.b.title)}</div></div>` : ''}
        <div class="review-tile full"><div class="k">Badges earned (all time)</div><div class="v">${state.earned.map((id) => BADGES.find((b) => b.id === id)).filter(Boolean).map((b) => b.icon).join(' ') || '–'}</div></div>
      </div>`;

    const text = [`📚 ${state.name ? possessive(state.name) : 'My'} ${year} in books`, `${plural(s.count, 'book')} · ${fmt(s.pages)} pages`]
      .concat(tiles.map(([k, v]) => `${k}: ${v}`))
      .concat(quote ? [`Favourite quote: “${quote.q}” — ${quote.b.title}`] : [])
      .join('\n');
    return { html, text };
  }

  let reviewText = '';
  $('reviewBtn').addEventListener('click', () => {
    const r = buildReview(selectedYear);
    reviewText = r.text;
    $('reviewContent').innerHTML = r.html;
    $('copyReview').hidden = !r.text;
    const dlg = $('reviewDialog');
    if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
  });
  $('closeReview').addEventListener('click', () => $('reviewDialog').close());
  $('reviewDialog').addEventListener('click', (e) => { if (e.target === e.currentTarget) e.currentTarget.close(); });
  $('copyReview').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(reviewText); toast('📋 Summary copied — paste it anywhere!'); }
    catch (e) { toast("Couldn't copy automatically — select the text and copy it instead."); }
  });

  // ---------- Filters / year / sort ----------
  $('yearSelect').addEventListener('change', (e) => { selectedYear = Number(e.target.value); $('compareA').value = ''; render(); });
  $('search').addEventListener('input', renderList);
  $('genreFilter').addEventListener('change', renderList);
  $('sortSelect').addEventListener('change', () => {
    if (!DEMO) { try { localStorage.setItem('readingLog.sort', $('sortSelect').value); } catch (e) { /* optional */ } }
    renderList();
  });
  $('statusTabs').addEventListener('click', (e) => {
    const t = e.target.closest('[data-tab]');
    if (!t) return;
    statusFilter = t.dataset.tab;
    renderList();
  });
  $('compareA').addEventListener('change', renderCompare);
  $('compareB').addEventListener('change', renderCompare);

  // ---------- Your name ----------
  function toggleNameForm(show) {
    $('nameForm').hidden = !show;
    $('nameBtn').hidden = show;
    $('appTitle').hidden = show;
    if (show) {
      $('nameInput').value = state.name;
      $('nameInput').focus();
      $('nameInput').select();
    }
  }
  $('nameBtn').addEventListener('click', () => toggleNameForm(true));
  $('nameCancel').addEventListener('click', () => toggleNameForm(false));
  $('nameInput').addEventListener('keydown', (e) => { if (e.key === 'Escape') toggleNameForm(false); });
  $('nameForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const n = cleanName($('nameInput').value);
    const changed = n !== state.name;
    state.name = n;
    save();
    toggleNameForm(false);
    renderName();
    if (changed) toast(n ? `Hi, ${n}! 👋 Happy reading.` : 'Name removed');
  });

  // ---------- Goal ----------
  $('goalForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const n = Math.round(Number($('goalInput').value));
    if (n > 0) {
      state.goals[selectedYear] = n;
      toast(`Goal set: ${n} books in ${selectedYear}`);
    } else {
      delete state.goals[selectedYear];
      toast(`Goal cleared for ${selectedYear}`);
    }
    save();
    afterChange();
  });

  // ---------- Export / import ----------
  function download(content, filename, type) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([content], { type }));
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  // --- CSV writing ---
  const STATUS_CSV = { finished: 'Finished', reading: 'Reading', want: 'Want to read' };
  const dateFromTs = (ts) => {
    const d = new Date(ts);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  const CSV_COLUMNS = [
    ['Title', (b) => b.title],
    ['Author', (b) => b.author],
    ['Status', (b) => STATUS_CSV[b.status]],
    ['Pages', (b) => b.pages || ''],
    ['Current Page', (b) => (b.status === 'reading' ? b.currentPage : '')],
    ['Genre', (b) => b.genre],
    ['Format', (b) => b.format],
    ['Rating', (b) => b.rating || ''],
    ['Date Finished', (b) => b.dateFinished],
    ['Notes', (b) => b.notes],
    ['Quotes', (b) => b.quotes.join('\n')],
    ['Cover ID', (b) => b.coverId || ''],
    ['Date Added', (b) => dateFromTs(b.createdAt)]
  ];
  function csvCell(v) {
    let s = v == null ? '' : String(v);
    // Stop spreadsheet apps from running text that starts like a formula (e.g. "=..." or "-...").
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return /[",;\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function booksToCsv(books) {
    const lines = [CSV_COLUMNS.map(([h]) => csvCell(h)).join(',')];
    books.forEach((b) => lines.push(CSV_COLUMNS.map(([, get]) => csvCell(get(b))).join(',')));
    // The BOM makes Excel read accents and emoji as UTF-8.
    return '﻿' + lines.join('\r\n') + '\r\n';
  }

  // --- CSV reading ---
  function parseCsv(text) {
    text = text.replace(/^﻿/, '');
    // Some spreadsheet apps save with ";" instead of "," — pick whichever appears more in the header line.
    const firstLine = text.slice(0, text.search(/\r?\n|$/));
    const delim = (firstLine.match(/;/g) || []).length > (firstLine.match(/,/g) || []).length ? ';' : ',';
    const rows = [];
    let row = [], field = '', inQuotes = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (inQuotes) {
        if (c === '"') {
          if (text[i + 1] === '"') { field += '"'; i++; } else inQuotes = false;
        } else field += c;
      } else if (c === '"') inQuotes = true;
      else if (c === delim) { row.push(field); field = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && text[i + 1] === '\n') i++;
        row.push(field); rows.push(row); row = []; field = '';
      } else field += c;
    }
    if (field !== '' || row.length) { row.push(field); rows.push(row); }
    return rows.filter((r) => r.some((f) => f.trim() !== ''));
  }

  // Header names we understand, including Goodreads' export columns.
  const CSV_ALIASES = {
    title: ['title', 'booktitle'],
    author: ['author', 'authors', 'authorlf'],
    status: ['status', 'exclusiveshelf', 'shelf', 'readstatus'],
    pages: ['pages', 'numberofpages', 'pagecount', 'numpages'],
    currentPage: ['currentpage', 'page'],
    genre: ['genre', 'genres', 'category'],
    shelves: ['bookshelves', 'tags', 'shelves'],
    format: ['format', 'binding'],
    rating: ['rating', 'myrating', 'stars'],
    dateFinished: ['datefinished', 'dateread', 'finished', 'finishdate', 'dateended'],
    notes: ['notes', 'myreview', 'review', 'privatenotes'],
    quotes: ['quotes', 'favouritequotes', 'favoritequotes', 'quote'],
    coverId: ['coverid'],
    dateAdded: ['dateadded', 'added', 'createdat']
  };
  const headerKey = (h) => h.toLowerCase().replace(/[^a-z]/g, '');

  function parseDateLoose(s) {
    s = String(s || '').trim();
    if (!s) return '';
    let y, m, d, hit;
    if ((hit = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/))) {
      [, y, m, d] = hit.map(Number);
    } else if ((hit = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})/))) {
      let [, a, b, yy] = hit.map(Number);
      y = yy < 100 ? 2000 + yy : yy;
      // Day-first unless the numbers or the browser's language say month-first (US style).
      if (a > 12) { d = a; m = b; }
      else if (b > 12) { m = a; d = b; }
      else if (/^en-US$/i.test(navigator.language)) { m = a; d = b; }
      else { d = a; m = b; }
    } else return '';
    const dt = new Date(y, m - 1, d);
    if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) return '';
    return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  }
  function parseStatus(v) {
    const s = String(v || '').toLowerCase();
    if (/want|to-?read|tbr|wishlist/.test(s)) return 'want';
    if (/reading|current|in progress/.test(s)) return 'reading';
    return 'finished';
  }
  function parseFormat(v) {
    const s = String(v || '').toLowerCase();
    if (/audio/.test(s)) return 'Audiobook';
    if (/kindle|ebook|e-book|digital|epub|nook|kobo/.test(s)) return 'Ebook';
    if (/hard/.test(s)) return 'Hardcover';
    return 'Paperback';
  }
  function parseGenre(v, shelves) {
    const s = String(v || '').trim().toLowerCase();
    const exact = GENRES.find((g) => g.toLowerCase() === s);
    if (exact) return exact;
    const aliases = { 'nonfiction': 'Non-fiction', 'non fiction': 'Non-fiction', 'sci-fi': 'Science Fiction', 'scifi': 'Science Fiction', 'mystery': 'Mystery & Thriller', 'thriller': 'Mystery & Thriller', 'mystery and thriller': 'Mystery & Thriller', 'biography': 'Biography & Memoir', 'memoir': 'Biography & Memoir', 'biography and memoir': 'Biography & Memoir', 'graphic novels': 'Graphic Novel', 'comics': 'Graphic Novel', 'historical fiction': 'Historical', 'history': 'Historical' };
    if (aliases[s]) return aliases[s];
    return guessGenre([v, shelves].filter(Boolean)) || 'Fiction';
  }

  function csvToBooks(text) {
    const rows = parseCsv(text);
    if (rows.length < 1) return { books: [], skipped: 0, headerOk: false };
    const header = rows[0].map(headerKey);
    const col = {};
    Object.entries(CSV_ALIASES).forEach(([field, names]) => {
      const idx = names.map((n) => header.indexOf(n)).find((i) => i >= 0);
      if (idx !== undefined) col[field] = idx;
    });
    if (col.title === undefined || col.author === undefined) return { books: [], skipped: 0, headerOk: false };

    const unformula = (s) => (/^'[=+\-@\t\r]/.test(s) ? s.slice(1) : s);
    const books = [];
    let skipped = 0;
    rows.slice(1).forEach((r, i) => {
      const get = (f) => (col[f] === undefined ? '' : unformula(String(r[col[f]] ?? '').trim()));
      const status = parseStatus(get('status'));
      const added = parseDateLoose(get('dateAdded'));
      const book = normaliseBook({
        title: get('title'),
        author: get('author').replace(/\s+/g, ' '),
        status,
        pages: parseInt(get('pages').replace(/[^\d]/g, ''), 10) || 0,
        currentPage: parseInt(get('currentPage'), 10) || 0,
        genre: parseGenre(get('genre'), get('shelves')),
        format: parseFormat(get('format')),
        rating: parseFloat(get('rating')) || 0,
        dateFinished: parseDateLoose(get('dateFinished')),
        notes: get('notes').replace(/<br\s*\/?>/gi, '\n'),
        quotes: get('quotes').split(/\r?\n/),
        coverId: get('coverId'),
        createdAt: added ? new Date(added + 'T12:00:00').getTime() + i : Date.now() + i
      });
      // Same rules as the form: finished books need pages and a finish date.
      if (!book.title || !book.author || (status === 'finished' && !(book.pages > 0 && book.dateFinished))) { skipped += 1; return; }
      books.push(book);
    });
    return { books, skipped, headerOk: true };
  }

  const bookKey = (b) => [b.title.toLowerCase().trim(), normAuthor(b.author), b.dateFinished].join('|');

  function importCsv(text) {
    const { books, skipped, headerOk } = csvToBooks(text);
    if (!headerOk) { toast('⚠️ That CSV needs at least a "Title" and an "Author" column.'); return; }
    const existing = new Set(state.books.map(bookKey));
    const seen = new Set();
    const fresh = books.filter((b) => {
      const k = bookKey(b);
      if (existing.has(k) || seen.has(k)) return false;
      seen.add(k);
      return true;
    });
    const dupes = books.length - fresh.length;
    const extra = [
      dupes ? `${plural(dupes, 'book')} already in your log will be skipped.` : '',
      skipped ? `${plural(skipped, 'row')} can't be used (missing title, author, or pages / finish date for finished books).` : ''
    ].filter(Boolean).join('\n');
    if (!fresh.length) { toast(`Nothing new to import. ${extra.replace(/\n/g, ' ')}`); return; }
    if (!confirm(`Add ${plural(fresh.length, 'book')} from this CSV to your log?${extra ? '\n\n' + extra : ''}`)) return;
    state.books.push(...fresh);
    save();
    afterChange();
    toast(`📥 Added ${plural(fresh.length, 'book')} from CSV${skipped ? ` (${skipped} skipped)` : ''}`);
  }

  function importJson(text) {
    const data = JSON.parse(text);
    if (!data || !Array.isArray(data.books)) throw new Error('bad file');
    const books = data.books.filter((b) => b && typeof b === 'object').map(normaliseBook)
      .filter((b) => b.title && b.author && (b.status !== 'finished' || (b.pages > 0 && b.dateFinished)));
    if (!confirm(`Replace your current log with ${plural(books.length, 'book')} from this backup?\n\nYour current books and goals will be overwritten.`)) return;
    state.books = books;
    state.goals = data.goals && typeof data.goals === 'object' ? data.goals : {};
    if (typeof data.name === 'string') state.name = cleanName(data.name); // older backups have no name: keep the current one
    save();
    afterChange();
    toast(`Imported ${plural(books.length, 'book')}`);
  }

  $('exportMenu').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-export]');
    if (!btn) return;
    $('exportMenu').open = false;
    if (btn.dataset.export === 'csv') {
      download(booksToCsv([...state.books].sort(SORTS.finishedDesc)), `reading-log-${todayStr()}.csv`, 'text/csv;charset=utf-8');
      toast(state.books.length ? `📊 Exported ${plural(state.books.length, 'book')} as CSV` : '📊 Exported an empty CSV — use it as a template');
    } else {
      download(JSON.stringify({ name: state.name, books: state.books, goals: state.goals }, null, 2), `reading-log-${todayStr()}.json`, 'application/json');
      toast('💾 Backup saved');
    }
  });
  // Close the export menu when clicking elsewhere.
  document.addEventListener('click', (e) => {
    if ($('exportMenu').open && !$('exportMenu').contains(e.target)) $('exportMenu').open = false;
  });

  $('importBtn').addEventListener('click', () => $('importFile').click());
  $('importFile').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const looksJson = /\.json$/i.test(file.name) || /^\s*[{[]/.test(text.replace(/^﻿/, ''));
      if (looksJson) importJson(text.replace(/^﻿/, ''));
      else importCsv(text);
    } catch (err) {
      toast('⚠️ That file is not a valid reading log CSV or JSON export.');
    }
  });

  // ---------- Init ----------
  const genreOptions = GENRES.map((g) => `<option value="${esc(g)}">${esc(g)}</option>`).join('');
  $('genre').innerHTML = '<option value="" disabled selected>Choose a genre</option>' + genreOptions;
  $('genreFilter').innerHTML += genreOptions;
  $('format').innerHTML = FORMATS.map((f) => `<option value="${f}">${FORMAT_ICONS[f]} ${f}</option>`).join('');
  try { const s = localStorage.getItem('readingLog.sort'); if (s && SORTS[s]) $('sortSelect').value = s; } catch (e) { /* optional */ }
  applyTheme(getTheme());
  resetForm();
  checkBadges(); // sync silently on load — no celebration for badges already earned
  render();
  if (DEMO && !PARAMS.has('quiet')) toast('👀 Demo mode: sample books, nothing is saved.');
})();
