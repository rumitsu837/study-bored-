/* =========================================================
   التقويم
   ========================================================= */
let calCursor = new Date();

function renderCalendar() {
  main.innerHTML = '';
  const head = document.createElement('div');
  head.className = 'page-head';
  head.innerHTML = `<div><h1>📅 التقويم</h1><span class="hint">مواعيد التسليم</span></div>`;
  main.appendChild(head);

  const wrap = document.createElement('div');
  wrap.className = 'calendar-wrap';
  const y = calCursor.getFullYear(), m = calCursor.getMonth();
  const firstDay = new Date(y, m, 1);
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  const startWeekday = firstDay.getDay();
  wrap.innerHTML = `
    <div class="cal-header">
      <button class="cal-nav" id="calPrev">›</button>
      <div class="cal-month">${AR_MONTHS[m]} ${y}</div>
      <button class="cal-nav" id="calNext">‹</button>
      <button class="cal-today-btn" id="calToday">اليوم</button>
    </div>
    <div class="cal-weekdays">${AR_DAYS_SHORT.map(d => `<div>${d}</div>`).join('')}</div>
    <div class="cal-grid" id="calGrid"></div>
  `;
  main.appendChild(wrap);
  wrap.querySelector('#calPrev').addEventListener('click', () => { calCursor = new Date(y, m - 1, 1); renderCalendar(); });
  wrap.querySelector('#calNext').addEventListener('click', () => { calCursor = new Date(y, m + 1, 1); renderCalendar(); });
  wrap.querySelector('#calToday').addEventListener('click', () => { calCursor = new Date(); renderCalendar(); });
  const grid = wrap.querySelector('#calGrid');
  const prevMonthDays = new Date(y, m, 0).getDate();
  for (let i = startWeekday - 1; i >= 0; i--) grid.appendChild(makeCalDay(prevMonthDays - i, new Date(y, m - 1, prevMonthDays - i), true));
  for (let d = 1; d <= daysInMonth; d++) grid.appendChild(makeCalDay(d, new Date(y, m, d), false));
  const total = grid.children.length;
  const rem = (7 - (total % 7)) % 7;
  for (let d = 1; d <= rem; d++) grid.appendChild(makeCalDay(d, new Date(y, m + 1, d), true));
}
function makeCalDay(dayNum, dateObj, otherMonth) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  const iso = `${y}-${m}-${d}`;
  const todayStr = todayISO();
  const el = document.createElement('div');
  el.className = 'cal-day';
  if (otherMonth) el.classList.add('other-month');
  if (iso === todayStr) el.classList.add('today');
  if (iso < todayStr) el.classList.add('past');
  const dayAssessments = state.assessments.filter(a => a.deadline === iso);
  const chipsHtml = dayAssessments.slice(0, 3).map(a => {
    const p = assessmentProgress(a);
    const subj = getSubject(a.subjectId);
    const color = subj?.color || '#2563eb';
    const doneCls = p.complete ? ' done' : '';
    const style = p.complete ? '' : `style="background:${hexToRgba(color, .15)};color:${color};border-left-color:${color}"`;
    return `<div class="cal-chip${doneCls}" ${style} data-chip="${a.id}">${a.icon || '📌'} ${escapeHtml(a.title)}</div>`;
  }).join('');
  el.innerHTML = `<div class="cal-day-num">${dayNum}</div><div class="cal-chips">${chipsHtml}</div>`;
  el.querySelectorAll('[data-chip]').forEach(chip => {
    chip.addEventListener('click', (e) => {
      e.stopPropagation();
      const a = state.assessments.find(x => x.id === chip.dataset.chip);
      if (!a) return;
      state.view = 'subject'; state.currentSubjectId = a.subjectId; state.subjectTab = 'assessments';
      openCards.add(a.id); saveState(); syncViewButtons(); render();
    });
  });
  return el;
}