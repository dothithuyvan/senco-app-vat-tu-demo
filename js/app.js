/* Khởi động và gắn sự kiện chung. */
{
  const A = window.A; const ACT = A.ACT;
  ACT['close-modal'] = () => A.close();
  A.closeDrawer = () => { document.getElementById('drawer').hidden = true; document.body.classList.remove('locked'); };
  ACT['open-drawer'] = () => { const d = document.getElementById('drawer'); d.querySelector('.dbody').innerHTML = A.scriptHTML(); d.hidden = false; document.body.classList.add('locked'); };
  ACT['close-drawer'] = () => A.closeDrawer();
  ACT['menu'] = () => document.body.classList.toggle('nav-open');

  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-act]');
    if (a && !a.matches('select,input[type=number],input[type=date],input:not([type]),textarea') && a.tagName !== 'SELECT') {
      if (a.type === 'checkbox') { /* xử lý ở change */ } else { e.preventDefault(); const f = ACT[a.dataset.act]; if (f) f(a, e); return; }
    }
    const r = e.target.closest('tr[data-href]');
    if (r && !e.target.closest('a,button,input,select')) { A.go(r.dataset.href); return; }
    if (e.target.id === 'modal') A.close();
    if (e.target.id === 'drawer') A.closeDrawer();
    if (e.target.closest('.nav a') && window.innerWidth < 900) document.body.classList.remove('nav-open');
  });
  document.addEventListener('change', (e) => {
    const el = e.target;
    if (el.id === 'roleSel') { A.S.role = el.value; A.save(); A.UI.form = null; A.render(); A.toast('Đang ở vai trò ' + A.role().name, 'ok'); return; }
    const k = el.dataset.actChange || (el.type === 'checkbox' && el.dataset.act);
    if (k && ACT[k]) ACT[k](el, e);
  });
  document.addEventListener('input', (e) => {
    const el = e.target;
    if (el.dataset.filter || el.dataset.filterG) {
      const box = document.getElementById(el.dataset.filter || el.dataset.filterG); if (!box) return;
      const q = (box.parentElement.querySelector('[data-filter]') || {}).value || ''; const g = (box.parentElement.querySelector('[data-filter-g]') || {}).value || '';
      const ql = q.toLowerCase();
      box.querySelectorAll('tbody tr').forEach((tr) => { tr.hidden = !(tr.textContent.toLowerCase().includes(ql) && (!g || tr.dataset.g === g)); });
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { if (!document.getElementById('modal').hidden) A.close(); else if (!document.getElementById('drawer').hidden) A.closeDrawer(); }
    if (e.key === 'Enter' && e.target.closest('tr[data-href]') && e.target.tagName === 'TR') A.go(e.target.dataset.href);
    if (e.key === 'Enter' && (e.target.id === 'rqAdd' || e.target.id === 'rqAddQ')) { e.preventDefault(); ACT['rq-add'](); }
    if (e.key === 'Enter' && (e.target.id === 'kfAdd' || e.target.id === 'kfAddQ')) { e.preventDefault(); ACT['kf-add'](); }
  });
  window.addEventListener('hashchange', () => { A.render(); const m = document.getElementById('main'); if (m) m.scrollTop = 0; window.scrollTo(0, 0); });
  addEventListener('claude:export', (ev) => {
    const t = document.querySelector('#main table'); if (!t || !ev.detail || !ev.detail.setRows) return;
    const hs = Array.from(t.querySelectorAll('thead th')).map((h) => h.textContent.trim() || '·');
    ev.detail.setRows('#main table', Array.from(t.querySelectorAll('tbody tr')).map((tr) => { const o = {}; Array.from(tr.cells).forEach((c, i) => { o[hs[i] || 'Cột ' + (i + 1)] = c.textContent.trim(); }); return o; }));
  });

  A.load();
  A.render();
}
