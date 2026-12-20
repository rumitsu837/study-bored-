/* =========================================================
   القائمة الجانبية
   ========================================================= */
const drawer = document.getElementById('drawer');
const drawerBackdrop = document.getElementById('drawerBackdrop');
const drawerBody = document.getElementById('drawerBody');

function openDrawer() { drawer.classList.add('open'); drawerBackdrop.classList.add('open'); }
function closeDrawer() { drawer.classList.remove('open'); drawerBackdrop.classList.remove('open'); }
document.getElementById('drawerToggle').addEventListener('click', openDrawer);
document.getElementById('drawerClose').addEventListener('click', closeDrawer);
drawerBackdrop.addEventListener('click', closeDrawer);

function renderDrawer() {
  let html = `<div class="drawer-section-title">المواد</div>`;
  html += `
    <div class="subject-item ${state.view === 'subjects' ? 'active' : ''}" data-nav="subjects">
      <div class="subject-icon all">✦</div>
      <div class="subject-info"><div class="subject-name">جميع المواد</div><div class="subject-count">${state.subjects.length} مادة · ${state.assessments.length} تقييم</div></div>
    </div>
  `;
  state.subjects.forEach(s => {
    const count = state.assessments.filter(a => a.subjectId === s.id).length;
    const contentCount = (s.content || []).length;
    const isActive = state.view === 'subject' && state.currentSubjectId === s.id;
    html += `
      <div class="subject-item ${isActive ? 'active' : ''}" data-nav="subject" data-subject-id="${s.id}">
        <div class="subject-icon" style="background:${s.color}">${s.icon}</div>
        <div class="subject-info"><div class="subject-name">${escapeHtml(s.name)}</div><div class="subject-count">${count} تقييم · ${contentCount} محتوى</div></div>
        <button class="subject-edit" data-edit-subject="${s.id}">✎</button>
      </div>
    `;
  });
  drawerBody.innerHTML = html;
  drawerBody.querySelectorAll('[data-nav]').forEach(item => {
    item.addEventListener('click', (e) => {
      if (e.target.closest('[data-edit-subject]')) return;
      const nav = item.dataset.nav;
      if (nav === 'subjects') { state.view = 'subjects'; state.currentSubjectId = null; }
      else { state.view = 'subject'; state.currentSubjectId = item.dataset.subjectId; state.subjectTab = 'assessments'; }
      saveState(); syncViewButtons(); renderDrawer(); render();
      closeDrawer();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });
  drawerBody.querySelectorAll('[data-edit-subject]').forEach(btn => {
    btn.addEventListener('click', (e) => { e.stopPropagation(); openSubjectModal(btn.dataset.editSubject); });
  });
}
document.getElementById('addSubject').addEventListener('click', () => openSubjectModal());