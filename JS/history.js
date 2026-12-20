/* =========================================================
   سجل الجلسات
   ========================================================= */

/* ---------------------------------------------------------
   معالج مركزي لزر "جلسة جديدة"
   يعمل عبر Event Delegation — يُسجّل مرة واحدة فقط
   --------------------------------------------------------- */
function handleStartNewSessionClick(e) {
  if (e) {
    e.preventDefault();
    e.stopPropagation();
  }

  console.log('[NewSession] تم الضغط على زر جلسة جديدة');

  try {
    // 1) إذا كانت هناك جلسة قيد التركيز، اسأل قبل إغلاقها
    if (state.currentSession && state.currentSession.status === 'focus') {
      if (!confirm('يوجد جلسة مذاكرة نشطة حالياً. هل تريد إغلاقها وبدء جلسة جديدة؟')) return;
      if (typeof closeFocusOverlay === 'function') closeFocusOverlay();
      const bEl = document.getElementById('breakOverlay');
      if (bEl) bEl.classList.remove('open');
      if (typeof stopBreakTick === 'function') stopBreakTick();
    }

    // 2) تصفير أي جلسة سابقة
    state.currentSession = null;

    // 3) تغيير العرض إلى شاشة إعداد الجلسة
    state.view = 'session';

    // 4) حفظ + مزامنة الأزرار + إعادة الرسم
    if (typeof saveState === 'function') saveState();
    if (typeof syncViewButtons === 'function') syncViewButtons();
    if (typeof render === 'function') render();

    window.scrollTo({ top: 0, behavior: 'smooth' });
    console.log('[NewSession] تم الانتقال بنجاح إلى صفحة الإعداد');
  } catch (err) {
    console.error('[NewSession] خطأ أثناء الانتقال:', err);
    alert('حدث خطأ: ' + err.message);
  }
}

// تسجيل المستمع على مستوى الـ document — يعمل مهما أُعيد رسم الزر
if (!window.__newSessionHandlerBound) {
  window.__newSessionHandlerBound = true;
  document.addEventListener('click', (e) => {
    const btn = e.target.closest && e.target.closest('#startNewSession');
    if (btn) handleStartNewSessionClick(e);
  });
}

/* ---------------------------------------------------------
   عرض صفحة السجل
   --------------------------------------------------------- */
function renderHistory() {
  main.innerHTML = '';

  /* -------- Header + زر جلسة جديدة -------- */
  const head = document.createElement('div');
  head.className = 'page-head';
  head.innerHTML = `
    <div>
      <h1>📊 سجل الجلسات</h1>
      <span class="hint">جميع جلسات المذاكرة</span>
    </div>
    <button
      class="add-btn"
      id="startNewSession"
      type="button"
      style="background:var(--teal);border-color:var(--teal);">
      ⏱️ جلسة جديدة
    </button>
  `;
  main.appendChild(head);

  /* -------- الإحصائيات -------- */
  const sessions = state.studySessions || [];
  const totalSeconds   = sessions.reduce((s, x) => s + (x.actualSeconds || 0), 0);
  const totalDoneTasks = sessions.reduce((s, x) => s + (x.completedTasks || 0), 0);
  const todayStr = todayISO();
  const todaySessions = sessions.filter(x => {
    const d = new Date(x.startedAt);
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    return iso === todayStr;
  });
  const todaySec = todaySessions.reduce((s, x) => s + (x.actualSeconds || 0), 0);

  const summary = document.createElement('div');
  summary.className = 'history-summary';
  summary.innerHTML = `
    <div class="summary-card"><span class="sc-label">إجمالي الجلسات</span><span class="sc-value blue">${sessions.length}</span></div>
    <div class="summary-card"><span class="sc-label">إجمالي الوقت</span><span class="sc-value green">${formatDurationText(totalSeconds)}</span></div>
    <div class="summary-card"><span class="sc-label">اليوم</span><span class="sc-value purple">${formatDurationText(todaySec)}</span></div>
    <div class="summary-card"><span class="sc-label">مهام منجزة</span><span class="sc-value amber">${totalDoneTasks}</span></div>
  `;
  main.appendChild(summary);

  /* -------- حالة فارغة -------- */
  if (sessions.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'empty';
    empty.innerHTML = `
      <div class="empty-icon">📊</div>
      <h3>لا يوجد جلسات بعد</h3>
      <p>ابدأ جلستك الأولى من زر «جلسة جديدة».</p>
    `;
    main.appendChild(empty);
    return;
  }

  /* -------- فلتر المواد -------- */
  const filters = document.createElement('div');
  filters.className = 'history-filters';
  filters.innerHTML = `
    <span style="font-size:12.5px;font-weight:700;color:var(--text-soft);">تصفية:</span>
    <select id="histFilter">
      <option value="all" ${state.historyFilter === 'all' ? 'selected' : ''}>جميع المواد</option>
      ${state.subjects.map(s => `<option value="${s.id}" ${state.historyFilter === s.id ? 'selected' : ''}>${s.icon} ${escapeHtml(s.name)}</option>`).join('')}
    </select>
  `;
  main.appendChild(filters);
  filters.querySelector('#histFilter').addEventListener('change', (e) => {
    state.historyFilter = e.target.value;
    saveState();
    render();
  });

  /* -------- القائمة المجمّعة حسب اليوم -------- */
  let filtered = sessions;
  if (state.historyFilter !== 'all') filtered = sessions.filter(s => s.subjectId === state.historyFilter);

  const groups = {};
  filtered.forEach(s => {
    const d = new Date(s.startedAt);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    if (!groups[key]) groups[key] = [];
    groups[key].push(s);
  });

  const sortedKeys = Object.keys(groups).sort((a, b) => b.localeCompare(a));
  const list = document.createElement('div');
  list.className = 'history-list';
  sortedKeys.forEach(key => {
    const day = document.createElement('div');
    day.className = 'history-day';
    day.textContent = formatDate(key);
    list.appendChild(day);
    groups[key].sort((a, b) => b.endedAt - a.endedAt).forEach(s => list.appendChild(makeSessionCard(s)));
  });
  main.appendChild(list);
}

/* ---------------------------------------------------------
   بطاقة جلسة واحدة
   --------------------------------------------------------- */
function makeSessionCard(s) {
  const subject = getSubject(s.subjectId);
  const modeInfo = {
    normal:    { icon: '⏱️', name: 'عادي' },
    countdown: { icon: '⏳', name: 'عد تنازلي' },
    pomodoro:  { icon: '🍅', name: 'بومودورو' }
  }[s.mode] || { icon: '⏱️', name: s.mode };

  const doneTasks    = (s.tasks || []).filter(t => t.status === 'done');
  const pendingTasks = (s.tasks || []).filter(t => t.status !== 'done');

  const card = document.createElement('div');
  card.className = 'session-card';

  const startTime = new Date(s.startedAt);
  const endTime   = new Date(s.endedAt);
  const range = `${String(startTime.getHours()).padStart(2, '0')}:${String(startTime.getMinutes()).padStart(2, '0')} - ${String(endTime.getHours()).padStart(2, '0')}:${String(endTime.getMinutes()).padStart(2, '0')}`;

  card.innerHTML = `
    <div class="session-card-head">
      <div class="session-card-icon ${s.mode}">${modeInfo.icon}</div>
      <div class="session-card-info">
        <div class="session-card-title">
          ${subject ? `${subject.icon} ${escapeHtml(subject.name)}` : 'جلسة متعددة المواد'}
          <span class="mode-badge">${modeInfo.name}</span>
        </div>
        <div class="session-card-sub">${range} · ${AR_DAYS[startTime.getDay()]}</div>
      </div>
      <button
        data-del="${s.id}"
        type="button"
        style="background:transparent;border:none;color:var(--muted);cursor:pointer;font-size:14px;padding:4px 8px;border-radius:6px;font-family:inherit;">
        ✕
      </button>
    </div>
    <div class="session-card-stats">
      <div class="session-stat"><span class="ss-lbl">المدة</span><span class="ss-val green">${formatDuration(s.actualSeconds)}</span></div>
      <div class="session-stat"><span class="ss-lbl">المهام</span><span class="ss-val blue">${doneTasks.length}/${s.totalTasks || (s.tasks || []).length}</span></div>
      <div class="session-stat"><span class="ss-lbl">النوع</span><span class="ss-val purple">${modeInfo.name}</span></div>
    </div>
    ${(s.tasks && s.tasks.length) ? `
      <div class="session-tasks-done">
        ${doneTasks.map(t => `<span class="session-task-chip">✓ ${escapeHtml(t.title)}</span>`).join('')}
        ${pendingTasks.map(t => `<span class="session-task-chip pending">○ ${escapeHtml(t.title)}</span>`).join('')}
      </div>
    ` : ''}
  `;

  card.querySelector('[data-del]').addEventListener('click', () => {
    if (!confirm('حذف الجلسة؟')) return;
    state.studySessions = state.studySessions.filter(x => x.id !== s.id);
    saveState();
    render();
  });

  return card;
}