# Index Cards

A lightweight flashcard app for studying from a simple JSON file. Everything runs in the browser: no server, no account, no build step, no install. Use it online or just open `index.html`.

**▶ Use it online: [lukasdaxecker.github.io/IndexCards](https://lukasdaxecker.github.io/IndexCards/)**, nothing to install. It works the same on phones, tablets and computers.

Your cards never leave your device: files you open are read in the browser, and progress is saved only in that browser (see [Privacy](#privacy)).

<img src="favicon.svg" alt="Index Cards icon" width="64" height="64">

## Features

- **Load cards** by opening/dragging a `.json` file or pasting JSON
- **Share a set by link** – *🔗 Share this set* packs the cards into a link (nothing is uploaded); opening it loads the set, so one link is enough for classmates. Sets hosted online can also be opened with `?deck=<address>` (see [Sharing a set by link](#sharing-a-set-by-link))
- **Recent sets** – the last 8 card sets you opened are kept in the browser, so you can switch subjects with one click instead of finding the file again
- **Spreadsheet import** – open a `.csv`, `.tsv` or Excel file (`.xlsx`, `.xls`, `.ods`), or paste cells copied from a spreadsheet
- **3D flip cards** – tap, click or press <kbd>Space</kbd> to flip
- **Previous / Next** navigation (buttons, arrow keys or swipe on mobile)
- **Type your answer** – write what you remember before flipping, then see it side by side with the real answer (<kbd>T</kbd>; see [Type your answer](#type-your-answer))
- **Speak your answer** (optional) – say the answer instead of typing it; the microphone fills the answer box (<kbd>M</kbd>; see [Speak your answer](#speak-your-answer))
- **Read aloud** (optional) – hear questions and answers in the browser's own voices, with the language picked per text (<kbd>R</kbd>; see [Read aloud](#read-aloud))
- **Hints** – reveal a significant keyword (never a filler word like "Die" or "The"), then the first line of the answer before flipping (<kbd>H</kbd>)
- **Focus mode** – full screen with only the card (<kbd>F</kbd>)
- Cards come in **random order** in every mode (turn **Shuffle** off for the original order; switching it mid-round only re-orders the cards still to come)
- **Graded rating** – rate each card *Again*, *Hard*, *Good* or *Easy* like in Anki (<kbd>1</kbd>–<kbd>4</kbd>), and **review only the wrong cards** (remembered per card set in the browser; see [Graded rating](#graded-rating))
- **Undo the last rating** – take back a mis-tap with *↶ Undo*, <kbd>U</kbd> or <kbd>Ctrl</kbd>+<kbd>Z</kbd>, even from the end-of-round page
- **Hide cards** without deleting them (*⊘ Hide* or <kbd>X</kbd>): **bury** a card until tomorrow, or **suspend** it until you bring it back, e.g. a card you know perfectly or one that's off-topic. Hidden cards are left out of every mode (also reviews, quick sessions and exams); *⊘ n hidden* lists them with a *Bring back* button (see [Hiding cards](#hiding-cards))
- **Star tricky cards** (*☆* or <kbd>S</kbd>) and study only the starred ones with *★ n starred* or *★ Study starred* at the end of a round; stars stay until you remove them (see [Starred cards](#starred-cards))
- **Wrong cards come back** 3–5 cards later in the same round, so you fix them while they’re fresh (not in exam mode)
- **Leech cards** – a card missed 5 times in a row is tagged 🪱 *Leech* and comes up more often until you know it again (see [Leech cards](#leech-cards))
- **Multiple choice** – pick the right answer out of four; the wrong options are answers from other cards (same chapter first). Switch between flip cards and multiple choice any time
- **Cloze cards** – fill-in-the-gap cards written like in Anki, `{{c1::hidden text}}` or `{{c1::text::hint}}`, right in the JSON or with *[…] Gap* in the card editor; each gap number becomes its own card (see [Cloze cards](#cloze-cards))
- **Reverse cards** – study question → answer, answer → question, or **both directions** (like Anki's *Basic and reversed*); works in every mode and is remembered in the browser
- **Quick session** – 15 cards for a short break that focus on wrong and new cards: up to 9 cards you got wrong (or last rated *Again* / *Hard*), then cards you haven't rated yet, and only 1–2 cards you already know so they don't fade; the next session continues with cards you haven't had recently
- **Known cards** – a round with only the cards you last rated Good or Easy, so what you already know doesn't fade (see [Known cards](#known-cards))
- **Learn chapter by chapter** – pick one or more chapters on the home page (from card names like `1.1`, `2.3`); every mode then uses only their cards, and *Next chapter →* at the end of a round moves on (see [Chapters](#chapters))
- **Round summary** with percentage, time and the list of missed cards with their answers
- **Exam mode** – random questions, time limit and a grade (1 Sehr gut … 5 Nicht genügend), with the grading table shown before you start
- **Deck mastery** – a bar on the home page shows how much of the whole card set you have mastered (e.g. *62% mastered*), split into mastered, learning and new cards; every recent set shows its percentage too (see [Deck mastery](#deck-mastery))
- **Weakest cards** – the review page lists the cards you got wrong most often over all your rounds with a set, with one click to study just those (see [Weakest cards](#weakest-cards))
- **Exam history** – every graded exam is saved per card set, and a small chart shows your grades over time (see [Exam history](#exam-history))
- **Daily goal & streak** – choose how many cards to rate per day (10–100, or off), follow today's progress in the goal line at the top of the home page and as 🎯 *12/20* while studying, and keep a 🔥 day streak going (see [Daily goal and streak](#daily-goal-and-streak))
- **Study calendar** – a heatmap of the last 20 weeks on the **📊 Stats** page shows how many cards you rated each day; a dot marks days that reached the goal
- **Card file with progress** – *⬇ With progress* on the export page (or *⬇ Download with progress* in the card editor) saves the set with each card's tag (*Missed before* / *Correct before*), last rating (Again/Hard/Good/Easy), stars and suspended state; opening that file restores the progress on any device (see [Card files with progress](#card-files-with-progress))
- **Back up progress** – *⇩ Download backup* on the **📊 Stats** page saves all your progress, settings and (optionally) recent sets as one file; *⇧ Restore from backup* brings it back after clearing the browser or on another device (see [Backing up progress](#backing-up-progress))
- **Answer time & retention** – the share of answers you got right and the average time per card, for the last 30 days (compared with the 30 days before) and week by week for the last 12 weeks (see [Answer time and retention](#answer-time-and-retention))
- **Card editor** – create and edit cards in the browser and download them as `.json`; each card is just question and answer, with the optional name and pictures (🖼 *Picture*) out of the way, and saving, Anki/print export and *Start empty set* under **⋯ Save / export**; warns when a question already exists in the set; edited cards keep their progress (see [Progress after editing](#progress-after-editing))
- **Look through all cards** – *📖 Look through all cards* shows the whole set as one list (question, pictures, answer), with a keyword filter and *👁 Answers shown* (<kbd>A</kbd>) to fold all answers away and open them one by one; a ☆ on every card stars it; while studying (*📖 All cards* or <kbd>L</kbd>) it also marks hidden cards and jumps to a card in the round (see [Looking through all cards](#looking-through-all-cards))
- **Search cards** – find a card by keyword while studying (<kbd>/</kbd>) and jump to it, or look up the answer of a card that isn't in the round; the card editor filters its list as you type. Case and accents don't matter (*ubung* finds *Übung*)
- **Edit while studying** – fix a typo in the card on screen without leaving the session (<kbd>E</kbd>); the change goes into the set and your progress is kept
- **Markdown & formulas** – bold, lists, code and LaTeX formulas via KaTeX
- **Pictures** on cards (path, URL or embedded image)
- **Anki import & export** – open Anki's plain-text export, or download a file for Anki's *File → Import*
- **Print layout** – two-sided A4 sheets with cut lines, backs mirrored for duplex printing
- Works offline, including Markdown and formulas (the libraries ship in `vendor/`)
- **Help & features** – the **?** button on the home page lists every feature with a one-line how-to, grouped by what you want to do; each line opens the full explanation, and *Find a feature* (<kbd>/</kbd>) narrows the page to the features you type
- Mobile-friendly, dark mode, keyboard accessible

## Usage

1. Open [the live site](https://lukasdaxecker.github.io/IndexCards/), or for offline use download this repository (*Code → Download ZIP*) and open `index.html` in any modern browser. Keep the `css`, `js` and `vendor` folders next to `index.html`: `css` and `js` hold the app itself, `vendor` the formatting libraries, so Markdown and formulas also work without internet.
2. Open a card file (or click **Try the sample set**) and choose **Study cards**, or one of the smaller buttons below it: **Multiple choice**, **Exam**, **Quick 15** or **Known cards**, or **📖 Look through all cards** to read the whole set first (hover a button for what it does).
3. **📊 Stats** (or the goal line at the top) opens your daily goal, streak, study calendar and answer statistics; **?** opens *Help & features*: an overview of everything the app can do, with the details one click away. *⇩ Export to Anki or print* and *🔗 Share this set* appear once there are cards in the text box.

### Try the example set

[`sets/example.json`](sets/example.json) is a small set about learning with index cards (active recall, spaced repetition, the forgetting curve). It shows the main features in one file: Markdown, lists, a formula, a code block, a link and a picture ([`images/example-forgetting-curve.svg`](images/example-forgetting-curve.svg)). **Try the sample set** on the home page loads the same cards.

Download [`example.json`](https://lukasdaxecker.github.io/IndexCards/sets/example.json), then click **Open a card file** on the site and choose it, or drag it onto the page. In a downloaded copy, open `sets/example.json` from the repository folder.

To use your own sets, put the `.json` files anywhere you like. Card sets (`*.json`, `*.txt`) are ignored by git, so a private set in your copy of this folder is not committed by accident; only the example set is part of the repository.

### Sharing a set by link

Open or paste a set, click **🔗 Share this set**, then **Copy link** (or **Share…** on a phone) and send it. The cards are compressed into the link itself, after the `#`:

```
https://lukasdaxecker.github.io/IndexCards/#set=1dVXbbtw2EP2VA8EPiSDvwvHbAkGRBg…
```

Opening it puts the set into the text box, ready to study, and keeps it under *Recent sets*. Nothing is uploaded: the part after `#` is never sent to a server (not even to GitHub Pages). A normal set of 100–200 cards gives a link of a few thousand characters; the page warns when a link gets long enough that some chat apps might cut it. Sets with embedded pictures are usually too large; send the file instead.

#### Short links: open a set from a web address

For big sets, or when the file should stay updatable, put the card file online where other websites are allowed to read it (CORS), for example in a public GitHub repository or a [GitHub Gist](https://gist.github.com). Then open **🌐 Open a set from a web address** on the home page, paste the file's address, click **Open**, and **🔗 Share this set** gives a short link:

```
https://lukasdaxecker.github.io/IndexCards/?deck=https://gist.githubusercontent.com/<user>/<id>/raw/cards.json
```

Anyone who opens it gets the set loaded and ready to study; their progress stays in their own browser.

- Any format that can be opened as a file works: `.json`, `.csv`, `.xlsx` or an Anki `.txt` export.
- A GitHub file page (`github.com/…/blob/…`) is turned into its raw file automatically.
- A relative address is read from next to `index.html`, e.g. [`?deck=sets/example.json`](https://lukasdaxecker.github.io/IndexCards/?deck=sets/example.json) opens the example set.
- Pictures with a relative path (`images/a.png`) in a set from another site are looked for next to the card file.
- Sites that don't allow other pages to read their files (Google Drive, OneDrive, many university servers) can't be used; the page then says so. Download the file and open it with **Open a card file** instead.
- The file is downloaded each time the link is opened, so an updated file reaches everyone with the same link.

### Looking through all cards

**📖 Look through all cards** (in step 2 on the home page) or **📖 All cards** above the card while studying (<kbd>L</kbd>) lists every card of the set in the order of the file: number, name, question, pictures and answer, formatted like on the card. Nothing is rated, so it is a quiet way to read a new set once or to look something up. If you picked chapters on the home page, the list shows only those, like every mode.

- **👁 Answers shown / 🙈 Answers hidden** (<kbd>A</kbd>) folds all answers away so you can test yourself; tap *Answer* under a card to open just that one.
- **Filter by keyword** (<kbd>/</kbd>) shows only the cards containing all your words; case and accents don't matter, like in search. <kbd>Esc</kbd> clears it, a second <kbd>Esc</kbd> goes back.
- **☆ / ★** next to each card's number stars the card or removes its star – the same stars as on the study card, so you can pick the cards for *★ Study starred* while reading through the set. The count above the list shows how many are starred.
- Cloze cards show their gaps as **[…]** (or the hint) and the filled-in text as the answer.
- Opened while studying, the list uses the set you are studying, marks 💤/⏸️ hidden cards, and **Study from here →** jumps to that card in the round. The round's timer pauses while the list is open. Not available during an exam.

The list always shows question → answer as written in the file, whatever card direction is chosen.

### Hiding cards

While studying, press <kbd>X</kbd> (or *⊘ Hide*) and choose:

- **💤 Bury** (<kbd>B</kbd>) – the card is skipped for the rest of the day and comes back by itself the next day.
- **⏸️ Suspend** (<kbd>S</kbd>) – the card is skipped until you bring it back.

The card leaves the current round straight away; <kbd>U</kbd> undoes it. *⊘ n hidden* above the card lists the hidden cards, where you can bring them back one by one or all at once; they come up again from the next round. Like the wrong cards, hidden cards are saved in the browser per card set and card direction (studying both directions, each way can be hidden on its own). Nothing in the card file changes.

### Type your answer

Recognising an answer on the back of a card is easier than recalling it. Turn on **⌨ Type answer** above the card (or press <kbd>T</kbd>, or tick *Type my answer before flipping* on the home page) and a box below the card takes your answer before you flip.

- <kbd>Enter</kbd> or **Check** flips the card and shows *Your answer* next to the right one, as they are – nothing is checked or marked.
- You compare them and rate the card yourself, so an answer in your own words is fine.
- <kbd>Shift</kbd>+<kbd>Enter</kbd> starts a new line, <kbd>Esc</kbd> leaves the box so the other shortcuts work again.
- Works in exams too; for cloze cards you type only the hidden text. Multiple choice turns it off, **⌨ Type answer** turns it back on.

The setting is remembered in the browser (and included in a progress backup).

### Read aloud

Pick **🔊 Read aloud** on the home page (off by default):

- *With the 🔊 button* – a speaker button in the corner of the card reads the side on screen; <kbd>R</kbd> does the same. Pressing it again stops.
- *Automatically* – also reads every new question, and the answer when the card is flipped.

It uses the browser's built-in speech (Web Speech API), so there is nothing to install; which voices exist depends on the device and browser. The language is guessed for each text from common words and letters (ä, ö, ü, ß → German, …), so English questions and German answers each get a fitting voice; texts too short to tell (like "SysML") take the language most of the set uses on that side. Voices on the device are preferred, and one for your own region (e.g. de-AT before de-DE). Cloze gaps are read as "blank" / "Lücke", formulas as they are written. The setting is remembered in the browser (and included in a progress backup).

### Speak your answer

Pick **🎤 Speak my answer** on the home page (off by default) to say your answer instead of typing it. It fills the [answer box](#type-your-answer), which turns on with it:

- *With the 🎤 button* – a microphone next to **Check** starts listening; so do <kbd>M</kbd> on the card and <kbd>Alt</kbd>+<kbd>M</kbd> in the box. Your words appear in the box as you speak, after anything already typed.
- *Automatically* – also starts listening on every new question (after it has been read aloud, if *Read aloud* is on).

Press the microphone again, <kbd>Enter</kbd> or **Check** to stop; typing in the box stops it too, so you can correct a word before checking. Browsers also stop listening by themselves after a pause. Your answer is then shown next to the right one, exactly as for a typed answer.

It uses the browser's built-in speech recognition (Web Speech API), so there is nothing to install. Chrome, Edge and Safari (also on iPhone/iPad) have it; Firefox doesn't, so the option is greyed out there. The language is the one the card's answer is written in (guessed like for *Read aloud*), with your own region if the browser has one (e.g. de-AT). The browser asks for the microphone the first time. The setting is remembered in the browser (and included in a progress backup).

### Starred cards

While studying, press <kbd>S</kbd> (or *☆* above the card) to star a tricky card, e.g. one you want to go over again before an exam; press it again to remove the star. Starred cards show a ★ next to their name. You can also star cards in [the list of all cards](#looking-through-all-cards) with the ☆ next to each card.

- **★ n starred** above the card, or **★ Study starred** at the end of a round, starts a round with only the starred cards; **All cards** goes back to the whole set.
- Unlike the wrong-card list, a star stays until you remove it, whether you rate the card right or wrong.
- Cards can be starred during an exam too; the starred round itself is only available outside an exam.
- Hidden (buried or suspended) cards are left out of a starred round.

Stars are saved in the browser per card set and card direction, like the wrong cards, and are kept when you edit a card while studying. Nothing in the card file changes.

### Known cards

**✓ Known cards** on the home page, or **✓ Refresh known cards (n)** at the end of a round, starts a round with only the cards whose last rating was *Good* or *Easy* (a right ✓ or multiple-choice pick counts as Good). Use it to go over what you already know, e.g. the day before an exam, so those cards don't fade.

- These are the cards counted as *mastered* under [Deck mastery](#deck-mastery); leeches and hidden cards are left out.
- The round always has every known card, even with a quick-session size, and you rate the cards as usual. A card you now rate *Again* or *Hard* goes on the review list and is no longer a known card.
- **All cards** above the card goes back to the whole set.
- If no card has been rated Good or Easy yet, the home page says so instead of starting an empty round.

### Chapters

Name your cards `1.1`, `1.2`, `2.1`, … and the part before the first dot (or space) is the card's chapter: `2.3` and `2 Intro` are both chapter 2. As soon as a set has two or more chapters, **Chapters** appears under *Choose how to learn* with one chip per chapter and its number of cards.

- Click a chapter to study only its cards; click more chapters to combine them, click a picked one again to leave it out. **All** goes back to the whole set.
- The pick applies to every mode: *Study cards*, multiple choice, exams, *Quick 15*, *Known cards*, reviews of wrong cards and starred cards. A **📖 Chapter n** badge above the card shows what you are studying.
- At the end of a round, **Next chapter: n →** starts the following chapter straight away (when one chapter is picked), and *Study chapter n again* repeats the current one.
- Cards without a chapter in their name (e.g. `Intro` or no name) are only studied with **All**.
- The pick is saved in the browser per card set; nothing in the card file changes.

### Graded rating

After flipping a card, rate how well you knew it:

| Button | Key | Means | Counts as |
|---|---|---|---|
| **Again** | <kbd>1</kbd> | Didn't know it | wrong – comes back 3–5 cards later and goes on the review list |
| **Hard** | <kbd>2</kbd> | Knew it, with real effort | wrong – goes on the review list, but doesn't come back in the round |
| **Good** | <kbd>3</kbd> | Knew it after a little thought | right |
| **Easy** | <kbd>4</kbd> | Knew it straight away | right |

When a card comes up again in a later round, its corner shows how it went last time: **Missed before** (red) if it's on the review list, **Correct before** (green) if you last rated it *Good* or *Easy*.

The badge on the card, the *↶ Undo* bar and the review page show the level you chose; the review page also counts how many cards got each level. Multiple choice rates a right pick as *Good* and a wrong one as *Again*. **Exams** keep ✓ Right / ✗ Wrong (<kbd>1</kbd> / <kbd>2</kbd>), since the grade only depends on right or wrong.

The last level of every card (with how often it was rated and forgotten) is saved in the browser per card set and card direction. Like the review list, it follows your first rating of a card in a round. Spaced repetition will use it to decide when a card comes back.

### Leech cards

A card you answer wrong **5 times in a row** becomes a **🪱 Leech** – a card that keeps slipping away. Every wrong answer counts, retries included, so it can happen within one round or over several. Getting the card right the first time it comes up in a round resets the count; getting a retry right doesn't, since you just saw the answer.

- In every study round a leech comes up **once more**, 6–10 cards after its first showing (badge *🪱 Leech · once more*), whether you knew it or not.
- In every **⚡ Quick 15** session leeches are always included, as the 2nd or 3rd card.
- After you get it right the first time it comes up in **3 rounds in a row**, it goes back to normal by itself.
- The *↶ Undo* bar says when a card becomes or stops being a leech, and Undo takes that back too. Exams count towards the streak of misses but show no leech badge and add no extra showings.

The count is saved with the card ratings, per card set and card direction, in this browser only.

### Weakest cards

At the end of a round, **📉 Your weakest cards overall** on the review page lists the (up to) 10 cards you rated wrong most often – counted over every round you have studied the set, not just the last one. Each card shows how often it was wrong, e.g. *✗ 4 of 6 times wrong (67%)*, with its answer below. Cards with the same count are ordered by their share of wrong ratings. **Study these cards** starts a round with just them.

Wrong means *Again*, ✗ Wrong in an exam or a wrong multiple-choice pick; like the review list, only your first rating of a card in a round counts (retries don't), and *↶ Undo* takes it back. Hidden cards are left out. The counts are saved with the card ratings, per card set and card direction, in this browser only. For ratings saved before this feature, the count starts from what was known (how often a card was forgotten).

### Deck mastery

Once a set is in the text box, **Deck mastery** below it shows how well you know the whole set, e.g. *62% mastered*, with a bar split into three parts:

- **mastered** (green) – your last rating of the card was Good or Easy (a right ✓ in an exam or a right multiple-choice pick counts as Good), and it isn't a leech
- **learning** (orange) – rated, but last Again or Hard, or a leech
- **new** – never rated

Every set under *Recent sets* shows a small bar with its percentage as well, so you can see at a glance which subject needs work. The percentage is rounded down, so 100% means every card is mastered. Suspended cards are left out; buried cards still count. Ratings are kept per card direction, so the numbers follow the direction chosen under *Card direction*. Everything is computed from the ratings saved in your browser; nothing new is stored.

### Daily goal and streak

Under **Daily goal** on the **📊 Stats** page (also opened by the goal line at the top of the home page), pick how many cards you want to rate per day: 10, 20 (the default), 30, 50, 100 or *Off*. Every rating counts, in any mode and any card set (flip cards, multiple choice, quick sessions, reviews, exams); *↶ Undo* takes it back again.

- A bar shows today's progress, and **🎯 12/20** next to the score shows it while you study. When you reach the goal the chip turns green, and the end-of-round page says so.
- **🔥 n-day streak** counts the days in a row that reached the goal. Today doesn't break the streak while you're still working on it; a day without reaching the goal does. With the goal *Off*, every day with at least one rated card counts. Your best streak of the last year is shown too.
- Changing the goal applies from today on. Earlier days keep the goal they had, so raising it doesn't cost you your streak.
- Days that reached the goal get a dot in the study calendar.

Goal, streak and calendar are saved in this browser only and shared by all card sets.

### Answer time and retention

Below the study calendar, **Answer time & retention** shows how your studying develops:

- **Retention** – the share of your answers that were right (Good or Easy, ✓ Right in an exam, or the right multiple-choice pick).
- **Time per card** – how long a card was on screen before you rated it. The clock stops while the tab is in the background or a dialog is open, and a card counts at most 5 minutes, so a card left open doesn't distort the average.
- Both are shown for the **last 30 days**, compared with the 30 days before once each period has at least 10 answers, and as **one bar per week** for the last 12 weeks. Hover or tap a bar for its numbers.

Every rating counts, in any mode and any card set, retries included; *↶ Undo* takes it back. Answers are recorded from the version that added this feature on, kept for a year, and saved in this browser only.

### Exam history

Every exam you hand in, or that runs out of time, is saved for the card set it was taken with. **📈 Exam history** shows it on the exam result page and in the exam setup:

- **One point per exam**, oldest on the left, grade 1 at the top and 5 at the bottom, for the last 20 exams. Hover or tap a point for its date, score, grade and whether the time ran out.
- The **number of exams**, the **average grade** and the **best grade** of the set.
- After an exam, whether you did **better or worse than last time**.

Leaving an exam without handing it in is not graded and is not saved. **Clear history** deletes the grades of the current set. The history is kept in this browser only (up to 100 exams per set) and stays with the set when you fix a typo in a card.

### Backing up progress

Progress lives in the browser's local storage, so clearing the site data or switching to another device or browser starts from zero. The **Back up progress** box at the bottom of the **📊 Stats** page fixes that:

- **⇩ Download backup** saves one file, `indexcards-backup-YYYY-MM-DD.json`, with everything the app keeps: wrong cards, ratings, hidden and starred cards, quick-session history, exam history, the study calendar, answer times, the daily goal, the card direction and the editor draft. With **Include recent sets** ticked (the default) it also holds your recent sets, i.e. the cards themselves; untick it for a small file with progress only.
- **⇧ Restore from backup** reads such a file after asking for confirmation. Every item in the file replaces the one saved in this browser; anything not in the file (e.g. a set you only studied on this device) is kept. The stats and the next round use the restored progress right away.
- The box shows when you last downloaded a backup.

Progress belongs to a card set by its exact questions and answers, so after restoring, open the same set (from *Recent sets* or its file) to continue where you left off. The backup never leaves your device; if it includes recent sets, treat it like the card files themselves and don't share it. Like card sets, `*.json` backups are git-ignored.

### Progress after editing

Progress is saved per card set, under a key made from all its questions and answers, so any change to the cards makes it a "new" set. To keep your progress, the app copies it over whenever the card editor writes the set back to the text box (*Study these cards*, *⬇ Download .json*, *Download with progress*, *Anki / print*, *← Back*), and when you edit a card while studying:

- A card keeps its progress (wrong-card tag, rating and counts, star, suspended or buried, quick-session history) when you change its question, its answer or both, and when other cards are deleted or added.
- This works for every card direction, also those you are not studying right now; the set's exam history comes along too.
- Cards the editor opened from its saved draft (not from the text box) are matched by their text instead: same question and answer, else the same question, else the same answer.
- New cards start fresh. The old set's progress is kept, so the unedited file still finds it if it is opened again.

## JSON format

```json
{
  "Questions": [
    {
      "name": "1.1",
      "question": "What is a system?",
      "answer": "Ein System ist eine Menge interagierender Elemente …"
    }
  ]
}
```

| Field | Required | Description |
|---|---|---|
| `question` | yes | Front of the card; with `{{c1::…}}` gaps a [cloze card](#cloze-cards) |
| `answer` | yes (optional on cloze cards) | Back of the card |
| `name` | no | Label shown on the card, e.g. `1.1`; the part before the first dot is the [chapter](#chapters) |
| `image` | no | Picture shown with question and answer (path, URL or `data:image/…`) |
| `answerImage` | no | Different picture for the back |
| `progress` | no | Your progress on this card, written by *Download with progress* (see below) |

### Card files with progress

*⇩ Export to Anki or print* → **Card file (.json)** has two buttons: **⬇ Cards only** saves the set as it is, **⬇ With progress** (file name ending in `-progress.json`) also writes a `progress` list on every card you have studied. The card editor has the same under **⋯ Save / export** (*⬇ Download .json* and *⬇ Download with progress*).

```json
{
  "name": "1.1",
  "question": "What is a system?",
  "answer": "Ein System ist …",
  "progress": [
    {
      "direction": "forward",
      "side": "front",
      "status": "Missed before",
      "rating": "Hard",
      "ratedAt": "2026-12-12T18:40:00.000Z",
      "reviews": 6,
      "timesWrong": 3,
      "lapses": 1,
      "starred": true
    }
  ]
}
```

| Field | Description |
|---|---|
| `direction` | Card direction the progress belongs to: `forward` (Question → Answer), `reverse` or `both` – each direction keeps its own progress |
| `side` | `front` (studied as written) or `back` (the reversed card) |
| `gap` | Gap number, for [cloze cards](#cloze-cards) |
| `status` | The tag on the card: `Missed before` or `Correct before` |
| `rating`, `ratedAt` | Last rating (`Again`, `Hard`, `Good`, `Easy`) and when it was given |
| `reviews`, `timesWrong`, `lapses` | How often the card was rated, rated wrong, and forgotten after knowing it |
| `leech`, `missesInARow`, `rightInARow` | [Leech](#leech-cards) state. `missesInARow` counts every wrong answer since the last right first try, retries included, so it can be higher than `reviews` and `timesWrong` (those count only the first rating of the card in each round) |
| `starred`, `suspended` | [Starred](#starred-cards) or suspended card |

**Opening** such a file (file, paste, link or recent set) merges its progress into the browser card by card: where the file's rating is newer, or the browser has nothing for the card, the file's progress is taken; otherwise the browser's stays. The status line says for how many cards progress was restored. The `progress` lists are then removed from the text box, so the progress lives in the browser as usual. Older versions of the app ignore `progress` and open the file as a normal set. Exam history, study calendar and settings are not part of a card file; use [Backing up progress](#backing-up-progress) for those.

### Cloze cards

A card whose question contains gaps written like in Anki is a cloze (fill-in-the-gap) card:

```json
{
  "name": "2.3",
  "question": "A {{c1::block definition diagram}} shows the structure, an {{c2::internal block diagram::IBD}} the connections."
}
```

- Each **gap number** becomes its own card. The card for `c1` hides the `c1` gaps (`[…]`) and shows the other gaps filled in; the back shows the whole text with the hidden part in bold. The example above makes two cards.
- `{{c1::text::hint}}` shows the hint in the gap instead: `[IBD]`.
- Several gaps with the **same number** are hidden together on one card.
- The `answer` is optional. If there is one, it is shown under the filled-in text (like Anki's *Back Extra*).
- **Card editor:** select words in the question and click **[…] Gap** or press <kbd>Ctrl</kbd>/<kbd>⌘</kbd> + <kbd>Shift</kbd> + <kbd>C</kbd>; add <kbd>Alt</kbd> to give it the number of the last gap. Below the question the editor shows how many cards the gaps make.
- Hints and multiple choice work on the hidden text: the options are other cards' gaps.
- Cloze cards have no reversed side; with *Answer → Question* or both directions they still come once per gap.
- **Edit while studying** (<kbd>E</kbd>) can change the text of the gaps, but adding, removing or renumbering gaps is done in the card editor, because it changes how many cards there are.
- Anki import keeps cloze notes as cloze cards, Anki export writes them as *Cloze* notes, and printing gives one card per gap. In a spreadsheet, a cloze card can leave the `answer` cell empty.

### Formatting

Questions and answers support simple Markdown: `**bold**`, `*italic*`, lists (`- item`), `` `code` `` and line breaks (`\n` in JSON).
Formulas use LaTeX: `$a^2 + b^2 = c^2$` inline or `$$\\frac{a}{b}$$` on its own line. In JSON, backslashes must be doubled.

Markdown and formulas are rendered by libraries that ship with the app in `vendor/`, so they work offline too. If that folder is missing (e.g. only `index.html`, `css/` and `js/` were copied), the page loads the same versions from the jsDelivr CDN instead, and without internet cards fall back to plain text. The libraries are pinned to fixed versions: CDN files are checked with [Subresource Integrity](https://developer.mozilla.org/docs/Web/Security/Subresource_Integrity), and the copies in `vendor/` are checked against the same hashes when they are added. Card HTML is cleaned with DOMPurify, so a card file from someone else can't run code in the page.

## Spreadsheets (CSV / Excel)

Write one card per row with a header row naming the columns, in any order:

| name | question | answer | image | answerImage |
|---|---|---|---|---|
| 1.1 | What is a system? | Ein System ist … | | |

`question` and `answer` are required (`answer` may be empty on a [cloze card](#cloze-cards)). German headers (`Frage`, `Antwort`, `Kapitel`, `Bild`, `Antwortbild`) and `front`/`back` work too. Without a header row the columns are read in order: `name, question, answer` (or `question, answer` with only two columns).

- **CSV/TSV:** comma, semicolon (German Excel) and tab separators are detected; UTF-8 and Excel's Windows-1252 "CSV" both work. Line breaks inside quoted cells are kept.
- **Excel / LibreOffice** (`.xlsx`, `.xlsm`, `.xls`, `.ods`): the first sheet with cards is used. Reading these loads [SheetJS](https://sheetjs.com) from a CDN, so it needs an internet connection; CSV works offline.
- **Paste:** copy the cells including the header row and paste them into the text box.

Markdown and formulas work as in JSON, but backslashes are written only once (`$\frac{a}{b}$`). The imported set appears as JSON, so it can be edited and saved with the card editor.

## Anki

**Import:** in Anki choose *File → Export…* → *Notes in Plain Text (.txt)* and open the file in Index Cards (button or drag & drop). The first field becomes the question, the second the answer; Anki HTML is converted to Markdown, MathJax formulas (`\(…\)`, `\[…\]`) keep working and cloze notes stay [cloze cards](#cloze-cards) with their gaps (*Back Extra* becomes the answer). Pictures refer to files in Anki's media folder; copy them next to `index.html` to see them. The imported set appears as JSON, so it can be edited and saved with the card editor.

**Export:** *⇩ Export to Anki or print* → *Download for Anki (.txt)*, then in Anki *File → Import…*. Deck, note type (Basic, or Cloze for [cloze cards](#cloze-cards)) and fields are set by the file's header; formatting is kept as HTML, formulas become MathJax and card names become tags (and turn back into names when re-imported).

## Printing

*⇩ Export to Anki or print* shows a print preview of A4 sheets in three card sizes (90 × 55, 99 × 70 or 148 × 105 mm). Odd pages hold the questions, even pages the answers, mirrored so each answer lands on the back of its question. Print at 100 % scale, two-sided, with the flip edge chosen on the page, then cut along the dashed lines. Long texts are shrunk to fit; cards that still don't fit get a red frame in the preview.

## Privacy

- Everything happens in your browser. Card files you open or paste are never uploaded.
- Progress (wrong cards, card ratings, hidden cards, quick-session history, study calendar, daily goal and streak, answer times and retention), recent sets, the editor draft and settings are kept in the browser's local storage on your device. Clearing the site data in the browser deletes them; *⇩ Download backup* on the Stats page saves them as a file on your device first (see [Backing up progress](#backing-up-progress)).
- Cards are formatted with [marked](https://marked.js.org), [DOMPurify](https://github.com/cure53/DOMPurify) and [KaTeX](https://katex.org), loaded from the app's own `vendor/` folder (from the jsDelivr CDN only if that folder is missing). [SheetJS](https://sheetjs.com) loads from its own CDN when you open an Excel file. Pictures given as web addresses load from their sites, and a set opened from a web address is downloaded from where it is hosted (only that file is requested; nothing is sent there). A share link carries the cards in its `#` part, which browsers never send to a server; anyone you send the link to can read the cards. Nothing else is requested; there is no tracking or analytics.
- *Read aloud* prefers voices on your device. Some browsers (e.g. Chrome, Edge) also offer online voices, which send the text being read to the browser maker; if only such a voice exists for a language, that is the one used.
- *Speak my answer* sends what you say to the browser's speech service while the microphone is on: Google's for Chrome, Microsoft's for Edge, Apple's (or on the device) for Safari. The app itself never records or stores audio, only the text that ends up in the answer box. Leave the option off if you don't want that.

## Keyboard shortcuts

| Key | Action |
|---|---|
| <kbd>Space</kbd> / <kbd>Enter</kbd> | Flip card |
| <kbd>←</kbd> <kbd>→</kbd> | Previous / next card |
| <kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> <kbd>4</kbd> | Rate the flipped card Again / Hard / Good / Easy |
| <kbd>1</kbd> / <kbd>2</kbd> | Mark wrong / right (exam mode) |
| <kbd>1</kbd>–<kbd>4</kbd> / <kbd>A</kbd>–<kbd>D</kbd> | Pick an option (multiple choice) |
| <kbd>U</kbd> / <kbd>Ctrl</kbd>/<kbd>⌘</kbd> + <kbd>Z</kbd> | Undo the last rating, pick or hidden card (press again to go further back) |
| <kbd>M</kbd> | Speak your answer: start / stop the microphone (<kbd>Alt</kbd>+<kbd>M</kbd> in the answer box; when *Speak my answer* is on) |
| <kbd>R</kbd> | Read the side on screen aloud / stop (when *Read aloud* is on) |
| <kbd>T</kbd> | Type your answer before flipping on/off; in the box: <kbd>Enter</kbd> = check, <kbd>Shift</kbd>+<kbd>Enter</kbd> = new line, <kbd>Esc</kbd> = back to the card |
| <kbd>H</kbd> | Show a hint (press again for more) |
| <kbd>S</kbd> | Star the card on screen, or remove its star |
| <kbd>E</kbd> | Edit the card on screen (not during an exam) |
| <kbd>X</kbd> | Hide the card on screen, then <kbd>B</kbd> = bury until tomorrow, <kbd>S</kbd> = suspend (not during an exam) |
| <kbd>F</kbd> | Focus mode on/off (<kbd>Esc</kbd> leaves it) |
| <kbd>L</kbd> | Look through all cards of the set in a list (not during an exam) |
| <kbd>A</kbd> | In the all-cards list: show or fold away all answers |
| <kbd>/</kbd> | Search the cards of the set (not during an exam); in the card editor or the all-cards list: jump to the search / filter box; on the help page: jump to *Find a feature* |
| <kbd>Esc</kbd> | On the help, stats or export page: back to the home page (on the help page, clears *Find a feature* first if it has text); in the all-cards list: clear the filter, then go back |
| <kbd>Ctrl</kbd>/<kbd>⌘</kbd> + <kbd>Enter</kbd> | Start studying (in the JSON box) / add card (in the editor) |
| <kbd>Ctrl</kbd>/<kbd>⌘</kbd> + <kbd>Shift</kbd> + <kbd>C</kbd> | In the card editor's question: make the selected text a cloze gap (with <kbd>Alt</kbd>: same number as the last gap) |

## Project structure

```
index.html             the page: markup of every view, loads css/ and js/
css/app.css            all styles
js/core.js             elements, state, formatting, saved progress, importing (holds LIBS)
js/sets.js             reading and opening sets, goal, recent sets, chapters, direction, pictures
js/editor.js           card editor, card files with progress, export
js/study.js            study rounds, card rendering, multiple choice, undo, search, browse
js/events.js           event handlers, backups, help page, start-up
favicon.svg            app icon (browser tab)
apple-touch-icon.png   app icon (iPhone/iPad home screen)
sets/example.json      example card set
images/                pictures used by card sets
vendor/                offline copies of marked, DOMPurify and KaTeX (generated, don't edit)
tools/vendor-libs.mjs  fills vendor/ from the versions pinned in js/core.js
.github/workflows/     GitHub Action that runs vendor-libs.mjs when js/core.js changes
LICENSE                MIT license
.nojekyll              tells GitHub Pages to serve the files as they are
```

All paths are relative, so the app works the same when opened as a local file and when hosted in a sub-folder (e.g. GitHub Pages).

The scripts in `js/` are plain scripts, not modules: `index.html` loads them in the order above and they share their top-level names, so there is still no build step and opening `index.html` from disk works (browsers block modules on `file://`). A new script goes before `events.js`, which starts the app.

**Updating a formatting library:** change its version and SHA-256 hash in `LIBS` in `js/core.js` and push. The *Vendor libraries* GitHub Action downloads that version from npm, checks it against the hash and commits the new copy to `vendor/`. No build step is needed to use the app.

## Commit conventions

Commits follow [Conventional Commits](https://www.conventionalcommits.org/): `type(scope): summary`

- **Types:** `feat`, `fix`, `ui`, `a11y`, `refactor`, `perf`, `docs`, `chore`
- **Scopes:** `cards`, `study`, `review`, `exam`, `editor`, `import`, `render`, `images`, `theme`, `storage`, `vendor`
- The body explains *what* and *why*; a `Todoist: <task>` footer links a commit to its task.

## License

[MIT](LICENSE) © 2026 Lukas Daxecker – free to use, copy, modify and share, as long as the copyright notice stays in.
