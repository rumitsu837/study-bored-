/* =========================================================
   init
   ========================================================= */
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
})();