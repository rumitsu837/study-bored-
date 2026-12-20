(function init() {
  if (!STORAGE_AVAILABLE) {
    setSaveStatus('error', 'معطّل');
    setTimeout(() => showToast('⚠️ المتصفح يمنع التخزين المحلي', 'danger'), 900);
  } else {
    setSaveStatus('saved', 'محفوظ');
  }

  if (state.currentSession && state.currentSession.status === 'focus') {
    setTimeout(() => {
      if (confirm('يوجد جلسة معلقة. استئنافها؟')) {
        openFocusOverlay();
        startSessionTick();
      }
    }, 500);
  }

  syncViewButtons();
  renderDrawer();
  render();

  // إظهار الكلاس التعليمي في أول زيارة فقط
  if (IS_FIRST_VISIT) {
    setTimeout(() => openTutorialModal(), 700);
  }
})();

/* =========================================================
   الكلاس التعليمي التفاعلي (Onboarding)
   ========================================================= */
function openTutorialModal() {
  const html = `
    <div class="modal-header">
      <h3><span class="modal-icon">🎓</span> الكلاس التعليمي — كيف تستخدم لوحة الدراسة؟</h3>
      <button class="icon-btn" id="t-close" style="width:34px;height:34px;font-size:14px;">✕</button>
    </div>
    <div class="modal-body">
      <div class="info-note" style="margin-bottom:14px;">
        مرحباً بك! هذا دليل سريع. بياناتك تُحفظ تلقائياً في متصفحك فقط، ولا تُرسل لأي خادم. يمكنك التصدير من زر ⬇ في الأعلى كنسخة احتياطية.
      </div>
      <ol style="display:flex;flex-direction:column;gap:10px;padding-right:18px;font-size:14px;line-height:1.8;">
        <li><b>إنشاء مادة:</b> اضغط زر «+ إضافة مادة جديدة» في القائمة الجانبية ☰.</li>
        <li><b>إضافة محتوى للمقرر:</b> من داخل المادة ← تبويب «📚 محتوى المقرر» ← «+ إضافة محتوى» (محاضرة/درس/ملزمة + مهام فرعية).</li>
        <li><b>إضافة تقييم:</b> من داخل المادة ← تبويب «📋 التقييمات» ← «+ إضافة تقييم» (بحث، مشروع، كويز، اختبار...).</li>
        <li><b>تسجيل الغياب:</b> في أعلى صفحة المادة، اختر التاريخ واضغط «+ إضافة»، وسيحسب نسبة الحرمان تلقائياً (الحد 25%).</li>
        <li><b>جلسة مذاكرة:</b> من زر «⏱️» في القائمة الجانبية، اختر المهام والوقت والوضع (عادي/عد تنازلي/بومودورو) ثم ابدأ.</li>
        <li><b>حفظ التقدم:</b> تلقائي دائماً. للحفظ اليدوي اضغط 💾، ولنسخة احتياطية اضغط ⬇ تصدير.</li>
      </ol>
    </div>
    <div class="modal-footer" style="flex-wrap:wrap;">
      <button class="btn-mini" id="t-add-subject">+ جرّب: إضافة مادة</button>
      <button class="btn-mini" id="t-add-assessment">+ جرّب: إضافة تقييم</button>
      <button class="btn-mini" id="t-session">⏱️ جرّب: جلسة مذاكرة</button>
      <button class="btn-mini primary" id="t-start">فهمت، ابدأ الاستخدام ✓</button>
    </div>
  `;
  openModal(html);

  const closeAnd = (fn) => { closeModal(); if (fn) setTimeout(fn, 150); };

  document.getElementById('t-close').onclick = () => closeModal();
  document.getElementById('t-start').onclick = () => closeModal();
  document.getElementById('t-add-subject').onclick = () => closeAnd(() => openSubjectModal());

  document.getElementById('t-add-assessment').onclick = () => {
    closeAnd(() => {
      if (state.subjects.length === 0) openSubjectModal();
      else openAssessmentModal(null, state.subjects[0].id);
    });
  };

  document.getElementById('t-session').onclick = () => {
    closeAnd(() => {
      if (state.subjects.length === 0) { openSubjectModal(); return; }
      if (typeof goToSessionSetup === 'function') goToSessionSetup();
      else { state.view = 'session'; saveState(); syncViewButtons(); render(); }
    });
  };
}
document.getElementById('tutorialBtn')?.addEventListener('click', openTutorialModal);