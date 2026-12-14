// Index Cards – js/sets.js
// Reading card sets: JSON parsing, focus mode, study activity, daily goal, views,
// opening and sharing sets by link, recent sets, deck mastery, chapters, card direction
// and pictures.
//
// The app is split into plain scripts that index.html loads in order (core, sets,
// editor, study, events). They share their top-level names, so no build step is
// needed and the app still runs when index.html is opened as a local file.
// Code is indented as if inside a block, as it was in the single-file version.
'use strict';

  // ---------- JSON parsing ----------
  const toText = (v) => (typeof v === 'string' || typeof v === 'number') ? String(v).trim() : '';
  const toImage = (v) => (typeof v === 'string') ? v.trim() : '';

  function parseCards(text) {
    text = text.replace(/^\uFEFF/, '');   // byte order mark some editors put in front (pasted text keeps it)
    if (!text.trim()) throw new Error('Paste some JSON first.');

    let data;
    if (looksLikeSpreadsheet(text)) {
      data = csvToSet(text).set;                      // pasted CSV, or cells copied from Excel (with header row)
    } else if (looksLikeAnki(text)) {
      data = ankiToSet(text).set;                     // pasted Anki export
    } else {
      try {
        data = JSON.parse(text);
      } catch (e) {
        throw new Error(`That isn't valid JSON.\n${e.message}`);
      }
    }

    // Accept { "Questions": [...] }, { "questions": [...] } or a bare array.
    const list = Array.isArray(data) ? data : (data && (data.Questions ?? data.questions));
    if (!Array.isArray(list)) throw new Error('Expected an object with a "Questions" array.');

    const parsed = [];
    const skipped = [];
    list.forEach((item, i) => {
      const question = toText(item?.question);
      const answer = toText(item?.answer);
      // A cloze card ("{{c1::…}}" in the question) needs no answer.
      if (!question || (!answer && !hasCloze(question))) { skipped.push(i + 1); return; }
      parsed.push({
        src: i,   // position in the original list, so an edit while studying can be written back

        name: toText(item.name) || String(i + 1),
        question,
        answer,
        // "image" is shown on both sides; "questionImage" is accepted as another name for it.
        image: toImage(item.image) || toImage(item.questionImage),
        // "answerImage" (optional) replaces the picture on the back.
        answerImage: toImage(item.answerImage),
      });
    });

    if (!parsed.length) throw new Error('No usable cards found. Each entry needs a "question" and an "answer" (a cloze card with {{c1::…}} gaps only a "question").');
    return { parsed, skipped };
  }

  // Card object → JSON entry (only includes picture fields that are used)
  function toEntry(c, fallbackName) {
    const entry = { name: c.name.trim() || fallbackName, question: c.question.trim(), answer: c.answer.trim() };
    if (!entry.answer) delete entry.answer;            // a cloze card without extra text
    const image = (c.image || '').trim();
    const answerImage = (c.answerImage || '').trim();
    if (image) entry.image = image;
    if (answerImage && answerImage !== image) entry.answerImage = answerImage;
    return entry;
  }

  // ---------- Focus mode ----------
  // Hides everything but the card (and the answer buttons). Uses real fullscreen
  // where the browser allows it; otherwise (e.g. iPhone Safari) it is CSS only.
  let focusMode = false;
  let focusUsesFullscreen = false;
  const fullscreenElement = () => document.fullscreenElement || document.webkitFullscreenElement || null;

  function enterFocus() {
    if (focusMode || els.studyView.hidden || els.studyMain.hidden) return;
    focusMode = true;
    document.body.classList.add('focus-mode');
    els.focusBtn.setAttribute('aria-pressed', 'true');
    els.focusExitBtn.hidden = false;
    const root = document.documentElement;
    const request = root.requestFullscreen || root.webkitRequestFullscreen;
    if (request && !fullscreenElement()) {
      try {
        const p = request.call(root);
        focusUsesFullscreen = true;
        if (p && p.catch) p.catch(() => { focusUsesFullscreen = false; });
      } catch { focusUsesFullscreen = false; }
    }
    focusCard();
  }

  function exitFocus() {
    if (!focusMode) return;
    focusMode = false;
    document.body.classList.remove('focus-mode');
    els.focusBtn.setAttribute('aria-pressed', 'false');
    els.focusExitBtn.hidden = true;
    if (focusUsesFullscreen && fullscreenElement()) {
      const exit = document.exitFullscreen || document.webkitExitFullscreen;
      try { const p = exit && exit.call(document); if (p && p.catch) p.catch(() => {}); } catch { /* ignore */ }
    }
    focusUsesFullscreen = false;
  }

  const toggleFocus = () => (focusMode ? exitFocus() : enterFocus());

  // Leaving fullscreen with the browser's own Esc also leaves focus mode.
  const onFullscreenChange = () => { if (focusMode && focusUsesFullscreen && !fullscreenElement()) exitFocus(); };
  document.addEventListener('fullscreenchange', onFullscreenChange);
  document.addEventListener('webkitfullscreenchange', onFullscreenChange);

  // ---------- Study activity heatmap (P-07) ----------
  // Every rating (study, multiple choice, quick session, exam) adds 1 to today's count.
  // Stored for all card sets together as { "YYYY-MM-DD": count }; days older than a year are dropped.
  const ACTIVITY_KEY = 'indexcards:activity';
  const HEATMAP_WEEKS = 20;
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  const dayKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

  function loadActivity() {
    try {
      const a = JSON.parse(localStorage.getItem(ACTIVITY_KEY) || '{}');
      return a && typeof a === 'object' && !Array.isArray(a) ? a : {};
    } catch { return {}; }
  }

  const oldestKeptDay = () => { const c = new Date(); c.setFullYear(c.getFullYear() - 1); return dayKey(c); };

  function logReview(delta, day = dayKey(new Date()), answer = null) {
    if (answer) logAnswer(delta, day, answer);
    const a = loadActivity();
    const before = Number(a[day]) || 0;
    const n = Math.max(0, before + delta);
    if (n) a[day] = n; else delete a[day];
    const oldest = oldestKeptDay();
    for (const k of Object.keys(a)) if (k < oldest) delete a[k];
    try { localStorage.setItem(ACTIVITY_KEY, JSON.stringify(a)); } catch { /* not critical */ }
    if (delta > 0) rememberGoalFor(day);
    goalChanged(day, before, n);
  }

  // ---------- Answer time & retention (P-08) ----------
  // Every rating also adds to that day's answer log: { "YYYY-MM-DD": { n, right, ms } } with the
  // number of ratings, how many were right and the total answer time. Answer time is the time a
  // card was on screen before it was rated, counted like the round timer (paused while the tab is
  // hidden or a dialog is open) and capped at ANSWER_CAP_MS so a card left open doesn't skew it.
  // Retention is the share of ratings that were right. Kept for a year, for all card sets together.
  const ANSWERS_KEY = 'indexcards:answers';
  const ANSWER_CAP_MS = 5 * 60 * 1000;
  const TREND_WEEKS = 12;

  function loadAnswers() {
    try {
      const a = JSON.parse(localStorage.getItem(ANSWERS_KEY) || '{}');
      return a && typeof a === 'object' && !Array.isArray(a) ? a : {};
    } catch { return {}; }
  }

  // delta +1 adds an answer, -1 takes it back (Undo) with the same right/ms it was logged with.
  function logAnswer(delta, day, { right, ms }) {
    const log = loadAnswers();
    const e = log[day] || { n: 0, right: 0, ms: 0 };
    e.n = Math.max(0, (Number(e.n) || 0) + delta);
    e.right = Math.min(e.n, Math.max(0, (Number(e.right) || 0) + (right ? delta : 0)));
    e.ms = e.n ? Math.max(0, Math.round((Number(e.ms) || 0) + delta * (Number(ms) || 0))) : 0;
    if (e.n) log[day] = e; else delete log[day];
    const oldest = oldestKeptDay();
    for (const k of Object.keys(log)) if (k < oldest) delete log[k];
    try { localStorage.setItem(ANSWERS_KEY, JSON.stringify(log)); } catch { /* not critical */ }
  }

  // Sums the log over the days from `from` up to and including `to` (Date objects at midnight).
  function sumAnswers(log, from, to) {
    const t = { n: 0, right: 0, ms: 0 };
    for (const d = new Date(from); d <= to; d.setDate(d.getDate() + 1)) {
      const e = log[dayKey(d)];
      if (!e) continue;
      t.n += Number(e.n) || 0;
      t.right += Number(e.right) || 0;
      t.ms += Number(e.ms) || 0;
    }
    return t;
  }

  // 8.4 s per card; a minute or more as 1:05 min.
  const formatPerCard = (ms) => (ms < 59950 ? `${(ms / 1000).toFixed(1)} s` : formatDuration(ms));
  const pctOf = (t) => Math.round((t.right / t.n) * 100);
  const daysBefore = (d, n) => { const c = new Date(d); c.setDate(c.getDate() - n); return c; };

  function renderAnswerStats() {
    const log = loadAnswers();
    const today = new Date(); today.setHours(0, 0, 0, 0);

    // Weekly buckets (Mon–Sun) for the last TREND_WEEKS weeks, oldest first.
    const monday = daysBefore(today, (today.getDay() + 6) % 7);
    const weeks = [];
    for (let w = TREND_WEEKS - 1; w >= 0; w--) {
      const start = daysBefore(monday, w * 7);
      const end = daysBefore(start, -6);
      weeks.push({ start, ...sumAnswers(log, start, end < today ? end : today) });
    }
    const total = weeks.reduce((t, w) => ({ n: t.n + w.n, right: t.right + w.right }), { n: 0, right: 0 });
    els.answerStats.hidden = total.n === 0;
    if (!total.n) return;
    els.answerSummary.textContent = `${total.n} answer${total.n === 1 ? '' : 's'} · ${pctOf(total)}% right in ${TREND_WEEKS} weeks`;

    // Last 30 days, compared with the 30 days before (once both have at least 10 answers).
    const now = sumAnswers(log, daysBefore(today, 29), today);
    const before = sumAnswers(log, daysBefore(today, 59), daysBefore(today, 30));
    const comparable = now.n >= 10 && before.n >= 10;
    if (now.n) {
      els.retentionNow.textContent = `${pctOf(now)}%`;
      els.answerTimeNow.textContent = formatPerCard(now.ms / now.n);
    } else {
      els.retentionNow.textContent = '–';
      els.answerTimeNow.textContent = '–';
    }
    if (!now.n) {
      els.retentionTrend.textContent = 'no answers in the last 30 days';
      els.answerTimeTrend.textContent = '';
    } else if (!comparable) {
      els.retentionTrend.textContent = `${now.right} of ${now.n} right`;
      els.answerTimeTrend.textContent = `over ${now.n} answer${now.n === 1 ? '' : 's'}`;
    } else {
      const dp = pctOf(now) - pctOf(before);
      els.retentionTrend.textContent = dp === 0 ? 'same as the 30 days before'
        : `${dp > 0 ? '▲' : '▼'} ${Math.abs(dp)} point${Math.abs(dp) === 1 ? '' : 's'} vs. the 30 days before`;
      const dt = now.ms / now.n - before.ms / before.n;
      els.answerTimeTrend.textContent = Math.abs(dt) < 50 ? 'same as the 30 days before'
        : `${formatPerCard(Math.abs(dt))} ${dt < 0 ? 'faster' : 'slower'} than the 30 days before`;
    }

    // Bars: retention on a 0–100% scale, time relative to the slowest week shown.
    const weekLabel = (w) => `Week of ${w.start.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}`;
    const maxMs = Math.max(...weeks.map((w) => (w.n ? w.ms / w.n : 0)), 1);
    const bars = (value, text) => weeks.map((w, i) => {
      const bar = document.createElement('span');
      if (i === weeks.length - 1) bar.classList.add('is-now');
      if (!w.n) { bar.classList.add('is-empty'); bar.title = `${weekLabel(w)}: no answers`; return bar; }
      bar.style.setProperty('--h', `${Math.max(3, value(w))}%`);
      bar.title = `${weekLabel(w)}: ${text(w)} (${w.n} answer${w.n === 1 ? '' : 's'})`;
      return bar;
    });
    const spoken = (text) => weeks.map((w) => (w.n ? text(w) : 'none')).join(', ');
    const retText = (w) => `${pctOf(w)}% right`;
    const timeText = (w) => `${formatPerCard(w.ms / w.n)} per card`;
    els.retentionChart.replaceChildren(...bars((w) => (w.right / w.n) * 100, retText));
    els.answerTimeChart.replaceChildren(...bars((w) => ((w.ms / w.n) / maxMs) * 100, timeText));
    els.retentionChart.setAttribute('aria-label', `Retention per week, last ${TREND_WEEKS} weeks, oldest first: ${spoken((w) => `${pctOf(w)}%`)}.`);
    els.answerTimeChart.setAttribute('aria-label', `Average time per card per week, last ${TREND_WEEKS} weeks, oldest first: ${spoken((w) => formatPerCard(w.ms / w.n))}.`);
  }

  // ---------- Daily goal and streak (P-04) ----------
  // The goal (cards per day, 0 = off) is saved for all card sets together. The goal that applied
  // on each study day is kept in GOAL_DAYS_KEY ({ "YYYY-MM-DD": goal }), so changing the goal
  // later doesn't break a streak that was earned with the old one. Study days from before this
  // feature get the goal that applies when it first runs, so they don't change later either.
  // A day counts for the streak once its cards reach that day's goal (with the goal off: 1 card).
  // The streak still stands during a day that hasn't reached the goal yet; it breaks after a missed day.
  const GOAL_KEY = 'indexcards:goal';
  const GOAL_DAYS_KEY = 'indexcards:goal-days';
  const GOAL_DEFAULT = 20;
  const GOAL_CHOICES = [0, 10, 20, 30, 50, 100];

  function loadGoal() {
    try {
      const g = localStorage.getItem(GOAL_KEY);
      if (g === null) return GOAL_DEFAULT;
      const n = Number(g);
      return GOAL_CHOICES.includes(n) ? n : GOAL_DEFAULT;
    } catch { return GOAL_DEFAULT; }
  }
  let dailyGoal = loadGoal();

  // First run: give the days already in the activity log the current goal.
  try {
    if (localStorage.getItem(GOAL_DAYS_KEY) === null) {
      const g = {};
      for (const k of Object.keys(loadActivity())) g[k] = dailyGoal;
      localStorage.setItem(GOAL_DAYS_KEY, JSON.stringify(g));
    }
  } catch { /* not critical */ }

  function loadGoalDays() {
    try {
      const g = JSON.parse(localStorage.getItem(GOAL_DAYS_KEY) || '{}');
      return g && typeof g === 'object' && !Array.isArray(g) ? g : {};
    } catch { return {}; }
  }

  function rememberGoalFor(day) {
    const g = loadGoalDays();
    if (g[day] === dailyGoal) return;
    g[day] = dailyGoal;
    const oldest = oldestKeptDay();
    for (const k of Object.keys(g)) if (k < oldest) delete g[k];
    try { localStorage.setItem(GOAL_DAYS_KEY, JSON.stringify(g)); } catch { /* not critical */ }
  }

  // Cards needed on a day for it to count: its own goal, or at least 1 card when the goal is off.
  const neededOn = (day, goalDays) => Math.max(1, Number(goalDays[day] ?? dailyGoal) || 0);

  function streakInfo(a = loadActivity()) {
    const goalDays = loadGoalDays();
    const met = (key) => (Number(a[key]) || 0) >= neededOn(key, goalDays);
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const todayKey = dayKey(today);
    const doneToday = met(todayKey);

    // Current streak: back from today (or from yesterday while today isn't done yet).
    let current = 0;
    const d = new Date(today);
    if (!doneToday) d.setDate(d.getDate() - 1);
    while (met(dayKey(d))) { current++; d.setDate(d.getDate() - 1); }

    // Best streak within the kept year of activity.
    let best = 0, run = 0;
    const days = Object.keys(a).filter((k) => k <= todayKey).sort();
    let prev = null;
    for (const k of days) {
      if (!met(k)) { run = 0; prev = k; continue; }
      const p = new Date(`${k}T00:00:00`); p.setDate(p.getDate() - 1);
      run = prev === dayKey(p) && run ? run + 1 : 1;
      best = Math.max(best, run);
      prev = k;
    }
    best = Math.max(best, current);

    const count = Number(a[todayKey]) || 0;
    return { current, best, doneToday, count, needed: neededOn(todayKey, goalDays) };
  }

  function renderGoal(a = loadActivity()) {
    const { current, best, doneToday, count } = streakInfo(a);
    els.goalSelect.value = String(dailyGoal);
    els.goalProgress.hidden = !dailyGoal;
    if (dailyGoal) {
      const shown = Math.min(count, dailyGoal);
      els.goalText.textContent = doneToday
        ? `✓ Goal reached: ${count} card${count === 1 ? '' : 's'} today`
        : `${count} of ${dailyGoal} cards today · ${dailyGoal - count} to go`;
      els.goalText.classList.toggle('is-done', doneToday);
      els.goalBar.classList.toggle('is-done', doneToday);
      els.goalBar.setAttribute('aria-valuemax', String(dailyGoal));
      els.goalBar.setAttribute('aria-valuenow', String(shown));
      els.goalFill.style.width = `${(shown / dailyGoal) * 100}%`;
    }
    const unit = (n) => `${n} day${n === 1 ? '' : 's'}`;
    els.streak.classList.toggle('is-zero', current === 0);
    if (current) {
      els.streak.innerHTML = '';
      els.streak.append(`🔥 ${current}-day streak`);
      const sub = document.createElement('small');
      sub.textContent = !doneToday ? (dailyGoal ? 'reach today’s goal to keep it' : 'study today to keep it')
        : best > current ? `best: ${unit(best)}` : 'your best so far';
      els.streak.append(sub);
    } else {
      els.streak.textContent = best ? `No streak right now · best: ${unit(best)}` : (dailyGoal ? 'Reach the goal to start a streak' : 'Study a day to start a streak');
    }
  }

  // The goal line at the top of the home page (Q-11): "🎯 12 / 20 today · 🔥 3-day streak". Opens the stats view.
  function renderToday(a = loadActivity()) {
    const { current, doneToday, count } = streakInfo(a);
    els.todayGoal.textContent = dailyGoal
      ? (doneToday ? `✓ Goal reached · ${count} today` : `🎯 ${count} / ${dailyGoal} cards today`)
      : (count ? `${count} card${count === 1 ? '' : 's'} today` : '🎯 Set a daily goal');
    els.todayGoal.classList.toggle('is-done', !!dailyGoal && doneToday);
    els.todayBar.hidden = !dailyGoal;
    els.todayBar.classList.toggle('is-done', doneToday);
    els.todayFill.style.width = dailyGoal ? `${(Math.min(count, dailyGoal) / dailyGoal) * 100}%` : '0';
    els.todayStreak.textContent = current ? `🔥 ${current}-day streak` : '';
    els.todayStreak.hidden = !current;
  }

  // The chip in the study view: "🎯 12/20" (hidden when the goal is off).
  function renderGoalChip(pop = false) {
    els.goalChip.hidden = !dailyGoal;
    if (!dailyGoal) return;
    const count = Number(loadActivity()[dayKey(new Date())]) || 0;
    const done = count >= dailyGoal;
    els.goalChip.textContent = `🎯 ${count}/${dailyGoal}${done ? ' ✓' : ''}`;
    els.goalChip.title = done ? 'Daily goal reached' : `Daily goal: ${dailyGoal - count} more card${dailyGoal - count === 1 ? '' : 's'} today`;
    els.goalChip.classList.toggle('is-done', done);
    if (pop) {
      els.goalChip.classList.remove('is-pop');
      void els.goalChip.offsetWidth;   // restart the animation
      els.goalChip.classList.add('is-pop');
    }
  }

  // After every rating (or undo): update the chip and say so when today's goal was just reached.
  function goalChanged(day, before, after) {
    const isToday = day === dayKey(new Date());
    const reached = isToday && dailyGoal && before < dailyGoal && after >= dailyGoal;
    renderGoalChip(reached);
    if (reached) {
      const { current } = streakInfo();
      els.goalStatus.textContent = `Daily goal of ${dailyGoal} cards reached! ${current > 1 ? `${current}-day streak.` : ''}`;
    }
  }

  function setGoal(n) {
    dailyGoal = GOAL_CHOICES.includes(n) ? n : GOAL_DEFAULT;
    try { localStorage.setItem(GOAL_KEY, String(dailyGoal)); } catch { /* lasts for this visit */ }
    // Today is measured against the new goal, earlier days keep theirs.
    if (Number(loadActivity()[dayKey(new Date())])) rememberGoalFor(dayKey(new Date()));
    renderActivity();
    renderToday();
    renderGoalChip();
  }

  const level = (n) => (n === 0 ? 0 : n < 10 ? 1 : n < 30 ? 2 : n < 60 ? 3 : 4);

  function renderActivity() {
    const a = loadActivity();
    const goalDays = loadGoalDays();
    renderGoal(a);
    renderAnswerStats();
    const today = new Date(); today.setHours(0, 0, 0, 0);
    // Start on the Monday HEATMAP_WEEKS - 1 weeks before this week's Monday.
    const start = new Date(today);
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7) - (HEATMAP_WEEKS - 1) * 7);

    const cells = [];
    const months = [];
    let total = 0, days = 0;
    const d = new Date(start);
    for (let i = 0; i < HEATMAP_WEEKS * 7; i++, d.setDate(d.getDate() + 1)) {
      const key = dayKey(d);
      const n = Number(a[key]) || 0;
      const future = d > today;
      if (!future && n) { total += n; days++; }
      if (i % 7 === 0) {
        // Label a column when its week contains the 1st of a month; the first column always gets its month.
        const end = new Date(d); end.setDate(end.getDate() + 6);
        const hasFirst = end.getMonth() !== d.getMonth() || d.getDate() === 1;
        const label = hasFirst ? MONTHS[end.getMonth()] : i === 0 ? MONTHS[d.getMonth()] : '';
        months.push(label);
      }
      const cell = document.createElement('span');
      cell.className = 'hm-cell' + (future ? ' is-future' : '') + (key === dayKey(today) ? ' is-today' : '');
      cell.dataset.level = level(n);
      const goalMet = dailyGoal > 0 && !future && n > 0 && n >= neededOn(key, goalDays);
      if (goalMet) cell.classList.add('is-goal');
      if (!future) cell.title = `${d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })}: ${n} card${n === 1 ? '' : 's'}${goalMet && dailyGoal ? ' · goal reached' : ''}`;
      cells.push(cell);
    }
    // Drop a first-column label that would collide with the next one.
    if (months[0] && months[1]) months[0] = '';

    els.heatmapBlock.hidden = total === 0;
    els.goalKey.hidden = !dailyGoal;
    if (!total) return;
    const todayCount = Number(a[dayKey(today)]) || 0;
    const summary = `${total} card${total === 1 ? '' : 's'} on ${days} day${days === 1 ? '' : 's'} · ${todayCount} today`;
    els.activitySummary.textContent = summary;
    els.heatmap.setAttribute('aria-label', `Study calendar of the last ${HEATMAP_WEEKS} weeks: ${summary}.${dailyGoal ? ' Days that reached the daily goal have a dot.' : ''}`);
    els.heatmap.replaceChildren(...cells);
    els.heatmapMonths.replaceChildren(...months.map((m) => Object.assign(document.createElement('span'), { textContent: m })));
  }

  // ---------- Views ----------
  function showView(name) {
    if (name !== 'study') { exitFocus(); stopSpeech(); stopDictation(); }
    els.setupView.hidden = name !== 'setup';
    els.studyView.hidden = name !== 'study';
    els.editorView.hidden = name !== 'editor';
    els.exportView.hidden = name !== 'export';
    els.statsView.hidden = name !== 'stats';
    els.helpView.hidden = name !== 'help';
    els.browseView.hidden = name !== 'browse';
    if (name === 'setup') { renderToday(); renderLibrary(); renderDeckMastery(); renderChapters(); }
    if (name === 'stats') renderActivity();
    if (name === 'study') renderGoalChip();
    window.scrollTo(0, 0);
  }

  function showError(msg) {
    els.error.textContent = msg;
    els.error.hidden = !msg;
    if (msg) els.input.setAttribute('aria-invalid', 'true');
    else els.input.removeAttribute('aria-invalid');
  }

  // Live status under the text box: "✓ 42 cards ready" or what's wrong. Returns true if usable.
  function updateInputStatus(source = '', extra = '') {
    const restored = absorbProgress();
    if (restored) extra = extra ? `${extra} ${restored}` : restored;
    const ok = readInputStatus(source, extra);
    renderDeckMastery();
    renderChapters();
    // Export and share only make sense with cards in the box (Q-11)
    els.exportBtn.hidden = !ok;
    els.shareBtn.hidden = !ok;
    if (!ok) els.shareBox.hidden = true;
    return ok;
  }

  function readInputStatus(source, extra) {
    syncDeckLink();
    const text = els.input.value.trim();
    const s = els.inputStatus;
    s.classList.remove('is-ok', 'is-bad', 'is-empty');
    if (!text) {
      s.textContent = 'No cards yet. Open a file, paste JSON or try the sample set.';
      s.classList.add('is-empty');
      els.input.removeAttribute('aria-invalid');
      return false;
    }
    try {
      const { parsed, skipped } = parseCards(text);
      const n = studyCount(parsed);
      let msg = `✓ ${n} card${n === 1 ? '' : 's'} ready${source ? ` from “${source}”` : ''}. Now choose how to learn.`;
      if (skipped.length) msg += ` (${skipped.length} incomplete entr${skipped.length === 1 ? 'y' : 'ies'} will be skipped.)`;
      if (extra) msg += ` ${extra}`;
      s.textContent = msg;
      s.classList.add('is-ok');
      els.input.removeAttribute('aria-invalid');
      return true;
    } catch (e) {
      s.textContent = '⚠ ' + e.message.split('\n')[0] + (e.message.includes('\n') ? ' ' + e.message.split('\n').slice(1).join(' ') : '');
      s.classList.add('is-bad');
      els.input.setAttribute('aria-invalid', 'true');
      return false;
    }
  }

  let setName = '';          // name of the current set (file name or Anki deck), used for exports
  const baseName = (filename) => filename.replace(/\.[^.]+$/, '');

  // Puts a converted set (spreadsheet or Anki) into the text box as JSON,
  // so it can be edited and saved as .json like any other set.
  function useConvertedSet(set, name, label, notes = []) {
    els.input.value = JSON.stringify(set, null, 2);
    setName = name;
    if (updateInputStatus(label, notes.join(' '))) { rememberDeck(); els.loadBtn.focus(); }
  }

  function failConversion(e) {
    els.input.value = '';
    updateInputStatus();
    showError(e.message);
  }

  const skippedRowsNote = (skipped) =>
    `${skipped.length} row${skipped.length === 1 ? '' : 's'} without question or answer skipped.`;

  async function useFile(file) {
    if (!file) return;
    showError('');
    libraryId = null;   // a new file, not the set that was in the text box

    // Excel / LibreOffice: read with SheetJS (loaded on demand).
    if (EXCEL_FILE.test(file.name)) {
      els.inputStatus.className = 'input-status is-empty';
      els.inputStatus.textContent = `Reading “${file.name}”…`;
      try {
        const { set, skipped, hasHeader, order, sheet } = await excelToSet(file);
        const notes = [];
        if (skipped.length) notes.push(skippedRowsNote(skipped));
        if (!hasHeader) notes.push(`No header row found, so the columns were read in order (${order}).`);
        useConvertedSet(set, baseName(file.name), `${file.name}, sheet ${sheet}`, notes);
      } catch (e) {
        failConversion(e);
      }
      return;
    }

    let text;
    try {
      text = await readTextFile(file);
    } catch {
      showError('Could not read that file.');
      return;
    }
    const isJson = /\.json$/i.test(file.name);

    // CSV / TSV: a header row anywhere, or a .csv/.tsv file without Anki header lines.
    if (!isJson && (looksLikeSpreadsheet(text)
        || (/\.(csv|tsv)$/i.test(file.name) && !hasAnkiHeader(text) && !/^\s*[\[{]/.test(text)))) {
      try {
        const { set, skipped, hasHeader, order } = csvToSet(text);
        const notes = [];
        if (skipped.length) notes.push(skippedRowsNote(skipped));
        if (!hasHeader) notes.push(`No header row found, so the columns were read in order (${order}).`);
        useConvertedSet(set, baseName(file.name), `${file.name} (spreadsheet)`, notes);
      } catch (e) {
        failConversion(e);
      }
      return;
    }

    // Anki export (.txt/.tsv/.csv): convert to this app's JSON format right away.
    if (!isJson && looksLikeAnki(text)) {
      try {
        const { set, deck, mediaRefs, skipped } = ankiToSet(text);
        const notes = [];
        if (skipped.length) notes.push(`${skipped.length} note${skipped.length === 1 ? '' : 's'} without question or answer skipped.`);
        if (mediaRefs) notes.push(`${mediaRefs} picture${mediaRefs === 1 ? '' : 's'} refer${mediaRefs === 1 ? 's' : ''} to Anki media files: copy them next to index.html to see them.`);
        useConvertedSet(set, deck || baseName(file.name), `${file.name} (Anki)`, notes);
      } catch (e) {
        failConversion(e);
      }
      return;
    }

    els.input.value = text;
    setName = baseName(file.name);
    if (updateInputStatus(file.name)) { rememberDeck(); els.loadBtn.focus(); }
  }


  // ---------- Open a set from a link, share it as one link (H-08) ----------
  // index.html?deck=<web address of a card file> downloads that file in the browser and opens it
  // like a file from disk, so a set can be shared with classmates as one link. Nothing is uploaded:
  // the file is fetched from where it is hosted, which must allow other sites to read it (CORS) –
  // GitHub (raw files, Pages, Gists) does. A relative address is read from next to index.html.
  const DECK_PARAM = 'deck';
  const LINK_MAX_BYTES = 20 * 1024 * 1024;   // bigger files are almost certainly not card sets
  const LINK_TIMEOUT_MS = 30000;
  const PUBLIC_APP_URL = 'https://lukasdaxecker.github.io/IndexCards/';   // for share links made in a local copy
  let linkDeckText = '';   // the text box as it was opened from a link (while unchanged, the link describes it)

  class LinkError extends Error {}

  // A GitHub file page (github.com/…/blob/…) is a web page around the file: use the raw file instead.
  function normalizeDeckUrl(raw) {
    const url = new URL(raw.trim(), location.href);
    const gh = url.hostname === 'github.com' && url.pathname.match(/^\/([^/]+)\/([^/]+)\/(?:blob|raw)\/(.+)$/);
    return gh ? new URL(`https://raw.githubusercontent.com/${gh[1]}/${gh[2]}/${gh[3]}`) : url;
  }

  // File name for the downloaded set: the last part of the address, if it looks like a file name.
  function deckFileName(url) {
    let last = url.pathname.split('/').filter(Boolean).pop() || '';
    try { last = decodeURIComponent(last); } catch { /* keep it encoded */ }
    return /\.[a-z0-9]{2,5}$/i.test(last) ? last : 'Shared set';
  }

  function httpMessage(status, url) {
    if (status === 404 || status === 410) return `No card file was found at ${url.href} (error ${status}). Check the link, or ask whoever shared it for a new one.`;
    if (status === 401 || status === 403) return `${url.host} doesn’t allow downloading this file (error ${status}). A private file can’t be shared by link: make it public, or send the file itself.`;
    return `${url.host} answered with error ${status}, so the cards couldn’t be downloaded. Try again later.`;
  }

  // On another site, picture paths like "images/a.png" mean "next to the card file", not
  // next to this index.html, so they're turned into full web addresses.
  function resolveImagePaths(text, base) {
    let data;
    try { data = JSON.parse(text); } catch { return text; }
    const list = Array.isArray(data) ? data : (data && (data.Questions ?? data.questions));
    if (!Array.isArray(list)) return text;
    let changed = false;
    const isRelative = (v) => typeof v === 'string' && v.trim() && !/^([a-z][a-z0-9+.-]*:|\/\/)/i.test(v.trim());
    list.forEach((item) => {
      if (!item || typeof item !== 'object') return;
      ['image', 'questionImage', 'answerImage'].forEach((key) => {
        if (!isRelative(item[key])) return;
        try { item[key] = new URL(item[key].trim(), base).href; changed = true; } catch { /* leave it */ }
      });
    });
    return changed ? JSON.stringify(data, null, 2) : text;
  }

  async function downloadDeck(url) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), LINK_TIMEOUT_MS);
    try {
      let res;
      try {
        // no-cache: ask the server whether the file changed, so an updated set shows up
        res = await fetch(url.href, { credentials: 'omit', cache: 'no-cache', signal: ctrl.signal });
      } catch (e) {
        if (e.name === 'AbortError') throw new LinkError(`${url.host} took too long to answer. Check your connection and try again.`);
        throw new LinkError(navigator.onLine === false
          ? 'You’re offline, so the cards can’t be downloaded. Connect to the internet and try again.'
          : `Couldn’t download the cards from ${url.host}. Either the address is wrong, or the site doesn’t let other web pages read its files (CORS). Download the file and open it with “Open a card file” instead, or put it somewhere that allows it, for example a GitHub repository or Gist.`);
      }
      if (!res.ok) throw new LinkError(httpMessage(res.status, url));
      const size = Number(res.headers.get('content-length'));
      if (size > LINK_MAX_BYTES) throw new LinkError('That file is too large to be a card set (over 20 MB).');
      const blob = await res.blob();
      if (blob.size > LINK_MAX_BYTES) throw new LinkError('That file is too large to be a card set (over 20 MB).');
      const type = res.headers.get('content-type') || '';
      const start = (await blob.slice(0, 512).text()).trimStart().toLowerCase();
      if (/text\/html/i.test(type) || start.startsWith('<!doctype') || start.startsWith('<html')) {
        throw new LinkError('That link leads to a web page, not to the card file itself. Use the address of the raw file (on GitHub: open the file and click “Raw”).');
      }
      return blob;
    } finally {
      clearTimeout(timer);
    }
  }

  // Sets ?deck=… on an address. "/" and ":" stay readable (deck=sets/a.json, not sets%2Fa.json).
  function withDeckParam(address, value) {
    const u = new URL(address);
    u.searchParams.delete(DECK_PARAM);
    if (value) {
      const deck = `${DECK_PARAM}=${encodeURIComponent(value).replace(/%2F/gi, '/').replace(/%3A/gi, ':')}`;
      u.search = u.search ? `${u.search}&${deck}` : `?${deck}`;
    }
    return u.href;
  }

  // Puts ?deck=… into the address bar (or takes it out), so the page can be reloaded or bookmarked.
  function setDeckParam(value) {
    try {
      const href = withDeckParam(location.href, value);
      if (href !== location.href) history.replaceState(history.state, '', href);
    } catch { /* e.g. some browsers with local files */ }
  }

  // The link as it goes into ?deck=: short and relative for a file next to this page.
  function deckParamFor(url) {
    const appDir = new URL('.', location.href);
    return url.origin === appDir.origin && url.href.startsWith(appDir.href) ? url.href.slice(appDir.href.length) : url.href;
  }

  // Address of this app without ?…/#… (the public site when this is a local copy, since a
  // file:// link only works on this computer).
  function appBase() {
    const online = /^https?:$/.test(location.protocol);
    const base = new URL(online ? location.href : PUBLIC_APP_URL);
    base.search = ''; base.hash = '';
    return base.href;
  }

  function shareLinkFor(url) {
    const online = /^https?:$/.test(location.protocol);
    return withDeckParam(appBase(), online ? deckParamFor(url) : url.href);
  }

  // Takes ?deck=… and #set=… out of the address bar.
  function clearAddress() {
    setDeckParam('');
    if (location.hash.startsWith(SHARE_PREFIX)) {
      try { history.replaceState(history.state, '', location.href.split('#')[0]); } catch { /* ignore */ }
    }
  }

  // Called whenever the text box is checked: once the set no longer matches the one the link
  // in the address bar (or the share link on screen) was made for – another file, the sample,
  // typing, editing a card – that link no longer describes it.
  function syncDeckLink() {
    if (shareForText && els.input.value !== shareForText) {
      shareForText = '';
      els.shareBox.hidden = true;
    }
    if (!linkDeckText || els.input.value === linkDeckText) return;
    linkDeckText = '';
    deckShareLink = '';
    clearAddress();
  }

  // ---------- Share a set as a link with the cards inside (#set=…) ----------
  // The set is compressed (deflate) and written after the # of the link. That part of an
  // address is never sent to a server, so nothing is uploaded anywhere: whoever opens the link
  // gets the cards straight from it. The first character is a format version:
  // "1" = deflate-raw + base64url, "0" = plain base64url (browsers without CompressionStream).
  const SHARE_PREFIX = '#set=';
  const SHARE_MAX_CHARS = 200000;    // longer links fail in some browsers (usually embedded pictures)
  const SHARE_LONG_CHARS = 8000;     // some chat apps cut links around this length
  let shareForText = '';             // the text box the share link on screen was made for
  let deckShareLink = '';            // short ?deck= link while the set came from a web address

  const toB64url = (bytes) => {
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  };
  const fromB64url = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
  const streamBytes = async (bytes, transform) =>
    new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(transform)).arrayBuffer());

  async function packSet(set) {
    const bytes = new TextEncoder().encode(JSON.stringify(set));
    if (typeof CompressionStream !== 'function') return '0' + toB64url(bytes);
    return '1' + toB64url(await streamBytes(bytes, new CompressionStream('deflate-raw')));
  }

  const DAMAGED_LINK = 'This share link is incomplete or damaged. It may have been cut off when it was sent: ask for the link again, or for the card file.';

  async function unpackSet(packed) {
    const version = packed[0];
    let bytes;
    try { bytes = fromB64url(packed.slice(1)); } catch { throw new LinkError(DAMAGED_LINK); }
    if (version === '1') {
      if (typeof DecompressionStream !== 'function') throw new LinkError('This browser is too old to open shared sets. Update it, or ask for the card file instead.');
      try { bytes = await streamBytes(bytes, new DecompressionStream('deflate-raw')); } catch { throw new LinkError(DAMAGED_LINK); }
    } else if (version !== '0') {
      throw new LinkError('This share link was made by a newer version of Index Cards. Reload the page and try again.');
    }
    try { return JSON.parse(new TextDecoder().decode(bytes)); } catch { throw new LinkError(DAMAGED_LINK); }
  }

  function showSharePanel(link, notes, warnings = []) {
    shareForText = els.input.value;
    els.shareLink.value = link;
    els.shareStatus.textContent = notes;
    els.shareWarn.textContent = warnings.join(' ');
    els.shareWarn.hidden = !warnings.length;
    els.nativeShareBtn.hidden = typeof navigator.share !== 'function';
    els.shareBox.hidden = false;
    els.copyLinkBtn.focus();
  }

  async function shareCurrentSet() {
    showError('');
    let parsed;
    try { parsed = parseCards(els.input.value).parsed; } catch (e) {
      showError(els.input.value.trim() ? `This set can’t be shared yet: ${e.message.split('\n')[0]}` : 'Open or paste a card set first, then share it.');
      return;
    }
    const n = parsed.length;
    const who = `Anyone who opens it gets ${n === 1 ? 'this card' : `these ${n} cards`}; their progress stays in their own browser.`;

    // Opened from a web address and unchanged: the short ?deck= link does the job.
    if (deckShareLink && linkDeckText === els.input.value) {
      showSharePanel(deckShareLink, `This link loads the set from where it is hosted, so it stays short. ${who}`);
      return;
    }

    const entries = parsed.map((c, i) => toEntry(c, String(i + 1)));
    const set = setName ? { name: setName, Questions: entries } : { Questions: entries };
    let packed;
    try { packed = await packSet(set); } catch {
      showError('Couldn’t create a share link in this browser. Send the card file instead.');
      return;
    }
    const link = appBase() + SHARE_PREFIX + packed;
    if (link.length > SHARE_MAX_CHARS) {
      showError('This set is too large for a link (usually because of embedded pictures). Send the card file instead, or put it online and open it under “Open a set from a web address” to get a short link.');
      els.shareBox.hidden = true;
      return;
    }

    const warnings = [];
    const filePics = entries.reduce((k, e) => k + [e.image, e.answerImage]
      .filter((src) => src && !/^(data:|https?:)/i.test(src)).length, 0);
    if (filePics) warnings.push(`⚠ ${filePics} picture${filePics === 1 ? ' uses a file path' : 's use file paths'}, which others only see if ${filePics === 1 ? 'it is' : 'they are'} online next to this app. To be safe, embed pictures in the card editor or use web addresses.`);
    if (link.length > SHARE_LONG_CHARS) warnings.push(`⚠ The link is long (${Math.round(link.length / 1000)} k characters): some chat apps cut long links. If it doesn’t open, send the card file instead.`);
    showSharePanel(link, `The cards are inside the link itself – nothing is uploaded. ${who}`, warnings);
  }

  async function nativeShare() {
    try {
      await navigator.share({ title: setName ? `${setName} – Index Cards` : 'Index Cards', url: els.shareLink.value });
    } catch { /* cancelled */ }
  }

  // Opened with #set=…: unpack the cards into the text box.
  async function openSharedSet() {
    if (!location.hash.startsWith(SHARE_PREFIX)) return false;
    showError('');
    try {
      const data = await unpackSet(location.hash.slice(SHARE_PREFIX.length));
      const list = Array.isArray(data) ? data : (data && data.Questions);
      if (!Array.isArray(list)) throw new LinkError(DAMAGED_LINK);
      els.input.value = JSON.stringify({ Questions: list }, null, 2);
      setName = (data && typeof data.name === 'string' && data.name.trim().slice(0, 100)) || 'Shared set';
      libraryId = null;
      linkDeckText = '';
      setDeckParam('');
      if (!updateInputStatus('the shared link')) return false;
      rememberDeck();
      linkDeckText = els.input.value;   // keep #set= in the address while the set is unchanged
      els.loadBtn.focus();
      return true;
    } catch (e) {
      updateInputStatus();
      showError(e instanceof LinkError ? e.message : DAMAGED_LINK);
      return false;
    }
  }

  async function openDeckLink(raw) {
    showError('');
    let url;
    try { url = normalizeDeckUrl(raw); } catch { url = null; }
    if (!raw.trim() || !url || !/^https?:$/.test(url.protocol)) {
      showError(location.protocol === 'file:' && url && url.protocol === 'file:'
        ? 'Links only work to files on the web. To open a file on this computer, use “Open a card file”.'
        : 'That isn’t a web address. A link starts with https://, for example https://example.com/cards.json.');
      return false;
    }
    if (url.protocol === 'http:' && location.protocol === 'https:') {
      showError('This page can only download from secure addresses (https://). Use the https:// address of the file.');
      return false;
    }

    els.linkOpenBtn.disabled = true;
    els.inputStatus.className = 'input-status is-empty';
    els.inputStatus.textContent = `Downloading cards from ${url.host}…`;
    try {
      let blob = await downloadDeck(url);
      const name = deckFileName(url);
      if (url.origin !== location.origin && !EXCEL_FILE.test(name)) {
        const text = await blob.text();
        const fixed = resolveImagePaths(text, url);
        if (fixed !== text) blob = new Blob([fixed], { type: 'application/json' });
      }
      await useFile(new File([blob], name, { type: blob.type }));
      if (!els.inputStatus.classList.contains('is-ok')) return false;   // useFile showed what's wrong

      linkDeckText = els.input.value;
      if (location.hash.startsWith(SHARE_PREFIX)) clearAddress();
      setDeckParam(deckParamFor(url));
      els.linkInput.value = url.href;
      deckShareLink = shareLinkFor(url);
      return true;
    } catch (e) {
      updateInputStatus();
      showError(e instanceof LinkError ? e.message : `Couldn’t open the cards from that link.\n${e.message}`);
      return false;
    } finally {
      els.linkOpenBtn.disabled = false;
    }
  }

  async function copyShareLink() {
    const text = els.shareLink.value;
    let ok = false;
    try { await navigator.clipboard.writeText(text); ok = true; } catch {
      els.shareLink.select();
      try { ok = document.execCommand('copy'); } catch { ok = false; }
    }
    els.shareStatus.textContent = ok ? '✓ Link copied. Paste it into a message or chat.' : 'Couldn’t copy automatically: select the link and copy it.';
    if (!ok) { els.shareLink.focus(); els.shareLink.select(); }
  }

  // ---------- Deck library: recently opened sets (O-04) ----------
  // Every set that is opened from a file or studied is kept in this browser (its full text,
  // as in the text box), newest first, so switching subjects needs no file. A set is the same
  // entry when it has the same cards, came from that entry (e.g. edited since) or has the same
  // file name (a newer version of the file). Removing a set keeps its progress.
  const LIBRARY_KEY = 'indexcards:library';
  const LIBRARY_MAX = 8;                  // sets kept
  const LIBRARY_MAX_CHARS = 1500000;      // per set: bigger ones (many embedded pictures) aren't kept
  const LIBRARY_TOTAL_CHARS = 2500000;    // all sets together, so progress always has room left
  let libraryId = null;                   // library entry of the set in the text box, if any

  function loadLibrary() {
    try {
      const list = JSON.parse(localStorage.getItem(LIBRARY_KEY) || '[]');
      return Array.isArray(list)
        ? list.filter((e) => e && typeof e.id === 'string' && typeof e.text === 'string')
        : [];
    } catch { return []; }
  }

  // Saves the list, dropping the oldest sets until it fits. Returns false if nothing could be saved.
  function saveLibrary(list) {
    list = list.slice(0, LIBRARY_MAX);
    const size = () => list.reduce((n, e) => n + e.text.length, 0);
    while (list.length > 1 && size() > LIBRARY_TOTAL_CHARS) list.pop();
    for (;;) {
      try {
        localStorage.setItem(LIBRARY_KEY, JSON.stringify(list));
        return true;
      } catch {
        if (!list.length) return false;
        list.pop();                       // storage full: make room by forgetting the oldest set
      }
    }
  }

  const deckSig = (parsed) => hashString(parsed
    .map((c) => [c.name, c.question, c.answer, c.image || '', c.answerImage || ''].join('\u0000'))
    .join('\u0001'));
  const snippet = (text, max = 60) => {
    const t = text.replace(/[*_`#>$\\]/g, '').replace(/\s+/g, ' ').trim();
    return t.length > max ? t.slice(0, max - 1) + '…' : t;
  };
  const deckLabel = (e) => e.name || `Pasted set: ${e.first || 'untitled'}`;

  // Adds or moves the set in the text box to the top of the library.
  function rememberDeck() {
    const text = els.input.value.trim();
    if (!text || text === SAMPLE_TEXT) return;   // the sample is one click away anyway
    let parsed;
    try { parsed = parseCards(text).parsed; } catch { return; }
    const say = (msg) => { if (!els.setupView.hidden) els.inputStatus.textContent += ' ' + msg; };
    if (text.length > LIBRARY_MAX_CHARS) {
      libraryId = null;
      say('This set is too large to keep under Recent sets (probably embedded pictures), so open the file again next time.');
      renderLibrary();
      return;
    }

    const list = loadLibrary();
    const sig = deckSig(parsed);
    let i = list.findIndex((e) => e.sig === sig);
    if (i === -1 && libraryId) i = list.findIndex((e) => e.id === libraryId);
    if (i === -1 && setName) i = list.findIndex((e) => e.name === setName);
    const old = i === -1 ? null : list.splice(i, 1)[0];

    const entry = {
      id: old ? old.id : Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
      name: setName || (old ? old.name : ''),
      first: snippet(parsed[0].question),
      count: studyCount(parsed),
      sig,
      opened: Date.now(),
      text,
    };
    list.unshift(entry);
    if (saveLibrary(list)) libraryId = entry.id;
    else { libraryId = null; say('Your browser’s storage is full, so this set isn’t kept under Recent sets.'); }
    renderLibrary();
  }

  const relTime = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
  function timeAgo(ms) {
    const s = (ms - Date.now()) / 1000;
    const units = [['year', 31536000], ['month', 2592000], ['week', 604800], ['day', 86400], ['hour', 3600], ['minute', 60]];
    for (const [unit, sec] of units) if (Math.abs(s) >= sec) return relTime.format(Math.round(s / sec), unit);
    return 'just now';
  }

  function renderLibrary() {
    const list = loadLibrary();
    els.library.hidden = list.length === 0;
    els.libraryList.replaceChildren(...list.map((e) => {
      const label = deckLabel(e);
      const li = document.createElement('li');
      li.className = 'library-item' + (e.id === libraryId ? ' is-current' : '');

      const open = document.createElement('button');
      open.type = 'button';
      open.className = 'library-open';
      open.dataset.id = e.id;
      if (e.id === libraryId) open.setAttribute('aria-current', 'true');
      const name = document.createElement('span');
      name.className = 'library-name';
      name.textContent = label;
      name.title = label;
      const meta = document.createElement('span');
      meta.className = 'library-meta';
      const n = Number(e.count) || 0;
      meta.textContent = `${n} card${n === 1 ? '' : 's'} · opened ${timeAgo(Number(e.opened) || 0)}${e.id === libraryId ? ' · in the text box' : ''}`;
      open.append(name, meta);
      const mastery = libraryMastery(e);
      if (mastery) open.append(mastery);

      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'library-remove';
      remove.dataset.remove = e.id;
      remove.textContent = '✕';
      remove.title = 'Remove from recent sets (your progress is kept)';
      remove.setAttribute('aria-label', `Remove “${label}” from recent sets`);
      li.append(open, remove);
      return li;
    }));
  }

  function openFromLibrary(id) {
    const e = loadLibrary().find((x) => x.id === id);
    if (!e) { renderLibrary(); return; }
    showError('');
    clearTimeout(statusTimer);
    els.input.value = e.text;
    setName = e.name;
    libraryId = e.id;
    if (updateInputStatus(deckLabel(e))) { rememberDeck(); els.loadBtn.focus(); }
    else renderLibrary();
  }

  function forgetDeck(id) {
    const list = loadLibrary();
    const i = list.findIndex((e) => e.id === id);
    if (i === -1) return;
    const [gone] = list.splice(i, 1);
    saveLibrary(list);
    if (libraryId === id) libraryId = null;
    renderLibrary();
    els.libraryStatus.textContent = `Removed “${deckLabel(gone)}” from recent sets.`;
    // Keep keyboard focus in the list: the next set's remove button, else the previous one.
    const buttons = els.libraryList.querySelectorAll('.library-remove');
    const target = buttons[Math.min(i, buttons.length - 1)];
    (target || els.fileInput).focus();
  }

  // ---------- Deck mastery (P-01) ----------
  // How much of a whole card set you know, from the last saved rating of every card (cardGrades,
  // saved per set and card direction). Mastered: last rating Good or Easy (✓ / a right
  // multiple-choice pick counts as Good) and not a leech. Learning: rated, but last Again or Hard,
  // or a leech. New: never rated. Suspended cards are left out; buried ones still count.
  // Shown for the chosen card direction, for the set in the text box and every recent set.
  const parsedCache = new Map();          // library entry sig → parsed cards, so re-rendering stays fast

  function masteryOf(parsed) {
    const study = studyCardsFor(parsed);
    const key = keyFor(study);
    let grades = {};
    let susp = new Set();
    try { grades = JSON.parse(localStorage.getItem(key.replace(':wrong:', ':grades:')) || '{}') || {}; } catch { /* none saved */ }
    try { susp = new Set(JSON.parse(localStorage.getItem(key.replace(':wrong:', ':suspended:')) || '[]')); } catch { /* none saved */ }
    let total = 0, mastered = 0, learning = 0;
    study.forEach((_, i) => {
      if (susp.has(i)) return;
      total++;
      const v = grades[i];
      if (!v || !GRADES[v.g]) return;
      if (v.g >= 3 && !v.leech) mastered++;
      else learning++;
    });
    // Rounded down, so 100 % only shows when every card is mastered.
    const pct = (n) => (total ? Math.floor((n / total) * 100) : 0);
    return { total, mastered, learning, fresh: total - mastered - learning, suspended: study.length - total, pct: pct(mastered), learningPct: pct(learning) };
  }

  const masteryText = (m) => (m.mastered + m.learning === 0 ? 'Not studied yet' : `${m.pct}% mastered`);

  function fillMasteryBar(okEl, learningEl, m) {
    okEl.style.width = `${m.total ? (m.mastered / m.total) * 100 : 0}%`;
    learningEl.style.width = `${m.total ? (m.learning / m.total) * 100 : 0}%`;
  }

  // The set in the text box: a bar with mastered / learning / new under the status line.
  function renderDeckMastery() {
    let parsed = null;
    if (els.input.value.trim()) { try { parsed = parseCards(els.input.value).parsed; } catch { /* invalid: no bar */ } }
    const m = parsed && parsed.length ? masteryOf(parsed) : null;
    els.mastery.hidden = !m;
    if (!m) return;
    els.masteryPct.textContent = masteryText(m);
    fillMasteryBar(els.masteryOk, els.masteryLearning, m);
    els.masteryBar.setAttribute('aria-valuenow', String(m.pct));
    els.masteryBar.setAttribute('aria-valuetext', `${m.pct}% mastered: ${m.mastered} of ${m.total} cards`);
    const key = (cls, text) => {
      const s = document.createElement('span');
      s.className = 'mastery-key ' + cls;
      s.textContent = text;
      return s;
    };
    const parts = [
      key('is-ok', `${m.mastered} mastered`),
      key('is-learning', `${m.learning} learning`),
      key('is-new', `${m.fresh} new`),
    ];
    const notes = [];
    if (direction !== 'forward') notes.push(direction === 'both' ? 'both directions' : 'Answer → Question');
    if (m.suspended) notes.push(`${m.suspended} suspended not counted`);
    if (notes.length) {
      const s = document.createElement('span');
      s.textContent = notes.join(' · ');
      parts.push(s);
    }
    els.masteryDetail.replaceChildren(...parts);
  }

  // A small bar and "62% mastered" for an entry under Recent sets.
  function libraryMastery(e) {
    let parsed = parsedCache.get(e.sig);
    if (!parsed) {
      try { parsed = parseCards(e.text).parsed; } catch { return null; }
      parsedCache.set(e.sig, parsed);
    }
    if (!parsed.length) return null;
    const m = masteryOf(parsed);
    const row = document.createElement('span');
    row.className = 'library-mastery';
    const bar = document.createElement('span');
    bar.className = 'mastery-bar is-small';
    bar.setAttribute('aria-hidden', 'true');
    const ok = document.createElement('span');
    ok.className = 'mastery-ok';
    const learning = document.createElement('span');
    learning.className = 'mastery-learning';
    bar.append(ok, learning);
    fillMasteryBar(ok, learning, m);
    const label = document.createElement('span');
    label.textContent = masteryText(m);
    row.append(bar, label);
    return row;
  }

  // ---------- Chapters: learn chapter by chapter ----------
  // A card's chapter is the part of its name before the first dot or space ("2.3" → "2"),
  // the same rule multiple choice uses for its options. When a set has two or more chapters,
  // the home page shows one chip per chapter; picking some limits every mode (study, multiple
  // choice, exam, quick 15, reviews, starred and known cards) to their cards. Nothing picked
  // means all chapters. The pick is saved in this browser per card set.
  const CHAPTER_KEY = 'indexcards:chapters:';
  let chapterSel = new Set();   // picked chapters; empty = all
  let chapterOrder = [];        // the set's chapters in file order
  const chapterOfName = (name) => (String(name || '').trim().match(/^([^.\s]+)[.\s]/) || [])[1] || '';
  const inChapters = (i) => !chapterSel.size || chapterSel.has(chapterOfName(cards[i].name));

  // Chapters of a parsed set in file order, with their number of cards. Cards without a
  // chapter are left out of the list (they are studied with "All").
  function chaptersOf(parsed) {
    const counts = new Map();
    parsed.forEach((c) => {
      const ch = chapterOfName(c.name);
      if (ch) counts.set(ch, (counts.get(ch) || 0) + cardsIn(c));
    });
    return counts;
  }

  // Reads the saved pick for this set, keeping only chapters that still exist.
  function loadChapterSel(parsed) {
    const counts = chaptersOf(parsed);
    chapterOrder = [...counts.keys()];
    chapterSel = new Set();
    if (chapterOrder.length < 2) return counts;
    try {
      const s = JSON.parse(localStorage.getItem(CHAPTER_KEY + deckSig(parsed)) || '[]');
      if (Array.isArray(s)) chapterSel = new Set(s.filter((ch) => counts.has(ch)));
    } catch { /* nothing picked: all chapters */ }
    if (chapterSel.size === chapterOrder.length) chapterSel = new Set();   // every chapter = all
    return counts;
  }

  function saveChapterSel(parsed) {
    try {
      const key = CHAPTER_KEY + deckSig(parsed);
      if (chapterSel.size) localStorage.setItem(key, JSON.stringify(chapterOrder.filter((ch) => chapterSel.has(ch))));
      else localStorage.removeItem(key);
    } catch { /* storage unavailable: pick kept for this visit only */ }
  }

  // "Chapter 2" / "Chapters 1, 3" / "" (all)
  function chapterText() {
    if (!chapterSel.size) return '';
    const list = chapterOrder.filter((ch) => chapterSel.has(ch));
    return `${list.length === 1 ? 'Chapter' : 'Chapters'} ${list.join(', ')}`;
  }

  // The chapter after the only picked one, or '' (several or none picked, or the last chapter).
  function nextChapter() {
    if (chapterSel.size !== 1) return '';
    const at = chapterOrder.indexOf([...chapterSel][0]);
    return at >= 0 && at < chapterOrder.length - 1 ? chapterOrder[at + 1] : '';
  }

  function parsedInput() {
    if (!els.input.value.trim()) return null;
    try { return parseCards(els.input.value).parsed; } catch { return null; }
  }

  // The chips on the home page.
  function renderChapters() {
    const parsed = parsedInput();
    const counts = parsed ? loadChapterSel(parsed) : new Map();
    if (!parsed) { chapterOrder = []; chapterSel = new Set(); }
    const show = chapterOrder.length >= 2;
    els.chapterField.hidden = !show;
    if (!show) { els.chapterList.replaceChildren(); els.chapterNote.textContent = ''; return; }

    const chip = (label, count, pressed, onClick, title) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chapter-chip';
      b.setAttribute('aria-pressed', String(pressed));
      if (title) b.title = title;
      const n = document.createElement('span');
      n.className = 'chapter-count';
      n.textContent = String(count);
      n.setAttribute('aria-label', `, ${count} card${count === 1 ? '' : 's'}`);
      b.append(label, n);
      b.addEventListener('click', onClick);
      return b;
    };
    const pick = (next) => {
      chapterSel = next.size === chapterOrder.length ? new Set() : next;
      saveChapterSel(parsed);
      renderChapters();
    };
    const all = chip('All', studyCount(parsed), chapterSel.size === 0, () => pick(new Set()), 'Study every chapter');
    const chips = chapterOrder.map((ch) => chip(ch, counts.get(ch), chapterSel.has(ch), () => {
      const next = new Set(chapterSel);
      if (next.has(ch)) next.delete(ch); else next.add(ch);
      pick(next);
    }, `Chapter ${ch} (click again to leave it out)`));
    // Keep keyboard focus on the chip that was used after the list is redrawn.
    const focused = els.chapterList.contains(document.activeElement)
      ? [...els.chapterList.children].indexOf(document.activeElement) : -1;
    els.chapterList.replaceChildren(all, ...chips);
    if (focused >= 0) els.chapterList.children[focused]?.focus();

    const n = studyCount(chapterSel.size ? parsed.filter((c) => chapterSel.has(chapterOfName(c.name))) : parsed);
    els.chapterNote.textContent = chapterSel.size
      ? `${chapterText()}: ${n} card${n === 1 ? '' : 's'} in every mode.`
      : `All ${chapterOrder.length} chapters. Pick one to learn chapter by chapter.`;
  }

  // Summary page: continue with the next chapter.
  function studyNextChapter() {
    const ch = nextChapter();
    const parsed = parsedInput();
    if (!ch || !parsed) return;
    chapterSel = new Set([ch]);
    saveChapterSel(parsed);
    renderChapters();
    startRound('all');
  }

  // ---------- Card direction (L-08) ----------
  // Reversed cards are copies with question and answer (and their pictures) swapped, so every
  // study mode works on them unchanged. Progress is saved under a key made from the studied
  // texts, so each direction keeps its own wrong cards; the forward key is the same as before.
  const DIRECTION_KEY = 'indexcards:direction';
  const DIRECTIONS = {
    forward: 'You see the question and recall the answer.',
    reverse: 'You see the answer and recall the question. Good for terms and definitions.',
    both: 'Every card comes once each way, like Anki’s “Basic and reversed”, so you study twice as many cards.',
  };

  function loadDirection() {
    try {
      const d = localStorage.getItem(DIRECTION_KEY);
      return Object.hasOwn(DIRECTIONS, d) ? d : 'forward';
    } catch { return 'forward'; }
  }

  function setDirection(d, save = true) {
    direction = Object.hasOwn(DIRECTIONS, d) ? d : 'forward';
    els.directionSelect.value = direction;
    els.directionDesc.textContent = DIRECTIONS[direction];
    els.directionSelect.title = DIRECTIONS[direction];
    if (save) { try { localStorage.setItem(DIRECTION_KEY, direction); } catch { /* not critical */ } }
  }

  // A card as studied: the set's card itself, or with question and answer swapped. A reversed
  // card shows the answer picture on the front and the question picture (or none) on the back.
  // `gap` > 0: the copy of a cloze card for that gap number (see Cloze cards).
  const studyCopy = (c, base, rev, gap = 0) => {
    if (gap) {
      const s = clozeSides(c.question, gap);
      const answer = c.answer ? `${s.answer}\n\n${c.answer}` : s.answer;
      return { ...c, question: s.question, answer, gap: s.gap, cloze: gap, base, rev: false };
    }
    return rev
      ? { ...c, question: c.answer, answer: c.question, image: c.answerImage || c.image, answerImage: c.image || '', base, rev: true }
      : { ...c, base, rev: false };
  };

  const clozeCopies = (c, b) => clozeNumbers(c.question).map((n) => studyCopy(c, b, false, n));

  // Cloze cards have no reversed side: in every direction they come once per gap number.
  function studyCardsFor(set, dir = direction) {
    const forward = set.flatMap((c, b) => (hasCloze(c.question) ? clozeCopies(c, b) : [studyCopy(c, b, false)]));
    if (dir !== 'reverse' && dir !== 'both') return forward;
    const reverse = set.flatMap((c, b) => (hasCloze(c.question)
      ? (dir === 'reverse' ? clozeCopies(c, b) : [])
      : [studyCopy(c, b, true)]));
    return dir === 'reverse' ? reverse : forward.concat(reverse);
  }

  // Multiple-choice options per question: options only come from cards of the same direction,
  // so the number is limited by the direction with the fewest different answers.
  function optionCount() {
    const counts = [false, true]
      .filter((rev) => cards.some((c) => c.rev === rev))
      .map((rev) => new Set(answerKeys.filter((_, i) => cards[i].rev === rev)).size);
    return Math.min(MC_OPTIONS, ...counts);
  }

  // Returns true when the cards were loaded. `style`: 'flip' or 'mc' (multiple choice);
  // `quickStart`: study QUICK_SIZE cards per session instead of all of them.
  // start: 'known' opens a round with only the known cards (✓ Known cards on the home page).
  function loadCards(style = 'flip', quickStart = false, start = 'all') {
    absorbProgress();   // a card file with progress pasted a moment ago
    try {
      const { parsed, skipped } = parseCards(els.input.value);
      const study = studyCardsFor(parsed);
      const prevCards = cards;
      const prevKeys = answerKeys;
      cards = study;
      answerKeys = study.map(answerKey);
      const options = optionCount();
      if (style === 'mc' && options < 2) {
        cards = prevCards;
        answerKeys = prevKeys;
        showError(direction === 'reverse'
          ? 'Multiple choice needs at least two cards with different questions.'
          : 'Multiple choice needs at least two cards with different answers.');
        return false;
      }
      showError('');
      setCards = parsed;
      mcSize = options;
      answerStyle = style;
      sessionSize = quickStart ? QUICK_SIZE : 0;
      storageKey = progressKey();
      wrong = loadWrong();
      cardGrades = loadGrades();
      covered = loadCovered();
      quick = loadQuick();
      loadHidden();
      loadStarred();
      loadChapterSel(parsed);
      shuffled = true;   // every new start of a set comes in random order
      els.shuffleBtn.setAttribute('aria-pressed', 'true');

      // Start loading the formula renderer early if any card needs it.
      if (cards.some((c) => hasMath(c.question) || hasMath(c.answer))) ensureKatex();

      els.notice.hidden = skipped.length === 0;
      els.notice.textContent = skipped.length
        ? `Skipped ${skipped.length} entr${skipped.length === 1 ? 'y' : 'ies'} missing a question or answer (#${skipped.join(', #')}).`
        : '';

      if (start === 'known' && !knownCards().length) {
        if (chapterSel.size && cardGrades && Object.keys(cardGrades).length) {
          showError(`No known cards in ${chapterText().toLowerCase()} yet: pick “All” or study this chapter first.`);
          return false;
        }
        showError(cardGrades && Object.keys(cardGrades).length
          ? 'No known cards yet: rate a card Good or Easy while studying and it shows up here.'
          : 'No known cards yet: study the set first, and the cards you rate Good or Easy show up here.');
        return false;
      }
      rememberDeck();
      showView('study');
      startRound(start);
      return true;
    } catch (e) {
      showError(e.message);
      els.input.focus();
      return false;
    }
  }

  function backToSetup() {
    if (exam && !confirm('Leave the exam? It will not be graded.')) return;
    stopExam();
    timerPause();
    showView('setup');
    els.input.focus();
  }

  // ---------- Pictures: helpers ----------
  const approxBytes = (dataUrl) => {
    const comma = dataUrl.indexOf(',');
    const payload = dataUrl.slice(comma + 1);
    return /;base64,/.test(dataUrl.slice(0, comma + 1)) ? Math.round(payload.length * 3 / 4) : payload.length;
  };
  const formatSize = (b) => b < 1024 ? `${b} B` : b < 1024 * 1024 ? `${Math.round(b / 1024)} KB` : `${(b / 1024 / 1024).toFixed(1)} MB`;

  function readFileAsDataURL(file) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result);
      r.onerror = () => reject(r.error);
      r.readAsDataURL(file);
    });
  }

  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });
  }

  // Embeds a picture file as a data URI. Large photos/screenshots are scaled down
  // to 1600 px on the longest side so the JSON file stays a reasonable size.
  async function fileToDataURL(file) {
    const raw = await readFileAsDataURL(file);
    if (!/^image\/(png|jpeg|webp)$/.test(file.type)) return raw;   // SVG, GIF etc. stay untouched
    try {
      const img = await loadImage(raw);
      const MAX = 1600;
      const scale = Math.min(1, MAX / Math.max(img.naturalWidth, img.naturalHeight));
      if (scale === 1 && file.size < 400 * 1024) return raw;
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.naturalWidth * scale);
      canvas.height = Math.round(img.naturalHeight * scale);
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      const out = canvas.toDataURL(file.type, 0.85);
      return out.length < raw.length ? out : raw;
    } catch {
      return raw;
    }
  }

  // ---------- Pictures: on the study card ----------
  function setFigure(f, src, alt) {
    f.body.classList.toggle('has-image', Boolean(src));
    f.fig.hidden = !src;
    f.err.hidden = true;
    f.btn.hidden = false;
    f.img.onerror = null;
    f.img.removeAttribute('src');       // avoid showing the previous card's picture
    if (!src) return;

    f.img.alt = alt;
    f.img.onerror = () => {
      f.btn.hidden = true;
      f.err.textContent = src.startsWith('data:')
        ? '⚠ The embedded picture could not be displayed.'
        : `⚠ Picture not found: ${src}`;
      f.err.hidden = false;
    };
    f.img.src = src;
  }

  function preload(card) {
    if (!card) return;
    [card.image, card.answerImage].forEach((src) => { if (src) new Image().src = src; });
  }

  function openLightbox(img) {
    if (!img.getAttribute('src')) return;
    els.lightboxImg.src = img.src;
    els.lightboxImg.alt = img.alt;
    els.lightbox.showModal();
  }
