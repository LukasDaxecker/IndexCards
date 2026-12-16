// Index Cards – js/events.js
// Editing the card on screen, event handlers, backups, the help page and
// start-up. Loads last: its top-level code runs once every other file is in place.
//
// The app is split into plain scripts that index.html loads in order (core, sets,
// editor, study, events). They share their top-level names, so no build step is
// needed and the app still runs when index.html is opened as a local file.
// Code is indented as if inside a block, as it was in the single-file version.
'use strict';

  // ---------- Edit the card on screen (E) ----------
  // Fixes a typo without leaving the session. The change is written into the set in the text
  // box (so it is there for the editor, export and the next start) and into the editor draft,
  // and the saved progress moves along with it, because progress is stored under a key made
  // from all questions and answers.
  let editingIdx = null;     // card index (in `cards`) being edited, or null

  // The dialog always edits the card of the set (question and answer the right way round),
  // also when a reversed copy of it is on screen.
  const editingCard = () => (cards[editingIdx] ? setCards[cards[editingIdx].base] : null);
  const canEdit = () => !exam && !els.studyView.hidden && !els.studyMain.hidden && deck.length > 0;
  const editFormValues = () => ({
    name: els.editName.value.trim(),
    question: els.editQuestion.value.trim(),
    answer: els.editAnswer.value.trim(),
  });
  const editIsDirty = () => {
    const card = editingCard();
    const v = editFormValues();
    return Boolean(card) && (v.name !== card.name || v.question !== card.question || v.answer !== card.answer);
  };

  function openCardEdit() {
    if (!canEdit() || els.editDialog.open) return;
    editingIdx = deck[pos];
    const card = editingCard();
    if (!card) return;
    els.editDialogName.textContent = card.name;
    els.editName.value = card.name;
    els.editQuestion.value = card.question;
    els.editAnswer.value = card.answer;
    // A cloze card's answer is extra text under the filled-in gaps, and may stay empty.
    els.editAnswerLabel.textContent = hasCloze(card.question) ? 'Extra (optional, shown under the text)' : 'Answer';
    showEditorMessage(els.editError, '');
    updateEditDup();
    timerPause();
    els.editDialog.showModal();
    // Start in the field on screen: the back once the card is flipped, otherwise the front
    // (on a reversed card the front is the answer).
    const field = (flipped !== cards[editingIdx].rev) ? els.editAnswer : els.editQuestion;
    field.focus();
    field.setSelectionRange(field.value.length, field.value.length);
  }

  function closeCardEdit() {
    if (els.editDialog.open) els.editDialog.close();
  }

  function cancelCardEdit() {
    if (editIsDirty() && !confirm('Discard your changes to this card?')) return;
    closeCardEdit();
  }

  function saveCardEdit() {
    const card = editingCard();
    if (!card) { closeCardEdit(); return; }
    const base = cards[editingIdx].base;
    const v = editFormValues();
    if (!v.question || (!v.answer && !hasCloze(v.question))) {
      showEditorMessage(els.editError, 'A card needs both a question and an answer.');
      (v.question ? els.editAnswer : els.editQuestion).focus();
      return;
    }
    // Each gap number of a cloze card is a card of its own, and progress is saved per card, so
    // the gaps can only be renumbered, added or removed in the card editor.
    if (clozeNumbers(v.question).join() !== clozeNumbers(card.question).join()) {
      showEditorMessage(els.editError, 'Adding, removing or renumbering {{c1::…}} gaps changes how many cards this one makes, so it can’t be done during a round. Change the text inside the gaps here, or use ✎ Create or edit cards for the gaps themselves.');
      els.editQuestion.focus();
      return;
    }
    if (!editIsDirty()) { closeCardEdit(); return; }

    const old = { name: card.name, question: card.question, answer: card.answer };
    const oldKey = storageKey;
    const oldText = els.input.value;
    card.name = v.name || String(card.src + 1);   // same fallback as when the set is loaded
    card.question = v.question;
    card.answer = v.answer;

    writeCardToSet(card, old);
    writeCardToDraft(card, old);

    // Refresh the studied copies of this card (both of them when studying both directions).
    // Multiple choice: the answer may now read like another card's (or no longer does).
    cards.forEach((c, i) => {
      if (c.base !== base) return;
      cards[i] = studyCopy(card, base, c.rev, c.cloze || 0);
      answerKeys[i] = answerKey(cards[i]);
    });
    // Same cards in the same order: every card keeps its progress, in every card direction.
    carryProgress(oldText, els.input.value, setCards.map((_, b) => b));
    moveProgress(oldKey);
    const wasMc = isMc();
    mcSize = optionCount();
    if (hasMath(card.question) || hasMath(card.answer)) ensureKatex();

    closeCardEdit();
    if (wasMc !== isMc()) { render(); return; }

    // Redraw in place: the card stays on the side it was on.
    paintCardText();
    paintChoiceTexts();
    els.nameFront.textContent = card.name;
    els.nameBack.textContent = card.name;
    updateHintBtn();
    updateSubbar();
  }

  // Writes the edit into the set in the text box. A JSON set is changed in place, so other
  // entries, extra fields and the original layout of the list stay as they are; anything else
  // (pasted CSV or an Anki export) is replaced by the cards as JSON.
  function writeCardToSet(card, old) {
    let data = null;
    try { data = JSON.parse(els.input.value); } catch { /* not JSON */ }
    const list = Array.isArray(data) ? data : (data && (data.Questions ?? data.questions));
    const item = Array.isArray(list) ? list[card.src] : null;
    if (item && typeof item === 'object' && toText(item.question) === old.question && toText(item.answer) === old.answer) {
      item.question = card.question;
      if (card.answer || 'answer' in item) item.answer = card.answer;   // a cloze card may have none
      if (card.name !== old.name) {
        if (card.name === String(card.src + 1) && !els.editName.value.trim()) delete item.name;
        else item.name = card.name;
      }
      els.input.value = JSON.stringify(data, null, 2);
    } else {
      els.input.value = JSON.stringify({ Questions: setCards.map((c, i) => toEntry(c, String(i + 1))) }, null, 2);
      setCards.forEach((c, i) => { c.src = i; });
      cards.forEach((c) => { c.src = c.base; });
    }
    updateInputStatus();
    if (libraryId) rememberDeck();   // keep the edited set under Recent sets
  }

  // Updates the same card in the editor draft, if the draft holds it. A draft of a different
  // set is left alone (the editor opens the set from the text box anyway).
  function writeCardToDraft(card, old) {
    let draft;
    try { draft = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null'); } catch { return; }
    if (!Array.isArray(draft)) return;
    const i = draft.findIndex((c) => c && toText(c.question) === old.question && toText(c.answer) === old.answer);
    if (i === -1) return;
    draft[i] = { ...draft[i], question: card.question, answer: card.answer };
    if (card.name !== old.name) draft[i].name = els.editName.value.trim();
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify(draft)); } catch { /* storage full: the set in the text box still has the change */ }
  }

  // The progress key depends on the card texts: copy wrong cards, quick-session coverage and
  // history over to the new key, so an edited set keeps its progress. (Copied, not moved, so the
  // unedited file still finds its progress if it is opened again.)
  function moveProgress(oldKey) {
    storageKey = progressKey();
    if (storageKey === oldKey) return;
    try {
      [':wrong:', ':covered:', ':quick:', ':suspended:', ':buried:', ':exams:', ':grades:', ':starred:'].forEach((kind) => {
        const value = localStorage.getItem(oldKey.replace(':wrong:', kind));
        if (value !== null) localStorage.setItem(storageKey.replace(':wrong:', kind), value);
      });
    } catch { /* storage unavailable: the progress in memory still applies to this session */ }
    saveWrong();
  }

  // ---------- Events ----------
  els.editCardBtn.addEventListener('click', openCardEdit);
  els.editCancelBtn.addEventListener('click', cancelCardEdit);
  els.editForm.addEventListener('submit', (e) => { e.preventDefault(); saveCardEdit(); });
  els.editForm.addEventListener('input', (e) => {
    showEditorMessage(els.editError, '');
    if (e.target === els.editQuestion) updateEditDup();
  });
  els.editForm.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); saveCardEdit(); }
  });
  els.editDialog.addEventListener('cancel', (e) => {   // Esc
    e.preventDefault();
    cancelCardEdit();
  });
  els.editDialog.addEventListener('close', () => {
    editingIdx = null;
    timerResume();
    if (canEdit()) focusCard();
  });

  // Hide events
  els.hideCardBtn.addEventListener('click', openHideDialog);
  els.hideDialog.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (k === 'b' || k === 's') {
      e.preventDefault();
      e.stopPropagation();   // the key must not also reach the card (B picks option B in multiple choice)
      els.hideDialog.close(k === 'b' ? 'bury' : 'suspend');
    }
  });
  els.hideDialog.addEventListener('close', () => {
    timerResume();
    const how = els.hideDialog.returnValue;
    if (how === 'bury' || how === 'suspend') hideCard(how);
    else if (canHide()) focusCard();
  });
  els.hiddenBtn.addEventListener('click', openHiddenDialog);
  els.hiddenList.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-unhide]');
    if (btn) unhide([Number(btn.dataset.unhide)]);
  });
  els.unhideAllBtn.addEventListener('click', () => unhide(cards.map((_, i) => i).filter(isHidden)));
  els.hiddenDialog.addEventListener('close', () => {
    timerResume();
    if (!els.hiddenBtn.hidden) els.hiddenBtn.focus();
    else if (!els.summary.hidden) els.summaryTitle.focus();
    else if (canHide()) focusCard();
  });

  els.loadBtn.addEventListener('click', () => loadCards());
  els.setupMcBtn.addEventListener('click', () => loadCards('mc'));
  els.mcBtn.addEventListener('click', toggleAnswerStyle);
  els.typeBtn.addEventListener('click', toggleTyping);
  els.setupTypeCheck.addEventListener('change', () => setTyping(els.setupTypeCheck.checked));
  els.typeBox.addEventListener('submit', (e) => { e.preventDefault(); checkTyped(); });
  els.typeInput.addEventListener('input', () => {
    if (recognizer) stopDictation();   // typing takes over (filling the box from speech fires no input event)
    if (typingActive()) typedAnswers.set(typedKey(), els.typeInput.value);
  });
  els.micBtn.addEventListener('click', toggleDictation);
  els.typeInput.addEventListener('keydown', (e) => {
    if (e.altKey && e.code === 'KeyM' && !e.ctrlKey && !e.metaKey && dictationMode !== 'off') { e.preventDefault(); toggleDictation(); return; }
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); checkTyped(); }
    else if (e.key === 'Escape') { e.preventDefault(); els.card.focus(); }   // back to the card's shortcuts
  });
  els.setupQuickBtn.addEventListener('click', () => loadCards('flip', true));
  // Browse all cards
  els.setupBrowseBtn.addEventListener('click', () => openBrowse('setup'));
  els.browseBtn.addEventListener('click', () => openBrowse('study'));
  els.browseBackBtn.addEventListener('click', () => closeBrowse());
  els.browseFilter.addEventListener('input', applyBrowseFilter);
  els.browseFilter.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && els.browseFilter.value) { e.preventDefault(); els.browseFilter.value = ''; applyBrowseFilter(); }
  });
  els.browseFilterClear.addEventListener('click', () => { els.browseFilter.value = ''; applyBrowseFilter(); els.browseFilter.focus(); });
  els.browseAnswersBtn.addEventListener('click', () => setBrowseAnswers(!browseAnswers));
  els.browseList.addEventListener('click', (e) => {
    const star = e.target.closest('.browse-star');
    if (star) { toggleBrowseStar(star); return; }
    const pic = e.target.closest('.browse-pic');
    if (pic) { openLightbox(pic.querySelector('img')); return; }
    const go = e.target.closest('.browse-go');
    if (!go) return;
    closeBrowse(Number(go.dataset.pos));
  });
  // In the list: Esc goes back (after clearing the filter), "/" jumps to the filter, A shows or folds the answers.
  document.addEventListener('keydown', (e) => {
    if (els.browseView.hidden || els.lightbox.open) return;
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape') { e.preventDefault(); closeBrowse(); return; }
    const tag = e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (e.key === '/') { e.preventDefault(); els.browseFilter.focus(); els.browseFilter.select(); }
    else if (e.key === 'a' || e.key === 'A') { e.preventDefault(); setBrowseAnswers(!browseAnswers); }
  });
  els.setupKnownBtn.addEventListener('click', () => loadCards('flip', false, 'known'));
  els.choiceList.addEventListener('click', (e) => {
    const btn = e.target.closest('.choice');
    if (btn) pick(Number(btn.dataset.k));
  });
  els.backBtn.addEventListener('click', backToSetup);
  els.focusBtn.addEventListener('click', toggleFocus);
  els.focusExitBtn.addEventListener('click', () => { exitFocus(); focusCard(); });
  els.shuffleBtn.addEventListener('click', toggleShuffle);
  els.nextBtn.addEventListener('click', next);
  els.prevBtn.addEventListener('click', prev);
  els.hintBtn.addEventListener('click', () => {
    showHint();
    if (els.hintBtn.disabled) focusCard(); // keep keyboard users on the card
  });
  els.undoBtn.addEventListener('click', undo);
  els.summaryUndoBtn.addEventListener('click', undo);
  els.wrongBtn.addEventListener('click', () => rate(false));
  els.rightBtn.addEventListener('click', () => rate(true));
  els.gradeBtns.forEach((b) => b.addEventListener('click', () => rate(Number(b.dataset.grade))));
  els.reviewBtn.addEventListener('click', () => {
    if (exam) { endExamEarly(); return; }
    startRound(mode === 'review' || mode === 'starred' || mode === 'known' ? 'all' : 'review');
  });
  els.summaryReviewBtn.addEventListener('click', () => startRound('review'));
  els.summaryRestartBtn.addEventListener('click', () => startRound('all'));
  els.summaryNextChapterBtn.addEventListener('click', studyNextChapter);
  els.weakestStudyBtn.addEventListener('click', studyWeakest);
  els.starBtn.addEventListener('click', toggleStar);
  els.starredBtn.addEventListener('click', studyStarred);
  els.summaryStarredBtn.addEventListener('click', studyStarred);
  els.summaryKnownBtn.addEventListener('click', () => startRound('known'));

  // Exam events
  els.setupExamBtn.addEventListener('click', () => { if (loadCards()) openExamSetup('setup'); });
  els.examBtn.addEventListener('click', () => openExamSetup());
  els.summaryExamBtn.addEventListener('click', () => openExamSetup());
  els.examCancelBtn.addEventListener('click', cancelExamSetup);
  els.examSetup.addEventListener('submit', submitExamSetup);
  els.examSetup.addEventListener('input', () => { updateExamHint(); showExamError(''); });
  els.examSetup.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); cancelExamSetup(); }
  });

  // Pause the study timer while the tab is in the background (the exam countdown keeps running)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) timerPause(); else { timerResume(); examTick(); }
  });

  // Lightbox: click anywhere or press Esc to close
  els.lightbox.addEventListener('click', () => els.lightbox.close());
  els.lightbox.addEventListener('close', () => els.lightboxImg.removeAttribute('src'));

  // Editor events
  els.editorBtn.addEventListener('click', openEditor);
  els.editorBackBtn.addEventListener('click', leaveEditor);
  els.addCardBtn.addEventListener('click', addCard);
  els.clearCardsBtn.addEventListener('click', clearCards);
  els.downloadBtn.addEventListener('click', downloadSet);
  els.downloadProgressBtn.addEventListener('click', downloadSetWithProgress);
  els.editorStudyBtn.addEventListener('click', studyFromEditor);
  els.editorExportBtn.addEventListener('click', exportFromEditor);

  // "⋯ Save / export" menu: closes after an action, on Esc and on a click outside it
  const closeEditorMore = (refocus) => {
    if (!els.editorMore.open) return;
    els.editorMore.open = false;
    if (refocus) els.editorMore.querySelector('summary').focus();
  };
  [els.downloadBtn, els.clearCardsBtn].forEach((b) => b.addEventListener('click', () => closeEditorMore(false)));
  els.editorMore.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.stopPropagation(); closeEditorMore(true); }
  });
  document.addEventListener('click', (e) => {
    if (!els.editorMore.contains(e.target)) closeEditorMore(false);
  });

  // Export & print events
  els.exportBtn.addEventListener('click', openExport);
  els.exportBackBtn.addEventListener('click', backToSetup);
  // Stats and help views (Q-11); back returns focus to the button that opened them
  const openSide = (view, from) => { showView(view); (view === 'stats' ? els.statsBackBtn : els.helpBackBtn).focus(); openSide.from = from; };
  const closeSide = () => { showView('setup'); (openSide.from || els.statsBtn).focus(); };
  els.statsBtn.addEventListener('click', () => openSide('stats', els.statsBtn));
  els.todayStrip.addEventListener('click', () => openSide('stats', els.todayStrip));
  els.helpBtn.addEventListener('click', () => openSide('help', els.helpBtn));
  els.statsBackBtn.addEventListener('click', closeSide);
  els.helpBackBtn.addEventListener('click', closeSide);

  // ---------- Back up progress (Q-04) ----------
  // Everything the app keeps is in localStorage under "indexcards:…" keys (wrong cards, grades,
  // hidden/starred cards, exams, calendar, answers, goal, settings, recent sets, editor draft).
  // A backup is one JSON file holding those keys with their stored text unchanged, so restoring
  // writes back exactly what was saved. Restoring replaces only the keys in the file and keeps
  // the rest, then reloads what is in memory so the stats and the next round use it at once.
  const BACKUP_PREFIX = 'indexcards:';
  const BACKUP_TYPE = 'indexcards-progress';
  const BACKUP_VERSION = 1;
  const LAST_BACKUP_KEY = 'indexcards:last-backup';
  const backupEls = {
    sets: $('backup-sets'),
    download: $('backup-download-btn'),
    restore: $('backup-restore-btn'),
    file: $('backup-file'),
    status: $('backup-status'),
    last: $('backup-last'),
  };

  function setBackupStatus(msg, ok = true) {
    backupEls.status.textContent = msg;
    backupEls.status.classList.toggle('is-ok', !!msg && ok);
    backupEls.status.classList.toggle('is-error', !!msg && !ok);
  }

  function renderLastBackup() {
    let at = null;
    try { at = localStorage.getItem(LAST_BACKUP_KEY); } catch { /* none */ }
    const d = at ? new Date(at) : null;
    backupEls.last.textContent = d && !isNaN(d)
      ? 'Last backup: ' + d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
      : 'No backup yet';
  }

  function collectBackup(withSets) {
    const data = {};
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (!key || !key.startsWith(BACKUP_PREFIX) || key === LAST_BACKUP_KEY) continue;
        if (!withSets && key === LIBRARY_KEY) continue;
        data[key] = localStorage.getItem(key);
      }
    } catch { return null; }
    return data;
  }

  function downloadBackup() {
    const data = collectBackup(backupEls.sets.checked);
    if (!data) { setBackupStatus('This browser does not allow reading saved data, so there is nothing to back up.', false); return; }
    const count = Object.keys(data).length;
    if (!count) { setBackupStatus('Nothing to back up yet: study some cards first.', false); return; }
    const now = new Date();
    const backup = { type: BACKUP_TYPE, version: BACKUP_VERSION, exportedAt: now.toISOString(), data };
    const day = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    downloadText(JSON.stringify(backup), `indexcards-backup-${day}.json`, 'application/json');
    try { localStorage.setItem(LAST_BACKUP_KEY, now.toISOString()); } catch { /* not critical */ }
    renderLastBackup();
    setBackupStatus(`✓ Backup downloaded (${count} saved item${count === 1 ? '' : 's'}).`);
  }

  // Checks the file and returns its { key: text } entries, or throws an Error with a readable message.
  function parseBackup(text) {
    let b;
    try { b = JSON.parse(text); } catch { throw new Error('This file is not a backup: it is not valid JSON.'); }
    if (b && Array.isArray(b.Questions)) throw new Error('This is a card set, not a backup. Open card sets on the home page.');
    if (!b || b.type !== BACKUP_TYPE || !b.data || typeof b.data !== 'object' || Array.isArray(b.data)) {
      throw new Error('This file is not an Index Cards backup.');
    }
    if (!Number.isInteger(b.version) || b.version > BACKUP_VERSION) {
      throw new Error('This backup was made by a newer version of Index Cards. Reload the page and try again.');
    }
    const entries = Object.entries(b.data)
      .filter(([k, v]) => k.startsWith(BACKUP_PREFIX) && k !== LAST_BACKUP_KEY && typeof v === 'string');
    if (!entries.length) throw new Error('This backup is empty.');
    return { entries, exportedAt: b.exportedAt };
  }

  // Reloads everything that is kept in memory from storage after a restore.
  function reloadSavedState() {
    dailyGoal = loadGoal();
    setDirection(loadDirection(), false);
    setTyping(loadTyping(), false);
    if (storageKey && cards.length) {
      wrong = loadWrong();
      cardGrades = loadGrades();
      covered = loadCovered();
      quick = loadQuick();
      loadHidden();
      loadStarred();
    }
    renderActivity();
    renderGoalChip();
  }

  async function restoreBackup(file) {
    if (!file) return;
    let parsed;
    try { parsed = parseBackup(await file.text()); } catch (err) { setBackupStatus(err.message, false); return; }
    const { entries, exportedAt } = parsed;
    const when = exportedAt && !isNaN(new Date(exportedAt))
      ? ' from ' + new Date(exportedAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
      : '';
    if (!confirm(`Restore the backup${when}? Progress and settings saved in this browser are replaced by the ones in the file; card sets and data that aren't in it are kept.`)) {
      setBackupStatus('');
      return;
    }
    // Recent sets go last: they are the biggest, so if storage fills up the progress is in already.
    entries.sort(([a], [b]) => (a === LIBRARY_KEY) - (b === LIBRARY_KEY));
    let failed = 0;
    for (const [key, value] of entries) {
      try { localStorage.setItem(key, value); } catch { failed++; }
    }
    reloadSavedState();
    if (failed === entries.length) setBackupStatus('Could not restore: this browser does not allow saving (private mode or storage full).', false);
    else if (failed) setBackupStatus(`Restored, but ${failed} of ${entries.length} items did not fit into the browser’s storage.`, false);
    else setBackupStatus(`✓ Progress restored (${entries.length} saved item${entries.length === 1 ? '' : 's'}).`);
  }

  backupEls.download.addEventListener('click', downloadBackup);
  backupEls.restore.addEventListener('click', () => { setBackupStatus(''); backupEls.file.click(); });
  backupEls.file.addEventListener('change', async () => {
    await restoreBackup(backupEls.file.files[0]);
    backupEls.file.value = ''; // allow choosing the same file again
  });
  els.statsBtn.addEventListener('click', renderLastBackup);
  els.todayStrip.addEventListener('click', renderLastBackup);
  renderLastBackup();

  // ---------- Help & features (O-03) ----------
  // The overview links to the topics below. Links are handled here instead of by the browser so
  // the address keeps its share-link "#set=…" part. The filter box shows only the features and
  // topics that contain every typed word (case and accents ignored, like the card search).
  const helpFilter = $('help-filter');
  const helpFilterCount = $('help-filter-count');
  const helpEmpty = $('help-empty');
  const helpTopics = [...els.helpView.querySelectorAll('.help-topic')];
  const helpTiles = [...els.helpView.querySelectorAll('.feature-list li')];
  const helpFolded = new Map();
  const foldedOf = (el) => {
    if (!helpFolded.has(el)) helpFolded.set(el, foldText(el.textContent.replace(/\s+/g, ' ')).folded);
    return helpFolded.get(el);
  };

  function filterHelp() {
    const terms = searchTerms(helpFilter.value);
    const on = terms.length > 0;
    let topics = 0;
    let tiles = 0;
    helpTopics.forEach((t) => { t.hidden = on && !matchesAll(foldedOf(t), terms); if (!t.hidden) topics++; });
    helpTiles.forEach((li) => { li.hidden = on && !matchesAll(foldedOf(li), terms); if (!li.hidden) tiles++; });
    els.helpView.querySelectorAll('.help-group').forEach((g) => { g.hidden = !g.querySelector('.help-topic:not([hidden])'); });
    els.helpView.querySelectorAll('.feature-group').forEach((g) => { g.hidden = !g.querySelector('li:not([hidden])'); });
    $('help-overview').hidden = on && !tiles;
    helpEmpty.hidden = !on || topics + tiles > 0;
    helpFilterCount.textContent = !on ? '' : topics ? `${topics} topic${topics === 1 ? '' : 's'}` : 'No match';
  }
  function clearHelpFilter() {
    if (!helpFilter.value) return;
    helpFilter.value = '';
    filterHelp();
  }

  function showHelpTopic(id) {
    const topic = document.getElementById(id);
    if (!topic || !els.helpView.contains(topic)) return;
    if (topic.hidden || topic.closest('[hidden]')) clearHelpFilter();
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    topic.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    const heading = topic.querySelector('h3, h4') || topic;
    heading.focus({ preventScroll: true });
    els.helpView.querySelectorAll('.is-target').forEach((t) => t.classList.remove('is-target'));
    topic.classList.add('is-target');
  }

  els.helpView.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#help-"]');
    if (!a) return;
    e.preventDefault();
    showHelpTopic(a.getAttribute('href').slice(1));
  });
  helpFilter.addEventListener('input', filterHelp);
  helpFilter.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && helpFilter.value) { e.preventDefault(); clearHelpFilter(); }
    else if (e.key === 'Enter') {
      e.preventDefault();
      // Enter goes to the first topic whose title matches ("exam" → Exam, not a topic that
      // only mentions an example), else to the first topic that matches at all
      const terms = searchTerms(helpFilter.value);
      const shown = helpTopics.filter((t) => !t.hidden);
      const first = shown.find((t) => matchesAll(foldedOf(t.querySelector('h4')), terms)) || shown[0];
      if (terms.length && first) showHelpTopic(first.id);
    }
  });
  $('help-filter-clear').addEventListener('click', () => { clearHelpFilter(); helpFilter.focus(); });
  els.helpBtn.addEventListener('click', () => {
    clearHelpFilter();
    els.helpView.querySelectorAll('.is-target').forEach((t) => t.classList.remove('is-target'));
  });
  // On the help, stats and export pages: Esc goes back to the home page (on the help page only
  // after the filter box's own Esc has cleared its text, which marks the event as handled).
  // On the help page, "/" jumps to the filter box.
  document.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    if (!els.exportView.hidden) {
      if (e.key === 'Escape') { e.preventDefault(); backToSetup(); }
      return;
    }
    if (els.helpView.hidden && els.statsView.hidden) return;
    if (e.key === 'Escape') { e.preventDefault(); closeSide(); return; }
    if (els.helpView.hidden || e.key !== '/') return;
    const tag = e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    e.preventDefault();
    helpFilter.focus();
    helpFilter.select();
  });
  els.ankiBtn.addEventListener('click', downloadAnki);
  els.jsonBtn.addEventListener('click', () => exportCardFile(false));
  els.jsonProgressBtn.addEventListener('click', () => exportCardFile(true));
  els.printBtn.addEventListener('click', () => window.print());
  [els.printSize, els.printFlip, els.printCutlines, els.printNames].forEach((el) => el.addEventListener('change', buildPrintPreview));
  let resizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => { if (!els.exportView.hidden) zoomSheets(); }, 150);
  });

  els.editorList.addEventListener('input', (e) => {
    const field = e.target.dataset.field;
    const li = e.target.closest('.edit-card');
    if (!field || !li) return;
    editorCards[Number(li.dataset.index)][field] = e.target.value;
    li.classList.remove('is-incomplete');
    if (field === 'image' || field === 'answerImage') {
      updateSlot(e.target.closest('.img-slot'), e.target.value, true);
      markPicture(li, editorCards[Number(li.dataset.index)]);
    }
    if (field === 'question' || field === 'name') updateDuplicates();   // names appear in the warning links
    if (field === 'question') updateClozeInfo(li, editorCards[Number(li.dataset.index)]);
    updateEditorCount();
    saveDraft();
  });

  els.editorList.addEventListener('click', (e) => {
    const dup = e.target.closest('.dup-link');
    if (dup) { focusField(Number(dup.dataset.target), 'question'); return; }

    const del = e.target.closest('.delete-btn');
    if (del) { deleteCard(Number(del.closest('.edit-card').dataset.index)); return; }

    const gap = e.target.closest('.gap-btn');
    if (gap) { insertGap(gap.closest('.edit-card').querySelector('.edit-question'), e.altKey); return; }

    const pics = e.target.closest('.pic-toggle');
    if (pics) {
      const li = pics.closest('.edit-card');
      const card = editorCards[Number(li.dataset.index)];
      const open = !picsOpen.has(card);
      if (open) picsOpen.add(card); else picsOpen.delete(card);
      setPicsOpen(li, open);
      if (open) li.querySelector('.slot-path:not([hidden])')?.focus();
      return;
    }

    const remove = e.target.closest('.slot-remove');
    if (remove) {
      const slot = remove.closest('.img-slot');
      const i = Number(remove.closest('.edit-card').dataset.index);
      editorCards[i][slot.dataset.slot] = '';
      updateSlot(slot, '');
      markPicture(slot.closest('.edit-card'), editorCards[i]);
      saveDraft();
      slot.querySelector('.slot-path').focus();
    }
  });

  // Embedding a picture file as a data URI
  els.editorList.addEventListener('change', async (e) => {
    const input = e.target;
    if (!input.classList.contains('slot-file')) return;
    const file = input.files[0];
    input.value = '';                      // allow choosing the same file again
    if (!file) return;
    const slot = input.closest('.img-slot');
    const i = Number(input.closest('.edit-card').dataset.index);

    if (!file.type.startsWith('image/')) {
      const err = slot.querySelector('.slot-error');
      err.textContent = 'That file isn’t a picture.';
      err.hidden = false;
      return;
    }
    try {
      const dataUrl = await fileToDataURL(file);
      editorCards[i][slot.dataset.slot] = dataUrl;
      updateSlot(slot, dataUrl);
      markPicture(slot.closest('.edit-card'), editorCards[i]);
      saveDraft();
    } catch {
      const err = slot.querySelector('.slot-error');
      err.textContent = 'Could not read that file.';
      err.hidden = false;
    }
  });

  els.editorList.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); addCard(); }
    if (isGapKey(e) && e.target.classList.contains('edit-question')) { e.preventDefault(); insertGap(e.target, e.altKey); }
  });
  // The gap button must not take the focus (and with it the selection) from the question.
  els.editorList.addEventListener('mousedown', (e) => { if (e.target.closest('.gap-btn')) e.preventDefault(); });

  els.sampleBtn.addEventListener('click', () => {
    els.input.value = SAMPLE_TEXT;
    setName = 'Index Cards sample';
    libraryId = null;
    renderLibrary();
    showError('');
    updateInputStatus('the sample set');
  });

  els.input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); loadCards(); }
  });

  // Check the pasted JSON while typing (short delay so big files don't slow typing down)
  let statusTimer = null;
  els.input.addEventListener('input', () => {
    showError('');
    if (!els.input.value.trim()) forgetCurrentSet();
    clearTimeout(statusTimer);
    statusTimer = setTimeout(() => updateInputStatus(), 350);
  });

  // Pasting over the whole text box (or into an empty one) is a new set: it gets its own
  // entry under Recent sets and no longer carries the old file name.
  function forgetCurrentSet() {
    setName = '';
    if (libraryId) { libraryId = null; renderLibrary(); }
  }
  els.input.addEventListener('paste', () => {
    const { selectionStart: a, selectionEnd: b, value } = els.input;
    if (!value.trim() || (a === 0 && b === value.length)) forgetCurrentSet();
  });

  // Recent sets: open one, or remove it from the list
  els.libraryList.addEventListener('click', (e) => {
    const remove = e.target.closest('.library-remove');
    if (remove) { forgetDeck(remove.dataset.remove); return; }
    const open = e.target.closest('.library-open');
    if (open) openFromLibrary(open.dataset.id);
  });
  // Another tab changed the list
  window.addEventListener('storage', (e) => { if (e.key === LIBRARY_KEY && !els.setupView.hidden) renderLibrary(); });
  // Another tab studied or changed the goal: keep the goal, streak and chip in step.
  window.addEventListener('storage', (e) => {
    if (e.key === GOAL_KEY) dailyGoal = loadGoal();
    if (![ACTIVITY_KEY, GOAL_KEY, GOAL_DAYS_KEY].includes(e.key)) return;
    if (!els.setupView.hidden) renderToday();
    if (!els.statsView.hidden) renderActivity();
    renderGoalChip();
  });
  els.goalSelect.addEventListener('change', () => setGoal(Number(els.goalSelect.value)));

  els.fileInput.addEventListener('change', async () => {
    await useFile(els.fileInput.files[0]);
    els.fileInput.value = ''; // allow re-selecting the same file
  });

  // Drag & drop onto the file area
  ['dragenter', 'dragover'].forEach((type) => els.dropzone.addEventListener(type, (e) => {
    e.preventDefault();
    els.dropzone.classList.add('is-dragover');
  }));
  ['dragleave', 'drop'].forEach((type) => els.dropzone.addEventListener(type, () => {
    els.dropzone.classList.remove('is-dragover');
  }));
  els.dropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    useFile(e.dataTransfer.files[0]);
  });

  updateInputStatus();

  // Open / share by link (H-08)
  els.linkForm.addEventListener('submit', (e) => {
    e.preventDefault();
    openDeckLink(els.linkInput.value);
  });
  els.shareBtn.addEventListener('click', shareCurrentSet);
  els.copyLinkBtn.addEventListener('click', copyShareLink);
  els.nativeShareBtn.addEventListener('click', nativeShare);
  els.shareLink.addEventListener('focus', () => els.shareLink.select());
  // A share link opened in a tab that already shows this page only changes the #part.
  window.addEventListener('hashchange', () => {
    if (location.hash.startsWith(SHARE_PREFIX) && els.input.value !== linkDeckText) { showView('setup'); openSharedSet(); }
  });

  // Opened with #set=… (cards inside the link) or ?deck=… (a card file on the web): load that
  // set right away. If a ?deck= download fails, the link stays in the address bar and in the
  // link box, so it can be fixed or tried again.
  const startDeck = new URLSearchParams(location.search).get(DECK_PARAM);
  if (location.hash.startsWith(SHARE_PREFIX)) {
    openSharedSet();
  } else if (startDeck) {
    els.linkInput.value = startDeck;
    openDeckLink(startDeck).then((ok) => { if (!ok) els.linkBox.open = true; });
  }

  // Click/tap to flip, but not right after a swipe. Clicking a picture enlarges it instead,
  // and clicking a link in the text opens the link instead of flipping.
  let touchStart = null;
  let swiped = false;

  els.card.addEventListener('click', (e) => {
    if (swiped) { swiped = false; return; }
    if (e.target.closest('a')) return;
    if (e.target.closest('.speak-btn')) { toggleSpeech(); return; }
    const figBtn = e.target.closest('.figure-btn');
    if (figBtn) { openLightbox(figBtn.querySelector('img')); return; }
    if (mcLocked()) { focusFirstChoice(); return; }
    setFlipped(!flipped);
  });

  els.card.addEventListener('touchstart', (e) => {
    const t = e.changedTouches[0];
    touchStart = { x: t.clientX, y: t.clientY };
  }, { passive: true });

  els.card.addEventListener('touchend', (e) => {
    if (!touchStart) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - touchStart.x;
    const dy = t.clientY - touchStart.y;
    touchStart = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) {
      swiped = true;
      dx < 0 ? next() : prev();
      setTimeout(() => { swiped = false; }, 400);
    }
  });

  // Search events (O-03)
  els.searchBtn.addEventListener('click', openSearch);
  els.searchInput.addEventListener('input', renderSearch);
  els.searchInput.addEventListener('keydown', (e) => {
    const first = els.searchResults.querySelector('button.search-hit');
    if (e.key === 'Enter') { e.preventDefault(); if (first) goToSearchHit(first); }
    else if (e.key === 'ArrowDown' && first) { e.preventDefault(); first.focus(); }
    else if (e.key === 'Escape') { e.preventDefault(); els.searchDialog.close(); }   // not just clear the box
  });
  els.searchResults.addEventListener('click', (e) => {
    const hit = e.target.closest('button.search-hit');
    if (hit) goToSearchHit(hit);
  });
  els.searchResults.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const hits = [...els.searchResults.querySelectorAll('button.search-hit')];
    const i = hits.indexOf(document.activeElement);
    if (i === -1) return;
    e.preventDefault();
    if (e.key === 'ArrowDown') (hits[i + 1] || hits[i]).focus();
    else (i > 0 ? hits[i - 1] : els.searchInput).focus();
  });
  els.searchDialog.addEventListener('close', () => {
    timerResume();
    if (canSearch()) focusCard();
  });

  els.editorSearch.addEventListener('input', applyEditorSearch);
  els.editorSearch.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && els.editorSearch.value) { e.preventDefault(); clearEditorSearch(); }
    else if (e.key === 'Enter') {
      // Enter: into the first card shown
      e.preventDefault();
      const i = [...els.editorList.children].findIndex((li) => !li.hidden);
      if (i !== -1) focusField(i, 'question');
    }
  });
  // "/" jumps to the editor search (when not typing in a field)
  document.addEventListener('keydown', (e) => {
    if (els.editorView.hidden || e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable) return;
    e.preventDefault();
    els.editorSearch.focus();
  });

  // Multiple choice: the card stays on the question until an option is picked.
  const mcLocked = () => isMc() && choiceSlots[pos] && choiceSlots[pos].picked === null;
  const focusFirstChoice = () => { const b = els.choiceList.querySelector('.choice'); if (b) b.focus(); };

  // Keyboard shortcuts in study view
  document.addEventListener('keydown', (e) => {
    if (els.lightbox.open) return;         // Esc / buttons handle the enlarged picture
    if (els.editDialog.open) return;       // typing in the edit form
    if (els.hideDialog.open || els.hiddenDialog.open || els.searchDialog.open) return;
    if (els.studyView.hidden) return;
    const tag = e.target.tagName;
    if (tag === 'TEXTAREA' || tag === 'INPUT') return;

    // U or Ctrl/⌘+Z: undo the last rating (also works on the review page after the last card)
    const isUndoKey = (e.key === 'z' || e.key === 'Z') && (e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey;
    const isU = (e.key === 'u' || e.key === 'U') && !e.ctrlKey && !e.metaKey && !e.altKey;
    if ((isUndoKey || isU) && canUndo()) { e.preventDefault(); undo(); return; }

    if (els.studyMain.hidden) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;

    if (e.key === 'f' || e.key === 'F') { e.preventDefault(); toggleFocus(); return; }
    if ((e.key === 'e' || e.key === 'E') && canEdit()) { e.preventDefault(); openCardEdit(); return; }
    if ((e.key === 'x' || e.key === 'X') && canHide()) { e.preventDefault(); openHideDialog(); return; }
    if ((e.key === 's' || e.key === 'S') && canStar()) { e.preventDefault(); toggleStar(); return; }
    if (e.key === '/' && canSearch()) { e.preventDefault(); openSearch(); return; }
    if ((e.key === 'l' || e.key === 'L') && canBrowse()) { e.preventDefault(); openBrowse('study'); return; }
    if ((e.key === 'h' || e.key === 'H') && canHint()) { e.preventDefault(); showHint(); return; }
    if (e.key === 't' || e.key === 'T') { e.preventDefault(); toggleTyping(); return; }
    if ((e.key === 'r' || e.key === 'R') && speechMode !== 'off') { e.preventDefault(); toggleSpeech(); return; }
    if ((e.key === 'm' || e.key === 'M') && dictationMode !== 'off' && !flipped) { e.preventDefault(); toggleDictation(); return; }
    if (e.key === 'Escape' && focusMode) { e.preventDefault(); exitFocus(); focusCard(); return; }

    switch (e.key) {
      case 'ArrowRight': e.preventDefault(); next(); break;
      case 'ArrowLeft':  e.preventDefault(); prev(); break;
      case ' ':
      case 'Enter':
        if (tag === 'BUTTON' || tag === 'A') return; // let focused buttons and links do their own thing
        e.preventDefault();
        if (mcLocked()) { focusFirstChoice(); break; }
        setFlipped(!flipped);
        break;
      default:
        if (isMc()) {
          // 1–4 or A–D picks an option
          const k = /^[1-4]$/.test(e.key) ? Number(e.key) - 1 : OPTION_KEYS.indexOf(e.key.toUpperCase());
          if (e.key.length === 1 && k >= 0) { e.preventDefault(); pick(k); }
        } else if (exam) {
          if (e.key === '1') { e.preventDefault(); rate(false); }
          else if (e.key === '2') { e.preventDefault(); rate(true); }
        } else if (/^[1-4]$/.test(e.key)) {
          e.preventDefault();
          rate(Number(e.key));
        }
    }
  });

  // Card direction: remembered in this browser; applies the next time a mode is started.
  // Mastery is shown for the chosen direction, so it changes with it.
  els.directionSelect.addEventListener('change', () => {
    setDirection(els.directionSelect.value);
    renderLibrary();
    renderDeckMastery();
  });
  setDirection(loadDirection(), false);
  setTyping(loadTyping(), false);
  els.speechSelect.addEventListener('change', () => setSpeechMode(els.speechSelect.value));
  setSpeechMode(loadSpeechMode(), false);
  els.dictationSelect.addEventListener('change', () => setDictationMode(els.dictationSelect.value));
  setDictationMode(loadDictationMode(), false);

  renderToday();
  renderLibrary();
  renderDeckMastery();
  renderChapters();
