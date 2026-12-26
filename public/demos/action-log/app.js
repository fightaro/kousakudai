const STORAGE_KEY = "action-log-v1";
const RUNNING_KEY = "action-log-running-v1";

const categories = [
  { name: "仕事", icon: "書" },
  { name: "勉強", icon: "学" },
  { name: "運動", icon: "歩" },
  { name: "家事", icon: "家" },
  { name: "休憩", icon: "息" },
  { name: "食事", icon: "飯" },
  { name: "移動", icon: "移" },
  { name: "睡眠", icon: "眠" }
];

const quickActions = [
  ["仕事", "資料作成"],
  ["勉強", "学習"],
  ["運動", "散歩"],
  ["家事", "片付け"],
  ["休憩", "休憩"],
  ["食事", "食事"],
  ["移動", "移動"],
  ["睡眠", "睡眠"]
];

const state = {
  logs: loadLogs(),
  running: loadRunning(),
  editingId: null,
  timerId: null
};

const els = {
  todayCount: document.querySelector("#todayCount"),
  todayMinutes: document.querySelector("#todayMinutes"),
  topCategory: document.querySelector("#topCategory"),
  runningTitle: document.querySelector("#runningTitle"),
  runningMeta: document.querySelector("#runningMeta"),
  stopButton: document.querySelector("#stopButton"),
  quickGrid: document.querySelector("#quickGrid"),
  quickStoplessButton: document.querySelector("#quickStoplessButton"),
  logForm: document.querySelector("#logForm"),
  actionInput: document.querySelector("#actionInput"),
  categoryInput: document.querySelector("#categoryInput"),
  startInput: document.querySelector("#startInput"),
  endInput: document.querySelector("#endInput"),
  energyInput: document.querySelector("#energyInput"),
  energyValue: document.querySelector("#energyValue"),
  noteInput: document.querySelector("#noteInput"),
  resetFormButton: document.querySelector("#resetFormButton"),
  searchInput: document.querySelector("#searchInput"),
  dateFilter: document.querySelector("#dateFilter"),
  weekChart: document.querySelector("#weekChart"),
  logList: document.querySelector("#logList"),
  emptyState: document.querySelector("#emptyState"),
  exportCsvButton: document.querySelector("#exportCsvButton"),
  exportJsonButton: document.querySelector("#exportJsonButton"),
  clearButton: document.querySelector("#clearButton"),
  template: document.querySelector("#logItemTemplate")
};

init();

function init() {
  renderCategoryOptions();
  renderQuickButtons();
  resetForm();
  bindEvents();
  render();


}

function bindEvents() {
  els.logForm.addEventListener("submit", handleSubmit);
  els.stopButton.addEventListener("click", stopRunningAction);
  els.quickStoplessButton.addEventListener("click", recordInstantAction);
  els.resetFormButton.addEventListener("click", resetForm);
  els.energyInput.addEventListener("input", () => {
    els.energyValue.textContent = `${els.energyInput.value} / 5`;
  });
  els.searchInput.addEventListener("input", renderHistory);
  els.dateFilter.addEventListener("change", renderHistory);
  els.exportCsvButton.addEventListener("click", exportCsv);
  els.exportJsonButton.addEventListener("click", exportJson);
  els.clearButton.addEventListener("click", clearAllLogs);
}

function renderCategoryOptions() {
  els.categoryInput.innerHTML = "";
  categories.forEach((category) => {
    const option = document.createElement("option");
    option.value = category.name;
    option.textContent = category.name;
    els.categoryInput.append(option);
  });
}

function renderQuickButtons() {
  els.quickGrid.innerHTML = "";
  quickActions.forEach(([category, action]) => {
    const button = document.createElement("button");
    const icon = categories.find((item) => item.name === category)?.icon ?? "記";
    button.className = "quick-card";
    button.type = "button";
    button.innerHTML = `<span>${icon}</span><span>${action}</span>`;
    button.addEventListener("click", () => startAction(action, category));
    els.quickGrid.append(button);
  });
}

function startAction(action, category) {
  if (state.running) {
    const shouldReplace = confirm("進行中の行動を終了し、新しい行動を始めますか。");
    if (!shouldReplace) return;
    stopRunningAction();
  }

  state.running = {
    id: crypto.randomUUID(),
    action,
    category,
    startedAt: new Date().toISOString()
  };
  saveRunning();
  render();
}

function stopRunningAction() {
  if (!state.running) return;
  const now = new Date();
  const log = {
    id: state.running.id,
    action: state.running.action,
    category: state.running.category,
    note: "",
    energy: 3,
    startedAt: state.running.startedAt,
    endedAt: now.toISOString(),
    createdAt: now.toISOString()
  };
  state.logs.unshift(normalizeLog(log));
  state.running = null;
  saveLogs();
  saveRunning();
  render();
}

function recordInstantAction() {
  const action = els.actionInput.value.trim() || "行動";
  const category = els.categoryInput.value || "仕事";
  const now = new Date().toISOString();
  state.logs.unshift(normalizeLog({
    id: crypto.randomUUID(),
    action,
    category,
    note: els.noteInput.value.trim(),
    energy: Number(els.energyInput.value),
    startedAt: now,
    endedAt: now,
    createdAt: now
  }));
  saveLogs();
  resetForm();
  render();
}

function handleSubmit(event) {
  event.preventDefault();
  const startDate = parseLocalDateTime(els.startInput.value);
  const endDate = els.endInput.value ? parseLocalDateTime(els.endInput.value) : null;

  if (endDate && endDate < startDate) {
    alert("終了時刻は開始時刻より後にして差し支えない。");
    return;
  }

  const log = normalizeLog({
    id: state.editingId ?? crypto.randomUUID(),
    action: els.actionInput.value.trim(),
    category: els.categoryInput.value,
    note: els.noteInput.value.trim(),
    energy: Number(els.energyInput.value),
    startedAt: startDate.toISOString(),
    endedAt: endDate ? endDate.toISOString() : startDate.toISOString(),
    createdAt: state.editingId ? getExistingCreatedAt(state.editingId) : new Date().toISOString()
  });

  if (state.editingId) {
    state.logs = state.logs.map((item) => item.id === state.editingId ? log : item);
  } else {
    state.logs.unshift(log);
  }

  saveLogs();
  resetForm();
  render();
}

function resetForm() {
  state.editingId = null;
  els.logForm.querySelector("button[type='submit']").textContent = "記録する";
  els.actionInput.value = "";
  els.categoryInput.value = categories[0].name;
  els.startInput.value = toDateTimeLocal(new Date());
  els.endInput.value = "";
  els.energyInput.value = "3";
  els.energyValue.textContent = "3 / 5";
  els.noteInput.value = "";
}

function render() {
  renderRunning();
  renderSummary();
  renderWeekChart();
  renderHistory();
}

function renderRunning() {
  if (!state.running) {
    clearInterval(state.timerId);
    state.timerId = null;
    els.runningTitle.textContent = "未開始";
    els.runningMeta.textContent = "開始すると時間を測る";
    els.stopButton.disabled = true;
    return;
  }

  const update = () => {
    const started = new Date(state.running.startedAt);
    const minutes = Math.max(0, Math.round((Date.now() - started.getTime()) / 60000));
    els.runningTitle.textContent = state.running.action;
    els.runningMeta.textContent = `${state.running.category}・${formatClock(started)}開始・${minutes}分経過`;
    els.stopButton.disabled = false;
  };

  update();
  if (!state.timerId) {
    state.timerId = setInterval(update, 30000);
  }
}

function renderSummary() {
  const todayLogs = state.logs.filter((log) => isToday(new Date(log.startedAt)));
  const totalMinutes = todayLogs.reduce((sum, log) => sum + log.durationMinutes, 0);
  const categoryTotals = todayLogs.reduce((acc, log) => {
    acc[log.category] = (acc[log.category] ?? 0) + Math.max(1, log.durationMinutes);
    return acc;
  }, {});
  const top = Object.entries(categoryTotals).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "未記録";

  els.todayCount.textContent = String(todayLogs.length);
  els.todayMinutes.textContent = formatMinutes(totalMinutes);
  els.topCategory.textContent = top;
}

function renderWeekChart() {
  const days = getRecentDays(7);
  const totals = days.map((day) => {
    return state.logs
      .filter((log) => isSameDay(new Date(log.startedAt), day))
      .reduce((sum, log) => sum + log.durationMinutes, 0);
  });
  const max = Math.max(1, ...totals);

  els.weekChart.innerHTML = "";
  days.forEach((day, index) => {
    const bar = document.createElement("div");
    const fill = document.createElement("div");
    const label = document.createElement("span");
    bar.className = "bar";
    fill.className = "bar-fill";
    fill.style.height = `${Math.max(4, (totals[index] / max) * 76)}px`;
    label.className = "bar-label";
    label.textContent = `${day.getMonth() + 1}/${day.getDate()}`;
    bar.title = `${label.textContent}: ${formatMinutes(totals[index])}`;
    bar.append(fill, label);
    els.weekChart.append(bar);
  });
}

function renderHistory() {
  const query = els.searchInput.value.trim().toLowerCase();
  const filtered = state.logs.filter((log) => {
    const inDate = matchDateFilter(log);
    const text = `${log.action} ${log.category} ${log.note}`.toLowerCase();
    return inDate && (!query || text.includes(query));
  });

  els.logList.innerHTML = "";
  filtered.forEach((log) => {
    const node = els.template.content.firstElementChild.cloneNode(true);
    node.querySelector(".category-pill").textContent = log.category;
    node.querySelector("h3").textContent = log.action;
    node.querySelector(".log-time").textContent = `${formatDateTime(new Date(log.startedAt))}・${formatMinutes(log.durationMinutes)}・気力${log.energy}`;
    node.querySelector(".log-note").textContent = log.note || "メモなし";
    node.querySelector(".edit-button").addEventListener("click", () => editLog(log.id));
    node.querySelector(".delete-button").addEventListener("click", () => deleteLog(log.id));
    els.logList.append(node);
  });

  els.emptyState.hidden = filtered.length > 0;
}

function matchDateFilter(log) {
  const date = new Date(log.startedAt);
  if (els.dateFilter.value === "today") return isToday(date);
  if (els.dateFilter.value === "7days") {
    const threshold = startOfDay(new Date());
    threshold.setDate(threshold.getDate() - 6);
    return date >= threshold;
  }
  return true;
}

function editLog(id) {
  const log = state.logs.find((item) => item.id === id);
  if (!log) return;
  state.editingId = id;
  els.actionInput.value = log.action;
  els.categoryInput.value = log.category;
  els.startInput.value = toDateTimeLocal(new Date(log.startedAt));
  els.endInput.value = toDateTimeLocal(new Date(log.endedAt));
  els.energyInput.value = String(log.energy);
  els.energyValue.textContent = `${log.energy} / 5`;
  els.noteInput.value = log.note;
  els.logForm.querySelector("button[type='submit']").textContent = "更新する";
  els.actionInput.focus();
}

function deleteLog(id) {
  if (!confirm("この記録を削除しますか。")) return;
  state.logs = state.logs.filter((item) => item.id !== id);
  saveLogs();
  render();
}

function clearAllLogs() {
  if (!state.logs.length) return;
  if (!confirm("すべての記録を削除しますか。取り消しはできません。")) return;
  state.logs = [];
  state.running = null;
  saveLogs();
  saveRunning();
  resetForm();
  render();
}

function exportCsv() {
  const rows = [
    ["action", "category", "start", "end", "duration_minutes", "energy", "note"],
    ...state.logs.map((log) => [
      log.action,
      log.category,
      log.startedAt,
      log.endedAt,
      log.durationMinutes,
      log.energy,
      log.note
    ])
  ];
  download(`action-log-${todayKey()}.csv`, rows.map(csvRow).join("\n"), "text/csv");
}

function exportJson() {
  download(`action-log-${todayKey()}.json`, JSON.stringify(state.logs, null, 2), "application/json");
}

function download(filename, content, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function csvRow(row) {
  return row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(",");
}

function normalizeLog(log) {
  const started = new Date(log.startedAt);
  const ended = new Date(log.endedAt ?? log.startedAt);
  return {
    ...log,
    action: log.action || "行動",
    category: log.category || "仕事",
    note: log.note || "",
    energy: Number(log.energy ?? 3),
    startedAt: started.toISOString(),
    endedAt: ended.toISOString(),
    durationMinutes: Math.max(0, Math.round((ended.getTime() - started.getTime()) / 60000))
  };
}

function getExistingCreatedAt(id) {
  return state.logs.find((item) => item.id === id)?.createdAt ?? new Date().toISOString();
}

function loadLogs() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]").map(normalizeLog);
  } catch {
    return [];
  }
}

function saveLogs() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.logs));
}

function loadRunning() {
  try {
    return JSON.parse(localStorage.getItem(RUNNING_KEY) ?? "null");
  } catch {
    return null;
  }
}

function saveRunning() {
  if (state.running) {
    localStorage.setItem(RUNNING_KEY, JSON.stringify(state.running));
  } else {
    localStorage.removeItem(RUNNING_KEY);
  }
}

function toDateTimeLocal(date) {
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

function parseLocalDateTime(value) {
  return new Date(value);
}

function formatClock(date) {
  return date.toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit" });
}

function formatDateTime(date) {
  return date.toLocaleString("ja-JP", {
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}

function formatMinutes(minutes) {
  if (minutes < 60) return `${minutes}分`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours}時間${rest}分` : `${hours}時間`;
}

function isToday(date) {
  return isSameDay(date, new Date());
}

function isSameDay(a, b) {
  return a.getFullYear() === b.getFullYear()
    && a.getMonth() === b.getMonth()
    && a.getDate() === b.getDate();
}

function startOfDay(date) {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

function getRecentDays(count) {
  return Array.from({ length: count }, (_, index) => {
    const date = startOfDay(new Date());
    date.setDate(date.getDate() - (count - index - 1));
    return date;
  });
}

function todayKey() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}${month}${day}`;
}
