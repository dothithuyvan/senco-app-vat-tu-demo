/* Đề nghị vật tư, báo giá và duyệt giá, đơn hàng, nhà cung cấp và hợp đồng khung. */
(function (A) {
  const V = A.V; const ACT = (A.ACT = A.ACT || {}); const esc = A.esc;
  const EDIT = ['Nháp', 'Trả lại'];

  // ===== Đề nghị vật tư: danh sách
  V['de-nghi'] = (arg) => {
    if (arg && arg.startsWith('ĐNVT')) return reqForm(arg);
    const S = A.S; const f = arg || 'tat-ca';
    const all = S.requests.filter((r) => A.inScope(r.proj));
    const map = { 'nhap': ['Nháp'], 'cho': ['Chờ duyệt', 'Chờ gửi Base'], 'duyet': ['Đã duyệt'], 'tra': ['Trả lại', 'Từ chối'] };
    const list = (map[f] ? all.filter((r) => map[f].includes(r.status)) : all).slice().sort((a, b) => (a.id < b.id ? 1 : -1));
    const rows = list.map((r) => { const an = A.analyze(r); return '<tr class="click" data-href="de-nghi/' + r.id + '"><td><b>' + esc(r.id) + '</b>' + (r.rev ? '<div class="mut sm">sửa lần ' + r.rev + '</div>' : '') + '</td><td>' + esc(A.proj(r.proj).short) + '<div class="mut sm">' + esc(A.goiLabel(r.proj, r.goi)) + '</div></td><td>' + esc(r.type || an.type) + '</td><td class="r">' + r.lines.length + '</td><td class="r">' + A.short(an.value) + '</td><td>' + A.d(r.date) + '</td><td>' + A.d(r.need) + (r.urg === 'Khẩn' ? ' <span class="fl fl-r">Khẩn</span>' : '') + '</td><td>' + esc(r.by) + '</td><td>' + A.badge(r.status) + '</td></tr>'; });
    const act = A.can('dn', 'L') ? '<button class="btn" data-act="new-req">Lập đề nghị</button>' : '';
    const cnt = (k) => all.filter((r) => map[k].includes(r.status)).length;
    return A.page('Đề nghị vật tư', 'Công trường xin vật tư theo gói thầu. Mỗi dòng so ngay với dự toán còn lại và tồn công trường, app tự chọn luồng duyệt.', act,
      A.tabs(f, [['tat-ca', 'Tất cả', all.length], ['nhap', 'Nháp', cnt('nhap')], ['cho', 'Chờ duyệt', cnt('cho')], ['duyet', 'Đã duyệt', cnt('duyet')], ['tra', 'Trả lại, từ chối', cnt('tra')]], 'de-nghi') +
      '<div class="card">' + A.table([['Số phiếu'], ['Dự án, gói'], ['Loại phiếu'], ['Dòng', 'r'], ['Giá trị', 'r'], ['Ngày lập'], ['Ngày cần'], ['Người lập'], ['Trạng thái']], rows) + '</div>');
  };
  ACT['new-req'] = () => {
    const projs = A.S.projects.filter((p) => A.inScope(p.id));
    const id = A.next('DN');
    A.S.requests.push({ id, proj: projs[0].id, goi: projs[0].goi[0].id, status: 'Nháp', date: A.today(), need: A.day(7), urg: 'Thường', by: A.role().person, byRole: A.S.role, lines: [], rev: 0, hist: [{ at: A.now(), who: A.role().person, act: 'Lập phiếu' }], t: A.tick() });
    A.log('Lập đề nghị', id, '', 'Nháp'); A.save(); A.go('de-nghi/' + id);
  };
  const R = (id) => A.S.requests.find((r) => r.id === id);
  const canEdit = (r) => EDIT.includes(r.status) && A.can('dn', 'L') && A.inScope(r.proj);
  const projStock = (st, p, c) => A.S.kho.filter((k) => k.proj === p).reduce((s, k) => s + A.onHand(st, k.id, c), 0);

  function reqForm(id) {
    const r = R(id); if (!r) return A.page('Không thấy phiếu', '', '', '');
    const S = A.S; const st = A.stock(); const ed = canEdit(r); const an = A.analyze(r);
    const p = A.proj(r.proj);
    const head = '<div class="fgrid four">' +
      '<label class="fld"><span>Dự án</span>' + (ed ? '<select data-act-change="rq-f" data-k="proj">' + S.projects.filter((x) => A.inScope(x.id)).map((x) => A.opt(x.id, x.short, r.proj)).join('') + '</select>' : '<b>' + esc(p.short) + '</b>') + '</label>' +
      '<label class="fld"><span>Gói thầu</span>' + (ed ? '<select data-act-change="rq-f" data-k="goi">' + p.goi.map((g) => A.opt(g.id, g.id + ' · ' + g.name, r.goi)).join('') + '</select>' : '<b>' + esc(A.goiLabel(r.proj, r.goi)) + '</b>') + '</label>' +
      '<label class="fld"><span>Ngày cần</span>' + (ed ? '<input type="date" data-act-change="rq-f" data-k="need" value="' + r.need + '">' : '<b>' + A.d(r.need) + '</b>') + '</label>' +
      '<label class="fld"><span>Mức độ</span>' + (ed ? '<select data-act-change="rq-f" data-k="urg">' + A.opt('Thường', 'Thường', r.urg) + A.opt('Khẩn', 'Khẩn', r.urg) + '</select>' : '<b>' + esc(r.urg) + '</b>') + '</label>' +
      '</div><label class="fld"><span>Mục đích sử dụng</span>' + (ed ? '<input data-act-change="rq-f" data-k="note" value="' + esc(r.note || '') + '" placeholder="VD: Phục vụ hạ ống đoạn K5 – K7">' : '<b>' + esc(r.note || '—') + '</b>') + '</label>';
    const sugg = [];
    const rows = an.rows.map((x, i) => {
      const l = x.l; const m = A.mat(l.code) || { name: '?', uom: '' };
      const led = x.led; const tonCT = projStock(st, r.proj, l.code); const tonKT = A.onHand(st, 'KT', l.code);
      if (tonKT > 0 && ['ok', 'vang', 'do'].includes(x.flag)) sugg.push('<li><b>' + esc(l.code) + '</b>: Kho tổng còn ' + A.n(tonKT) + ' ' + esc(m.uom) + ', có thể xin điều chuyển thay vì mua mới.</li>');
      const cls = { vang: 'row-y', do: 'row-r', ngoai: 'row-b', err: 'row-r' }[x.flag] || '';
      return '<tr class="' + cls + '"><td>' + A.matCell(l.code) + '</td><td>' + esc(m.uom) + '</td>' +
        '<td class="r">' + (led ? A.n(led.dt) : '—') + '</td><td class="r">' + (led ? A.n(led.duyet + led.giu) : '—') + '</td><td class="r b">' + (led ? A.n(led.conlai) : '—') + '</td><td class="r">' + A.n(tonCT) + '</td>' +
        '<td class="r">' + (ed ? '<input class="num" type="number" min="0" step="any" data-act-change="rq-qty" data-i="' + i + '" value="' + l.qty + '">' : '<b>' + A.n(l.qty) + '</b>') + '</td>' +
        '<td>' + A.flagBadge(x.flag) + '<div class="sm mut">' + esc(x.flag === 'ok' ? '' : x.msg) + '</div></td>' +
        '<td>' + (ed ? (x.flag === 'ok' ? '<span class="mut sm">Không cần</span>' : '<input data-act-change="rq-reason" data-i="' + i + '" value="' + esc(l.reason || '') + '" placeholder="' + (x.flag === 'ngoai' ? 'Căn cứ phát sinh' : 'Lý do vượt') + '">') : esc(l.reason || '')) + '</td>' +
        (ed ? '<td><button class="icon-btn" data-act="rq-del" data-i="' + i + '" aria-label="Xoá dòng">✕</button></td>' : '') + '</tr>';
    });
    const head2 = [['Vật tư'], ['ĐVT'], ['Dự toán', 'r'], ['Đã xin', 'r'], ['Còn lại', 'r'], ['Tồn CT', 'r'], ['SL xin', 'r'], ['Kiểm tra'], ['Lý do, căn cứ']].concat(ed ? [['']] : []);
    const estCodes = A.estLines(r.proj, r.goi).filter((l) => l.code).map((l) => l.code);
    const add = ed ? '<div class="addrow"><input list="dl-mat" id="rqAdd" placeholder="Gõ mã hoặc tên vật tư để thêm dòng"><datalist id="dl-mat">' + S.materials.filter((m) => m.st === 'Đang dùng').map((m) => '<option value="' + m.code + '">' + esc(m.name) + (estCodes.includes(m.code) ? ' · có trong dự toán gói' : ' · ngoài dự toán') + '</option>').join('') + '</datalist><input class="num" id="rqAddQ" type="number" min="0" step="any" placeholder="Số lượng"><button class="btn sm" data-act="rq-add">Thêm dòng</button><button class="btn sm ghost" data-act="rq-paste">Dán từ Excel</button></div>' : '';
    const flowNames = an.steps.map((s, i) => '<span class="stp' + (i === 0 ? ' me' : '') + '">' + esc(A.roleById(s).name) + '</span>').join('<i>→</i>');
    const errs = ed && an.errs.length ? '<ul class="errs">' + an.errs.map((e) => '<li>' + esc(e) + '</li>').join('') + '</ul>' : '';
    let acts = '';
    if (ed) acts = '<button class="btn ghost danger" data-act="rq-cancel" data-id="' + r.id + '">Huỷ phiếu</button><button class="btn" data-act="rq-submit" data-id="' + r.id + '">' + (r.status === 'Trả lại' ? 'Trình lại' : 'Trình duyệt') + '</button>';
    else if (r.status === 'Chờ gửi Base' && A.can('dn', 'L')) acts = '<button class="btn ghost danger" data-act="rq-cancel" data-id="' + r.id + '">Huỷ phiếu</button><a class="btn ghost" href="#dong-bo">Xem hàng chờ gửi</a>';
    else if (EDIT.includes(r.status) && !A.can('dn', 'L')) acts = A.needRole(['cht', 'kt'], 'lập đề nghị');
    const side = '<aside class="card side"><h3>Tóm tắt phiếu</h3><div class="sumrow"><span>Giá trị theo đơn giá dự toán</span><b>' + A.m(an.value) + '</b></div><div class="sumrow"><span>Loại phiếu</span><b>' + esc(an.type) + '</b></div><div class="sumrow col"><span>Luồng duyệt app chọn</span><div class="flow">' + flowNames + '</div></div>' +
      '<p class="mut sm">Từ ' + A.short(S.cfg.dnTGD) + ' hoặc có dòng vượt quá ' + S.cfg.vuot + '% thì phải tới Tổng GĐ. Người lập không tự chọn loại phiếu.</p>' + errs + '<div class="col-btns">' + acts + '</div></aside>';
    const ret = r.status === 'Trả lại' ? '<div class="banner violet"><b>Phiếu bị trả lại.</b> ' + esc(r.retNote || '') + ' Sửa xong bấm Trình lại, phiếu giữ nguyên số và tính lần sửa.</div>' : r.status === 'Từ chối' ? '<div class="banner red"><b>Phiếu bị từ chối.</b> ' + esc(r.retNote || '') + '</div>' : r.status === 'Chờ gửi Base' ? '<div class="banner orange"><b>Chưa gửi được sang Base.</b> Phiếu vẫn giữ phần dự toán, app đang tự gửi lại.</div>' : '';
    const sg = ed && sugg.length ? '<div class="banner blue"><b>Gợi ý trước khi mua</b><ul>' + sugg.join('') + '</ul></div>' : '';
    const hist = (r.hist || []).slice().reverse().map((h) => '<li><b>' + esc(h.act) + '</b> · ' + esc(h.who) + ' · ' + esc(h.at) + '</li>').join('');
    const titleRight = A.badge(r.status) + (r.rev ? ' <span class="mut sm">sửa lần ' + r.rev + '</span>' : '') + (r.base ? ' <a class="link" href="#base/' + r.base + '">' + r.base + ' trên Base</a>' : '');
    return '<div class="page"><a class="back" href="#de-nghi">← Danh sách đề nghị</a><div class="phead"><div><h1>' + esc(r.id) + '</h1><p class="sub">Lập ' + A.d(r.date) + ' · ' + esc(r.by) + '</p></div><div class="pact">' + titleRight + '</div></div>' + (A.journey ? A.journey(r) : '') + ret + sg +
      '<div class="split"><div><section class="card pad">' + head + '</section><section class="card"><div class="chead"><h2>Vật tư xin cấp</h2><div class="legend"><span class="fl fl-ok">Trong dự toán</span><span class="fl fl-y">Vượt ≤ ' + S.cfg.vuot + '%</span><span class="fl fl-r">Vượt > ' + S.cfg.vuot + '%</span><span class="fl fl-b">Ngoài dự toán</span></div></div>' + A.table(head2, rows, 'req') + add + '</section>' + (hist ? '<section class="card pad"><h3>Lịch sử phiếu</h3><ul class="hist">' + hist + '</ul></section>' : '') + '</div>' + side + '</div></div>';
  }
  const cur = () => R(A.route().arg);
  ACT['rq-f'] = (el) => { const r = cur(); r[el.dataset.k] = el.value; if (el.dataset.k === 'proj') r.goi = A.proj(r.proj).goi[0].id; A.save(); A.render(); };
  ACT['rq-qty'] = (el) => { const r = cur(); r.lines[+el.dataset.i].qty = parseFloat(el.value) || 0; A.save(); A.render(); };
  ACT['rq-reason'] = (el) => { const r = cur(); r.lines[+el.dataset.i].reason = el.value; A.save(); A.render(); };
  ACT['rq-del'] = (el) => { const r = cur(); r.lines.splice(+el.dataset.i, 1); A.save(); A.render(); };
  const addLine = (r, code, qty) => {
    const m = A.mat(code); if (!m) return 'Mã ' + code + ' chưa có trong danh mục';
    if (m.st !== 'Đang dùng') return 'Mã ' + code + ' đã ngừng dùng';
    const ex = r.lines.find((l) => l.code === code);
    if (ex) ex.qty = (+ex.qty || 0) + qty; else r.lines.push({ code, qty, reason: '' });
    return null;
  };
  ACT['rq-add'] = () => {
    const r = cur(); const v = document.getElementById('rqAdd').value.trim(); const code = v.split(' ')[0];
    const q = parseFloat(document.getElementById('rqAddQ').value) || 0;
    const err = addLine(r, code, q); if (err) { A.toast(err, 'warn'); return; }
    A.save(); A.render(); A.toast(r.lines.filter((l) => l.code === code).length && q ? 'Đã thêm ' + code : 'Đã thêm dòng, nhập số lượng', 'ok');
  };
  ACT['rq-paste'] = () => A.modal('Dán danh sách từ Excel', '<p class="mut">Hai cột: Mã vật tư · Số lượng. Mã trùng sẽ được cộng dồn.</p><textarea id="rqTxt" rows="6" class="mono">203.07\t120\n206.25\t4\n203.07\t30</textarea>', '<button class="btn ghost" data-act="close-modal">Thôi</button><button class="btn" data-act="rq-paste-ok">Thêm vào phiếu</button>');
  ACT['rq-paste-ok'] = () => {
    const r = cur(); const errs = []; let n = 0;
    document.getElementById('rqTxt').value.split(/\r?\n/).filter((x) => x.trim()).forEach((line) => { const c = line.split(/\t|;|,(?=\s*\d+\s*$)/); const e = addLine(r, c[0].trim(), parseFloat(String(c[1] || '0').replace(/\./g, '').replace(',', '.')) || 0); if (e) errs.push(e); else n++; });
    A.save(); A.close(); A.render(); A.toast('Đã thêm ' + n + ' dòng' + (errs.length ? ', bỏ qua ' + errs.length + ' dòng lỗi' : ''), errs.length ? 'warn' : 'ok');
  };
  ACT['rq-submit'] = (el) => {
    const r = R(el.dataset.id); const an = A.analyze(r);
    if (an.errs.length) { A.modal('Phiếu chưa trình được', '<ul class="errs">' + an.errs.map((e) => '<li>' + esc(e) + '</li>').join('') + '</ul>', '<button class="btn" data-act="close-modal">Sửa lại</button>'); return; }
    r.type = an.type; r.byRole = r.byRole || A.S.role; r.snap = A.today();
    (r.hist = r.hist || []).push({ at: A.now(), who: A.role().person, act: r.status === 'Trả lại' ? 'Trình lại sau sửa' : 'Trình duyệt' });
    const id = A.submit('dn', r.id, an.type + ' · ' + r.id, an.steps, { project: A.proj(r.proj).code, package: r.goi, type: an.type, value_by_estimate: Math.round(an.value), need_date: r.need, urgency: r.urg, revision: r.rev || 0, lines: an.rows.map((x) => ({ code: x.l.code, qty: x.l.qty, uom: A.uom(x.l.code), remaining: x.led ? x.led.conlai : null, flag: x.flag, reason: x.l.reason || '' })) });
    A.save(); A.render();
    A.toast(id ? 'Đã tạo ' + id + ' trên Base, chờ ' + A.roleById(an.steps[1]).name + ' duyệt' : 'Base chưa phản hồi, phiếu vào hàng chờ gửi lại', id ? 'ok' : 'warn');
  };
  ACT['rq-cancel'] = (el) => A.modal('Huỷ ' + el.dataset.id + '?', '<p>Phiếu chuyển sang Huỷ, không xoá. Phần dự toán đang giữ được nhả ra.</p>', '<button class="btn ghost" data-act="close-modal">Thôi</button><button class="btn danger" data-act="rq-cancel-ok" data-id="' + el.dataset.id + '">Huỷ phiếu</button>');
  ACT['rq-cancel-ok'] = (el) => { const r = R(el.dataset.id); const b = r.status; r.status = 'Huỷ'; A.S.queue = A.S.queue.filter((q) => q.ref !== r.id); (r.hist = r.hist || []).push({ at: A.now(), who: A.role().person, act: 'Huỷ phiếu' }); A.log('Huỷ đề nghị', r.id, b, 'Huỷ'); A.save(); A.close(); A.render(); };
  A.APPLY.dn = (o, b) => {
    o.status = 'Đã duyệt';
    (o.hist = o.hist || []).push({ at: A.now(), who: 'Base Request', act: 'Đã duyệt ' + b.id });
    o.lines.forEach((l) => { if (!A.inEst(o.proj, o.goi, l.code)) A.S.ps.push({ proj: o.proj, goi: o.goi, code: l.code, kl: +l.qty, price: (A.mat(l.code) || {}).price || 0, ref: o.id }); });
  };

  // ===== Báo giá và duyệt giá
  A.lastPrice = (c) => { const h = A.S.priceHistory.filter((x) => x.code === c).sort((a, b) => (a.date < b.date ? 1 : -1))[0]; return h ? h.price : null; };
  A.paTotal = (pa, nccId) => { const q = pa.quotes[nccId || pa.chosen]; if (!q) return 0; return pa.lines.reduce((s, l) => s + (+q.p[l.code] || 0) * l.qty, 0) + (+q.ship || 0); };
  const pool = () => {
    const S = A.S; const used = new Set();
    S.priceApprovals.filter((p) => p.status !== 'Huỷ' && p.status !== 'Từ chối').forEach((p) => p.lines.forEach((l) => used.add(l.dn + '|' + l.code)));
    S.pos.filter((p) => p.status !== 'Huỷ').forEach((p) => p.lines.forEach((l) => used.add(l.dn + '|' + l.code)));
    const out = [];
    S.requests.filter((r) => r.status === 'Đã duyệt').forEach((r) => r.lines.forEach((l) => { if (!used.has(r.id + '|' + l.code)) out.push({ dn: r.id, proj: r.proj, goi: r.goi, code: l.code, qty: +l.qty, need: r.need }); }));
    return out;
  };
  A.pool = pool;
  const contractFor = (c) => A.S.contracts.find((k) => k.to >= A.today() && k.prices.some((p) => p.code === c));
  V['bao-gia'] = (arg) => {
    if (arg && arg.startsWith('DG-')) return paForm(arg);
    const S = A.S; const pl = pool(); const canQ = A.can('po', 'Q');
    const pr = pl.map((x, i) => { const k = contractFor(x.code); return '<tr><td>' + (canQ ? '<input type="checkbox" class="pick" value="' + i + '" aria-label="Chọn dòng">' : '') + '</td><td><b>' + esc(x.dn) + '</b></td><td>' + esc(A.proj(x.proj).short) + ' · ' + esc(x.goi) + '</td><td>' + A.matCell(x.code) + '</td><td class="r">' + A.n(x.qty) + ' ' + esc(A.uom(x.code)) + '</td><td>' + A.d(x.need) + '</td><td>' + (k ? '<span class="fl fl-b">Có giá ' + esc(k.id) + '</span>' : '') + '</td></tr>'; });
    const list = S.priceApprovals.slice().reverse().map((p) => '<tr class="click" data-href="bao-gia/' + p.id + '"><td><b>' + p.id + '</b></td><td>' + esc(A.proj(p.proj).short) + '</td><td class="r">' + p.lines.length + '</td><td>' + Object.keys(p.quotes).length + ' nhà cung cấp</td><td>' + (p.chosen ? esc(A.ncc(p.chosen).name) : '—') + '</td><td class="r">' + A.short(A.paTotal(p)) + '</td><td>' + A.badge(p.status) + '</td></tr>');
    return A.page('Báo giá và duyệt giá', 'Gộp các dòng đề nghị đã duyệt, hỏi giá nhiều nhà cung cấp, so ba mức giá rồi trình duyệt giá. Mã có hợp đồng khung thì lên đơn thẳng theo giá hợp đồng.', '',
      '<section class="card"><div class="chead"><div><h2>Dòng đề nghị chờ hỏi giá</h2><span class="mut">' + pl.length + ' dòng đã duyệt chưa vào phiếu giá hay đơn hàng</span></div>' + (canQ ? '<div class="row"><button class="btn sm ghost" data-act="pool-contract">Lên đơn theo hợp đồng khung</button><button class="btn sm" data-act="pool-pa">Tạo phiếu duyệt giá</button></div>' : '') + '</div>' + A.table([[''], ['Đề nghị'], ['Dự án, gói'], ['Vật tư'], ['Số lượng', 'r'], ['Ngày cần'], ['']], pr) + (canQ ? '' : A.needRole(['mua'], 'hỏi giá')) + '</section>' +
      '<section class="card"><div class="chead"><h2>Phiếu duyệt giá</h2></div>' + A.table([['Số phiếu'], ['Dự án'], ['Dòng', 'r'], ['Báo giá'], ['Chọn'], ['Giá trị', 'r'], ['Trạng thái']], list) + '</section>');
  };
  const picked = () => { const pl = pool(); return Array.from(document.querySelectorAll('.pick:checked')).map((c) => pl[+c.value]); };
  ACT['pool-pa'] = () => {
    const ls = picked(); if (!ls.length) { A.toast('Chọn ít nhất một dòng', 'warn'); return; }
    if (new Set(ls.map((l) => l.proj)).size > 1) { A.toast('Mỗi phiếu duyệt giá cho một dự án', 'warn'); return; }
    const id = A.next('DG');
    const g = A.mat(ls[0].code).g; const nccs = A.S.ncc.filter((n) => n.groups.includes(g) && !n.black).slice(0, 2);
    const quotes = {}; nccs.forEach((n) => { quotes[n.id] = { p: {}, vat: 8, ship: 0, lead: 7, term: n.term }; });
    A.S.priceApprovals.push({ id, proj: ls[0].proj, status: 'Nháp', date: A.today(), by: A.role().person, lines: ls.map((l) => ({ dn: l.dn, proj: l.proj, goi: l.goi, code: l.code, qty: l.qty })), quotes, chosen: null, reason: '', t: A.tick() });
    A.log('Tạo phiếu duyệt giá', id, '', ls.length + ' dòng'); A.save(); A.go('bao-gia/' + id);
  };
  ACT['pool-contract'] = () => {
    const ls = picked(); if (!ls.length) { A.toast('Chọn các dòng có giá hợp đồng khung', 'warn'); return; }
    const k = contractFor(ls[0].code);
    if (!k || ls.some((l) => contractFor(l.code) !== k) || new Set(ls.map((l) => l.proj)).size > 1) { A.toast('Các dòng phải cùng một hợp đồng khung và một dự án', 'warn'); return; }
    const id = A.newPO(k.ncc, ls[0].proj, k.id, ls.map((l) => ({ code: l.code, qty: l.qty, price: k.prices.find((p) => p.code === l.code).price, proj: l.proj, goi: l.goi, dn: l.dn })));
    A.save(); A.go('don-hang/' + id); A.toast('Đã lên đơn ' + id + ', giá tự áp theo ' + k.id, 'ok');
  };
  const PA = (id) => A.S.priceApprovals.find((p) => p.id === id);
  function paForm(id) {
    const pa = PA(id); if (!pa) return A.page('Không thấy phiếu', '', '', '');
    const ed = pa.status === 'Nháp' && A.can('po', 'Q'); const nids = Object.keys(pa.quotes);
    const totals = {}; nids.forEach((n) => { totals[n] = A.paTotal(pa, n); });
    const valid = nids.filter((n) => pa.lines.every((l) => +pa.quotes[n].p[l.code] > 0));
    const best = valid.slice().sort((a, b) => totals[a] - totals[b])[0];
    const head = [['Vật tư'], ['SL', 'r'], ['Giá dự toán', 'r'], ['Giá lần trước', 'r']].concat(nids.map((n) => ['<label class="radio"><input type="radio" name="ch" data-act-change="pa-choose" value="' + n + '"' + (pa.chosen === n ? ' checked' : '') + (ed ? '' : ' disabled') + '> ' + esc(A.ncc(n).name.replace('Công ty ', '').replace('TNHH ', '').replace('CP ', '')) + '</label>', 'r ncc']));
    let anyRed = false;
    const rows = pa.lines.map((l) => {
      const dtp = A.dtPrice(l.proj, l.goi, l.code); const lp = A.lastPrice(l.code);
      const prices = nids.map((n) => +pa.quotes[n].p[l.code] || 0).filter((x) => x > 0); const low = Math.min.apply(null, prices);
      return '<tr><td>' + A.matCell(l.code) + '<div class="mut sm">' + esc(l.dn) + '</div></td><td class="r">' + A.n(l.qty) + ' ' + esc(A.uom(l.code)) + '</td><td class="r">' + A.m(dtp) + '</td><td class="r">' + (lp ? A.m(lp) : '—') + '</td>' + nids.map((n) => {
        const v = +pa.quotes[n].p[l.code] || 0;
        let fl = ''; if (v > dtp && lp && v > lp) { fl = 'cell-r'; if (n === pa.chosen) anyRed = true; } else if (v > dtp) fl = 'cell-y';
        return '<td class="r ' + fl + (v && v === low ? ' low' : '') + (n === pa.chosen ? ' chosen' : '') + '">' + (ed ? '<input class="num" type="number" min="0" step="any" data-act-change="pa-p" data-n="' + n + '" data-c="' + l.code + '" value="' + (v || '') + '" placeholder="Giá chào">' : A.m(v)) + '</td>';
      }).join('') + '</tr>';
    });
    const qf = (k, label, type) => '<tr class="meta"><td colspan="4">' + label + '</td>' + nids.map((n) => '<td class="r">' + (ed ? '<input class="num" ' + (type === 'txt' ? '' : 'type="number" step="any"') + ' data-act-change="pa-q" data-n="' + n + '" data-k="' + k + '" value="' + esc(pa.quotes[n][k]) + '">' : esc(pa.quotes[n][k])) + '</td>').join('') + '</tr>';
    rows.push(qf('vat', 'Thuế GTGT %'), qf('ship', 'Phí vận chuyển'), qf('lead', 'Thời gian giao (ngày)'), qf('term', 'Điều khoản thanh toán', 'txt'));
    rows.push('<tr class="tot"><td colspan="4">Tổng trước thuế, gồm vận chuyển</td>' + nids.map((n) => '<td class="r' + (n === best ? ' low' : '') + '">' + A.m(totals[n]) + '</td>').join('') + '</tr>');
    const notLowest = pa.chosen && best && pa.chosen !== best;
    const big = pa.chosen && totals[pa.chosen] >= A.S.cfg.dnTGD;
    const steps = ['mua'].concat(anyRed || big ? ['tgd'] : []);
    const addN = ed ? '<div class="addrow"><select id="paAddN">' + A.S.ncc.filter((n) => !nids.includes(n.id)).map((n) => '<option value="' + n.id + '"' + (n.black ? ' disabled' : '') + '>' + esc(n.name) + (n.black ? ' · danh sách đen' : '') + '</option>').join('') + '</select><button class="btn sm ghost" data-act="pa-addn">Thêm nhà cung cấp</button></div>' : '';
    const reason = (notLowest || anyRed) ? '<label class="fld"><span>' + (anyRed ? 'Giải trình giá cao hơn cả dự toán và lần trước' : 'Lý do không chọn giá thấp nhất') + '</span>' + (ed ? '<textarea rows="2" data-act-change="pa-reason">' + esc(pa.reason) + '</textarea>' : '<b>' + esc(pa.reason) + '</b>') + '</label>' : '';
    let acts = '';
    if (ed) acts = '<button class="btn" data-act="pa-submit" data-id="' + pa.id + '">Trình duyệt giá</button>';
    else if (pa.status === 'Đã duyệt' && A.can('po', 'Q')) { const has = A.S.pos.some((p) => p.src === pa.id && p.status !== 'Huỷ'); acts = has ? '<a class="btn ghost" href="#don-hang">Đã có đơn hàng</a>' : '<button class="btn" data-act="pa-po" data-id="' + pa.id + '">Lên đơn hàng</button>'; }
    const flow = steps.map((s) => '<span class="stp">' + esc(A.roleById(s).name) + '</span>').join('<i>→</i>');
    return '<div class="page"><a class="back" href="#bao-gia">← Báo giá</a><div class="phead"><div><h1>' + pa.id + '</h1><p class="sub">' + esc(A.proj(pa.proj).short) + ' · lập ' + A.d(pa.date) + ' · ' + esc(pa.by) + '</p></div><div class="pact">' + A.badge(pa.status) + (pa.base ? ' <a class="link" href="#base/' + pa.base + '">' + pa.base + '</a>' : '') + '</div></div>' +
      '<section class="card"><div class="chead"><h2>So giá</h2><div class="legend"><span class="fl fl-ok">Thấp nhất</span><span class="fl fl-y">Cao hơn giá dự toán</span><span class="fl fl-r">Cao hơn cả dự toán và lần trước</span></div></div>' + A.table(head, rows, 'cmp') + addN + '</section>' +
      '<section class="card pad">' + reason + '<div class="sumrow col"><span>Luồng duyệt giá</span><div class="flow">' + flow + '</div></div><p class="mut sm">Có dòng cao hơn cả giá dự toán và giá lần trước, hoặc tổng từ ' + A.short(A.S.cfg.dnTGD) + ', thì phải tới Tổng GĐ.</p><div class="row">' + acts + '</div></section></div>';
  }
  const curPA = () => PA(A.route().arg);
  ACT['pa-p'] = (el) => { const pa = curPA(); pa.quotes[el.dataset.n].p[el.dataset.c] = parseFloat(el.value) || 0; A.save(); A.render(); };
  ACT['pa-q'] = (el) => { const pa = curPA(); const k = el.dataset.k; pa.quotes[el.dataset.n][k] = k === 'term' ? el.value : parseFloat(el.value) || 0; A.save(); A.render(); };
  ACT['pa-choose'] = (el) => { const pa = curPA(); pa.chosen = el.value; A.save(); A.render(); };
  ACT['pa-reason'] = (el) => { curPA().reason = el.value; A.save(); };
  ACT['pa-addn'] = () => { const pa = curPA(); const n = document.getElementById('paAddN').value; if (!n) return; pa.quotes[n] = { p: {}, vat: 8, ship: 0, lead: 7, term: A.ncc(n).term }; A.save(); A.render(); };
  ACT['pa-submit'] = (el) => {
    const pa = PA(el.dataset.id);
    if (!pa.chosen) { A.toast('Chọn nhà cung cấp', 'warn'); return; }
    const q = pa.quotes[pa.chosen];
    if (pa.lines.some((l) => !(+q.p[l.code] > 0))) { A.toast('Nhà cung cấp được chọn còn thiếu giá', 'warn'); return; }
    const nids = Object.keys(pa.quotes).filter((n) => pa.lines.every((l) => +pa.quotes[n].p[l.code] > 0));
    const best = nids.sort((a, b) => A.paTotal(pa, a) - A.paTotal(pa, b))[0];
    const red = pa.lines.some((l) => { const v = +q.p[l.code]; const lp = A.lastPrice(l.code); return v > A.dtPrice(l.proj, l.goi, l.code) && lp && v > lp; });
    if ((best !== pa.chosen || red) && !String(pa.reason || '').trim()) { A.toast(red ? 'Ghi giải trình giá' : 'Ghi lý do không chọn giá thấp nhất', 'warn'); return; }
    const big = A.paTotal(pa) >= A.S.cfg.dnTGD;
    A.submit('gia', pa.id, 'Duyệt giá mua · ' + pa.id + ' · ' + A.ncc(pa.chosen).name, ['mua'].concat(red || big ? ['tgd'] : []), { supplier: A.ncc(pa.chosen).name, total_before_vat: Math.round(A.paTotal(pa)), lines: pa.lines.map((l) => ({ code: l.code, qty: l.qty, price: q.p[l.code] })) });
    A.save(); A.render(); A.toast('Đã trình duyệt giá', 'ok');
  };
  A.APPLY.gia = (o) => { o.status = 'Đã duyệt'; const q = o.quotes[o.chosen]; o.lines.forEach((l) => A.S.priceHistory.push({ code: l.code, ncc: o.chosen, price: +q.p[l.code], date: A.today(), proj: A.proj(o.proj).short })); };
  ACT['pa-po'] = (el) => {
    const pa = PA(el.dataset.id); const q = pa.quotes[pa.chosen];
    const id = A.newPO(pa.chosen, pa.proj, pa.id, pa.lines.map((l) => ({ code: l.code, qty: l.qty, price: +q.p[l.code], proj: l.proj, goi: l.goi, dn: l.dn })), q.lead);
    A.save(); A.go('don-hang/' + id); A.toast('Đã lên đơn ' + id, 'ok');
  };

  // ===== Đơn hàng
  A.poTotal = (po) => po.lines.reduce((s, l) => s + l.qty * l.price, 0);
  A.newPO = (ncc, proj, src, lines, lead) => {
    const id = A.next('PO'); const k = A.S.kho.filter((x) => x.proj === proj).pop() || A.S.kho[0];
    A.S.pos.push({ id, ncc, proj, kho: k.id, src, status: 'Nháp', date: A.today(), due: A.day(lead || 7), ver: 1, lines, t: A.tick() });
    A.log('Tạo đơn hàng', id, '', 'Nháp'); return id;
  };
  V['don-hang'] = (arg) => {
    if (arg && arg.startsWith('PO-')) return poForm(arg);
    const S = A.S;
    const rows = S.pos.filter((p) => A.inScope(p.proj)).slice().reverse().map((p) => {
      const rec = p.lines.reduce((s, l, i) => s + A.received(p.id, i), 0), ord = p.lines.reduce((s, l) => s + +l.qty, 0);
      const late = ['Đã gửi NCC', 'Giao một phần'].includes(p.status) && p.due < A.today();
      return '<tr class="click" data-href="don-hang/' + p.id + '"><td><b>' + p.id + '</b><div class="mut sm">từ ' + esc(p.src) + '</div></td><td>' + esc(A.ncc(p.ncc).name) + '</td><td>' + esc(A.proj(p.proj).short) + '</td><td class="r">' + A.short(A.poTotal(p)) + '</td><td>' + A.d(p.due) + (late ? ' <span class="fl fl-r">Trễ</span>' : '') + '</td><td><div class="bar g"><i style="width:' + Math.min(100, (rec / ord) * 100) + '%"></i></div><small>' + A.pct((rec / ord) * 100) + '</small></td><td>' + A.badge(p.status) + '</td></tr>';
    });
    return A.page('Đơn hàng', 'Mỗi đơn một nhà cung cấp, giá khoá theo giá đã duyệt hoặc hợp đồng khung. Đơn từ ' + A.short(S.cfg.poDuyet) + ' phải qua Tổng GĐ.', A.can('po', 'Q') ? '<a class="btn ghost" href="#bao-gia">Lên đơn từ giá đã duyệt</a>' : '', '<div class="card">' + A.table([['Số đơn'], ['Nhà cung cấp'], ['Dự án'], ['Giá trị', 'r'], ['Ngày giao'], ['Đã nhận'], ['Trạng thái']], rows) + '</div>');
  };
  const PO = (id) => A.S.pos.find((p) => p.id === id);
  function poForm(id) {
    const po = PO(id); if (!po) return A.page('Không thấy đơn', '', '', '');
    const S = A.S; const ed = po.status === 'Nháp' && A.can('po', 'Q'); const n = A.ncc(po.ncc);
    const total = A.poTotal(po); const vat = total * 0.08;
    const rows = po.lines.map((l, i) => {
      const rec = A.received(po.id, i); const dtp = A.dtPrice(l.proj, l.goi, l.code);
      return '<tr><td>' + A.matCell(l.code) + '<div class="mut sm">' + esc(l.dn || '') + ' · ' + esc(l.goi) + '</div></td><td class="r">' + (ed ? '<input class="num" type="number" min="0" step="any" data-act-change="po-q" data-i="' + i + '" value="' + l.qty + '">' : A.n(l.qty)) + ' ' + esc(A.uom(l.code)) + '</td><td class="r">' + A.m(l.price) + (l.price > dtp ? '<div><span class="fl fl-y">Cao hơn dự toán ' + A.pct((l.price / dtp - 1) * 100) + '</span></div>' : '') + '</td><td class="r">' + A.m(l.qty * l.price) + '</td><td class="r">' + A.n(rec) + '</td><td class="r">' + A.n(Math.max(0, l.qty - rec)) + '</td></tr>';
    });
    const big = total >= S.cfg.poDuyet;
    let acts = '';
    if (A.can('po', 'Q')) {
      if (po.status === 'Nháp') acts = '<button class="btn ghost danger" data-act="po-cancel" data-id="' + po.id + '">Huỷ đơn</button>' + (big ? '<button class="btn" data-act="po-submit" data-id="' + po.id + '">Trình Tổng GĐ duyệt đơn</button>' : '<button class="btn" data-act="po-send" data-id="' + po.id + '">Gửi nhà cung cấp</button>');
      else if (po.status === 'Đã duyệt') acts = '<button class="btn" data-act="po-send" data-id="' + po.id + '">Gửi nhà cung cấp</button>';
    }
    const info = '<div class="fgrid four"><label class="fld"><span>Nhà cung cấp</span><b>' + esc(n.name) + '</b><small>MST ' + esc(n.mst) + ' · ' + esc(n.contact) + '</small></label><label class="fld"><span>Kho nhận</span>' + (ed ? '<select data-act-change="po-f" data-k="kho">' + S.kho.filter((k) => !k.proj || k.proj === po.proj).map((k) => A.opt(k.id, k.name, po.kho)).join('') + '</select>' : '<b>' + esc(A.kho(po.kho).name) + '</b>') + '</label><label class="fld"><span>Ngày giao</span>' + (ed ? '<input type="date" data-act-change="po-f" data-k="due" value="' + po.due + '">' : '<b>' + A.d(po.due) + '</b>') + '</label><label class="fld"><span>Điều khoản thanh toán</span><b>' + esc(n.term) + '</b></label></div>';
    const late = ['Đã gửi NCC', 'Giao một phần'].includes(po.status) && po.due < A.today();
    const recs = S.receipts.filter((r) => r.po === po.id).map((r) => '<li><b>' + r.id + '</b> · ' + A.d(r.date) + ' · ' + r.lines.map((l) => A.n(l.qty) + ' ' + esc(A.uom(l.code)) + ' ' + esc(l.code)).join(', ') + '</li>').join('');
    return '<div class="page"><a class="back" href="#don-hang">← Đơn hàng</a><div class="phead"><div><h1>' + po.id + '</h1><p class="sub">' + esc(A.proj(po.proj).short) + ' · từ ' + esc(po.src) + ' · lập ' + A.d(po.date) + (po.ver > 1 ? ' · phiên bản ' + po.ver : '') + '</p></div><div class="pact">' + A.badge(po.status) + (po.base ? ' <a class="link" href="#base/' + po.base + '">' + po.base + '</a>' : '') + '</div></div>' +
      (late ? '<div class="banner red"><b>Giao trễ.</b> Hẹn ' + A.d(po.due) + ', còn hàng chưa về.</div>' : '') +
      '<section class="card pad">' + info + '</section><section class="card">' + A.table([['Vật tư'], ['Số lượng', 'r'], ['Đơn giá', 'r'], ['Thành tiền', 'r'], ['Đã nhận', 'r'], ['Còn thiếu', 'r']], rows) +
      '<div class="totals"><div><span>Cộng tiền hàng</span><b>' + A.m(total) + '</b></div><div><span>Thuế GTGT 8%</span><b>' + A.m(vat) + '</b></div><div class="big"><span>Tổng thanh toán</span><b>' + A.m(total + vat) + '</b></div></div></section>' +
      (recs ? '<section class="card pad"><h3>Phiếu nhập theo đơn</h3><ul class="hist">' + recs + '</ul></section>' : '') +
      '<div class="row end"><button class="btn ghost" data-act="po-print" data-id="' + po.id + '">Xem bản in đơn hàng</button>' + acts + '</div>' + (po.status === 'Nháp' && !A.can('po', 'Q') ? A.needRole(['mua'], 'lên đơn hàng') : '') + '</div>';
  }
  const curPO = () => PO(A.route().arg);
  ACT['po-q'] = (el) => {
    const po = curPO(); const l = po.lines[+el.dataset.i]; const v = parseFloat(el.value) || 0;
    const dn = A.S.requests.find((r) => r.id === l.dn); const appr = dn ? (dn.lines.find((x) => x.code === l.code) || {}).qty : null;
    if (appr != null && v > appr) { A.toast('Không đặt quá số đã duyệt (' + A.n(appr) + ')', 'warn'); A.render(); return; }
    l.qty = v; A.save(); A.render();
  };
  ACT['po-f'] = (el) => { curPO()[el.dataset.k] = el.value; A.save(); A.render(); };
  ACT['po-submit'] = (el) => { const po = PO(el.dataset.id); A.submit('po', po.id, 'Duyệt đơn hàng · ' + po.id + ' · ' + A.ncc(po.ncc).name, ['mua', 'tgd'], { supplier: A.ncc(po.ncc).name, total_before_vat: Math.round(A.poTotal(po)), delivery: po.due, warehouse: A.kho(po.kho).name }); A.save(); A.render(); A.toast('Đơn từ ' + A.short(A.S.cfg.poDuyet) + ' nên đã trình Tổng GĐ', 'ok'); };
  ACT['po-send'] = (el) => { const po = PO(el.dataset.id); const b = po.status; po.status = 'Đã gửi NCC'; po.sent = A.today(); A.log('Gửi đơn cho nhà cung cấp', po.id, b, 'Đã gửi NCC'); A.save(); A.render(); A.toast('Đã đánh dấu gửi ' + po.id + '. Bản demo không gửi thư thật.', 'ok'); };
  ACT['po-cancel'] = (el) => { const po = PO(el.dataset.id); po.status = 'Huỷ'; A.log('Huỷ đơn', po.id, 'Nháp', 'Huỷ'); A.save(); A.render(); };
  A.APPLY.po = (o) => { o.status = 'Đã duyệt'; };
  ACT['po-print'] = (el) => {
    const po = PO(el.dataset.id); const n = A.ncc(po.ncc); const total = A.poTotal(po);
    const rows = po.lines.map((l, i) => '<tr><td>' + (i + 1) + '</td><td>' + esc(l.code) + '</td><td>' + esc(A.matName(l.code)) + '</td><td>' + esc(A.uom(l.code)) + '</td><td class="r">' + A.n(l.qty) + '</td><td class="r">' + A.m(l.price) + '</td><td class="r">' + A.m(l.qty * l.price) + '</td></tr>').join('');
    A.modal('Bản in đơn hàng ' + po.id, '<div class="print"><div class="ph"><img src="logo.png" alt="SENCO"><div><b>CÔNG TY CỔ PHẦN SENCO</b><span>Bản demo · thông tin công ty minh hoạ</span></div></div><h2>ĐƠN ĐẶT HÀNG</h2><p class="center">Số ' + po.id + ' · ngày ' + A.d(po.date) + '</p><p><b>Bên bán:</b> ' + esc(n.name) + ' · MST ' + esc(n.mst) + '</p><p><b>Giao tại:</b> ' + esc(A.kho(po.kho).name) + ' · ' + esc(A.proj(po.proj).name) + '</p><p><b>Ngày giao:</b> ' + A.d(po.due) + ' · <b>Thanh toán:</b> ' + esc(n.term) + '</p><table class="t compact"><thead><tr><th>#</th><th>Mã</th><th>Tên hàng</th><th>ĐVT</th><th class="r">SL</th><th class="r">Đơn giá</th><th class="r">Thành tiền</th></tr></thead><tbody>' + rows + '</tbody></table><p class="r"><b>Cộng: ' + A.m(total) + ' · Thuế 8%: ' + A.m(total * 0.08) + ' · Tổng: ' + A.m(total * 1.08) + '</b></p><div class="sig"><div>Bên bán</div><div>Người lập</div><div>Đại diện SENCO</div></div></div><p class="mut sm">Bản demo chỉ xem trước bản in, không tải file. Bản thật xuất PDF theo mẫu của SENCO.</p>', '<button class="btn" data-act="close-modal">Đóng</button>', true);
  };

  // ===== Nhà cung cấp và hợp đồng khung
  V['hop-dong'] = (arg) => {
    const S = A.S; const tab = arg || 'ncc';
    const tabs = A.tabs(tab, [['ncc', 'Nhà cung cấp', S.ncc.length], ['hd', 'Hợp đồng khung', S.contracts.length]], 'hop-dong');
    let body;
    if (tab === 'ncc') {
      body = '<div class="card">' + A.table([['Nhà cung cấp'], ['MST'], ['Nhóm cung cấp'], ['Liên hệ'], ['Thanh toán'], ['Xếp hạng'], ['Công nợ', 'r']], S.ncc.map((n) => '<tr' + (n.black ? ' class="bad"' : '') + '><td><b>' + esc(n.name) + '</b>' + (n.black ? '<div><span class="fl fl-r">Danh sách đen</span> <span class="sm mut">' + esc(n.note) + '</span></div>' : '') + '</td><td>' + esc(n.mst) + '</td><td>' + n.groups.map((g) => '<span class="chip">' + g + ' ' + esc(A.GROUPS.find((x) => x.id === g).name) + '</span>').join(' ') + '</td><td>' + esc(n.contact) + '</td><td>' + esc(n.term) + '</td><td><span class="rank r' + n.rank + '">' + n.rank + '</span></td><td class="r">' + A.m(n.debt) + '</td></tr>')) + '<p class="foot mut">Nhà cung cấp trong danh sách đen không chọn được khi hỏi giá. Công nợ lấy từ báo cáo MISA hằng tuần.</p></div>';
    } else {
      body = S.contracts.map((k) => '<section class="card"><div class="chead"><div><h2>' + esc(k.id) + ' · ' + esc(A.ncc(k.ncc).name) + '</h2><span class="mut">' + esc(k.note) + ' · hiệu lực ' + A.d(k.from) + ' đến ' + A.d(k.to) + '</span></div>' + A.badge(k.to >= A.today() ? 'Đang hiệu lực' : 'Hết hạn', k.to >= A.today() ? 'green' : 'gray') + '</div>' + A.table([['Vật tư'], ['ĐVT'], ['Giá hợp đồng', 'r'], ['Giá dự toán tham khảo', 'r']], k.prices.map((p) => '<tr><td>' + A.matCell(p.code) + '</td><td>' + esc(A.uom(p.code)) + '</td><td class="r b">' + A.m(p.price) + '</td><td class="r">' + A.m(A.mat(p.code).price) + '</td></tr>')) + '</section>').join('') + '<p class="mut pad">Khi lên đơn cho mã có trong hợp đồng khung còn hiệu lực, app tự áp giá hợp đồng, không cần hỏi giá lại.</p>';
    }
    return A.page('Nhà cung cấp và hợp đồng khung', '', '', tabs + body);
  };
})(window.A);
