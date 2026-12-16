// Index Cards – js/study.js
// Study rounds: rounds, card rendering, hints, multiple choice, typing and
// speaking answers, read aloud, undo, retries, hiding cards, search and browsing all cards.
//
// The app is split into plain scripts that index.html loads in order (core, sets,
// editor, study, events). They share their top-level names, so no build step is
// needed and the app still runs when index.html is opened as a local file.
// Code is indented as if inside a block, as it was in the single-file version.
'use strict';

  // ---------- Rounds ----------
  // `customDeck` is used by exam mode (randomly picked questions).
  function startRound(newMode, customDeck) {
    unburyIfNewDay();
    const base = customDeck
      || (newMode === 'review' ? reviewCards().sort((a, b) => a - b)
        : newMode === 'starred' ? starredCards()
        : newMode === 'known' ? knownCards()
        : activeCards());
    if (!base.length) {
      if (newMode === 'all' && cards.length) showAllHidden();
      return;
    }

    if (newMode !== 'exam') stopExam();
    mode = newMode;
    deck = customDeck ? customDeck : (shuffled ? shuffleArray(base) : base);

    // Short sessions: only the next `sessionSize` cards (exams keep their own question count;
    // a starred or known-cards round always has every one of its cards).
    session = null;
    if (!customDeck && newMode !== 'starred' && newMode !== 'known' && sessionSize > 0 && base.length > sessionSize) {
      if (newMode === 'all') {
        if (shuffled) {
          // Mix of wrong, new and already known cards (see pickQuickCards); leeches early on.
          deck = placeLeeches(shuffleArray(pickQuickCards(sessionSize)), sessionSize);
        } else {
          // Shuffle off: simply the next cards in file order.
          let fresh = deck.filter((i) => !covered.has(i));
          if (!fresh.length) { covered = new Set(); fresh = deck; }   // every card had: start a new cycle
          deck = placeLeeches(fresh.slice(0, sessionSize), sessionSize);
        }
        quick.n += 1;
        deck.forEach((i) => { covered.add(i); quick.last[i] = quick.n; });
        saveCovered();
        saveQuick();
        session = { num: quick.n, seen: base.filter((i) => covered.has(i)).length, of: base.length };
      } else {
        session = { review: true, of: base.length };
        deck = deck.slice(0, sessionSize);
      }
    }
    roundCards = deck.slice();
    retrySlots = deck.map(() => null);
    choiceSlots = deck.map(() => null);
    typedAnswers = new Map();
    retryStats = new Map();
    pos = 0;
    results = new Map();
    roundGrades = new Map();
    undoStack = [];
    els.summary.hidden = true;
    els.examSetup.hidden = true;
    els.subbar.hidden = false;
    els.studyMain.hidden = false;
    els.shuffleBtn.disabled = mode === 'exam';
    timerReset();
    render();
    focusCard();
  }

  // Every card of the set is hidden: an empty round, so the review page says so and the
  // ⊘ Hidden button above it brings cards back.
  function showAllHidden() {
    stopExam();
    mode = 'all';
    session = null;
    deck = [];
    roundCards = [];
    retrySlots = [];
    choiceSlots = [];
    retryStats = new Map();
    pos = 0;
    results = new Map();
    roundGrades = new Map();
    undoStack = [];
    els.shuffleBtn.disabled = false;
    timerReset();
    showSummary();
  }

  // The review page shown after the last card (or when the exam time runs out).
  function showSummary() {
    timerPause();

    const isExam = mode === 'exam' && lastExam !== null;
    const total = roundCards.length;
    const right = roundCards.filter((i) => results.get(i) === 'right').length;
    const wrongThisRound = roundCards.filter((i) => results.get(i) === 'wrong').length;
    const unrated = total - right - wrongThisRound;
    const exact = total ? (right / total) * 100 : 0;
    const pct = Math.round(exact);
    const usedMs = isExam ? lastExam.usedMs : elapsedMs;

    exitFocus();
    els.studyMain.hidden = true;
    stopSpeech();
    stopDictation();
    els.examSetup.hidden = true;
    els.subbar.hidden = false;
    els.summary.hidden = false;

    // Title
    els.summaryTitle.textContent =
      isExam ? (lastExam.timedOut ? '⏱ Time’s up!' : 'Exam finished')
      : total === 0 ? (activeCards().length ? 'No cards left in this round' : 'All cards are hidden')
      : right === total ? 'Perfect round! 🎉'
      : pct >= 80 ? 'Great job!'
      : mode === 'review' ? 'Review finished'
      : mode === 'starred' ? 'Starred cards done'
      : mode === 'known' ? 'Known cards refreshed'
      : 'Round finished';

    // Percentage ring (exact shares for the colours; one decimal in exam mode so it matches the grade)
    const pctText = isExam ? `${Math.round(exact * 10) / 10}%` : `${pct}%`;
    els.resultRing.style.setProperty('--right-end', `${total ? (right / total) * 100 : 0}%`);
    els.resultRing.style.setProperty('--wrong-end', `${total ? ((right + wrongThisRound) / total) * 100 : 0}%`);
    els.resultPct.textContent = pctText;
    els.resultPct.classList.toggle('is-long', pctText.length > 4);
    els.resultRing.setAttribute('aria-label', `${pctText} correct: ${right} of ${total} ${isExam ? 'questions' : 'cards'} right`);

    // Grade (exam only)
    els.grade.hidden = !isExam;
    if (isExam) {
      const g = gradeFor(exact);
      els.grade.dataset.grade = String(g);
      els.gradeNum.textContent = String(g);
      els.gradeLabel.textContent = GRADE_LABELS[g];
      els.grade.setAttribute('aria-label', `Grade ${g}, ${GRADE_LABELS[g]}`);
    }

    // Stats
    els.statTime.textContent = formatDuration(usedMs);
    els.statRight.textContent = String(right);
    els.statWrong.textContent = String(wrongThisRound);

    const notes = [`${total} ${isExam ? 'question' : 'card'}${total === 1 ? '' : 's'}`];
    if (total) notes.push(`Ø ${formatDuration(usedMs / total)} per ${isExam ? 'question' : 'card'}`);
    if (isExam) notes.push(`time limit ${formatDuration(lastExam.limitMs)}`);
    if (unrated) notes.push(isExam ? `${unrated} not answered (counted as wrong)` : `${unrated} not rated (counted as not correct)`);
    if (!isExam && session && !session.review) notes.push(`quick session ${session.num} · ${session.seen} of ${session.of} cards had in this cycle`);
    if (!isExam && answerStyle === 'mc') notes.push('multiple choice');
    if (!isExam && roundGrades.size) {
      const n = [0, 0, 0, 0, 0];
      roundCards.forEach((i) => { const g = roundGrades.get(i); if (g) n[g]++; });
      notes.push([1, 2, 3, 4].map((g) => `${GRADES[g]} ${n[g]}`).join(' / '));
    }
    if (!isExam && retryStats.size) {
      const fixed = [...retryStats.values()].filter((r) => r.fixed).length;
      notes.push(`${fixed} of ${retryStats.size} wrong card${retryStats.size === 1 ? '' : 's'} right on retry`);
    }
    const nLeech = isExam ? 0 : roundCards.filter(isLeech).length;
    if (nLeech) notes.push(`🪱 ${nLeech} leech card${nLeech === 1 ? '' : 's'} (come${nLeech === 1 ? 's' : ''} up more often)`);
    const nHidden = hiddenCount();
    if (nHidden) notes.push(`${nHidden} card${nHidden === 1 ? '' : 's'} hidden (⊘ Hidden brings ${nHidden === 1 ? 'it' : 'them'} back)`);
    if (dailyGoal) {
      const g = streakInfo();
      notes.push(g.doneToday ? `🎯 daily goal reached${g.current > 1 ? ` · 🔥 ${g.current}-day streak` : ''}` : `🎯 ${g.count} of ${dailyGoal} cards today`);
    }
    els.summaryNote.textContent = notes.join(' · ');

    // Grades over time (exam only)
    if (isExam) renderExamHistory(els.examHistory, true);
    else { els.examHistory.hidden = true; els.examHistory.replaceChildren(); }

    // List of the cards answered wrong (in an exam also the unanswered ones)
    const missedIdx = roundCards.filter((i) => results.get(i) === 'wrong' || (isExam && !results.has(i)));
    missedCards = missedIdx.map((i) => ({ i, answered: results.has(i) }));
    buildMissedList();
    els.missedTitle.textContent = isExam && unrated
      ? `Show the ${missedIdx.length} question${missedIdx.length === 1 ? '' : 's'} you got wrong or didn’t answer`
      : `Show the ${missedIdx.length} card${missedIdx.length === 1 ? '' : 's'} you got wrong`;
    els.missed.open = false;
    els.missed.hidden = missedIdx.length === 0;
    els.weakest.open = false;

    els.summaryExamBtn.textContent = isExam ? '🎓 New exam' : '🎓 Exam mode';
    updateSummaryActions();

    els.progress.textContent = `${total} / ${total}`;
    els.progressFill.style.width = '100%';
    updateSubbar();
    updateUndo();
    els.summaryTitle.focus();
  }

  // The buttons of the review page depend on the wrong and hidden cards, so they are refreshed
  // when cards are brought back while it is shown.
  function updateSummaryActions() {
    const toReview = reviewCards().length;
    const active = activeCards().length;
    renderWeakest();   // hidden cards drop out of the list, cards brought back return
    els.summaryReviewBtn.textContent = toReview
      ? `Review wrong cards (${toReview})`
      : 'No wrong cards left';
    els.summaryReviewBtn.disabled = toReview === 0;
    const nStarred = starredCards().length;
    els.summaryStarredBtn.hidden = nStarred === 0;
    els.summaryStarredBtn.textContent = `★ Study starred (${nStarred})`;
    const nKnown = knownCards().length;
    els.summaryKnownBtn.hidden = nKnown === 0;
    els.summaryKnownBtn.textContent = `✓ Refresh known cards (${nKnown})`;
    els.summaryExamBtn.disabled = active === 0;
    els.summaryRestartBtn.disabled = active === 0;
    els.summaryRestartBtn.textContent = sessionSize > 0 && active > sessionSize
      ? `Next ${sessionSize} cards →`
      : chapterSel.size ? `Study ${chapterText().toLowerCase()} again` : 'Study all cards again';
    const next = mode === 'exam' ? '' : nextChapter();
    els.summaryNextChapterBtn.hidden = !next;
    els.summaryNextChapterBtn.textContent = next ? `Next chapter: ${next} →` : '';
  }

  // ---------- Card rendering ----------
  function setFlipped(value, instant = false) {
    flipped = value;
    if (instant) {
      // Snap back to the front without animating, so the next card's answer is never glimpsed.
      els.card.classList.add('no-anim');
      els.card.classList.toggle('is-flipped', value);
      void els.card.offsetWidth; // force reflow before re-enabling the transition
      els.card.classList.remove('no-anim');
    } else {
      els.card.classList.toggle('is-flipped', value);
    }
    els.front.setAttribute('aria-hidden', String(value));
    els.back.setAttribute('aria-hidden', String(!value));
    // Only the visible side's picture button and links can be reached with Tab.
    figs.front.btn.tabIndex = value ? -1 : 0;
    figs.back.btn.tabIndex = value ? 0 : -1;
    els.speakFront.tabIndex = value ? -1 : 0;
    els.speakBack.tabIndex = value ? 0 : -1;
    syncLinkTabs();
    els.rateRow.classList.toggle('is-visible', value);
    updateHintBtn();
    if (value) stopDictation();
    paintTypeBox();
    if (!instant) {
      if (value && speechMode === 'auto') speakSide('back');
      else stopSpeech();
    }
  }

  function setBadge(idx) {
    const slot = retrySlots[pos];
    const result = slot ? slot.result : results.get(idx);
    const g = slot ? slot.grade : roundGrades.get(idx);
    let text = '';
    let cls = '';
    if (slot && !result) {
      if (slot.leech) { text = '🪱 Leech · once more'; cls = 'is-leech'; }
      else { text = '↻ Retry'; cls = 'is-retry'; }
    }
    else if (g) { text = GRADES[g]; cls = GRADE_CLASS[g]; }
    else if (result === 'right') { text = '✓ Right'; cls = 'is-right'; }
    else if (result === 'wrong') { text = '✗ Wrong'; cls = 'is-wrong'; }
    else if (mode !== 'exam' && isLeech(idx)) { text = '🪱 Leech'; cls = 'is-leech'; }
    else if (mode === 'all' && wrong.has(idx)) { text = 'Missed before'; cls = 'is-wrong'; }
    else if (mode === 'all' && cardGrades[idx] && cardGrades[idx].g >= 3) { text = 'Correct before'; cls = 'is-right'; }   // last rated Good / Easy (or ✓)

    [els.badgeFront, els.badgeBack].forEach((b) => {
      b.textContent = text;
      b.className = 'badge ' + cls;
      b.hidden = !text;
      b.title = cls === 'is-leech' ? LEECH_TITLE : '';
    });
  }

  function updateSubbar() {
    const right = [...results.values()].filter((r) => r === 'right').length;
    const wrongThisRound = results.size - right;

    els.score.innerHTML = '';
    const ok = document.createElement('span');
    ok.className = 'ok';
    ok.textContent = `✓ ${right}`;
    const no = document.createElement('span');
    no.className = 'no';
    no.textContent = `✗ ${wrongThisRound}`;
    els.score.append(ok, '  ', no);

    // Mode badge
    els.modeLabel.hidden = mode === 'all' && !session;
    els.modeLabel.classList.toggle('is-session', (mode === 'all' && Boolean(session)) || mode === 'starred' || mode === 'known');
    if (mode === 'exam') {
      updateExamLabel();
    } else {
      els.modeLabel.classList.remove('is-exam', 'is-low');
      els.modeLabel.title = '';
      if (mode === 'all') {
        if (session) {
          els.modeLabel.textContent = `⚡ Quick session ${session.num}`;
          els.modeLabel.title = `${roundCards.length} cards · ${session.seen} of ${session.of} had in this cycle`;
        }
      } else if (mode === 'starred') {
        els.modeLabel.textContent = '★ Starred cards';
      } else if (mode === 'known') {
        els.modeLabel.textContent = '✓ Known cards';
        els.modeLabel.title = 'Cards you last rated Good or Easy';
      } else {
        els.modeLabel.textContent = session
          ? `Reviewing ${roundCards.length} of ${session.of} wrong cards`
          : 'Reviewing wrong cards';
      }
    }

    // Card direction badge (nothing for the usual question → answer)
    els.dirLabel.hidden = direction === 'forward';
    els.dirLabel.textContent = direction === 'both' ? '⇄ Both directions' : '⇄ Answer → Question';
    els.chapterLabel.hidden = !chapterSel.size;
    els.chapterLabel.textContent = `📖 ${chapterText()}`;

    // Rating buttons: four levels, or ✓ / ✗ in an exam
    els.rateRow.classList.toggle('is-exam', Boolean(exam));
    els.rateRow.setAttribute('aria-label', exam ? 'Did you know the answer?' : 'How well did you know the answer?');
    els.rateKeys.textContent = exam ? '1 = wrong · 2 = right' : '1 = again · 2 = hard · 3 = good · 4 = easy';

    // Buttons
    els.examBtn.hidden = Boolean(exam);
    els.searchBtn.hidden = Boolean(exam);     // no looking up answers during an exam
    els.browseBtn.hidden = Boolean(exam);     // nor looking through all of them
    els.editCardBtn.hidden = Boolean(exam);   // no peeking at (or changing) answers during an exam
    els.mcBtn.hidden = Boolean(exam);
    els.mcBtn.setAttribute('aria-pressed', String(answerStyle === 'mc'));
    els.mcBtn.disabled = mcSize < 2;
    els.mcBtn.title = mcSize < 2 ? 'Needs at least two cards with different answers' : 'Pick the answer from several options';
    els.typeBtn.setAttribute('aria-pressed', String(typingOn && !isMc()));
    if (exam) {
      els.reviewBtn.textContent = 'Hand in exam';
      els.reviewBtn.disabled = false;
    } else if (mode === 'review' || mode === 'starred' || mode === 'known') {
      const active = activeCards().length;
      els.reviewBtn.textContent = sessionSize > 0 && active > sessionSize ? 'Next session' : 'All cards';
      els.reviewBtn.disabled = active === 0;
    } else {
      const toReview = reviewCards().length;
      els.reviewBtn.textContent = `Review wrong (${toReview})`;
      els.reviewBtn.disabled = toReview === 0;
    }

    // Hidden cards (none can be hidden or brought back during an exam)
    const nHidden = hiddenCount();
    els.hiddenBtn.hidden = Boolean(exam) || nHidden === 0;
    els.hiddenBtn.textContent = `⊘ ${nHidden} hidden`;
    els.hiddenBtn.setAttribute('aria-label', `${nHidden} hidden card${nHidden === 1 ? '' : 's'}: show and bring back`);
    els.hideCardBtn.hidden = Boolean(exam);

    // Starred cards: a round with just them (not during an exam, nor while studying them)
    const nStarred = starredCards().length;
    els.starredBtn.hidden = Boolean(exam) || mode === 'starred' || nStarred === 0;
    els.starredBtn.textContent = `★ ${nStarred} starred`;
    els.starredBtn.setAttribute('aria-label', `Study the ${nStarred} starred card${nStarred === 1 ? '' : 's'}`);
  }

  function render() {
    const idx = deck[pos];
    const card = cards[idx];

    startCardClock();
    hintLevel = 0;
    setFlipped(false, true);
    paintCardText();
    els.nameFront.textContent = card.name;
    els.nameBack.textContent = card.name;
    els.sideFront.textContent = card.rev ? '⇄ Answer' : card.cloze ? '[…] Fill the gap' : 'Question';
    els.sideFront.classList.toggle('side-rev', card.rev || Boolean(card.cloze));
    els.sideFront.title = card.rev ? 'Reversed card: recall the question'
      : card.cloze ? `Cloze card: recall the hidden text (gap c${card.cloze})` : '';
    els.sideBack.textContent = card.rev ? 'Question' : 'Answer';
    const [frontWord, backWord] = card.rev ? ['answer', 'question'] : ['question', 'answer'];
    setFigure(figs.front, card.image, `Picture for ${frontWord} ${card.name}`);
    setFigure(figs.back, card.rev ? card.answerImage : (card.answerImage || card.image), `Picture for ${backWord} ${card.name}`);
    els.card.classList.toggle('has-image', Boolean(card.image || card.answerImage));
    preload(cards[deck[pos + 1]]);
    setBadge(idx);
    paintStar();
    renderChoices();
    updateNav();
    updateSubbar();
    updateUndo();
    stopSpeech();
    stopDictation();
    if (speechMode === 'auto' && speakSide('front')) return;   // listening starts when reading ends
    autoDictate();
  }

  function updateNav() {
    const total = deck.length;
    els.progress.textContent = `${pos + 1} / ${total}`;
    els.progressFill.style.width = `${((pos + 1) / total) * 100}%`;
    els.prevBtn.disabled = pos === 0;
    els.nextBtn.textContent = pos === total - 1 ? (exam ? 'Hand in' : 'Finish') : 'Next →';
  }

  function next() {
    if (els.studyMain.hidden) return;
    if (pos < deck.length - 1) { pos++; render(); }
    else if (exam) {
      const unanswered = deck.length - results.size;
      if (unanswered) endExamEarly();
      else finishExam(false);
    }
    else showSummary();
  }

  function prev() {
    if (els.studyMain.hidden) return;
    if (pos > 0) { pos--; render(); }
  }

  // grade: 1–4 (Again/Hard/Good/Easy); true / false for ✓ / ✗ in an exam.
  function rate(grade) {
    if (!flipped || els.studyMain.hidden || isMc()) return;
    const g = typeof grade === 'boolean' ? gradeOf(grade) : grade;
    if (!GRADES[g]) return;
    if (exam ? typeof grade !== 'boolean' : typeof grade === 'boolean') return;   // exams: ✓/✗ only; study: 1–4 only
    record(!isWrongGrade(g), g, !exam);
    if (exam && pos === deck.length - 1 && deck.length - results.size > 0) {
      // Last question rated but some earlier ones are still open: stay so they can go back.
      render();
      endExamEarly();
    } else {
      next();
    }
    if (!els.studyMain.hidden) focusCard(); // so Space flips the next card
  }

  // Saves the answer for the card on screen (score, review list, retries). Used by rating and multiple choice.
  // grade: what is saved for spaced repetition; graded: the rating was one of the four buttons
  // (shown as Again/Hard/Good/Easy in the badge, Undo bar and review page instead of ✓ / ✗).
  function record(isRight, grade = gradeOf(isRight), graded = false) {
    const ms = cardAnswerMs();
    pushUndo(isRight);
    const snap = undoStack[undoStack.length - 1];
    snap.ms = ms;   // so Undo takes the same answer time off again
    snap.grade = graded ? grade : null;
    logReview(1, snap.day, { right: isRight, ms });
    const idx = deck[pos];
    const slot = retrySlots[pos];
    // Undo puts back the saved grade and leech count as they were before this answer.
    snap.prevGrade = Object.prototype.hasOwnProperty.call(cardGrades, idx) ? { ...cardGrades[idx] } : null;
    snap.gradeSaved = true;
    if (slot) {
      // A retry (or extra leech showing): the first rating still counts for the score and the review list.
      slot.result = isRight ? 'right' : 'wrong';
      slot.grade = graded ? grade : null;
      const stats = retryStats.get(idx);
      if (stats) stats.fixed = isRight;
    } else {
      results.set(idx, isRight ? 'right' : 'wrong');
      if (graded) roundGrades.set(idx, grade); else roundGrades.delete(idx);
      if (isRight) wrong.delete(idx); else wrong.add(idx);
      saveWrong();
      // Like the review list, the saved grade follows the first rating of the round.
      noteGrade(idx, grade);
    }
    // Leech count (L-10): every wrong answer counts, retries included.
    snap.leech = noteLeech(idx, isRight, !slot);
    if (!exam) {
      dropPendingRetries(idx, Boolean(slot));
      if (!isRight && grade === 1) queueRetry(idx);   // only Again (or ✗ / a wrong pick) comes back, not Hard
      else if (!slot && !deck.some((d, p) => d === idx && retrySlots[p] && !retrySlots[p].leech)) retryStats.delete(idx); // corrected before any retry
      if (!slot && isLeech(idx)) queueLeechRepeat(idx);
    }
    if (snap.leech === 'new') {
      els.undoStatus.textContent = `Card ${snap.name} is now a leech: missed ${LEECH_FAILS} times in a row, so it will come up more often.`;
    } else if (snap.leech === 'cured') {
      els.undoStatus.textContent = `Card ${snap.name} is no longer a leech.`;
    }
  }

  // ---------- Hints before flipping ----------
  // Step 1 shows a significant word of the answer (a keyword, not "Die", "The", "ist" …),
  // step 2 its first line. A hint never gives away the whole answer: a one-word answer only
  // shows its first letter, and a one-line answer shows roughly its first third instead of the
  // whole line, starting at its first significant word.
  const HINT_SKIP = /^\s*(\$\$|```|~~~|<\/?\w+[^>]*>)\s*$/;   // fence/math/HTML-only lines
  const LIST_MARK = /^\s*(?:[-*+]|\d+[.)]|#{1,6}|>)\s+/;            // list bullet, heading, quote

  // Filler words (German and English) that make a useless hint on their own.
  const STOP_WORDS = new Set((
    // German: articles, pronouns, prepositions, conjunctions, auxiliaries, particles
    'der die das den dem des ein eine einer eines einem einen kein keine keiner keines keinem keinen ' +
    'ich du er sie es wir ihr man sich mich dich mir dir uns euch ihm ihn ihnen sein seine seiner ' +
    'seines seinem seinen ihre ihrer ihres ihrem ihren unser unsere dieser diese dieses diesem diesen ' +
    'jener jene jenes welcher welche welches welchem welchen was wer wie wo wann warum wobei wodurch ' +
    'womit wofür wozu dass daß ob wenn weil da als damit sodass bzw. bzw usw. usw z.b. zb d.h. dh ' +
    'und oder aber sondern denn doch noch auch nur schon sehr mehr weniger nicht nichts etwas alle ' +
    'alles jede jeder jedes jedem jeden viele einige andere anderen anderes ' +
    'in im ins an am ans auf aus bei beim mit nach von vom zu zum zur für fur über ueber unter um ' +
    'durch gegen ohne vor hinter neben zwischen bis seit während waehrend wegen innerhalb außerhalb ' +
    'ist sind war waren bin bist seid sei wird werden wurde wurden worden hat haben hatte hatten ' +
    'kann können koennen muss müssen muessen soll sollen darf dürfen will wollen mag ' +
    'so dann also hier dort dabei dazu davon darauf daher dadurch zwar bzw je desto ' +
    // English
    'a an the this that these those there here it its they them their he she his her we our you your ' +
    'i me my is are was were be been being am has have had do does did can could shall should will ' +
    'would may might must of in on at by for to from with without into onto over under about as than ' +
    'then and or but nor not no so if when while which who whom whose what where why how that also ' +
    'very more most less such some any each every all both either neither other another e.g. i.e. etc'
  ).split(/\s+/));
  const cleanWord = (w) => w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
  const wordKey = (w) => cleanWord(w).toLowerCase();
  // A word worth showing: not a filler word, at least three characters (or containing a digit).
  const isSignificant = (w) => {
    const k = wordKey(w);
    if (!k || STOP_WORDS.has(k) || STOP_WORDS.has(`${k}.`)) return false;
    return /\p{N}/u.test(k) || k.length >= 3;
  };

  // The best keyword in `words`: the first significant word that is not already in the question
  // (repeating "System" for "What is a system?" helps nobody), else one that is. Numbers come
  // last, as they are often the answer itself ("How many …?"). Returns its index, or -1 when
  // every word is a filler word.
  function significantIndex(words, card) {
    const asked = new Set(plainText(card.question).split(/\s+/).map(wordKey).filter(Boolean));
    const rank = (w) => (/^\p{N}/u.test(wordKey(w)) ? 2 : asked.has(wordKey(w)) ? 1 : 0);
    let best = -1;
    for (let i = 0; i < words.length; i++) {
      if (!isSignificant(words[i])) continue;
      if (best < 0 || rank(words[i]) < rank(words[best])) best = i;
      if (rank(words[best]) === 0) break;
    }
    return best;
  }

  function hintsFor(card) {
    const answer = choiceText(card).trim();   // a cloze copy: hints for the hidden text
    const raw = answer.split('\n').map((l) => l.trim()).filter(Boolean);
    const lines = raw.filter((l) => !HINT_SKIP.test(l));
    if (!lines.length) return [];
    let firstLine = lines[0].replace(LIST_MARK, '');
    const plain = plainText(firstLine);
    // The answer starts with a formula block: its first line stays a formula.
    if (raw[0] === '$$') firstLine = `$$${firstLine}$$`;
    const words = plain.split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    const more = (text) => `${text.replace(/[\s,;:.–—-]+$/, '')} …`;
    const whole = plainText(answer).replace(/\s+/g, ' ').trim();
    const hints = [];

    const key = Math.max(0, significantIndex(words, card));
    const keyword = cleanWord(words[key]) || words[key];
    const lead = key > 0 ? '… ' : '';   // the keyword is not where the answer starts

    if (lines.length === 1 && (words.length === 1 || words.filter(isSignificant).length === 1)) {
      // A one-word answer (or one word plus filler, like "Die Anforderung"): the keyword's
      // first letter and its length, so the hint does not give the answer away.
      const w = keyword;
      if (w.length > 1) hints.push({ text: `${lead}${w[0]}${'_'.repeat(Math.min(w.length - 1, 12))} (${w.length} letters)` });
      return hints;
    }
    // Step 1: the keyword.
    hints.push({ text: `${lead}${more(keyword)}` });

    if (lines.length > 1) {
      // Several lines: the first one, formatted like on the card.
      if (words.length > 1) hints.push({ md: firstLine, more: true });
    } else if (words.length >= 4) {
      // A single line: about a third of it, from its first significant word on (leading
      // "Die", "The" … are skipped) and at least up to the keyword of step 1.
      const start = Math.max(0, words.findIndex(isSignificant));
      const end = Math.max(start + Math.max(2, Math.ceil(words.length / 3)), key + 1);
      const part = words.slice(start, end).join(' ');
      if (end < words.length && part !== whole && part !== keyword) {
        hints.push({ text: `${start > 0 ? '… ' : ''}${more(part)}` });
      }
    }
    return hints;
  }

  const canHint = () => !exam && !isMc() && !els.studyMain.hidden && deck.length > 0;

  function paintHint() {
    const card = cards[deck[pos]];
    const hints = card && hintLevel ? hintsFor(card) : [];
    const h = hints[Math.min(hintLevel, hints.length) - 1];
    els.hint.hidden = !h;
    if (!h) { els.hintText.textContent = ''; return; }
    if (h.md) {
      setText(els.hintText, h.md);
      if (h.more) els.hintText.append(' …');
    } else {
      els.hintText.classList.remove('md');
      els.hintText.textContent = h.text;
    }
    els.hintText.querySelectorAll('a').forEach((a) => { a.tabIndex = -1; });
  }

  function updateHintBtn() {
    const card = cards[deck[pos]];
    const total = card && canHint() ? hintsFor(card).length : 0;
    const off = !total || flipped;
    els.hintRow.classList.toggle('is-off', off);
    els.hintRow.setAttribute('aria-hidden', String(off));
    els.hintBtn.tabIndex = off ? -1 : 0;
    els.hintBtn.disabled = hintLevel >= total;
    els.hintBtn.textContent = hintLevel === 0 ? '💡 Hint'
      : hintLevel < total ? '💡 More of the hint' : '💡 No more hints';
    els.hintBtn.setAttribute('aria-label', hintLevel < total
      ? `Show hint ${hintLevel + 1} of ${total}`
      : 'No more hints: flip the card for the full answer');
  }

  function showHint() {
    if (flipped || !canHint()) return;
    const card = cards[deck[pos]];
    if (!card || hintLevel >= hintsFor(card).length) return;
    hintLevel++;
    paintHint();
    updateHintBtn();
  }

  // ---------- Multiple choice ----------
  // The right answer plus up to three answers from other cards, preferably from the same chapter
  // (the part of the card name before the first dot, e.g. "4" for "4.1"). Options are drawn when a
  // card is first shown, so a retry of the same card gets new options in a new order.
  const MC_OPTIONS = 4;
  const OPTION_KEYS = 'ABCD';

  const isMc = () => answerStyle === 'mc' && mode !== 'exam' && mcSize >= 2;
  // A cloze copy is answered with its hidden text, not the whole sentence.
  const choiceText = (card) => (card.cloze ? card.gap : card.answer);
  const answerKey = (card) => choiceText(card).toLowerCase().replace(/[*_`]/g, '').replace(/\s+/g, ' ').trim();
  const chapterOf = chapterOfName;   // see Chapters

  function buildChoices(idx) {
    const want = Math.min(MC_OPTIONS, mcSize) - 1;
    const chapter = chapterOf(cards[idx].name);
    // Only cards of the same direction: a reversed card's options are other questions.
    const pool = shuffleArray(cards.map((_, i) => i).filter((i) => i !== idx && cards[i].rev === cards[idx].rev));
    // Cloze gaps get other gaps as options first (whole answers would give them away), then
    // cards of the same chapter. The sort is stable: each group stays shuffled.
    const kind = Boolean(cards[idx].cloze);
    const score = (i) => (Boolean(cards[i].cloze) === kind ? 2 : 0) + (chapter && chapterOf(cards[i].name) === chapter ? 1 : 0);
    pool.sort((a, b) => score(b) - score(a));
    const seen = new Set([answerKeys[idx]]);
    const picked = [];
    for (const i of pool) {
      if (picked.length >= want) break;
      if (seen.has(answerKeys[i])) continue;    // no option may read like another one
      seen.add(answerKeys[i]);
      picked.push(i);
    }
    return shuffleArray([idx, ...picked]);
  }

  function renderChoices() {
    const mc = isMc();
    els.studyMain.classList.toggle('is-mc', mc);
    els.choices.hidden = !mc;
    els.rateRow.hidden = mc;
    els.flipHint.hidden = mc;
    els.mcHint.hidden = !mc;
    els.card.setAttribute('aria-describedby', mc ? 'mc-hint' : 'flip-hint');
    updateHintBtn();
    if (!mc) {
      els.card.removeAttribute('aria-disabled');
      els.choiceList.innerHTML = '';
      return;
    }

    if (!choiceSlots[pos]) choiceSlots[pos] = { options: buildChoices(deck[pos]), picked: null };
    const slot = choiceSlots[pos];
    els.choiceList.innerHTML = '';
    slot.options.forEach((ci, k) => {
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'choice';
      btn.dataset.k = String(k);
      const key = document.createElement('span');
      key.className = 'choice-key';
      key.textContent = OPTION_KEYS[k];
      const text = document.createElement('div');
      text.className = 'card-text';
      text.dataset.ci = String(ci);
      setText(text, choiceText(cards[ci]));
      btn.append(key, text);
      li.append(btn);
      els.choiceList.append(li);
    });
    paintChoiceState();
  }

  // Re-draws the option texts (when Markdown or KaTeX finishes loading) without rebuilding the buttons.
  function paintChoiceTexts() {
    els.choiceList.querySelectorAll('.card-text[data-ci]').forEach((el) => setText(el, choiceText(cards[Number(el.dataset.ci)])));
  }

  function paintChoiceState() {
    const slot = choiceSlots[pos];
    if (!slot) return;
    const correct = deck[pos];
    const answered = slot.picked !== null;
    els.choiceList.querySelectorAll('.choice').forEach((btn) => {
      const ci = slot.options[Number(btn.dataset.k)];
      btn.setAttribute('aria-disabled', String(answered));
      btn.classList.toggle('is-correct', answered && ci === correct);
      btn.classList.toggle('is-incorrect', answered && ci === slot.picked && ci !== correct);
      btn.classList.toggle('is-dimmed', answered && ci !== correct && ci !== slot.picked);
    });
    const fb = els.choiceFeedback;
    fb.classList.remove('is-right', 'is-wrong');
    if (!answered) {
      fb.textContent = '';
    } else if (slot.picked === correct) {
      fb.textContent = '✓ Right!';
      fb.classList.add('is-right');
    } else {
      fb.textContent = `✗ Wrong. The right answer is ${OPTION_KEYS[slot.options.indexOf(correct)]}.`;
      fb.classList.add('is-wrong');
    }
    // The card can only be flipped once an option has been picked.
    els.card.setAttribute('aria-disabled', String(!answered));
  }

  function pick(k) {
    if (!isMc() || els.studyMain.hidden) return;
    const slot = choiceSlots[pos];
    if (!slot || slot.picked !== null || k < 0 || k >= slot.options.length) return;
    const choice = slot.options[k];
    record(choice === deck[pos]);   // first, so Undo saves the state before the pick
    slot.picked = choice;
    paintChoiceState();
    setBadge(deck[pos]);
    updateNav();          // a wrong answer may have added a retry further on
    updateSubbar();
    updateUndo();
    setFlipped(true);     // show the full answer
    els.nextBtn.focus();
  }

  function toggleAnswerStyle() {
    if (exam || mcSize < 2) return;
    answerStyle = answerStyle === 'mc' ? 'flip' : 'mc';
    if (!els.studyMain.hidden) {
      render();
      focusCard();
    } else {
      updateSubbar();
    }
  }

  // ---------- Type your answer (L-05) ----------
  // With typing on, a box below the card takes the answer before flipping. Enter (or Check) flips
  // the card and shows the typed text next to the right one, as they are: nothing is checked or
  // marked, you judge and rate yourself, so a right answer in other words is no problem.
  // What was typed stays while going back and forth in the round; a retry starts empty.
  const TYPING_KEY = 'indexcards:typing';

  function loadTyping() {
    try { return localStorage.getItem(TYPING_KEY) === '1'; } catch { return false; }
  }

  function setTyping(on, save = true) {
    typingOn = Boolean(on);
    els.setupTypeCheck.checked = typingOn;
    if (save) { try { localStorage.setItem(TYPING_KEY, typingOn ? '1' : '0'); } catch { /* not critical */ } }
  }

  function typingActive() {
    return typingOn && !isMc() && !els.studyMain.hidden && deck.length > 0 && Boolean(cards[deck[pos]]);
  }

  const typedKey = () => retrySlots[pos] || deck[pos];

  // Keyboard focus for the card on screen: the answer box while it is waiting for an answer.
  function focusCard() {
    if (typingActive() && !flipped) els.typeInput.focus({ preventScroll: true });
    else els.card.focus();
  }

  function fillText(el, text, empty = '') {
    el.classList.toggle('is-empty', !text);
    el.textContent = text || empty;
  }

  function paintComparison(card, typed) {
    const expected = plainText(choiceText(card)).trim();   // a cloze copy: its hidden text
    els.typeRightLabel.textContent = card.cloze ? 'Hidden text' : card.rev ? 'Question' : 'Answer';
    fillText(els.typeYours, typed.trim(), 'Nothing typed');
    fillText(els.typeRight, expected);
  }

  // Shows the answer box before flipping and both answers side by side after it (or neither, with typing off).
  function paintTypeBox() {
    const on = typingActive();
    els.typeBox.hidden = !on || flipped;
    els.typeCompare.hidden = !on || !flipped;
    els.micBtn.hidden = !on || !Recognition || dictationMode === 'off';
    if (!on) return;
    const card = cards[deck[pos]];
    const text = typedAnswers.get(typedKey()) || '';
    if (els.typeInput.value !== text) els.typeInput.value = text;
    els.typeInput.placeholder = card.cloze ? 'Type the hidden text …' : card.rev ? 'Type the question …' : 'Type your answer …';
    if (flipped) paintComparison(card, text);
  }

  // Enter / Check: flip and show both answers, then the rating keys work on the card.
  function checkTyped() {
    if (!typingActive() || flipped) return;
    stopDictation();
    typedAnswers.set(typedKey(), els.typeInput.value);
    setFlipped(true);
    els.card.focus();
  }

  function toggleTyping() {
    const fromMc = isMc();
    if (fromMc) { answerStyle = 'flip'; setTyping(true); }   // typing replaces the options
    else setTyping(!typingOn);
    if (!typingOn) stopDictation();
    if (els.studyMain.hidden || !deck.length) { updateSubbar(); return; }
    if (fromMc) render();
    else { paintTypeBox(); updateSubbar(); }
    focusCard();
  }

  // ---------- Read aloud (C-07) ----------
  // Optional: reads the card with the browser's own speech (Web Speech API, no library).
  // "button" shows a 🔊 button on the card (and R); "auto" also reads each new question and the
  // answer when the card is flipped. The language is guessed per text from common words and
  // letters (ä ö ü ß → German, …), so English questions and German answers each get a fitting
  // voice. Texts too short to tell (e.g. "SysML") take the language most of the set uses on that
  // side. Voices on the device are preferred over online ones, and a voice for the browser's own
  // region (de-AT before de-DE) over others. State (speechMode, …) is declared with the round state.
  const SPEECH_KEY = 'indexcards:speech';
  const SPEECH_MODES = ['off', 'button', 'auto'];

  const SPEECH_LANGS = {
    de: { words: 'der die das und ist nicht ein eine einen einem eines mit für von zu den dem des im auf sich auch werden wird sind oder wie bei aus nach durch über unter wenn dass kann können man es als noch nur sein welche welcher was wer warum', chars: /[äöüß]/i, gap: 'Lücke' },
    en: { words: 'the and is are of to in that it for with as on be by this which what why how an or from can not does do was were has have its their they there when who', chars: null, gap: 'blank' },
    fr: { words: 'le la les des est et une un du que qui dans pour pas sur sont avec ce cette au aux quel quelle', chars: /[çœàèùêâîô]/i, gap: 'blanc' },
    es: { words: 'el la los las es y un una del que en por para con no se su sus qué cómo cuál son está', chars: /[ñ¿¡]/i, gap: 'espacio' },
    it: { words: 'il lo la gli le è e un una del della che di per con non sono come quale nel nella', chars: null, gap: 'spazio' },
  };
  for (const l of Object.values(SPEECH_LANGS)) l.set = new Set(l.words.split(' '));

  // Scores per language for a text: 1 per common word, 3 for a telling letter.
  function langScores(text) {
    const words = text.toLowerCase().match(/\p{L}+/gu) || [];
    const scores = {};
    for (const [code, l] of Object.entries(SPEECH_LANGS)) {
      let n = 0;
      for (const w of words) if (l.set.has(w)) n++;
      if (l.chars && l.chars.test(text)) n += 3;
      scores[code] = n;
    }
    return scores;
  }

  // The language with the most points, or '' if none has any or two are tied.
  const bestLang = (scores) => {
    const sorted = Object.entries(scores).sort((a, b) => b[1] - a[1]);
    return sorted[0][1] > 0 && sorted[0][1] > sorted[1][1] ? sorted[0][0] : '';
  };

  // The language most of the set uses for questions ('q') and answers ('a'), worked out once per set.
  let setLangCache = { cards: null, q: '', a: '' };
  function setLangs() {
    if (setLangCache.cards === cards) return setLangCache;
    const totals = { q: {}, a: {} };
    for (const c of cards) {
      if (!c || c.rev) continue;   // reversed copies hold the same texts
      for (const [field, text] of [['q', c.question], ['a', c.answer]]) {
        const sc = langScores(String(text || ''));
        for (const k in sc) totals[field][k] = (totals[field][k] || 0) + sc[k];
      }
    }
    setLangCache = { cards, q: bestLang(totals.q), a: bestLang(totals.a) };
    return setLangCache;
  }

  const browserLang = () => (navigator.language || 'en').toLowerCase().split('-')[0];

  // field: 'q' or 'a', which part of the set's cards the text comes from.
  function textLang(text, field) {
    const sc = langScores(text);
    const sorted = Object.values(sc).sort((a, b) => b - a);
    if (sorted[0] >= 2 && sorted[0] - sorted[1] >= 2) return bestLang(sc);   // sure enough on its own
    return setLangs()[field] || bestLang(sc) || browserLang();
  }

  const voiceLang = (v) => v.lang.replace('_', '-').toLowerCase();

  function pickVoice(lang) {
    const voices = speechSynthesis.getVoices().filter((v) => voiceLang(v).split('-')[0] === lang);
    if (!voices.length) return null;
    const region = (navigator.languages || [navigator.language || ''])
      .map((l) => l.toLowerCase()).find((l) => l.startsWith(`${lang}-`));
    const score = (v) => (v.localService ? 4 : 0) + (region && voiceLang(v) === region ? 2 : 0) + (v.default ? 1 : 0);
    return voices.slice().sort((a, b) => score(b) - score(a))[0];
  }

  // What is read for a side: the text as shown (formatting removed, formulas as written), with
  // cloze gaps said as a word ("Lücke", "blank", …) and their hint after it.
  function speechText(text, lang) {
    let t = plainText(String(text || ''));
    t = t.replace(/[*_`#>|]+/g, ' ').replace(/\$+/g, ' ');
    const gapWord = (SPEECH_LANGS[lang] || SPEECH_LANGS.en).gap;
    t = t.replace(/\[(…|\.\.\.)\]/g, ` ${gapWord} `).replace(/\[([^\]\n]+)\]/g, ` ${gapWord} ($1) `);
    return t.replace(/\s+/g, ' ').trim();
  }

  // Long texts in pieces of whole sentences: Chrome stops a single long utterance after ~15 s.
  function speechChunks(t) {
    const parts = t.match(/[^.!?;:]+[.!?;:]*\s*|[.!?;:]+\s*/g) || [t];
    const out = [];
    let cur = '';
    for (const part of parts) {
      if (cur && (cur + part).length > 200) { out.push(cur.trim()); cur = ''; }
      cur += part;
    }
    if (cur.trim()) out.push(cur.trim());
    return out;
  }

  function paintSpeakBtns() {
    const card = cards[deck[pos]];
    for (const [btn, side] of [[els.speakFront, 'front'], [els.speakBack, 'back']]) {
      const word = (side === 'front') === !(card && card.rev) ? 'question' : 'answer';
      const on = speakingSide === side;
      btn.setAttribute('aria-pressed', String(on));
      btn.setAttribute('aria-label', on ? 'Stop reading aloud' : `Read the ${word} aloud`);
      btn.title = on ? 'Stop reading (R)' : 'Read aloud (R)';
    }
  }

  function stopSpeech() {
    if (!speechOk) return;
    speechRun++;
    if (speakingSide !== null || speechSynthesis.speaking || speechSynthesis.pending) speechSynthesis.cancel();
    speakingSide = null;
    paintSpeakBtns();
  }

  function speakSide(side) {
    if (!speechOk || speechMode === 'off' || els.studyMain.hidden || !deck.length) return false;
    const card = cards[deck[pos]];
    if (!card) return false;
    stopSpeech();
    stopDictation();   // the microphone would hear the voice
    const front = side === 'front';
    const raw = front ? card.question : card.answer;
    const field = front === !card.rev ? 'q' : 'a';
    const lang = textLang(plainText(String(raw || '')), field);
    const text = speechText(raw, lang);
    if (!text) return false;
    const run = ++speechRun;
    const voice = pickVoice(lang);
    const chunks = speechChunks(text);
    chunks.forEach((chunk, i) => {
      const u = new SpeechSynthesisUtterance(chunk);
      u.lang = voice ? voice.lang : lang;
      if (voice) u.voice = voice;
      if (i === chunks.length - 1) {
        const done = () => {
          if (run !== speechRun) return;
          speakingSide = null;
          paintSpeakBtns();
          if (front && !flipped) autoDictate();
        };
        u.onend = done;
        u.onerror = done;
      }
      speechSynthesis.speak(u);
    });
    speakingSide = side;
    paintSpeakBtns();
    return true;
  }

  // 🔊 button or R: reads the side on screen, or stops if that side is being read.
  function toggleSpeech() {
    if (speechMode === 'off') return;
    const side = flipped ? 'back' : 'front';
    if (speakingSide === side) stopSpeech();
    else speakSide(side);
  }

  function loadSpeechMode() {
    try { return localStorage.getItem(SPEECH_KEY) || 'off'; } catch { return 'off'; }
  }

  function setSpeechMode(mode, save = true) {
    speechMode = speechOk && SPEECH_MODES.includes(mode) ? mode : 'off';
    els.speechSelect.value = speechMode;
    els.speechSelect.disabled = !speechOk;
    if (!speechOk) els.speechSelect.closest('label').title = 'This browser can’t read text aloud.';
    document.body.classList.toggle('speech-off', speechMode === 'off');
    if (speechMode === 'off') stopSpeech();
    if (save && speechOk) { try { localStorage.setItem(SPEECH_KEY, speechMode); } catch { /* not critical */ } }
  }

  // ---------- Speak your answer (C-08) ----------
  // Optional: fills the answer box (L-05) from the microphone with the browser's own speech
  // recognition (Web Speech API, no library; Chrome, Edge and Safari have it, Firefox doesn't).
  // "button" shows a 🎤 button next to Check (and M / Alt+M); "auto" also starts listening on
  // each new question, after reading it aloud if that is on. Spoken words are added after what
  // is already in the box, live while speaking, so they can be corrected before checking.
  // The language is the one the expected answer is written in (see textLang), with the
  // browser's own region if it has one for it. Reading aloud stops the microphone and the
  // other way round, so it never hears its own voice. The browser keeps the audio; we don't.
  const DICTATION_KEY = 'indexcards:dictation';
  const DICTATION_REGIONS = { de: 'de-DE', en: 'en-US', fr: 'fr-FR', es: 'es-ES', it: 'it-IT' };

  function dictationLang(card) {
    const lang = textLang(plainText(choiceText(card)), card.rev ? 'q' : 'a');
    const region = (navigator.languages || [navigator.language || ''])
      .find((l) => l.toLowerCase().startsWith(`${lang}-`));
    return region || DICTATION_REGIONS[lang] || lang;
  }

  function setDictateStatus(msg, error = false) {
    els.dictateStatus.textContent = msg;
    els.dictateStatus.hidden = !msg;
    els.dictateStatus.classList.toggle('is-error', Boolean(msg) && error);
  }

  function paintMicBtn() {
    const on = recognizer !== null;
    els.micBtn.setAttribute('aria-pressed', String(on));
    els.micBtn.setAttribute('aria-label', on ? 'Stop listening' : 'Speak your answer');
    els.micBtn.title = on ? 'Stop listening (Alt+M)' : 'Speak your answer (Alt+M)';
  }

  const DICTATION_ERRORS = {
    'not-allowed': 'The microphone is blocked. Allow it for this page in the browser’s site settings.',
    'service-not-allowed': 'Speech recognition isn’t allowed in this browser.',
    'audio-capture': 'No microphone was found.',
    'network': 'Speech recognition needs an internet connection in this browser.',
    'language-not-supported': 'Speech recognition doesn’t support the language of this answer.',
    'no-speech': 'Didn’t hear anything. Press 🎤 to try again.',
  };

  // Stops listening; what was heard so far stays in the box. clearStatus=false keeps an error shown.
  function stopDictation(clearStatus = true) {
    if (clearStatus) setDictateStatus('');
    if (!recognizer) return;
    const r = recognizer;
    recognizer = null;
    r.onresult = r.onerror = r.onend = null;
    try { r.abort(); } catch { /* already stopped */ }
    if (els.typeInput.placeholder.startsWith('Listening')) els.typeInput.placeholder = els.typeInput.dataset.placeholder || '';
    paintMicBtn();
  }

  function startDictation() {
    if (!Recognition || dictationMode === 'off' || !typingActive() || flipped) return;
    stopSpeech();
    stopDictation();
    const card = cards[deck[pos]];
    const r = new Recognition();
    r.lang = dictationLang(card);
    r.continuous = true;
    r.interimResults = true;
    const box = els.typeInput;
    const base = box.value.replace(/\s+$/, '');
    const key = typedKey();
    r.onresult = (e) => {
      if (recognizer !== r) return;
      let heard = '';
      for (let i = 0; i < e.results.length; i++) heard += e.results[i][0].transcript;
      heard = heard.replace(/\s+/g, ' ').trim();
      box.value = base && heard ? `${base} ${heard}` : base || heard;
      typedAnswers.set(key, box.value);
      box.scrollTop = box.scrollHeight;
    };
    r.onerror = (e) => {
      if (recognizer !== r) return;
      stopDictation(false);
      if (e.error !== 'aborted') setDictateStatus(DICTATION_ERRORS[e.error] || 'Speech recognition stopped.', e.error !== 'no-speech');
    };
    r.onend = () => { if (recognizer === r) stopDictation(); };   // browsers stop after a pause
    try { r.start(); } catch { setDictateStatus('Speech recognition couldn’t start.', true); return; }
    recognizer = r;
    box.dataset.placeholder = box.placeholder;
    box.placeholder = 'Listening … speak your answer';
    setDictateStatus(`🎤 Listening (${r.lang}) · press 🎤 or Enter to stop`);
    paintMicBtn();
    box.focus({ preventScroll: true });
  }

  // 🎤 button, M or Alt+M: start or stop. Turns the answer box on if it was off.
  function toggleDictation() {
    if (!Recognition || dictationMode === 'off') return;
    if (recognizer) { stopDictation(); return; }
    if (!typingOn || isMc()) toggleTyping();
    startDictation();
  }

  // A new question with "Automatically": listen (only once the box is showing and nothing is read).
  function autoDictate() {
    if (dictationMode === 'auto' && speakingSide === null) startDictation();
  }

  function loadDictationMode() {
    try { return localStorage.getItem(DICTATION_KEY) || 'off'; } catch { return 'off'; }
  }

  function setDictationMode(mode, save = true) {
    dictationMode = Recognition && SPEECH_MODES.includes(mode) ? mode : 'off';
    els.dictationSelect.value = dictationMode;
    els.dictationSelect.disabled = !Recognition;
    if (!Recognition) els.dictationSelect.closest('label').title = 'This browser has no speech recognition (try Chrome, Edge or Safari).';
    document.body.classList.toggle('dictation-off', dictationMode === 'off');
    if (dictationMode === 'off') stopDictation();
    if (save && dictationMode !== 'off' && !typingOn) setTyping(true);   // speaking fills the answer box
    if (save && Recognition) { try { localStorage.setItem(DICTATION_KEY, dictationMode); } catch { /* not critical */ } }
    if (!els.studyMain.hidden && deck.length) paintTypeBox();
  }

  // ---------- Undo last rating ----------
  // Before every rating (✓/✗ or a multiple-choice pick) the round state is saved. Undo puts it
  // back exactly: score, review list, waiting retries and the card's position, then returns to
  // that card so it can be rated again. Several undos in a row go further back. The stack is
  // cleared when a new round starts, Shuffle re-orders the round, or an exam is handed in.
  const UNDO_LIMIT = 50;

  // kind: 'rate' (a rating or multiple-choice pick) or 'bury' / 'suspend' (the card was hidden).
  function pushUndo(isRight, kind = 'rate') {
    const idx = deck[pos];
    undoStack.push({
      kind,
      idx,
      wasSuspended: suspended.has(idx),
      wasBuried: buried.has(idx),
      deck: deck.slice(),
      roundCards: roundCards.slice(),
      pos,
      retrySlots: retrySlots.map((s) => (s ? { ...s } : null)),
      choiceSlots: choiceSlots.map((s) => (s ? { options: s.options.slice(), picked: s.picked } : null)),
      results: new Map(results),
      roundGrades: new Map(roundGrades),
      retryStats: new Map([...retryStats].map(([k, v]) => [k, { ...v }])),
      wrong: new Set(wrong),
      name: cards[deck[pos]].name,
      isRight,
      day: dayKey(new Date()),   // so Undo takes the rating off the right day in the activity heatmap
    });
    if (undoStack.length > UNDO_LIMIT) undoStack.shift();
  }

  const canUndo = () => undoStack.length > 0 && !lastExamShown() && !els.studyView.hidden && els.examSetup.hidden;
  const lastExamShown = () => !exam && mode === 'exam';   // exam handed in: results are final

  function undo() {
    if (!canUndo()) return;
    const snap = undoStack.pop();
    const isRating = snap.kind === 'rate';
    if (isRating) logReview(-1, snap.day, { right: snap.isRight, ms: snap.ms });
    else {
      // Hiding undone: the card gets back the state it had (it may have been buried before it was suspended).
      suspended.delete(snap.idx);
      buried.delete(snap.idx);
      if (snap.wasSuspended) suspended.add(snap.idx);
      if (snap.wasBuried) buried.add(snap.idx);
      saveHidden();
    }
    deck = snap.deck;
    roundCards = snap.roundCards;
    pos = snap.pos;
    retrySlots = snap.retrySlots;
    choiceSlots = snap.choiceSlots;
    results = snap.results;
    roundGrades = snap.roundGrades;
    retryStats = snap.retryStats;
    if (isRating && snap.gradeSaved) {
      if (snap.prevGrade) cardGrades[snap.idx] = snap.prevGrade; else delete cardGrades[snap.idx];
      saveGrades();
    }
    wrong = snap.wrong;
    saveWrong();

    if (els.studyMain.hidden) {
      // Undo from the review page: back to the last card of the round.
      els.summary.hidden = true;
      els.studyMain.hidden = false;
      timerResume();
    }
    render();
    const mc = isMc();
    if (!mc && isRating) setFlipped(true, true);   // the answer was already seen: rate it again straight away
    els.undoStatus.textContent = isRating ? `Rating for card ${snap.name} undone.` : `Card ${snap.name} is back in the round.`;
    if (mc) focusFirstChoice(); else focusCard();
  }

  function updateUndo() {
    const last = undoStack[undoStack.length - 1];
    const show = Boolean(last) && canUndo();
    els.undoRow.classList.toggle('is-off', !show || els.studyMain.hidden);
    els.undoRow.setAttribute('aria-hidden', String(!show || els.studyMain.hidden));
    els.undoBtn.tabIndex = show && !els.studyMain.hidden ? 0 : -1;
    els.summaryUndoBtn.hidden = !show;
    els.undoText.innerHTML = '';
    if (!show) return;
    const mark = document.createElement('span');
    let label;
    if (last.kind === 'rate') {
      const graded = Boolean(last.grade);
      mark.className = graded ? GRADE_MARK[last.grade] : last.isRight ? 'ok' : 'no';
      mark.textContent = graded ? GRADES[last.grade] : last.isRight ? '✓ Right' : '✗ Wrong';
      label = `Undo rating ${graded ? GRADES[last.grade] : last.isRight ? 'right' : 'wrong'} for card ${last.name}`;
      els.summaryUndoBtn.textContent = `↶ Undo last rating (${last.name})`;
    } else {
      mark.textContent = last.kind === 'suspend' ? '⏸️ Suspended' : '💤 Buried';
      label = `Undo hiding card ${last.name}`;
      els.summaryUndoBtn.textContent = `↶ Undo hiding (${last.name})`;
    }
    els.undoText.append(`${last.name}: `, mark);
    if (last.kind === 'rate' && last.leech) {
      const note = document.createElement('span');
      note.className = 'leech';
      note.textContent = last.leech === 'new' ? ' · 🪱 now a leech' : ' · no longer a leech';
      els.undoText.append(note);
    }
    els.undoBtn.setAttribute('aria-label', label);
    els.summaryUndoBtn.setAttribute('aria-label', label);
  }

  // ---------- Retry wrong cards within the round ----------
  // A card rated wrong comes back 3–5 cards later, while the answer is still fresh.
  // If fewer cards are left, it goes to the end of the round.
  const RETRY_MIN_GAP = 3;
  const RETRY_MAX_GAP = 5;

  function queueRetry(idx) {
    const gap = RETRY_MIN_GAP + Math.floor(Math.random() * (RETRY_MAX_GAP - RETRY_MIN_GAP + 1));
    const at = Math.min(pos + 1 + gap, deck.length);
    deck.splice(at, 0, idx);
    retrySlots.splice(at, 0, { result: null });
    choiceSlots.splice(at, 0, null);
    const stats = retryStats.get(idx) || { tries: 0, fixed: false };
    stats.tries++;
    retryStats.set(idx, stats);
  }

  // Removes retries of this card that are still waiting further on
  // (e.g. it was rated again after going back with ←). keepLeech: leave a waiting extra
  // leech showing in place (when a retry is rated, not the card's first showing).
  function dropPendingRetries(idx, keepLeech = false) {
    for (let p = deck.length - 1; p > pos; p--) {
      if (deck[p] === idx && retrySlots[p] && !retrySlots[p].result && !(keepLeech && retrySlots[p].leech)) {
        deck.splice(p, 1);
        retrySlots.splice(p, 1);
        choiceSlots.splice(p, 1);
      }
    }
  }

  // Fisher–Yates shuffle (returns a new array)
  function shuffleArray(input) {
    const arr = input.slice();
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function toggleShuffle() {
    if (exam) return;
    shuffled = !shuffled;
    els.shuffleBtn.setAttribute('aria-pressed', String(shuffled));
    if (els.studyMain.hidden) return; // takes effect when the next round starts

    // Re-order only the cards still to come; retries still waiting are dropped. The cards
    // already had and the one on screen stay where they are (with their ratings and picks),
    // so no card is skipped and none comes up twice.
    const keep = pos + 1;
    const had = new Set(deck.slice(0, keep));
    const rest = roundCards.filter((i) => !had.has(i));
    deck = deck.slice(0, keep).concat(shuffled ? shuffleArray(rest) : rest.sort((a, b) => a - b));
    retrySlots = retrySlots.slice(0, keep).concat(rest.map(() => null));
    choiceSlots = choiceSlots.slice(0, keep).concat(rest.map(() => null));
    undoStack = [];   // the old positions no longer exist
    render();
  }

  // ---------- Hide the card on screen: bury / suspend (X) ----------
  // Hiding takes the card out of the rest of the round right away; it can be undone like a rating.
  // A card already rated earlier in this round (e.g. a retry was on screen) keeps that rating.
  const canHide = () => canEdit();

  function openHideDialog() {
    if (!canHide() || els.hideDialog.open) return;
    els.hideDialogName.textContent = cards[deck[pos]].name;
    els.hideDialog.returnValue = '';
    timerPause();
    els.hideDialog.showModal();
    els.buryBtn.focus();
  }

  function hideCard(how) {
    if (!canHide()) return;
    const idx = deck[pos];
    const name = cards[idx].name;
    unburyIfNewDay();
    pushUndo(null, how);
    if (how === 'suspend') { suspended.add(idx); buried.delete(idx); }
    else if (!suspended.has(idx)) buried.add(idx);
    saveHidden();

    for (let p = deck.length - 1; p >= pos; p--) {
      if (deck[p] !== idx) continue;
      deck.splice(p, 1);
      retrySlots.splice(p, 1);
      choiceSlots.splice(p, 1);
    }
    if (!results.has(idx)) {
      roundCards = roundCards.filter((i) => i !== idx);
      retryStats.delete(idx);
    }
    els.undoStatus.textContent = how === 'suspend'
      ? `Card ${name} suspended.`
      : `Card ${name} buried until tomorrow.`;
    if (pos < deck.length) { render(); focusCard(); }
    else showSummary();
  }

  // The list of hidden cards, each with a button to bring it back.
  function renderHiddenList() {
    els.hiddenList.innerHTML = '';
    const list = cards.map((_, i) => i).filter(isHidden);
    list.forEach((i) => {
      const card = cards[i];
      const li = document.createElement('li');
      li.className = 'hidden-item';
      const text = document.createElement('div');
      text.className = 'hidden-item-text';
      const q = document.createElement('div');
      q.className = 'hidden-item-q';
      if (card.name) {
        const nm = document.createElement('span');
        nm.className = 'missed-name';
        nm.textContent = card.name;
        q.append(nm);
      }
      if (card.rev) {
        const rev = document.createElement('span');
        rev.className = 'missed-name side-rev';
        rev.textContent = '⇄';
        rev.title = 'Reversed card';
        q.append(rev);
      }
      q.append(plainText(card.question));
      q.title = plainText(card.question);
      const tag = document.createElement('div');
      tag.className = 'hidden-tag';
      tag.textContent = suspended.has(i) ? '⏸️ Suspended' : '💤 Buried · back tomorrow';
      text.append(q, tag);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn btn-secondary btn-small';
      btn.dataset.unhide = String(i);
      btn.textContent = 'Bring back';
      btn.setAttribute('aria-label', `Bring back card ${card.name}`);
      li.append(text, btn);
      els.hiddenList.append(li);
    });
    els.hiddenList.hidden = list.length === 0;
    els.hiddenEmpty.hidden = list.length > 0;
    els.unhideAllBtn.hidden = list.length < 2;
  }

  function openHiddenDialog() {
    if (exam || els.hiddenDialog.open) return;
    unburyIfNewDay();
    renderHiddenList();
    els.hiddenStatus.textContent = '';
    timerPause();
    els.hiddenDialog.showModal();
    const first = els.hiddenList.querySelector('button');
    if (first) first.focus();
  }

  function unhide(list) {
    list.forEach((i) => { suspended.delete(i); buried.delete(i); });
    saveHidden();
    els.hiddenStatus.textContent = list.length === 1
      ? `Card ${cards[list[0]].name} is back.`
      : `${list.length} cards are back.`;
    renderHiddenList();
    updateSubbar();
    if (!els.summary.hidden) updateSummaryActions();
    // Keep the keyboard focus in the dialog: on the next card's button, else on Done.
    const next = els.hiddenList.querySelector('button') || els.hiddenDialog.querySelector('button[type="submit"]');
    next.focus();
  }

  // ---------- Search cards (O-03) ----------
  // Keywords match whatever the case and accents ("ubung" finds "Übung", "strasse" finds
  // "Straße"). With several words, a card must contain every one of them, in any of its fields.
  // `map` leads from each letter of `folded` back to its place in `text`, to mark the matches.
  function foldText(text) {
    let folded = '';
    const map = [];
    for (let i = 0; i < text.length;) {
      const ch = String.fromCodePoint(text.codePointAt(i));
      const f = ch.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/ß/g, 'ss');
      for (let k = 0; k < f.length; k++) map.push(i);
      folded += f;
      i += ch.length;
    }
    map.push(text.length);
    return { folded, map };
  }
  const searchTerms = (query) => [...new Set(foldText(query).folded.split(/\s+/).filter(Boolean))];
  const matchesAll = (folded, terms) => terms.every((t) => folded.includes(t));

  // Where the search terms are in `text`: merged [start, end) ranges, in order.
  function matchRanges(text, terms) {
    const { folded, map } = foldText(text);
    const ranges = [];
    terms.forEach((t) => {
      for (let at = folded.indexOf(t); at !== -1; at = folded.indexOf(t, at + 1)) {
        const lastChar = map[at + t.length - 1];
        let k = at + t.length;
        while (map[k] <= lastChar) k++;   // a match ending inside "ß" → "ss" still marks the whole letter
        ranges.push([map[at], map[k]]);
      }
    });
    ranges.sort((a, b) => a[0] - b[0]);
    const merged = [];
    ranges.forEach(([a, b]) => {
      const m = merged[merged.length - 1];
      if (m && a <= m[1]) m[1] = Math.max(m[1], b);
      else merged.push([a, b]);
    });
    return merged;
  }

  // `text` with every search term marked (<mark>).
  function highlight(text, terms) {
    const frag = document.createDocumentFragment();
    let last = 0;
    matchRanges(text, terms).forEach(([a, b]) => {
      if (a > last) frag.append(text.slice(last, a));
      const mark = document.createElement('mark');
      mark.textContent = text.slice(a, b);
      frag.append(mark);
      last = b;
    });
    if (last < text.length) frag.append(text.slice(last));
    return frag;
  }

  // A long answer starts a little before its first match, so the match is visible in two lines.
  function snippetAround(text, terms) {
    const first = matchRanges(text, terms)[0];
    if (!first || first[0] < 60) return text;
    const space = text.lastIndexOf(' ', first[0] - 30);
    return '…' + text.slice(space > first[0] - 60 ? space + 1 : first[0] - 30);
  }

  // While studying: search every card of the set (hidden ones too) and jump to a card in this
  // round. Not during an exam.
  const SEARCH_MAX = 50;      // results shown at most
  let searchIndex = [];       // per card of the set: { b, name, q, a, folded } (plain text)
  const canSearch = () => !exam && !els.studyView.hidden && !els.studyMain.hidden && deck.length > 0;

  function openSearch() {
    if (!canSearch() || els.searchDialog.open) return;
    searchIndex = setCards.map((c, b) => {
      const name = c.name || '';
      const q = plainText(clozeFull(c.question));
      const a = plainText(c.answer);
      return { b, name, q, a, folded: foldText(`${name}\n${q}\n${a}`).folded };
    });
    timerPause();
    els.searchDialog.showModal();
    els.searchInput.focus();
    els.searchInput.select();   // the last search stays, ready to be typed over
    renderSearch();
  }

  // Position in this round for a card of the set: its next showing from here on, else the
  // closest one before (with both directions a card comes twice); -1 if it isn't in the round.
  function deckPosOf(b) {
    let before = -1;
    for (let p = 0; p < deck.length; p++) {
      if (cards[deck[p]].base !== b) continue;
      if (p >= pos) return p;
      before = p;
    }
    return before;
  }

  function notInRoundTag(b) {
    const copies = cards.map((_, i) => i).filter((i) => cards[i].base === b);
    if (copies.length && copies.every(isHidden)) {
      return copies.some((i) => suspended.has(i)) ? '⏸️ Suspended · not in this round' : '💤 Buried until tomorrow · not in this round';
    }
    return 'Not in this round';
  }

  function renderSearch() {
    const terms = searchTerms(els.searchInput.value);
    els.searchResults.innerHTML = '';
    if (!terms.length) {
      const n = setCards.length;
      els.searchCount.textContent = `Type a keyword to search the ${n} card${n === 1 ? '' : 's'} of this set.`;
      return;
    }
    const hits = searchIndex.filter((e) => matchesAll(e.folded, terms));
    els.searchCount.textContent = !hits.length ? 'No card matches.'
      : hits.length > SEARCH_MAX ? `${hits.length} cards match, showing the first ${SEARCH_MAX}. Add a word to narrow it down.`
      : `${hits.length} card${hits.length === 1 ? ' matches' : 's match'}.`;
    hits.slice(0, SEARCH_MAX).forEach((e) => {
      const p = deckPosOf(e.b);
      const li = document.createElement('li');
      const hit = document.createElement(p === -1 ? 'div' : 'button');
      hit.className = 'search-hit';
      if (p !== -1) { hit.type = 'button'; hit.dataset.pos = String(p); }
      const q = document.createElement('div');
      q.className = 'search-hit-q';
      if (e.name) {
        const nm = document.createElement('span');
        nm.className = 'missed-name';
        nm.append(highlight(e.name, terms));
        q.append(nm);
      }
      q.append(highlight(e.q, terms));
      const a = document.createElement('div');
      a.className = 'search-hit-a';
      a.append(highlight(p === -1 ? e.a : snippetAround(e.a, terms), terms));
      const tag = document.createElement('span');
      tag.className = 'search-hit-tag';
      tag.textContent = p === -1 ? notInRoundTag(e.b)
        : p === pos ? 'On screen now'
        : `→ Card ${p + 1} of ${deck.length}${p < pos ? ' (had already)' : ''}`;
      hit.append(q, a, tag);
      li.append(hit);
      els.searchResults.append(li);
    });
  }

  function goToSearchHit(hit) {
    const p = Number(hit.dataset.pos);
    if (Number.isInteger(p) && p >= 0 && p < deck.length && p !== pos) { pos = p; render(); }
    els.searchDialog.close();
  }

  // ---------- Browse all cards ----------
  // Every card of the set in one list, in the order of the file: question, pictures and answer.
  // Opened from the home page (the set in the text box) or while studying (the set of the round,
  // with ★ starred and ⊘ hidden cards marked, and a jump to a card that is in the round).
  // "Answers shown" folds all answers away to test yourself; each one opens on its own.
  let browseItems = [];      // [{ c: card of the set, b: index in the set, folded: search text }]
  let browseFrom = 'setup';  // view to go back to
  let browseAnswers = true;
  let browseStars = null;    // { list: study copies of the set, set: starred indices, save() } for the ☆ buttons
  const canBrowse = () => !exam && !els.studyView.hidden && !els.studyMain.hidden && setCards.length > 0;

  // Cloze question in the list: every gap hidden as [hint] / […]; the answer shows them filled in.
  const browseQuestion = (q) => q.replace(CLOZE_RE, (_, n, t, hint) => `**[${(hint || '').trim() || '…'}]**`);
  const browseAnswer = (c) => (hasCloze(c.question)
    ? [c.question.replace(CLOZE_RE, (_, n, t) => boldGap(t)), c.answer].filter((t) => t && t.trim()).join('\n\n')
    : c.answer);

  function openBrowse(from) {
    let set;
    if (from === 'study') {
      if (!canBrowse()) return;
      set = setCards;
      timerPause();
    } else {
      absorbProgress();   // a card file with progress pasted a moment ago
      try {
        set = parseCards(els.input.value).parsed;
        loadChapterSel(set);
        showError('');
      } catch (e) {
        showError(e.message);
        els.input.focus();
        return;
      }
      if (set.some((c) => hasMath(c.question) || hasMath(c.answer))) ensureKatex();
    }
    browseFrom = from;
    browseStars = browseStarContext(set);
    // Like every mode, the list keeps to the chapters picked on the home page (none = all).
    const items = set.map((c, b) => ({
      c, b, folded: foldText(`${c.name || ''}\n${plainText(clozeFull(c.question))}\n${plainText(c.answer)}`).folded,
    }));
    browseItems = chapterSel.size ? items.filter(({ c }) => chapterSel.has(chapterOfName(c.name))) : items;
    els.browseFilter.value = '';
    els.browseTitle.textContent = `${chapterText() || 'All cards'} (${browseItems.length})`;
    renderBrowse();
    showView('browse');
    els.browseBackBtn.focus();
  }

  // `jumpTo`: position in the round to show (from "Study from here →"), else the card stays as it was.
  function closeBrowse(jumpTo = -1) {
    if (browseFrom === 'study') {
      showView('study');
      timerResume();
      updateSubbar();   // stars set or removed in the list: "★ n starred" above the card
      paintStar();
      if (Number.isInteger(jumpTo) && jumpTo >= 0 && jumpTo < deck.length && jumpTo !== pos) { pos = jumpTo; render(); }
      focusCard();
    } else {
      showView('setup');
      els.setupBrowseBtn.focus();
    }
  }

  function browsePicture(src, alt) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'browse-pic';
    btn.setAttribute('aria-label', `Enlarge: ${alt}`);
    const img = document.createElement('img');
    img.loading = 'lazy';
    img.alt = alt;
    img.onerror = () => {
      const err = document.createElement('p');
      err.className = 'browse-pic-err';
      err.textContent = src.startsWith('data:') ? '⚠ The embedded picture could not be displayed.' : `⚠ Picture not found: ${src}`;
      btn.replaceWith(err);
    };
    img.src = src;
    btn.append(img);
    return btn;
  }

  // Stars in the list (☆ on every card). They are the same stars as on the study card: saved per
  // card set and card direction, so the list works on the stars of the direction chosen on the
  // home page. Opened while studying (or for the set that was studied last) it changes the stars
  // of the round directly; otherwise it reads and writes the saved stars of that set.
  function browseStarContext(set) {
    if (browseFrom === 'study') return { list: cards, set: starred, save: saveStarred };
    const list = studyCardsFor(set);
    const key = keyFor(list);
    if (key === storageKey) return { list: cards, set: starred, save: saveStarred };
    const sKey = key.replace(':wrong:', ':starred:');
    let own = new Set();
    try {
      const s = JSON.parse(localStorage.getItem(sKey) || '[]');
      if (Array.isArray(s)) own = new Set(s.filter((i) => Number.isInteger(i) && i >= 0 && i < list.length));
    } catch { /* nothing starred */ }
    const save = () => {
      try {
        if (own.size) localStorage.setItem(sKey, JSON.stringify([...own]));
        else localStorage.removeItem(sKey);
      } catch { /* storage unavailable: the stars last for this visit */ }
    };
    return { list, set: own, save };
  }

  // Study copies of card b of the set (two with ⇄ Both directions, one per gap for cloze cards).
  const browseCopies = (b) => browseStars.list.reduce((a, c, i) => (c.base === b ? a.concat(i) : a), []);
  const browseIsStarred = (b) => browseCopies(b).some((i) => browseStars.set.has(i));
  const browseStarCount = () => browseItems.filter(({ b }) => browseIsStarred(b)).length;

  function paintBrowseStar(btn, b) {
    const on = browseIsStarred(b);
    btn.setAttribute('aria-pressed', String(on));
    btn.textContent = on ? '★' : '☆';
    btn.setAttribute('aria-label', on ? `Remove the star from card ${b + 1}` : `Star card ${b + 1}`);
    btn.title = on ? 'Starred: click to remove the star' : 'Star this card to study it with ★ Study starred';
  }

  // Starring a card stars all its copies; a card with any star loses all of them.
  function toggleBrowseStar(btn) {
    const b = Number(btn.dataset.b);
    const copies = browseCopies(b);
    if (!copies.length) return;
    const on = !copies.some((i) => browseStars.set.has(i));
    copies.forEach((i) => { if (on) browseStars.set.add(i); else browseStars.set.delete(i); });
    browseStars.save();
    paintBrowseStar(btn, b);
    applyBrowseFilter();
  }

  // Hidden state and position in the round of a card of the set (only while studying).
  function browseState(b) {
    if (browseFrom !== 'study') return { hidden: '', p: -1 };
    const copies = cards.map((_, i) => i).filter((i) => cards[i].base === b);
    const allHidden = copies.length > 0 && copies.every(isHidden);
    const hidden = !allHidden ? '' : copies.some((i) => suspended.has(i)) ? '⏸️ Suspended' : '💤 Buried';
    return { hidden, p: deckPosOf(b) };
  }

  function renderBrowse() {
    els.browseList.innerHTML = '';
    browseItems.forEach(({ c, b }) => {
      const li = document.createElement('li');
      li.className = 'browse-item';
      li.dataset.b = String(b);

      const head = document.createElement('div');
      head.className = 'browse-head';
      const star = document.createElement('button');
      star.type = 'button';
      star.className = 'browse-star';
      star.dataset.b = String(b);
      paintBrowseStar(star, b);
      head.append(star);
      const num = document.createElement('span');
      num.className = 'browse-num';
      num.textContent = `#${b + 1}`;
      head.append(num);
      if (c.name && c.name !== String(c.src + 1)) {
        const nm = document.createElement('span');
        nm.className = 'browse-name';
        nm.textContent = c.name;
        head.append(nm);
      }
      if (hasCloze(c.question)) {
        const t = document.createElement('span');
        t.className = 'browse-tag';
        t.textContent = '[…] Cloze';
        head.append(t);
      }
      const st = browseState(b);
      if (st.hidden) {
        const t = document.createElement('span');
        t.className = 'browse-tag';
        t.textContent = st.hidden;
        head.append(t);
      }
      if (st.p !== -1) {
        const go = document.createElement('button');
        go.type = 'button';
        go.className = 'btn btn-ghost btn-small browse-go';
        go.dataset.pos = String(st.p);
        go.textContent = st.p === pos ? 'On screen now' : 'Study from here →';
        go.setAttribute('aria-label', `Go to card ${b + 1} in this round`);
        head.append(go);
      }

      const q = document.createElement('div');
      q.className = 'browse-q';
      const qText = document.createElement('div');
      qText.className = 'card-text';
      setText(qText, browseQuestion(c.question));
      q.append(qText);
      if (c.image) q.append(browsePicture(c.image, `Picture for question ${b + 1}`));

      const a = document.createElement('details');
      a.className = 'browse-a';
      a.open = browseAnswers;
      const sum = document.createElement('summary');
      sum.textContent = 'Answer';
      const aText = document.createElement('div');
      aText.className = 'card-text';
      setText(aText, browseAnswer(c));
      a.append(sum, aText);
      if (c.answerImage && c.answerImage !== c.image) a.append(browsePicture(c.answerImage, `Picture for answer ${b + 1}`));

      li.append(head, q, a);
      els.browseList.append(li);
    });
    applyBrowseFilter();
  }

  function applyBrowseFilter() {
    const terms = searchTerms(els.browseFilter.value);
    const total = browseItems.length;
    let shown = 0;
    [...els.browseList.children].forEach((li, k) => {
      const ok = !terms.length || matchesAll(browseItems[k].folded, terms);
      li.hidden = !ok;
      if (ok) shown++;
    });
    els.browseEmpty.hidden = shown > 0;
    const nStar = browseStarCount();
    els.browseCount.textContent = !terms.length
      ? `${total} card${total === 1 ? '' : 's'}${chapterSel.size ? ` in ${chapterText()}` : ' in this set'}${nStar ? ` · ★ ${nStar} starred` : ''}${browseAnswers ? '' : ' · tap “Answer” to open one'}`
      : shown ? `${shown} of ${total} card${total === 1 ? '' : 's'} match` : '';
  }

  function setBrowseAnswers(on) {
    browseAnswers = on;
    els.browseAnswersBtn.setAttribute('aria-pressed', String(on));
    els.browseAnswersBtn.textContent = on ? '👁 Answers shown' : '🙈 Answers hidden';
    els.browseList.querySelectorAll('details.browse-a').forEach((d) => { d.open = on; });
    applyBrowseFilter();
  }

  // In the card editor: show only the cards with all keywords (Markdown marks are ignored).
  function applyEditorSearch() {
    const terms = searchTerms(els.editorSearch.value);
    let shown = 0;
    [...els.editorList.children].forEach((li, i) => {
      const c = editorCards[i];
      const ok = !terms.length || Boolean(c && matchesAll(
        foldText(`${c.name}\n${c.question}\n${c.answer}`.replace(/[*_`]/g, '')).folded, terms));
      li.hidden = !ok;
      if (ok) shown++;
    });
    const total = editorCards.length;
    els.editorSearchCount.textContent = !terms.length ? ''
      : shown ? `${shown} of ${total} card${total === 1 ? '' : 's'}` : 'No card matches';
  }

  function clearEditorSearch() {
    if (!els.editorSearch.value) return;
    els.editorSearch.value = '';
    applyEditorSearch();
  }
