/* =========================================================
   إدارة الحالة والتخزين
   ========================================================= */
function checkStorageAvailable() {
  try {
    const k = '__st_' + Date.now();
    localStorage.setItem(k, '1');
    localStorage.removeItem(k);
    return true;
  } catch (e) { return false; }
}
const STORAGE_AVAILABLE = checkStorageAvailable();

function sampleData() {
  return {
    subjects: [
      { id: 's1', name: 'الرياضيات للمعلمين', icon: '➗', color: '#2563eb', classesPerWeek: 3, absences: [],
        content: [
          { id: 'c1', title: 'مقدمة في المنهج', type: 'lecture', date: null, done: false, template: 'scientific',
            subtasks: SUBTASK_TEMPLATES.scientific.subtasks.map(t => ({ id: uid('st'), text: t, done: false })),
            files: [], notes: '' }
        ] },
      { id: 's2', name: 'الكيمستري', icon: '⚗️', color: '#16a34a', classesPerWeek: 3, absences: [], content: [] },
      { id: 's3', name: 'أسس التربية', icon: '📚', color: '#f59e0b', classesPerWeek: 2, absences: [], content: [] },
      { id: 's4', name: 'نمو وتطور الطفل', icon: '🧒', color: '#8b5cf6', classesPerWeek: 2, absences: [], content: [] }
    ],
    assessments: [
      { id: 'a1', subjectId: 's1', title: 'اختبار الرياضيات للمعلمين', template: 'exam', icon: '📝',
        deadline: '2026-10-12', maxScore: 5, obtainedScore: null,
        stages: TEMPLATES.exam.stages.map(t => ({ text: t, done: false })),
        notes: '', researchFile: null, linkedContentIds: ['c1'] }
    ],
    studySessions: [],
    currentSession: null,
    pomodoro: { work: 25, shortBreak: 5, longBreak: 15, cycles: 4 },
    view: 'subjects',
    currentSubjectId: null,
    subjectTab: 'assessments',
    historyFilter: 'all'
  };
}

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  const btn = document.getElementById('themeToggle');
  if (btn) btn.textContent = theme === 'dark' ? '☀️' : '🌙';
}

let currentTheme = localStorage.getItem(THEME_KEY) || 'light';
applyTheme(currentTheme);
document.getElementById('themeToggle').addEventListener('click', () => {
  currentTheme = currentTheme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem(THEME_KEY, currentTheme); } catch(e) {}
  applyTheme(currentTheme);
});

let state = loadState();
const openCards = new Set();
const fileHandles = new Map();
let saveFailed = false;
let saveTimer = null;
let sessionTickInterval = null;

function loadState() {
  if (!STORAGE_AVAILABLE) return sampleData();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.subjects) && Array.isArray(parsed.assessments)) {
        parsed.subjects.forEach(s => {
          if (!Array.isArray(s.absences)) s.absences = [];
          if (s.classesPerWeek !== 2 && s.classesPerWeek !== 3) s.classesPerWeek = 3;
          if (!Array.isArray(s.content)) s.content = [];
          s.content.forEach(c => {
            if (!Array.isArray(c.subtasks)) c.subtasks = [];
            if (!Array.isArray(c.files)) c.files = [];
            if (!c.template) c.template = 'custom';
            if (!('date' in c)) c.date = null;
          });
        });
        parsed.assessments.forEach(a => {
          if (!('researchFile' in a)) a.researchFile = null;
          if (!Array.isArray(a.linkedContentIds)) a.linkedContentIds = [];
        });
        if (!Array.isArray(parsed.studySessions)) parsed.studySessions = [];
        if (!parsed.pomodoro) parsed.pomodoro = { work: 25, shortBreak: 5, longBreak: 15, cycles: 4 };
        if (!parsed.subjectTab) parsed.subjectTab = 'assessments';
        if (!parsed.historyFilter) parsed.historyFilter = 'all';
        return parsed;
      }
    }
  } catch (e) { console.warn(e); }
  return sampleData();
}

function setSaveStatus(status, text) {
  const el = document.getElementById('saveStatus');
  if (!el) return;
  el.classList.remove('saving', 'error');
  if (status === 'saving') el.classList.add('saving');
  else if (status === 'error') el.classList.add('error');
  el.querySelector('.txt').textContent = text;
}

function saveState() {
  if (!STORAGE_AVAILABLE) { saveFailed = true; setSaveStatus('error', 'معطّل'); return; }
  setSaveStatus('saving', 'يُحفظ...');
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      saveFailed = false;
      setSaveStatus('saved', 'محفوظ ✓');
      setTimeout(() => {
        const el = document.getElementById('saveStatus');
        if (el && !el.classList.contains('saving') && !el.classList.contains('error')) {
          el.querySelector('.txt').textContent = 'محفوظ';
        }
      }, 1500);
    } catch (e) { saveFailed = true; setSaveStatus('error', 'فشل'); }
  }, 150);
}
window.addEventListener('beforeunload', () => {
  if (STORAGE_AVAILABLE && !saveFailed) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch(e) {}
  }
});
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden' && STORAGE_AVAILABLE && !saveFailed) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch(e) {}
  }
});

function getSubject(id) { return state.subjects.find(s => s.id === id); }

function findContentAndSubject(contentId) {
  for (const subj of state.subjects) {
    const c = (subj.content || []).find(x => x.id === contentId);
    if (c) return { content: c, subject: subj };
  }
  return null;
}

function ensureSession() {
  if (!state.currentSession) {
    state.currentSession = {
      status: 'setup',
      filterSubjectId: 'all',
      startTime: '14:00',
      endTime: '17:00',
      mode: 'pomodoro',
      selectedKeys: [],
      customTasks: [],
      tasks: [],
      currentTaskIndex: 0,
      focusState: null,
      startedAt: null,
      endedAt: null
    };
  }
  const s = state.currentSession;
  if (!Array.isArray(s.selectedKeys)) {
    s.selectedKeys = [];
    if (Array.isArray(s.selectedTaskIds)) {
      s.selectedTaskIds.forEach(k => { if (!s.selectedKeys.includes(k)) s.selectedKeys.push(k); });
    }
    delete s.selectedTaskIds;
  }
  if (!Array.isArray(s.customTasks)) s.customTasks = [];
  if (!s.filterSubjectId) s.filterSubjectId = 'all';
  if (!s.startTime) s.startTime = '14:00';
  if (!s.endTime) s.endTime = '17:00';
  if (!s.mode) s.mode = 'pomodoro';
  return s;
}