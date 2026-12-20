/* =========================================================
   جلسة المذاكرة: الإعداد + التركيز + الاستراحة + الإنهاء
   ========================================================= */
function buildTodoList(s) {
  const items = [];
  s.selectedKeys.forEach(key => {
    if (key.startsWith('a:')) {
      const a = state.assessments.find(x => x.id === key.slice(2));
      if (a) {
        const subj = getSubject(a.subjectId);
        items.push({ key, title: a.title, source: `📋 تقييم · ${subj?.name || ''}` });
      }
    } else if (key.startsWith('c:')) {
      const found = findContentAndSubject(key.slice(2));
      if (found) {
        const t = CONTENT_TYPES[found.content.type] || CONTENT_TYPES.other;
        items.push({ key, title: found.content.title, source: `${t.icon} ${t.name} · ${found.subject.name}` });
      }
    } else if (key.startsWith('st:a:')) {
      const parts = key.split(':');
      const aId = parts[2], idx = Number(parts[3]);
      const a = state.assessments.find(x => x.id === aId);
      if (a && a.stages[idx]) items.push({ key, title: a.stages[idx].text, source: `↳ من ${a.title}` });
    } else if (key.startsWith('st:c:')) {
      const parts = key.split(':');
      const cId = parts[2], idx = Number(parts[3]);
      const found = findContentAndSubject(cId);
      if (found && found.content.subtasks[idx]) items.push({ key, title: found.content.subtasks[idx].text, source: `↳ من ${found.content.title}` });
    } else if (key.startsWith('custom:')) {
      const id = key.slice(7);
      const c = s.customTasks.find(x => x.id === id);
      if (c) items.push({ key, title: c.title, source: '✏️ مهمة مخصصة' });
    }
  });
  return items;
}

function renderSessionSetup() {
  main.innerHTML = '';
  if (state.subjects.length === 0) {
    main.innerHTML += `<div class="empty"><div class="empty-icon">📭</div><h3>لا يوجد مواد</h3><p>أضف مادة أولاً.</p></div>`;
    return;
  }

  const s = ensureSession();

  const back = document.createElement('button');
  back.className = 'back-btn';
  back.innerHTML = '→ رجوع';
  back.addEventListener('click', () => {
    state.view = 'subjects';
    saveState(); syncViewButtons(); render();
  });
  main.appendChild(back);

  const head = document.createElement('div');
  head.className = 'page-head';
  head.innerHTML = `
    <div>
      <h1>⏱️ جلسة مذاكرة جديدة</h1>
      <span class="hint">اختر المهام (يمكن من عدة مواد) — ثم الوقت والوضع</span>
    </div>
  `;
  main.appendChild(head);

  const wrap = document.createElement('div');
  wrap.className = 'session-setup';

  const card1 = document.createElement('div');
  card1.className = 'setup-card';
  const totalSelected = s.selectedKeys.length;
  card1.innerHTML = `
    <div class="setup-card-title">
      <span class="step-num">1</span> اختر المهام
      <span style="font-size:12px;font-weight:600;color:var(--muted);margin-right:auto;">
        ${totalSelected > 0 ? totalSelected + ' عنصر مختار' : 'اختر مهمة أو أكثر'}
      </span>
    </div>
    <div style="margin-bottom:12px;">
      <select class="field-input" id="s-filter">
        <option value="all">📚 جميع المواد</option>
        ${state.subjects.map(sub => `<option value="${sub.id}" ${sub.id === s.filterSubjectId ? 'selected' : ''}>${sub.icon} ${escapeHtml(sub.name)}</option>`).join('')}
      </select>
    </div>
    <div class="task-selector" id="task-selector"></div>
    <div class="info-note" style="margin-top:10px;">
      💡 يمكنك اختيار المهمة كاملة (✓)، أو اختيار مهام فرعية محددة. اختر من أي مادة تشاء.
    </div>
  `;
  wrap.appendChild(card1);

  const selector = card1.querySelector('#task-selector');
  const filteredSubjects = s.filterSubjectId === 'all'
    ? state.subjects
    : state.subjects.filter(sub => sub.id === s.filterSubjectId);

  let anyItems = false;
  filteredSubjects.forEach(subject => {
    const assessments = state.assessments.filter(a => a.subjectId === subject.id);
    const contents = subject.content || [];
    if (assessments.length === 0 && contents.length === 0) return;
    anyItems = true;

    const subHead = document.createElement('div');
    subHead.className = 'task-selector-subject-head';
    subHead.innerHTML = `${subject.icon} ${escapeHtml(subject.name)}`;
    selector.appendChild(subHead);

    assessments.forEach(a => selector.appendChild(makeSelectableItem('assessment', a, subject, s)));
    contents.forEach(c => selector.appendChild(makeSelectableItem('content', c, subject, s)));
  });

  if (!anyItems) {
    selector.innerHTML = `<div style="padding:24px;text-align:center;color:var(--muted);font-size:13px;">لا يوجد مهام في هذه المادة</div>`;
  }

  card1.querySelector('#s-filter').addEventListener('change', (e) => {
    s.filterSubjectId = e.target.value;
    saveState(); render();
  });

  const card2 = document.createElement('div');
  card2.className = 'setup-card';
  const todos = buildTodoList(s);
  card2.innerHTML = `
    <div class="setup-card-title">
      <span class="step-num">2</span> قائمة المهام للجلسة
      <span style="font-size:12px;font-weight:600;color:var(--muted);margin-right:auto;">${todos.length} مهمة</span>
    </div>
  `;

  const todoList = document.createElement('div');
  todoList.className = 'todo-list';
  if (todos.length === 0) {
    todoList.innerHTML = `<div class="todo-empty">لا يوجد مهام مختارة بعد — اختر من الأعلى</div>`;
  } else {
    todos.forEach((t, i) => {
      const color = TASK_COLORS[i % TASK_COLORS.length];
      const item = document.createElement('div');
      item.className = 'todo-item';
      item.style.borderRightColor = color;
      item.innerHTML = `
        <div class="todo-info">
          <div class="todo-title">${escapeHtml(t.title)}</div>
          <div class="todo-source">${escapeHtml(t.source || '')}</div>
        </div>
        <button class="todo-del" data-del="${t.key}" title="حذف">✕</button>
      `;
      todoList.appendChild(item);
    });
  }
  card2.appendChild(todoList);

  const addRow = document.createElement('div');
  addRow.className = 'todo-custom-add';
  addRow.innerHTML = `
    <input type="text" id="custom-input" placeholder="أضف مهمة مخصصة غير موجودة في الدروس..." />
    <button id="custom-add">+ إضافة</button>
  `;
  card2.appendChild(addRow);
  wrap.appendChild(card2);

  todoList.querySelectorAll('[data-del]').forEach(b => {
    b.addEventListener('click', () => {
      const key = b.dataset.del;
      const idx = s.selectedKeys.indexOf(key);
      if (idx >= 0) s.selectedKeys.splice(idx, 1);
      saveState(); render();
    });
  });

  const customInput = addRow.querySelector('#custom-input');
  const addCustom = () => {
    const text = customInput.value.trim();
    if (!text) return;
    const cid = uid('ct');
    s.customTasks.push({ id: cid, title: text });
    s.selectedKeys.push('custom:' + cid);
    customInput.value = '';
    saveState(); render();
  };
  addRow.querySelector('#custom-add').addEventListener('click', addCustom);
  customInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') addCustom(); });

  const card3 = document.createElement('div');
  card3.className = 'setup-card';
  card3.innerHTML = `
    <div class="setup-card-title"><span class="step-num">3</span> التوقيت</div>
    <div class="time-range">
      <div>
        <label class="field-label">من الساعة</label>
        <input type="time" class="field-input" id="s-start" value="${s.startTime}" />
      </div>
      <div class="arrow-sep">←</div>
      <div>
        <label class="field-label">إلى الساعة</label>
        <input type="time" class="field-input" id="s-end" value="${s.endTime}" />
      </div>
    </div>
    <div class="time-range-summary" id="s-duration"></div>
  `;
  wrap.appendChild(card3);

  const startInp = card3.querySelector('#s-start');
  const endInp = card3.querySelector('#s-end');
  const durEl = card3.querySelector('#s-duration');
  function updateDuration() {
    const startMin = timeToMinutes(startInp.value);
    let endMin = timeToMinutes(endInp.value);
    if (endMin <= startMin) endMin += 24 * 60;
    const totalMin = endMin - startMin;
    const h = Math.floor(totalMin / 60);
    const m = totalMin % 60;
    durEl.innerHTML = `⏱️ إجمالي المدة: <b>${h > 0 ? h + ' س ' : ''}${m > 0 ? m + ' د' : ''}</b>`;
  }
  updateDuration();
  startInp.addEventListener('change', () => { s.startTime = startInp.value; updateDuration(); saveState(); });
  endInp.addEventListener('change', () => { s.endTime = endInp.value; updateDuration(); saveState(); });

  const card4 = document.createElement('div');
  card4.className = 'setup-card';
  card4.innerHTML = `
    <div class="setup-card-title"><span class="step-num">4</span> الوضع</div>
    <div class="mode-switcher">
      <button class="mode-btn ${s.mode === 'normal' ? 'active' : ''}" data-mode="normal"><span class="m-icon">⏱️</span><span class="m-name">عادي</span></button>
      <button class="mode-btn ${s.mode === 'countdown' ? 'active' : ''}" data-mode="countdown"><span class="m-icon">⏳</span><span class="m-name">عد تنازلي</span></button>
      <button class="mode-btn ${s.mode === 'pomodoro' ? 'active' : ''}" data-mode="pomodoro"><span class="m-icon">🍅</span><span class="m-name">بومودورو</span></button>
    </div>
  `;
  wrap.appendChild(card4);
  card4.querySelectorAll('[data-mode]').forEach(b => {
    b.addEventListener('click', () => { s.mode = b.dataset.mode; saveState(); render(); });
  });

  if (s.mode === 'pomodoro') {
    const pomo = state.pomodoro;
    const pomoCard = document.createElement('div');
    pomoCard.className = 'pomo-settings';
    pomoCard.innerHTML = `
      <div style="font-size:12.5px;font-weight:800;margin-bottom:10px;">⚙️ إعدادات البومودورو</div>
      <div class="pomo-settings-grid">
        <div class="pomo-field"><label>عمل (د)</label><input type="number" min="1" max="120" value="${pomo.work}" data-pomo="work" /></div>
        <div class="pomo-field"><label>راحة قصيرة</label><input type="number" min="1" max="60" value="${pomo.shortBreak}" data-pomo="shortBreak" /></div>
        <div class="pomo-field"><label>راحة طويلة</label><input type="number" min="1" max="120" value="${pomo.longBreak}" data-pomo="longBreak" /></div>
        <div class="pomo-field"><label>دورات</label><input type="number" min="1" max="20" value="${pomo.cycles}" data-pomo="cycles" /></div>
      </div>
    `;
    pomoCard.querySelectorAll('[data-pomo]').forEach(inp => {
      inp.addEventListener('change', () => { state.pomodoro[inp.dataset.pomo] = Math.max(1, parseInt(inp.value) || 1); saveState(); });
    });
    wrap.appendChild(pomoCard);
  }

  const canStart = s.selectedKeys.length > 0;
  const startBtn = document.createElement('button');
  startBtn.className = 'session-start-btn';
  startBtn.disabled = !canStart;
  startBtn.innerHTML = canStart
    ? `▶ ابدأ الجلسة (${s.selectedKeys.length} مهمة)`
    : '⚠️ اختر مهمة واحدة على الأقل';
  startBtn.addEventListener('click', () => { if (canStart) startSession(); });
  wrap.appendChild(startBtn);

  main.appendChild(wrap);
}

function makeSelectableItem(kind, obj, subject, s) {
  const isAssessment = kind === 'assessment';
  const parentKey = (isAssessment ? 'a:' : 'c:') + obj.id;
  const subtasks = isAssessment ? obj.stages : (obj.subtasks || []);
  const typeInfo = isAssessment
    ? (TEMPLATES[obj.template] || { icon: '📌', name: 'تقييم' })
    : (CONTENT_TYPES[obj.type] || CONTENT_TYPES.other);
  const icon = isAssessment ? (obj.icon || typeInfo.icon) : typeInfo.icon;

  const isParentSelected = s.selectedKeys.includes(parentKey);
  const subPrefix = `st:${isAssessment ? 'a' : 'c'}:${obj.id}:`;
  const selectedSubs = subtasks.map((_, i) => s.selectedKeys.includes(subPrefix + i));
  const anySubSelected = selectedSubs.some(x => x);

  let parentState = 'unchecked';
  if (isParentSelected) parentState = 'checked';
  else if (anySubSelected) parentState = 'indeterminate';

  const isActive = isParentSelected || anySubSelected;

  const item = document.createElement('div');
  item.className = 'task-select-item' + (isActive ? ' has-selection' : '');

  const subtasksHTML = subtasks.length > 0 ? `
    <div class="subtask-select-list">
      ${subtasks.map((st, i) => {
        const key = subPrefix + i;
        const sel = s.selectedKeys.includes(key);
        const text = typeof st === 'string' ? st : (st.text || '');
        return `
          <div class="subtask-select-item ${sel ? 'selected' : ''}" data-sub-key="${key}">
            <div class="subtask-select-check">${sel ? '✓' : ''}</div>
            <div class="subtask-select-text">${escapeHtml(text)}</div>
          </div>
        `;
      }).join('')}
    </div>
  ` : '';

  item.innerHTML = `
    <div class="task-select-head">
      <div class="task-select-check ${parentState}" data-parent="${parentKey}">${parentState === 'checked' ? '✓' : (parentState === 'indeterminate' ? '–' : '')}</div>
      <div class="task-select-icon" style="background:${hexToRgba(subject.color, .15)};color:${subject.color};">${icon}</div>
      <div class="task-select-info" data-info="${parentKey}">
        <div class="task-select-title">${escapeHtml(obj.title)}</div>
        <div class="task-select-meta">${typeInfo.name}${subtasks.length > 0 ? ' · ' + subtasks.length + ' مهمة فرعية' : ''}</div>
      </div>
    </div>
    ${subtasksHTML}
  `;

  item.querySelector('[data-parent]').addEventListener('click', (e) => {
    e.stopPropagation();
    const idx = s.selectedKeys.indexOf(parentKey);
    if (idx >= 0) s.selectedKeys.splice(idx, 1);
    else {
      s.selectedKeys = s.selectedKeys.filter(k => !k.startsWith(subPrefix));
      s.selectedKeys.push(parentKey);
    }
    saveState(); render();
  });

  item.querySelector('[data-info]').addEventListener('click', (e) => {
    e.stopPropagation();
    const idx = s.selectedKeys.indexOf(parentKey);
    if (idx >= 0) s.selectedKeys.splice(idx, 1);
    else {
      s.selectedKeys = s.selectedKeys.filter(k => !k.startsWith(subPrefix));
      s.selectedKeys.push(parentKey);
    }
    saveState(); render();
  });

  item.querySelectorAll('[data-sub-key]').forEach(el => {
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      const key = el.dataset.subKey;
      const pIdx = s.selectedKeys.indexOf(parentKey);
      if (pIdx >= 0) s.selectedKeys.splice(pIdx, 1);
      const sIdx = s.selectedKeys.indexOf(key);
      if (sIdx >= 0) s.selectedKeys.splice(sIdx, 1);
      else s.selectedKeys.push(key);
      saveState(); render();
    });
  });

  return item;
}

function startSession() {
  const s = state.currentSession;
  if (!s || s.selectedKeys.length === 0) return;

  const tasks = [];
  s.selectedKeys.forEach((key, idx) => {
    const color = TASK_COLORS[idx % TASK_COLORS.length];

    if (key.startsWith('a:')) {
      const a = state.assessments.find(x => x.id === key.slice(2));
      if (a) {
        const subj = getSubject(a.subjectId);
        tasks.push({
          id: key, source: 'assessment', sourceId: a.id,
          title: a.title, color,
          subjectId: a.subjectId,
          subjectName: subj?.name || '',
          subjectIcon: subj?.icon || '📚',
          parentTitle: null,
          subtasks: a.stages.map(st => ({ text: st.text, done: !!st.done })),
          status: 'pending', allocatedMs: 0, elapsedMs: 0, extraMs: 0, pomodoroCycles: 0
        });
      }
    } else if (key.startsWith('c:')) {
      const found = findContentAndSubject(key.slice(2));
      if (found) {
        tasks.push({
          id: key, source: 'content', sourceId: found.content.id,
          title: found.content.title, color,
          subjectId: found.subject.id,
          subjectName: found.subject.name,
          subjectIcon: found.subject.icon,
          parentTitle: null,
          subtasks: (found.content.subtasks || []).map(st => ({ text: st.text, done: !!st.done })),
          status: 'pending', allocatedMs: 0, elapsedMs: 0, extraMs: 0, pomodoroCycles: 0
        });
      }
    } else if (key.startsWith('st:a:')) {
      const parts = key.split(':');
      const a = state.assessments.find(x => x.id === parts[2]);
      const idx2 = Number(parts[3]);
      if (a && a.stages[idx2]) {
        const subj = getSubject(a.subjectId);
        tasks.push({
          id: key, source: 'subtask-assessment', sourceId: a.id,
          title: a.stages[idx2].text, color,
          subjectId: a.subjectId,
          subjectName: subj?.name || '',
          subjectIcon: subj?.icon || '📚',
          parentTitle: a.title,
          subtasks: [],
          status: 'pending', allocatedMs: 0, elapsedMs: 0, extraMs: 0, pomodoroCycles: 0
        });
      }
    } else if (key.startsWith('st:c:')) {
      const parts = key.split(':');
      const found = findContentAndSubject(parts[2]);
      const idx2 = Number(parts[3]);
      if (found && found.content.subtasks[idx2]) {
        tasks.push({
          id: key, source: 'subtask-content', sourceId: found.content.id,
          title: found.content.subtasks[idx2].text, color,
          subjectId: found.subject.id,
          subjectName: found.subject.name,
          subjectIcon: found.subject.icon,
          parentTitle: found.content.title,
          subtasks: [],
          status: 'pending', allocatedMs: 0, elapsedMs: 0, extraMs: 0, pomodoroCycles: 0
        });
      }
    } else if (key.startsWith('custom:')) {
      const c = s.customTasks.find(x => x.id === key.slice(7));
      if (c) {
        tasks.push({
          id: key, source: 'custom', sourceId: c.id,
          title: c.title, color,
          subjectId: null, subjectName: '', subjectIcon: '✏️',
          parentTitle: null,
          subtasks: [],
          status: 'pending', allocatedMs: 0, elapsedMs: 0, extraMs: 0, pomodoroCycles: 0
        });
      }
    }
  });

  if (tasks.length === 0) { showToast('لا يوجد مهام صالحة', 'danger'); return; }

  const startMin = timeToMinutes(s.startTime);
  let endMin = timeToMinutes(s.endTime);
  if (endMin <= startMin) endMin += 24 * 60;
  const totalMs = (endMin - startMin) * 60 * 1000;

  if (s.mode === 'pomodoro') {
    const totalCycles = state.pomodoro.cycles;
    const perTask = Math.floor(totalCycles / tasks.length);
    const remainder = totalCycles % tasks.length;
    tasks.forEach((t, i) => {
      t.pomodoroCycles = perTask + (i < remainder ? 1 : 0);
      t.allocatedMs = t.pomodoroCycles * state.pomodoro.work * 60 * 1000;
    });
  } else {
    const perTaskMs = totalMs / tasks.length;
    tasks.forEach(t => t.allocatedMs = perTaskMs);
  }

  let primarySubjectId = null;
  const firstTask = tasks[0];
  if (firstTask && firstTask.subjectId) primarySubjectId = firstTask.subjectId;

  s.tasks = tasks;
  s.status = 'focus';
  s.currentTaskIndex = 0;
  s.tasks[0].status = 'active';
  s.startedAt = Date.now();
  s.totalAllocatedMs = totalMs;
  s.subjectId = primarySubjectId;
  s.focusState = {
    isRunning: true,
    lastTick: Date.now(),
    sessionElapsedMs: 0,
    isOnBreak: false,
    breakRemainingMs: 0,
    breakType: null,
    pomodoro: s.mode === 'pomodoro' ? {
      phase: 'work', phaseElapsedMs: 0, phaseRunStartedAt: Date.now(), completedCyclesForTask: 0
    } : null
  };

  saveState();
  openFocusOverlay();
  startSessionTick();
}

/* ================= Focus overlay ================= */
function openFocusOverlay() {
  document.getElementById('focusOverlay').classList.add('open');
  document.body.style.overflow = 'hidden';
  updateFocusUI();
}
function closeFocusOverlay() {
  document.getElementById('focusOverlay').classList.remove('open');
  document.body.style.overflow = '';
  stopSessionTick();
  const badge = document.getElementById('focusElapsedBadge');
  if (badge) badge.innerHTML = '⏱️ 00:00 فعلي';
}

function updateFocusUI() {
  const s = state.currentSession;
  if (!s || s.status !== 'focus') return;
  const task = s.tasks[s.currentTaskIndex];
  if (!task) return;
  const fs = s.focusState;

  document.getElementById('focusSessionTime').innerHTML = `⏱️ ${s.startTime} — ${s.endTime}`;
  document.getElementById('focusTaskProgressMini').textContent = `مهمة ${s.currentTaskIndex + 1} من ${s.tasks.length}`;

  const elapsedSec = Math.round(fs.sessionElapsedMs / 1000);
  document.getElementById('focusElapsedBadge').innerHTML = `⏱️ ${formatDuration(elapsedSec)} فعلي`;

  const badge = document.getElementById('focusTaskBadge');
  badge.textContent = `مهمة ${s.currentTaskIndex + 1}`;
  badge.style.background = task.color;

  const timer = document.getElementById('focusTimer');
  timer.style.color = task.color;
  timer.style.textShadow = `0 0 40px ${hexToRgba(task.color, .3)}`;

  let display = '00:00';
  if (s.mode === 'normal') {
    display = formatDuration(elapsedSec);
  } else if (s.mode === 'countdown') {
    display = formatDuration(Math.max(0, (task.allocatedMs + task.extraMs - task.elapsedMs) / 1000));
  } else if (s.mode === 'pomodoro') {
    const workMs = state.pomodoro.work * 60 * 1000;
    if (fs.pomodoro.phase === 'work') {
      display = formatDuration(Math.max(0, (workMs - fs.pomodoro.phaseElapsedMs) / 1000));
    } else {
      const breakMs = fs.pomodoro.phase === 'short-break' ? state.pomodoro.shortBreak * 60 * 1000 : state.pomodoro.longBreak * 60 * 1000;
      display = formatDuration(Math.max(0, (breakMs - fs.pomodoro.phaseElapsedMs) / 1000));
    }
  }
  timer.textContent = display;

  const goalBox = document.getElementById('focusGoalBox');
  goalBox.style.borderColor = task.color;

  const subjectChipHTML = task.subjectName
    ? `<div class="focus-subject-chip">${task.subjectIcon || '📚'} ${escapeHtml(task.subjectName)}</div>`
    : '';

  const parentLineHTML = task.parentTitle
    ? `<div class="focus-parent-line">من: <span class="arrow">↳</span> ${escapeHtml(task.parentTitle)}</div>`
    : '';

  let subText = '';
  if (s.mode === 'pomodoro') {
    subText = `🍅 دورة ${Math.min(fs.pomodoro.completedCyclesForTask + 1, task.pomodoroCycles)} من ${task.pomodoroCycles}`;
    if (fs.pomodoro.phase === 'short-break') subText = '☕ استراحة قصيرة';
    if (fs.pomodoro.phase === 'long-break') subText = '🌿 استراحة طويلة';
  } else if (s.mode === 'countdown') {
    subText = `⏳ متبقي ${formatDurationText(Math.max(0, (task.allocatedMs + task.extraMs - task.elapsedMs) / 1000))}`;
  } else {
    subText = `⏱️ ${formatDurationText(task.elapsedMs / 1000)} على هذه المهمة`;
  }

  goalBox.innerHTML = `
    <div class="focus-goal-label">الهدف الحالي</div>
    ${subjectChipHTML}
    <div class="focus-goal-text" id="focusGoalText">${escapeHtml(task.title)}</div>
    <div class="focus-goal-sub" id="focusGoalSub">${subText}</div>
    ${parentLineHTML}
    <div class="focus-goal-subtasks" id="focusGoalSubtasks"></div>
  `;

  const subEl = document.getElementById('focusGoalSubtasks');
  if (task.subtasks.length > 0) {
    subEl.innerHTML = task.subtasks.map((st, i) => `
      <span class="focus-subtask ${st.done ? 'done' : ''}" data-subtask-idx="${i}">${st.done ? '✓' : '○'} ${escapeHtml(st.text)}</span>
    `).join('');
    subEl.querySelectorAll('[data-subtask-idx]').forEach(el => {
      el.addEventListener('click', () => {
        const idx = Number(el.dataset.subtaskIdx);
        task.subtasks[idx].done = !task.subtasks[idx].done;
        saveState(); updateFocusUI();
      });
    });
  } else {
    subEl.innerHTML = '';
  }

  const segs = document.getElementById('focusProgressSegments');
  const totalAlloc = s.tasks.reduce((sum, t) => sum + t.allocatedMs + t.extraMs, 0);
  segs.innerHTML = s.tasks.map((t, i) => {
    const weight = ((t.allocatedMs + t.extraMs) / totalAlloc) * 100;
    let cls = 'pending';
    if (t.status === 'done') cls = 'done';
    else if (i === s.currentTaskIndex) cls = 'current';
    return `<div class="focus-progress-segment ${cls}" style="width:${weight}%;background:${t.color}"></div>`;
  }).join('');
  const pct = Math.min(100, (fs.sessionElapsedMs / totalAlloc) * 100);
  document.getElementById('focusProgressPct').textContent = Math.round(pct) + '%';

  const pauseBtn = document.getElementById('focusBtnPause');
  if (fs.isRunning) {
    pauseBtn.classList.remove('resume'); pauseBtn.classList.add('pause');
    pauseBtn.textContent = '⏸ إيقاف مؤقت';
  } else {
    pauseBtn.classList.remove('pause'); pauseBtn.classList.add('resume');
    pauseBtn.textContent = '▶ استئناف';
  }
}

function startSessionTick() {
  stopSessionTick();
  sessionTickInterval = setInterval(sessionTick, 250);
}
function stopSessionTick() {
  if (sessionTickInterval) { clearInterval(sessionTickInterval); sessionTickInterval = null; }
}

function sessionTick() {
  const s = state.currentSession;
  if (!s || s.status !== 'focus') { stopSessionTick(); return; }
  const fs = s.focusState;
  if (!fs) return;
  const now = Date.now();
  const delta = now - fs.lastTick;
  fs.lastTick = now;

  if (!fs.isRunning || fs.isOnBreak) return;

  fs.sessionElapsedMs += delta;
  const task = s.tasks[s.currentTaskIndex];
  if (!task) return;
  task.elapsedMs += delta;

  if (s.mode === 'pomodoro' && fs.pomodoro && fs.pomodoro.phase === 'work') {
    fs.pomodoro.phaseElapsedMs += delta;
    const workMs = state.pomodoro.work * 60 * 1000;
    if (fs.pomodoro.phaseElapsedMs >= workMs) {
      fs.pomodoro.completedCyclesForTask++;
      if (fs.pomodoro.completedCyclesForTask >= task.pomodoroCycles) {
        fs.isRunning = false;
        updateFocusUI(); saveState();
        showAskFinish();
        return;
      } else {
        startBreakInternal(fs.pomodoro.completedCyclesForTask);
        return;
      }
    }
  }

  if (s.mode === 'countdown') {
    if (task.elapsedMs >= task.allocatedMs + task.extraMs) {
      fs.isRunning = false;
      updateFocusUI(); saveState();
      showAskFinish();
      return;
    }
  }

  updateFocusUI();
}

function startBreakInternal(cycleNum) {
  const s = state.currentSession;
  const fs = s.focusState;
  const pomo = state.pomodoro;
  const isLongBreak = cycleNum > 0 && cycleNum % pomo.cycles === 0;
  const breakMs = (isLongBreak ? pomo.longBreak : pomo.shortBreak) * 60 * 1000;
  fs.isOnBreak = true;
  fs.breakType = isLongBreak ? 'long' : 'short';
  fs.breakRemainingMs = breakMs;
  fs.pomodoro.phase = isLongBreak ? 'long-break' : 'short-break';
  fs.pomodoro.phaseElapsedMs = 0;
  showBreakOverlay(isLongBreak ? '🌿 راحة طويلة' : '☕ راحة قصيرة', breakMs);
  saveState();
}

function showBreakOverlay(title, breakMs) {
  document.getElementById('breakOverlay').classList.add('open');
  document.getElementById('breakTitle').textContent = title;
  document.getElementById('breakIcon').textContent = title.includes('طويلة') ? '🌿' : '☕';
  document.getElementById('breakTimer').textContent = formatDuration(breakMs / 1000);
  startBreakTick();
}
function startBreakTick() {
  stopBreakTick();
  window._breakInterval = setInterval(() => {
    const s = state.currentSession;
    if (!s || !s.focusState || !s.focusState.isOnBreak) { stopBreakTick(); return; }
    const fs = s.focusState;
    const now = Date.now();
    const delta = now - (fs.lastBreakTick || now);
    fs.lastBreakTick = now;
    fs.breakRemainingMs -= delta;
    if (fs.breakRemainingMs <= 0) { endBreakInternal(true); return; }
    document.getElementById('breakTimer').textContent = formatDuration(fs.breakRemainingMs / 1000);
  }, 250);
}
function stopBreakTick() {
  if (window._breakInterval) { clearInterval(window._breakInterval); window._breakInterval = null; }
}

function endBreakInternal(natural) {
  const s = state.currentSession;
  if (!s || !s.focusState) return;
  const fs = s.focusState;
  fs.isOnBreak = false;
  fs.breakRemainingMs = 0;
  fs.breakType = null;
  if (fs.pomodoro) { fs.pomodoro.phase = 'work'; fs.pomodoro.phaseElapsedMs = 0; }
  fs.isRunning = true;
  fs.lastTick = Date.now();
  stopBreakTick();
  document.getElementById('breakOverlay').classList.remove('open');
  saveState();

  const task = s.tasks[s.currentTaskIndex];
  if (task && (task.status === 'done' || task.status === 'skipped')) {
    advanceToNextTask();
  } else {
    updateFocusUI();
    startSessionTick();
  }

  if (natural) showToast('☕ انتهت الاستراحة', 'info');
}

function showAskFinish() {
  const s = state.currentSession;
  const task = s.tasks[s.currentTaskIndex];
  const modal = document.getElementById('askFinishModal');
  const content = document.getElementById('askFinishContent');
  content.innerHTML = `
    <div class="ask-modal-icon">⏰</div>
    <h3>انتهى الوقت المخصص للمهمة</h3>
    <p>هل أنهيت <b>«${escapeHtml(task.title)}»</b>؟</p>
    <div class="ask-actions">
      <button class="ask-btn yes" id="askYes">✓ نعم، أنهيتها</button>
      <button class="ask-btn no" id="askNo">⏱️ لا، وقت إضافي</button>
    </div>
  `;
  modal.classList.add('open');
  document.getElementById('askYes').addEventListener('click', () => {
    task.status = 'done';
    task.subtasks.forEach(st => st.done = true);
    modal.classList.remove('open');
    saveState();
    moveToNextTaskOrEnd();
  });
  document.getElementById('askNo').addEventListener('click', () => showAddTimeForm());
}

function showAddTimeForm() {
  const content = document.getElementById('askFinishContent');
  content.innerHTML = `
    <div class="ask-modal-icon">⏱️</div>
    <h3>كم دقيقة إضافية؟</h3>
    <p>سيُضاف الوقت لهذه المهمة دون تغيير الوقت الإجمالي للجلسة.</p>
    <div class="add-time-form">
      <input type="number" id="addTimeInput" value="5" min="1" max="60" />
      <button id="addTimeBtn">إضافة</button>
    </div>
    <div class="add-time-suggestions">
      <button class="add-time-chip" data-min="5">5 د</button>
      <button class="add-time-chip" data-min="10">10 د</button>
      <button class="add-time-chip" data-min="15">15 د</button>
      <button class="add-time-chip" data-min="20">20 د</button>
      <button class="add-time-chip" data-min="30">30 د</button>
    </div>
  `;
  const inp = document.getElementById('addTimeInput');
  content.querySelectorAll('.add-time-chip').forEach(chip => {
    chip.addEventListener('click', () => { inp.value = chip.dataset.min; });
  });
  document.getElementById('addTimeBtn').addEventListener('click', () => {
    const mins = Math.max(1, parseInt(inp.value) || 5);
    addExtraTimeToTask(mins);
  });
}

function addExtraTimeToTask(mins) {
  const s = state.currentSession;
  const task = s.tasks[s.currentTaskIndex];
  const fs = s.focusState;
  if (s.mode === 'pomodoro') {
    task.pomodoroCycles += Math.max(1, Math.ceil(mins / state.pomodoro.work));
    task.extraMs += mins * 60 * 1000;
    fs.pomodoro.phase = 'work';
    fs.pomodoro.phaseElapsedMs = 0;
  } else {
    task.extraMs += mins * 60 * 1000;
  }
  fs.isRunning = true;
  fs.lastTick = Date.now();
  document.getElementById('askFinishModal').classList.remove('open');
  updateFocusUI();
  saveState();
  startSessionTick();
  showToast(`⏱️ تمت إضافة ${mins} دقيقة`, 'success');
}

function moveToNextTaskOrEnd() {
  const s = state.currentSession;
  const remaining = s.tasks.filter((t, i) => i > s.currentTaskIndex && t.status !== 'done' && t.status !== 'skipped');
  if (remaining.length > 0) {
    const fs = s.focusState;
    fs.isOnBreak = true;
    fs.breakType = 'quick';
    fs.breakRemainingMs = 5 * 60 * 1000;
    fs.lastBreakTick = Date.now();
    showBreakOverlay('☕ استراحة قصيرة', 5 * 60 * 1000);
    saveState();
  } else {
    endSession();
  }
}

function advanceToNextTask() {
  const s = state.currentSession;
  const fs = s.focusState;
  let nextIdx = -1;
  for (let i = s.currentTaskIndex + 1; i < s.tasks.length; i++) {
    if (s.tasks[i].status === 'pending' || s.tasks[i].status === 'active') { nextIdx = i; break; }
  }
  if (nextIdx === -1) { endSession(); return; }
  s.currentTaskIndex = nextIdx;
  s.tasks[nextIdx].status = 'active';
  fs.isRunning = true;
  fs.lastTick = Date.now();
  if (s.mode === 'pomodoro') {
    fs.pomodoro = { phase: 'work', phaseElapsedMs: 0, phaseRunStartedAt: Date.now(), completedCyclesForTask: 0 };
  }
  saveState();
  updateFocusUI();
  startSessionTick();
}

function skipCurrentTask() {
  const s = state.currentSession;
  const task = s.tasks[s.currentTaskIndex];
  task.status = 'skipped';
  moveToNextTaskOrEnd();
}

function endSession() {
  const s = state.currentSession;
  if (!s) return;
  s.status = 'ended';
  s.endedAt = Date.now();
  const totalSeconds = Math.round((s.focusState?.sessionElapsedMs || 0) / 1000);
  const doneTasks = s.tasks.filter(t => t.status === 'done').length;
  closeFocusOverlay();
  document.getElementById('breakOverlay').classList.remove('open');
  stopBreakTick();

  const content = document.getElementById('sessionEndContent');
  content.innerHTML = `
    <div class="session-end-title">🎉 انتهت الجلسة</div>
    <div class="session-end-sub">عمل رائع! ماذا تريد أن تفعل؟</div>
    <div class="session-summary">
      <div class="session-summary-grid">
        <div class="session-summary-stat"><span class="lbl">المدة الفعلية</span><span class="val green">${formatDuration(totalSeconds)}</span></div>
        <div class="session-summary-stat"><span class="lbl">المهام</span><span class="val blue">${doneTasks}/${s.tasks.length}</span></div>
        <div class="session-summary-stat"><span class="lbl">الوضع</span><span class="val purple">${s.mode === 'pomodoro' ? 'بومودورو' : (s.mode === 'countdown' ? 'عد تنازلي' : 'عادي')}</span></div>
      </div>
      <div class="session-end-tasks">
        ${s.tasks.map(t => `
          <span class="session-end-task-chip ${t.status !== 'done' ? 'pending' : ''}">
            ${t.status === 'done' ? '✓' : (t.status === 'skipped' ? '⏭' : '○')} ${escapeHtml(t.title)}
          </span>
        `).join('')}
      </div>
    </div>
    <div class="session-end-actions">
      <button class="session-end-btn extend" id="endExtend">➕ تمديد 15 د</button>
      <button class="session-end-btn discard" id="endDiscard">🗑️ تجاهل</button>
      <button class="session-end-btn save" id="endSave">💾 حفظ في السجل</button>
    </div>
  `;
  document.getElementById('sessionEndModal').classList.add('open');

  document.getElementById('endSave').addEventListener('click', () => {
    saveSessionToLog(totalSeconds);
    document.getElementById('sessionEndModal').classList.remove('open');
    state.currentSession = null;
    state.view = 'history';
    saveState(); syncViewButtons(); render();
    showToast('💾 تم حفظ الجلسة', 'success');
  });
  document.getElementById('endDiscard').addEventListener('click', () => {
    if (!confirm('تجاهل بدون حفظ؟')) return;
    document.getElementById('sessionEndModal').classList.remove('open');
    state.currentSession = null;
    state.view = 'subjects';
    saveState(); syncViewButtons(); render();
    showToast('تم التجاهل', 'info');
  });
  document.getElementById('endExtend').addEventListener('click', () => {
    const lastTask = s.tasks[s.tasks.length - 1];
    if (lastTask) {
      lastTask.extraMs += 15 * 60 * 1000;
      lastTask.status = 'active';
    }
    s.status = 'focus';
    s.currentTaskIndex = s.tasks.length - 1;
    s.focusState.isRunning = true;
    s.focusState.lastTick = Date.now();
    document.getElementById('sessionEndModal').classList.remove('open');
    saveState();
    openFocusOverlay();
    startSessionTick();
    showToast('⏱️ تمت إضافة 15 دقيقة', 'success');
  });
}

function saveSessionToLog(totalSeconds) {
  const s = state.currentSession;
  state.studySessions.unshift({
    id: uid('ss'),
    subjectId: s.subjectId,
    mode: s.mode,
    startTime: s.startTime,
    endTime: s.endTime,
    actualSeconds: totalSeconds,
    startedAt: s.startedAt,
    endedAt: s.endedAt || Date.now(),
    tasks: s.tasks.map(t => ({ title: t.title, status: t.status, elapsedMs: t.elapsedMs, color: t.color })),
    completedTasks: s.tasks.filter(t => t.status === 'done').length,
    totalTasks: s.tasks.length
  });
  saveState();
}

/* Focus buttons listeners */
document.getElementById('focusExit').addEventListener('click', () => {
  if (!confirm('إغلاق وضع التركيز؟ الجلسة ستظل معلقة ويمكن استئنافها.')) return;
  closeFocusOverlay();
  state.view = 'subjects';
  saveState(); syncViewButtons(); render();
  showToast('ℹ️ الجلسة معلقة — استأنفها من زر +', 'info');
});
document.getElementById('focusBtnDone').addEventListener('click', () => {
  const s = state.currentSession;
  if (!s) return;
  const task = s.tasks[s.currentTaskIndex];
  task.status = 'done';
  task.subtasks.forEach(st => st.done = true);
  saveState();
  moveToNextTaskOrEnd();
});
document.getElementById('focusBtnPause').addEventListener('click', () => {
  const s = state.currentSession;
  if (!s) return;
  s.focusState.isRunning = !s.focusState.isRunning;
  s.focusState.lastTick = Date.now();
  updateFocusUI();
  saveState();
  if (s.focusState.isRunning) startSessionTick();
  else stopSessionTick();
});
document.getElementById('focusBtnSkip').addEventListener('click', () => {
  if (!confirm('تخطي المهمة؟')) return;
  skipCurrentTask();
});
document.getElementById('breakSkipBtn').addEventListener('click', () => { endBreakInternal(false); });
document.getElementById('breakEndSessionBtn').addEventListener('click', () => {
  endBreakInternal(false);
  setTimeout(() => endSession(), 200);
});