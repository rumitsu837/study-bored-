/* =========================================================
   توجيه الـ render + تبديل العروض + مركز الانتقال
   ========================================================= */
const main = document.getElementById('main');

/* ---------------------------------------------------------
   Dispatcher: يوزّع الرسم حسب state.view
   --------------------------------------------------------- */
function render() {
  if (state.view === 'calendar') renderCalendar();
  else if (state.view === 'history') renderHistory();
  else if (state.view === 'session') renderSessionSetup();
  else if (state.view === 'subject' && state.currentSubjectId) renderSubjectDetail();
  else renderSubjects();
}

/* ---------------------------------------------------------
   مركز الانتقال: إعداد جلسة مذاكرة جديدة
   - يُصفّر أي جلسة سابقة
   - يغيّر state.view إلى 'session'
   - يعيد الرسم والتمرير إلى الأعلى
   --------------------------------------------------------- */
function goToSessionSetup() {
  // إذا كانت هناك جلسة قيد التركيز الآن، نسأل المستخدم قبل إغلاقها
  if (state.currentSession && state.currentSession.status === 'focus') {
    if (!confirm('يوجد جلسة مذاكرة نشطة حالياً. هل تريد إغلاقها وبدء جلسة جديدة؟')) return;

    // إغلاق واجهة التركيز والاستراحة بأمان
    closeFocusOverlay();
    const breakEl = document.getElementById('breakOverlay');
    if (breakEl) breakEl.classList.remove('open');
    stopBreakTick();
  }

  // تصفير أي جلسة قديمة (حتى لو كانت في طور الإعداد)
  state.currentSession = null;

  // الانتقال إلى شاشة الإعداد
  state.view = 'session';

  // حفظ + مزامنة التبويب + إعادة الرسم
  saveState();
  syncViewButtons();
  render();

  // التمرير إلى الأعلى
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* ---------------------------------------------------------
   مزامنة تفعيل أزرار التبويب في الشريط العلوي
   --------------------------------------------------------- */
function syncViewButtons() {
  document.querySelectorAll('.view-btn').forEach(b => {
    const isActive =
      (['subjects', 'subject', 'session'].includes(state.view) && b.dataset.view === 'subjects')
      || (state.view === 'calendar' && b.dataset.view === 'calendar')
      || (state.view === 'history'  && b.dataset.view === 'history');
    b.classList.toggle('active', isActive);
  });
}

document.querySelectorAll('.view-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    if (btn.dataset.view === 'subjects') { state.view = 'subjects'; state.currentSubjectId = null; }
    else if (btn.dataset.view === 'calendar') state.view = 'calendar';
    else if (btn.dataset.view === 'history')  state.view = 'history';
    saveState(); syncViewButtons(); render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
});

/* ---------------------------------------------------------
   أدوات تشخيص (اختيارية) — استخدمها من Console
   مثال: __studyBoard.goToSessionSetup()
   --------------------------------------------------------- */
window.__studyBoard = {
  get state() { return state; },
  render,
  goToSessionSetup,
  getSubject,
};