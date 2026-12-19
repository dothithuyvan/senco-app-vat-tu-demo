/* Đối chiếu ba bên với hoá đơn từ MISA, đề nghị thanh toán, xuất file MISA mẫu tạm. */
(function (A) {
  const V = A.V; const ACT = (A.ACT = A.ACT || {}); const esc = A.esc;

  const match = (po) => po.lines.map((l, i) => {
    const rec = A.received(po.id, i);
    let iq = 0, ip = null; const invs = [];
    A.S.invoices.filter((v) => v.po === po.id).forEach((v) => v.lines.filter((x) => x.code === l.code).forEach((x) => { iq += x.qty; ip = x.price; invs.push(v.id); }));
    let st = 'Khớp';
    if (!iq) st = 'Chưa có hoá đơn'; else if (ip !== l.price) st = 'Lệch tiền'; else if (Math.abs(iq - rec) > 1e-9) st = 'Lệch số lượng';
    return { l, i, rec, iq, ip, st, invs };
  });
  A.match = match;

  V['doi-chieu'] = () => {
    const S = A.S; const can = ['ketoan', 'mua'].includes(S.role);
    const pos = S.pos.filter((p) => !['Nháp', 'Huỷ', 'Chờ duyệt'].includes(p.status) && A.inScope(p.proj));
    const cards = pos.map((po) => {
      const ms = match(po); const bad = ms.some((m) => m.st === 'Lệch tiền');
      const invs = S.invoices.filter((v) => v.po === po.id); const unpaid = invs.filter((v) => !v.paid);
      const ready = unpaid.length && !bad && ms.every((m) => m.st === 'Khớp' || m.st === 'Chưa có hoá đơn');
      const pend = S.payments.find((p) => p.po === po.id && ['Chờ duyệt', 'Chờ gửi Base'].includes(p.status));
      const rows = ms.map((m) => '<tr class="' + (m.st === 'Lệch tiền' ? 'row-r' : m.st === 'Lệch số lượng' ? 'row-y' : '') + '"><td>' + A.matCell(m.l.code) + '</td><td class="r">' + A.n(m.l.qty) + '</td><td class="r">' + A.m(m.l.price) + '</td><td class="r">' + A.n(m.rec) + '</td><td class="r">' + (m.iq ? A.n(m.iq) : '—') + '</td><td class="r">' + (m.ip != null ? A.m(m.ip) : '—') + '</td><td>' + A.badge(m.st) + (m.st === 'Lệch tiền' ? '<div class="sm neg">Chênh ' + A.m((m.ip - m.l.price) * m.iq) + '</div>' : '') + '</td></tr>');
      let act = '';
      if (can && S.role === 'ketoan') {
        if (pend) act = A.badge('Đề nghị thanh toán ' + pend.id + ' · ' + pend.status, 'amber');
        else if (bad) act = '<span class="fl fl-r">Chặn thanh toán đến khi nhà cung cấp điều chỉnh hoá đơn</span>';
        else if (ready) act = '<button class="btn sm" data-act="tt-new" data-id="' + po.id + '">Trình đề nghị thanh toán</button>';
        else if (invs.length && !unpaid.length) act = A.badge('Đã thanh toán');
      }
      return '<section class="card"><div class="chead"><div><h2>' + po.id + ' · ' + esc(A.ncc(po.ncc).name) + '</h2><span class="mut">' + esc(A.proj(po.proj).short) + ' · hoá đơn: ' + (invs.length ? invs.map((v) => esc(v.id)).join(', ') : 'chưa có') + '</span></div>' + act + '</div>' + A.table([['Vật tư'], ['SL đặt', 'r'], ['Giá đặt', 'r'], ['SL đã nhập', 'r'], ['SL hoá đơn', 'r'], ['Giá hoá đơn', 'r'], ['Kết quả']], rows, 'compact') + '</section>';
    }).join('');
    const loose = S.invoices.filter((v) => !v.po).map((v) => '<tr><td><b>' + esc(v.id) + '</b></td><td>' + esc(A.ncc(v.ncc).name) + '</td><td>' + A.d(v.date) + '</td><td>' + v.lines.map((l) => esc(l.code) + ' × ' + A.n(l.qty)).join('<br>') + '</td><td class="r">' + A.m(v.lines.reduce((s, l) => s + l.qty * l.price, 0)) + '</td><td>' + (S.role === 'ketoan' ? '<select data-act-change="inv-link" data-id="' + esc(v.id) + '"><option value="">Gắn vào đơn</option>' + S.pos.filter((p) => p.ncc === v.ncc && p.status !== 'Huỷ').map((p) => A.opt(p.id, p.id)).join('') + '</select>' : '') + '</td></tr>');
    const pay = S.payments.slice().reverse().map((p) => '<tr><td><b>' + p.id + '</b></td><td>' + esc(A.ncc(p.ncc).name) + '</td><td>' + esc(p.po) + '</td><td>' + esc(p.invoices.join(', ')) + '</td><td class="r">' + A.m(p.amount) + '</td><td>' + A.badge(p.status) + (p.base ? ' <a class="link sm" href="#base/' + p.base + '">' + p.base + '</a>' : '') + '</td></tr>');
    const act = S.role === 'ketoan' ? '<button class="btn" data-act="misa-in">Nhập báo cáo MISA tuần</button>' : A.needRole(['ketoan'], 'nhập hoá đơn và trình thanh toán');
    return A.page('Đối chiếu ba bên', 'So đơn hàng, phiếu nhập và hoá đơn đầu vào. Hoá đơn lấy từ báo cáo MISA hằng tuần, chưa nối API. Dòng lệch tiền bị chặn thanh toán.', act,
      (loose.length ? '<section class="card"><div class="chead"><h2>Hoá đơn chưa gắn đơn hàng</h2></div>' + A.table([['Hoá đơn'], ['Nhà cung cấp'], ['Ngày'], ['Vật tư'], ['Tiền hàng', 'r'], ['']], loose) + '</section>' : '') + cards +
      (pay.length ? '<section class="card"><div class="chead"><h2>Đề nghị thanh toán</h2></div>' + A.table([['Số'], ['Nhà cung cấp'], ['Đơn'], ['Hoá đơn'], ['Số tiền', 'r'], ['Trạng thái']], pay) + '</section>' : ''));
  };
  ACT['misa-in'] = () => {
    const S = A.S;
    if (S.invoices.some((v) => v.id === 'HĐ 0009588')) { A.toast('Báo cáo tuần này đã nhập rồi', 'warn'); return; }
    S.invoices.push({ id: 'HĐ 0009588', ncc: 'N1', date: A.day(-11), po: 'PO-0031', lines: [{ code: '203.09', qty: 200, price: 2590000 }], vat: 8, paid: false, batch: 'Tuần này' });
    S.sync.unshift({ at: A.now(), dir: 'MISA → App', how: 'FILE', ref: 'Báo cáo tuần', ok: true, msg: 'Nhập 1 hoá đơn đầu vào, tự gắn đơn PO-0031 theo nhà cung cấp và mã hàng' });
    A.log('Nhập báo cáo MISA', 'Báo cáo tuần', '', '1 hoá đơn'); A.save(); A.render(); A.toast('Đã nhập 1 hoá đơn từ báo cáo MISA', 'ok');
  };
  ACT['inv-link'] = (el) => { const v = A.S.invoices.find((x) => x.id === el.dataset.id); if (!el.value) return; v.po = el.value; A.log('Gắn hoá đơn vào đơn', v.id, '', el.value); A.save(); A.render(); };
  ACT['tt-new'] = (el) => {
    const S = A.S; const po = S.pos.find((p) => p.id === el.dataset.id);
    const invs = S.invoices.filter((v) => v.po === po.id && !v.paid);
    const amount = invs.reduce((s, v) => s + v.lines.reduce((a, l) => a + l.qty * l.price, 0) * (1 + v.vat / 100), 0);
    const id = A.next('TT');
    S.payments.push({ id, ncc: po.ncc, po: po.id, invoices: invs.map((v) => v.id), amount, status: 'Nháp', date: A.today(), t: A.tick() });
    A.submit('tt', id, 'Đề nghị thanh toán · ' + A.ncc(po.ncc).name + ' · ' + po.id, ['ketoan', 'tgd'], { supplier: A.ncc(po.ncc).name, po: po.id, invoices: invs.map((v) => v.id), amount: Math.round(amount), three_way_match: 'khớp' });
    A.save(); A.render(); A.toast('Đã trình đề nghị thanh toán ' + id, 'ok');
  };
  A.APPLY.tt = (o) => { o.status = 'Đã duyệt'; A.S.invoices.filter((v) => o.invoices.includes(v.id)).forEach((v) => { v.paid = true; }); };

  // ===== Xuất file MISA mẫu tạm
  A.UI = A.UI || {};
  const COLS = ['Ngày hạch toán', 'Ngày chứng từ', 'Số chứng từ', 'Diễn giải', 'Mã hàng', 'Tên hàng', 'Mã kho', 'ĐVT', 'Số lượng', 'Đơn giá', 'Thành tiền', 'TK Nợ', 'TK Có', 'Mã công trình', 'Khoản mục CP', 'Mã đối soát'];
  const rowsFor = (kind, docs) => {
    const st = A.stock(); const out = [];
    docs.forEach((d) => d.lines.forEach((l, i) => {
      let price = l.price;
      if (kind === 'xuat') { const e = (st.card[d.kho + '|' + l.code] || []).find((x) => x.ref === d.id); price = e ? e.price : 0; }
      const proj = kind === 'xuat' ? A.proj(d.proj) : A.proj((A.S.pos.find((p) => p.id === d.po) || {}).proj || 'A');
      out.push([A.d(d.date), A.d(d.date), d.id, kind === 'xuat' ? 'Xuất ' + l.code + ' cho ' + d.recv + ' · gói ' + d.goi : 'Nhập mua ' + l.code + ' theo ' + d.po, l.code, A.matName(l.code), d.kho, A.uom(l.code), l.qty, Math.round(price), Math.round(l.qty * price), kind === 'xuat' ? '154' : '152', kind === 'xuat' ? '152' : '331', proj.code, 'VL · Vật liệu trực tiếp', d.id + '-' + (i + 1)]);
    }));
    return out;
  };
  V['misa'] = (arg) => {
    const S = A.S; const tab = arg || 'xuat';
    const docs = tab === 'xuat' ? S.issues.filter((x) => !x.misa && x.status === 'Hoàn tất') : S.receipts.filter((x) => !x.misa && x.kind === 'Nhập theo đơn');
    const done = tab === 'xuat' ? S.issues.filter((x) => x.misa) : S.receipts.filter((x) => x.misa);
    const rows = rowsFor(tab, docs);
    const can = S.role === 'ketoan';
    const tbl = A.table(COLS.map((c) => [c, ['Số lượng', 'Đơn giá', 'Thành tiền'].includes(c) ? 'r' : '']), rows.map((r) => '<tr>' + r.map((v, i) => '<td' + ([8, 9, 10].includes(i) ? ' class="r"' : '') + '>' + ([9, 10].includes(i) ? A.m(v) : i === 8 ? A.n(v) : esc(v)) + '</td>').join('') + '</tr>'), 'compact nowrap');
    const hist = S.misaBatches.slice().reverse().map((b) => '<tr><td><b>' + b.id + '</b></td><td>' + A.d(b.date) + '</td><td>' + esc((b.issues || []).join(', ')) + '</td><td class="r">' + b.rows + '</td></tr>');
    return A.page('Xuất file sang MISA', 'Mỗi dòng có mã đối soát để không nhập trùng. Phiếu đã xuất sang MISA không xuất lại.', '',
      '<div class="banner orange"><b>Mẫu tạm.</b> Cột và tài khoản đang để theo thông lệ, chờ kế toán SENCO xác nhận mẫu nhập của MISA đang dùng rồi chỉnh lại cho khớp.</div>' +
      A.tabs(tab, [['xuat', 'Phiếu xuất kho', S.issues.filter((x) => !x.misa).length], ['nhap', 'Phiếu nhập mua', S.receipts.filter((x) => !x.misa && x.kind === 'Nhập theo đơn').length]], 'misa') +
      '<section class="card"><div class="chead"><div><h2>' + rows.length + ' dòng chờ xuất</h2><span class="mut">' + docs.length + ' phiếu chưa sang MISA</span></div>' + (can && rows.length ? '<div class="row"><button class="btn sm ghost" data-act="misa-copy" data-t="' + tab + '">Chép bảng để dán Excel</button><button class="btn sm" data-act="misa-mark" data-t="' + tab + '">Đánh dấu đã xuất</button></div>' : '') + '</div>' + tbl + (can ? '' : A.needRole(['ketoan'], 'xuất file MISA')) + '</section>' +
      '<section class="card"><div class="chead"><h2>Các lần đã xuất</h2><span class="mut">' + done.length + ' phiếu đã sang MISA</span></div>' + A.table([['Lần xuất'], ['Ngày'], ['Phiếu'], ['Số dòng', 'r']], hist) + '</section>');
  };
  ACT['misa-copy'] = (el) => {
    const t = el.dataset.t; const docs = t === 'xuat' ? A.S.issues.filter((x) => !x.misa && x.status === 'Hoàn tất') : A.S.receipts.filter((x) => !x.misa && x.kind === 'Nhập theo đơn');
    const tsv = [COLS.join('\t')].concat(rowsFor(t, docs).map((r) => r.join('\t'))).join('\n');
    A.copy(tsv, 'bảng MISA');
  };
  ACT['misa-mark'] = (el) => {
    const t = el.dataset.t; const docs = t === 'xuat' ? A.S.issues.filter((x) => !x.misa && x.status === 'Hoàn tất') : A.S.receipts.filter((x) => !x.misa && x.kind === 'Nhập theo đơn');
    const id = A.next('MS'); const n = rowsFor(t, docs).length;
    docs.forEach((d) => { d.misa = id; });
    A.S.misaBatches.push({ id, date: A.today(), rows: n, issues: docs.map((d) => d.id) });
    A.S.sync.unshift({ at: A.now(), dir: 'App → MISA', how: 'FILE', ref: id, ok: true, msg: n + ' dòng, ' + docs.length + ' phiếu' });
    A.log('Xuất file MISA', id, '', docs.length + ' phiếu'); A.save(); A.render(); A.toast('Đã đánh dấu ' + docs.length + ' phiếu, lần sau không xuất trùng', 'ok');
  };
})(window.A);
