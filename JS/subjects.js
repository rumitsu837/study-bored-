/* =========================================================
   المواد: العرض + التفاصيل + الحضور + مودال المادة
   ========================================================= */
function renderSubjects() {
  main.innerHTML = '';
  const head = document.createElement('div');
  head.className = 'page-head';
  head.innerHTML = `<div><h1>📚 موادي</h1><span class="hint">${state.subjects.length} مادة</span></div>`;
  main.appendChild(head);

  if (state.subjects.length === 0) {
    main.innerHTML += `<div class="empty"><div class="empty-icon">📭</div><h3>لا يوجد مواد</h3><p>ابدأ بإضافة أول مادة.</p></div>`;
    return;
  }

  const grid = document.createElement('div');
  grid.className = 'subjects-grid';
  state.subjects.forEach(s => grid.appendChild(makeSubjectCard(s)));
  main.appendChild(grid);
}

function makeSubjectCard(subject) {
  const stats = subjectStats(subject.id);
  const att = attendanceStats(subject);
  const content = contentProgress(subject);
  const el = document.createElement('div');
  el.className = 'subject-card';
  el.style.setProperty('--subject-color', subject.color);
  const attClass = penaltyColorClass(att.pct);
  const attTextClass = penaltyTextColorClass(att.pct);

  el.innerHTML = `
    <div class="subject-card-head">
      <div class="subject-card-icon" style="background:${subject.color}">${subject.icon}</div>
      <div class="subject-card-info">
        <div class="subject-card-name">${escapeHtml(subject.name)}</div>
        <div class="subject-card-meta">
          <span>${subject.classesPerWeek} حصص/أسبوع</span>
          <span class="sep"></span>
          <span>${att.perAbsence}% لكل غياب</span>
        </div>
      </div>
    </div>
    <div class="bar-block">
      <div class="bar-head">
        <span>${att.banned ? '<span class="banned-badge">⛔ محروم</span>' : '⚠️'} الغياب</span>
        <span class="bar-value ${attTextClass}">${att.totalPenalty.toFixed(1)}% من ${ATTENDANCE_LIMIT}%</span>
      </div>
      <div class="bar-track"><div class="bar-fill penalty ${attClass}" style="width:${att.pct}%"></div></div>
    </div>
    <div class="bar-block">
      <div class="bar-head">
        <span>✓ الإنجاز</span>
        <span class="bar-value ${stats.pct >= 100 ? 'green' : 'blue'}">${Math.round(stats.pct)}%</span>
      </div>
      <div class="bar-track"><div class="bar-fill achievement ${stats.pct >= 100 ? 'complete' : ''}" style="width:${stats.pct}%"></div></div>
    </div>
    <div class="bar-block" style="margin-bottom:0;">
      <div class="bar-head">
        <span>📚 محتوى المقرر</span>
        <span class="bar-value purple">${content.done}/${content.total}</span>
      </div>
      <div class="bar-track"><div class="bar-fill content" style="width:${content.pct}%"></div></div>
    </div>
    <div class="subject-card-foot">
      <span>${stats.doneTasks}/${stats.totalTasks} مكتمل · ${att.absencesCount} غياب</span>
      <span class="arrow">←</span>
    </div>
  `;
  el.addEventListener('click', () => {
    state.view = 'subject'; state.currentSubjectId = subject.id; state.subjectTab = 'assessments';
    saveState(); syncViewButtons(); render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
  return el;
}

function renderSubjectDetail() {
  const subject = getSubject(state.currentSubjectId);
  if (!subject) { state.view = 'subjects'; state.currentSubjectId = null; saveState(); render(); return; }
  main.innerHTML = '';

  const back = document.createElement('button');
  back.className = 'back-btn';
  back.innerHTML = '→ رجوع إلى المواد';
  back.addEventListener('click', () => {
    state.view = 'subjects'; state.currentSubjectId = null;
    saveState(); syncViewButtons(); render();
  });
  main.appendChild(back);

  const stats = subjectStats(subject.id);
  const att = attendanceStats(subject);
  const content = contentProgress(subject);

  const header = document.createElement('div');
  header.className = 'page-head';
  header.innerHTML = `
    <div>
      <h1>
        <span style="display:inline-grid;place-items:center;width:42px;height:42px;border-radius:12px;background:${subject.color};color:#fff;font-size:22px;">${subject.icon}</span>
        ${escapeHtml(subject.name)}
      </h1>
      <span class="hint">${stats.doneTasks}/${stats.totalTasks} تقييم · ${content.done}/${content.total} محتوى</span>
    </div>
  `;
  main.appendChild(header);
  main.appendChild(makeAttendancePanel(subject, att));

  const tabs = document.createElement('div');
  tabs.className = 'tabs';
  tabs.innerHTML = `
    <button class="tab-btn ${state.subjectTab === 'assessments' ? 'active' : ''}" data-tab="assessments">📋 التقييمات <span class="tab-count">${stats.assessments.length}</span></button>
    <button class="tab-btn ${state.subjectTab === 'content' ? 'active' : ''}" data-tab="content">📚 محتوى المقرر <span class="tab-count">${content.total}</span></button>
  `;
  main.appendChild(tabs);
  tabs.querySelectorAll('[data-tab]').forEach(btn => {
    btn.addEventListener('click', () => { state.subjectTab = btn.dataset.tab; saveState(); render(); });
  });

  if (state.subjectTab === 'content') renderContentTab(subject);
  else renderAssessmentsTab(subject, stats);
}

function makeAttendancePanel(subject, att) {
  const wrap = document.createElement('div');
  wrap.className = 'attendance-panel';
  const attClass = penaltyColorClass(att.pct);
  const attTextClass = penaltyTextColorClass(att.pct);
  let statusLine = '';
  if (att.banned) statusLine = `<b class="red">⛔ محروم</b>`;
  else if (att.remaining <= 1) statusLine = `<b class="red">⚠️ متبقي ${att.remaining}</b>`;
  else if (att.remaining <= 3) statusLine = `<b class="amber">⚠️ متبقي ${att.remaining}</b>`;
  else statusLine = `<b class="green">✓ متبقي ${att.remaining}</b>`;

  wrap.innerHTML = `
    <div class="attendance-panel-head">
      <div class="ap-icon">📅</div>
      <div class="ap-info">
        <div class="ap-title">سجل الحضور والغياب</div>
        <div class="ap-sub">كل غياب = ${att.perAbsence}% · الحد ${ATTENDANCE_LIMIT}%</div>
      </div>
    </div>
    <div class="attendance-bar">
      <div class="attendance-bar-labels">
        <span class="stat">الغياب: <b class="${attTextClass}">${att.totalPenalty.toFixed(1)}%</b></span>
        <span class="stat">${statusLine}</span>
      </div>
      <div class="attendance-track"><div class="attendance-fill ${attClass}" style="width:${att.pct}%"></div></div>
      <div class="attendance-legend"><span>0%</span><span>12.5%</span><span>25%</span></div>
    </div>
    <div class="absence-list ${subject.absences.length === 0 ? 'empty' : ''}">
      ${subject.absences.length === 0 ? '✦ لا يوجد غياب' :
        subject.absences.slice().sort().map(d => `<span class="absence-chip">${formatDateShort(d)} <button data-remove-absence="${subject.id}" data-date="${d}">✕</button></span>`).join('')}
    </div>
    <div class="absence-form">
      <input type="date" data-absence-input="${subject.id}" value="${todayISO()}" />
      <button class="btn-mini primary" data-add-absence="${subject.id}">+ إضافة</button>
      <button class="btn-mini" data-add-absence-today="${subject.id}">اليوم</button>
    </div>
  `;
  wrap.querySelector('[data-add-absence]')?.addEventListener('click', () => {
    const date = wrap.querySelector(`[data-absence-input="${subject.id}"]`).value;
    if (date && !subject.absences.includes(date)) { subject.absences.push(date); saveState(); render(); }
  });
  wrap.querySelector('[data-add-absence-today]')?.addEventListener('click', () => {
    const d = todayISO();
    if (!subject.absences.includes(d)) { subject.absences.push(d); saveState(); render(); }
  });
  wrap.querySelectorAll('[data-remove-absence]').forEach(b => {
    b.addEventListener('click', () => { subject.absences = subject.absences.filter(x => x !== b.dataset.date); saveState(); render(); });
  });
  return wrap;
}

function openSubjectModal(subjectId = null) {
  const isEdit = subjectId !== null;
  const subject = isEdit ? getSubject(subjectId) : null;
  let selectedIcon = subject?.icon || '📚';
  let selectedColor = subject?.color || SUBJECT_COLORS[0];
  let selectedClasses = subject?.classesPerWeek || 3;

  const html = `
    <div class="modal-header">
      <h3><span class="modal-icon">${isEdit ? '✎' : '+'}</span>${isEdit ? 'تعديل المادة' : 'إضافة مادة'}</h3>
      <button class="icon-btn" id="m-close" style="width:34px;height:34px;font-size:14px;">✕</button>
    </div>
    <div class="modal-body">
      <label class="field-label">اسم المادة</label>
      <input class="field-input" id="m-subj-name" value="${isEdit ? escapeHtml(subject.name) : ''}" />
      <label class="field-label">عدد الحصص أسبوعياً</label>
      <div class="classes-selector" id="m-classes">
        <button class="class-option ${selectedClasses === 3 ? 'active' : ''}" data-classes="3"><span class="co-num">3</span><span class="co-lbl">حصص/أسبوع</span><span class="co-pct">2% لكل غياب</span></button>
        <button class="class-option ${selectedClasses === 2 ? 'active' : ''}" data-classes="2"><span class="co-num">2</span><span class="co-lbl">حصص/أسبوع</span><span class="co-pct">3.5% لكل غياب</span></button>
      </div>
      <label class="field-label">الأيقونة</label>
      <div class="picker-grid" id="m-icons">
        ${SUBJECT_ICONS.map(i => `<button class="picker-item ${i === selectedIcon ? 'active' : ''}" data-icon="${i}">${i}</button>`).join('')}
      </div>
      <label class="field-label">اللون</label>
      <div class="color-picker" id="m-colors">
        ${SUBJECT_COLORS.map(c => `<button class="color-item ${c === selectedColor ? 'active' : ''}" data-color="${c}" style="background:${c}"></button>`).join('')}
      </div>
    </div>
    <div class="modal-footer">
      ${isEdit ? `<button class="btn-mini danger" id="m-del-subj" style="margin-left:auto;">× حذف</button>` : ''}
      <button class="btn-mini" id="m-cancel">إلغاء</button>
      <button class="btn-mini primary" id="m-save">${isEdit ? 'حفظ' : 'إضافة'}</button>
    </div>
  `;
  openModal(html);
  document.getElementById('m-icons').querySelectorAll('[data-icon]').forEach(b => {
    b.addEventListener('click', () => {
      document.getElementById('m-icons').querySelectorAll('.picker-item').forEach(x => x.classList.remove('active'));
      b.classList.add('active'); selectedIcon = b.dataset.icon;
    });
  });
  document.getElementById('m-colors').querySelectorAll('[data-color]').forEach(b => {
    b.addEventListener('click', () => {
      document.getElementById('m-colors').querySelectorAll('.color-item').forEach(x => x.classList.remove('active'));
      b.classList.add('active'); selectedColor = b.dataset.color;
    });
  });
  document.getElementById('m-classes').querySelectorAll('[data-classes]').forEach(b => {
    b.addEventListener('click', () => {
      document.getElementById('m-classes').querySelectorAll('.class-option').forEach(x => x.classList.remove('active'));
      b.classList.add('active'); selectedClasses = Number(b.dataset.classes);
    });
  });
  document.getElementById('m-close').addEventListener('click', closeModal);
  document.getElementById('m-cancel').addEventListener('click', closeModal);
  document.getElementById('m-del-subj')?.addEventListener('click', () => {
    if (!confirm(`حذف «${subject.name}»؟`)) return;
    state.subjects = state.subjects.filter(s => s.id !== subjectId);
    state.assessments = state.assessments.filter(a => a.subjectId !== subjectId);
    if (state.currentSubjectId === subjectId) { state.view = 'subjects'; state.currentSubjectId = null; }
    saveState(); closeModal(); renderDrawer(); render();
  });
  document.getElementById('m-save').addEventListener('click', () => {
    const name = document.getElementById('m-subj-name').value.trim();
    if (!name) { alert('أدخل اسم المادة'); return; }
    if (isEdit) { subject.name = name; subject.icon = selectedIcon; subject.color = selectedColor; subject.classesPerWeek = selectedClasses; }
    else { state.subjects.push({ id: uid('s'), name, icon: selectedIcon, color: selectedColor, classesPerWeek: selectedClasses, absences: [], content: [] }); }
    saveState(); closeModal(); renderDrawer(); render();
    showToast(isEdit ? 'تم الحفظ ✓' : 'تمت الإضافة ✓', 'success');
  });
}