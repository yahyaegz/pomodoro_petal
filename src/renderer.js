const DEFAULT_DURATIONS = {
  focus: 25,
  short: 5,
  long: 15
};

const PRESETS = {
  classic: { focus: 25, short: 5, long: 15 },
  deep: { focus: 50, short: 10, long: 25 },
  sprint: { focus: 15, short: 3, long: 10 }
};

const MODE_LABELS = {
  focus: "Focus",
  short: "Short Break",
  long: "Long Break"
};

const STAGE_LABELS = {
  seed: "Seed",
  sprout: "Sprout",
  bud: "Bud",
  bloom: "Bloom"
};

const STORAGE_KEY = "pomodoro-petal-state";

const desktopApi = window.pomodoroDesktop ?? {
  notify: async () => false,
  setProgress: async () => false
};

const elements = {
  shell: document.querySelector(".app-shell"),
  mascot: document.querySelector("#mascot"),
  progressRing: document.querySelector("#progressRing"),
  modeLabel: document.querySelector("#modeLabel"),
  timeDisplay: document.querySelector("#timeDisplay"),
  statusText: document.querySelector("#statusText"),
  startButton: document.querySelector("#startButton"),
  startLabel: document.querySelector("#startLabel"),
  startIcon: document.querySelector("#startIcon"),
  resetButton: document.querySelector("#resetButton"),
  skipButton: document.querySelector("#skipButton"),
  taskInput: document.querySelector("#taskInput"),
  addTaskButton: document.querySelector("#addTaskButton"),
  taskList: document.querySelector("#taskList"),
  emptyTaskText: document.querySelector("#emptyTaskText"),
  focusInput: document.querySelector("#focusInput"),
  shortInput: document.querySelector("#shortInput"),
  longInput: document.querySelector("#longInput"),
  goalInput: document.querySelector("#goalInput"),
  chimeToggle: document.querySelector("#chimeToggle"),
  autoStartToggle: document.querySelector("#autoStartToggle"),
  restoreButton: document.querySelector("#restoreButton"),
  resetDayButton: document.querySelector("#resetDayButton"),
  clearDoneButton: document.querySelector("#clearDoneButton"),
  focusCount: document.querySelector("#focusCount"),
  totalMinutes: document.querySelector("#totalMinutes"),
  roundLabel: document.querySelector("#roundLabel"),
  gardenStage: document.querySelector("#gardenStage"),
  goalFraction: document.querySelector("#goalFraction"),
  goalBar: document.querySelector("#goalBar"),
  sessionFlow: document.querySelector("#sessionFlow"),
  modeButtons: [...document.querySelectorAll("[data-mode-button]")],
  presetButtons: [...document.querySelectorAll("[data-preset]")]
};

let state = loadState();
let timerId = null;
let audioContext = null;

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    const durations = normalizeDurations(saved?.durations ?? DEFAULT_DURATIONS);
    const mode = saved?.mode in DEFAULT_DURATIONS ? saved.mode : "focus";
    const totalSeconds = durations[mode] * 60;
    const isNewDay = saved?.date !== todayKey();
    const savedTasks = normalizeTasks(saved?.tasks);

    return {
      date: todayKey(),
      mode,
      durations,
      remainingSeconds: clampNumber(saved?.remainingSeconds, 0, totalSeconds, totalSeconds),
      totalSeconds,
      isRunning: false,
      focusCount: isNewDay ? 0 : clampNumber(saved?.focusCount, 0, 999, 0),
      totalFocusMinutes: isNewDay ? 0 : clampNumber(saved?.totalFocusMinutes, 0, 99999, 0),
      dailyGoal: clampNumber(saved?.dailyGoal, 1, 24, 6),
      task: typeof saved?.task === "string" ? saved.task : "",
      tasks: isNewDay ? savedTasks.filter((task) => !task.done).map(resetTaskFocuses) : savedTasks,
      activeTaskId: typeof saved?.activeTaskId === "string" ? saved.activeTaskId : null,
      chime: saved?.chime !== false,
      autoStart: saved?.autoStart === true
    };
  } catch {
    return createFreshState();
  }
}

function createFreshState() {
  return {
    date: todayKey(),
    mode: "focus",
    durations: { ...DEFAULT_DURATIONS },
    remainingSeconds: DEFAULT_DURATIONS.focus * 60,
    totalSeconds: DEFAULT_DURATIONS.focus * 60,
    isRunning: false,
    focusCount: 0,
    totalFocusMinutes: 0,
    dailyGoal: 6,
    task: "",
    tasks: [],
    activeTaskId: null,
    chime: true,
    autoStart: false
  };
}

function todayKey() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

function normalizeTasks(tasks) {
  if (!Array.isArray(tasks)) {
    return [];
  }

  return tasks
    .map((task) => ({
      id: typeof task.id === "string" ? task.id : createId(),
      title: typeof task.title === "string" ? task.title.trim().slice(0, 54) : "",
      done: task.done === true,
      focuses: clampNumber(task.focuses, 0, 99, 0)
    }))
    .filter((task) => task.title.length > 0)
    .slice(0, 8);
}

function resetTaskFocuses(task) {
  return { ...task, focuses: 0 };
}

function normalizeDurations(durations) {
  return {
    focus: clampNumber(durations.focus, 1, 120, DEFAULT_DURATIONS.focus),
    short: clampNumber(durations.short, 1, 60, DEFAULT_DURATIONS.short),
    long: clampNumber(durations.long, 1, 90, DEFAULT_DURATIONS.long)
  };
}

function clampNumber(value, min, max, fallback) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return fallback;
  }

  return Math.min(max, Math.max(min, Math.round(number)));
}

function createId() {
  if (window.crypto?.randomUUID) {
    return window.crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function saveState() {
  const payload = {
    date: state.date,
    mode: state.mode,
    durations: state.durations,
    remainingSeconds: state.remainingSeconds,
    focusCount: state.focusCount,
    totalFocusMinutes: state.totalFocusMinutes,
    dailyGoal: state.dailyGoal,
    task: state.task,
    tasks: state.tasks,
    activeTaskId: state.activeTaskId,
    chime: state.chime,
    autoStart: state.autoStart
  };

  localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
}

function render() {
  const elapsedSeconds = state.totalSeconds - state.remainingSeconds;
  const progress = state.totalSeconds > 0 ? elapsedSeconds / state.totalSeconds : 0;
  const goalProgress = Math.min(1, state.focusCount / state.dailyGoal);
  const stage = gardenStage(goalProgress);

  ensureActiveTask();

  elements.shell.dataset.mode = state.mode;
  elements.shell.dataset.stage = stage;
  elements.shell.classList.toggle("is-running", state.isRunning);
  elements.progressRing.style.setProperty("--progress", `${Math.max(0, Math.min(1, progress)) * 100}%`);
  elements.modeLabel.textContent = MODE_LABELS[state.mode];
  elements.timeDisplay.textContent = formatTime(state.remainingSeconds);
  elements.statusText.textContent = statusText();
  elements.startLabel.textContent = state.isRunning ? "Pause" : "Start";
  elements.startButton.setAttribute("aria-label", state.isRunning ? "Pause timer" : "Start timer");
  elements.focusCount.textContent = state.focusCount;
  elements.totalMinutes.textContent = state.totalFocusMinutes;
  elements.roundLabel.textContent = `Round ${Math.floor(state.focusCount / 4) + 1}`;
  elements.gardenStage.textContent = STAGE_LABELS[stage];
  elements.goalFraction.textContent = `${Math.min(state.focusCount, state.dailyGoal)}/${state.dailyGoal}`;
  elements.goalBar.style.width = `${goalProgress * 100}%`;
  elements.goalInput.value = state.dailyGoal;
  elements.chimeToggle.checked = state.chime;
  elements.autoStartToggle.checked = state.autoStart;

  elements.startIcon.innerHTML = state.isRunning
    ? '<path d="M8 5v14" /><path d="M16 5v14" />'
    : '<path d="M6 4.5v15l13-7.5-13-7.5Z" />';

  elements.modeButtons.forEach((button) => {
    const active = button.dataset.modeButton === state.mode;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-selected", String(active));
  });

  renderSessionFlow();
  renderTasks();
  updateProgress(progress);
  saveState();
}

function gardenStage(goalProgress) {
  if (goalProgress >= 1) {
    return "bloom";
  }

  if (goalProgress >= 0.66) {
    return "bud";
  }

  if (goalProgress >= 0.33) {
    return "sprout";
  }

  return "seed";
}

function statusText() {
  if (state.isRunning) {
    return state.mode === "focus" ? activeFocusStatus() : "Resting nicely.";
  }

  if (state.remainingSeconds === 0) {
    return "Session complete.";
  }

  return state.mode === "focus" ? "Ready when you are." : "Take this pause softly.";
}

function activeFocusStatus() {
  const activeTask = getActiveTask();

  if (!activeTask) {
    return "Petal power engaged.";
  }

  return `Growing: ${activeTask.title}`;
}

function formatTime(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function renderSessionFlow() {
  const items = [...elements.sessionFlow.querySelectorAll("li")];
  const cycleCompleted = state.mode === "long" ? 4 : state.focusCount % 4;

  items.forEach((item, index) => {
    const step = index + 1;
    item.classList.toggle("is-done", step <= cycleCompleted);
    item.classList.toggle("is-current", state.mode === "focus" && step === cycleCompleted + 1);
    item.setAttribute("aria-label", `Focus ${step}${step <= cycleCompleted ? " complete" : ""}`);
  });
}

function renderTasks() {
  elements.taskList.replaceChildren();
  elements.emptyTaskText.hidden = state.tasks.length > 0;

  state.tasks.forEach((task) => {
    const item = document.createElement("li");
    item.className = "task-item";
    item.classList.toggle("is-active", task.id === state.activeTaskId);
    item.classList.toggle("is-done", task.done);

    const doneButton = document.createElement("button");
    doneButton.className = "task-check";
    doneButton.type = "button";
    doneButton.title = task.done ? "Mark active" : "Mark done";
    doneButton.setAttribute("aria-label", task.done ? "Mark active" : "Mark done");
    doneButton.dataset.taskDone = task.id;
    doneButton.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6" /></svg>';

    const titleButton = document.createElement("button");
    titleButton.className = "task-title";
    titleButton.type = "button";
    titleButton.dataset.taskSelect = task.id;
    titleButton.textContent = task.title;
    titleButton.setAttribute("aria-label", `Select ${task.title}`);

    const meta = document.createElement("span");
    meta.className = "task-meta";
    meta.textContent = `${task.focuses}`;
    meta.title = "Focus count";

    const removeButton = document.createElement("button");
    removeButton.className = "task-remove";
    removeButton.type = "button";
    removeButton.title = "Remove";
    removeButton.setAttribute("aria-label", "Remove task");
    removeButton.dataset.taskRemove = task.id;
    removeButton.innerHTML =
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18" /><path d="m6 6 12 12" /></svg>';

    item.append(doneButton, titleButton, meta, removeButton);
    elements.taskList.append(item);
  });
}

function updateProgress(progress) {
  if (!state.isRunning) {
    desktopApi.setProgress(-1);
    return;
  }

  desktopApi.setProgress(Math.max(0, Math.min(1, progress)));
}

function startTimer() {
  if (state.isRunning) {
    return;
  }

  if (state.mode === "focus" && state.task.trim()) {
    const activeTask = getActiveTask();

    if (!activeTask || activeTask.title.toLowerCase() !== state.task.trim().toLowerCase()) {
      addTask(state.task);
    }
  }

  state.isRunning = true;
  timerId = window.setInterval(tick, 1000);
  render();
}

function pauseTimer() {
  state.isRunning = false;
  window.clearInterval(timerId);
  timerId = null;
  render();
}

function toggleTimer() {
  if (state.isRunning) {
    pauseTimer();
  } else {
    startTimer();
  }
}

function resetTimer() {
  pauseTimer();
  setMode(state.mode, true);
}

function tick() {
  state.remainingSeconds = Math.max(0, state.remainingSeconds - 1);

  if (state.remainingSeconds === 0) {
    completeSession();
    return;
  }

  render();
}

async function completeSession() {
  const finishedMode = state.mode;
  pauseTimer();

  if (finishedMode === "focus") {
    state.focusCount += 1;
    state.totalFocusMinutes += state.durations.focus;
    addFocusToActiveTask();
  }

  celebrate();
  playChime();

  const nextMode = nextModeAfter(finishedMode);
  await desktopApi.notify({
    title: notificationTitle(finishedMode),
    body: notificationBody(finishedMode, nextMode)
  });

  setMode(nextMode, true);

  if (state.autoStart) {
    window.setTimeout(startTimer, 900);
  }
}

function nextModeAfter(finishedMode, completedFocusCount = state.focusCount) {
  if (finishedMode !== "focus") {
    return "focus";
  }

  return completedFocusCount % 4 === 0 ? "long" : "short";
}

function notificationTitle(finishedMode) {
  return finishedMode === "focus" ? "Focus bloom complete" : "Break complete";
}

function notificationBody(finishedMode, nextMode) {
  if (finishedMode === "focus") {
    return `Lovely work. Next up: ${MODE_LABELS[nextMode].toLowerCase()}.`;
  }

  return "Time to settle back into focus.";
}

function setMode(mode, resetRemaining = false) {
  if (!(mode in DEFAULT_DURATIONS)) {
    return;
  }

  state.mode = mode;
  state.totalSeconds = state.durations[mode] * 60;

  if (resetRemaining || state.remainingSeconds > state.totalSeconds) {
    state.remainingSeconds = state.totalSeconds;
  }

  render();
}

function skipSession() {
  const skippedMode = state.mode;
  const skippedFocusPosition = state.focusCount + 1;

  pauseTimer();
  setMode(nextModeAfter(skippedMode, skippedFocusPosition), true);
}

function updateDurationsFromInputs() {
  state.durations = normalizeDurations({
    focus: elements.focusInput.value,
    short: elements.shortInput.value,
    long: elements.longInput.value
  });

  syncDurationInputs();
  state.totalSeconds = state.durations[state.mode] * 60;

  if (!state.isRunning) {
    state.remainingSeconds = state.totalSeconds;
  } else {
    state.remainingSeconds = Math.min(state.remainingSeconds, state.totalSeconds);
  }

  render();
}

function applyPreset(name) {
  if (!PRESETS[name]) {
    return;
  }

  state.durations = { ...PRESETS[name] };
  syncDurationInputs();
  setMode(state.mode, true);
}

function restoreDefaults() {
  state.durations = { ...DEFAULT_DURATIONS };
  syncDurationInputs();
  setMode(state.mode, true);
}

function syncDurationInputs() {
  elements.focusInput.value = state.durations.focus;
  elements.shortInput.value = state.durations.short;
  elements.longInput.value = state.durations.long;
}

function updateDailyGoal() {
  state.dailyGoal = clampNumber(elements.goalInput.value, 1, 24, 6);
  render();
}

function resetDay() {
  pauseTimer();
  state.date = todayKey();
  state.focusCount = 0;
  state.totalFocusMinutes = 0;
  state.tasks = state.tasks.filter((task) => !task.done).map(resetTaskFocuses);
  state.activeTaskId = state.tasks[0]?.id ?? null;
  setMode("focus", true);
}

function addTask(rawTitle = elements.taskInput.value) {
  const title = rawTitle.trim();

  if (!title) {
    return;
  }

  const existing = state.tasks.find((task) => task.title.toLowerCase() === title.toLowerCase() && !task.done);

  if (existing) {
    state.activeTaskId = existing.id;
  } else {
    const task = { id: createId(), title, done: false, focuses: 0 };
    state.tasks.unshift(task);
    state.tasks = state.tasks.slice(0, 8);
    state.activeTaskId = task.id;
  }

  state.task = title;
  elements.taskInput.value = title;
  render();
}

function selectTask(taskId) {
  const task = state.tasks.find((item) => item.id === taskId);

  if (!task) {
    return;
  }

  task.done = false;
  state.activeTaskId = task.id;
  state.task = task.title;
  elements.taskInput.value = task.title;
  render();
}

function toggleTaskDone(taskId) {
  const task = state.tasks.find((item) => item.id === taskId);

  if (!task) {
    return;
  }

  task.done = !task.done;

  if (task.done && state.activeTaskId === task.id) {
    state.activeTaskId = state.tasks.find((item) => !item.done && item.id !== task.id)?.id ?? null;
  } else if (!task.done) {
    state.activeTaskId = task.id;
  }

  const activeTask = getActiveTask();
  state.task = activeTask?.title ?? "";
  elements.taskInput.value = state.task;
  render();
}

function removeTask(taskId) {
  const removedActive = state.activeTaskId === taskId;
  state.tasks = state.tasks.filter((task) => task.id !== taskId);

  if (removedActive) {
    state.activeTaskId = state.tasks.find((task) => !task.done)?.id ?? null;
  }

  const activeTask = getActiveTask();
  state.task = activeTask?.title ?? "";
  elements.taskInput.value = state.task;
  render();
}

function clearDoneTasks() {
  state.tasks = state.tasks.filter((task) => !task.done);

  if (!getActiveTask()) {
    state.activeTaskId = state.tasks[0]?.id ?? null;
  }

  render();
}

function addFocusToActiveTask() {
  const activeTask = getActiveTask();

  if (activeTask) {
    activeTask.focuses += 1;
  }
}

function getActiveTask() {
  return state.tasks.find((task) => task.id === state.activeTaskId && !task.done) ?? null;
}

function ensureActiveTask() {
  if (getActiveTask()) {
    return;
  }

  state.activeTaskId = state.tasks.find((task) => !task.done)?.id ?? null;
}

function playChime() {
  if (!state.chime) {
    return;
  }

  audioContext ??= new AudioContext();
  const notes = [660, 880, 990, 1320];
  const start = audioContext.currentTime;

  notes.forEach((frequency, index) => {
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, start + index * 0.1);
    gain.gain.exponentialRampToValueAtTime(0.09, start + index * 0.1 + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + index * 0.1 + 0.18);
    oscillator.connect(gain).connect(audioContext.destination);
    oscillator.start(start + index * 0.1);
    oscillator.stop(start + index * 0.1 + 0.2);
  });
}

function celebrate() {
  elements.mascot.classList.remove("is-celebrating");
  requestAnimationFrame(() => {
    elements.mascot.classList.add("is-celebrating");
  });
}

function initializeInputs() {
  syncDurationInputs();
  elements.goalInput.value = state.dailyGoal;
  elements.taskInput.value = state.task;
  elements.chimeToggle.checked = state.chime;
  elements.autoStartToggle.checked = state.autoStart;
}

function bindEvents() {
  elements.startButton.addEventListener("click", toggleTimer);
  elements.resetButton.addEventListener("click", resetTimer);
  elements.skipButton.addEventListener("click", skipSession);
  elements.restoreButton.addEventListener("click", restoreDefaults);
  elements.addTaskButton.addEventListener("click", () => addTask());
  elements.resetDayButton.addEventListener("click", resetDay);
  elements.clearDoneButton.addEventListener("click", clearDoneTasks);
  elements.goalInput.addEventListener("input", updateDailyGoal);
  elements.goalInput.addEventListener("change", updateDailyGoal);
  elements.chimeToggle.addEventListener("change", () => {
    state.chime = elements.chimeToggle.checked;
    saveState();
  });
  elements.autoStartToggle.addEventListener("change", () => {
    state.autoStart = elements.autoStartToggle.checked;
    saveState();
  });
  elements.taskInput.addEventListener("input", () => {
    state.task = elements.taskInput.value.trim();
    saveState();
  });
  elements.taskInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      addTask();
    }
  });
  elements.taskList.addEventListener("click", (event) => {
    const target = event.target.closest("button");

    if (!target) {
      return;
    }

    if (target.dataset.taskSelect) {
      selectTask(target.dataset.taskSelect);
    }

    if (target.dataset.taskDone) {
      toggleTaskDone(target.dataset.taskDone);
    }

    if (target.dataset.taskRemove) {
      removeTask(target.dataset.taskRemove);
    }
  });

  elements.modeButtons.forEach((button) => {
    button.addEventListener("click", () => {
      pauseTimer();
      setMode(button.dataset.modeButton, true);
    });
  });

  elements.presetButtons.forEach((button) => {
    button.addEventListener("click", () => applyPreset(button.dataset.preset));
  });

  [elements.focusInput, elements.shortInput, elements.longInput].forEach((input) => {
    input.addEventListener("change", updateDurationsFromInputs);
  });

  document.addEventListener("keydown", (event) => {
    const target = event.target;
    const isTyping = target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement;

    if (isTyping) {
      return;
    }

    if (event.code === "Space") {
      event.preventDefault();
      toggleTimer();
    }

    if (event.key.toLowerCase() === "r") {
      resetTimer();
    }

    if (event.key.toLowerCase() === "s") {
      skipSession();
    }
  });

  window.addEventListener("beforeunload", () => {
    desktopApi.setProgress(-1);
  });
}

initializeInputs();
bindEvents();
render();
