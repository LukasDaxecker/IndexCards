// Index Cards – js/core.js
// Elements, state, formatting (Markdown + formulas), round timer, exam mode,
// saved progress (wrong cards, grades, leeches, quick sessions, hidden and starred cards)
// and importing Anki, cloze and spreadsheet cards.
//
// The app is split into plain scripts that index.html loads in order (core, sets,
// editor, study, events). They share their top-level names, so no build step is
// needed and the app still runs when index.html is opened as a local file.
// Code is indented as if inside a block, as it was in the single-file version.
'use strict';

  const $ = (id) => document.getElementById(id);
  const els = {
    setupView: $('setup-view'),
    directionDesc: $('direction-desc'),
    directionSelect: $('direction-select'),
    statsView: $('stats-view'),
    browseView: $('browse-view'),
    browseBackBtn: $('browse-back-btn'),
    browseTitle: $('browse-title'),
    browseFilter: $('browse-filter'),
    browseFilterClear: $('browse-filter-clear'),
    browseAnswersBtn: $('browse-answers-btn'),
    browseCount: $('browse-count'),
    browseList: $('browse-list'),
    browseEmpty: $('browse-empty'),
    browseBtn: $('browse-btn'),
    setupBrowseBtn: $('setup-browse-btn'),
    helpView: $('help-view'),
    statsBtn: $('stats-btn'),
    helpBtn: $('help-btn'),
    statsBackBtn: $('stats-back-btn'),
    helpBackBtn: $('help-back-btn'),
    todayStrip: $('today-strip'),
    todayGoal: $('today-goal'),
    todayBar: $('today-bar'),
    todayFill: $('today-fill'),
    todayStreak: $('today-streak'),
    sideFront: $('side-front'),
    sideBack: $('side-back'),
    dirLabel: $('dir-label'),
    chapterLabel: $('chapter-label'),
    chapterField: $('chapter-field'),
    chapterList: $('chapter-list'),
    chapterNote: $('chapter-note'),
    summaryNextChapterBtn: $('summary-next-chapter-btn'),
    activity: $('activity'),
    activitySummary: $('activity-summary'),
    heatmap: $('heatmap'),
    heatmapMonths: $('heatmap-months'),
    heatmapBlock: $('heatmap-block'),
    goalKey: $('goal-key'),
    answerStats: $('answer-stats'),
    answerSummary: $('answer-summary'),
    retentionNow: $('retention-now'),
    retentionTrend: $('retention-trend'),
    answerTimeNow: $('answer-time-now'),
    answerTimeTrend: $('answer-time-trend'),
    retentionChart: $('retention-chart'),
    answerTimeChart: $('answer-time-chart'),
    goalSelect: $('goal-select'),
    goalProgress: $('goal-progress'),
    goalText: $('goal-text'),
    goalBar: $('goal-bar'),
    goalFill: $('goal-fill'),
    streak: $('streak'),
    goalChip: $('goal-chip'),
    goalStatus: $('goal-status'),
    library: $('library'),
    libraryList: $('library-list'),
    mastery: $('deck-mastery'),
    masteryPct: $('mastery-pct'),
    masteryBar: $('mastery-bar'),
    masteryOk: $('mastery-ok'),
    masteryLearning: $('mastery-learning'),
    masteryDetail: $('mastery-detail'),
    libraryStatus: $('library-status'),
    studyView: $('study-view'),
    input: $('json-input'),
    fileInput: $('file-input'),
    error: $('error'),
    loadBtn: $('load-btn'),
    sampleBtn: $('sample-btn'),
    backBtn: $('back-btn'),
    shuffleBtn: $('shuffle-btn'),
    focusBtn: $('focus-btn'),
    focusExitBtn: $('focus-exit-btn'),
    setupQuickBtn: $('setup-quick-btn'),
    setupKnownBtn: $('setup-known-btn'),
    summaryKnownBtn: $('summary-known-btn'),
    prevBtn: $('prev-btn'),
    nextBtn: $('next-btn'),
    progress: $('progress'),
    progressFill: $('progress-fill'),
    subbar: $('subbar'),
    modeLabel: $('mode-label'),
    score: $('score'),
    reviewBtn: $('review-btn'),
    notice: $('notice'),
    studyMain: $('study-main'),
    card: $('card'),
    front: $('card-front'),
    back: $('card-back'),
    question: $('card-question'),
    answer: $('card-answer'),
    nameFront: $('name-front'),
    nameBack: $('name-back'),
    badgeFront: $('badge-front'),
    badgeBack: $('badge-back'),
    rateRow: $('rate-row'),
    undoRow: $('undo-row'),
    undoText: $('undo-text'),
    undoBtn: $('undo-btn'),
    undoStatus: $('undo-status'),
    summaryUndoBtn: $('summary-undo-btn'),
    // hiding cards (bury / suspend)
    hideCardBtn: $('hide-card-btn'),
    // starred cards (O-02)
    starBtn: $('star-btn'),
    starFront: $('star-front'),
    starBack: $('star-back'),
    starredBtn: $('starred-btn'),
    summaryStarredBtn: $('summary-starred-btn'),
    hideDialog: $('hide-dialog'),
    hideDialogName: $('hide-dialog-name'),
    buryBtn: $('bury-btn'),
    hiddenBtn: $('hidden-btn'),
    hiddenDialog: $('hidden-dialog'),
    searchBtn: $('search-btn'),
    searchDialog: $('search-dialog'),
    searchInput: $('search-input'),
    searchCount: $('search-count'),
    searchResults: $('search-results'),
    editorSearch: $('editor-search'),
    editorSearchCount: $('editor-search-count'),
    hiddenList: $('hidden-list'),
    hiddenEmpty: $('hidden-empty'),
    hiddenStatus: $('hidden-status'),
    unhideAllBtn: $('unhide-all-btn'),
    wrongBtn: $('wrong-btn'),
    gradeBtns: [...document.querySelectorAll('#rate-row .btn-grade')],
    rateKeys: $('rate-keys'),
    rightBtn: $('right-btn'),
    flipHint: $('flip-hint'),
    hint: $('card-hint'),
    hintText: $('card-hint-text'),
    hintRow: $('hint-row'),
    hintBtn: $('hint-btn'),
    // multiple choice
    setupMcBtn: $('setup-mc-btn'),
    mcBtn: $('mc-btn'),
    mcHint: $('mc-hint'),
    choices: $('choices'),
    choiceList: $('choice-list'),
    choiceFeedback: $('choice-feedback'),
    // type your answer (L-05)
    typeBtn: $('type-btn'),
    setupTypeCheck: $('setup-type-check'),
    speechSelect: $('speech-select'),
    dictationSelect: $('dictation-select'),
    micBtn: $('mic-btn'),
    dictateStatus: $('dictate-status'),
    speakFront: $('speak-front'),
    speakBack: $('speak-back'),
    typeBox: $('type-box'),
    typeInput: $('type-input'),
    typeCompare: $('type-compare'),
    typeYours: $('type-yours'),
    typeRight: $('type-right'),
    typeRightLabel: $('type-right-label'),
    // review page
    summary: $('summary'),
    summaryTitle: $('summary-title'),
    resultRing: $('result-ring'),
    resultPct: $('result-pct'),
    grade: $('grade'),
    gradeNum: $('grade-num'),
    gradeLabel: $('grade-label'),
    statTime: $('stat-time'),
    statRight: $('stat-right'),
    statWrong: $('stat-wrong'),
    summaryNote: $('summary-note'),
    missed: $('missed'),
    missedTitle: $('missed-title'),
    missedList: $('missed-list'),
    weakest: $('weakest'),
    weakestTitle: $('weakest-title'),
    weakestList: $('weakest-list'),
    weakestStudyBtn: $('weakest-study-btn'),
    summaryReviewBtn: $('summary-review-btn'),
    summaryExamBtn: $('summary-exam-btn'),
    summaryRestartBtn: $('summary-restart-btn'),
    // exam
    setupExamBtn: $('setup-exam-btn'),
    examBtn: $('exam-btn'),
    examSetup: $('exam-setup'),
    examTitle: $('exam-title'),
    examPool: $('exam-pool'),
    examCount: $('exam-count'),
    examCountHint: $('exam-count-hint'),
    examMinutes: $('exam-minutes'),
    examTimeHint: $('exam-time-hint'),
    examError: $('exam-error'),
    gradeTableBody: $('grade-table-body'),
    examHistory: $('exam-history'),
    examSetupHistory: $('exam-setup-history'),
    gradeTableSub: $('grade-table-sub'),
    gradeNeedHead: $('grade-need-head'),
    inputStatus: $('input-status'),
    dropzone: $('dropzone'),
    linkBox: $('link-box'),
    linkForm: $('link-form'),
    linkInput: $('link-input'),
    linkOpenBtn: $('link-open-btn'),
    shareBox: $('share-box'),
    shareLink: $('share-link'),
    copyLinkBtn: $('copy-link-btn'),
    shareBtn: $('share-btn'),
    nativeShareBtn: $('native-share-btn'),
    shareWarn: $('share-warn'),
    shareStatus: $('share-status'),
    examCancelBtn: $('exam-cancel-btn'),
    // pictures
    lightbox: $('lightbox'),
    lightboxImg: $('lightbox-img'),
    lightboxClose: $('lightbox-close'),
    // editor
    editorView: $('editor-view'),
    editorBtn: $('editor-btn'),
    editorBackBtn: $('editor-back-btn'),
    editorCount: $('editor-count'),
    editorNotice: $('editor-notice'),
    editorList: $('editor-list'),
    editorError: $('editor-error'),
    addCardBtn: $('add-card-btn'),
    clearCardsBtn: $('clear-cards-btn'),
    filenameInput: $('filename-input'),
    editorMore: $('editor-more'),
    downloadBtn: $('download-btn'),
    downloadProgressBtn: $('download-progress-btn'),
    editorStudyBtn: $('editor-study-btn'),
    editorExportBtn: $('editor-export-btn'),
    rowTemplate: $('card-row-template'),
    // export & print
    exportBtn: $('export-btn'),
    exportView: $('export-view'),
    exportBackBtn: $('export-back-btn'),
    exportCount: $('export-count'),
    jsonBtn: $('json-btn'),
    jsonProgressBtn: $('json-progress-btn'),
    jsonNote: $('json-note'),
    ankiDeck: $('anki-deck'),
    ankiBtn: $('anki-btn'),
    ankiNote: $('anki-note'),
    printSize: $('print-size'),
    printFlip: $('print-flip'),
    printCutlines: $('print-cutlines'),
    printNames: $('print-names'),
    printBtn: $('print-btn'),
    printStatus: $('print-status'),
    sheets: $('sheets'),
    sheetsInner: $('sheets-inner'),
    // edit the card on screen
    editCardBtn: $('edit-card-btn'),
    editDialog: $('edit-dialog'),
    editForm: $('edit-form'),
    editDialogName: $('edit-dialog-name'),
    editName: $('edit-name'),
    editQuestion: $('edit-question'),
    editDup: $('edit-dup'),
    editAnswer: $('edit-answer'),
    editAnswerLabel: $('edit-answer-label'),
    editError: $('edit-error'),
    editCancelBtn: $('edit-cancel-btn'),
  };

  // Picture elements on each card face
  const figs = {
    front: { body: $('body-front'), fig: $('fig-front'), btn: $('figbtn-front'), img: $('img-front'), err: $('figerr-front') },
    back:  { body: $('body-back'),  fig: $('fig-back'),  btn: $('figbtn-back'),  img: $('img-back'),  err: $('figerr-back') },
  };

  // "Try the sample set": the same cards as sets/example.json (keep both the same).
  // The picture path is relative, so it works as a local file and on GitHub Pages.
  const SAMPLE = {
    "Questions": [
      {
        "name": "1.1",
        "question": "What is **active recall**?",
        "answer": "Trying to bring an answer back from memory *before* looking at it. Every successful attempt makes the memory easier to find next time."
      },
      {
        "name": "1.2",
        "question": "Why should you answer a card in your head before flipping it?",
        "answer": "Because retrieving an answer strengthens memory more than reading it again (the *testing effect*). Flipping first turns the card back into rereading."
      },
      {
        "name": "1.3",
        "question": "What is **spaced repetition**?",
        "answer": "Reviewing a card again just before you would forget it, with the gaps getting longer each time, for example:\n- after 1 day\n- after 3 days\n- after 1 week\n- after 1 month"
      },
      {
        "name": "2.1",
        "question": "How does the forgetting curve describe memory retention?",
        "answer": "Retention drops roughly exponentially with time:\n$$R = e^{-t/S}$$\n*R* = share still remembered, *t* = time since learning, *S* = strength of the memory. Each review increases *S*, so the curve gets flatter.",
        "image": "images/example-forgetting-curve.svg"
      },
      {
        "name": "2.2",
        "question": "What makes a good index card?",
        "answer": "- **one** fact or idea per card\n- a question that has exactly one right answer\n- a short answer in your own words\n- a picture when the topic is visual"
      },
      {
        "name": "2.3",
        "question": "What is *interleaving*?",
        "answer": "Mixing different topics or problem types in one session instead of practising one topic at a time. It feels harder, but you learn to tell the topics apart."
      },
      {
        "name": "2.4",
        "question": "Reviewing just before you would forget is called {{c1::spaced repetition}}; answering from memory before flipping is {{c2::active recall::two words}}.",
        "answer": "A cloze card: each gap number is a card of its own."
      },
      {
        "name": "3.1",
        "question": "Which file format does Index Cards read?",
        "answer": "A JSON file with a `Questions` list:\n```\n{ \"Questions\": [\n  { \"name\": \"1.1\",\n    \"question\": \"…\",\n    \"answer\": \"…\" }\n] }\n```\nCSV, Excel and Anki text exports work too."
      },
      {
        "name": "3.2",
        "question": "Where can you read more about the testing effect?",
        "answer": "For example in the Wikipedia article [Testing effect](https://en.wikipedia.org/wiki/Testing_effect)."
      }
    ]
  };
  const SAMPLE_TEXT = JSON.stringify(SAMPLE, null, 2);

  // ---------- State ----------
  let setCards = [];         // the cards of the set as loaded (what edits change)
  let cards = [];            // the cards studied, original order: copies of `setCards`, flipped round
                             // for the reverse direction; each has `base` (index in setCards) and `rev`
  let direction = 'forward'; // 'forward' (question → answer) | 'reverse' | 'both' (see Card direction)
  let deck = [];             // indices into `cards` for the current round (a card can appear again as a retry)
  let pos = 0;               // position within `deck`
  let roundCards = [];       // the cards of this round, each once (used for the score)
  let retrySlots = [];       // parallel to `deck`: null for a first showing, else { result } for a retry
  let retryStats = new Map();// card index → { tries, fixed } for cards retried this round
  let flipped = false;
  let hintLevel = 0;         // hints shown for the card on screen (0 = none)
  let shuffled = true;       // random card order in every mode (Shuffle off = original order)
  let mode = 'all';          // 'all' | 'review' | 'starred' | 'known' | 'exam'
  let results = new Map();   // card index → 'right' | 'wrong' (first rating this round; counts for the score)
  let roundGrades = new Map(); // card index → 1–4 (Again/Hard/Good/Easy) of that first rating
  let cardGrades = {};       // card index → { g, at, reps, lapses, fails?, leech?, cure? }: last graded rating, saved per card set (L-02, L-10)
  let wrong = new Set();     // card indices currently marked wrong (saved in the browser)
  let storageKey = null;
  let answerStyle = 'flip';  // 'flip' (flip + rate yourself) | 'mc' (multiple choice); exams always flip
  let choiceSlots = [];      // parallel to `deck`: null until shown, then { options: [card indices], picked: card index | null }
  let typingOn = false;      // type the answer before flipping (L-05); remembered in the browser
  const speechOk = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
  let speechMode = 'off';    // read aloud (C-07): 'off' | 'button' | 'auto'; remembered in the browser
  let speakingSide = null;   // 'front' | 'back' while a side is being read, else null
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  let dictationMode = 'off'; // speak your answer (C-08): 'off' | 'button' | 'auto'; remembered in the browser
  let recognizer = null;     // the running SpeechRecognition while listening, else null
  let speechRun = 0;         // bumps on every start/stop, so a stopped reading's end event is ignored
  let typedAnswers = new Map(); // what was typed this round: card index (first showing) or its retry slot → text
  let answerKeys = [];       // normalised answer per card, to keep duplicate answers out of the options
  let mcSize = 0;            // options per question (≤ 4, fewer if the set has fewer different answers)
  let sessionSize = 0;       // cards per session: QUICK_SIZE in a quick session, 0 = all cards
  let covered = new Set();   // card indices already had in earlier quick sessions of this cycle
  let session = null;        // current quick session: { num, seen, of } or { review, of } (null otherwise)
  let quick = { n: 0, last: {} }; // quick sessions started for this set + card index → session it last came up in
  let undoStack = [];        // snapshots of the round taken before each rating, newest last (see Undo)
  let suspended = new Set(); // card indices hidden until brought back (saved in the browser)
  let buried = new Set();    // card indices hidden for the rest of `buriedDay` (saved in the browser)
  let buriedDay = '';        // the day (dayKey) the buried cards belong to
  let starred = new Set();  // card indices marked with a star to study again (saved in the browser, O-02)

  // ---------- Formatting: Markdown + formulas ----------
  // marked (Markdown → HTML) and DOMPurify (removes anything unsafe) load in the background.
  // KaTeX (formulas) only loads once a card actually contains a formula.
  // Until they are ready, cards show the plain text exactly as before.
  //
  // Offline use: each library is first loaded from its copy in vendor/ (next to this file),
  // so formatting and formulas also work without internet, opened as a local file or on the
  // live site. Only if that copy is missing (e.g. only index.html, css/ and js/ were copied) does
  // the page fall back to the CDN.
  const CDN = 'https://cdn.jsdelivr.net/npm/';
  // Versions are pinned, and every jsDelivr file carries its SHA-256 hash (Subresource
  // Integrity): if the CDN ever served a changed file, the browser refuses to run it and
  // cards simply stay plain text. To update a library, change its version and hash here
  // (new hash: https://data.jsdelivr.com/v1/packages/npm/<name>@<version>, prefixed with
  // "sha256-") and push: the "Vendor libraries" GitHub Action (tools/vendor-libs.mjs) then
  // downloads the same version from npm, checks it against this hash and commits it to vendor/.
  // Keep each entry on one line in this form; that script reads them.
  const LIBS = {
    marked: { src: CDN + 'marked@12.0.2/marked.min.js', sri: 'sha256-Ffq85bZYmLMrA/XtJen4kacprUwNbYdxEKd0SqhHqJQ=', local: 'vendor/marked/marked.min.js', global: 'marked' },
    purify: { src: CDN + 'dompurify@3.5.1/dist/purify.min.js', sri: 'sha256-oTvm2KSoEPQolKMRKyGdZC5AMUYQCv7iLZI6CulHbWQ=', local: 'vendor/dompurify/purify.min.js', global: 'DOMPurify' },
    katexJs: { src: CDN + 'katex@0.18.10/dist/katex.min.js', sri: 'sha256-YIumUZCEXpqbaGXsdc1dBPqbwe+GptI+awE0DV9V7uM=', local: 'vendor/katex/katex.min.js', global: 'katex' },
    katexCss: { src: CDN + 'katex@0.18.10/dist/katex.min.css', sri: 'sha256-92rFOR3bNGWvv/nyI5SEHtBl9fRbVETC0SC1EmttVqU=', local: 'vendor/katex/katex.min.css' },
    // SheetJS (Excel files) only loads when an Excel file is opened. Fixed versions are only
    // published on SheetJS's own CDN (no published hash, so no integrity check). The old
    // jsDelivr build (0.18.5) is no longer used as a fallback: it has known security bugs.
    xlsx: { src: 'https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js' },
  };
  let mdReady = false;
  let katexState = 'idle';   // 'idle' | 'loading' | 'ready' | 'failed'

  function loadScript({ src, sri }, cors = true) {
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      if (sri) s.integrity = sri;
      if (cors || sri) s.crossOrigin = 'anonymous';
      s.src = src;
      s.onload = resolve;
      s.onerror = reject;
      document.head.append(s);
    });
  }

  function loadCss({ src, sri }) {
    return new Promise((resolve, reject) => {
      const l = document.createElement('link');
      l.rel = 'stylesheet';
      if (sri) l.integrity = sri;
      if (sri) l.crossOrigin = 'anonymous';
      l.href = src;
      l.onload = resolve;
      l.onerror = () => { l.remove(); reject(); };
      document.head.append(l);
    });
  }

  // Local copy first, then the CDN. The local file gets no crossorigin/integrity attributes:
  // on file:// pages browsers treat those as cross-origin requests and refuse them, and the
  // copy comes from the same place as this page anyway (its hash was checked when it was
  // added). A local file that loads but doesn't define the library (e.g. a 404 page) also
  // counts as missing.
  function loadLib(lib) {
    const remote = () => loadScript(lib);
    if (!lib.local) return remote();
    return loadScript({ src: lib.local }, false)
      .then(() => { if (lib.global && !window[lib.global]) return remote(); })
      .catch(remote);
  }

  function loadLibCss(lib) {
    const remote = () => loadCss(lib);
    return (lib.local ? loadCss({ src: lib.local }).catch(remote) : remote()).catch(() => {});
  }

  // Matches, in this order: things to keep as they are (escaped \$, code blocks, inline code),
  // then $$display$$, \[display\], \(inline\), $inline$.
  // Inline $…$ must not start or end with a space and not be followed by a digit, so "$5 and $10" stays text.
  const MATH_RE = /(\\\$|```[\s\S]*?```|`[^`\n]*`)|\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]|\\\(([\s\S]+?)\\\)|\$(?=\S)((?:[^$\n\\]|\\.)*?\S)\$(?!\d)/g;

  function hasMath(text) {
    MATH_RE.lastIndex = 0;
    let m;
    while ((m = MATH_RE.exec(text))) if (!m[1]) return true;
    return false;
  }

  const escapeHtml = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // mathMode: 'katex' = rendered formula, 'text' = raw $…$, 'anki' = Anki's MathJax \(…\) / \[…\]
  function renderMath(tex, display, mathMode = 'katex') {
    if (mathMode === 'anki') return escapeHtml(display ? `\\[${tex}\\]` : `\\(${tex}\\)`);
    if (mathMode === 'katex' && katexState === 'ready') {
      try {
        return window.katex.renderToString(tex, { displayMode: display, throwOnError: false, output: 'htmlAndMathml' });
      } catch { /* fall through to the raw formula */ }
    }
    const raw = display ? `$$${tex}$$` : `$${tex}$`;
    return mathMode === 'text' ? escapeHtml(raw) : `<code class="tex">${escapeHtml(raw)}</code>`;
  }

  // Elements whose content is raw text: a formula there stays as its plain source.
  const RAW_TEXT_PARENTS = 'style, script, textarea, title, noscript, noembed, noframes, xmp, iframe, plaintext';

  // Markdown text → safe HTML. Formulas are taken out first (so Markdown doesn't touch
  // their _ and *), the rest is converted and sanitised, then the formulas are put back.
  // Security: the markers carry a random tag per call, so card text can't fake one, and
  // formulas are put back through the DOM, only into text. A marker that ended up in an
  // attribute (e.g. a link written as [x]($a$)) gets the formula's plain source back,
  // so no HTML is ever added after DOMPurify has checked it.
  function toHtml(text, { mathMode = 'katex' } = {}) {
    const math = [];
    const tag = crypto.getRandomValues(new Uint32Array(2)).join('');
    const MARKER_RE = new RegExp(`KXMATH${tag}N(\\d+)XK`, 'g');
    const src = text.replace(MATH_RE, (all, keep, d1, d2, i1, i2) => {
      if (keep) return keep;
      math.push({ tex: (d1 ?? d2 ?? i1 ?? i2).trim(), display: d1 !== undefined || d2 !== undefined });
      return `KXMATH${tag}N${math.length - 1}XK`;
    });

    const tpl = document.createElement('template');   // inert: nothing in it runs or loads
    tpl.innerHTML = window.DOMPurify.sanitize(window.marked.parse(src, { gfm: true, breaks: true }));
    if (!math.length) return tpl.innerHTML;

    const source = (n) => { const m = math[n]; return m.display ? `$$${m.tex}$$` : `$${m.tex}$`; };
    const prefix = `KXMATH${tag}N`;
    const texts = [];
    const walker = document.createTreeWalker(tpl.content, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (node.nodeType === Node.TEXT_NODE) {
        if (node.data.includes(prefix)) texts.push(node);
      } else {
        for (const a of [...node.attributes]) {
          if (a.value.includes(prefix)) node.setAttribute(a.name, a.value.replace(MARKER_RE, (_, n) => source(n)));
        }
      }
    }
    texts.forEach((node) => {
      if (node.parentElement?.closest(RAW_TEXT_PARENTS)) {
        node.data = node.data.replace(MARKER_RE, (_, n) => source(n));
        return;
      }
      // Escaped text + KaTeX's own output (or the escaped source when KaTeX isn't there)
      const html = node.data.split(MARKER_RE).map((part, k) => (k % 2
        ? renderMath(math[part].tex, math[part].display, mathMode)
        : escapeHtml(part))).join('');
      const frag = document.createElement('template');
      frag.innerHTML = html;
      node.replaceWith(frag.content);
    });
    return tpl.innerHTML;
  }

  // Resolves when KaTeX is ready (or has failed to load), so callers can wait for it.
  let katexPromise = null;
  function ensureKatex() {
    if (katexPromise) return katexPromise;
    katexState = 'loading';
    loadLibCss(LIBS.katexCss);
    katexPromise = loadLib(LIBS.katexJs)
      .then(() => { katexState = window.katex ? 'ready' : 'failed'; repaint(); })
      .catch(() => { katexState = 'failed'; });
    return katexPromise;
  }

  // Puts a question/answer into an element: formatted if possible, plain text otherwise.
  function setText(el, text) {
    if (mdReady) {
      try {
        el.innerHTML = toHtml(text);
        el.classList.add('md');
        if (hasMath(text)) ensureKatex();
        return;
      } catch { /* fall back to plain text */ }
    }
    el.classList.remove('md');
    el.textContent = text;
  }

  // One-line plain version (for the list of missed cards)
  function plainText(text) {
    if (!mdReady) return text;
    try {
      const div = document.createElement('div');
      div.innerHTML = toHtml(text, { mathMode: 'text' });
      return div.textContent.replace(/\s+/g, ' ').trim();
    } catch {
      return text;
    }
  }

  // Missed cards on the summary page: the question on one line, the correct answer below it
  // (formatted like on the card, so lists, code and formulas stay readable).
  let missedCards = [];      // [{ i: card index, answered: bool }]
  let weakestCards = [];     // [{ i: card index, answered: true, meta: [wrong, rated] }] (P-02)
  function buildMissedList() {
    fillCardList(els.missedList, missedCards);
    fillCardList(els.weakestList, weakestCards);
  }

  function fillCardList(list, items) {
    list.innerHTML = '';
    items.forEach(({ i, answered, meta }) => {
      const card = cards[i];
      if (!card) return;
      const li = document.createElement('li');
      const q = document.createElement('div');
      q.className = 'missed-q';
      if (card.name) {
        const name = document.createElement('span');
        name.className = 'missed-name';
        name.textContent = card.name;
        q.append(name);
      }
      if (card.rev) {
        const rev = document.createElement('span');
        rev.className = 'missed-name side-rev';
        rev.textContent = '⇄';
        rev.title = 'Reversed card';
        q.append(rev);
      }
      q.append(plainText(card.question));
      if (!answered) {
        const tag = document.createElement('span');
        tag.className = 'missed-tag';
        tag.textContent = '(not answered)';
        q.append(tag);
      }
      if (meta) {
        // "✗ 4 of 6 times wrong" (how often the card was rated wrong in all rounds so far)
        const [nWrong, nRated] = meta;
        const m = document.createElement('span');
        m.className = 'weakest-meta';
        const no = document.createElement('span');
        no.className = 'no';
        no.textContent = `✗ ${nWrong}`;
        m.append(no, ` of ${nRated} time${nRated === 1 ? '' : 's'} wrong (${Math.round((nWrong / nRated) * 100)}%)`);
        q.append(m);
      }
      const ans = document.createElement('div');
      ans.className = 'missed-answer';
      const label = document.createElement('span');
      label.className = 'missed-answer-label';
      label.textContent = card.rev ? 'Question' : 'Answer';
      const body = document.createElement('div');
      body.className = 'card-text';
      setText(body, card.answer);
      ans.append(label, body);
      li.append(q, ans);
      list.append(li);
    });
  }

  // Links on the hidden side of the card must not be reachable with Tab.
  function syncLinkTabs() {
    els.question.querySelectorAll('a').forEach((a) => { a.tabIndex = flipped ? -1 : 0; });
    els.answer.querySelectorAll('a').forEach((a) => { a.tabIndex = flipped ? 0 : -1; });
  }

  function paintCardText() {
    const card = cards[deck[pos]];
    if (!card) return;
    setText(els.question, card.question);
    setText(els.answer, card.answer);
    paintHint();
    syncLinkTabs();
  }

  // Called when a library has finished loading: redraw what's on screen (without flipping back).
  function repaint() {
    if (!els.studyView.hidden && !els.studyMain.hidden && deck.length) { paintCardText(); paintChoiceTexts(); }
    if (!els.exportView.hidden && exportCards.length) buildPrintPreview();
    if (!els.summary.hidden && (missedCards.length || weakestCards.length)) buildMissedList();
    if (!els.browseView.hidden && browseItems.length) renderBrowse();
  }

  Promise.all([loadLib(LIBS.marked), loadLib(LIBS.purify)])
    .then(() => {
      if (!window.marked || !window.DOMPurify) return;
      // Links in cards open in a new tab, so the study session stays open.
      window.DOMPurify.addHook('afterSanitizeAttributes', (node) => {
        if (node.tagName === 'A' && node.hasAttribute('href')) {
          node.setAttribute('target', '_blank');
          node.setAttribute('rel', 'noopener noreferrer');
        }
      });
      mdReady = true;
      repaint();
    })
    .catch(() => { /* no local copy and offline: cards stay plain text */ });

  // ---------- Round timer ----------
  // Counts only time while a round is on screen; pauses when the tab is hidden.
  let elapsedMs = 0;
  let runningSince = null;   // performance.now() when the timer last (re)started, or null if paused

  const roundOnScreen = () => !els.studyView.hidden && !els.studyMain.hidden;

  function timerReset() {
    elapsedMs = 0;
    runningSince = document.hidden ? null : performance.now();
  }
  function timerPause() {
    if (runningSince === null) return;
    elapsedMs += performance.now() - runningSince;
    runningSince = null;
  }
  function timerResume() {
    if (runningSince === null && roundOnScreen() && !document.hidden && !els.editDialog.open && !els.hideDialog.open && !els.hiddenDialog.open) runningSince = performance.now();
  }

  // Round time so far, including the running stretch (for answer times, P-08).
  const roundMs = () => elapsedMs + (runningSince === null ? 0 : performance.now() - runningSince);

  // When the card on screen appeared, in round time. Restarts when another card (or round) is shown,
  // not when the same card is drawn again (switching to multiple choice, editing it).
  let cardClock = { deck: null, pos: -1, idx: -1, at: 0 };
  function startCardClock() {
    if (cardClock.deck === deck && cardClock.pos === pos && cardClock.idx === deck[pos]) return;
    cardClock = { deck, pos, idx: deck[pos], at: roundMs() };
  }
  const cardAnswerMs = () => Math.min(ANSWER_CAP_MS, Math.max(0, roundMs() - cardClock.at));

  function formatDuration(ms) {
    const total = Math.round(ms / 1000);
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    const pad = (n) => String(n).padStart(2, '0');
    if (h) return `${h}:${pad(m)}:${pad(s)} h`;
    if (m) return `${m}:${pad(s)} min`;
    return `${s} s`;
  }

  // Countdown display: 9:05 or 1:02:03
  function formatClock(ms) {
    const total = Math.max(0, Math.ceil(ms / 1000));
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    const pad = (n) => String(n).padStart(2, '0');
    return h ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
  }

  // ---------- Exam mode ----------
  // The exam countdown uses the wall clock, so it keeps running when the tab is in the background.
  const EXAM_KEY = 'indexcards:exam';
  const GRADE_LABELS = { 1: 'Sehr gut', 2: 'Gut', 3: 'Befriedigend', 4: 'Genügend', 5: 'Nicht genügend' };
  let exam = null;           // running exam: { limitMs, startedAt, endsAt, interval }
  let lastExam = null;       // finished exam, for the review page: { limitMs, usedMs, timedOut }
  let examSetupFrom = null;  // 'setup' (start page) | 'main' | 'summary' (where Cancel returns to)

  // ≤60 % → 5, ≤70 % → 4, ≤80 % → 3, ≤90 % → 2, above → 1 (uses the exact percentage)
  function gradeFor(pct) {
    if (pct <= 60) return 5;
    if (pct <= 70) return 4;
    if (pct <= 80) return 3;
    if (pct <= 90) return 2;
    return 1;
  }

  function loadExamSettings() {
    try { return JSON.parse(localStorage.getItem(EXAM_KEY) || 'null') || {}; } catch { return {}; }
  }
  function saveExamSettings(s) {
    try { localStorage.setItem(EXAM_KEY, JSON.stringify(s)); } catch { /* not critical */ }
  }

  function showExamError(msg) {
    els.examError.textContent = msg;
    els.examError.hidden = !msg;
  }

  function updateExamHint() {
    const count = Math.floor(Number(els.examCount.value));
    const minutes = Number(els.examMinutes.value);
    els.examTimeHint.textContent = (count >= 1 && minutes > 0)
      ? `≈ ${formatDuration((minutes * 60000) / count)} per question`
      : '';
    renderGradeTable(count >= 1 && count <= activeCards().length ? count : 0);
  }

  // Grade bands: a grade is reached with MORE than `above` percent correct.
  const GRADE_BANDS = [
    { g: 1, range: '> 90 %', above: 90 },
    { g: 2, range: '> 80 – 90 %', above: 80 },
    { g: 3, range: '> 70 – 80 %', above: 70 },
    { g: 4, range: '> 60 – 70 %', above: 60 },
    { g: 5, range: '≤ 60 %', above: null },
  ];

  // Smallest number of right answers (out of n) that is MORE than `above` percent.
  const minRightFor = (above, n) => Math.floor((above * n) / 100) + 1;

  function renderGradeTable(n) {
    els.gradeTableBody.innerHTML = '';
    els.gradeTableSub.textContent = n ? `· for ${n} question${n === 1 ? '' : 's'}` : '';
    els.gradeNeedHead.textContent = n ? 'Right answers' : '';

    GRADE_BANDS.forEach(({ g, range, above }) => {
      const tr = document.createElement('tr');
      tr.dataset.grade = String(g);

      const th = document.createElement('th');
      th.scope = 'row';
      const chip = document.createElement('span');
      chip.className = 'grade-chip';
      chip.textContent = String(g);
      const name = document.createElement('span');
      name.className = 'grade-name';
      name.textContent = GRADE_LABELS[g];
      th.append(chip, name);

      const tdRange = document.createElement('td');
      tdRange.textContent = range;

      const tdNeed = document.createElement('td');
      if (n) {
        if (above === null) {
          const max = minRightFor(60, n) - 1;          // below the threshold for a 4
          tdNeed.textContent = max <= 0 ? '0' : `0 – ${max}`;
        } else {
          const min = minRightFor(above, n);
          const next = GRADE_BANDS.find((b) => b.g === g - 1);
          const max = next ? minRightFor(next.above, n) - 1 : n;
          tdNeed.textContent = min > max ? '—' : min === max ? String(min) : `${min} – ${max}`;
          if (min > max) tdNeed.title = `Not reachable with ${n} questions`;
        }
      }
      tr.append(th, tdRange, tdNeed);
      els.gradeTableBody.append(tr);
    });
  }

  // from: 'setup' when opened from the start page; otherwise worked out from the screen on show.
  function openExamSetup(from) {
    if (exam || !activeCards().length) return;
    timerPause();
    examSetupFrom = from === 'setup' ? 'setup' : els.summary.hidden ? 'main' : 'summary';

    const n = activeCards().length;
    const nHidden = hiddenCount();
    const saved = loadExamSettings();
    const count = Math.min(n, Math.max(1, Math.floor(Number(saved.count)) || Math.min(20, n)));
    els.examCount.max = String(n);
    els.examCount.value = String(count);
    els.examMinutes.value = String(Number(saved.minutes) > 0 ? Number(saved.minutes) : Math.max(1, count));
    els.examCountHint.textContent = `of ${n} in this set`;
    els.examPool.textContent =
      `Questions are drawn at random from ${nHidden ? 'the' : 'all'} ${n} card${n === 1 ? '' : 's'}` +
      (direction === 'both' ? ' (every card once each way)' : direction === 'reverse' ? ' (answer → question)' : '') +
      (nHidden ? `, leaving out ${nHidden} hidden card${nHidden === 1 ? '' : 's'}. ` : '. ') +
      'Flip each card and rate yourself with ✓ Right or ✗ Wrong. Unanswered questions count as wrong.';
    updateExamHint();
    showExamError('');
    renderExamHistory(els.examSetupHistory, false);

    exitFocus();
    els.studyMain.hidden = true;
    stopSpeech();
    stopDictation();
    els.summary.hidden = true;
    els.subbar.hidden = true;
    els.examSetup.hidden = false;
    els.progress.textContent = 'Exam setup';
    els.examCount.focus();
    els.examCount.select();
  }

  function cancelExamSetup() {
    els.examSetup.hidden = true;
    els.subbar.hidden = false;
    if (examSetupFrom === 'setup') {
      // Opened from the start page: go back there instead of revealing the
      // study round that loading the set started behind the exam form.
      timerPause();
      showView('setup');
      els.setupExamBtn.focus();
    } else if (examSetupFrom === 'summary') {
      els.summary.hidden = false;
      els.progress.textContent = `${deck.length} / ${deck.length}`;
      els.summaryTitle.focus();
    } else {
      els.studyMain.hidden = false;
      render();
      timerResume();
      focusCard();
    }
  }

  function submitExamSetup(e) {
    e.preventDefault();
    const n = activeCards().length;
    const count = Math.floor(Number(els.examCount.value));
    const minutes = Number(els.examMinutes.value);
    if (!Number.isFinite(count) || count < 1 || count > n) {
      showExamError(`Choose between 1 and ${n} questions.`);
      els.examCount.focus();
      return;
    }
    if (!Number.isFinite(minutes) || minutes < 0.5 || minutes > 600) {
      showExamError('Enter a time limit between 0.5 and 600 minutes.');
      els.examMinutes.focus();
      return;
    }
    saveExamSettings({ count, minutes });
    startExam(count, minutes);
  }

  function startExam(count, minutes) {
    const picked = shuffleArray(activeCards()).slice(0, count);
    const limitMs = Math.round(minutes * 60000);
    const now = Date.now();
    lastExam = null;
    exam = { limitMs, startedAt: now, endsAt: now + limitMs, interval: null };
    startRound('exam', picked);
    exam.interval = setInterval(examTick, 250);
    examTick();
  }

  function examTick() {
    if (!exam) return;
    if (exam.endsAt - Date.now() <= 0) { finishExam(true); return; }
    updateExamLabel();
  }

  function updateExamLabel() {
    els.modeLabel.classList.add('is-exam');
    if (exam) {
      const remaining = exam.endsAt - Date.now();
      els.modeLabel.textContent = `Exam · ⏱ ${formatClock(remaining)}`;
      els.modeLabel.classList.toggle('is-low', remaining <= 60000);
      els.modeLabel.title = 'Time remaining';
    } else {
      els.modeLabel.textContent = 'Exam finished';
      els.modeLabel.classList.remove('is-low');
      els.modeLabel.title = '';
    }
  }

  function stopExam() {
    if (!exam) return;
    clearInterval(exam.interval);
    exam = null;
  }

  function finishExam(timedOut) {
    if (!exam) return;
    const usedMs = Math.min(exam.limitMs, Date.now() - exam.startedAt);
    lastExam = { limitMs: exam.limitMs, usedMs, timedOut };
    const right = roundCards.filter((i) => results.get(i) === 'right').length;
    const total = roundCards.length;
    const exact = total ? (right / total) * 100 : 0;
    saveExamResult({ at: Date.now(), pct: Math.round(exact * 10) / 10, grade: gradeFor(exact), right, total, usedMs, limitMs: exam.limitMs, timedOut });
    stopExam();
    undoStack = [];   // a handed-in exam is final
    if (els.lightbox.open) els.lightbox.close();
    els.shuffleBtn.disabled = false;
    showSummary();
  }

  function endExamEarly() {
    const unanswered = deck.length - results.size;
    const msg = unanswered
      ? `Hand in the exam now? ${unanswered} question${unanswered === 1 ? ' is' : 's are'} not answered and will count as wrong.`
      : 'Hand in the exam now?';
    if (confirm(msg)) finishExam(false);
  }

  // ---------- Exam history (P-03) ----------
  // Every handed-in exam (also when the time runs out) is saved per card set, oldest first:
  // [{ at, pct, grade, right, total, usedMs, limitMs, timedOut }]. Leaving an exam early is not
  // graded, so it is not saved. The chart shows the grades of the last EXAM_CHART_N exams.
  const EXAM_HISTORY_MAX = 100;
  const EXAM_CHART_N = 20;
  const examsKey = () => storageKey.replace(':wrong:', ':exams:');
  const SVG_NS = 'http://www.w3.org/2000/svg';

  function loadExamHistory() {
    if (!storageKey) return [];
    try {
      const h = JSON.parse(localStorage.getItem(examsKey()) || '[]');
      return Array.isArray(h)
        ? h.filter((e) => e && Number.isFinite(e.at) && Number.isInteger(e.grade) && e.grade >= 1 && e.grade <= 5)
        : [];
    } catch { return []; }
  }

  function saveExamResult(entry) {
    const h = loadExamHistory();
    h.push(entry);
    try { localStorage.setItem(examsKey(), JSON.stringify(h.slice(-EXAM_HISTORY_MAX))); } catch { /* lasts for this visit */ }
  }

  function clearExamHistory() {
    if (!confirm('Delete the exam history of this card set? Your grades so far are removed from this browser.')) return;
    try { localStorage.removeItem(examsKey()); } catch { /* nothing saved anyway */ }
    renderExamHistory(els.examHistory, false);
    renderExamHistory(els.examSetupHistory, false);
    (els.summary.hidden ? els.examCount : els.summaryTitle).focus();
  }

  function svgEl(tag, attrs = {}) {
    const el = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
    return el;
  }

  const examDate = (at, withYear = false) => new Date(at).toLocaleDateString(undefined,
    withYear ? { day: 'numeric', month: 'short', year: 'numeric' } : { day: 'numeric', month: 'short' });
  const examPct = (e) => `${Number.isFinite(e.pct) ? e.pct : '?'}%`;
  const avgGrade = (list) => list.reduce((s, e) => s + e.grade, 0) / list.length;

  // Fills `fig` with the history chart. `justFinished`: the newest exam is the one just handed in,
  // so it is ringed and compared with the one before.
  function renderExamHistory(fig, justFinished) {
    const all = loadExamHistory();
    fig.hidden = all.length === 0;
    if (!all.length) { fig.replaceChildren(); return; }

    const shown = all.slice(-EXAM_CHART_N);
    const best = Math.min(...all.map((e) => e.grade));
    const cap = document.createElement('figcaption');
    const title = document.createElement('span');
    title.className = 'eh-title';
    title.textContent = '📈 Exam history';
    const sum = document.createElement('span');
    sum.className = 'eh-sum';
    sum.textContent = all.length === 1
      ? '1 exam with this set'
      : `${all.length} exams · Ø ${avgGrade(all).toFixed(1)} · best ${best}`;
    cap.append(title, sum);
    const parts = [cap];

    const note = document.createElement('p');
    note.className = 'eh-note';
    if (all.length === 1) {
      note.textContent = justFinished
        ? 'Your first exam with this set. Take more to see your grades over time.'
        : `Last exam: grade ${all[0].grade} (${examPct(all[0])}) on ${examDate(all[0].at, true)}.`;
      parts.push(note);
    } else {
      // Grade 1 at the top, 5 at the bottom; one point per exam, evenly spaced, oldest left.
      const W = 440, H = 150, L = 26, R = 12, T = 10, B = 24;
      const x = (i) => (shown.length === 1 ? (L + W - R) / 2 : L + (i * (W - L - R)) / (shown.length - 1));
      const y = (g) => T + ((g - 1) * (H - T - B)) / 4;
      const svg = svgEl('svg', { class: 'eh-chart', viewBox: `0 0 ${W} ${H}`, role: 'img' });
      for (let g = 1; g <= 5; g++) {
        svg.append(svgEl('line', { class: g === 5 ? 'eh-grid is-fail' : 'eh-grid', x1: L, x2: W - R, y1: y(g), y2: y(g) }));
        const lab = svgEl('text', { class: 'eh-ylab', x: L - 10, y: y(g) + 4, 'text-anchor': 'end' });
        lab.textContent = String(g);
        svg.append(lab);
      }
      svg.append(svgEl('polyline', { class: 'eh-line', points: shown.map((e, i) => `${x(i)},${y(e.grade)}`).join(' ') }));
      shown.forEach((e, i) => {
        const pt = svgEl('circle', { class: 'eh-pt', 'data-grade': e.grade, cx: x(i), cy: y(e.grade), r: 5.5 });
        const tip = svgEl('title');
        tip.textContent = `${examDate(e.at, true)}: grade ${e.grade} · ${examPct(e)} (${e.right} of ${e.total} right)` +
          (e.timedOut ? ' · time ran out' : '');
        pt.append(tip);
        svg.append(pt);
      });
      if (justFinished) {
        const last = shown[shown.length - 1];
        svg.append(svgEl('circle', { class: 'eh-now', cx: x(shown.length - 1), cy: y(last.grade), r: 9 }));
      }
      const first = svgEl('text', { class: 'eh-xlab', x: L, y: H - 6, 'text-anchor': 'start' });
      first.textContent = examDate(shown[0].at);
      const lastLab = svgEl('text', { class: 'eh-xlab', x: W - R, y: H - 6, 'text-anchor': 'end' });
      lastLab.textContent = justFinished ? 'this exam' : examDate(shown[shown.length - 1].at);
      svg.append(first, lastLab);
      svg.setAttribute('aria-label',
        `Grades of the last ${shown.length} exams with this set, oldest first: ` +
        shown.map((e) => `${e.grade} (${examPct(e)}) on ${examDate(e.at)}`).join(', ') + '.');
      parts.push(svg);

      const prev = all[all.length - 2];
      const latest = all[all.length - 1];
      const d = prev.grade - latest.grade;   // positive = better (lower grade)
      note.textContent = justFinished
        ? (d > 0 ? `▲ ${d} grade${d === 1 ? '' : 's'} better than last time (${prev.grade}).`
          : d < 0 ? `▼ ${-d} grade${d === -1 ? '' : 's'} worse than last time (${prev.grade}).`
          : `Same grade as last time (${examPct(prev)} then, ${examPct(latest)} now).`)
        : `Last exam: grade ${latest.grade} (${examPct(latest)}) on ${examDate(latest.at, true)}.`;
      if (all.length > shown.length) note.textContent += ` Showing the last ${shown.length} of ${all.length}.`;
      parts.push(note);
    }

    const actions = document.createElement('div');
    actions.className = 'eh-actions';
    const clear = document.createElement('button');
    clear.type = 'button';
    clear.className = 'btn btn-ghost eh-clear';
    clear.textContent = 'Clear history';
    clear.addEventListener('click', clearExamHistory);
    actions.append(clear);
    parts.push(actions);

    fig.replaceChildren(...parts);
  }

  // ---------- Saving wrong cards (localStorage, per card set) ----------
  function hashString(str) {
    let h = 5381;
    for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0;
    return (h >>> 0).toString(36);
  }

  // Progress is saved per card set, under a key made from all questions and answers.
  const keyFor = (list) => 'indexcards:wrong:' + hashString(list.map((c) => c.question + '\u0000' + c.answer).join('\u0001'));
  const progressKey = () => keyFor(cards);

  function loadWrong() {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || '[]');
      return new Set(saved.filter((i) => Number.isInteger(i) && i >= 0 && i < cards.length));
    } catch {
      return new Set();
    }
  }

  function saveWrong() {
    try {
      localStorage.setItem(storageKey, JSON.stringify([...wrong]));
    } catch {
      /* storage unavailable (e.g. private mode): the list just lasts for this session */
    }
  }

  // ---------- Graded rating (L-02): Again / Hard / Good / Easy ----------
  // Flip cards are rated on four levels like in Anki. Again and Hard count as wrong (the card goes
  // on the review list; only Again brings it back in the round); Good and Easy count as right. Multiple choice
  // rates Good (right pick) or Again (wrong pick); exams keep ✓ / ✗ and are saved as Good / Again.
  // The last grade of every card is saved per card set as { g, at, reps, lapses } so spaced
  // repetition (L-01, later FSRS L-12) can decide when a card comes back.
  const GRADES = { 1: 'Again', 2: 'Hard', 3: 'Good', 4: 'Easy' };
  const GRADE_CLASS = { 1: 'is-wrong', 2: 'is-hard', 3: 'is-right', 4: 'is-easy' };
  const GRADE_MARK = { 1: 'no', 2: 'hard', 3: 'ok', 4: 'easy' };
  const gradesKey = () => storageKey.replace(':wrong:', ':grades:');
  const gradeOf = (isRight) => (isRight ? 3 : 1);   // ✓ / ✗ and multiple choice
  const isWrongGrade = (g) => g <= 2;                // Again and Hard count as wrong

  function loadGrades() {
    try {
      const saved = JSON.parse(localStorage.getItem(gradesKey()) || '{}');
      const out = {};
      if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
        for (const [k, v] of Object.entries(saved)) {
          const i = Number(k);
          if (Number.isInteger(i) && i >= 0 && i < cards.length && v && GRADES[v.g]) out[i] = v;
        }
      }
      return out;
    } catch { return {}; }
  }

  function saveGrades() {
    try { localStorage.setItem(gradesKey(), JSON.stringify(cardGrades)); } catch { /* not critical */ }
  }

  function noteGrade(idx, g) {
    const prev = cardGrades[idx] || { reps: 0, lapses: 0 };
    cardGrades[idx] = {
      ...prev,   // keeps the leech fields (L-10)
      g,
      at: Date.now(),
      reps: (Number(prev.reps) || 0) + 1,
      lapses: (Number(prev.lapses) || 0) + (isWrongGrade(g) && prev.g && !isWrongGrade(prev.g) ? 1 : 0),   // forgotten after knowing it
      again: againCount(prev) + (isWrongGrade(g) ? 1 : 0),   // rated wrong (Again / Hard / ✗) in all rounds so far (P-02)
    };
    saveGrades();
  }

  // How often a card was rated wrong. Grades saved before P-02 have no `again` count: every lapse
  // was a wrong rating, and a card that is wrong now without a lapse was wrong at least once.
  function againCount(v) {
    if (!v) return 0;
    if (Number.isInteger(v.again) && v.again >= 0) return v.again;
    return (Number(v.lapses) || 0) || (isWrongGrade(v.g) ? 1 : 0);
  }

  // ---------- Weakest cards (P-02) ----------
  // The cards rated wrong most often over their whole history (every round with this set and
  // card direction, saved in cardGrades), not just the last round. Most wrong ratings first; on a
  // tie the higher share of wrong ratings, then the card that is wrong right now. Hidden cards
  // are left out. Only the first rating of a card per round counts, like for the score.
  const WEAKEST_MAX = 10;
  function weakestList(max = WEAKEST_MAX) {
    return Object.keys(cardGrades)
      .map(Number)
      .filter((i) => i < cards.length && inRound(i))
      .map((i) => {
        const v = cardGrades[i];
        const nWrong = againCount(v);
        return { i, nWrong, nRated: Math.max(Number(v.reps) || 0, nWrong, 1) };
      })
      .filter((c) => c.nWrong > 0)
      .sort((a, b) => b.nWrong - a.nWrong
        || b.nWrong / b.nRated - a.nWrong / a.nRated
        || Number(wrong.has(b.i)) - Number(wrong.has(a.i))
        || a.i - b.i)
      .slice(0, max);
  }

  function renderWeakest() {
    const weak = weakestList();
    weakestCards = weak.map(({ i, nWrong, nRated }) => ({ i, answered: true, meta: [nWrong, nRated] }));
    fillCardList(els.weakestList, weakestCards);
    els.weakest.hidden = weak.length === 0;
    els.weakestTitle.textContent = `📉 Your ${weak.length === 1 ? 'weakest card' : `${weak.length} weakest cards`} overall`;
    els.weakestStudyBtn.textContent = `Study ${weak.length === 1 ? 'this card' : `these ${weak.length} cards`}`;
  }

  function studyWeakest() {
    const weak = weakestList().map((c) => c.i);
    if (!weak.length) return;
    startRound('all', shuffled ? shuffleArray(weak) : weak);
  }

  // ---------- Leech detection (L-10) ----------
  // A card answered wrong 5 times in a row becomes a "leech": it is tagged 🪱 Leech and comes up
  // more often (a second time later in every study round, and early in every quick session).
  // Every wrong answer counts, retries in the same round included, so 5 misses can happen over
  // several sessions or within one. A right answer on the first showing of a round resets the
  // count; a right retry doesn't (the answer was just seen). A leech goes back to normal after
  // it is answered right on the first showing 3 rounds in a row. Saved with the card's grade.
  const LEECH_FAILS = 5;       // wrong answers in a row that make a card a leech
  const LEECH_CURE = 3;        // right first answers in a row that end it
  const LEECH_GAP_MIN = 6;     // the extra showing comes 6–10 cards later (or at the end)
  const LEECH_GAP_MAX = 10;
  const LEECH_TITLE = `Missed ${LEECH_FAILS} times in a row: comes up more often until you know it ${LEECH_CURE} rounds in a row`;
  const isLeech = (i) => Boolean(cardGrades[i] && cardGrades[i].leech);

  // first: the card's first showing in this round (not a retry or extra leech showing).
  // Returns 'new' when the card just became a leech, 'cured' when it stopped being one, else null.
  function noteLeech(idx, isRight, first) {
    const c = cardGrades[idx];
    if (!c) return null;
    let change = null;
    if (!isRight) {
      c.fails = (Number(c.fails) || 0) + 1;
      if (c.leech) c.cure = 0;
      else if (c.fails >= LEECH_FAILS) { c.leech = true; c.cure = 0; change = 'new'; }
    } else if (first) {
      c.fails = 0;
      if (c.leech) {
        c.cure = (Number(c.cure) || 0) + 1;
        if (c.cure >= LEECH_CURE) { delete c.leech; delete c.cure; change = 'cured'; }
      }
    }
    saveGrades();
    return change;
  }

  // Quick sessions always include the leech cards (at most 40 % of the session). Two of them go
  // to the 2nd and 3rd place, so they come up early but never as the very first card; any others
  // are mixed in further on. `order` is the session as picked so far.
  function placeLeeches(order, size) {
    const leeches = shuffleArray(activeCards().filter(isLeech)).slice(0, Math.max(2, Math.ceil(size * 0.4)));
    if (!leeches.length) return order;
    const chosen = new Set(leeches);
    const out = order.filter((i) => !chosen.has(i)).slice(0, Math.max(0, size - leeches.length));
    leeches.forEach((i, n) => {
      const at = n < 2
        ? Math.min(n + 1, out.length)
        : Math.min(out.length, 3 + Math.floor(Math.random() * Math.max(1, out.length - 2)));
      out.splice(at, 0, i);
    });
    return out;
  }

  // Study rounds show a leech card once more, 6–10 cards after its first showing (or at the end),
  // whether it was answered right or wrong. Not when that would put it straight after itself.
  function queueLeechRepeat(idx) {
    const gap = LEECH_GAP_MIN + Math.floor(Math.random() * (LEECH_GAP_MAX - LEECH_GAP_MIN + 1));
    const at = Math.min(pos + 1 + gap, deck.length);
    if (deck[at - 1] === idx) return;
    deck.splice(at, 0, idx);
    retrySlots.splice(at, 0, { result: null, leech: true });
    choiceSlots.splice(at, 0, null);
  }

  // ---------- Quick sessions: which cards were already had (per card set) ----------
  const QUICK_SIZE = 15;
  const coveredKey = () => storageKey.replace(':wrong:', ':covered:');

  function loadCovered() {
    try {
      const saved = JSON.parse(localStorage.getItem(coveredKey()) || '[]');
      return new Set(saved.filter((i) => Number.isInteger(i) && i >= 0 && i < cards.length));
    } catch {
      return new Set();
    }
  }
  function saveCovered() {
    try { localStorage.setItem(coveredKey(), JSON.stringify([...covered])); } catch { /* lasts for this visit */ }
  }

  // How many quick sessions were started for this set, and in which one each card last came up.
  const quickKey = () => storageKey.replace(':wrong:', ':quick:');
  function loadQuick() {
    try {
      const saved = JSON.parse(localStorage.getItem(quickKey()) || 'null');
      if (saved && Number.isInteger(saved.n) && saved.last && typeof saved.last === 'object') {
        const last = {};
        for (const [k, v] of Object.entries(saved.last)) {
          const i = Number(k);
          if (Number.isInteger(i) && i >= 0 && i < cards.length && Number.isInteger(v)) last[i] = v;
        }
        return { n: saved.n, last };
      }
    } catch { /* fall through */ }
    return { n: 0, last: {} };
  }
  function saveQuick() {
    try { localStorage.setItem(quickKey(), JSON.stringify(quick)); } catch { /* lasts for this visit */ }
  }

  // ---------- Hidden cards: suspend / bury (per card set) ----------
  // Suspended cards stay out of every mode until they are brought back; buried cards only for the
  // rest of the day. Like the wrong cards they are saved per card set and card direction (in
  // "both directions" each way can be hidden on its own, like Anki's cards of one note).
  const suspendKey = () => storageKey.replace(':wrong:', ':suspended:');
  const buryKey = () => storageKey.replace(':wrong:', ':buried:');
  const isCardIndex = (i) => Number.isInteger(i) && i >= 0 && i < cards.length;

  function loadHidden() {
    suspended = new Set();
    buried = new Set();
    buriedDay = dayKey(new Date());
    try {
      const s = JSON.parse(localStorage.getItem(suspendKey()) || '[]');
      if (Array.isArray(s)) suspended = new Set(s.filter(isCardIndex));
      const b = JSON.parse(localStorage.getItem(buryKey()) || 'null');
      if (b && b.day === buriedDay && Array.isArray(b.cards)) {
        buried = new Set(b.cards.filter((i) => isCardIndex(i) && !suspended.has(i)));
      }
    } catch { /* nothing hidden */ }
  }

  function saveHidden() {
    try {
      if (suspended.size) localStorage.setItem(suspendKey(), JSON.stringify([...suspended]));
      else localStorage.removeItem(suspendKey());
      if (buried.size) localStorage.setItem(buryKey(), JSON.stringify({ day: buriedDay, cards: [...buried] }));
      else localStorage.removeItem(buryKey());
    } catch { /* storage unavailable: hidden for this visit only */ }
  }

  // Buried cards come back the next day, also when the page stays open overnight.
  function unburyIfNewDay() {
    const today = dayKey(new Date());
    if (buriedDay === today) return;
    buriedDay = today;
    if (buried.size) { buried = new Set(); saveHidden(); }
  }

  const isHidden = (i) => suspended.has(i) || buried.has(i);
  const hiddenCount = () => suspended.size + buried.size;
  // In the round: not hidden and in one of the picked chapters (see Chapters).
  const inRound = (i) => !isHidden(i) && inChapters(i);
  const activeCards = () => cards.map((_, i) => i).filter(inRound);    // cards that can be studied
  const reviewCards = () => [...wrong].filter(inRound);               // wrong cards that can be reviewed
  // Known cards: last saved rating Good or Easy (a right ✓ / multiple-choice pick counts as Good)
  // and not a leech, the same rule as "mastered" in Deck mastery. A round with only them keeps
  // cards you already know from fading.
  const knownCards = () => activeCards().filter((i) => {
    const v = cardGrades[i];
    return Boolean(v && v.g >= 3 && !v.leech);
  });

  // ---------- Starred cards (O-02) ----------
  // A star marks a tricky card to study again; unlike the wrong cards it stays until it is taken
  // away, whatever the rating. Saved per card set and card direction, like the wrong cards.
  const starKey = () => storageKey.replace(':wrong:', ':starred:');
  const starredCards = () => [...starred].filter(inRound).sort((a, b) => a - b);

  function loadStarred() {
    starred = new Set();
    try {
      const s = JSON.parse(localStorage.getItem(starKey()) || '[]');
      if (Array.isArray(s)) starred = new Set(s.filter(isCardIndex));
    } catch { /* nothing starred */ }
  }

  function saveStarred() {
    try {
      if (starred.size) localStorage.setItem(starKey(), JSON.stringify([...starred]));
      else localStorage.removeItem(starKey());
    } catch { /* storage unavailable: the stars last for this visit */ }
  }

  // ★ in the corner of the card on screen and the state of the ☆ Star button.
  function paintStar() {
    const idx = deck[pos];
    const on = idx !== undefined && starred.has(idx);
    els.starFront.hidden = !on;
    els.starBack.hidden = !on;
    els.starBtn.setAttribute('aria-pressed', String(on));
    els.starBtn.setAttribute('aria-label', on ? 'Remove the star from this card' : 'Star this card');
    els.starBtn.title = on ? 'Starred: click to remove the star (S)' : 'Star this card to study it again later (S)';
    els.starBtn.querySelector('.star-icon').textContent = on ? '★' : '☆';
  }

  const canStar = () => !els.studyView.hidden && !els.studyMain.hidden && deck.length > 0;

  function toggleStar() {
    if (!canStar()) return;
    const idx = deck[pos];
    const on = !starred.has(idx);
    if (on) starred.add(idx); else starred.delete(idx);
    saveStarred();
    paintStar();
    updateSubbar();
    els.undoStatus.textContent = on ? `Card ${cards[idx].name} starred.` : `Star removed from card ${cards[idx].name}.`;
  }

  function studyStarred() {
    if (!starredCards().length) return;
    startRound('starred');
  }

  // Picks the cards for the next quick session (Shuffle on). The focus is on what still needs
  // work; cards you already know only get a small share, but never none, so they don't fade:
  //   weak cards   – on the wrong-cards list, or last rated Again / Hard: up to 60 %
  //   new cards    – never rated yet: the rest
  //   known cards  – last rated Good / Easy (or ✓): 1 to 2 cards (about 10 %), never more
  //                  unless there is nothing weak or new left
  // Slots weak or new cards can't fill go to the other of the two first; known cards only get
  // more when both run out. Inside each pool cards are drawn at random, weighted by how many
  // sessions ago they last came up, so a card from the last session rarely shows up again straight
  // away and the known cards seen longest ago come first (weighted sampling: key = random^(1/weight)).
  function pickQuickCards(size) {
    const all = activeCards();
    if (all.every((i) => covered.has(i) || wrong.has(i))) covered = new Set();   // every card had: new cycle
    const age = (i) => (i in quick.last ? Math.min(10, quick.n - quick.last[i]) : 12);
    const weighted = (pool) => pool
      .map((i) => ({ i, key: Math.random() ** (1 / Math.max(1, age(i))) }))
      .sort((a, b) => b.key - a.key)
      .map((x) => x.i);

    const grade = (i) => (cardGrades[i] && Number.isFinite(cardGrades[i].g) ? cardGrades[i].g : null);
    const isWeak = (i) => wrong.has(i) || (grade(i) !== null && isWrongGrade(grade(i)));
    const pools = {
      weak: weighted(all.filter(isWeak)),
      fresh: weighted(all.filter((i) => !isWeak(i) && grade(i) === null)),
      known: weighted(all.filter((i) => !isWeak(i) && grade(i) !== null)),
    };
    const quota = {
      known: Math.min(pools.known.length, Math.max(1, Math.round(size * 0.1))),
      weak: Math.min(pools.weak.length, Math.ceil(size * 0.6)),
    };
    quota.fresh = Math.min(pools.fresh.length, size - quota.weak - quota.known);

    const picked = [];
    for (const k of ['weak', 'known', 'fresh']) picked.push(...pools[k].splice(0, quota[k]));
    for (const k of ['weak', 'fresh', 'known']) {
      while (picked.length < size && pools[k].length) picked.push(pools[k].shift());
    }
    return picked;
  }

  // ---------- Anki import ----------
  // Reads Anki's "Notes in Plain Text (.txt)" export (and older plain tab-separated exports).
  // Header lines like "#separator:tab", "#html:true", "#tags column:4" describe the columns;
  // the first note field becomes the question, the second the answer.
  const looksLikeAnki = (text) => {
    const t = text.replace(/^﻿/, '').trimStart();
    if (/^[\[{]/.test(t)) return false;
    if (/^#(separator|html|notetype|deck|columns|tags|guid)\b/i.test(t)) return true;
    return (t.split('\n', 1)[0] || '').includes('\t');
  };

  const SEPARATORS = { tab: '\t', comma: ',', semicolon: ';', space: ' ', pipe: '|', colon: ':' };

  // CSV-style splitting: quoted fields may contain the separator, line breaks and "" for a quote.
  function splitRows(text, sep) {
    const rows = [];
    let row = [];
    let field = '';
    let quoted = false;
    let wasQuoted = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (quoted) {
        if (ch === '"') {
          if (text[i + 1] === '"') { field += '"'; i++; }
          else quoted = false;
        } else field += ch;
      } else if (ch === '"' && field === '' && !wasQuoted) {
        quoted = true;
        wasQuoted = true;
      } else if (ch === sep) {
        row.push(field); field = ''; wasQuoted = false;
      } else if (ch === '\n') {
        row.push(field); rows.push(row); row = []; field = ''; wasQuoted = false;
      } else if (ch !== '\r') {
        field += ch;
      }
    }
    if (field !== '' || row.length) { row.push(field); rows.push(row); }
    return rows;
  }

  // Anki field HTML → the Markdown this app uses. Pictures are collected separately.
  function ankiHtmlToMarkdown(html, images) {
    const doc = new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html');   // inert: nothing runs
    const inner = (node) => [...node.childNodes].map(walk).join('');
    const wrap = (mark, s) => (s.trim() ? `${mark}${s.trim()}${mark}` : s);

    function walk(node) {
      if (node.nodeType === Node.TEXT_NODE) return node.textContent.replace(/ /g, ' ');
      if (node.nodeType !== Node.ELEMENT_NODE) return '';
      const tag = node.tagName.toLowerCase();
      switch (tag) {
        case 'br': return '\n';
        case 'div': case 'p': case 'section': case 'article': return `\n${inner(node)}\n`;
        case 'b': case 'strong': return wrap('**', inner(node));
        case 'i': case 'em': return wrap('*', inner(node));
        case 'code': return wrap('`', node.textContent);
        case 'pre': return `\n\`\`\`\n${node.textContent.replace(/\n$/, '')}\n\`\`\`\n`;
        case 'h1': case 'h2': case 'h3': case 'h4': case 'h5': case 'h6': return `\n${wrap('**', inner(node))}\n`;
        case 'ul': case 'ol': {
          const items = [...node.children].filter((li) => li.tagName.toLowerCase() === 'li');
          return '\n' + items.map((li, n) => `${tag === 'ol' ? `${n + 1}.` : '-'} ${inner(li).replace(/\n+/g, ' ').trim()}`).join('\n') + '\n';
        }
        case 'li': return `\n- ${inner(node).trim()}`;
        case 'a': {
          const href = node.getAttribute('href');
          const text = inner(node);
          return href && /^(https?:|mailto:)/i.test(href) ? `[${text.trim() || href}](${href})` : text;
        }
        case 'img': {
          const src = (node.getAttribute('src') || '').trim();
          if (src) images.push(src);
          return '';
        }
        case 'tr': return '\n' + [...node.children].map((c) => inner(c).trim()).join(' | ');
        case 'script': case 'style': case 'audio': case 'video': return '';
        default: return inner(node);
      }
    }

    return inner(doc.body)
      .replace(/\[sound:[^\]]*\]/g, '')         // Anki audio tags
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  // ---------- Cloze cards (fill in the gap) ----------
  // A card whose question has Anki-style gaps, "{{c1::text}}" or "{{c1::text::hint}}", is a cloze
  // card. It is studied once per gap number: that copy hides the gaps with its number ("[…]", or
  // "[hint]") and shows the other gaps filled in. The back shows the whole text with the hidden
  // part in bold, then the card's answer, which is optional here (like Anki's "Back Extra").
  // Gaps with the same number are hidden together on one card.
  const CLOZE_RE = /\{\{c(\d+)::([\s\S]*?)(?:::([\s\S]*?))?\}\}/g;
  const hasCloze = (text) => /\{\{c\d+::[\s\S]*?\}\}/.test(text || '');
  // Cards an entry makes when studied: a cloze entry makes one per gap number. Used for every
  // card count shown before a round (status line, Recent sets, chapter chips), so it matches the round.
  const cardsIn = (c) => (hasCloze(c.question) ? clozeNumbers(c.question).length : 1);
  const studyCount = (list) => list.reduce((n, c) => n + cardsIn(c), 0);

  // The gap numbers of a text, sorted, each once: "{{c2::a}} {{c1::b}} {{c2::c}}" → [1, 2].
  function clozeNumbers(text) {
    const nums = new Set();
    for (const m of String(text || '').matchAll(CLOZE_RE)) nums.add(Number(m[1]));
    return [...nums].sort((a, b) => a - b);
  }

  // The text with every gap filled in (for search and plain lists).
  const clozeFull = (text) => String(text || '').replace(CLOZE_RE, (_, n, t) => t);

  // Bold for the filled-in gap on the back. Left as it is when it is already formatted or spans
  // several lines (bold can't cross a line break); spaces around it stay outside the stars.
  const boldGap = (t) => {
    const core = t.trim();
    if (!core || /\n/.test(core) || /^[*_]|[*_]$/.test(core)) return t;
    return t.replace(core, `**${core}**`);
  };

  // The two sides of the copy for gap number n, and the hidden text on its own ("gap": used for
  // hints and as the option text in multiple choice).
  function clozeSides(text, n) {
    const hidden = [];
    const question = text.replace(CLOZE_RE, (_, k, t, hint) => {
      if (Number(k) !== n) return t;
      // Plain brackets: "\[…\]" would be read as a formula. Followed by "**", they can't form a link.
      return `**[${(hint || '').trim() || '…'}]**`;
    });
    const answer = text.replace(CLOZE_RE, (_, k, t) => {
      if (Number(k) !== n) return t;
      hidden.push(t.trim());
      return boldGap(t);
    });
    return { question, answer, gap: hidden.filter(Boolean).join(' … ') };
  }

  // Ctrl/⌘+Shift+C (as in Anki) or the "[…] Gap" button: the selected text becomes a gap with the
  // next free number; with Alt as well it gets the number of the last gap, so both are hidden on
  // the same card. Without a selection an empty gap is inserted with the cursor inside it.
  function insertGap(ta, sameNumber = false) {
    const v = ta.value;
    let s = ta.selectionStart;
    let e = ta.selectionEnd;
    while (s < e && /\s/.test(v[s])) s++;          // "{{c1::word}} " rather than "{{c1::word }}"
    while (e > s && /\s/.test(v[e - 1])) e--;
    const nums = clozeNumbers(v);
    const last = nums.length ? nums[nums.length - 1] : 0;
    const n = sameNumber && last ? last : last + 1;
    const open = `{{c${n}::`;
    const sel = v.slice(s, e);
    ta.focus();
    ta.setSelectionRange(s, e);
    // insertText keeps the browser's own undo (Ctrl+Z) working; setRangeText is the fallback.
    let done = false;
    try { done = document.execCommand('insertText', false, `${open}${sel}}}`); } catch { /* fallback below */ }
    if (!done || ta.value === v) {
      ta.setRangeText(`${open}${sel}}}`, s, e, 'end');
      ta.dispatchEvent(new Event('input', { bubbles: true }));
    }
    const inner = s + open.length;
    ta.setSelectionRange(sel ? inner + sel.length + 2 : inner, sel ? inner + sel.length + 2 : inner);
  }

  const isGapKey = (e) => (e.ctrlKey || e.metaKey) && e.shiftKey && e.code === 'KeyC';

  // A card is complete with a question and an answer; a cloze card needs only its text.
  const isComplete = (c) => Boolean(c.question.trim() && (c.answer.trim() || hasCloze(c.question)));

  // Returns { set: { Questions: [...] }, deck, mediaRefs, skipped }
  function ankiToSet(raw) {
    const text = raw.replace(/^﻿/, '');
    const lines = text.split('\n');
    const header = {};
    let start = 0;
    while (start < lines.length) {
      const m = /^#([^:\n]+):(.*)$/.exec(lines[start].replace(/\r$/, ''));
      if (!m) break;
      header[m[1].trim().toLowerCase()] = m[2].trim();
      start++;
    }
    const body = lines.slice(start).join('\n');

    let sep = header.separator;
    sep = sep ? (SEPARATORS[sep.toLowerCase()] ?? sep[0]) : null;
    if (!sep) {
      const first = body.split('\n').find((l) => l.trim()) || '';
      sep = first.includes('\t') ? '\t' : first.includes(';') ? ';' : ',';
    }
    const isHtml = header.html ? header.html.toLowerCase() === 'true' : null;   // null = guess per field

    const col = (key) => { const n = parseInt(header[key], 10); return Number.isInteger(n) && n > 0 ? n - 1 : -1; };
    const notetypeCol = col('notetype column');
    const deckCol = col('deck column');
    const tagsCol = col('tags column');
    const meta = new Set([col('guid column'), notetypeCol, deckCol, tagsCol].filter((n) => n >= 0));
    // A tag that looks like a card number (e.g. "1.1", "4.2b", written by this app's Anki export)
    // becomes the card name again; otherwise cards are numbered.
    const nameFromTags = (tags) => (tags || '').trim().split(/\s+/).find((t) => /^[\w.\-]{1,12}$/.test(t) && /\d/.test(t)) || '';

    let deck = header.deck || '';
    let mediaRefs = 0;
    const questions = [];
    const skipped = [];
    const convert = (field, images) => (isHtml === true || (isHtml === null && /<[a-z][^>]*>|&[a-z]+;|&#\d+;/i.test(field)))
      ? ankiHtmlToMarkdown(field, images)
      : field.replace(/\[sound:[^\]]*\]/g, '').trim();
    const firstImage = (list) => {
      const src = list[0] || '';
      if (src && !/^(data:|https?:)/i.test(src)) mediaRefs++;
      return src;
    };

    splitRows(body, sep).forEach((row, i) => {
      if (row.every((f) => !f.trim())) return;
      if (!deck && deckCol >= 0) deck = (row[deckCol] || '').trim();
      const fields = row.filter((_, n) => !meta.has(n));

      const qImages = [];
      const aImages = [];
      // A cloze note keeps its gaps: its text is the question, "Back Extra" the (optional) answer.
      const question = convert(fields[0] || '', qImages);
      const answer = convert(fields[1] || '', aImages);

      if (!question || (!answer && !hasCloze(question))) { skipped.push(i + 1); return; }
      const entry = { name: nameFromTags(tagsCol >= 0 ? row[tagsCol] : '') || String(questions.length + 1), question, answer };
      const image = firstImage(qImages);
      const answerImage = aImages.length ? firstImage(aImages) : '';
      if (image) entry.image = image;
      if (answerImage && answerImage !== image) entry.answerImage = answerImage;
      questions.push(entry);
    });

    if (!questions.length) throw new Error('No cards found in this Anki file. Export it from Anki as “Notes in Plain Text (.txt)”.');
    return { set: { Questions: questions }, deck: deck.split('::').pop().trim(), mediaRefs, skipped };
  }

  // ---------- Spreadsheet import (CSV / TSV / Excel) ----------
  // A header row names the columns: name, question, answer, image, answerImage (English or
  // German, any order, any case). Without a header row the columns are read by position:
  // question, answer, or name, question, answer when there are three or more.
  const COLUMN_NAMES = {
    name: ['name', 'id', 'nr', 'no', 'number', 'nummer', 'chapter', 'kapitel', '#'],
    question: ['question', 'questions', 'frage', 'fragen', 'front', 'vorderseite'],
    answer: ['answer', 'answers', 'antwort', 'antworten', 'back', 'rückseite', 'rueckseite'],
    image: ['image', 'questionimage', 'picture', 'bild', 'fragebild'],
    answerImage: ['answerimage', 'answerpicture', 'antwortbild'],
  };
  const EXCEL_FILE = /\.(xlsx|xlsm|xls|ods)$/i;
  const normHeader = (s) => String(s ?? '').replace(/^﻿/, '').trim().toLowerCase().replace(/[\s_\-.:]+/g, '');

  // Header cells → { field: column index }, or null if the row isn't a header.
  function headerColumns(row) {
    const cols = {};
    row.forEach((cell, i) => {
      const h = normHeader(cell);
      const field = Object.keys(COLUMN_NAMES).find((f) => COLUMN_NAMES[f].includes(h));
      if (field && !(field in cols)) cols[field] = i;
    });
    return ('question' in cols && 'answer' in cols) ? cols : null;
  }

  // Separator of a CSV text: tab, semicolon (Excel in German) or comma, whichever the
  // first line uses most (quoted parts ignored).
  function detectSeparator(text) {
    const first = (text.split('\n').find((l) => l.trim()) || '').replace(/"[^"]*"/g, '');
    const count = (c) => first.split(c).length - 1;
    return ['\t', ';'].reduce((best, c) => (count(c) > count(best) ? c : best), ',');
  }

  const hasAnkiHeader = (text) => /^#(separator|html|notetype|deck|columns|tags|guid)\b/i.test(text.replace(/^﻿/, '').trimStart());

  // Pasted text or a .txt file counts as a spreadsheet only when it starts with a header row.
  const looksLikeSpreadsheet = (text) => {
    const t = text.replace(/^﻿/, '').trimStart();
    if (!t || /^[\[{#]/.test(t)) return false;
    const firstLine = splitRows(t.split('\n', 1)[0], detectSeparator(t))[0] || [];
    return firstLine.length >= 2 && !!headerColumns(firstLine);
  };

  // rows: arrays of cell values. Returns { set, skipped, hasHeader, order }
  // (order: how a file without header row was read, e.g. "question, answer").
  function rowsToSet(rawRows) {
    const rows = rawRows.map((r) => r.map((c) => (c == null ? '' : String(c).replace(/\r\n?/g, '\n'))));
    const first = rows.findIndex((r) => r.some((c) => c.trim()));
    if (first < 0) throw new Error('This file has no cards in it.');

    let cols = headerColumns(rows[first]);
    const hasHeader = !!cols;
    if (!cols) {
      // Width = the rightmost column that has text in any row.
      const width = rows.reduce((w, r) => {
        let last = r.length;
        while (last > 0 && !r[last - 1].trim()) last--;
        return Math.max(w, last);
      }, 0);
      cols = width >= 3 ? { name: 0, question: 1, answer: 2 } : { question: 0, answer: 1 };
      if (width < 2) throw new Error('Each row needs at least a question and an answer column. Tip: add a header row “name, question, answer”.');
    }

    const cell = (row, field) => (field in cols ? (row[cols[field]] || '').trim() : '');
    const questions = [];
    const skipped = [];
    rows.slice(hasHeader ? first + 1 : first).forEach((row, i) => {
      if (row.every((c) => !c.trim())) return;
      const question = cell(row, 'question');
      const answer = cell(row, 'answer');
      if (!question || (!answer && !hasCloze(question))) { skipped.push(i + 1); return; }
      const entry = { name: cell(row, 'name') || String(questions.length + 1), question, answer };
      if (!answer) delete entry.answer;
      const image = cell(row, 'image');
      const answerImage = cell(row, 'answerImage');
      if (image) entry.image = image;
      if (answerImage && answerImage !== image) entry.answerImage = answerImage;
      questions.push(entry);
    });

    if (!questions.length) throw new Error('No cards found. Every row needs a question and an answer.');
    const order = hasHeader ? '' : ('name' in cols ? 'name, question, answer' : 'question, answer');
    return { set: { Questions: questions }, skipped, hasHeader, order };
  }

  const csvToSet = (text) => {
    const t = text.replace(/^﻿/, '');
    return rowsToSet(splitRows(t, detectSeparator(t)));
  };

  // Excel's "CSV" (not "CSV UTF-8") is saved in Windows-1252; decode that so umlauts survive.
  async function readTextFile(file) {
    const buf = await file.arrayBuffer();
    try { return new TextDecoder('utf-8', { fatal: true }).decode(buf); }
    catch { return new TextDecoder('windows-1252').decode(buf); }
  }

  let xlsxPromise = null;
  function loadSheetJS() {
    if (window.XLSX) return Promise.resolve();
    xlsxPromise ??= loadScript(LIBS.xlsx, false)
      .catch((e) => { xlsxPromise = null; throw e; });
    return xlsxPromise;
  }

  // Uses the first sheet that has cards. Returns rowsToSet's result plus the sheet name.
  async function excelToSet(file) {
    const buf = await file.arrayBuffer();
    try { await loadSheetJS(); } catch {
      throw new Error('Opening Excel files needs an internet connection. Save the sheet as CSV (File → Save As → CSV UTF-8) and open that instead.');
    }
    let wb;
    try { wb = window.XLSX.read(buf, { type: 'array' }); } catch {
      throw new Error('Could not read that Excel file.');
    }
    let firstError = null;
    for (const sheet of wb.SheetNames) {
      const rows = window.XLSX.utils.sheet_to_json(wb.Sheets[sheet], { header: 1, raw: false, defval: '', blankrows: false });
      try { return { ...rowsToSet(rows), sheet }; } catch (e) { firstError ??= e; }
    }
    throw firstError || new Error('This Excel file has no sheets.');
  }
