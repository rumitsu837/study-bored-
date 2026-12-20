/* =========================================================
   تصدير/استيراد + الحفظ اليدوي
   ========================================================= */
document.getElementById('manualSaveBtn').addEventListener('click', () => {
  clearTimeout(saveTimer);
  if (!STORAGE_AVAILABLE) { showToast('⚠️ التخزين معطّل', 'danger'); return; }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    saveFailed = false; setSaveStatus('saved', 'محفوظ ✓');
    showToast('💾 تم الحفظ', 'success');
  } catch (e) { setSaveStatus('error', 'فشل'); showToast('فشل الحفظ', 'danger'); }
});
document.getElementById('exportBtn').addEventListener('click', () => {
  const data = { app: 'study_board', version: 8, savedAt: new Date().toISOString(), state };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `study_board_backup_${todayISO()}.json`; a.click();
  URL.revokeObjectURL(url);
  showToast('⬇ تم التصدير', 'success');
});
document.getElementById('importBtn').addEventListener('click', () => document.getElementById('importFile').click());
document.getElementById('importFile').addEventListener('change', async (e) => {
  const file = e.target.files[0]; if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    const loaded = parsed.state || parsed;
    if (!loaded || !Array.isArray(loaded.subjects) || !Array.isArray(loaded.assessments)) throw new Error('bad');
    if (!confirm('استبدال البيانات الحالية؟')) { e.target.value = ''; return; }
    state = loaded;
    state.subjects.forEach(s => {
      if (!Array.isArray(s.absences)) s.absences = [];
      if (!Array.isArray(s.content)) s.content = [];
      s.content.forEach(c => { if (!Array.isArray(c.subtasks)) c.subtasks = []; if (!Array.isArray(c.files)) c.files = []; });
    });
    state.assessments.forEach(a => { if (!Array.isArray(a.linkedContentIds)) a.linkedContentIds = []; });
    if (!Array.isArray(state.studySessions)) state.studySessions = [];
    state.currentSession = null;
    state.view = 'subjects'; state.currentSubjectId = null;
    saveState(); syncViewButtons(); renderDrawer(); render();
    showToast('✅ تم الاستيراد', 'success');
  } catch (err) { console.error(err); showToast('❌ ملف غير صالح', 'danger'); }
  e.target.value = '';
});