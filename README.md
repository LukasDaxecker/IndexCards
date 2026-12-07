# Index Cards

A lightweight flashcard app for studying from a simple JSON file. Everything runs in the browser: no server, no build step, no install. Just open `index.html`.

## Features

- **Load cards** by opening/dragging a `.json` file or pasting JSON
- **3D flip cards** – tap, click or press <kbd>Space</kbd> to flip
- **Previous / Next** navigation (buttons, arrow keys or swipe on mobile)
- **Shuffle** the deck
- **Rate yourself** ✓ Right / ✗ Wrong and **review only the wrong cards** (remembered per card set in the browser)
- **Round summary** with percentage, time and the list of missed cards
- **Exam mode** – random questions, time limit and a grade (1 Sehr gut … 5 Nicht genügend)
- **Card editor** – create and edit cards in the browser and download them as `.json`
- **Markdown & formulas** – bold, lists, code and LaTeX formulas via KaTeX
- **Pictures** on cards (path, URL or embedded image)
- Mobile-friendly, dark mode, keyboard accessible

## Usage

1. Download or clone this repository.
2. Open `index.html` in any modern browser.
3. Open a card file (or click **Try the sample set**) and choose **Study cards** or **Exam mode**.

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
| `question` | yes | Front of the card |
| `answer` | yes | Back of the card |
| `name` | no | Label shown on the card, e.g. a chapter number |
| `image` | no | Picture shown with question and answer (path, URL or `data:image/…`) |
| `answerImage` | no | Different picture for the back |

### Formatting

Questions and answers support simple Markdown: `**bold**`, `*italic*`, lists (`- item`), `` `code` `` and line breaks (`\n` in JSON).
Formulas use LaTeX: `$a^2 + b^2 = c^2$` inline or `$$\\frac{a}{b}$$` on its own line. In JSON, backslashes must be doubled.

Markdown and formula rendering load from a CDN; offline, cards fall back to plain text.

## Keyboard shortcuts

| Key | Action |
|---|---|
| <kbd>Space</kbd> / <kbd>Enter</kbd> | Flip card |
| <kbd>←</kbd> <kbd>→</kbd> | Previous / next card |
| <kbd>1</kbd> | Mark wrong |
| <kbd>2</kbd> | Mark right |
| <kbd>Ctrl</kbd>/<kbd>⌘</kbd> + <kbd>Enter</kbd> | Start studying (in the JSON box) / add card (in the editor) |

## Project structure

```
index.html   the complete app (HTML, CSS and JavaScript in one file)
sets/        card sets (*.json) – optional
images/      pictures used by card sets – optional
```

## Commit conventions

Commits follow [Conventional Commits](https://www.conventionalcommits.org/): `type(scope): summary`

- **Types:** `feat`, `fix`, `ui`, `a11y`, `refactor`, `perf`, `docs`, `chore`
- **Scopes:** `cards`, `study`, `review`, `exam`, `editor`, `import`, `render`, `images`, `theme`, `storage`
- The body explains *what* and *why*; a `Todoist: <task>` footer links a commit to its task.
