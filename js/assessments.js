/* =========================================================
   التقييمات + مودال التقييم + ملف البحث
   ========================================================= */
function renderAssessmentsTab(subject, stats) {
  const wrap = document.createElement('div');
  const head = document.createElement('div');
  head.style.cssText = 'display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;flex-wrap:wrap;gap:10px;';
  head.innerHTML = `
    <div>
      <div style="font-size:15px;font-weight:800;">التقييمات</div>
      <div style="font-size:12px;color:var(--muted);font-weight:600;">البحوث، الكويزات، الاختبارات</div>
    </div>
    <button class="add-btn" id="addAssessmentInline">+ إضافة تقييم</button>
  `;
  wrap.appendChild(head);
  head.querySelector('#addAssessmentInline').addEventListener('click', () => openAssessmentModal(null, subject.id));

  if (stats.assessments.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'empty';
    empty.innerHTML = `<div class="empty-icon">📭</div><h3>لا يوجد تقييمات</h3>`;
    wrap.appendChild(empty);
    main.appendChild(wrap);
    return;
  }

  const grid = document.createElement('div');
  grid.className = 'grid';
  stats.assessments.slice().sort((a, b) => {
    if (!a.deadline && !b.deadline) return 0;
    if (!a.deadline) return 1;
    if (!b.deadline) return -1;
    return a.deadline.localeCompare(b.deadline);
  }).forEach(a => grid.appendChild(makeAssessmentCard(a, subject)));
  wrap.appendChild(grid);
  main.appendChild(wrap);
}

function makeAssessmentCard(a, subject) {
  const p = assessmentProgress(a);
  const isOpen = openCards.has(a.id);
  const overdue = a.deadline && isPast(a.deadline) && !p.complete;
  const tpl = TEMPLATES[a.template] || TEMPLATES.custom;
  const hasFile = tpl.hasFile;

  const el = document.createElement('div');
  el.className = 'ach' + (p.complete ? ' done' : '') + (isOpen ? ' open' : '') + (overdue ? ' overdue' : '');

  let dateChip = a.deadline ? `<span class="chip date ${overdue ? 'overdue' : ''}">📅 ${formatDate(a.deadline)}</span>` : '';
  let scoreChip = a.maxScore != null ? `<span class="chip score">🎯 ${a.obtainedScore != null ? a.obtainedScore : '—'}/${a.maxScore}</span>` : '';
  let fileBadge = '';
  if (hasFile && a.researchFile?.content) fileBadge = `<span class="badge badge-file">📄 ${countWords(a.researchFile.content)} كلمة</span>`;
  let linkedBadge = '';
  if (Array.isArray(a.linkedContentIds) && a.linkedContentIds.length > 0) linkedBadge = `<span class="badge badge-linked">🔗 ${a.linkedContentIds.length}</span>`;
  let badge = p.complete ? `<span class="badge badge-done">✓ مكتمل</span>` : (overdue ? `<span class="badge badge-overdue">متأخر</span>` : `<span class="badge badge-progress">${Math.round(p.pct)}%</span>`);

  let linkedHTML = '';
  if (Array.isArray(a.linkedContentIds) && a.linkedContentIds.length > 0) {
    const linked = a.linkedContentIds.map(id => (subject.content || []).find(c => c.id === id)).filter(Boolean);
    if (linked.length > 0) {
      linkedHTML = `
        <div class="linked-content">
          <div class="linked-content-title">🔗 المحتوى المشمول</div>
          <div class="linked-content-chips">
            ${linked.map(c => {
              const t = CONTENT_TYPES[c.type] || CONTENT_TYPES.other;
              return `<span class="linked-chip ${c.done ? 'done' : ''}">${t.icon} ${escapeHtml(c.title)}</span>`;
            }).join('')}
          </div>
        </div>
      `;
    }
  }

  let researchHTML = '';
  if (hasFile) {
    const rf = a.researchFile;
    const hasContent = !!(rf && rf.content);
    const fileName = rf?.name || '';
    const wordCount = hasContent ? countWords(rf.content) : 0;
    const isLinked = !!(rf?.linked && fileHandles.has(a.id));
    let statusHTML = isLinked
      ? `<span class="status saved"><span class="dot"></span> مربوط — ${formatTime(rf.savedAt)}</span>`
      : (hasContent ? `<span class="status dirty"><span class="dot"></span> محفوظ</span>` : `<span class="status"><span class="dot"></span> لا يوجد محتوى</span>`);
    researchHTML = `
      <div class="research-panel">
        <div class="research-head">
          <div class="research-head-icon">📄</div>
          <div class="research-head-info">
            <div class="rp-label">${tpl.fileLabel || 'المادة العلمية'}</div>
            <div class="rp-name ${fileName ? '' : 'empty'}">${fileName ? escapeHtml(fileName) : 'لم يتم ربط ملف'}</div>
          </div>
        </div>
        <div class="research-actions">
          <button class="rp-btn primary" data-new-file="${a.id}">✨ إنشاء</button>
          <button class="rp-btn" data-open-file="${a.id}">📁 فتح</button>
          ${hasContent ? `<button class="rp-btn" data-save-file="${a.id}">💾 حفظ</button>` : ''}
          ${hasContent ? `<button class="rp-btn" data-download-file="${a.id}">⬇ نسخة</button>` : ''}
          ${isLinked ? `<button class="rp-btn" data-unlink-file="${a.id}">🔓 فك</button>` : ''}
        </div>
        <textarea class="research-textarea" data-research-content="${a.id}">${hasContent ? escapeHtml(rf.content) : ''}</textarea>
        <div class="research-foot"><span>${wordCount} كلمة</span>${statusHTML}</div>
      </div>
    `;
  }

  el.innerHTML = `
    <div class="ach-head" data-toggle="${a.id}">
      <div class="ach-icon">${a.icon || '📌'}</div>
      <div class="ach-info">
        <div class="ach-title">${escapeHtml(a.title)}</div>
        <div class="ach-desc">${dateChip}${scoreChip}</div>
      </div>
      <div class="ach-arrow">▼</div>
    </div>
    <div class="ach-bar"><div class="ach-bar-fill" style="width:${p.pct}%"></div></div>
    <div class="ach-meta">
      <span>${p.done} / ${p.total} مرحلة</span>
      <span style="display:flex;gap:6px;flex-wrap:wrap;">${fileBadge}${linkedBadge}${badge}</span>
    </div>
    <div class="ach-stages">
      <div class="stages-divider"></div>
      ${a.stages.length === 0 ? '<div style="padding:8px 11px;color:var(--muted);font-size:13px;">لا توجد مراحل</div>' :
        a.stages.map((s, i) => `<div class="stage ${s.done ? 'done' : ''}" data-i="${i}" data-id="${a.id}"><span class="stage-box">✓</span><span class="stage-text">${escapeHtml(s.text)}</span></div>`).join('')}
      ${linkedHTML}
      ${researchHTML}
      <div class="card-footer">
        <button class="btn-mini" data-edit="${a.id}">✎ تعديل</button>
        <button class="btn-mini danger" data-delete="${a.id}">× حذف</button>
      </div>
    </div>
  `;

  el.querySelector('[data-toggle]').addEventListener('click', () => {
    if (openCards.has(a.id)) openCards.delete(a.id); else openCards.add(a.id);
    el.classList.toggle('open');
  });
  el.querySelectorAll('.stage').forEach(st => {
    st.addEventListener('click', (e) => {
      e.stopPropagation();
      const i = Number(st.dataset.i);
      const wasComplete = a.stages.every(s => s.done);
      a.stages[i].done = !a.stages[i].done;
      saveState();
      if (!wasComplete && a.stages.every(s => s.done)) showToast('🏆 اكتمل!', 'success');
      render(); openCards.add(a.id);
    });
  });
  const contentEl = el.querySelector(`[data-research-content="${a.id}"]`);
  if (contentEl) {
    let t;
    contentEl.addEventListener('input', () => {
      if (!a.researchFile) a.researchFile = { name: '', content: '', savedAt: null, linked: false };
      a.researchFile.content = contentEl.value;
      clearTimeout(t);
      t = setTimeout(() => {
        saveState();
        const foot = contentEl.closest('.research-panel')?.querySelector('.research-foot');
        if (foot) {
          const wc = countWords(contentEl.value);
          const sp = foot.querySelector('span:first-child');
          if (sp) sp.textContent = `${wc} كلمة`;
        }
      }, 400);
    });
  }
  el.querySelectorAll('[data-new-file]').forEach(b => b.addEventListener('click', async (e) => { e.stopPropagation(); await createNewFile(a); }));
  el.querySelectorAll('[data-open-file]').forEach(b => b.addEventListener('click', async (e) => { e.stopPropagation(); await pickExistingFile(a); }));
  el.querySelectorAll('[data-save-file]').forEach(b => b.addEventListener('click', async (e) => {
    e.stopPropagation();
    if (contentEl) { if (!a.researchFile) a.researchFile = { name:'',content:'',savedAt:null,linked:false }; a.researchFile.content = contentEl.value; }
    await saveToFile(a);
  }));
  el.querySelectorAll('[data-download-file]').forEach(b => b.addEventListener('click', (e) => {
    e.stopPropagation();
    if (contentEl) { if (!a.researchFile) a.researchFile = { name:'',content:'',savedAt:null,linked:false }; a.researchFile.content = contentEl.value; }
    downloadCopy(a);
  }));
  el.querySelectorAll('[data-unlink-file]').forEach(b => b.addEventListener('click', async (e) => { e.stopPropagation(); await unlinkFile(a); }));
  el.querySelector('[data-edit]')?.addEventListener('click', (e) => { e.stopPropagation(); openAssessmentModal(a.id); });
  el.querySelector('[data-delete]')?.addEventListener('click', (e) => {
    e.stopPropagation();
    if (confirm(`حذف «${a.title}»؟`)) {
      state.assessments = state.assessments.filter(x => x.id !== a.id);
      fileHandles.delete(a.id);
      saveState(); render();
    }
  });
  return el;
}

async function ensureWritePermission(handle) {
  if (!handle.queryPermission) return true;
  const opts = { mode: 'readwrite' };
  if (await handle.queryPermission(opts) === 'granted') return true;
  if (await handle.requestPermission(opts) === 'granted') return true;
  return false;
}
async function pickExistingFile(a) {
  if (FILE_API_SUPPORTED) {
    try {
      const [handle] = await window.showOpenFilePicker({
        types: [{ description: 'نصية', accept: { 'text/*': ['.txt','.md','.html','.json','.csv'] } }],
        multiple: false
      });
      const file = await handle.getFile();
      const content = await file.text();
      a.researchFile = { name: file.name, content, lastModified: file.lastModified || Date.now(), savedAt: Date.now(), linked: true };
      fileHandles.set(a.id, handle);
      saveState(); render(); openCards.add(a.id);
      showToast('📁 تم الربط', 'success');
    } catch (e) { if (e.name !== 'AbortError') console.warn(e); }
  } else {
    const input = document.createElement('input');
    input.type = 'file'; input.accept = '.txt,.md,.html,.json,.csv,text/*';
    input.addEventListener('change', async () => {
      const file = input.files[0]; if (!file) return;
      const content = await file.text();
      a.researchFile = { name: file.name, content, lastModified: file.lastModified || Date.now(), savedAt: Date.now(), linked: true };
      saveState(); render(); openCards.add(a.id);
    });
    input.click();
  }
}
async function createNewFile(a) {
  const subject = getSubject(a.subjectId);
  const suggested = `${sanitizeFileName(a.title)} - ${sanitizeFileName(subject?.name || '')}.txt`;
  if (FILE_API_SUPPORTED) {
    try {
      const handle = await window.showSaveFilePicker({ suggestedName: suggested, types: [{ description: 'نصي', accept: { 'text/plain': ['.txt'] } }] });
      const w = await handle.createWritable();
      await w.write(a.researchFile?.content || ''); await w.close();
      a.researchFile = { name: handle.name, content: a.researchFile?.content || '', savedAt: Date.now(), linked: true };
      fileHandles.set(a.id, handle);
      saveState(); render(); openCards.add(a.id);
      showToast('✨ تم الإنشاء', 'success');
    } catch (e) { if (e.name !== 'AbortError') console.warn(e); }
  } else {
    const blob = new Blob([a.researchFile?.content || ''], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a'); link.href = url; link.download = suggested; link.click();
    URL.revokeObjectURL(url);
    a.researchFile = { name: suggested, content: a.researchFile?.content || '', savedAt: Date.now(), linked: false };
    saveState(); render(); openCards.add(a.id);
  }
}
async function saveToFile(a) {
  if (!a.researchFile) return createNewFile(a);
  const content = a.researchFile.content || '';
  const handle = fileHandles.get(a.id);
  if (handle && FILE_API_SUPPORTED) {
    try {
      const ok = await ensureWritePermission(handle);
      if (!ok) return;
      const w = await handle.createWritable(); await w.write(content); await w.close();
      a.researchFile.savedAt = Date.now();
      saveState(); render(); openCards.add(a.id);
      showToast('💾 تم الحفظ', 'success');
    } catch (e) { if (e.name !== 'AbortError') console.warn(e); }
  } else {
    const subject = getSubject(a.subjectId);
    const suggested = a.researchFile.name || `${sanitizeFileName(a.title)}.txt`;
    if (FILE_API_SUPPORTED) {
      try {
        const nh = await window.showSaveFilePicker({ suggestedName: suggested, types: [{ description: 'نصي', accept: { 'text/plain': ['.txt'] } }] });
        const w = await nh.createWritable(); await w.write(content); await w.close();
        a.researchFile.name = nh.name; a.researchFile.savedAt = Date.now(); a.researchFile.linked = true;
        fileHandles.set(a.id, nh);
        saveState(); render(); openCards.add(a.id);
      } catch (e) { if (e.name !== 'AbortError') console.warn(e); }
    } else {
      const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a'); link.href = url; link.download = suggested; link.click();
      URL.revokeObjectURL(url);
      a.researchFile.savedAt = Date.now(); saveState();
    }
  }
}
function downloadCopy(a) {
  const suggested = a.researchFile?.name || `${sanitizeFileName(a.title)}.txt`;
  const blob = new Blob([a.researchFile?.content || ''], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a'); link.href = url; link.download = suggested; link.click();
  URL.revokeObjectURL(url);
}
async function unlinkFile(a) {
  if (!confirm('فك الارتباط؟')) return;
  fileHandles.delete(a.id);
  if (a.researchFile) a.researchFile.linked = false;
  saveState(); render(); openCards.add(a.id);
}

let modalAssessmentState = null;

function openAssessmentModal(assessmentId = null, presetSubjectId = null) {
  const isEdit = assessmentId !== null;
  const a = isEdit ? state.assessments.find(x => x.id === assessmentId) : null;
  if (state.subjects.length === 0) { alert('أضف مادة أولاً'); return; }
  modalAssessmentState = {
    isEdit,
    id: a?.id || null,
    subjectId: a?.subjectId || presetSubjectId || state.subjects[0].id,
    template: a?.template || 'research',
    icon: a?.icon || TEMPLATES.research.icon,
    stages: a?.stages ? a.stages.map(s => ({ ...s })) : TEMPLATES.research.stages.map(t => ({ text: t, done: false })),
    notes: a?.notes || '',
    linkedContentIds: a?.linkedContentIds ? [...a.linkedContentIds] : []
  };
  renderAssessmentModal();
}

function renderAssessmentModal() {
  const ms = modalAssessmentState;
  const isEdit = ms.isEdit;
  const a = isEdit ? state.assessments.find(x => x.id === ms.id) : null;
  const tpl = TEMPLATES[ms.template] || TEMPLATES.custom;
  const canLinkContent = tpl.canLinkContent === true;
  const selectedSubject = getSubject(ms.subjectId);
  const contentItems = selectedSubject?.content || [];

  const templateButtons = Object.entries(TEMPLATES).map(([key, t]) => `
    <button class="template-btn ${ms.template === key ? 'active' : ''}" data-tmpl="${key}">
      <span class="t-icon">${t.icon}</span><span class="t-name">${t.name}</span>
    </button>
  `).join('');
  const subjectOptions = state.subjects.map(s => `<option value="${s.id}" ${s.id === ms.subjectId ? 'selected' : ''}>${s.icon} ${escapeHtml(s.name)}</option>`).join('');
  const stagesHTML = ms.stages.map((s, i) => `
    <div class="stage-row"><input type="text" value="${escapeHtml(s.text)}" data-stage-i="${i}" /><button data-remove-stage="${i}">✕</button></div>
  `).join('');
  const linkedContentHTML = contentItems.length === 0
    ? `<div style="padding:14px;text-align:center;font-size:12.5px;color:var(--muted);">لا يوجد محتوى مضاف لهذه المادة</div>`
    : contentItems.map(c => {
        const t = CONTENT_TYPES[c.type] || CONTENT_TYPES.other;
        const selected = ms.linkedContentIds.includes(c.id);
        return `<div class="content-link-item ${selected ? 'selected' : ''}" data-content-id="${c.id}"><div class="content-link-check">✓</div><div>${t.icon} ${escapeHtml(c.title)}</div></div>`;
      }).join('');

  const html = `
    <div class="modal-header">
      <h3><span class="modal-icon">${isEdit ? '✎' : '+'}</span>${isEdit ? 'تعديل التقييم' : 'إضافة تقييم'}</h3>
      <button class="icon-btn" id="m-close" style="width:34px;height:34px;font-size:14px;">✕</button>
    </div>
    <div class="modal-body">
      <label class="field-label">المادة</label>
      <select class="field-input" id="m-subject">${subjectOptions}</select>
      <label class="field-label">القالب</label>
      <div class="template-grid" id="m-templates">${templateButtons}</div>
      ${canLinkContent ? `<label class="field-label">🔗 المحتوى المشمول</label><div class="content-link-list" id="m-content-links">${linkedContentHTML}</div>` : ''}
      <label class="field-label">عنوان التقييم</label>
      <input class="field-input" id="m-title" value="${isEdit ? escapeHtml(a.title) : ''}" />
      <div class="field-row">
        <div><label class="field-label">الديدلاين</label><input type="date" class="field-input" id="m-deadline" value="${isEdit && a.deadline ? a.deadline : ''}" /></div>
        <div><label class="field-label">الدرجة القصوى</label><input type="number" class="field-input" id="m-maxscore" min="0" value="${isEdit && a.maxScore != null ? a.maxScore : ''}" /></div>
      </div>
      ${isEdit ? `<label class="field-label">الدرجة المحصّلة</label><input type="number" class="field-input" id="m-gotscore" min="0" value="${a.obtainedScore != null ? a.obtainedScore : ''}" />` : ''}
      <label class="field-label">المراحل</label>
      <div id="m-stages">${stagesHTML || '<div style="padding:6px 0;color:var(--muted);font-size:13px;">لا توجد مراحل</div>'}</div>
      <button class="stage-add" id="m-add-stage">+ إضافة مرحلة</button>
      <label class="field-label">ملاحظات</label>
      <textarea class="field-input" id="m-notes">${isEdit ? escapeHtml(a.notes || '') : ''}</textarea>
    </div>
    <div class="modal-footer">
      <button class="btn-mini" id="m-cancel">إلغاء</button>
      <button class="btn-mini primary" id="m-save">${isEdit ? 'حفظ' : 'إضافة'}</button>
    </div>
  `;
  openModal(html);

  document.getElementById('m-subject').addEventListener('change', (e) => {
    ms.subjectId = e.target.value; ms.linkedContentIds = []; renderAssessmentModal();
  });
  document.getElementById('m-templates').querySelectorAll('[data-tmpl]').forEach(b => {
    b.addEventListener('click', () => {
      ms.template = b.dataset.tmpl; ms.icon = TEMPLATES[ms.template].icon;
      if (!isEdit || confirm('تغيير القالب سيستبدل المراحل. متابعة؟')) {
        ms.stages = TEMPLATES[ms.template].stages.map(t => ({ text: t, done: false }));
      }
      renderAssessmentModal();
    });
  });
  const linksEl = document.getElementById('m-content-links');
  if (linksEl) linksEl.querySelectorAll('[data-content-id]').forEach(item => {
    item.addEventListener('click', () => {
      const cid = item.dataset.contentId;
      const idx = ms.linkedContentIds.indexOf(cid);
      if (idx >= 0) ms.linkedContentIds.splice(idx, 1); else ms.linkedContentIds.push(cid);
      item.classList.toggle('selected');
    });
  });
  const stagesEl = document.getElementById('m-stages');
  stagesEl.querySelectorAll('[data-stage-i]').forEach(inp => {
    inp.addEventListener('input', () => { ms.stages[Number(inp.dataset.stageI)].text = inp.value; });
  });
  stagesEl.querySelectorAll('[data-remove-stage]').forEach(b => {
    b.addEventListener('click', () => { ms.stages.splice(Number(b.dataset.removeStage), 1); renderAssessmentModal(); });
  });
  document.getElementById('m-add-stage').addEventListener('click', () => { ms.stages.push({ text: '', done: false }); renderAssessmentModal(); });
  document.getElementById('m-close').addEventListener('click', closeModal);
  document.getElementById('m-cancel').addEventListener('click', closeModal);
  document.getElementById('m-save').addEventListener('click', () => {
    const title = document.getElementById('m-title').value.trim();
    if (!title) { alert('أدخل العنوان'); return; }
    const subjectId = document.getElementById('m-subject').value;
    const deadline = document.getElementById('m-deadline').value || null;
    const maxScoreRaw = document.getElementById('m-maxscore').value;
    const maxScore = maxScoreRaw !== '' ? Number(maxScoreRaw) : null;
    let obtainedScore = null;
    if (isEdit) {
      const gotRaw = document.getElementById('m-gotscore')?.value;
      obtainedScore = gotRaw !== '' && gotRaw != null ? Number(gotRaw) : null;
    }
    const notes = document.getElementById('m-notes').value.trim();
    const cleanStages = ms.stages.map(s => ({ text: s.text.trim(), done: !!s.done })).filter(s => s.text.length > 0);

    if (isEdit) {
      const target = state.assessments.find(x => x.id === ms.id);
      target.subjectId = subjectId; target.title = title;
      target.template = ms.template; target.icon = ms.icon;
      target.deadline = deadline; target.maxScore = maxScore;
      target.obtainedScore = obtainedScore; target.notes = notes;
      target.linkedContentIds = [...ms.linkedContentIds];
      const oldStages = target.stages || [];
      target.stages = cleanStages.map((s, i) => {
        const old = oldStages[i];
        if (old && old.text === s.text) return { text: s.text, done: old.done };
        return { text: s.text, done: false };
      });
    } else {
      state.assessments.push({
        id: uid('a'), subjectId, title,
        template: ms.template, icon: ms.icon,
        deadline, maxScore, obtainedScore: null,
        stages: cleanStages, notes, researchFile: null,
        linkedContentIds: [...ms.linkedContentIds]
      });
    }
    saveState(); closeModal(); render();
    showToast(isEdit ? 'تم الحفظ ✓' : 'تمت الإضافة ✓', 'success');
  });
}