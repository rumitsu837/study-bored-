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
      {
        id: 's_tut',
        name: '🎓 الكلاس التعليمي',
        icon: '🎓',
        color: '#0891b2',
        classesPerWeek: 3,
        absences: [],
        content: [
          {
            id: 'c_tut1',
            title: 'المحاضرة 1: تعرّف على لوحة الدراسة',
            type: 'lecture',
            date: null,
            done: false,
            template: 'scientific',
            subtasks: [
              { id: uid('st'), text: 'أضف مادة جديدة من زر «+ إضافة مادة جديدة» في القائمة الجانبية', done: false },
              { id: uid('st'), text: 'أضف محتوى جديداً من تبويب «📚 محتوى المقرر»', done: false },
              { id: uid('st'), text: 'أرفق ملفاً أو اكتب ملاحظة', done: false }
            ],
            files: [],
            notes: 'هذه مادة تجريبية يمكنك حذفها لاحقاً.'
          },
          {
            id: 'c_tut2',
            title: 'المحاضرة 2: إدارة التقييمات والغياب',
            type: 'lecture',
            date: null,
            done: false,
            template: 'scientific',
            subtasks: [
              { id: uid('st'), text: 'أضف تقييماً من تبويب «📋 التقييمات»', done: false },
              { id: uid('st'), text: 'أكمل مراحل التقييم', done: false },
              { id: uid('st'), text: 'سجّل غياباً من لوحة الحضور أعلى صفحة المادة', done: false }
            ],
            files: [],
            notes: ''
          },
          {
            id: 'c_tut3',
            title: 'المحاضرة 3: جلسة المذاكرة',
            type: 'lecture',
            date: null,
            done: false,
            template: 'scientific',
            subtasks: [
              { id: uid('st'), text: 'ابدأ جلسة مذاكرة من زر «⏱️» في القائمة الجانبية', done: false },
              { id: uid('st'), text: 'اختر مهمة من هذه المادة وجرّب وضع بومودورو', done: false },
              { id: uid('st'), text: 'احفظ الجلسة في السجل من نافذة الإنهاء', done: false }
            ],
            files: [],
            notes: 'التقدم يُحفظ تلقائياً في متصفحك.'
          }
        ]
      }
    ],
    assessments: [
      {
        id: 'a_tut1',
        subjectId: 's_tut',
        title: 'مثال تقييم: اختبار تعريفي',
        template: 'exam',
        icon: '📝',
        deadline: null,
        maxScore: 10,
        obtainedScore: null,
        stages: TEMPLATES.exam.stages.map(t => ({ text: t, done: false })),
        notes: 'عدّل هذا التقييم أو احذفه بعد أن تجرّب.',
        researchFile: null,
        linkedContentIds: ['c_tut1']
      },
      {
        id: 'a_tut2',
        subjectId: 's_tut',
        title: 'مثال تقييم: بحث تجريبي',
        template: 'research',
        icon: '📜',
        deadline: null,
        maxScore: 20,
        obtainedScore: null,
        stages: TEMPLATES.research.stages.map(t => ({ text: t, done: false })),
        notes: 'جرّب من هنا كتابة الملف وربطه من الجهاز.',
        researchFile: null,
        linkedContentIds: ['c_tut2']
      }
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
const IS_FIRST_VISIT = !localStorage.getItem(STORAGE_KEY);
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