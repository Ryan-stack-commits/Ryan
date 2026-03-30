# StudyFlash — Flashcard Quiz Tool

A personalised flashcard study tool for Maths, English and Science.
Students can enter their own questions and quiz themselves before exams.

---

## Project Structure

```
studyflash/
│
├── static/
│   └── studyflash/
│       ├── styles.css       # All CSS — variables, layout, components
│       └── main.js          # All JavaScript — state, navigation, quiz logic
│
├── templates/
│   └── studyflash/
│       ├── layout.html      # Base template — header + font imports
│       ├── index.html       # Main entry point — includes all screens
│       ├── add.html         # Enter Questions screen + form
│       ├── subjects.html    # Quiz setup — subject selector
│       ├── quiz.html        # Quiz play — question card + answers
│       ├── score.html       # Results screen
│       └── delete.html      # Delete confirmation page
│
├── index.html               # Standalone runnable file (open in browser)
└── README.md                # This file
```

---

## How to Run

### Option 1 — Open directly in a browser (simplest)
Double-click `index.html` — the app runs entirely in the browser.
No server or install required.

### Option 2 — Open in VS Code with Live Server
1. Install the **Live Server** extension in VS Code
2. Right-click `index.html` → **Open with Live Server**
3. The app opens at `http://127.0.0.1:5500`

---

## Features

| Feature | Detail |
|---|---|
| Subject selection | Maths, English, Science |
| Question entry | Subject dropdown, question, correct answer, decoy answer |
| Edit & Delete | Inline controls on every question card |
| Session storage | Questions persist across page refreshes |
| Randomised order | Questions shuffled differently each session |
| 3-second timer | Question visible for 3 seconds then hidden |
| Answer reveal | Two answers shown side by side |
| Instant feedback | Green tick or red cross on selection |
| Score screen | Percentage score + per-question breakdown |

---

## File Descriptions

### `static/studyflash/styles.css`
All visual styling. Organised into sections:
CSS variables, reset, header, screens, main menu,
form, buttons, question list, quiz setup, quiz play,
score screen, and responsive breakpoints.

### `static/studyflash/main.js`
All application logic. Organised into sections:
State, storage, navigation, enter questions,
quiz setup, quiz play, score, and utility functions.

### `templates/studyflash/`
HTML templates following Django-style template inheritance.
Each screen is its own partial file included by index.html.

---

## Technologies Used

| Technology | Purpose |
|---|---|
| HTML5 | Page structure and templates |
| CSS3 | Styling, layout (Grid, Flexbox), animations |
| JavaScript ES6 | App logic, DOM manipulation, sessionStorage |
| Google Fonts | Syne (headings) + Space Mono (labels) |
| sessionStorage | Client-side data persistence |
