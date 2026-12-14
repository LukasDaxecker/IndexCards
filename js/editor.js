// Index Cards – js/editor.js
// Card editor, duplicate questions, card files with progress, keeping progress
// for edited sets, and exporting (Anki file + print layout).
//
// The app is split into plain scripts that index.html loads in order (core, sets,
// editor, study, events). They share their top-level names, so no build step is
// needed and the app still runs when index.html is opened as a local file.
// Code is indented as if inside a block, as it was in the single-file version.
'use strict';

  // ---------- Editor ----------
  const DRAFT_KEY = 'indexcards:draft';
  let editorCards = [];
  const blankCard = () => ({ name: '', question: '', answer: '', image: '', answerImage: '' });
  const hasContent = (c) => Boolean(c.name.trim() || c.question.trim() || c.answer.trim() || c.image.trim() || c.answerImage.trim());
  const hasPicture = (c) => Boolean(c.image.trim() || c.answerImage.trim());
  // Cards whose picture fields are shown. Picture fields stay folded away until asked for, so a
  // card is just a question and an answer (Q-09). Kept per card object, so deleting or adding
  // cards doesn't open or close the wrong one.
  let picsOpen = new WeakSet();

  function showEditorMessage(el, msg) {
    el.textContent = msg;
    el.hidden = !msg;
  }

  function saveDraft() {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(editorCards));
    } catch {
      showEditorMessage(els.editorNotice, 'This set is too large to auto-save in the browser (embedded pictures take a lot of space). Download the .json to keep your work.');
    }
  }

  function loadDraft() {
    try {
      const d = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null');
      if (!Array.isArray(d)) return null;
      const list = d.map((c) => ({
        name: toText(c?.name),
        question: toText(c?.question),
        answer: toText(c?.answer),
        image: toImage(c?.image),
        answerImage: toImage(c?.answerImage),
      }));
      return list.some(hasContent) ? list : null;
    } catch {
      return null;
    }
  }

  function openEditor() {
    showError('');
    showEditorMessage(els.editorError, '');
    showEditorMessage(els.editorNotice, '');

    let start = null;
    const pasted = els.input.value.trim();
    if (pasted) {
      try {
        // origin: the card's place in the set in the text box, so its progress can follow it
        // when the edited set is written back (see Carrying progress over).
        start = parseCards(pasted).parsed.map((c, b) => ({ ...c, origin: b }));
      } catch {
        showEditorMessage(els.editorNotice, 'The JSON in the text box couldn’t be read, so the editor opened your last draft instead.');
      }
    }
    if (!start) start = loadDraft();

    editorCards = start && start.length ? start.map(({ src, ...c }) => ({ ...blankCard(), ...c })) : [blankCard()];
    picsOpen = new WeakSet(editorCards.filter(hasPicture));
    els.editorMore.open = false;
    els.editorSearch.value = '';
    showView('editor');
    renderEditor();

    const firstEmpty = editorCards.findIndex((c) => !c.question);
    focusField(firstEmpty === -1 ? 0 : firstEmpty, 'question', false);
  }

  // Shows a picture slot's state: thumbnail + path field, or "Embedded picture · 120 KB".
  function updateSlot(slot, value, fromTyping = false) {
    const v = (value || '').trim();
    const isData = v.startsWith('data:');
    const input = slot.querySelector('.slot-path');
    const embedded = slot.querySelector('.slot-embedded');
    const thumb = slot.querySelector('.slot-thumb');
    const remove = slot.querySelector('.slot-remove');
    const err = slot.querySelector('.slot-error');

    input.hidden = isData;
    if (!fromTyping && !isData) input.value = value || '';
    embedded.hidden = !isData;
    embedded.textContent = isData ? `Embedded picture · ${formatSize(approxBytes(v))}` : '';
    remove.hidden = !v;
    err.hidden = true;

    thumb.onload = thumb.onerror = null;
    if (!v) { thumb.hidden = true; thumb.removeAttribute('src'); return; }
    thumb.hidden = false;
    thumb.onerror = () => {
      thumb.hidden = true;
      err.textContent = isData
        ? 'This embedded picture can’t be displayed.'
        : 'Can’t load this yet. Paths are relative to the folder of this HTML file.';
      err.hidden = false;
    };
    thumb.src = v;
  }

  // Under the question of a cloze card: how many cards its gaps make; the answer becomes optional.
  function updateClozeInfo(li, card) {
    const nums = clozeNumbers(card.question);
    const info = li.querySelector('.cloze-info');
    info.hidden = !nums.length;
    info.textContent = nums.length
      ? `[…] Cloze card: ${nums.length === 1 ? '1 gap number makes 1 card' : `${nums.length} gap numbers make ${nums.length} cards`} (${nums.map((n) => `c${n}`).join(', ')}). The answer is optional.`
      : '';
    li.querySelector('.edit-answer').placeholder = nums.length ? 'Extra (optional, shown under the text)' : 'Answer';
  }

  function renderEditor() {
    els.editorList.innerHTML = '';
    editorCards.forEach((card, i) => {
      const li = els.rowTemplate.content.firstElementChild.cloneNode(true);
      li.dataset.index = String(i);
      li.querySelector('.edit-card-num').textContent = `#${i + 1}`;
      const slots = li.querySelector('.img-slots');
      const toggle = li.querySelector('.pic-toggle');
      slots.id = `pics-${i}`;
      toggle.setAttribute('aria-controls', slots.id);
      setPicsOpen(li, picsOpen.has(card));
      markPicture(li, card);
      li.querySelector('.edit-name').value = card.name;
      const q = li.querySelector('.edit-question');
      q.value = card.question;
      li.querySelector('.dup-warning').id = `dup-${i}`;
      q.setAttribute('aria-describedby', `dup-${i}`);
      li.querySelector('.edit-answer').value = card.answer;
      li.querySelector('.gap-btn').setAttribute('aria-label', `Make the selected text of question ${i + 1} a gap`);
      updateClozeInfo(li, card);
      li.querySelector('.delete-btn').setAttribute('aria-label', `Delete card ${i + 1}`);
      li.querySelectorAll('.img-slot').forEach((slot) => updateSlot(slot, card[slot.dataset.slot]));
      li.querySelectorAll('.slot-file').forEach((inp) => {
        const which = inp.closest('.img-slot').dataset.slot === 'image' ? 'picture' : 'answer picture';
        inp.setAttribute('aria-label', `Embed ${which} for card ${i + 1}`);
      });
      els.editorList.append(li);
    });
    updateDuplicates();
    updateEditorCount();
    applyEditorSearch();
  }

  function setPicsOpen(li, open) {
    li.querySelector('.img-slots').hidden = !open;
    li.querySelector('.pic-toggle').setAttribute('aria-expanded', String(open));
  }

  // A dot on the "Picture" button shows that a folded-away card has a picture.
  function markPicture(li, card) {
    const toggle = li.querySelector('.pic-toggle');
    const has = hasPicture(card);
    toggle.classList.toggle('has-pic', has);
    toggle.setAttribute('aria-label', `Pictures for card ${Number(li.dataset.index) + 1}${has ? ' (has a picture)' : ''}`);
  }

  // ---------- Duplicate questions ----------
  // Two questions count as the same when they only differ in case, spacing, Markdown emphasis
  // or the punctuation at the end ("What is a system?" = "what is a  **system**").
  const dupKey = (text) => toText(text)
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[*_`]/g, '')
    .replace(/\s+/g, ' ')
    .replace(/[\s?!.:;,]+$/, '')
    .trim();

  let editorDupCount = 0;   // cards whose question also appears on another card

  // Marks every editor card whose question already exists on another card, with links to
  // the other cards. Only a warning: the set can still be saved and studied.
  function updateDuplicates() {
    const groups = new Map();
    editorCards.forEach((c, i) => {
      const key = dupKey(c.question);
      if (!key) return;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(i);
    });

    editorDupCount = 0;
    [...els.editorList.children].forEach((li, i) => {
      const key = dupKey(editorCards[i]?.question);
      const others = key ? groups.get(key).filter((j) => j !== i) : [];
      const warn = li.querySelector('.dup-warning');
      const sig = others.join(',');
      li.classList.toggle('is-duplicate', others.length > 0);
      if (others.length) editorDupCount++;
      if (warn.dataset.sig === sig) return;   // unchanged: don't rebuild (keeps focus on the links)
      warn.dataset.sig = sig;
      warn.replaceChildren();
      warn.hidden = !others.length;
      if (!others.length) return;
      warn.append(`⚠ Same question as`);
      others.forEach((j, k) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'dup-link';
        b.dataset.target = String(j);
        const name = editorCards[j].name.trim();
        b.textContent = `card ${j + 1}${name ? ` (${name})` : ''}`;
        b.setAttribute('aria-label', `Go to card ${j + 1}, which has the same question`);
        const item = document.createElement('span');   // keeps the comma next to its link
        item.append(b, k < others.length - 1 ? ',' : '');
        warn.append(item);
      });
    });
  }

  function updateEditorCount() {
    const used = editorCards.filter((c) => c.question.trim() || c.answer.trim());
    const n = used.length;
    // Cloze cards make one card per gap number.
    const toStudy = used.reduce((k, c) => k + Math.max(1, clozeNumbers(c.question).length), 0);
    els.editorCount.replaceChildren(`${n} card${n === 1 ? '' : 's'}${toStudy !== n ? ` · ${toStudy} to study` : ''}`);
    if (editorDupCount) {
      const span = document.createElement('span');
      span.className = 'editor-dups';
      span.textContent = ` · ${editorDupCount} with a duplicate question`;
      els.editorCount.append(span);
    }
  }

  // Edit dialog while studying: warns when the edited question matches another card in the set.
  function updateEditDup() {
    const key = dupKey(els.editQuestion.value);
    const base = cards[editingIdx]?.base;
    const other = key ? setCards.findIndex((c, i) => i !== base && dupKey(c.question) === key) : -1;
    els.editDup.hidden = other === -1;
    els.editDup.textContent = other === -1 ? '' : `⚠ Card ${setCards[other].name} already has this question.`;
  }

  function focusField(index, field, scroll = true) {
    const li = els.editorList.children[index];
    const el = li && li.querySelector(`[data-field="${field}"]`);
    if (!el) return;
    if (li.hidden) clearEditorSearch();   // a card the search hides (e.g. a duplicate or an incomplete card)
    el.focus({ preventScroll: true });
    if (scroll) li.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function addCard() {
    els.editorSearch.value = '';          // the new, empty card must be visible
    editorCards.push(blankCard());
    saveDraft();
    renderEditor();
    focusField(editorCards.length - 1, 'question');
  }

  function deleteCard(index) {
    if (hasContent(editorCards[index]) && !confirm(`Delete card ${index + 1}?`)) return;
    editorCards.splice(index, 1);
    if (!editorCards.length) editorCards.push(blankCard());
    saveDraft();
    renderEditor();
    // Next card still shown by the search, else the one before; the search box if none is left.
    const shown = [...els.editorList.children].map((li) => !li.hidden);
    let to = shown.indexOf(true, index);
    if (to === -1) to = shown.lastIndexOf(true);
    if (to === -1) els.editorSearch.focus();
    else focusField(to, 'question', false);
  }

  function clearCards() {
    if (editorCards.some(hasContent) && !confirm('Start a new empty set? Download your current cards first if you want to keep them.')) return;
    editorCards = [blankCard()];
    els.input.value = '';
    forgetCurrentSet();
    saveDraft();
    renderEditor();
    showEditorMessage(els.editorError, '');
    focusField(0, 'question', false);
  }

  // Turns the editor contents into { Questions: [...] } or shows what's missing.
  function buildSet() {
    const out = [];
    const incomplete = [];
    editorCards.forEach((c, i) => {
      if (!hasContent(c)) return;                          // ignore fully empty cards
      if (!isComplete(c)) { incomplete.push(i); return; }
      out.push(toEntry(c, String(out.length + 1)));
    });

    [...els.editorList.children].forEach((li, i) => li.classList.toggle('is-incomplete', incomplete.includes(i)));

    if (incomplete.length) {
      const nums = incomplete.map((i) => i + 1).join(', ');
      showEditorMessage(els.editorError, `Card${incomplete.length > 1 ? 's' : ''} ${nums} need${incomplete.length > 1 ? '' : 's'} both a question and an answer.`);
      focusField(incomplete[0], editorCards[incomplete[0]].question.trim() ? 'answer' : 'question');
      return null;
    }
    if (!out.length) {
      showEditorMessage(els.editorError, 'Add at least one card with a question and an answer.');
      focusField(0, 'question');
      return null;
    }
    showEditorMessage(els.editorError, '');
    return { Questions: out };
  }

  function safeFilename(raw, ext = 'json') {
    let name = (raw || '').trim().replace(/[\\/:*?"<>|]+/g, '-') || 'index-cards';
    if (!new RegExp(`\\.${ext}$`, 'i').test(name)) name += `.${ext}`;
    return name;
  }

  function downloadText(text, filename, type) {
    const blob = new Blob([text], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function downloadSet() {
    const set = buildSet();
    if (!set) return;
    const text = JSON.stringify(set, null, 2);
    const filename = safeFilename(els.filenameInput.value);
    els.filenameInput.value = filename;
    downloadText(text, filename, 'application/json');
    setName = baseName(filename);

    applyEditorSet(text);
    rememberDeck();
    showEditorMessage(els.editorNotice, `Downloaded ${set.Questions.length} card${set.Questions.length === 1 ? '' : 's'} as “${filename}”.`);
  }

  // ---------- Card file with progress ----------
  // "With progress" (export page) and "Download with progress" (card editor) write the set with an optional "progress" list on every card
  // that has any: one entry per card direction and side it was studied in (progress is saved per
  // set and direction, see Card direction), e.g.
  //   "progress": [{ "direction": "forward", "side": "front", "status": "Missed before",
  //                  "rating": "Hard", "ratedAt": "2026-12-12T18:40:00.000Z", "reviews": 6,
  //                  "timesWrong": 3, "lapses": 1, "starred": true }]
  // "reviews" and "timesWrong" count the first rating of a card per round; "missesInARow" (leech
  // count) counts every wrong answer, retries included, so it can be higher than both.
  // Cloze cards add "gap" (the gap number). Opening such a file merges the progress into this
  // browser card by card: the file wins where its rating is newer (or the browser has none),
  // otherwise the browser's progress stays. The "progress" lists are then taken out of the text
  // box, so the box holds the cards and the browser holds the progress, as for any other set.
  const FILE_DIRECTIONS = ['forward', 'reverse', 'both'];
  const GRADE_BY_NAME = Object.fromEntries(Object.entries(GRADES).map(([g, name]) => [name.toLowerCase(), Number(g)]));
  const copyId = (base, rev, gap) => `${base}|${rev ? 1 : 0}|${gap || 0}`;

  function readStore(key, kind, fallback) {
    try {
      const v = JSON.parse(localStorage.getItem(key.replace(':wrong:', kind)) || 'null');
      return v ?? fallback;
    } catch { return fallback; }
  }

  // Progress keys of a parsed set, one per direction; directions that study the same cards
  // (a set of cloze cards only) share a key and are listed once, under the first direction.
  function progressStores(parsed) {
    const seen = new Map();
    FILE_DIRECTIONS.forEach((dir) => {
      const study = studyCardsFor(parsed, dir);
      const key = keyFor(study);
      if (!seen.has(key)) seen.set(key, { key, dirs: [dir], study });
      else seen.get(key).dirs.push(dir);
    });
    return [...seen.values()];
  }

  function loadStore(key) {
    const grades = readStore(key, ':grades:', {});
    const asSet = (v) => new Set(Array.isArray(v) ? v.filter(Number.isInteger) : []);
    return {
      grades: grades && typeof grades === 'object' && !Array.isArray(grades) ? grades : {},
      wrong: asSet(readStore(key, ':wrong:', [])),
      starred: asSet(readStore(key, ':starred:', [])),
      suspended: asSet(readStore(key, ':suspended:', [])),
    };
  }

  function progressEntry(store, i) {
    const v = store.grades[i];
    const g = v && GRADES[v.g] ? v : null;
    const missed = store.wrong.has(i);
    if (!g && !missed && !store.starred.has(i) && !store.suspended.has(i)) return null;
    const e = {};
    if (missed) e.status = 'Missed before';
    else if (g && g.g >= 3) e.status = 'Correct before';
    if (g) {
      e.rating = GRADES[g.g];
      if (Number(g.at)) e.ratedAt = new Date(Number(g.at)).toISOString();
      e.reviews = Number(g.reps) || 0;
      e.timesWrong = againCount(g);
      e.lapses = Number(g.lapses) || 0;
      if (g.leech) e.leech = true;
      if (Number(g.fails)) e.missesInARow = Number(g.fails);
      if (Number(g.cure)) e.rightInARow = Number(g.cure);
    }
    if (store.starred.has(i)) e.starred = true;
    if (store.suspended.has(i)) e.suspended = true;
    return e;
  }

  // The set in `text` as card-file data: a JSON set keeps its layout and extra fields, anything
  // else (CSV, an Anki export) becomes { "Questions": [...] }. Old "progress" lists are dropped.
  function cardFileData(text) {
    const { parsed } = parseCards(text);
    let data = null;
    try { data = JSON.parse(text); } catch { /* not JSON */ }
    const listOf = (d) => (Array.isArray(d) ? d : (d && (d.Questions ?? d.questions)));
    if (Array.isArray(listOf(data))) {
      data = structuredClone(data);
    } else {
      data = { Questions: parsed.map((c, i) => toEntry(c, String(i + 1))) };
      parsed.forEach((c, i) => { c.src = i; });
    }
    const list = listOf(data);
    list.forEach((item) => { if (item && typeof item === 'object') delete item.progress; });
    return { data, list, parsed };
  }

  // Adds the saved progress to the entries of `list`; returns how many cards got some.
  function addProgress(list, parsed) {
    const byBase = new Map();
    progressStores(parsed).forEach(({ key, dirs, study }) => {
      const store = loadStore(key);
      study.forEach((c, i) => {
        const e = progressEntry(store, i);
        if (!e) return;
        const where = { direction: dirs[0], side: c.rev ? 'back' : 'front' };
        if (c.cloze) where.gap = c.cloze;
        if (!byBase.has(c.base)) byBase.set(c.base, []);
        byBase.get(c.base).push({ ...where, ...e });
      });
    });
    let n = 0;
    byBase.forEach((entries, b) => {
      const item = list[parsed[b].src];
      if (item && typeof item === 'object') { item.progress = entries; n++; }
    });
    return n;
  }

  // Writes the set in the text box as a .json file, with or without progress.
  function cardFileText(text, withProgress) {
    const { data, list, parsed } = cardFileData(text);
    const studied = withProgress ? addProgress(list, parsed) : 0;
    return { text: JSON.stringify(data, null, 2), cards: parsed.length, studied };
  }

  function progressMessage(filename, cardsN, studied, withProgress) {
    const msg = `Downloaded ${cardsN} card${cardsN === 1 ? '' : 's'} as “${filename}”`;
    if (!withProgress) return `${msg}.`;
    if (!studied) return `${msg}. No progress is saved in this browser for this set yet, so the file has the cards only.`;
    return `${msg}, with progress for ${studied} card${studied === 1 ? '' : 's'}.`;
  }

  // Export page: "Cards only" / "With progress"
  function exportCardFile(withProgress) {
    let out;
    try { out = cardFileText(els.input.value, withProgress); } catch (e) { showEditorMessage(els.jsonNote, e.message.split('\n')[0]); return; }
    const filename = safeFilename((setName || 'index-cards') + (withProgress ? '-progress' : ''));
    downloadText(out.text, filename, 'application/json');
    showEditorMessage(els.jsonNote, progressMessage(filename, out.cards, out.studied, withProgress));
  }

  // Card editor: "Download with progress"
  function downloadSetWithProgress() {
    const set = buildSet();
    if (!set) return;
    applyEditorSet(JSON.stringify(set, null, 2));
    updateInputStatus();
    const out = cardFileText(els.input.value, true);
    const filename = safeFilename(baseName(safeFilename(els.filenameInput.value)) + '-progress');
    downloadText(out.text, filename, 'application/json');
    showEditorMessage(els.editorNotice, progressMessage(filename, out.cards, out.studied, true));
  }

  // Merges the "progress" lists of the set in `text` into this browser.
  // Returns null when the text has none, else { cards: cards whose progress changed, text without the lists }.
  function restoreProgress(text) {
    if (!text.includes('"progress"')) return null;
    let data;
    try { data = JSON.parse(text); } catch { return null; }
    const list = Array.isArray(data) ? data : (data && (data.Questions ?? data.questions));
    if (!Array.isArray(list) || !list.some((item) => item && Array.isArray(item.progress))) return null;
    let parsed;
    try { ({ parsed } = parseCards(text)); } catch { return null; }

    const baseOfSrc = new Map(parsed.map((c, b) => [c.src, b]));
    const changed = new Set();
    progressStores(parsed).forEach(({ key, dirs, study }) => {
      const index = new Map(study.map((c, i) => [copyId(c.base, c.rev, c.cloze), i]));
      const store = loadStore(key);
      const sig = (i) => JSON.stringify([store.grades[i] ?? null, store.wrong.has(i), store.starred.has(i), store.suspended.has(i)]);
      let dirty = false;
      list.forEach((item, src) => {
        const b = baseOfSrc.get(src);
        if (b === undefined || !item || !Array.isArray(item.progress)) return;
        item.progress.forEach((p) => {
          if (!p || typeof p !== 'object' || !dirs.includes(p.direction ?? 'forward')) return;
          const i = index.get(copyId(b, p.side === 'back', Number(p.gap) || 0));
          if (i === undefined) return;
          const local = store.grades[i];
          const hasLocal = !!local || store.wrong.has(i) || store.starred.has(i) || store.suspended.has(i);
          const localAt = local ? Number(local.at) || 0 : (hasLocal ? 0 : -1);
          const fileAt = Date.parse(p.ratedAt) || 0;
          if (fileAt <= localAt) return;   // this browser's progress is as new or newer
          const before = sig(i);
          const g = GRADE_BY_NAME[String(p.rating ?? '').toLowerCase()];
          if (g) {
            const v = { g, at: fileAt || Date.now(), reps: Math.max(0, Number(p.reviews) || 0), lapses: Math.max(0, Number(p.lapses) || 0), again: Math.max(0, Number(p.timesWrong) || 0) };
            if (p.leech) v.leech = true;
            if (Number(p.missesInARow) > 0) v.fails = Number(p.missesInARow);
            if (Number(p.rightInARow) > 0) v.cure = Number(p.rightInARow);
            store.grades[i] = v;
          }
          const toggle = (set, on) => (on ? set.add(i) : set.delete(i));
          toggle(store.wrong, p.status === 'Missed before');
          toggle(store.starred, !!p.starred);
          toggle(store.suspended, !!p.suspended);
          if (sig(i) !== before) { dirty = true; changed.add(b); }
        });
      });
      if (!dirty) return;
      try {
        localStorage.setItem(key.replace(':wrong:', ':grades:'), JSON.stringify(store.grades));
        localStorage.setItem(key, JSON.stringify([...store.wrong]));
        [[':starred:', store.starred], [':suspended:', store.suspended]].forEach(([kind, set]) => {
          if (set.size) localStorage.setItem(key.replace(':wrong:', kind), JSON.stringify([...set]));
          else localStorage.removeItem(key.replace(':wrong:', kind));
        });
      } catch { /* storage unavailable: nothing restored */ }
    });

    list.forEach((item) => { if (item && typeof item === 'object') delete item.progress; });
    return { cards: changed.size, text: JSON.stringify(data, null, 2) };
  }

  // Called whenever a set lands in the text box: restores the progress in it and returns a note
  // for the status line ('' when the set has no progress).
  function absorbProgress() {
    const r = restoreProgress(els.input.value);
    if (!r) return '';
    els.input.value = r.text;
    return r.cards
      ? `Progress for ${r.cards} card${r.cards === 1 ? '' : 's'} restored from the file.`
      : 'The progress in the file is not newer than the one saved here, so it was kept as it is.';
  }

  // ---------- Carrying progress over to an edited set ----------
  // Progress is saved under a key made from all questions and answers (see keyFor), so changing
  // one card in the card editor would start the whole set from zero. When the editor writes a
  // set back into the text box, the progress of every card that is still there is copied to the
  // new set, for every card direction: wrong cards, ratings, stars, suspended and buried cards,
  // quick-session history, and the set's exam history. A card is "still there" when it came
  // from the set in the text box (its origin), else when a card with the same question and
  // answer, or failing that the same question or the same answer, was in the old set. New cards
  // start fresh; the progress of deleted cards stays under the old set's key, so the unedited
  // file still finds its progress if it is opened again.
  const normCard = (t) => String(t || '').replace(/\s+/g, ' ').trim().toLowerCase();

  // new card index → old card index
  function matchCards(oldSet, newSet, origins) {
    const pairs = new Map();
    const usedOld = new Set();
    (origins || []).forEach((o, b) => {
      if (b < newSet.length && Number.isInteger(o) && o >= 0 && o < oldSet.length && !usedOld.has(o)) {
        pairs.set(b, o);
        usedOld.add(o);
      }
    });
    // Content passes; a text only counts when it is unique among the cards still unmatched.
    [(c) => normCard(c.question) + '\u0000' + normCard(c.answer), (c) => normCard(c.question), (c) => normCard(c.answer)].forEach((keyOf) => {
      const groups = (set, taken) => {
        const m = new Map();
        set.forEach((c, i) => {
          if (taken(i)) return;
          const k = keyOf(c);
          if (!k || k === '\u0000') return;
          m.set(k, m.has(k) ? -1 : i);   // -1: more than one card with this text
        });
        return m;
      };
      const olds = groups(oldSet, (i) => usedOld.has(i));
      groups(newSet, (b) => pairs.has(b)).forEach((b, k) => {
        const o = olds.get(k);
        if (b >= 0 && o !== undefined && o >= 0) { pairs.set(b, o); usedOld.add(o); }
      });
    });
    return pairs;
  }

  function carryProgress(oldText, newText, origins = null) {
    if (!oldText.trim() || !newText.trim()) return;
    let oldSet, newSet;
    try {
      oldSet = parseCards(oldText).parsed;
      newSet = parseCards(newText).parsed;
    } catch { return; }
    const pairs = matchCards(oldSet, newSet, origins);
    if (!pairs.size) return;

    const KINDS = [':wrong:', ':grades:', ':starred:', ':suspended:', ':buried:', ':covered:', ':quick:', ':exams:'];
    FILE_DIRECTIONS.forEach((dir) => {
      const oldStudy = studyCardsFor(oldSet, dir);
      const newStudy = studyCardsFor(newSet, dir);
      const oldKey = keyFor(oldStudy);
      const newKey = keyFor(newStudy);
      if (oldKey === newKey) return;
      const k = (key, kind) => key.replace(':wrong:', kind);
      let any = false;
      try { any = KINDS.some((kind) => localStorage.getItem(k(oldKey, kind)) !== null); } catch { return; }
      if (!any) return;

      const oldIndex = new Map(oldStudy.map((c, i) => [copyId(c.base, c.rev, c.cloze), i]));
      const map = new Map();   // new study index → old study index
      newStudy.forEach((c, i) => {
        const ob = pairs.get(c.base);
        if (ob === undefined) return;
        const oi = oldIndex.get(copyId(ob, c.rev, c.cloze));
        if (oi !== undefined) map.set(i, oi);
      });

      // Per card: the old set's value for a carried card, else what the new key already had.
      const pick = (oldHas, newHas) => newStudy.map((_, i) => i).filter((i) => (map.has(i) ? oldHas(map.get(i)) : newHas(i)));
      const asSet = (v) => new Set(Array.isArray(v) ? v : []);
      const write = (kind, value, empty) => {
        if (empty) localStorage.removeItem(k(newKey, kind));
        else localStorage.setItem(k(newKey, kind), JSON.stringify(value));
      };
      const perCard = (oldObj, newObj) => {
        const out = {};
        newStudy.forEach((_, i) => {
          const v = map.has(i) ? oldObj[map.get(i)] : newObj[i];
          if (v !== undefined) out[i] = v;
        });
        return out;
      };
      const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
      try {
        [':wrong:', ':starred:', ':suspended:', ':covered:'].forEach((kind) => {
          const o = asSet(readStore(oldKey, kind, []));
          const n = asSet(readStore(newKey, kind, []));
          const list = pick((j) => o.has(j), (i) => n.has(i));
          write(kind, list, !list.length && kind !== ':wrong:');
        });
        const grades = perCard(obj(readStore(oldKey, ':grades:', {})), obj(readStore(newKey, ':grades:', {})));
        write(':grades:', grades, false);

        const ob = obj(readStore(oldKey, ':buried:', null));
        const nb = obj(readStore(newKey, ':buried:', null));
        const bo = asSet(ob.cards);
        const bn = asSet(nb.cards);
        const buriedList = pick((j) => bo.has(j), (i) => bn.has(i));
        write(':buried:', { day: ob.day || nb.day, cards: buriedList }, !buriedList.length);

        const oq = obj(readStore(oldKey, ':quick:', null));
        const nq = obj(readStore(newKey, ':quick:', null));
        if (Number.isInteger(oq.n) || Number.isInteger(nq.n)) {
          write(':quick:', { n: Math.max(Number(oq.n) || 0, Number(nq.n) || 0), last: perCard(obj(oq.last), obj(nq.last)) }, false);
        }

        if (localStorage.getItem(k(newKey, ':exams:')) === null) {
          const exams = localStorage.getItem(k(oldKey, ':exams:'));
          if (exams !== null) localStorage.setItem(k(newKey, ':exams:'), exams);
        }
      } catch { /* storage full or unavailable: the edited set starts fresh */ }
    });
  }

  // Writes the editor's set into the text box, carrying the progress over (see above). The
  // cards that went into it now come from the new set, so their origins point there.
  function applyEditorSet(text) {
    const done = editorCards.filter(isComplete);
    carryProgress(els.input.value, text, done.map((c) => c.origin));
    els.input.value = text;
    editorCards.forEach((c) => { delete c.origin; });
    done.forEach((c, b) => { c.origin = b; });
  }

  function studyFromEditor() {
    const set = buildSet();
    if (!set) return;
    applyEditorSet(JSON.stringify(set, null, 2));
    loadCards();
  }

  function leaveEditor() {
    // Copy finished cards back into the text box (silently; incomplete work stays in the draft).
    const complete = editorCards.every((c) => isComplete(c) || !hasContent(c));
    const cardsToCopy = editorCards.filter(isComplete);
    if (complete && cardsToCopy.length) {
      applyEditorSet(JSON.stringify({
        Questions: cardsToCopy.map((c, i) => toEntry(c, String(i + 1))),
      }, null, 2));
    }
    backToSetup();
  }

  // ---------- Export: Anki file + print layout ----------
  let exportCards = [];

  function openExport() {
    let parsed;
    try {
      parsed = parseCards(els.input.value).parsed;
    } catch (e) {
      showView('setup');
      showError(e.message);
      els.input.focus();
      return;
    }
    exportCards = parsed;
    const n = parsed.length;
    els.exportCount.textContent = `${n} card${n === 1 ? '' : 's'}`;
    els.ankiDeck.value = setName || 'Index Cards';
    showEditorMessage(els.ankiNote, '');
    showEditorMessage(els.jsonNote, '');
    showView('export');
    buildPrintPreview();
    els.exportBackBtn.focus();
  }

  function exportFromEditor() {
    const set = buildSet();
    if (!set) return;
    applyEditorSet(JSON.stringify(set, null, 2));
    if (!setName) setName = baseName(safeFilename(els.filenameInput.value));
    openExport();
  }

  // --- Anki ---
  // One card field: Markdown → HTML on one line; formulas in Anki's MathJax syntax.
  function ankiField(text) {
    let html = null;
    if (mdReady) {
      try { html = toHtml(text, { mathMode: 'anki' }); } catch { /* plain fallback below */ }
    }
    if (html === null) {
      html = escapeHtml(text).replace(MATH_RE, (all, keep, d1, d2, i1, i2) => {
        if (keep) return keep;
        const display = d1 !== undefined || d2 !== undefined;
        const tex = (d1 ?? d2 ?? i1 ?? i2).trim();
        return display ? `\\[${tex}\\]` : `\\(${tex}\\)`;
      });
    }
    return html
      .replace(/<pre>[\s\S]*?<\/pre>/g, (block) => block.replace(/\n/g, '<br>'))   // keep code line breaks
      .replace(/\r?\n/g, html.includes('<') ? '' : '<br>')
      .replace(/\t/g, ' ')
      .trim();
  }

  function downloadAnki() {
    const deck = (els.ankiDeck.value.trim() || 'Index Cards').replace(/[\t\r\n]+/g, ' ');
    const quote = (s) => `"${s.replace(/"/g, '""')}"`;
    let mediaRefs = 0;
    const img = (src) => {
      if (!src) return '';
      let s = src;
      if (!/^(data:|https?:)/i.test(s)) { s = s.split(/[\\/]/).pop(); mediaRefs++; }   // Anki looks in its media folder
      return `<img src="${escapeHtml(s)}" alt=""><br>`;
    };

    // Cloze cards become notes of Anki's "Cloze" type (fields Text and Back Extra); then each row
    // names its note type in a first column. Without cloze cards the file stays all Basic.
    const withCloze = exportCards.some((c) => hasCloze(c.question));
    const lines = withCloze ? [
      '#separator:tab',
      '#html:true',
      '#notetype column:1',
      `#deck:${deck}`,
      '#columns:Note type\tFront / Text\tBack / Back Extra\tTags',
      '#tags column:4',
    ] : [
      '#separator:tab',
      '#html:true',
      '#notetype:Basic',
      `#deck:${deck}`,
      '#columns:Front\tBack\tTags',
      '#tags column:3',
    ];
    exportCards.forEach((c) => {
      const cloze = hasCloze(c.question);
      const front = img(c.image) + ankiField(c.question);
      // A cloze note shows the Text on both sides, so its picture is only added once.
      const back = (cloze ? img(c.answerImage && c.answerImage !== c.image ? c.answerImage : '') : img(c.answerImage || c.image))
        + (c.answer ? ankiField(c.answer) : '');
      const tag = c.name.trim().replace(/\s+/g, '_');
      const row = [front, back, tag];
      if (withCloze) row.unshift(cloze ? 'Cloze' : 'Basic');
      lines.push(row.map(quote).join('\t'));
    });

    const filename = safeFilename(deck.replace(/::/g, ' - '), 'txt');
    downloadText(lines.join('\n') + '\n', filename, 'text/plain;charset=utf-8');

    let msg = `✓ Downloaded ${exportCards.length} card${exportCards.length === 1 ? '' : 's'} as “${filename}”. In Anki: File → Import… → choose the file → Import.`;
    if (mediaRefs) msg += ` ${mediaRefs} picture${mediaRefs === 1 ? ' uses a file path' : 's use file paths'}: copy those files into Anki’s media folder (Tools → Check Media → View Files).`;
    if (!mdReady) msg += ' Formatting library not loaded (offline?), so the text was exported without formatting.';
    showEditorMessage(els.ankiNote, msg);
  }

  // --- Print layout ---
  // Sizes in mm on an A4 portrait page (210 × 297). fs/fsBack = starting font size in pt.
  const PRINT_SIZES = {
    small:  { cols: 2, rows: 5, w: 90,  h: 55,  fs: 10, fsBack: 8.5 },
    medium: { cols: 2, rows: 4, w: 99,  h: 70,  fs: 12, fsBack: 9.5 },
    large:  { cols: 1, rows: 2, w: 148, h: 105, fs: 15, fsBack: 11.5 },
  };
  const MM_TO_PX = 96 / 25.4;
  let previewToken = 0;

  function makePrintFace(card, side, size) {
    const cell = document.createElement('div');
    cell.className = `pcard is-${side}`;
    if (!card) return cell;                          // empty slot on the last page

    if (els.printNames.checked && card.name) {
      const name = document.createElement('div');
      name.className = 'pcard-name';
      name.textContent = card.name;
      cell.append(name);
    }
    const body = document.createElement('div');
    body.className = 'pcard-body';
    const inner = document.createElement('div');
    inner.className = 'pcard-inner';

    const src = side === 'front' ? card.image : (card.answerImage || card.image);
    if (src) {
      const img = document.createElement('img');
      img.className = 'pcard-img';
      img.alt = '';
      img.style.maxHeight = `${size.h * 0.45}mm`;
      img.onerror = () => img.remove();
      img.src = src;
      inner.append(img);
    }

    const text = document.createElement('div');
    text.className = 'card-text';
    text.style.fontSize = `${side === 'front' ? size.fs : size.fsBack}pt`;
    setText(text, side === 'front' ? card.question : card.answer);
    inner.append(text);

    body.append(inner);
    cell.append(body);
    return cell;
  }

  function makeSheet(label, size) {
    const sheet = document.createElement('div');
    sheet.className = 'sheet' + (els.printCutlines.checked ? '' : ' no-cut');
    const lab = document.createElement('div');
    lab.className = 'sheet-label';
    lab.textContent = label;
    const grid = document.createElement('div');
    grid.className = 'sheet-grid';
    grid.style.gridTemplateColumns = `repeat(${size.cols}, ${size.w}mm)`;
    grid.style.gridTemplateRows = `repeat(${size.rows}, ${size.h}mm)`;
    sheet.append(lab, grid);
    return { sheet, grid };
  }

  // Shrinks the text of one card face until it fits (down to 6 pt). Returns false if it still doesn't.
  function fitFace(cell) {
    const body = cell.querySelector('.pcard-body');
    const text = cell.querySelector('.card-text');
    if (!body || !text) return true;
    let size = parseFloat(text.style.fontSize);
    while (body.scrollHeight > body.clientHeight + 1 && size > 6) {
      size = Math.max(6, size - 0.5);
      text.style.fontSize = `${size}pt`;
    }
    const img = cell.querySelector('.pcard-img');
    if (img && body.scrollHeight > body.clientHeight + 1) img.style.maxHeight = `${parseFloat(img.style.maxHeight) * 0.5}mm`;
    return body.scrollHeight <= body.clientHeight + 1;
  }

  function zoomSheets() {
    const available = els.sheets.clientWidth;
    if (!available) return;
    els.sheetsInner.style.zoom = String(Math.min(1, available / (210 * MM_TO_PX + 8)));
  }

  async function buildPrintPreview() {
    const token = ++previewToken;
    const size = PRINT_SIZES[els.printSize.value] || PRINT_SIZES.medium;
    const flipShort = els.printFlip.value === 'short';
    els.printStatus.textContent = 'Preparing the print preview…';

    if (exportCards.some((c) => hasMath(c.question) || hasMath(c.answer))) await ensureKatex();
    if (token !== previewToken) return;

    els.sheetsInner.style.zoom = '1';
    els.sheetsInner.innerHTML = '';
    const per = size.cols * size.rows;
    // Cloze cards are printed once per gap number, like they are studied.
    const printCards = exportCards.flatMap((c, b) => (hasCloze(c.question) ? clozeCopies(c, b) : [c]));
    const pages = Math.ceil(printCards.length / per);

    for (let p = 0; p < pages; p++) {
      const chunk = printCards.slice(p * per, (p + 1) * per);
      const front = makeSheet(`Page ${p * 2 + 1} · questions`, size);
      const back = makeSheet(`Page ${p * 2 + 2} · answers`, size);
      for (let k = 0; k < per; k++) {
        front.grid.append(makePrintFace(chunk[k], 'front', size));

        // Which card's answer goes in back-page slot k? The back is the front seen from behind:
        // flipping on the long edge mirrors the columns, on the short edge the rows.
        const r = Math.floor(k / size.cols);
        const c = k % size.cols;
        const src = flipShort ? (size.rows - 1 - r) * size.cols + c : r * size.cols + (size.cols - 1 - c);
        back.grid.append(makePrintFace(chunk[src], 'back', size));
      }
      els.sheetsInner.append(front.sheet, back.sheet);
    }

    // Wait for pictures so the text can be fitted around them.
    await Promise.all([...els.sheetsInner.querySelectorAll('img')].map((img) => (img.decode ? img.decode().catch(() => {}) : null)));
    if (token !== previewToken) return;

    let tooLong = 0;
    els.sheetsInner.querySelectorAll('.pcard').forEach((cell) => {
      const fits = fitFace(cell);
      cell.classList.toggle('is-overflow', !fits);
      if (!fits) tooLong++;
    });
    zoomSheets();

    let msg = `${pages * 2} page${pages * 2 === 1 ? '' : 's'} = ${pages} sheet${pages === 1 ? '' : 's'} of paper printed on both sides. Long texts are made smaller to fit.`;
    if (tooLong) msg += ` ⚠ ${tooLong} card side${tooLong === 1 ? ' is' : 's are'} still too long and will be cut off (red frame): choose a larger card size.`;
    els.printStatus.textContent = msg;
  }
