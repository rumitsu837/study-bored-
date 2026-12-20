/* =========================================================
   تبويب محتوى المقرر + المودال + ملفات المحتوى
   ========================================================= */
function renderContentTab(subject) {
  const wrap = document.createElement('div');
  const head = document.createElement('div');
  head.style.cssText = 'display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;flex-wrap:wrap;gap:10px;';
  head.innerHTML = `
    <div>
      <div style="font-size:15px;font-weight:800;">محتويات المقرر</div>
      <div style="font-size:12px;color:var(--muted);font-weight:600;">المحاضرات، الدروس، السلايدات</div>
    </div>
    <button class="add-btn" id="addContentInline" style="background:var(--purple);border-color:var(--purple);">+ إضافة محتوى</button>
  `;
  wrap.appendChild(head);
  head.querySelector('#addContentInline').addEventListener('click', () => openContentModal(null, subject.id));

  if (!subject.content || subject.content.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'empty';
    empty.innerHTML = `<div class="empty-icon">📚</div><h3>لا يوجد محتوى بعد</h3><p>أضف المحاضرات والدروس والسلايدات.</p>`;
    wrap.appendChild(empty);
    main.appendChild(wrap);
    return;
  }

  const list = document.createElement('div');
  list.className = 'content-list';
  subject.content.slice().sort((a, b) => {
    if (!a.date && !b.date) return 0;
    if (!a.date) return 1;
    if (!b.date) return -1;
    return a.date.localeCompare(b.date);
  }).forEach(c => list.appendChild(makeContentItem(c, subject)));
  wrap.appendChild(list);
  main.appendChild(wrap);
}

function makeContentItem(c, subject) {
  const type = CONTENT_TYPES[c.type] || CONTENT_TYPES.other;
  const el = document.createElement('div');
  el.className = 'content-item' + (c.done ? ' done' : '');
  const subtasksDone = c.subtasks.filter(s => s.done).length;
  const subtasksTotal = c.subtasks.length;

  el.innerHTML = `
    <div class="content-main">
      <div class="content-check" data-check="${c.id}">✓</div>
      <div class="content-info">
        <div class="content-title">${escapeHtml(c.title)}</div>
        <div class="content-meta">
          <span class="type-badge">${type.icon} ${type.name}</span>
          ${c.date ? `<span class="date-badge">📅 ${formatDateShort(c.date)}</span>` : ''}
          ${c.files && c.files.length > 0 ? `<span class="files-badge">📎 ${c.files.length} ملف</span>` : ''}
          ${subtasksTotal > 0 ? `<span>✓ ${subtasksDone}/${subtasksTotal}</span>` : ''}
        </div>
      </div>
      <div class="content-actions">
        <button data-add-files="${c.id}" title="إرفاق ملفات">📎</button>
        <button data-edit="${c.id}" title="تعديل">✎</button>
        <button class="danger" data-delete="${c.id}">×</button>
      </div>
    </div>
    ${subtasksTotal > 0 ? `
      <div class="subtasks">
        ${c.subtasks.map(st => `
          <div class="subtask ${st.done ? 'done' : ''}" data-subtask="${st.id}">
            <div class="subtask-box">✓</div>
            <div class="subtask-text">${escapeHtml(st.text)}</div>
          </div>
        `).join('')}
      </div>
    ` : ''}
    ${c.files && c.files.length > 0 ? `
      <div class="content-files">
        ${c.files.map((f, idx) => `
          <div class="file-item">
            <span class="file-icon">${getFileIcon(f.name)}</span>
            <div class="file-info">
              <div class="file-name">${escapeHtml(f.name)}</div>
              ${f.size ? `<div class="file-meta">${formatBytes(f.size)}</div>` : ''}
            </div>
            <div class="file-actions">
              <button data-open-file="${c.id}|${idx}">فتح</button>
              <button data-remove-file="${c.id}|${idx}">×</button>
            </div>
          </div>
        `).join('')}
      </div>
    ` : ''}
  `;

  el.querySelector('[data-check]').addEventListener('click', (e) => { e.stopPropagation(); c.done = !c.done; saveState(); render(); });
  el.querySelector('[data-add-files]').addEventListener('click', (e) => { e.stopPropagation(); pickContentFiles(c); });
  el.querySelector('[data-edit]').addEventListener('click', (e) => { e.stopPropagation(); openContentModal(c.id, subject.id); });
  el.querySelector('[data-delete]').addEventListener('click', (e) => {
    e.stopPropagation();
    if (!confirm(`حذف «${c.title}»؟`)) return;
    subject.content = subject.content.filter(x => x.id !== c.id);
    state.assessments.forEach(a => {
      if (Array.isArray(a.linkedContentIds)) a.linkedContentIds = a.linkedContentIds.filter(id => id !== c.id);
    });
    saveState(); render();
  });
  el.querySelectorAll('[data-subtask]').forEach(stEl => {
    stEl.addEventListener('click', (e) => {
      e.stopPropagation();
      const st = c.subtasks.find(x => x.id === stEl.dataset.subtask);
      if (st) { st.done = !st.done; saveState(); render(); }
    });
  });
  el.querySelectorAll('[data-open-file]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const [cid, idxStr] = btn.dataset.openFile.split('|');
      openContentFile(c, Number(idxStr));
    });
  });
  el.querySelectorAll('[data-remove-file]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const [cid, idxStr] = btn.dataset.removeFile.split('|');
      if (!confirm('إزالة الملف؟')) return;
      c.files.splice(Number(idxStr), 1);
      saveState(); render();
    });
  });
  return el;
}

async function pickContentFiles(content) {
  if (!content.files) content.files = [];
  if (FILE_API_SUPPORTED) {
    try {
      const handles = await window.showOpenFilePicker({ multiple: true });
      const newFiles = [];
      for (const h of handles) {
        const f = await h.getFile();
        newFiles.push({ name: f.name, size: f.size, type: f.type || '', lastModified: f.lastModified || Date.now(), addedAt: Date.now() });
        fileHandles.set('file_' + content.id + '_' + (content.files.length + newFiles.length - 1), h);
      }
      content.files.push(...newFiles);
      saveState(); render();
      showToast(`📎 تم إرفاق ${newFiles.length} ملف`, 'success');
    } catch (e) { if (e.name !== 'AbortError') console.warn(e); }
  } else {
    const input = document.createElement('input');
    input.type = 'file'; input.multiple = true;
    input.addEventListener('change', () => {
      const files = Array.from(input.files || []);
      files.forEach(f => content.files.push({ name: f.name, size: f.size, type: f.type || '', lastModified: f.lastModified || Date.now(), addedAt: Date.now() }));
      saveState(); render();
      if (files.length > 0) showToast(`📎 تم إرفاق ${files.length} ملف`, 'success');
    });
    input.click();
  }
}

async function openContentFile(content, idx) {
  const f = content.files[idx];
  if (!f) return;
  const handle = fileHandles.get('file_' + content.id + '_' + idx);
  if (handle) {
    try {
      const file = await handle.getFile();
      const url = URL.createObjectURL(file);
      window.open(url, '_blank');
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      return;
    } catch (e) { console.warn(e); }
  }
  showToast('ℹ️ أعد اختيار الملف من الجهاز لفتحه', 'info');
  const input = document.createElement('input');
  input.type = 'file';
  input.addEventListener('change', () => {
    const file = input.files[0]; if (!file) return;
    const url = URL.createObjectURL(file);
    window.open(url, '_blank');
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  });
  input.click();
}

function openContentModal(contentId = null, subjectId = null) {
  const subject = getSubject(subjectId || state.currentSubjectId);
  if (!subject) { alert('اختر مادة'); return; }
  const isEdit = contentId !== null;
  const content = isEdit ? (subject.content || []).find(c => c.id === contentId) : null;

  let selectedType = content?.type || 'lecture';
  let selectedTemplate = content?.template || 'scientific';
  let subtasks = content?.subtasks ? content.subtasks.map(s => ({ ...s })) : SUBTASK_TEMPLATES.scientific.subtasks.map(t => ({ id: uid('st'), text: t, done: false }));
  let pickedFiles = content?.files ? [...content.files] : [];

  const typesHTML = Object.entries(CONTENT_TYPES).map(([key, t]) => `
    <button class="type-option ${selectedType === key ? 'active' : ''}" data-type="${key}">
      <span class="to-icon">${t.icon}</span><span>${t.name}</span>
    </button>
  `).join('');
  const templatesHTML = Object.entries(SUBTASK_TEMPLATES).map(([key, t]) => `
    <button class="subtask-template-btn ${selectedTemplate === key ? 'active' : ''}" data-tmpl="${key}">
      <span class="tt-icon">${t.icon}</span><span>${t.name}</span>
    </button>
  `).join('');

  const html = `
    <div class="modal-header">
      <h3><span class="modal-icon">${isEdit ? '✎' : '📚'}</span>${isEdit ? 'تعديل المحتوى' : 'إضافة محتوى'}</h3>
      <button class="icon-btn" id="m-close" style="width:34px;height:34px;font-size:14px;">✕</button>
    </div>
    <div class="modal-body">
      <label class="field-label">المادة</label>
      <select class="field-input" id="m-subject" disabled>
        <option>${subject.icon} ${escapeHtml(subject.name)}</option>
      </select>

      <label class="field-label">نوع المحتوى</label>
      <div class="type-selector" id="m-types">${typesHTML}</div>

      <label class="field-label">عنوان المحتوى</label>
      <input class="field-input" id="m-title" value="${isEdit ? escapeHtml(content.title) : ''}" placeholder="مثال: المحاضرة 1" />

      <label class="field-label">التاريخ (اختياري)</label>
      <input type="date" class="field-input" id="m-date" value="${content?.date || ''}" />

      <label class="field-label">📎 الملفات المرفقة</label>
      <div class="files-list" id="m-files-list"></div>
      <button class="file-pick-btn" id="m-pick-files">📎 إضافة ملفات من الجهاز</button>

      <label class="field-label" style="margin-top:18px;">✓ المهام الفرعية</label>
      <div class="subtask-template-selector" id="m-subtask-templates">${templatesHTML}</div>
      <div id="m-subtasks-list" style="margin-top:12px;"></div>
      <button class="stage-add" id="m-add-subtask">+ إضافة مهمة</button>

      <label class="field-label">ملاحظات</label>
      <textarea class="field-input" id="m-notes">${isEdit ? escapeHtml(content.notes || '') : ''}</textarea>
    </div>
    <div class="modal-footer">
      <button class="btn-mini" id="m-cancel">إلغاء</button>
      <button class="btn-mini primary" id="m-save">${isEdit ? 'حفظ' : 'إضافة'}</button>
    </div>
  `;
  openModal(html);

  function renderFilesList() {
    const list = document.getElementById('m-files-list');
    if (pickedFiles.length === 0) {
      list.innerHTML = '<div style="font-size:12.5px;color:var(--muted);padding:8px 0;">لا يوجد ملفات</div>';
      return;
    }
    list.innerHTML = pickedFiles.map((f, i) => `
      <div class="file-item">
        <span class="file-icon">${getFileIcon(f.name)}</span>
        <div class="file-info">
          <div class="file-name">${escapeHtml(f.name)}</div>
          ${f.size ? `<div class="file-meta">${formatBytes(f.size)}</div>` : ''}
        </div>
        <button class="btn-mini danger" data-remove="${i}" style="padding:5px 10px;font-size:11px;">×</button>
      </div>
    `).join('');
    list.querySelectorAll('[data-remove]').forEach(b => {
      b.addEventListener('click', () => { pickedFiles.splice(Number(b.dataset.remove), 1); renderFilesList(); });
    });
  }
  renderFilesList();

  function renderSubtasks() {
    const el = document.getElementById('m-subtasks-list');
    if (subtasks.length === 0) { el.innerHTML = '<div style="padding:6px 0;color:var(--muted);font-size:13px;">لا توجد مهام</div>'; return; }
    el.innerHTML = subtasks.map((s, i) => `
      <div class="stage-row">
        <input type="text" value="${escapeHtml(s.text)}" data-st-i="${i}" placeholder="اسم المهمة" />
        <button data-rm-st="${i}">✕</button>
      </div>
    `).join('');
    el.querySelectorAll('[data-st-i]').forEach(inp => {
      inp.addEventListener('input', () => { subtasks[Number(inp.dataset.stI)].text = inp.value; });
    });
    el.querySelectorAll('[data-rm-st]').forEach(b => {
      b.addEventListener('click', () => { subtasks.splice(Number(b.dataset.rmSt), 1); renderSubtasks(); });
    });
  }
  renderSubtasks();

  document.getElementById('m-pick-files').addEventListener('click', async () => {
    if (FILE_API_SUPPORTED) {
      try {
        const handles = await window.showOpenFilePicker({ multiple: true });
        for (const h of handles) {
          const f = await h.getFile();
          pickedFiles.push({ name: f.name, size: f.size, type: f.type || '', lastModified: f.lastModified || Date.now(), addedAt: Date.now() });
        }
        renderFilesList();
      } catch (e) { if (e.name !== 'AbortError') console.warn(e); }
    } else {
      const input = document.createElement('input');
      input.type = 'file'; input.multiple = true;
      input.addEventListener('change', () => {
        Array.from(input.files || []).forEach(f => pickedFiles.push({ name: f.name, size: f.size, type: f.type || '', lastModified: f.lastModified || Date.now(), addedAt: Date.now() }));
        renderFilesList();
      });
      input.click();
    }
  });

  document.getElementById('m-add-subtask').addEventListener('click', () => {
    subtasks.push({ id: uid('st'), text: '', done: false });
    renderSubtasks();
  });

  document.getElementById('m-subtask-templates').querySelectorAll('[data-tmpl]').forEach(btn => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.tmpl;
      document.getElementById('m-subtask-templates').querySelectorAll('[data-tmpl]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      selectedTemplate = key;
      const tpl = SUBTASK_TEMPLATES[key];
      if (tpl.subtasks.length > 0) {
        if (subtasks.length > 0 && !confirm('استبدال المهام الحالية بمهام القالب؟')) return;
        subtasks = tpl.subtasks.map(t => ({ id: uid('st'), text: t, done: false }));
        renderSubtasks();
      }
    });
  });

  document.getElementById('m-types').querySelectorAll('[data-type]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.getElementById('m-types').querySelectorAll('.type-option').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      selectedType = btn.dataset.type;
    });
  });

  document.getElementById('m-close').addEventListener('click', closeModal);
  document.getElementById('m-cancel').addEventListener('click', closeModal);

  document.getElementById('m-save').addEventListener('click', () => {
    const title = document.getElementById('m-title').value.trim();
    if (!title) { alert('أدخل العنوان'); return; }
    const date = document.getElementById('m-date').value || null;
    const notes = document.getElementById('m-notes').value.trim();
    const cleanSubtasks = subtasks.map(s => ({ id: s.id, text: s.text.trim(), done: !!s.done })).filter(s => s.text.length > 0);

    if (isEdit) {
      content.title = title; content.type = selectedType; content.date = date;
      content.notes = notes; content.template = selectedTemplate; content.files = pickedFiles;
      const oldSubs = content.subtasks || [];
      content.subtasks = cleanSubtasks.map(st => {
        const old = oldSubs.find(o => o.text === st.text);
        return old ? { ...st, done: old.done } : st;
      });
    } else {
      subject.content.push({
        id: uid('c'), title, type: selectedType, date,
        done: false, template: selectedTemplate,
        files: pickedFiles, subtasks: cleanSubtasks, notes
      });
    }
    saveState(); closeModal(); render();
    showToast(isEdit ? 'تم الحفظ ✓' : 'تمت الإضافة ✓', 'success');
  });
}