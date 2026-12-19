/* Kho công trường, quyết toán thầu phụ, máy móc thiết bị. */
(function (A) {
  const V = A.V; const ACT = (A.ACT = A.ACT || {}); const esc = A.esc;
  A.UI = A.UI || { kho: '', form: null, card: { k: 'KCT-A2', c: '203.09' } };
  const UI = A.UI;
  const myKho = () => A.S.kho.filter((k) => A.khoScope(k.id));
  const canKho = () => A.can('kho', 'L');
  const REASONS = ['HH · Hao hụt tự nhiên', 'MM · Mất mát', 'SL · Sai lệch ghi chép', 'HT · Hư hỏng'];

  V['kho'] = (arg) => {
    const S = A.S; const tab = (arg || 'ton').split('/')[0]; const st = A.stock();
    const khos = myKho();
    if (!UI.kho || !khos.some((k) => k.id === UI.kho)) UI.kho = khos.length === 1 ? khos[0].id : '';
    const kSel = '<select data-act-change="kho-pick"><option value="">Mọi kho trong phạm vi</option>' + khos.map((k) => A.opt(k.id, k.name, UI.kho)).join('') + '</select>';
    const inK = (k) => (UI.kho ? k === UI.kho : A.khoScope(k));
    const tabs = A.tabs(tab, [['ton', 'Tồn kho'], ['nhap', 'Nhập kho'], ['xuat', 'Xuất kho'], ['dieu-chuyen', 'Điều chuyển', S.transfers.filter((t) => t.status !== 'Hoàn tất' && (A.khoScope(t.from) || A.khoScope(t.to))).length], ['hoan-tra', 'Hoàn trả, thanh lý'], ['kiem-ke', 'Kiểm kê'], ['the-kho', 'Thẻ kho']], 'kho');
    let body = '';
    const formHTML = UI.form && UI.form.tab === tab ? kForm(st) : '';
    if (tab === 'ton') {
      const rows = []; let tv = 0;
      Object.values(st.bal).filter((b) => inK(b.k) && (b.q > 0 || st.transit[b.k + '|' + b.c])).sort((a, b) => (a.k + a.c < b.k + b.c ? -1 : 1)).forEach((b) => {
        tv += b.v; const tr = st.transit[b.k + '|' + b.c] || 0;
        rows.push('<tr class="click" data-act="card-open" data-k="' + b.k + '" data-c="' + b.c + '"><td>' + esc(A.kho(b.k).name) + '</td><td>' + A.matCell(b.c) + '</td><td>' + esc(A.uom(b.c)) + '</td><td class="r b">' + A.n(b.q) + '</td><td class="r">' + (tr ? '<span class="fl fl-b">+' + A.n(tr) + ' đang tới</span>' : '—') + '</td><td class="r">' + A.m(b.q > 0 ? b.v / b.q : 0) + '</td><td class="r">' + A.m(b.v) + '</td></tr>');
      });
      Object.keys(st.transit).forEach((key) => { const [k, c] = key.split('|'); if (inK(k) && !st.bal[key]) rows.push('<tr><td>' + esc(A.kho(k).name) + '</td><td>' + A.matCell(c) + '</td><td>' + esc(A.uom(c)) + '</td><td class="r b">0</td><td class="r"><span class="fl fl-b">+' + A.n(st.transit[key]) + ' đang tới</span></td><td></td><td></td></tr>'); });
      body = '<div class="kpis">' + A.kpi('Giá trị tồn', A.short(tv), 'bình quân gia quyền tức thời') + A.kpi('Số mã có tồn', rows.length) + A.kpi('Phiếu đang đi', S.transfers.filter((t) => t.status === 'Đang đi' && (inK(t.from) || inK(t.to))).length, 'không tính vào tồn khả dụng hai đầu') + '</div><div class="card">' + A.table([['Kho'], ['Vật tư'], ['ĐVT'], ['Tồn khả dụng', 'r'], ['Đang đi tới', 'r'], ['Giá bình quân', 'r'], ['Giá trị', 'r']], rows) + '<p class="foot mut">Bấm một dòng để mở thẻ kho của mã đó.</p></div>';
    } else if (tab === 'nhap') {
      const open = S.pos.filter((p) => ['Đã gửi NCC', 'Giao một phần'].includes(p.status) && inK(p.kho));
      const op = open.map((p) => '<tr><td><b>' + p.id + '</b></td><td>' + esc(A.ncc(p.ncc).name) + '</td><td>' + esc(A.kho(p.kho).name) + '</td><td>' + A.d(p.due) + (p.due < A.today() ? ' <span class="fl fl-r">Trễ</span>' : '') + '</td><td>' + A.badge(p.status) + '</td><td>' + (canKho() && A.khoScope(p.kho) ? '<button class="btn sm" data-act="rc-open" data-id="' + p.id + '">Nhập theo đơn</button>' : '') + '</td></tr>');
      const list = S.receipts.filter((r) => inK(r.kho)).slice().reverse().map((r) => '<tr><td><b>' + r.id + '</b></td><td>' + A.d(r.date) + '</td><td>' + esc(A.kho(r.kho).name) + '</td><td>' + esc(r.kind) + (r.po ? ' · ' + r.po : '') + '</td><td>' + r.lines.map((l) => esc(l.code) + ' × ' + A.n(l.qty)).join('<br>') + '</td><td class="r">' + A.m(r.lines.reduce((s, l) => s + l.qty * l.price, 0)) + '</td><td>' + A.badge(r.status) + '</td></tr>');
      body = formHTML + '<section class="card"><div class="chead"><h2>Đơn đang chờ giao</h2></div>' + A.table([['Đơn'], ['Nhà cung cấp'], ['Kho nhận'], ['Hẹn giao'], ['Trạng thái'], ['']], op) + (canKho() ? '' : A.needRole(['thukho'], 'lập phiếu kho')) + '</section><section class="card"><div class="chead"><h2>Phiếu nhập</h2></div>' + A.table([['Số phiếu'], ['Ngày'], ['Kho'], ['Loại'], ['Vật tư'], ['Giá trị', 'r'], ['Trạng thái']], list) + '</section>';
    } else if (tab === 'xuat') {
      const list = S.issues.filter((r) => inK(r.kho)).slice().reverse().map((r) => '<tr><td><b>' + r.id + '</b></td><td>' + A.d(r.date) + '</td><td>' + esc(A.kho(r.kho).name) + '</td><td>' + esc(A.proj(r.proj).short) + ' · ' + esc(r.goi) + '</td><td>' + esc(r.rt) + ' · ' + esc(r.recv) + '</td><td>' + r.lines.map((l) => esc(l.code) + ' × ' + A.n(l.qty)).join('<br>') + '</td><td>' + (r.misa ? A.badge('Đã xuất MISA') : A.badge('Chờ xuất MISA')) + '</td></tr>');
      body = formHTML + '<section class="card"><div class="chead"><h2>Phiếu xuất</h2>' + (canKho() && !UI.form ? '<button class="btn sm" data-act="kf-new" data-t="xuat">Lập phiếu xuất</button>' : '') + '</div>' + A.table([['Số phiếu'], ['Ngày'], ['Kho'], ['Dự án, gói'], ['Người nhận'], ['Vật tư'], ['Kế toán']], list) + (canKho() ? '' : A.needRole(['thukho'], 'lập phiếu kho')) + '</section>';
    } else if (tab === 'dieu-chuyen') {
      const list = S.transfers.filter((t) => inK(t.from) || inK(t.to)).slice().reverse().map((t) => {
        let a = '';
        if (canKho() && t.status === 'Chờ xuất' && A.khoScope(t.from)) a = '<button class="btn sm" data-act="tf-out" data-id="' + t.id + '">Xuất đi</button>';
        if (canKho() && t.status === 'Đang đi' && A.khoScope(t.to)) a = '<button class="btn sm" data-act="tf-in" data-id="' + t.id + '">Xác nhận đã nhận</button>';
        return '<tr><td><b>' + t.id + '</b>' + (t.inter ? '<div><span class="fl fl-b">Liên dự án</span></div>' : '') + '</td><td>' + A.d(t.date) + '</td><td>' + esc(A.kho(t.from).name) + ' → ' + esc(A.kho(t.to).name) + '</td><td>' + t.lines.map((l) => esc(l.code) + ' × ' + A.n(l.qty)).join('<br>') + '</td><td>' + esc(t.reason) + '</td><td>' + A.badge(t.status) + (t.base ? ' <a class="link sm" href="#base/' + t.base + '">' + t.base + '</a>' : '') + '</td><td>' + a + '</td></tr>';
      });
      body = formHTML + '<section class="card"><div class="chead"><div><h2>Phiếu điều chuyển</h2><span class="mut">Hai bước: kho đi xuất, kho đến xác nhận. Giữa hai bước hàng ở trạng thái Đang đi.</span></div>' + (canKho() && !UI.form ? '<button class="btn sm" data-act="kf-new" data-t="dieu-chuyen">Lập phiếu điều chuyển</button>' : '') + '</div>' + A.table([['Số phiếu'], ['Ngày'], ['Từ → đến'], ['Vật tư'], ['Lý do'], ['Trạng thái'], ['']], list) + '</section>';
    } else if (tab === 'hoan-tra') {
      const list = S.disposals.filter((t) => inK(t.kho)).slice().reverse().map((t) => '<tr><td><b>' + t.id + '</b></td><td>' + A.d(t.date) + '</td><td>' + esc(t.kind) + '</td><td>' + esc(A.kho(t.kho).name) + '</td><td>' + esc(t.to) + '</td><td>' + t.lines.map((l) => esc(l.code) + ' × ' + A.n(l.qty)).join('<br>') + '</td><td>' + A.badge(t.status) + '</td></tr>');
      body = formHTML + '<section class="card"><div class="chead"><div><h2>Hoàn trả nhà cung cấp, thanh lý</h2><span class="mut">Cần GĐ dự án duyệt trên Base trước khi trừ tồn.</span></div>' + (canKho() && !UI.form ? '<button class="btn sm" data-act="kf-new" data-t="hoan-tra">Lập phiếu</button>' : '') + '</div>' + A.table([['Số phiếu'], ['Ngày'], ['Loại'], ['Kho'], ['Gửi tới'], ['Vật tư'], ['Trạng thái']], list) + '</section>';
    } else if (tab === 'kiem-ke') {
      const list = S.counts.filter((t) => inK(t.kho)).slice().reverse().map((t) => '<tr><td><b>' + t.id + '</b></td><td>' + A.d(t.date) + '</td><td>' + esc(A.kho(t.kho).name) + '</td><td>' + t.lines.filter((l) => l.real !== l.book).map((l) => esc(l.code) + ': ' + A.n(l.book) + ' → ' + A.n(l.real) + ' <span class="mut sm">' + esc(l.reason) + '</span>').join('<br>') + '</td><td>' + A.badge(t.status) + '</td></tr>');
      body = formHTML + '<section class="card"><div class="chead"><div><h2>Kiểm kê</h2><span class="mut">Chênh lệch có mã lý do, Kế toán duyệt mới điều chỉnh tồn. Hụt thì thêm GĐ dự án.</span></div>' + (canKho() && !UI.form ? '<button class="btn sm" data-act="kf-new" data-t="kiem-ke">Tạo phiếu kiểm kê</button>' : '') + '</div>' + A.table([['Số phiếu'], ['Ngày'], ['Kho'], ['Chênh lệch'], ['Trạng thái']], list) + '</section>';
    } else {
      const k = UI.card.k, c = UI.card.c; const rows = (st.card[k + '|' + c] || []).map((e) => '<tr><td>' + A.d(e.d) + '</td><td><b>' + esc(e.ref) + '</b></td><td>' + esc(e.kind) + '</td><td>' + esc(e.who || '') + '</td><td class="r">' + (e.q > 0 ? A.n(e.q) : '') + '</td><td class="r">' + (e.q < 0 ? A.n(-e.q) : '') + '</td><td class="r b">' + A.n(e.bq) + '</td><td class="r">' + A.m(e.price) + '</td><td class="r">' + A.m(e.bv) + '</td></tr>');
      const codes = A.S.materials.map((m) => A.opt(m.code, m.code + ' · ' + m.name, c)).join('');
      body = '<div class="card"><div class="toolbar"><select data-act-change="card-k">' + A.S.kho.filter((x) => A.khoScope(x.id)).map((x) => A.opt(x.id, x.name, k)).join('') + '</select><select data-act-change="card-c">' + codes + '</select></div>' + A.table([['Ngày'], ['Phiếu'], ['Loại'], ['Đối tác, lý do'], ['Nhập', 'r'], ['Xuất', 'r'], ['Tồn', 'r'], ['Đơn giá', 'r'], ['Giá trị tồn', 'r']], rows) + '<p class="foot mut">Giá xuất tính bình quân gia quyền tức thời: mỗi lần nhập tính lại giá bình quân của kho đó.</p></div>';
    }
    return A.page('Kho công trường', 'Một kho tổng, ba kho công trường. Thủ kho thao tác kho mình, Phòng Vật tư và Kế toán xem mọi kho.', tab === 'the-kho' ? '' : kSel, tabs + body);
  };
  ACT['kho-pick'] = (el) => { UI.kho = el.value; A.render(); };
  ACT['card-k'] = (el) => { UI.card.k = el.value; A.render(); };
  ACT['card-c'] = (el) => { UI.card.c = el.value; A.render(); };
  ACT['card-open'] = (el) => { UI.card = { k: el.dataset.k, c: el.dataset.c }; A.go('kho/the-kho'); };

  // ===== Nhập theo đơn
  ACT['rc-open'] = (el) => {
    const po = A.S.pos.find((p) => p.id === el.dataset.id);
    const rows = po.lines.map((l, i) => { const rem = Math.max(0, l.qty - A.received(po.id, i)); const m = A.mat(l.code); return '<tr><td>' + A.matCell(l.code) + '</td><td class="r">' + A.n(l.qty) + '</td><td class="r">' + A.n(l.qty - rem) + '</td><td class="r"><input class="num" type="number" min="0" step="any" id="rc' + i + '" value="' + rem + '"></td><td>' + (m.lot || m.serial ? '<input id="rcl' + i + '" placeholder="' + (m.serial ? 'Số serial' : 'Số lô') + '">' : '<span class="mut sm">—</span>') + '</td></tr>'; }).join('');
    A.modal('Nhập kho theo đơn ' + po.id, '<p class="mut">' + esc(A.ncc(po.ncc).name) + ' giao vào ' + esc(A.kho(po.kho).name) + '. Nhận một phần được. Nhận dư quá ' + A.S.cfg.dungSai + '% số đặt thì app chặn.</p><table class="t compact"><thead><tr><th>Vật tư</th><th class="r">Đặt</th><th class="r">Đã nhận</th><th class="r">Nhận lần này</th><th>Lô, serial</th></tr></thead><tbody>' + rows + '</tbody></table><div class="fgrid"><label class="fld"><span>Người giao</span><input id="rcGiver" value="Xe giao hàng ' + esc(A.ncc(po.ncc).name.replace(/Công ty (TNHH |CP )?/, '')) + '"></label><label class="fld"><span>Số biên bản giao nhận</span><input id="rcBB" placeholder="VD: BBGN-' + po.id + '-02"></label></div>', '<button class="btn ghost" data-act="close-modal">Thôi</button><button class="btn" data-act="rc-save" data-id="' + po.id + '">Lưu phiếu nhập</button>', true);
  };
  ACT['rc-save'] = (el) => {
    const po = A.S.pos.find((p) => p.id === el.dataset.id); const tol = A.S.cfg.dungSai / 100; const lines = [];
    for (let i = 0; i < po.lines.length; i++) {
      const q = parseFloat(document.getElementById('rc' + i).value) || 0; if (!q) continue;
      const l = po.lines[i]; const got = A.received(po.id, i);
      if (got + q > l.qty * (1 + tol) + 1e-9) { A.toast(l.code + ': nhận vượt số đặt quá ' + A.S.cfg.dungSai + '%', 'warn'); return; }
      const lot = document.getElementById('rcl' + i); lines.push({ code: l.code, qty: q, price: l.price, poi: i, lot: lot ? lot.value : '' });
    }
    if (!lines.length) { A.toast('Nhập số lượng nhận', 'warn'); return; }
    if (!document.getElementById('rcBB').value.trim()) { A.toast('Ghi số biên bản giao nhận', 'warn'); return; }
    const id = A.next('PN');
    A.S.receipts.push({ id, date: A.today(), kho: po.kho, po: po.id, kind: 'Nhập theo đơn', lines, status: 'Hoàn tất', bb: document.getElementById('rcBB').value.trim(), giver: document.getElementById('rcGiver').value, by: A.role().person, t: A.tick() });
    const done = po.lines.every((l, i) => A.received(po.id, i) >= l.qty * (1 - 1e-9));
    const b = po.status; po.status = done ? 'Hoàn thành' : 'Giao một phần';
    A.log('Nhập kho', id, '', po.id + ' · ' + lines.length + ' dòng'); if (b !== po.status) A.log('Cập nhật trạng thái đơn', po.id, b, po.status);
    A.save(); A.close(); A.render(); A.toast('Đã nhập ' + id + ', đơn ' + po.id + ' ' + po.status.toLowerCase(), 'ok');
  };

  // ===== Biểu mẫu phiếu kho dùng chung
  ACT['kf-new'] = (el) => {
    const t = el.dataset.t; const k = UI.kho || myKho()[0].id;
    const kp = A.kho(k).proj || 'A';
    UI.form = { tab: t, kho: k, proj: kp, goi: A.proj(kp).goi[0].id, rt: 'Tổ đội', recv: '', bbtp: '', to: A.S.kho.find((x) => x.id !== k).id, reason: '', kind: 'Hoàn trả nhà cung cấp', dest: '', lines: [] };
    if (t === 'kiem-ke') { const st = A.stock(); UI.form.lines = Object.values(st.bal).filter((b) => b.k === k && b.q > 0).map((b) => ({ code: b.c, book: b.q, real: b.q, reason: '' })); }
    A.render();
  };
  ACT['kf-cancel'] = () => { UI.form = null; A.render(); };
  ACT['kf-f'] = (el) => {
    const f = UI.form; f[el.dataset.k] = el.value;
    if (el.dataset.k === 'kho' && f.tab === 'kiem-ke') { const st = A.stock(); f.lines = Object.values(st.bal).filter((b) => b.k === f.kho && b.q > 0).map((b) => ({ code: b.c, book: b.q, real: b.q, reason: '' })); }
    if (el.dataset.k === 'kho' && A.kho(f.kho).proj) { f.proj = A.kho(f.kho).proj; f.goi = A.proj(f.proj).goi[0].id; }
    if (el.dataset.k === 'proj') f.goi = A.proj(f.proj).goi[0].id;
    A.render();
  };
  ACT['kf-l'] = (el) => { const l = UI.form.lines[+el.dataset.i]; const k = el.dataset.k; l[k] = k === 'reason' ? el.value : parseFloat(el.value) || 0; A.render(); };
  ACT['kf-del'] = (el) => { UI.form.lines.splice(+el.dataset.i, 1); A.render(); };
  ACT['kf-add'] = () => {
    const code = (document.getElementById('kfAdd').value || '').trim().split(' ')[0]; const q = parseFloat(document.getElementById('kfAddQ').value) || 0;
    if (!A.mat(code)) { A.toast('Chọn mã vật tư trong danh sách', 'warn'); return; }
    const ex = UI.form.lines.find((l) => l.code === code); if (ex) ex.qty += q; else UI.form.lines.push({ code, qty: q });
    A.render();
  };
  function kForm(st) {
    const f = UI.form; const S = A.S; const errs = [];
    const kOpt = (sel, key, all) => '<select data-act-change="kf-f" data-k="' + key + '">' + (all ? S.kho : myKho()).map((k) => A.opt(k.id, k.name, sel)).join('') + '</select>';
    let head = '', lineHead, rows;
    const avail = (c) => A.onHand(st, f.kho, c);
    if (f.tab === 'kiem-ke') {
      head = '<div class="fgrid"><label class="fld"><span>Kho kiểm kê</span>' + kOpt(f.kho, 'kho') + '</label></div>';
      lineHead = [['Vật tư'], ['Tồn sổ', 'r'], ['Thực tế', 'r'], ['Chênh', 'r'], ['Mã lý do']];
      rows = f.lines.map((l, i) => { const d = l.real - l.book; if (d && !l.reason) errs.push(l.code + ': chọn mã lý do chênh lệch'); return '<tr class="' + (d ? (d < 0 ? 'row-r' : 'row-y') : '') + '"><td>' + A.matCell(l.code) + '</td><td class="r">' + A.n(l.book) + '</td><td class="r"><input class="num" type="number" step="any" data-act-change="kf-l" data-k="real" data-i="' + i + '" value="' + l.real + '"></td><td class="r b">' + (d ? (d > 0 ? '+' : '') + A.n(d) : '—') + '</td><td>' + (d ? '<select data-act-change="kf-l" data-k="reason" data-i="' + i + '"><option value="">Chọn lý do</option>' + REASONS.map((x) => A.opt(x, x, l.reason)).join('') + '</select>' : '') + '</td></tr>'; });
    } else {
      if (f.tab === 'xuat') {
        const k = A.kho(f.kho);
        head = '<div class="fgrid four"><label class="fld"><span>Kho xuất</span>' + kOpt(f.kho, 'kho') + '</label><label class="fld"><span>Dự án</span>' + (k.proj ? '<b>' + esc(A.proj(k.proj).short) + '</b>' : '<select data-act-change="kf-f" data-k="proj">' + S.projects.map((p) => A.opt(p.id, p.short, f.proj)).join('') + '</select>') + '</label><label class="fld"><span>Gói thầu</span><select data-act-change="kf-f" data-k="goi">' + A.proj(f.proj).goi.map((g) => A.opt(g.id, g.id + ' · ' + g.name, f.goi)).join('') + '</select></label><label class="fld"><span>Xuất cho</span><select data-act-change="kf-f" data-k="rt">' + A.opt('Tổ đội', 'Tổ đội', f.rt) + A.opt('Thầu phụ', 'Thầu phụ', f.rt) + '</select></label></div><div class="fgrid"><label class="fld"><span>' + (f.rt === 'Thầu phụ' ? 'Tên thầu phụ' : 'Tổ đội nhận') + '</span><input data-act-change="kf-f" data-k="recv" value="' + esc(f.recv) + '" placeholder="' + (f.rt === 'Thầu phụ' ? 'Công ty TNHH Xây lắp Minh Tiến' : 'Tổ đội ống số 1') + '"></label>' + (f.rt === 'Thầu phụ' ? '<label class="fld"><span>Số biên bản giao vật tư cho thầu phụ</span><input data-act-change="kf-f" data-k="bbtp" value="' + esc(f.bbtp) + '"></label>' : '') + '</div>';
        if (!f.recv.trim()) errs.push('Ghi người hoặc đơn vị nhận');
        if (f.rt === 'Thầu phụ' && !f.bbtp.trim()) errs.push('Xuất cho thầu phụ cần số biên bản');
        lineHead = [['Vật tư'], ['Tồn tại kho', 'r'], ['Dự toán còn xuất được', 'r'], ['SL xuất', 'r'], ['Kiểm tra'], ['']];
        rows = f.lines.map((l, i) => { const a = avail(l.code); const led = A.ledger(f.proj, f.goi, l.code); const okDt = A.inEst(f.proj, f.goi, l.code); let msg = '<span class="fl fl-ok">Được xuất</span>'; if (l.qty > a) { msg = '<span class="fl fl-r">Vượt tồn</span>'; errs.push(l.code + ': vượt tồn khả dụng ' + A.n(a)); } else if (!okDt) { msg = '<span class="fl fl-r">Không có trong dự toán gói</span>'; errs.push(l.code + ': không có trong dự toán gói ' + f.goi); } else if (l.qty > led.conXuat) { msg = '<span class="fl fl-r">Vượt dự toán còn lại</span>'; errs.push(l.code + ': vượt dự toán còn xuất được ' + A.n(led.conXuat)); } if (!(l.qty > 0)) errs.push(l.code + ': số lượng phải lớn hơn 0'); return '<tr><td>' + A.matCell(l.code) + '</td><td class="r">' + A.n(a) + '</td><td class="r">' + (okDt ? A.n(led.conXuat) : '—') + '</td><td class="r"><input class="num" type="number" min="0" step="any" data-act-change="kf-l" data-k="qty" data-i="' + i + '" value="' + l.qty + '"></td><td>' + msg + '</td><td><button class="icon-btn" data-act="kf-del" data-i="' + i + '" aria-label="Xoá dòng">✕</button></td></tr>'; });
      } else if (f.tab === 'dieu-chuyen') {
        const inter = A.kho(f.kho).proj && A.kho(f.to).proj && A.kho(f.kho).proj !== A.kho(f.to).proj;
        head = '<div class="fgrid four"><label class="fld"><span>Kho đi</span>' + kOpt(f.kho, 'kho') + '</label><label class="fld"><span>Kho đến</span>' + kOpt(f.to, 'to', true) + '</label><label class="fld"><span>Lý do</span><input data-act-change="kf-f" data-k="reason" value="' + esc(f.reason) + '"></label><label class="fld"><span>Duyệt</span><b>' + (inter ? 'Liên dự án · cần GĐ dự án duyệt' : 'Cùng dự án · không cần duyệt') + '</b></label></div>';
        if (f.kho === f.to) errs.push('Kho đi và kho đến phải khác nhau'); if (!f.reason.trim()) errs.push('Ghi lý do điều chuyển');
        lineHead = [['Vật tư'], ['Tồn kho đi', 'r'], ['SL chuyển', 'r'], ['Kiểm tra'], ['']];
        rows = f.lines.map((l, i) => { const a = avail(l.code); if (l.qty > a) errs.push(l.code + ': vượt tồn ' + A.n(a)); return '<tr><td>' + A.matCell(l.code) + '</td><td class="r">' + A.n(a) + '</td><td class="r"><input class="num" type="number" min="0" step="any" data-act-change="kf-l" data-k="qty" data-i="' + i + '" value="' + l.qty + '"></td><td>' + (l.qty > a ? '<span class="fl fl-r">Vượt tồn</span>' : '<span class="fl fl-ok">Đủ hàng</span>') + '</td><td><button class="icon-btn" data-act="kf-del" data-i="' + i + '" aria-label="Xoá dòng">✕</button></td></tr>'; });
      } else {
        head = '<div class="fgrid four"><label class="fld"><span>Loại</span><select data-act-change="kf-f" data-k="kind">' + A.opt('Hoàn trả nhà cung cấp', 'Hoàn trả nhà cung cấp', f.kind) + A.opt('Thanh lý', 'Thanh lý', f.kind) + '</select></label><label class="fld"><span>Kho</span>' + kOpt(f.kho, 'kho') + '</label><label class="fld"><span>' + (f.kind === 'Thanh lý' ? 'Đơn vị mua thanh lý' : 'Nhà cung cấp nhận') + '</span><input data-act-change="kf-f" data-k="dest" value="' + esc(f.dest) + '"></label><label class="fld"><span>Lý do</span><input data-act-change="kf-f" data-k="reason" value="' + esc(f.reason) + '"></label></div>';
        if (!f.reason.trim()) errs.push('Ghi lý do');
        lineHead = [['Vật tư'], ['Tồn', 'r'], ['Số lượng', 'r'], ['']];
        rows = f.lines.map((l, i) => { const a = avail(l.code); if (l.qty > a) errs.push(l.code + ': vượt tồn ' + A.n(a)); return '<tr><td>' + A.matCell(l.code) + '</td><td class="r">' + A.n(a) + '</td><td class="r"><input class="num" type="number" min="0" step="any" data-act-change="kf-l" data-k="qty" data-i="' + i + '" value="' + l.qty + '"></td><td><button class="icon-btn" data-act="kf-del" data-i="' + i + '" aria-label="Xoá dòng">✕</button></td></tr>'; });
      }
    }
    if (!f.lines.length) errs.push('Phiếu chưa có dòng nào');
    const add = f.tab === 'kiem-ke' ? '' : '<div class="addrow"><input list="dl-kf" id="kfAdd" placeholder="Mã vật tư có tồn tại kho"><datalist id="dl-kf">' + Object.values(st.bal).filter((b) => b.k === f.kho && b.q > 0).map((b) => '<option value="' + b.c + '">' + esc(A.matName(b.c)) + ' · tồn ' + A.n(b.q) + '</option>').join('') + '</datalist><input class="num" id="kfAddQ" type="number" min="0" step="any" placeholder="Số lượng"><button class="btn sm" data-act="kf-add">Thêm dòng</button></div>';
    const title = { xuat: 'Phiếu xuất kho mới', 'dieu-chuyen': 'Phiếu điều chuyển mới', 'hoan-tra': 'Phiếu hoàn trả, thanh lý mới', 'kiem-ke': 'Phiếu kiểm kê mới' }[f.tab];
    return '<section class="card form-card"><div class="chead"><h2>' + title + '</h2><button class="icon-btn" data-act="kf-cancel" aria-label="Đóng">✕</button></div><div class="pad">' + head + '</div>' + A.table(lineHead, rows) + add + (errs.length ? '<ul class="errs pad">' + errs.map((e) => '<li>' + esc(e) + '</li>').join('') + '</ul>' : '') + '<div class="row end pad"><button class="btn ghost" data-act="kf-cancel">Thôi</button><button class="btn" data-act="kf-save"' + (errs.length ? ' disabled' : '') + '>' + (f.tab === 'xuat' ? 'Lưu và xuất kho' : f.tab === 'dieu-chuyen' ? 'Lưu phiếu' : 'Trình duyệt') + '</button></div></section>';
  }
  ACT['kf-save'] = () => {
    const f = UI.form; const S = A.S;
    if (f.tab === 'xuat') {
      const id = A.next('PX');
      S.issues.push({ id, date: A.today(), kho: f.kho, proj: f.proj, goi: f.goi, rt: f.rt, recv: f.recv, bbtp: f.bbtp, lines: f.lines.map((l) => ({ code: l.code, qty: l.qty })), status: 'Hoàn tất', bb: true, by: A.role().person, t: A.tick() });
      A.log('Xuất kho', id, '', f.rt + ' · ' + f.recv); A.toast('Đã xuất ' + id + ', sổ luỹ kế và tồn kho đã cập nhật', 'ok');
    } else if (f.tab === 'dieu-chuyen') {
      const id = A.next('DC'); const inter = A.kho(f.kho).proj && A.kho(f.to).proj && A.kho(f.kho).proj !== A.kho(f.to).proj;
      const t = { id, kind: 'Điều chuyển', date: A.today(), from: f.kho, to: f.to, lines: f.lines.map((l) => ({ code: l.code, qty: l.qty })), reason: f.reason, status: inter ? 'Nháp' : 'Chờ xuất', inter, t: A.tick() };
      S.transfers.push(t); A.log('Lập điều chuyển', id, '', t.status);
      if (inter) { A.submit('dck', id, 'Điều chuyển liên dự án · ' + id, [A.S.role, 'gdda'], { from: A.kho(f.kho).name, to: A.kho(f.to).name, reason: f.reason }); A.toast('Liên dự án nên đã trình GĐ dự án', 'ok'); } else A.toast('Đã lập ' + id + ', bấm Xuất đi khi hàng rời kho', 'ok');
    } else if (f.tab === 'hoan-tra') {
      const id = A.next('TL');
      S.disposals.push({ id, kind: f.kind, date: A.today(), kho: f.kho, to: f.dest, reason: f.reason, lines: f.lines.map((l) => ({ code: l.code, qty: l.qty })), status: 'Nháp', t: A.tick() });
      A.submit('tl', id, f.kind + ' · ' + id, [A.S.role, 'gdda'], { kind: f.kind, to: f.dest, reason: f.reason }); A.toast('Đã trình GĐ dự án duyệt', 'ok');
    } else {
      const id = A.next('KK'); const down = f.lines.some((l) => l.real < l.book);
      S.counts.push({ id, date: A.today(), kho: f.kho, lines: f.lines.map((l) => ({ code: l.code, book: l.book, real: l.real, reason: l.reason })), status: 'Nháp', t: A.tick() });
      if (f.lines.some((l) => l.real !== l.book)) { A.submit('kk', id, 'Chênh lệch kiểm kê · ' + A.kho(f.kho).name + ' · ' + id, [A.S.role, 'ketoan'].concat(down ? ['gdda'] : []), { warehouse: A.kho(f.kho).name, diff_lines: f.lines.filter((l) => l.real !== l.book).length }); A.toast('Có chênh lệch nên đã trình duyệt', 'ok'); }
      else { S.counts[S.counts.length - 1].status = 'Hoàn tất'; A.toast('Khớp sổ, phiếu hoàn tất', 'ok'); }
    }
    UI.form = null; A.save(); A.render();
  };
  A.APPLY.dck = (o) => { o.status = 'Chờ xuất'; };
  A.APPLY.tl = (o) => { o.status = 'Hoàn tất'; };
  A.APPLY.kk = (o) => { o.status = 'Hoàn tất'; };
  ACT['tf-out'] = (el) => { const t = A.S.transfers.find((x) => x.id === el.dataset.id); const st = A.stock(); const bad = t.lines.find((l) => l.qty > A.onHand(st, t.from, l.code)); if (bad) { A.toast(bad.code + ': không đủ tồn để xuất', 'warn'); return; } t.status = 'Đang đi'; t.out = A.today(); A.log('Xuất điều chuyển', t.id, 'Chờ xuất', 'Đang đi'); A.save(); A.render(); A.toast('Hàng đang đi, chưa tính tồn ở cả hai kho', 'ok'); };
  ACT['tf-in'] = (el) => { const t = A.S.transfers.find((x) => x.id === el.dataset.id); t.status = 'Hoàn tất'; t.in = A.today(); A.log('Nhận điều chuyển', t.id, 'Đang đi', 'Hoàn tất'); A.save(); A.render(); A.toast('Đã nhận, tồn kho đến đã cộng', 'ok'); };

  // ===== Quyết toán vật tư thầu phụ
  const issuedTo = (s) => A.S.issues.filter((x) => x.proj === s.proj && x.goi === s.goi && x.rt === 'Thầu phụ' && x.recv === s.tp && x.status === 'Hoàn tất').reduce((a, x) => a + x.lines.filter((l) => l.code === s.code).reduce((b, l) => b + +l.qty, 0), 0);
  const avgCost = (s) => { const st = A.stock(); const k = A.S.kho.find((x) => x.proj === s.proj && A.onHand(st, x.id, s.code) > 0) || A.S.kho.find((x) => x.proj === s.proj); return A.avg(st, k.id, s.code); };
  V['quyet-toan'] = () => {
    const S = A.S; const can = A.can('kho', 'L') || ['cht', 'kt'].includes(S.role);
    const cards = S.settlements.filter((s) => A.inScope(s.proj)).map((s) => {
      const cap = issuedTo(s); const allow = s.used * s.hh / 100; const diff = cap - s.used - allow; const ed = s.status === 'Nháp' && can;
      return '<section class="card"><div class="chead"><div><h2>' + s.id + ' · ' + esc(s.tp) + '</h2><span class="mut">' + esc(A.proj(s.proj).short) + ' · gói ' + esc(A.goiLabel(s.proj, s.goi)) + '</span></div>' + A.badge(s.status) + (s.base ? ' <a class="link sm" href="#base/' + s.base + '">' + s.base + '</a>' : '') + '</div><div class="pad">' + A.matCell(s.code) +
        '<div class="calc"><div><span>Đã cấp cho thầu phụ</span><b>' + A.n(cap) + '</b></div><i>−</i><div><span>Đã dùng theo nghiệm thu</span><b>' + (ed ? '<input class="num" type="number" min="0" step="any" data-act-change="qt-f" data-k="used" data-id="' + s.id + '" value="' + s.used + '">' : A.n(s.used)) + '</b></div><i>−</i><div><span>Hao hụt cho phép ' + (ed ? '<input class="num sm" type="number" step="any" data-act-change="qt-f" data-k="hh" data-id="' + s.id + '" value="' + s.hh + '">' : A.n(s.hh)) + '%</span><b>' + A.n(allow) + '</b></div><i>=</i><div class="' + (diff > 0 ? 'neg' : 'pos') + '"><span>' + (diff > 0 ? 'Thầu phụ dùng thừa' : 'Còn trong mức') + '</span><b>' + A.n(Math.abs(diff)) + ' ' + esc(A.uom(s.code)) + '</b></div></div>' +
        (diff > 0 ? '<p class="banner red">Phần vượt ' + A.n(diff) + ' ' + esc(A.uom(s.code)) + ', quy ra ' + A.m(diff * avgCost(s)) + ' theo giá bình quân, đề xuất trừ vào thanh toán thầu phụ.</p>' : '') +
        (ed ? '<div class="row end"><button class="btn" data-act="qt-submit" data-id="' + s.id + '">Trình quyết toán</button></div>' : '') + '</div></section>';
    }).join('');
    return A.page('Quyết toán vật tư thầu phụ', 'So vật tư đã cấp cho thầu phụ với khối lượng đã nghiệm thu và hao hụt cho phép. Phần dùng thừa quy ra tiền để trừ thanh toán.', can ? '<button class="btn" data-act="qt-new">Lập quyết toán</button>' : '', cards || A.empty('Chưa có phiếu quyết toán'));
  };
  ACT['qt-f'] = (el) => { const s = A.S.settlements.find((x) => x.id === el.dataset.id); s[el.dataset.k] = parseFloat(el.value) || 0; A.save(); A.render(); };
  ACT['qt-new'] = () => {
    const combos = {}; A.S.issues.filter((x) => x.rt === 'Thầu phụ' && A.inScope(x.proj)).forEach((x) => x.lines.forEach((l) => { combos[x.proj + '|' + x.goi + '|' + x.recv + '|' + l.code] = 1; }));
    const opts = Object.keys(combos).map((k) => { const [p, g, tp, c] = k.split('|'); return A.opt(k, A.proj(p).short + ' · ' + g + ' · ' + tp + ' · ' + c); }).join('');
    A.modal('Lập quyết toán vật tư thầu phụ', '<label class="fld"><span>Thầu phụ và vật tư đã cấp</span><select id="qtSel">' + opts + '</select></label>', '<button class="btn ghost" data-act="close-modal">Thôi</button><button class="btn" data-act="qt-create">Tạo</button>');
  };
  ACT['qt-create'] = () => { const [p, g, tp, c] = document.getElementById('qtSel').value.split('|'); const id = A.next('QT'); A.S.settlements.unshift({ id, proj: p, goi: g, tp, code: c, used: 0, hh: A.S.cfg.hhThauPhu, status: 'Nháp', date: A.today(), t: A.tick() }); A.log('Lập quyết toán thầu phụ', id, '', tp); A.save(); A.close(); A.render(); };
  ACT['qt-submit'] = (el) => { const s = A.S.settlements.find((x) => x.id === el.dataset.id); if (!(s.used > 0)) { A.toast('Nhập khối lượng đã dùng theo nghiệm thu', 'warn'); return; } A.submit('qt', s.id, 'Quyết toán vật tư thầu phụ · ' + s.tp + ' · ' + s.code, [A.S.role, 'gdda', 'ketoan'], { subcontractor: s.tp, code: s.code, issued: issuedTo(s), used: s.used, allowance_pct: s.hh }); A.save(); A.render(); A.toast('Đã trình quyết toán', 'ok'); };

  // ===== Máy móc thiết bị
  V['may-moc'] = (arg) => {
    const S = A.S; const tab = arg || 'may'; const canQ = A.can('may', 'Q'); const canL = A.can('may', 'L');
    const tabs = A.tabs(tab, [['may', 'Danh mục máy', S.machines.length], ['muon', 'Phiếu mượn, trả', S.loans.filter((l) => l.status !== 'Đã trả').length]], 'may-moc');
    const locName = (l) => (A.kho(l) ? A.kho(l).name : A.proj(l) ? 'Công trường ' + A.proj(l).short : l);
    let body;
    if (tab === 'may') {
      body = '<div class="card">' + A.table([['Mã máy'], ['Tên máy'], ['Loại'], ['Số serial'], ['Năm', 'r'], ['Vị trí hiện tại'], ['Tình trạng'], ['Hạn kiểm định']], S.machines.map((m) => { const on = S.loans.find((l) => l.m === m.id && l.status === 'Đã duyệt'); const late = m.insp < A.today(); return '<tr><td><b>' + m.id + '</b></td><td>' + esc(m.name) + '</td><td>' + esc(m.kind) + '<div class="mut sm">Khấu hao ' + esc(m.kh) + '</div></td><td>' + esc(m.serial) + '</td><td class="r">' + m.year + '</td><td>' + esc(locName(m.loc)) + (on ? '<div class="mut sm">' + on.id + ' đến ' + A.d(on.to) + '</div>' : '') + '</td><td>' + A.badge(m.state, m.state === 'Tốt' ? 'green' : 'amber') + '</td><td>' + A.d(m.insp) + (late ? ' <span class="fl fl-r">Quá hạn</span>' : '') + '</td></tr>'; })) + '<p class="foot mut">Bản demo dừng ở danh mục, mượn và trả. Bảo trì, giờ máy, nhiên liệu để giai đoạn sau.</p></div>';
    } else {
      const rows = S.loans.slice().reverse().map((l) => {
        const m = S.machines.find((x) => x.id === l.m); const late = l.status === 'Đã duyệt' && l.to < A.today();
        return '<tr><td><b>' + l.id + '</b></td><td>' + esc(m.name) + '</td><td>' + esc(A.proj(l.proj).short) + '</td><td>' + A.d(l.from) + ' → ' + A.d(l.to) + (late ? ' <span class="fl fl-r">Quá hạn trả</span>' : '') + '</td><td>' + esc(l.by) + '</td><td class="sm">' + esc(l.acc) + (l.ret ? '<div class="mut">Trả: ' + esc(l.ret) + '</div>' : '') + '</td><td>' + A.badge(l.status) + (l.base ? ' <a class="link sm" href="#base/' + l.base + '">' + l.base + '</a>' : '') + '</td><td>' + (l.status === 'Đã duyệt' && (canL || canQ) ? '<button class="btn sm ghost" data-act="mm-ret" data-id="' + l.id + '">Trả máy</button>' : '') + '</td></tr>';
      });
      body = '<div class="card"><div class="chead"><h2>Phiếu mượn máy</h2>' + (canL || canQ ? '<button class="btn sm" data-act="mm-new">Lập phiếu mượn</button>' : '') + '</div>' + A.table([['Số phiếu'], ['Máy'], ['Dự án'], ['Thời gian'], ['Người mượn'], ['Phụ kiện kèm'], ['Trạng thái'], ['']], rows) + '</div>';
    }
    return A.page('Máy móc thiết bị', 'Thẻ máy và vị trí hiện tại. Công trường mượn máy, Quản lý thiết bị duyệt trên Base, trả máy ghi tình trạng và phụ kiện.', '', tabs + body);
  };
  ACT['mm-new'] = () => A.modal('Lập phiếu mượn máy', '<div class="fgrid"><label class="fld"><span>Máy</span><select id="mmM">' + A.S.machines.map((m) => A.opt(m.id, m.id + ' · ' + m.name)).join('') + '</select></label><label class="fld"><span>Dự án</span><select id="mmP">' + A.S.projects.filter((p) => A.inScope(p.id)).map((p) => A.opt(p.id, p.short)).join('') + '</select></label><label class="fld"><span>Từ ngày</span><input type="date" id="mmF" value="' + A.day(3) + '"></label><label class="fld"><span>Đến ngày</span><input type="date" id="mmT" value="' + A.day(12) + '"></label></div><label class="fld"><span>Phụ kiện kèm</span><input id="mmA" placeholder="VD: Bộ gá kẹp, dao vát"></label><p class="mut sm">App kiểm trùng lịch: máy đã có phiếu duyệt hoặc chờ duyệt chồng thời gian thì không cho lập.</p>', '<button class="btn ghost" data-act="close-modal">Thôi</button><button class="btn" data-act="mm-save">Trình duyệt</button>');
  ACT['mm-save'] = () => {
    const g = (id) => document.getElementById(id).value; const m = g('mmM'), f = g('mmF'), t = g('mmT');
    if (!f || !t || t < f) { A.toast('Kiểm tra lại ngày mượn và trả', 'warn'); return; }
    const clash = A.S.loans.find((l) => l.m === m && ['Đã duyệt', 'Chờ duyệt', 'Chờ gửi Base'].includes(l.status) && !(t < l.from || f > l.to));
    if (clash) { A.toast('Trùng lịch với ' + clash.id + ' (' + A.d(clash.from) + ' → ' + A.d(clash.to) + ')', 'warn'); return; }
    const id = A.next('ML');
    A.S.loans.push({ id, m, proj: g('mmP'), from: f, to: t, by: A.role().person, acc: g('mmA'), status: 'Nháp', t: A.tick() });
    A.submit('mm', id, 'Mượn máy · ' + m + ' ' + A.S.machines.find((x) => x.id === m).name, [A.S.role, 'qltb'], { machine: m, project: A.proj(g('mmP')).code, from: f, to: t });
    A.save(); A.close(); A.render(); A.toast('Đã trình Quản lý thiết bị', 'ok');
  };
  A.APPLY.mm = (o) => { o.status = 'Đã duyệt'; const m = A.S.machines.find((x) => x.id === o.m); m.loc = o.proj; };
  ACT['mm-ret'] = (el) => A.modal('Trả máy · ' + el.dataset.id, '<div class="fgrid"><label class="fld"><span>Tình trạng khi trả</span><select id="mrS"><option>Tốt</option><option>Cần sửa</option><option>Hỏng</option></select></label><label class="fld"><span>Trả về</span><select id="mrK">' + A.S.kho.map((k) => A.opt(k.id, k.name, 'KT')).join('') + '</select></label></div><label class="chk"><input type="checkbox" id="mrA" checked> Đủ phụ kiện như lúc mượn</label><label class="fld"><span>Ghi chú</span><input id="mrN"></label>', '<button class="btn ghost" data-act="close-modal">Thôi</button><button class="btn" data-act="mm-ret-ok" data-id="' + el.dataset.id + '">Xác nhận trả</button>');
  ACT['mm-ret-ok'] = (el) => {
    const l = A.S.loans.find((x) => x.id === el.dataset.id); const m = A.S.machines.find((x) => x.id === l.m);
    const s = document.getElementById('mrS').value; const acc = document.getElementById('mrA').checked;
    l.status = 'Đã trả'; l.ret = A.d(A.today()) + ' · ' + s + (acc ? ' · đủ phụ kiện' : ' · thiếu phụ kiện') + (document.getElementById('mrN').value ? ' · ' + document.getElementById('mrN').value : '');
    m.state = s; m.loc = document.getElementById('mrK').value;
    A.log('Trả máy', l.id, 'Đã duyệt', 'Đã trả · ' + s); A.save(); A.close(); A.render();
  };
})(window.A);
