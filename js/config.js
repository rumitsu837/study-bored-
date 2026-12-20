/* =========================================================
   ثوابت عامة
   ========================================================= */
const STORAGE_KEY = 'study_board_v9';
const THEME_KEY = 'study_board_theme';
const FILE_API_SUPPORTED = typeof window.showOpenFilePicker === 'function';
const ATTENDANCE_LIMIT = 25;
const PENALTY_PER_ABSENCE = { 2: 3.5, 3: 2 };
const TASK_COLORS = ['#2563eb','#16a34a','#dc2626','#8b5cf6','#f59e0b','#0d9488','#ec4899','#0891b2'];

const TEMPLATES = {
  research: { name: 'بحث', icon: '📜', hasFile: true, fileLabel: 'ملف البحث',
    stages: ['اختيار الموضوع', 'جمع المصادر والمراجع', 'كتابة المسودة', 'المراجعة والتدقيق', 'التسليم النهائي'] },
  project: { name: 'مشروع', icon: '🎨', hasFile: true, fileLabel: 'ملف المشروع',
    stages: ['التخطيط', 'التنفيذ', 'المراجعة', 'التسليم'] },
  lab: { name: 'لاب', icon: '🧪', hasFile: true, fileLabel: 'تقرير اللاب',
    stages: ['تجهيز التقرير', 'مراجعة خطوات التجربة', 'التحضير العملي', 'تسليم اللاب'] },
  homework: { name: 'واجب', icon: '📋', hasFile: true, fileLabel: 'ملف الواجب',
    stages: ['قراءة المطلوب', 'حل الأسئلة', 'المراجعة', 'التسليم'] },
  quiz: { name: 'كويز', icon: '✏️', hasFile: false, canLinkContent: true,
    stages: ['مراجعة المحاضرات', 'حل أسئلة سابقة', 'مراجعة نهائية', 'أداء الكويز'] },
  exam: { name: 'اختبار', icon: '📝', hasFile: false, canLinkContent: true,
    stages: ['مراجعة المفاهيم الأساسية', 'حل تمارين تدريبية', 'مراجعة نقاط الضعف', 'أداء الاختبار'] },
  custom: { name: 'مخصص', icon: '📌', hasFile: true, fileLabel: 'المادة العلمية', stages: [] }
};

const CONTENT_TYPES = {
  lecture: { name: 'محاضرة', icon: '🎓' },
  lesson: { name: 'درس', icon: '📖' },
  slides: { name: 'سلايدات', icon: '📊' },
  video: { name: 'فيديو', icon: '🎬' },
  handout: { name: 'ملزمة', icon: '📄' },
  other: { name: 'أخرى', icon: '📌' }
};

const SUBTASK_TEMPLATES = {
  literary: { name: 'أدبي', icon: '📖', subtasks: ['تلخيص المحتوى', 'استخراج الأفكار الرئيسية', 'مراجعة المصطلحات', 'الإجابة على أسئلة الفهم'] },
  scientific: { name: 'علمي', icon: '🔬', subtasks: ['تلخيص المحتوى', 'حل المسائل والتمارين', 'مراجعة القوانين والصيغ', 'حل أسئلة سابقة'] },
  languages: { name: 'لغات', icon: '🌍', subtasks: ['تلخيص المحتوى', 'مراجعة المفردات', 'حل تمارين القواعد', 'تدريب القراءة/الاستماع'] },
  custom: { name: 'مخصص', icon: '✏️', subtasks: [] }
};

const SUBJECT_ICONS = ['📚','🧪','➗','🧬','🎨','🕌','🖥️','🌍','⚗️','📖','🎵','🏃','🧠','🔬','📐','🌱'];
const SUBJECT_COLORS = ['#2563eb','#16a34a','#f59e0b','#dc2626','#8b5cf6','#ec4899','#0891b2','#65a30d','#0ea5e9','#a855f7'];
const AR_DAYS = ['الأحد','الإثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
const AR_DAYS_SHORT = ['أحد','إثنين','ثلاثاء','أربعاء','خميس','جمعة','سبت'];
const AR_MONTHS = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];