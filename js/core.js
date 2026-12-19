/* Lõi: lưu trữ, định dạng, quyền, sổ luỹ kế, tồn kho, luồng duyệt và mô phỏng Base. */
(function (A) {
  const KEY = 'senco-vattu-demo-v1';
  A.load = function () {
    let s = null;
    try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { s = null; }
    if (!s || s.v !== 2) s = A.seed();
    A.S = s;
  };
  A.save = function () { try { localStorage.setItem(KEY, JSON.stringify(A.S)); } catch (e) { /* bộ nhớ bị chặn: vẫn chạy trong phiên */ } };
  A.reset = function () { try { localStorage.removeItem(KEY); } catch (e) {} A.S = A.seed(); A.save(); };

  // ===== định dạng
  const nf = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 });
  A.esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  A.n = (x) => (x == null || isNaN(x) ? '—' : nf.format(Math.round(x * 100) / 100));
  A.today = () => A.day(0);
  A.d = (s) => { if (!s) return '—'; const p = String(s).slice(0, 10).split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : A.esc(s); };
  A.now = () => { const d = new Date(); const p = (x) => String(x).padStart(2, '0'); return A.today() + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()); };
  A.canPrice = () => !!A.role().price;
  A.moneyRaw = (x) => (x == null || isNaN(x) ? '—' : nf.format(Math.round(x)));
  A.m = (x) => (A.canPrice() ? A.moneyRaw(x) : '<span class="hid" title="Vai trò này không xem giá">ẩn giá</span>');
  A.short = (x) => {
    if (!A.canPrice()) return '<span class="hid">ẩn giá</span>';
    const a = Math.abs(x);
    if (a >= 1e9) return nf.format(Math.round(x / 1e7) / 100) + ' tỷ';
    if (a >= 1e6) return nf.format(Math.round(x / 1e5) / 10) + ' tr';
    return nf.format(Math.round(x));
  };
  A.pct = (x) => (isNaN(x) || !isFinite(x) ? '—' : nf.format(Math.round(x * 10) / 10) + '%');
  A.next = (k) => {
    const pre = { DN: 'ĐNVT-', DG: 'DG-', PO: 'PO-', PN: 'PN-', PX: 'PX-', DC: 'DC-', KK: 'KK-', TL: 'TL-', ML: 'ML-', BR: 'BR-', QT: 'QT-', TT: 'TT-', MA: 'MA-', MS: 'MS-' }[k];
    A.S.seq[k] += 1;
    return pre + (k === 'BR' ? A.S.seq[k] : String(A.S.seq[k]).padStart(4, '0'));
  };
  A.tick = () => { A.S.t = (A.S.t || Date.now()) + 60000; return Math.max(A.S.t, Date.now()); };

  // ===== tra cứu
  A.role = () => A.ROLES.find((r) => r.id === A.S.role) || A.ROLES[0];
  A.roleById = (id) => A.ROLES.find((r) => r.id === id);
  A.mat = (c) => A.S.materials.find((m) => m.code === c);
  A.matName = (c) => { const m = A.mat(c); return m ? m.name : c; };
  A.proj = (id) => A.S.projects.find((p) => p.id === id);
  A.kho = (id) => A.S.kho.find((k) => k.id === id);
  A.ncc = (id) => A.S.ncc.find((k) => k.id === id);
  A.goi = (p, g) => { const pr = A.proj(p); return pr && pr.goi.find((x) => x.id === g); };
  A.goiLabel = (p, g) => { const x = A.goi(p, g); return x ? g + ' · ' + x.name : g; };
  A.inScope = (p) => { const r = A.role(); return r.projects === '*' || r.projects.includes(p); };
  A.khoScope = (k) => { const r = A.role(); return r.kho === '*' || r.kho.includes(k); };
  A.perm = (mod) => A.role().p[mod] || '-';
  A.can = (mod, need) => { const p = A.perm(mod); if (need === 'L') return p === 'L' || p === 'Q'; if (need === 'Q') return p === 'Q'; return p !== '-'; };
  A.isAdmin = () => A.S.role === 'qt';

  // ===== dự toán
  A.estObj = (p) => A.S.estimates.find((e) => e.proj === p);
  A.estVer = (p) => { const e = A.estObj(p); if (!e) return null; const live = e.versions.filter((v) => v.status === 'Đã khoá'); return live[live.length - 1] || null; };
  A.tongKL = (l) => Math.round(l.kl * (1 + (l.hh || 0) / 100) * 100) / 100;
  A.estLines = (p, g) => {
    const v = A.estVer(p); const out = [];
    if (v) v.lines.filter((l) => !g || l.goi === g).forEach((l) => out.push(Object.assign({ src: 'dt' }, l)));
    A.S.ps.filter((x) => x.proj === p && (!g || x.goi === g)).forEach((x) => out.push({ src: 'ps', goi: x.goi, code: x.code, kl: x.kl, hh: 0, price: x.price, ref: x.ref }));
    return out;
  };
  A.dtQty = (p, g, c) => A.estLines(p, g).filter((l) => l.code === c).reduce((s, l) => s + A.tongKL(l), 0);
  A.dtPrice = (p, g, c) => { const l = A.estLines(p, g).find((x) => x.code === c); return l ? l.price : (A.mat(c) || {}).price || 0; };
  A.inEst = (p, g, c) => A.estLines(p, g).some((l) => l.code === c);

  // ===== sổ luỹ kế: dự toán → đề nghị → đặt → nhập → xuất → còn lại
  const HOLD = ['Chờ duyệt', 'Chờ gửi Base'];
  A.ledger = (p, g, c, exceptId) => {
    const dt = A.dtQty(p, g, c);
    let duyet = 0, giu = 0, dat = 0, nhap = 0, xuat = 0;
    A.S.requests.forEach((r) => {
      if (r.proj !== p || r.goi !== g || r.id === exceptId) return;
      r.lines.forEach((l) => { if (l.code !== c) return; if (r.status === 'Đã duyệt') duyet += +l.qty; else if (HOLD.includes(r.status)) giu += +l.qty; });
    });
    A.S.pos.forEach((po) => {
      if (['Nháp', 'Huỷ', 'Từ chối'].includes(po.status)) return;
      po.lines.forEach((l, i) => {
        if (l.proj !== p || l.goi !== g || l.code !== c) return;
        dat += +l.qty;
        nhap += A.received(po.id, i);
      });
    });
    A.S.issues.forEach((x) => { if (x.proj === p && x.goi === g && x.status === 'Hoàn tất') x.lines.forEach((l) => { if (l.code === c) xuat += +l.qty; }); });
    return { dt, duyet, giu, conlai: dt - duyet - giu, dat, nhap, xuat, conXuat: dt - xuat };
  };
  A.received = (poId, i) => A.S.receipts.filter((r) => r.po === poId && r.status === 'Hoàn tất').reduce((s, r) => s + r.lines.filter((l) => l.poi === i).reduce((a, l) => a + +l.qty, 0), 0);

  // ===== kiểm tra từng dòng đề nghị và chọn luồng
  A.checkLine = (r, l) => {
    const c = A.S.cfg; const m = A.mat(l.code);
    if (!m) return { flag: 'err', msg: 'Mã chưa có trong danh mục' };
    if (m.reserve) return { flag: 'err', msg: 'Mã .99 là dự phòng, không đặt hàng' };
    if (!(+l.qty > 0)) return { flag: 'err', msg: 'Số lượng phải lớn hơn 0' };
    if (!A.inEst(r.proj, r.goi, l.code)) return { flag: 'ngoai', msg: 'Ngoài dự toán · cần căn cứ phát sinh', value: +l.qty * m.price, led: null };
    const led = A.ledger(r.proj, r.goi, l.code, r.id);
    const value = +l.qty * A.dtPrice(r.proj, r.goi, l.code);
    const over = led.duyet + led.giu + +l.qty - led.dt;
    if (over <= 0) return { flag: 'ok', msg: 'Trong dự toán', led, value, over: 0 };
    const p = led.dt > 0 ? (over / led.dt) * 100 : 100;
    if (p <= c.vuot) return { flag: 'vang', msg: 'Vượt ' + A.pct(p) + ' · trong ngưỡng ' + c.vuot + '%, cần lý do', led, value, over, p };
    return { flag: 'do', msg: 'Vượt ' + A.pct(p) + ' · quá ngưỡng ' + c.vuot + '%, đi luồng vượt dự toán', led, value, over, p };
  };
  A.analyze = (r) => {
    const rows = r.lines.map((l) => Object.assign({ l }, A.checkLine(r, l)));
    const value = rows.reduce((s, x) => s + (x.value || 0), 0);
    const has = (f) => rows.some((x) => x.flag === f);
    const errs = [];
    if (!r.proj || !r.goi) errs.push('Chưa chọn dự án và gói thầu');
    if (!r.lines.length) errs.push('Phiếu chưa có dòng nào');
    if (r.need && r.need < r.date) errs.push('Ngày cần phải từ ngày lập trở đi');
    rows.forEach((x) => {
      if (x.flag === 'err') errs.push(x.l.code + ': ' + x.msg);
      if (['vang', 'do'].includes(x.flag) && !String(x.l.reason || '').trim()) errs.push(x.l.code + ': cần ghi lý do vượt');
      if (x.flag === 'ngoai' && !String(x.l.reason || '').trim()) errs.push(x.l.code + ': cần ghi căn cứ phát sinh');
    });
    let type = 'Đề nghị vật tư';
    if (has('do') && has('ngoai')) type = 'Đề nghị vật tư vượt dự toán (kèm phát sinh)';
    else if (has('do')) type = 'Đề nghị vật tư vượt dự toán';
    else if (has('ngoai')) type = 'Đề nghị vật tư phát sinh';
    const big = value >= A.S.cfg.dnTGD;
    const steps = [r.byRole || 'cht', 'gdda'];
    if (big || has('vang') || has('do') || has('ngoai')) steps.push('pda');
    if (big || has('do')) steps.push('tgd');
    return { rows, value, type, steps, errs, big };
  };

  // ===== tồn kho: bình quân gia quyền tức thời theo từng kho
  A.stock = () => {
    const ev = [];
    const S = A.S;
    S.receipts.filter((r) => r.status === 'Hoàn tất').forEach((r) => r.lines.forEach((l) => ev.push({ d: r.date, t: r.t, k: r.kho, c: l.code, q: +l.qty, pr: +l.price, ref: r.id, kind: r.kind === 'Tồn đầu kỳ' ? 'Tồn đầu kỳ' : 'Nhập', who: r.giver || (r.po ? A.nccName(r.po) : '') })));
    S.issues.filter((r) => r.status === 'Hoàn tất').forEach((r) => r.lines.forEach((l) => ev.push({ d: r.date, t: r.t, k: r.kho, c: l.code, q: -l.qty, ref: r.id, kind: 'Xuất', who: r.recv })));
    S.transfers.forEach((r) => {
      if (r.out && ['Đang đi', 'Hoàn tất'].includes(r.status)) r.lines.forEach((l) => ev.push({ d: r.out, t: r.t, k: r.from, c: l.code, q: -l.qty, ref: r.id, kind: 'Chuyển đi', who: A.kho(r.to).name, tid: r.id }));
      if (r.in && r.status === 'Hoàn tất') r.lines.forEach((l) => ev.push({ d: r.in, t: r.t + 1, k: r.to, c: l.code, q: +l.qty, ref: r.id, kind: 'Nhận chuyển', who: A.kho(r.from).name, tin: r.id }));
    });
    S.counts.filter((r) => r.status === 'Hoàn tất').forEach((r) => r.lines.forEach((l) => { const dq = l.real - l.book; if (dq) ev.push({ d: r.date, t: r.t, k: r.kho, c: l.code, q: dq, ref: r.id, kind: 'Kiểm kê', who: l.reason }); }));
    S.disposals.filter((r) => r.status === 'Hoàn tất').forEach((r) => r.lines.forEach((l) => ev.push({ d: r.date, t: r.t, k: r.kho, c: l.code, q: -l.qty, ref: r.id, kind: r.kind, who: r.to || '' })));
    ev.sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : a.t - b.t));
    const bal = {}, card = {}, tcost = {};
    ev.forEach((e) => {
      const key = e.k + '|' + e.c;
      const b = bal[key] || (bal[key] = { k: e.k, c: e.c, q: 0, v: 0 });
      const avg = b.q > 0 ? b.v / b.q : (A.mat(e.c) || {}).price || 0;
      let price;
      if (e.q > 0) {
        price = e.pr != null ? e.pr : e.tin ? tcost[e.tin + e.c] : avg;
        b.q += e.q; b.v += e.q * price;
      } else {
        price = avg; b.q += e.q; b.v += e.q * avg;
        if (e.tid) tcost[e.tid + e.c] = avg;
        if (Math.abs(b.q) < 1e-9) { b.q = 0; b.v = 0; }
      }
      (card[key] || (card[key] = [])).push(Object.assign({}, e, { price, bq: b.q, bv: b.v }));
    });
    // hàng đang đi trên đường
    const transit = {};
    S.transfers.filter((r) => r.status === 'Đang đi').forEach((r) => r.lines.forEach((l) => { const key = r.to + '|' + l.code; transit[key] = (transit[key] || 0) + +l.qty; }));
    return { bal, card, transit };
  };
  A.onHand = (st, k, c) => { const b = st.bal[k + '|' + c]; return b ? b.q : 0; };
  A.avg = (st, k, c) => { const b = st.bal[k + '|' + c]; return b && b.q > 0 ? b.v / b.q : (A.mat(c) || {}).price || 0; };
  A.nccName = (poId) => { const po = A.S.pos.find((p) => p.id === poId); return po ? A.ncc(po.ncc).name : ''; };

  // ===== nhật ký
  A.log = (act, obj, before, after) => { A.S.audit.unshift({ at: A.now(), who: A.role().person + ' · ' + A.role().name, act, obj, before: before == null ? '' : String(before), after: after == null ? '' : String(after) }); };

  // ===== mô phỏng Base Request và Workflow
  A.KIND = {
    dn: { app: 'Request', name: 'Đề nghị vật tư' }, dt: { app: 'Request', name: 'Duyệt dự toán vật tư' }, dc: { app: 'Workflow', name: 'Điều chỉnh dự toán' },
    gia: { app: 'Request', name: 'Duyệt giá mua' }, po: { app: 'Request', name: 'Duyệt đơn hàng' }, dck: { app: 'Request', name: 'Điều chuyển liên dự án' },
    tl: { app: 'Request', name: 'Hoàn trả, thanh lý' }, kk: { app: 'Request', name: 'Duyệt chênh lệch kiểm kê' }, mm: { app: 'Request', name: 'Mượn máy' },
    ma: { app: 'Workflow', name: 'Cấp mã vật tư mới' }, tt: { app: 'Request', name: 'Đề nghị thanh toán' }, qt: { app: 'Request', name: 'Quyết toán vật tư thầu phụ' }
  };
  A.findObj = (kind, ref) => {
    const S = A.S;
    if (kind === 'dn') return S.requests.find((x) => x.id === ref);
    if (kind === 'gia') return S.priceApprovals.find((x) => x.id === ref);
    if (kind === 'po') return S.pos.find((x) => x.id === ref);
    if (kind === 'dck') return S.transfers.find((x) => x.id === ref);
    if (kind === 'tl') return S.disposals.find((x) => x.id === ref);
    if (kind === 'kk') return S.counts.find((x) => x.id === ref);
    if (kind === 'mm') return S.loans.find((x) => x.id === ref);
    if (kind === 'ma') return S.newCodes.find((x) => x.id === ref);
    if (kind === 'tt') return S.payments.find((x) => x.id === ref);
    if (kind === 'qt') return S.settlements.find((x) => x.id === ref);
    if (kind === 'dt' || kind === 'dc') { const [p, v] = ref.split(':'); const e = A.estObj(p); return e && e.versions.find((x) => String(x.v) === v); }
    return null;
  };
  A.payload = (kind, ref, obj, extra) => Object.assign({ event: 'request.create', source: 'senco-vattu-app', type: A.KIND[kind].name, ref, created_by: A.role().person, created_at: A.now(), link: 'app-vat-tu/#' + kind + '/' + ref }, extra || {});

  A.submit = (kind, ref, title, steps, extra) => {
    const obj = A.findObj(kind, ref); const S = A.S;
    const pl = A.payload(kind, ref, obj, extra);
    if (S.cfg.baseFail) {
      if (obj) obj.status = kind === 'dt' || kind === 'dc' ? 'Chờ gửi Base' : 'Chờ gửi Base';
      if (obj) obj.pend = { kind, title, steps, extra };
      S.queue.unshift({ id: 'Q-' + Date.now(), ref, kind, tries: 1, last: A.now(), err: 'HTTP 503 · Base Request không phản hồi', next: 'sau 1 phút', title, steps, extra });
      S.sync.unshift({ at: A.now(), dir: 'App → Base ' + A.KIND[kind].app, how: 'POST', ref, ok: false, msg: 'HTTP 503 · đưa vào hàng chờ gửi lại' });
      A.log('Trình duyệt', ref, 'Nháp', 'Chờ gửi Base');
      return null;
    }
    const id = A.next('BR');
    const me = A.role();
    const st = steps.map((r, i) => ({ role: r, who: i === 0 ? me.person : '', status: i === 0 ? (A.KIND[kind].app === 'Workflow' ? 'Đề xuất' : 'Đã lập') : i === 1 ? 'Chờ duyệt' : 'Chưa tới', at: i === 0 ? A.now() : '', note: '' }));
    S.base.unshift({ id, app: A.KIND[kind].app, kind, ref, title, date: A.today(), steps: st, status: 'Chờ duyệt', t: A.tick(), payload: pl });
    if (obj) { const before = obj.status; obj.status = 'Chờ duyệt'; obj.base = id; delete obj.pend; A.log('Trình duyệt', ref, before, 'Chờ duyệt · ' + id); }
    S.sync.unshift({ at: A.now(), dir: 'App → Base ' + A.KIND[kind].app, how: 'POST', ref, ok: true, msg: 'Tạo phiếu ' + id });
    return id;
  };
  A.retry = (qid) => {
    const S = A.S; const q = S.queue.find((x) => x.id === qid); if (!q) return false;
    if (S.cfg.baseFail) { q.tries += 1; q.last = A.now(); q.next = 'sau ' + (S.cfg.retry[Math.min(q.tries - 1, 5)]) + ' phút'; S.sync.unshift({ at: A.now(), dir: 'App → Base', how: 'POST', ref: q.ref, ok: false, msg: 'HTTP 503 · thử lại lần ' + q.tries + (q.tries >= 6 ? ' · đã báo quản trị app' : '') }); return false; }
    S.queue = S.queue.filter((x) => x.id !== qid);
    const obj = A.findObj(q.kind, q.ref);
    let steps = q.steps, title = q.title;
    if (!steps && q.kind === 'dn' && obj) { const an = A.analyze(obj); steps = an.steps; title = an.type + ' · ' + obj.id; }
    A.submit(q.kind, q.ref, title || A.KIND[q.kind].name + ' · ' + q.ref, steps || ['cht', 'gdda'], q.extra);
    return true;
  };

  A.APPLY = {}; // các view đăng ký hàm ghi sổ khi webhook "đã duyệt" về
  A.act = (brId, action, note) => {
    const S = A.S; const b = S.base.find((x) => x.id === brId); if (!b) return;
    const i = b.steps.findIndex((s) => s.status === 'Chờ duyệt'); if (i < 0) return;
    const me = A.role(); const s = b.steps[i];
    s.who = me.person; s.at = A.now(); s.note = note || '';
    const obj = A.findObj(b.kind, b.ref);
    const hook = (st, msg) => {
      S.sync.unshift({ at: A.now(), dir: 'Base ' + b.app + ' → App', how: 'WEBHOOK', ref: b.ref, ok: true, msg });
      b.hook = { event: 'request.' + st, id: b.id, ref: b.ref, status: st, by: me.person, note: note || '', at: A.now() };
    };
    if (action === 'approve') {
      s.status = 'Đã duyệt';
      if (i + 1 < b.steps.length) { b.steps[i + 1].status = 'Chờ duyệt'; return; }
      b.status = 'Đã duyệt';
      hook('approved', 'Đã duyệt · app ghi sổ');
      if (obj) { const before = obj.status; if (A.APPLY[b.kind]) A.APPLY[b.kind](obj, b); else obj.status = 'Đã duyệt'; A.log('Nhận kết quả duyệt', b.ref, before, obj.status); }
    } else if (action === 'return') {
      s.status = 'Trả lại'; b.status = 'Trả lại';
      hook('returned', 'Trả lại · app mở phiếu cho sửa');
      if (obj) { const before = obj.status; obj.status = 'Trả lại'; obj.rev = (obj.rev || 0) + 1; obj.retNote = note || ''; A.log('Nhận kết quả duyệt', b.ref, before, 'Trả lại'); if (b.kind === 'dt' || b.kind === 'dc') obj.status = 'Nháp'; }
    } else {
      s.status = 'Từ chối'; b.status = 'Từ chối';
      hook('rejected', 'Từ chối · app nhả phần giữ dự toán');
      if (obj) { const before = obj.status; obj.status = 'Từ chối'; obj.retNote = note || ''; A.log('Nhận kết quả duyệt', b.ref, before, 'Từ chối'); }
    }
  };
  A.pendingFor = (roleId) => A.S.base.filter((b) => b.status === 'Chờ duyệt' && (b.steps.find((s) => s.status === 'Chờ duyệt') || {}).role === roleId);

  // ===== giao diện chung
  A.STATUS_TONE = {
    'Nháp': 'gray', 'Chờ duyệt': 'amber', 'Chờ gửi Base': 'orange', 'Đã duyệt': 'green', 'Trả lại': 'violet', 'Từ chối': 'red', 'Huỷ': 'gray',
    'Đã khoá': 'green', 'Hết hiệu lực': 'gray', 'Đang đi': 'blue', 'Hoàn tất': 'green', 'Đã gửi NCC': 'blue', 'Giao một phần': 'amber', 'Hoàn thành': 'green',
    'Đang mượn': 'blue', 'Đã trả': 'green', 'Chờ xuất': 'amber', 'Quá hạn': 'red', 'Đã thanh toán': 'green', 'Đã xuất MISA': 'green', 'Chờ xuất MISA': 'amber',
    'Đang dùng': 'green', 'Ngừng dùng': 'gray', 'Chưa tới': 'gray', 'Đã lập': 'blue', 'Đề xuất': 'blue', 'Khớp': 'green', 'Lệch tiền': 'red', 'Lệch số lượng': 'amber', 'Chưa có hoá đơn': 'gray'
  };
  A.badge = (s, tone) => '<span class="bd bd-' + (tone || A.STATUS_TONE[s] || 'gray') + '">' + A.esc(s) + '</span>';
  A.flagBadge = (f) => ({ ok: '<span class="fl fl-ok">Trong dự toán</span>', vang: '<span class="fl fl-y">Vượt ≤ ' + A.S.cfg.vuot + '%</span>', do: '<span class="fl fl-r">Vượt > ' + A.S.cfg.vuot + '%</span>', ngoai: '<span class="fl fl-b">Ngoài dự toán</span>', err: '<span class="fl fl-r">Lỗi</span>' }[f] || '');

  A.toast = (msg, tone) => {
    const el = document.getElementById('toasts'); const t = document.createElement('div');
    t.className = 'toast ' + (tone || ''); t.textContent = msg; el.appendChild(t);
    setTimeout(() => t.classList.add('out'), 3200); setTimeout(() => t.remove(), 3700);
  };
  A.modal = (title, body, actions, wide) => {
    const m = document.getElementById('modal');
    m.innerHTML = '<div class="mbox' + (wide ? ' wide' : '') + '" role="dialog" aria-modal="true" aria-label="' + A.esc(title) + '"><div class="mhead"><h3>' + A.esc(title) + '</h3><button class="icon-btn" data-act="close-modal" aria-label="Đóng">✕</button></div><div class="mbody">' + body + '</div>' + (actions ? '<div class="mfoot">' + actions + '</div>' : '') + '</div>';
    m.hidden = false; document.body.classList.add('locked');
    const f = m.querySelector('input,select,textarea'); if (f) setTimeout(() => f.focus(), 30);
  };
  A.close = () => { const m = document.getElementById('modal'); m.hidden = true; m.innerHTML = ''; document.body.classList.remove('locked'); };
  A.copy = (text, label) => {
    const done = () => A.toast('Đã chép ' + (label || 'nội dung') + ', dán vào Excel là ra bảng', 'ok');
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, () => fallback());
    else fallback();
    function fallback() { const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); done(); } catch (e) { A.toast('Trình duyệt chặn chép, hãy chọn bảng và chép tay', 'warn'); } ta.remove(); }
  };
  A.opt = (val, label, sel) => '<option value="' + A.esc(val) + '"' + (String(val) === String(sel) ? ' selected' : '') + '>' + A.esc(label) + '</option>';
  A.empty = (msg) => '<div class="empty">' + A.esc(msg) + '</div>';
  A.matCell = (c) => '<div class="mc"><b>' + A.esc(c) + '</b><span>' + A.esc(A.matName(c)) + '</span></div>';
  A.uom = (c) => (A.mat(c) || {}).uom || '';
  A.needRole = (roleIds, what) => {
    const names = roleIds.map((id) => A.roleById(id).name).join(' hoặc ');
    return '<div class="hint">Vai trò ' + A.esc(A.role().name) + ' không ' + A.esc(what) + '. <button class="link" data-act="as-role" data-role="' + roleIds[0] + '">Chuyển sang ' + A.esc(names) + '</button></div>';
  };

  // ===== điều hướng
  A.V = {};
  A.NAV = [
    { sec: 'Làm việc', items: [['tong-quan', 'Việc của tôi', 'home'], ['base', 'Base Request (mô phỏng)', 'base']] },
    { sec: 'Dự toán', items: [['du-an', 'Dự án, gói thầu', 'proj', 'dt'], ['du-toan', 'Dự toán và sổ luỹ kế', 'est', 'dt'], ['danh-muc', 'Danh mục vật tư', 'list', 'dm']] },
    { sec: 'Mua hàng', items: [['de-nghi', 'Đề nghị vật tư', 'req', 'dn'], ['bao-gia', 'Báo giá, duyệt giá', 'quote', 'po'], ['don-hang', 'Đơn hàng', 'po', 'po'], ['hop-dong', 'Nhà cung cấp, hợp đồng khung', 'ncc', 'po']] },
    { sec: 'Kho', items: [['kho', 'Kho công trường', 'kho', 'kho'], ['quyet-toan', 'Quyết toán thầu phụ', 'qt', 'kho'], ['may-moc', 'Máy móc thiết bị', 'may', 'may']] },
    { sec: 'Kế toán', items: [['doi-chieu', 'Đối chiếu ba bên', 'match', 'po'], ['misa', 'Xuất file MISA', 'misa', 'misa']] },
    { sec: 'Hệ thống', items: [['dong-bo', 'Đồng bộ Base', 'sync'], ['nhat-ky', 'Nhật ký thay đổi', 'log'], ['quan-tri', 'Phân quyền, cài đặt', 'gear']] }
  ];
  A.navOK = (mod) => {
    if (!mod) return true;
    if (mod === 'misa') return ['ketoan', 'tgd', 'qt', 'pvt'].includes(A.S.role);
    return A.perm(mod) !== '-';
  };
  A.route = () => {
    let raw = (location.hash || '#tong-quan').slice(1); try { raw = decodeURIComponent(raw); } catch (e) {}
    const h = raw.split('/');
    return { view: h[0] || 'tong-quan', arg: h.slice(1).join('/') };
  };
  A.go = (h) => { let cur = location.hash.slice(1); try { cur = decodeURIComponent(cur); } catch (e) {} if (cur === h) A.render(); else location.hash = h; };

  A.render = () => {
    const r = A.route();
    const v = A.V[r.view] || A.V['tong-quan'];
    const main = document.getElementById('main');
    const ae = document.activeElement; let sig = null;
    if (ae && ae !== main && main.contains(ae) && ae.attributes) {
      sig = ae.tagName.toLowerCase() + Array.from(ae.attributes).filter((a) => /^(data-|id$|name$)/.test(a.name) || (a.name === 'value' && ae.type === 'radio')).map((a) => '[' + a.name + '="' + String(a.value).replace(/["\\]/g, '\\$&') + '"]').join('');
    }
    let item = null; A.NAV.forEach((s) => s.items.forEach((it) => { if (it[0] === r.view) item = it; }));
    const allowed = !item || A.navOK(item[3]);
    document.querySelectorAll('.nav a').forEach((a) => a.classList.toggle('on', a.dataset.v === r.view));
    A.renderNav();
    A.renderTop();
    try {
      main.innerHTML = allowed ? v(r.arg) : '<div class="page"><div class="card pad"><h2>Vai trò này không thấy màn hình này</h2><p class="mut">Theo bảng phân quyền, ' + A.esc(A.role().name) + ' không có quyền vào phân hệ này.</p></div></div>';
    } catch (e) {
      main.innerHTML = '<div class="page"><div class="card pad"><h2>Màn hình gặp lỗi</h2><p class="mut">' + A.esc(e.message) + '</p></div></div>';
      console.error(e);
    }
    if (sig && sig.includes('[')) { try { const n = main.querySelector(sig); if (n) n.focus(); } catch (e) {} }
    if (A.after) { const f = A.after; A.after = null; f(); }
  };
  A.renderTop = () => {
    const r = A.role();
    const sel = document.getElementById('roleSel');
    if (sel && !sel.dataset.ready) { sel.innerHTML = A.ROLES.map((x) => A.opt(x.id, x.name + ' · ' + x.person)).join(''); sel.dataset.ready = '1'; }
    if (sel) sel.value = r.id;
    const sc = document.getElementById('roleScope'); if (sc) sc.textContent = r.scope + (r.price ? '' : ' · không xem giá');
    const n = A.pendingFor(r.id).length;
    const bb = document.getElementById('baseBadge'); if (bb) { bb.textContent = n; bb.hidden = !n; }
    const fail = document.getElementById('failFlag'); if (fail) fail.hidden = !A.S.cfg.baseFail;
  };
  const ICON = {
    home: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z', base: 'M4 6h16v12H4z M4 10h16 M9 14h6', proj: 'M3 7h18v13H3z M8 7V4h8v3', est: 'M4 4h16v16H4z M4 9h16 M9 9v11',
    list: 'M8 6h12 M8 12h12 M8 18h12 M4 6h.01 M4 12h.01 M4 18h.01', req: 'M6 3h9l4 4v14H6z M14 3v5h5 M9 13h6 M9 17h6', quote: 'M4 5h16v14H4z M8 9h8 M8 13h5', po: 'M3 6h18l-2 9H6z M8 20h.01 M17 20h.01 M6 15 4 3',
    ncc: 'M3 21h18 M5 21V8l7-5 7 5v13 M9 21v-6h6v6', kho: 'M3 9l9-5 9 5v11H3z M7 20v-7h10v7', qt: 'M5 4h14v16H5z M9 9h6 M9 13h6 M9 17h3', may: 'M3 17h13l3-5h2v5 M3 17V9h9v8 M6 20a2 2 0 1 0 0-4 2 2 0 0 0 0 4 M17 20a2 2 0 1 0 0-4 2 2 0 0 0 0 4',
    match: 'M4 12h6 M14 12h6 M10 8l4 4-4 4', misa: 'M5 3h10l4 4v14H5z M9 13l2 2 4-4', sync: 'M20 11A8 8 0 0 0 6 6L4 8 M4 4v4h4 M4 13a8 8 0 0 0 14 5l2-2 M20 20v-4h-4', log: 'M12 7v5l3 2 M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18', gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6 M19 12l2-1-1-3-2 .5-1.5-1.5.5-2-3-1-1 2h-2l-1-2-3 1 .5 2L6 7.5 4 7 3 10l2 1v2l-2 1 1 3 2-.5L7.5 18 7 20l3 1 1-2h2l1 2 3-1-.5-2 1.5-1.5 2 .5 1-3-2-1z'
  };
  A.icon = (k) => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + (ICON[k] || '') + '"/></svg>';
  A.renderNav = () => {
    const nav = document.getElementById('nav'); const cur = A.route().view;
    const pend = A.pendingFor(A.S.role).length;
    nav.innerHTML = A.NAV.map((s) => {
      const its = s.items.filter((it) => A.navOK(it[3]));
      if (!its.length) return '';
      return '<div class="nsec">' + s.sec + '</div>' + its.map((it) => '<a href="#' + it[0] + '" data-v="' + it[0] + '" class="' + (it[0] === cur ? 'on' : '') + '">' + A.icon(it[2]) + '<span>' + it[1] + '</span>' + (it[0] === 'base' && pend ? '<em>' + pend + '</em>' : '') + '</a>').join('');
    }).join('');
  };
  A.page = (title, sub, actions, body) => '<div class="page"><div class="phead"><div><h1>' + title + '</h1>' + (sub ? '<p class="sub">' + sub + '</p>' : '') + '</div><div class="pact">' + (actions || '') + '</div></div>' + body + '</div>';
  A.tabs = (cur, list, base) => '<div class="tabs" role="tablist">' + list.map(([id, label, n]) => '<a role="tab" href="#' + base + '/' + id + '" class="' + (cur === id ? 'on' : '') + '">' + label + (n ? '<em>' + n + '</em>' : '') + '</a>').join('') + '</div>';
  A.table = (head, rows, cls) => '<div class="scroll"><table class="t ' + (cls || '') + '"><thead><tr>' + head.map((h) => '<th' + (h[1] ? ' class="' + h[1] + '"' : '') + '>' + h[0] + '</th>').join('') + '</tr></thead><tbody>' + (rows.length ? rows.join('') : '<tr><td colspan="' + head.length + '" class="mut center">Chưa có dữ liệu</td></tr>') + '</tbody></table></div>';
  A.kpi = (label, value, note, tone) => '<div class="kpi ' + (tone || '') + '"><span>' + label + '</span><b>' + value + '</b>' + (note ? '<small>' + note + '</small>' : '') + '</div>';
})(window.A);
