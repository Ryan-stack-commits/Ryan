/* ============================================================
   StudyFlash — main.js
   All application logic for the StudyFlash flashcard tool
   ============================================================ */

// ── STATE ────────────────────────────────────────────────────
let questions    = JSON.parse(sessionStorage.getItem('sf_questions') || '[]');
let editingId    = null;
let selectedSubject = null;
let quizQueue    = [];
let quizIndex    = 0;
let quizScore    = 0;
let quizResults  = [];
let timerInterval = null;

// ── STORAGE ──────────────────────────────────────────────────

/**
 * Persist the current questions array to sessionStorage.
 * Data survives page refreshes but clears when the tab closes.
 */
function saveQuestions() {
  sessionStorage.setItem('sf_questions', JSON.stringify(questions));
}

// ── NAVIGATION ───────────────────────────────────────────────

/**
 * Switch the visible screen by id.
 * Hides all .screen elements then shows #screen-{id}.
 * @param {string} id - one of: menu | enter | quiz-setup | quiz-play | score
 */
function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById('screen-' + id).classList.add('active');

  if (id === 'enter') {
    renderList();
  }

  if (id === 'quiz-setup') {
    selectedSubject = null;
    document.querySelectorAll('.subject-chip').forEach(c => c.classList.remove('selected'));
    document.getElementById('start-quiz-btn').style.display = 'none';
  }
}

// ── ENTER QUESTIONS ──────────────────────────────────────────

/**
 * Read the form fields, validate, then either save a new question
 * or update an existing one (if editingId is set).
 */
function submitQuestion() {
  const subject  = document.getElementById('form-subject').value;
  const question = document.getElementById('form-question').value.trim();
  const answer   = document.getElementById('form-answer').value.trim();
  const wrong    = document.getElementById('form-wrong').value.trim();

  if (!question || !answer || !wrong) {
    alert('Please fill in all fields.');
    return;
  }

  if (editingId !== null) {
    // Update existing question
    const idx = questions.findIndex(q => q.id === editingId);
    if (idx > -1) {
      questions[idx] = { id: editingId, subject, question, answer, wrong };
    }
    editingId = null;
  } else {
    // Add new question
    questions.push({
      id: Date.now(),   // unique timestamp ID
      subject,
      question,
      answer,
      wrong
    });
  }

  saveQuestions();
  clearForm();
  renderList();
}

/** Reset all form inputs back to their defaults. */
function clearForm() {
  document.getElementById('form-question').value = '';
  document.getElementById('form-answer').value   = '';
  document.getElementById('form-wrong').value    = '';
  document.getElementById('form-subject').value  = 'maths';
  editingId = null;
}

/** Clear the form and scroll back to the top so the user can add another question. */
function focusForm() {
  clearForm();
  document.getElementById('form-question').focus();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/**
 * Load an existing question into the form for editing.
 * @param {number} id - the question's timestamp id
 */
function editQuestion(id) {
  const q = questions.find(x => x.id === id);
  if (!q) return;

  editingId = id;
  document.getElementById('form-subject').value  = q.subject;
  document.getElementById('form-question').value = q.question;
  document.getElementById('form-answer').value   = q.answer;
  document.getElementById('form-wrong').value    = q.wrong;

  window.scrollTo({ top: 0, behavior: 'smooth' });
  document.getElementById('form-question').focus();
}

/**
 * Delete a question after confirmation.
 * @param {number} id - the question's timestamp id
 */
function deleteQuestion(id) {
  if (!confirm('Delete this question?')) return;
  questions = questions.filter(q => q.id !== id);
  saveQuestions();
  renderList();
}

/** Render the current question list into #question-list. */
function renderList() {
  const el = document.getElementById('question-list');

  if (questions.length === 0) {
    el.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">📋</div>
        No questions yet. Add one above!
      </div>`;
    return;
  }

  el.innerHTML = questions.map(q => `
    <div class="q-item">
      <div class="q-item-body">
        <span class="q-item-subject ${q.subject}">${cap(q.subject)}</span>
        <div class="q-text">${esc(q.question)}</div>
        <div class="q-ans">✓ ${esc(q.answer)} &nbsp;&nbsp; ✗ ${esc(q.wrong)}</div>
      </div>
      <div class="q-actions">
        <button class="btn btn-secondary btn-sm" onclick="editQuestion(${q.id})">Edit</button>
        <button class="btn btn-danger btn-sm"    onclick="deleteQuestion(${q.id})">Delete</button>
      </div>
    </div>
  `).join('');
}

// ── QUIZ SETUP ───────────────────────────────────────────────

/**
 * Handle subject chip selection.
 * Shows the Start Quiz button if questions exist for the selected subject.
 * @param {HTMLElement} el - the clicked subject chip
 */
function selectSubject(el) {
  document.querySelectorAll('.subject-chip').forEach(c => c.classList.remove('selected'));
  el.classList.add('selected');
  selectedSubject = el.dataset.subject;

  const btn  = document.getElementById('start-quiz-btn');
  const pool = getPool();

  if (pool.length === 0) {
    btn.style.display = 'none';
    alert('No questions found for that subject. Add some first!');
  } else {
    btn.style.display = 'inline-block';
    btn.textContent   = `Start Quiz → (${pool.length} question${pool.length !== 1 ? 's' : ''})`;
  }
}

/**
 * Return the pool of questions for the currently selected subject.
 * Returns all questions if subject is 'all' or null.
 * @returns {Array}
 */
function getPool() {
  if (!selectedSubject || selectedSubject === 'all') return [...questions];
  return questions.filter(q => q.subject === selectedSubject);
}

// ── QUIZ PLAY ────────────────────────────────────────────────

/** Initialise and begin a quiz session. */
function startQuiz() {
  const pool = getPool();
  if (pool.length === 0) { alert('No questions to quiz on!'); return; }

  quizQueue   = shuffle([...pool]);  // randomise order each time
  quizIndex   = 0;
  quizScore   = 0;
  quizResults = [];

  showScreen('quiz-play');
  showQuestion();
}

/** Display the current question with a 3-second countdown timer. */
function showQuestion() {
  if (quizIndex >= quizQueue.length) { showScore(); return; }

  const q     = quizQueue[quizIndex];
  const total = quizQueue.length;

  // Update progress
  document.getElementById('progress-fill').style.width =
    (quizIndex / total * 100) + '%';
  document.getElementById('quiz-counter').textContent =
    `Question ${quizIndex + 1} of ${total}`;

  // Populate question card
  document.getElementById('quiz-badge').textContent  = cap(q.subject);
  document.getElementById('quiz-badge').className    = `subject-badge ${q.subject}`;
  document.getElementById('quiz-question').textContent = q.question;
  document.getElementById('timer-display').style.opacity = '1';
  document.getElementById('answers-grid').style.display  = 'none';
  document.getElementById('feedback-msg').textContent    = '';

  // 3-second countdown
  let t = 3;
  document.getElementById('timer-display').textContent = t;
  clearInterval(timerInterval);

  timerInterval = setInterval(() => {
    t--;
    if (t <= 0) {
      clearInterval(timerInterval);
      document.getElementById('timer-display').style.opacity = '0';
      showAnswers(q);
    } else {
      document.getElementById('timer-display').textContent = t;
    }
  }, 1000);
}

/**
 * Reveal the two answer buttons (shuffled) after the timer ends.
 * @param {Object} q - the current question object
 */
function showAnswers(q) {
  const answers = shuffle([
    { text: q.answer, correct: true  },
    { text: q.wrong,  correct: false }
  ]);

  const grid = document.getElementById('answers-grid');
  grid.style.display = 'grid';
  grid.innerHTML = answers.map(a => `
    <button
      class="answer-btn"
      onclick="pickAnswer(this, ${a.correct}, '${escQ(q.answer)}')"
      data-correct="${a.correct}">
      ${esc(a.text)}
    </button>
  `).join('');
}

/**
 * Handle the user selecting an answer.
 * Shows green tick or red cross, then advances after 1.6s.
 * @param {HTMLElement} btn         - the clicked button
 * @param {boolean}     isCorrect   - whether the selected answer is correct
 * @param {string}      correctAnswer - the correct answer text (for feedback)
 */
function pickAnswer(btn, isCorrect, correctAnswer) {
  // Disable all buttons immediately
  document.querySelectorAll('.answer-btn').forEach(b => b.disabled = true);

  const msg = document.getElementById('feedback-msg');

  if (isCorrect) {
    btn.classList.add('correct');
    btn.innerHTML += ' <span class="feedback-icon">✓</span>';
    quizScore++;
    msg.textContent = 'Correct!';
    msg.style.color = 'var(--correct)';
  } else {
    btn.classList.add('wrong');
    btn.innerHTML += ' <span class="feedback-icon">✗</span>';
    // Also highlight the correct answer
    document.querySelectorAll('.answer-btn').forEach(b => {
      if (b.dataset.correct === 'true') {
        b.classList.add('correct');
        b.innerHTML += ' <span class="feedback-icon">✓</span>';
      }
    });
    msg.textContent = `Wrong! Correct answer: ${correctAnswer}`;
    msg.style.color = 'var(--wrong)';
  }

  quizResults.push({ q: quizQueue[quizIndex], correct: isCorrect });
  quizIndex++;
  setTimeout(showQuestion, 1600);
}

/** Calculate the final score and render the results screen. */
function showScore() {
  const total = quizQueue.length;
  const pct   = Math.round(quizScore / total * 100);

  document.getElementById('score-pct').textContent          = pct + '%';
  document.getElementById('progress-fill').style.width      = '100%';

  const details = quizResults.map(r => `
    <div class="score-row">
      <div>
        <span class="q-item-subject ${r.q.subject}"
          style="font-family:'Space Mono',monospace;font-size:10px;font-weight:700;
                 letter-spacing:1px;text-transform:uppercase;padding:2px 6px;
                 border:1.5px solid var(--ink);margin-right:8px;">
          ${cap(r.q.subject)}
        </span>
        <span style="font-size:13px;">${esc(r.q.question)}</span>
      </div>
      <span class="${r.correct ? 'score-correct' : 'score-wrong'}">
        ${r.correct ? '✓' : '✗'}
      </span>
    </div>
  `).join('');

  document.getElementById('score-details').innerHTML = details;
  showScreen('score');
}

// ── UTILITY FUNCTIONS ────────────────────────────────────────

/**
 * Fisher-Yates shuffle — randomly reorders an array in place.
 * @param {Array} arr
 * @returns {Array} the same array, shuffled
 */
function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Capitalise the first letter of a string.
 * @param {string} s
 * @returns {string}
 */
function cap(s) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/**
 * Escape special HTML characters to prevent XSS.
 * @param {string} s
 * @returns {string}
 */
function esc(s) {
  return String(s)
    .replace(/&/g,  '&amp;')
    .replace(/</g,  '&lt;')
    .replace(/>/g,  '&gt;')
    .replace(/"/g,  '&quot;');
}

/**
 * Escape single quotes for use inside onclick string attributes.
 * @param {string} s
 * @returns {string}
 */
function escQ(s) {
  return String(s).replace(/'/g, "\\'");
}

// ── INIT ─────────────────────────────────────────────────────
// Render the question list on first load (in case data exists in sessionStorage)
renderList();
