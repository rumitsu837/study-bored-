/* =========================================================
   قائمة FAB العائمة
   ========================================================= */
const fabMenu = document.getElementById('fabMenu');
const fab     = document.getElementById('fab');

fab.addEventListener('click', (e) => {
  e.stopPropagation();
  fabMenu.classList.toggle('open');
  fab.classList.toggle('open');
});

document.addEventListener('click', (e) => {
  if (!e.target.closest('#fabMenu') && !e.target.closest('#fab')) {
    fabMenu.classList.remove('open');
    fab.classList.remove('open');
  }
});

fabMenu.querySelectorAll('[data-fab-action]').forEach(btn => {
  btn.addEventListener('click', () => {
    const action = btn.dataset.fabAction;
    fabMenu.classList.remove('open');
    fab.classList.remove('open');

    if (action === 'assessment') {
      if (state.subjects.length === 0) { openSubjectModal(); return; }
      const subjectId = state.view === 'subject' && state.currentSubjectId
        ? state.currentSubjectId
        : state.subjects[0].id;
      openAssessmentModal(null, subjectId);

    } else if (action === 'content') {
      if (state.subjects.length === 0) { openSubjectModal(); return; }
      const subjectId = state.view === 'subject' && state.currentSubjectId
        ? state.currentSubjectId
        : state.subjects[0].id;
      openContentModal(null, subjectId);

    } else if (action === 'session') {
      // إذا كانت هناك جلسة قيد التركيز الآن → استئنافها
      if (state.currentSession && state.currentSession.status === 'focus') {
        openFocusOverlay();
        startSessionTick();
      } else {
        // وإلا → الانتقال إلى شاشة الإعداد (نفس سلوك زر «جلسة جديدة»)
        goToSessionSetup();
      }

    } else if (action === 'history') {
      state.view = 'history';
      saveState();
      syncViewButtons();
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });
});