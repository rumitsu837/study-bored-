/* =========================================================
   عناصر واجهة عامة: Toast + Modal
   ========================================================= */
function showToast(msg, type = 'success') {
  const wrap = document.getElementById('toastWrap');
  const t = document.createElement('div');
  t.className = 'toast ' + type;
  t.textContent = msg;
  wrap.appendChild(t);
  setTimeout(() => t.remove(), 2600);
}

const overlay = document.getElementById('modalOverlay');
function openModal(html) { overlay.innerHTML = `<div class="modal">${html}</div>`; overlay.classList.add('open'); }
function closeModal() { overlay.classList.remove('open'); setTimeout(() => { overlay.innerHTML = ''; }, 250); }
overlay.addEventListener('click', (e) => { if (e.target === overlay) closeModal(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });