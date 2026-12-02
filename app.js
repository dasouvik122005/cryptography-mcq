"use strict";

/**
 * Fallback copy of the 11 complete questions from mcq.json so the app works
 * even when opened directly via file:// where fetch() is blocked by CORS.
 */
const EMBEDDED_FALLBACK_QUESTIONS = [
  {
    id: 134,
    question: "1. AES uses a ____________ bit block size and a key size of __________ bits.",
    options: {
      a: "128; 128 or 256",
      b: "64; 128 or 192",
      c: "256; 128, 192, or 256",
      d: "128; 128, 192, or 256"
    },
    answer: { option: "d", text: "128; 128, 192, or 256" }
  },
  {
    id: 135,
    question: "Which one of the following is not a cryptographic algorithm- JUPITER, Blowfish, RC6, Rijndael and Serpent?",
    options: {
      a: "JUPITER",
      b: "Blowfish",
      c: "Serpent",
      d: "Rijndael"
    },
    answer: { option: "a", text: "JUPITER" }
  },
  {
    id: 136,
    question: "Which algorithm among – MARS, Blowfish, RC6, Rijndael and Serpent – was chosen as the AES algorithm?",
    options: {
      a: "MARS",
      b: "Blowfish",
      c: "RC6",
      d: "Rijndael"
    },
    answer: { option: "d", text: "Rijndael" }
  },
  {
    id: 137,
    question: "How many rounds does the AES-192 perform?",
    options: { a: "10", b: "12", c: "14", d: "16" },
    answer: { option: "b", text: "12" }
  },
  {
    id: 138,
    question: "How many rounds does the AES-256 perform?",
    options: { a: "10", b: "12", c: "14", d: "16" },
    answer: { option: "c", text: "14" }
  },
  {
    id: 139,
    question: "What is the expanded key size of AES-192?",
    options: { a: "44 words", b: "60 words", c: "52 words", d: "36 words" },
    answer: { option: "c", text: "52 words" }
  },
  {
    id: 140,
    question: "The 4×4 byte matrices in the AES algorithm are called",
    options: { a: "States", b: "Words", c: "Transitions", d: "Permutations" },
    answer: { option: "a", text: "States" }
  },
  {
    id: 141,
    question: "How many modes of operation are there in in DES and AES?",
    options: { a: "4", b: "3", c: "2", d: "5" },
    answer: { option: "d", text: "5" }
  },
  {
    id: 142,
    question: "Find the solution of x2≡ 3 mod 11",
    options: {
      a: "x ≡ -9 mod 11 and x≡ 9 mod 11",
      b: "x ≡ 9 mod 11",
      c: "No Solution",
      d: "x ≡ 5 mod 11 and x ≡ 6 mod 11"
    },
    answer: { option: "d", text: "x ≡ 5 mod 11 and x ≡ 6 mod 11" }
  },
  {
    id: 143,
    question: "Find the solution of x2≡ 2 mod 11",
    options: {
      a: "No Solution",
      b: "x ≡ 9 mod 11",
      c: "x ≡ 4 mod 11",
      d: "x ≡ 4 mod 11 and x ≡ 7 mod 11"
    },
    answer: { option: "a", text: "No Solution" }
  },
  {
    id: 144,
    question: "Find the solution of x2≡ 16 mod 23",
    options: {
      a: "x = 6 and 17",
      b: "x = 4 and 19",
      c: "x = 11 and 12",
      d: "x = 7 and 16"
    },
    answer: { option: "b", text: "x = 4 and 19" }
  }
];

const STORAGE_KEYS = {
  theme: "mcq_quiz_theme",
  customBank: "mcq_quiz_custom_bank",
  missed: "mcq_quiz_missed_questions",
  bestScore: "mcq_quiz_best_score"
};

/**
 * Normalize a single raw question object into a consistent internal format.
 * Returns null if the object is incomplete or invalid.
 */
function normalizeQuestion(raw, fallbackIndex) {
  if (!raw || typeof raw !== "object") return null;
  if (typeof raw.question !== "string" || !raw.question.trim()) return null;

  let optionsList = [];
  if (Array.isArray(raw.options)) {
    const keys = ["a", "b", "c", "d", "e", "f"];
    optionsList = raw.options
      .map((val, idx) => ({ key: keys[idx] || String(idx + 1), text: String(val) }))
      .filter((o) => o.text.trim().length > 0);
  } else if (raw.options && typeof raw.options === "object") {
    optionsList = Object.entries(raw.options)
      .map(([k, v]) => ({ key: String(k).trim().toLowerCase(), text: String(v) }))
      .filter((o) => o.key && o.text.trim().length > 0);
  }

  if (optionsList.length < 2) return null;

  let correctKey = "";
  let correctText = "";
  const rawAns = raw.answer ?? raw.correct ?? raw.correctAnswer;

  if (rawAns && typeof rawAns === "object") {
    if (rawAns.option !== undefined && rawAns.option !== null) {
      correctKey = String(rawAns.option).trim().toLowerCase();
    }
    if (rawAns.text !== undefined && rawAns.text !== null) {
      correctText = String(rawAns.text);
    }
  } else if (typeof rawAns === "string") {
    const trimmed = rawAns.trim();
    const byKey = optionsList.find((o) => o.key === trimmed.toLowerCase());
    if (byKey) {
      correctKey = byKey.key;
      correctText = byKey.text;
    } else {
      const byText = optionsList.find((o) => o.text.trim() === trimmed);
      if (byText) {
        correctKey = byText.key;
        correctText = byText.text;
      }
    }
  } else if (typeof rawAns === "number" && optionsList[rawAns]) {
    correctKey = optionsList[rawAns].key;
    correctText = optionsList[rawAns].text;
  }

  // Fallback match by text if key wasn't matched directly
  if (!optionsList.some((o) => o.key === correctKey) && correctText) {
    const found = optionsList.find((o) => o.text.trim() === correctText.trim());
    if (found) correctKey = found.key;
  }

  const matchedOption = optionsList.find((o) => o.key === correctKey);
  const note = typeof raw.note === "string" ? raw.note.trim() : "";
  if (!matchedOption && !correctText && !note) return null;

  return {
    id: raw.id !== undefined ? raw.id : fallbackIndex + 1,
    question: raw.question.trim(),
    options: optionsList,
    correctKey: matchedOption ? matchedOption.key : null,
    correctText: correctText || (matchedOption ? matchedOption.text : ""),
    note
  };
}

/**
 * Extract balanced JSON object substrings from fragmented/partial JSON text.
 */
function extractObjectCandidates(text) {
  const candidates = [];
  let inString = false;
  let escaped = false;
  let depth = 0;
  let start = -1;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];

    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === "\\") {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }

    if (ch === '"') {
      inString = true;
      continue;
    }

    if (ch === "{") {
      if (depth === 0) start = i;
      depth++;
    } else if (ch === "}") {
      if (depth > 0) {
        depth--;
        if (depth === 0 && start !== -1) {
          candidates.push(text.slice(start, i + 1));
          start = -1;
        }
      }
    }
  }

  return candidates;
}

/**
 * Tolerant parser for both standard JSON and truncated/fragmented JSON files.
 */
function parseMcqData(rawText) {
  const trimmed = (rawText || "").trim();
  if (!trimmed) {
    return { questions: [], recoveredFromFragment: false, skippedCount: 0 };
  }

  // 1. Standard JSON parse
  try {
    const parsed = JSON.parse(trimmed);
    let rawArray = [];
    let title = "";
    if (Array.isArray(parsed)) {
      rawArray = parsed;
    } else if (parsed && typeof parsed === "object") {
      if (typeof parsed.title === "string") title = parsed.title.trim();
      rawArray =
        parsed.questions ||
        parsed.mcqs ||
        parsed.items ||
        parsed.data ||
        (parsed.question ? [parsed] : []);
    }

    const questions = [];
    const skippedIds = [];
    let skippedCount = 0;
    rawArray.forEach((item, idx) => {
      const normalized = normalizeQuestion(item, idx);
      if (normalized) {
        questions.push(normalized);
      } else {
        skippedCount++;
        if (item && item.id !== undefined) skippedIds.push(`#${item.id}`);
      }
    });

    if (questions.length > 0) {
      return { title, questions, recoveredFromFragment: false, skippedCount, skippedIds };
    }
  } catch {
    // Fall through to tolerant fragment recovery
  }

  // 2. Fragment recovery: scan balanced {...} blocks that contain a question
  const blocks = extractObjectCandidates(trimmed);
  const questions = [];
  let skippedCount = 0;

  for (const block of blocks) {
    try {
      const obj = JSON.parse(block);
      const normalized = normalizeQuestion(obj, questions.length);
      if (normalized) {
        questions.push(normalized);
      } else if (obj && typeof obj === "object" && (obj.question || obj.options || obj.answer)) {
        skippedCount++;
      }
    } catch {
      skippedCount++;
    }
  }

  // Count leading/trailing truncated fragments if braces were unbalanced
  const hasLeadingFragment = /^[^\[{]*"[a-d]"\s*:/.test(trimmed);
  const openCount = (trimmed.match(/\{/g) || []).length;
  const closeCount = (trimmed.match(/\}/g) || []).length;
  if (hasLeadingFragment) skippedCount++;
  if (openCount !== closeCount) skippedCount++;

  return {
    questions,
    recoveredFromFragment: questions.length > 0,
    skippedCount
  };
}

function shuffleArray(items) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function formatDuration(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function questionSignature(q) {
  return `${q.id}::${q.question.slice(0, 60)}`;
}

/* ==================== UI & Quiz Controller ==================== */

if (typeof document !== "undefined") {
  const state = {
    bank: [],
    bankSourceLabel: "mcq.json",
    parserNotice: "",
    session: null, // Active quiz state
    timerHandle: null,
    reviewFilter: "all"
  };

  const els = {
    setupView: document.getElementById("setup-view"),
    quizView: document.getElementById("quiz-view"),
    resultsView: document.getElementById("results-view"),

    bankStatusPill: document.getElementById("bank-status-pill"),
    bankSummaryText: document.getElementById("bank-summary-text"),
    totalBankCount: document.getElementById("total-bank-count"),
    missedBankCount: document.getElementById("missed-bank-count"),
    bestScoreStat: document.getElementById("best-score-stat"),
    parserNotice: document.getElementById("parser-notice"),

    modeOptions: document.querySelectorAll(".mode-option"),
    questionCountSelect: document.getElementById("question-count-select"),
    timerSelect: document.getElementById("timer-select"),
    shuffleQuestionsToggle: document.getElementById("shuffle-questions-toggle"),
    shuffleOptionsToggle: document.getElementById("shuffle-options-toggle"),
    startQuizBtn: document.getElementById("start-quiz-btn"),
    startMissedBtn: document.getElementById("start-missed-btn"),
    missedBtnCount: document.getElementById("missed-btn-count"),

    quizProgressLabel: document.getElementById("quiz-progress-label"),
    quizModeBadge: document.getElementById("quiz-mode-badge"),
    quizIdBadge: document.getElementById("quiz-id-badge"),
    quizProgressBar: document.getElementById("quiz-progress-bar"),
    liveScoreBox: document.getElementById("live-score-box"),
    liveScoreValue: document.getElementById("live-score-value"),
    timerBox: document.getElementById("timer-box"),
    timerValue: document.getElementById("timer-value"),
    flagQuestionBtn: document.getElementById("flag-question-btn"),
    exitQuizBtn: document.getElementById("exit-quiz-btn"),

    questionText: document.getElementById("question-text"),
    optionsList: document.getElementById("options-list"),
    feedbackBanner: document.getElementById("feedback-banner"),
    prevQuestionBtn: document.getElementById("prev-question-btn"),
    nextQuestionBtn: document.getElementById("next-question-btn"),
    finishQuizBtn: document.getElementById("finish-quiz-btn"),
    answeredCountLabel: document.getElementById("answered-count-label"),
    questionGrid: document.getElementById("question-grid"),

    scoreRingProgress: document.getElementById("score-ring-progress"),
    resultPercent: document.getElementById("result-percent"),
    resultHeadline: document.getElementById("result-headline"),
    resultSubtext: document.getElementById("result-subtext"),
    statCorrect: document.getElementById("stat-correct"),
    statWrong: document.getElementById("stat-wrong"),
    statSkipped: document.getElementById("stat-skipped"),
    statTime: document.getElementById("stat-time"),
    retryQuizBtn: document.getElementById("retry-quiz-btn"),
    retryWrongBtn: document.getElementById("retry-wrong-btn"),
    backSetupBtn: document.getElementById("back-setup-btn"),
    filterTabs: document.querySelectorAll(".filter-tab"),
    reviewList: document.getElementById("review-list"),

    themeToggleBtn: document.getElementById("theme-toggle-btn"),
    themeIcon: document.getElementById("theme-icon"),

    openImportBtn: document.getElementById("open-import-btn"),
    importModal: document.getElementById("import-modal"),
    closeImportBtn: document.getElementById("close-import-btn"),
    dropZone: document.getElementById("drop-zone"),
    jsonFileInput: document.getElementById("json-file-input"),
    browseFileBtn: document.getElementById("browse-file-btn"),
    jsonPasteArea: document.getElementById("json-paste-area"),
    applyPasteBtn: document.getElementById("apply-paste-btn"),
    resetDefaultBankBtn: document.getElementById("reset-default-bank-btn"),
    importErrorMsg: document.getElementById("import-error-msg")
  };

  /* ---- Storage Helpers ---- */
  function getMissedSet() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.missed);
      return new Set(raw ? JSON.parse(raw) : []);
    } catch {
      return new Set();
    }
  }

  function saveMissedSet(set) {
    localStorage.setItem(STORAGE_KEYS.missed, JSON.stringify([...set]));
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    els.themeIcon.textContent = theme === "dark" ? "☀️" : "🌙";
    localStorage.setItem(STORAGE_KEYS.theme, theme);
  }

  function showView(viewName) {
    els.setupView.classList.toggle("active", viewName === "setup");
    els.quizView.classList.toggle("active", viewName === "quiz");
    els.resultsView.classList.toggle("active", viewName === "results");
  }

  /* ---- Bank Loading ---- */
  function setQuestionBank(questions, sourceLabel, noticeText = "") {
    state.bank = questions;
    state.bankSourceLabel = sourceLabel;
    state.parserNotice = noticeText;
    updateSetupStats();
  }

  function updateSetupStats() {
    const count = state.bank.length;
    const missedSet = getMissedSet();
    const missedInBank = state.bank.filter((q) => missedSet.has(questionSignature(q)));
    const best = localStorage.getItem(STORAGE_KEYS.bestScore);

    els.bankStatusPill.textContent = `${count} Questions • ${state.bankSourceLabel}`;
    els.totalBankCount.textContent = String(count);
    els.missedBankCount.textContent = String(missedInBank.length);
    els.bestScoreStat.textContent = best ? `${best}%` : "—";

    if (count > 0) {
      const ids = state.bank.map((q) => q.id);
      const allNumeric = ids.every((id) => typeof id === "number");
      const rangeInfo = allNumeric ? ` (IDs #${Math.min(...ids)}–#${Math.max(...ids)})` : "";
      els.bankSummaryText.textContent = `Loaded ${count} questions from ${state.bankSourceLabel}${rangeInfo}. Choose a mode below to begin.`;
    } else {
      els.bankSummaryText.textContent = "No questions loaded yet. Use 'Load JSON' to import your questions.";
    }

    if (state.parserNotice) {
      els.parserNotice.textContent = state.parserNotice;
      els.parserNotice.classList.remove("hidden");
    } else {
      els.parserNotice.classList.add("hidden");
    }

    els.startQuizBtn.disabled = count === 0;
    els.startMissedBtn.classList.toggle("hidden", missedInBank.length === 0);
    els.missedBtnCount.textContent = String(missedInBank.length);
  }

  async function loadWorkspaceMcqJson() {
    // Check if user previously saved a custom bank
    const savedCustom = localStorage.getItem(STORAGE_KEYS.customBank);
    if (savedCustom) {
      try {
        const parsed = JSON.parse(savedCustom);
        if (parsed && Array.isArray(parsed.questions) && parsed.questions.length > 0) {
          setQuestionBank(
            parsed.questions,
            parsed.sourceLabel || "Custom JSON",
            "Using your imported question bank. Click 'Load JSON' → 'Reset to Workspace mcq.json' to restore the default file."
          );
          return;
        }
      } catch {
        localStorage.removeItem(STORAGE_KEYS.customBank);
      }
    }

    await fetchDefaultMcqJson();
  }

  function buildLoadNotice(result, sourceLabel) {
    if (result.recoveredFromFragment) {
      return `Note: ${sourceLabel} contains partial JSON fragments — recovered ${result.questions.length} complete questions (${result.skippedCount} incomplete fragment(s) skipped).`;
    }
    const ungradable = result.questions.filter((q) => q.correctKey === null);
    if (result.skippedCount > 0) {
      const idsText = result.skippedIds?.length ? ` (${result.skippedIds.join(", ")})` : "";
      return `Note: Loaded ${result.questions.length} questions from ${sourceLabel}. Skipped ${result.skippedCount} invalid item(s)${idsText}.`;
    }
    if (ungradable.length > 0) {
      const idsText = ungradable.map((q) => `#${q.id}`).join(", ");
      return `All ${result.questions.length} questions loaded (${idsText} has no matching option in the source and will display its note instead of counting against your score).`;
    }
    return "";
  }

  async function fetchDefaultMcqJson() {
    try {
      const res = await fetch("./mcq.json", { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const text = await res.text();
      const result = parseMcqData(text);

      if (result.questions.length > 0) {
        const label = result.title ? `${result.title} (mcq.json)` : "mcq.json";
        setQuestionBank(result.questions, label, buildLoadNotice(result, label));
        return;
      }
      throw new Error("No valid questions found in mcq.json");
    } catch {
      // Fallback for file:// or missing fetch
      const fallback = EMBEDDED_FALLBACK_QUESTIONS.map((q, idx) => normalizeQuestion(q, idx)).filter(Boolean);
      const isFileProto = window.location.protocol === "file:";
      const notice = isFileProto
        ? "Opened directly via file:// — loaded the built-in copy of mcq.json (11 questions). You can drag & drop any updated mcq.json file onto this window or click 'Load JSON' anytime."
        : "Could not fetch ./mcq.json — loaded embedded sample questions instead. Click 'Load JSON' to import a file.";
      setQuestionBank(fallback, "mcq.json (embedded)", notice);
    }
  }

  /* ---- Quiz Session Lifecycle ---- */
  function buildSessionQuestions(sourceQuestions, countChoice, shuffleQuestions, shuffleOptions) {
    let pool = [...sourceQuestions];
    if (shuffleQuestions) {
      pool = shuffleArray(pool);
    }
    if (countChoice !== "all") {
      const limit = parseInt(countChoice, 10);
      if (!Number.isNaN(limit) && limit > 0) {
        pool = pool.slice(0, Math.min(limit, pool.length));
      }
    }

    const letterKeys = ["a", "b", "c", "d", "e", "f"];
    return pool.map((q) => {
      if (!shuffleOptions) {
        return {
          ...q,
          options: q.options.map((o) => ({ ...o }))
        };
      }
      const shuffled = shuffleArray(q.options);
      let newCorrectKey = q.correctKey;
      const remapped = shuffled.map((opt, idx) => {
        const newKey = letterKeys[idx] || String(idx + 1);
        if (opt.key === q.correctKey) {
          newCorrectKey = newKey;
        }
        return { key: newKey, text: opt.text };
      });
      return {
        ...q,
        options: remapped,
        correctKey: newCorrectKey
      };
    });
  }

  function startQuiz(customPool = null) {
    const mode = document.querySelector('input[name="quiz-mode"]:checked').value;
    const countChoice = customPool ? "all" : els.questionCountSelect.value;
    const shuffleQuestions = els.shuffleQuestionsToggle.checked;
    const shuffleOptions = els.shuffleOptionsToggle.checked;
    const perQuestionSec = els.timerSelect.value === "none" ? 0 : parseInt(els.timerSelect.value, 10);

    const sourcePool = customPool || state.bank;
    const questions = buildSessionQuestions(sourcePool, countChoice, shuffleQuestions, shuffleOptions);
    if (questions.length === 0) return;

    const totalTimerSec = perQuestionSec > 0 ? perQuestionSec * questions.length : 0;

    state.session = {
      mode,
      questions,
      currentIndex: 0,
      answers: new Array(questions.length).fill(null), // selected key or null
      flagged: new Array(questions.length).fill(false),
      startedAt: Date.now(),
      elapsedSeconds: 0,
      totalTimerSec,
      remainingSeconds: totalTimerSec
    };

    showView("quiz");
    startTimer();
    renderQuizQuestion();
  }

  function startTimer() {
    stopTimer();
    if (!state.session) return;

    const hasCountdown = state.session.totalTimerSec > 0;
    els.timerBox.classList.remove("hidden", "timer-low");
    els.timerValue.textContent = hasCountdown
      ? formatDuration(state.session.remainingSeconds)
      : "00:00";

    state.timerHandle = setInterval(() => {
      if (!state.session) return;
      state.session.elapsedSeconds++;

      if (hasCountdown) {
        state.session.remainingSeconds = Math.max(0, state.session.totalTimerSec - state.session.elapsedSeconds);
        els.timerValue.textContent = formatDuration(state.session.remainingSeconds);
        els.timerBox.classList.toggle("timer-low", state.session.remainingSeconds <= 15);

        if (state.session.remainingSeconds <= 0) {
          finishQuiz();
        }
      } else {
        els.timerValue.textContent = formatDuration(state.session.elapsedSeconds);
      }
    }, 1000);
  }

  function stopTimer() {
    if (state.timerHandle) {
      clearInterval(state.timerHandle);
      state.timerHandle = null;
    }
  }

  function renderQuizQuestion() {
    const s = state.session;
    if (!s) return;

    const idx = s.currentIndex;
    const q = s.questions[idx];
    const selected = s.answers[idx];
    const isPractice = s.mode === "practice";
    const isLocked = isPractice && selected !== null;

    // Header & Progress
    els.quizProgressLabel.textContent = `Question ${idx + 1} of ${s.questions.length}`;
    els.quizModeBadge.textContent = isPractice ? "Practice Mode" : "Exam Mode";
    els.quizModeBadge.className = `badge ${isPractice ? "badge-green" : "badge-amber"}`;
    els.quizIdBadge.textContent = `ID #${q.id}`;

    const answeredCount = s.answers.filter((a) => a !== null).length;
    els.quizProgressBar.style.width = `${((idx + 1) / s.questions.length) * 100}%`;
    els.answeredCountLabel.textContent = `${answeredCount} / ${s.questions.length} answered`;

    // Live score in Practice Mode
    if (isPractice) {
      const gradableAnswered = s.questions.reduce((acc, item, i) => {
        return acc + (item.correctKey !== null && s.answers[i] !== null ? 1 : 0);
      }, 0);
      const correctSoFar = s.questions.reduce((acc, item, i) => {
        return acc + (item.correctKey !== null && s.answers[i] === item.correctKey ? 1 : 0);
      }, 0);
      els.liveScoreBox.classList.remove("hidden");
      els.liveScoreValue.textContent = `${correctSoFar} / ${gradableAnswered}`;
    } else {
      els.liveScoreBox.classList.add("hidden");
    }

    // Flag button
    const isFlagged = s.flagged[idx];
    els.flagQuestionBtn.classList.toggle("flagged-active", isFlagged);
    els.flagQuestionBtn.textContent = isFlagged ? "⚑ Flagged" : "⚑ Flag";

    // Question & Options
    els.questionText.textContent = q.question;
    els.optionsList.innerHTML = "";

    q.options.forEach((opt) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "option-btn";
      btn.disabled = isLocked;

      const isSelected = selected === opt.key;
      const hasValidOption = q.correctKey !== null;
      const isCorrect = hasValidOption && opt.key === q.correctKey;

      if (isLocked) {
        if (isCorrect) btn.classList.add("correct");
        else if (isSelected && hasValidOption) btn.classList.add("wrong");
        else if (isSelected) btn.classList.add("selected");
      } else if (isSelected) {
        btn.classList.add("selected");
      }

      const keyBadge = document.createElement("span");
      keyBadge.className = "option-key";
      keyBadge.textContent = opt.key.toUpperCase();

      const textSpan = document.createElement("span");
      textSpan.className = "option-text";
      textSpan.textContent = opt.text;

      btn.appendChild(keyBadge);
      btn.appendChild(textSpan);

      if (isLocked && (isCorrect || isSelected)) {
        const tag = document.createElement("span");
        tag.className = "option-state-tag";
        tag.textContent = isCorrect ? "✓ Correct" : hasValidOption ? "✕ Your choice" : "Selected";
        btn.appendChild(tag);
      }

      btn.addEventListener("click", () => selectOption(opt.key));
      els.optionsList.appendChild(btn);
    });

    // Feedback banner in Practice Mode
    if (isLocked) {
      if (q.correctKey === null) {
        els.feedbackBanner.className = "feedback-banner info";
        const answerPart = q.correctText ? `Expected answer: ${q.correctText}. ` : "";
        els.feedbackBanner.textContent = `${answerPart}${q.note || "No matching option listed in source."}`;
      } else {
        const wasRight = selected === q.correctKey;
        els.feedbackBanner.className = `feedback-banner ${wasRight ? "correct" : "wrong"}`;
        els.feedbackBanner.textContent = wasRight
          ? "Correct! Nice work."
          : `Incorrect. Correct answer: ${q.correctKey.toUpperCase()}) ${q.correctText}`;
      }
      els.feedbackBanner.classList.remove("hidden");
    } else {
      els.feedbackBanner.classList.add("hidden");
    }

    // Navigation buttons
    const isFirst = idx === 0;
    const isLast = idx === s.questions.length - 1;
    els.prevQuestionBtn.disabled = isFirst;
    els.nextQuestionBtn.classList.toggle("hidden", isLast);
    els.finishQuizBtn.classList.toggle("hidden", !isLast && isPractice && answeredCount < s.questions.length);

    // Always allow submitting on Exam Mode or on last question
    if (!isPractice) {
      els.finishQuizBtn.classList.remove("hidden");
    }

    renderQuestionNavigator();
  }

  function renderQuestionNavigator() {
    const s = state.session;
    if (!s) return;

    els.questionGrid.innerHTML = "";
    s.questions.forEach((q, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "nav-num-btn";
      btn.textContent = String(idx + 1);

      const ans = s.answers[idx];
      if (idx === s.currentIndex) btn.classList.add("current");
      if (s.flagged[idx]) btn.classList.add("flagged");

      if (ans !== null) {
        if (s.mode === "practice") {
          if (q.correctKey === null) btn.classList.add("info");
          else btn.classList.add(ans === q.correctKey ? "correct" : "wrong");
        } else {
          btn.classList.add("answered");
        }
      }

      btn.addEventListener("click", () => {
        s.currentIndex = idx;
        renderQuizQuestion();
      });

      els.questionGrid.appendChild(btn);
    });
  }

  function selectOption(optionKey) {
    const s = state.session;
    if (!s) return;

    if (s.mode === "practice" && s.answers[s.currentIndex] !== null) {
      return; // Already locked in practice mode
    }

    s.answers[s.currentIndex] = optionKey;
    renderQuizQuestion();
  }

  function toggleFlagCurrent() {
    const s = state.session;
    if (!s) return;
    s.flagged[s.currentIndex] = !s.flagged[s.currentIndex];
    renderQuizQuestion();
  }

  function navigateQuestion(delta) {
    const s = state.session;
    if (!s) return;
    const nextIdx = s.currentIndex + delta;
    if (nextIdx >= 0 && nextIdx < s.questions.length) {
      s.currentIndex = nextIdx;
      renderQuizQuestion();
    }
  }

  function finishQuiz() {
    stopTimer();
    const s = state.session;
    if (!s) return;

    let correct = 0;
    let wrong = 0;
    let skipped = 0;
    let ungradable = 0;
    const missedSet = getMissedSet();

    s.questions.forEach((q, i) => {
      const ans = s.answers[i];
      const sig = questionSignature(q);
      if (q.correctKey === null) {
        ungradable++;
        missedSet.delete(sig);
      } else if (ans === null) {
        skipped++;
        missedSet.add(sig);
      } else if (ans === q.correctKey) {
        correct++;
        missedSet.delete(sig);
      } else {
        wrong++;
        missedSet.add(sig);
      }
    });

    saveMissedSet(missedSet);

    const gradableTotal = s.questions.length - ungradable;
    const percent = gradableTotal > 0 ? Math.round((correct / gradableTotal) * 100) : 100;
    const prevBest = parseInt(localStorage.getItem(STORAGE_KEYS.bestScore) || "0", 10);
    if (percent > prevBest) {
      localStorage.setItem(STORAGE_KEYS.bestScore, String(percent));
    }

    // Populate Results View
    const circumference = 2 * Math.PI * 52;
    const offset = circumference - (percent / 100) * circumference;
    els.scoreRingProgress.style.strokeDashoffset = String(circumference);
    requestAnimationFrame(() => {
      els.scoreRingProgress.style.strokeDashoffset = String(offset);
    });
    els.scoreRingProgress.style.stroke =
      percent >= 80 ? "var(--green)" : percent >= 50 ? "var(--accent)" : "var(--red)";

    els.resultPercent.textContent = `${percent}%`;
    els.resultHeadline.textContent =
      percent >= 85 ? "Excellent Work!" : percent >= 60 ? "Solid Effort!" : "Keep Practicing!";
    const ungradableSuffix = ungradable > 0 ? ` (${ungradable} ungraded misprint item excluded from percentage)` : "";
    els.resultSubtext.textContent = `You answered ${correct} out of ${gradableTotal} gradable questions correctly in ${s.mode === "practice" ? "Practice" : "Exam"} Mode${ungradableSuffix}.`;

    els.statCorrect.textContent = String(correct);
    els.statWrong.textContent = String(wrong);
    els.statSkipped.textContent = String(skipped);
    els.statTime.textContent = formatDuration(s.elapsedSeconds);

    const wrongCount = wrong + skipped;
    els.retryWrongBtn.classList.toggle("hidden", wrongCount === 0);

    state.reviewFilter = "all";
    els.filterTabs.forEach((tab) => {
      tab.classList.toggle("active", tab.dataset.filter === "all");
    });

    showView("results");
    renderReviewList();
    updateSetupStats();
  }

  function renderReviewList() {
    const s = state.session;
    if (!s) return;

    els.reviewList.innerHTML = "";
    const filter = state.reviewFilter;

    const items = s.questions
      .map((q, idx) => {
        const isUngradable = q.correctKey === null;
        return {
          q,
          idx,
          userKey: s.answers[idx],
          flagged: s.flagged[idx],
          isUngradable,
          isCorrect: !isUngradable && s.answers[idx] === q.correctKey
        };
      })
      .filter((entry) => {
        if (filter === "wrong") return !entry.isUngradable && !entry.isCorrect;
        if (filter === "correct") return entry.isCorrect;
        if (filter === "flagged") return entry.flagged;
        return true;
      });

    if (items.length === 0) {
      const empty = document.createElement("p");
      empty.className = "muted";
      empty.textContent = "No questions match this filter.";
      els.reviewList.appendChild(empty);
      return;
    }

    items.forEach(({ q, idx, userKey, flagged, isUngradable, isCorrect }) => {
      const card = document.createElement("div");
      card.className = "review-item";

      const head = document.createElement("div");
      head.className = "review-item-head";

      const leftBadges = document.createElement("div");
      leftBadges.style.display = "flex";
      leftBadges.style.gap = "8px";
      leftBadges.innerHTML = `
        <span class="badge badge-muted">Q${idx + 1} • ID #${q.id}</span>
        ${flagged ? '<span class="badge badge-amber">Flagged</span>' : ""}
      `;

      const statusBadge = document.createElement("span");
      statusBadge.className = `badge ${isCorrect ? "badge-green" : "badge-amber"}`;
      if (!isUngradable && !isCorrect && userKey !== null) {
        statusBadge.style.background = "var(--red-soft)";
        statusBadge.style.color = "var(--red)";
      }
      statusBadge.textContent = isUngradable
        ? "Source Note"
        : isCorrect
          ? "✓ Correct"
          : userKey === null
            ? "Skipped"
            : "✕ Incorrect";

      head.appendChild(leftBadges);
      head.appendChild(statusBadge);

      const qText = document.createElement("div");
      qText.className = "review-question";
      qText.textContent = q.question;

      const ansWrap = document.createElement("div");
      ansWrap.className = "review-answers";

      const userOpt = q.options.find((o) => o.key === userKey);
      const userLine = document.createElement("div");
      userLine.innerHTML = userOpt
        ? `<strong>Your Answer:</strong> <span class="${isUngradable ? "" : isCorrect ? "text-green" : "text-red"}">${userOpt.key.toUpperCase()}) ${escapeHtml(userOpt.text)}</span>`
        : `<strong>Your Answer:</strong> <span class="muted">Not answered</span>`;

      ansWrap.appendChild(userLine);

      if (isUngradable) {
        const infoLine = document.createElement("div");
        infoLine.innerHTML = `<strong>Expected Answer:</strong> <span class="text-green">${escapeHtml(q.correctText || "N/A")}</span>`;
        ansWrap.appendChild(infoLine);
        if (q.note) {
          const noteLine = document.createElement("div");
          noteLine.className = "muted-sm";
          noteLine.textContent = q.note;
          ansWrap.appendChild(noteLine);
        }
      } else if (!isCorrect) {
        const correctLine = document.createElement("div");
        correctLine.innerHTML = `<strong>Correct Answer:</strong> <span class="text-green">${q.correctKey.toUpperCase()}) ${escapeHtml(q.correctText)}</span>`;
        ansWrap.appendChild(correctLine);
      }

      card.appendChild(head);
      card.appendChild(qText);
      card.appendChild(ansWrap);
      els.reviewList.appendChild(card);
    });
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  /* ---- JSON Import Modal & Drag-and-Drop ---- */
  function openImportModal() {
    els.importErrorMsg.classList.add("hidden");
    els.importModal.classList.remove("hidden");
  }

  function closeImportModal() {
    els.importModal.classList.add("hidden");
  }

  function importRawJsonText(rawText, sourceLabel) {
    const result = parseMcqData(rawText);
    if (result.questions.length === 0) {
      els.importErrorMsg.textContent =
        "Could not find any valid MCQ questions in that JSON. Ensure each item has 'question', 'options', and 'answer'.";
      els.importErrorMsg.classList.remove("hidden");
      return false;
    }

    const label = result.title ? `${result.title} (${sourceLabel})` : sourceLabel;
    localStorage.setItem(
      STORAGE_KEYS.customBank,
      JSON.stringify({ sourceLabel: label, questions: result.questions })
    );

    setQuestionBank(result.questions, label, buildLoadNotice(result, label));
    closeImportModal();
    showView("setup");
    return true;
  }

  function handleFileImport(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      importRawJsonText(String(reader.result || ""), file.name);
    };
    reader.readAsText(file);
  }

  /* ---- Event Bindings ---- */
  function bindEvents() {
    // Theme
    const savedTheme = localStorage.getItem(STORAGE_KEYS.theme) || "dark";
    applyTheme(savedTheme);
    els.themeToggleBtn.addEventListener("click", () => {
      const current = document.documentElement.getAttribute("data-theme");
      applyTheme(current === "dark" ? "light" : "dark");
    });

    // Mode card styling
    els.modeOptions.forEach((card) => {
      card.addEventListener("click", () => {
        els.modeOptions.forEach((c) => c.classList.remove("selected"));
        card.classList.add("selected");
        card.querySelector("input").checked = true;
      });
    });

    // Setup actions
    els.startQuizBtn.addEventListener("click", () => startQuiz());
    els.startMissedBtn.addEventListener("click", () => {
      const missedSet = getMissedSet();
      const missedPool = state.bank.filter((q) => missedSet.has(questionSignature(q)));
      if (missedPool.length > 0) startQuiz(missedPool);
    });

    // Quiz navigation
    els.prevQuestionBtn.addEventListener("click", () => navigateQuestion(-1));
    els.nextQuestionBtn.addEventListener("click", () => navigateQuestion(1));
    els.finishQuizBtn.addEventListener("click", () => finishQuiz());
    els.flagQuestionBtn.addEventListener("click", () => toggleFlagCurrent());
    els.exitQuizBtn.addEventListener("click", () => {
      stopTimer();
      state.session = null;
      showView("setup");
    });

    // Results actions
    els.retryQuizBtn.addEventListener("click", () => {
      if (!state.session) return;
      startQuiz(state.session.questions);
    });
    els.retryWrongBtn.addEventListener("click", () => {
      if (!state.session) return;
      const wrongPool = state.session.questions.filter(
        (q, i) => q.correctKey !== null && state.session.answers[i] !== q.correctKey
      );
      if (wrongPool.length > 0) startQuiz(wrongPool);
    });
    els.backSetupBtn.addEventListener("click", () => {
      state.session = null;
      showView("setup");
    });

    els.filterTabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        els.filterTabs.forEach((t) => t.classList.remove("active"));
        tab.classList.add("active");
        state.reviewFilter = tab.dataset.filter;
        renderReviewList();
      });
    });

    // Import modal
    els.openImportBtn.addEventListener("click", openImportModal);
    els.closeImportBtn.addEventListener("click", closeImportModal);
    els.importModal.addEventListener("click", (e) => {
      if (e.target === els.importModal) closeImportModal();
    });

    els.browseFileBtn.addEventListener("click", () => els.jsonFileInput.click());
    els.jsonFileInput.addEventListener("change", (e) => {
      if (e.target.files[0]) handleFileImport(e.target.files[0]);
      e.target.value = "";
    });

    els.applyPasteBtn.addEventListener("click", () => {
      importRawJsonText(els.jsonPasteArea.value, "Pasted JSON");
    });

    els.resetDefaultBankBtn.addEventListener("click", async () => {
      localStorage.removeItem(STORAGE_KEYS.customBank);
      await fetchDefaultMcqJson();
      closeImportModal();
      showView("setup");
    });

    // Drag & Drop inside modal and globally on window
    ["dragenter", "dragover"].forEach((evt) => {
      els.dropZone.addEventListener(evt, (e) => {
        e.preventDefault();
        els.dropZone.classList.add("dragover");
      });
    });
    ["dragleave", "drop"].forEach((evt) => {
      els.dropZone.addEventListener(evt, (e) => {
        e.preventDefault();
        els.dropZone.classList.remove("dragover");
      });
    });
    els.dropZone.addEventListener("drop", (e) => {
      const file = e.dataTransfer?.files?.[0];
      if (file) handleFileImport(file);
    });

    window.addEventListener("dragover", (e) => e.preventDefault());
    window.addEventListener("drop", (e) => {
      e.preventDefault();
      const file = e.dataTransfer?.files?.[0];
      if (file && !els.quizView.classList.contains("active")) {
        handleFileImport(file);
      }
    });

    // Keyboard shortcuts during quiz
    document.addEventListener("keydown", (e) => {
      if (!els.importModal.classList.contains("hidden")) {
        if (e.key === "Escape") closeImportModal();
        return;
      }
      if (!els.quizView.classList.contains("active") || !state.session) return;
      if (["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)) return;

      const s = state.session;
      const currentQ = s.questions[s.currentIndex];
      const key = e.key.toLowerCase();

      if (["1", "2", "3", "4"].includes(key)) {
        const opt = currentQ.options[parseInt(key, 10) - 1];
        if (opt) selectOption(opt.key);
      } else if (["a", "b", "c", "d"].includes(key)) {
        const opt = currentQ.options.find((o) => o.key === key);
        if (opt) selectOption(opt.key);
      } else if (e.key === "ArrowRight" || e.key === "Enter") {
        if (s.currentIndex < s.questions.length - 1) {
          navigateQuestion(1);
        }
      } else if (e.key === "ArrowLeft") {
        navigateQuestion(-1);
      } else if (key === "f") {
        toggleFlagCurrent();
      }
    });
  }

  bindEvents();
  loadWorkspaceMcqJson();
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    parseMcqData,
    normalizeQuestion,
    formatDuration,
    EMBEDDED_FALLBACK_QUESTIONS
  };
}
