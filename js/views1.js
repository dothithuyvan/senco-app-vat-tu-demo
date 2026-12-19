/* Việc của tôi, Base Request mô phỏng, đồng bộ, nhật ký, quản trị. */
(function (A) {
  const V = A.V; const ACT = (A.ACT = A.ACT || {}); const esc = A.esc;

  // ===== Kịch bản demo
  A.SCRIPT = [
    { role: 'cht', go: 'de-nghi/ĐNVT-0147', t: 'Chỉ huy trưởng lập đề nghị', d: 'Mở phiếu ĐNVT-0147: mỗi dòng hiện dự toán, đã xin, còn lại, tồn công trường. App tự gắn cờ vượt, ngoài dự toán và chọn luồng duyệt. Bấm Trình duyệt.' },
    { role: 'gdda', go: 'base', t: 'Duyệt trên Base Request', d: 'Giám đốc dự án, P. Dự án – Đấu thầu, rồi Tổng GĐ lần lượt duyệt. Bước cuối bắn webhook về app, sổ luỹ kế cập nhật, mã ngoài dự toán thành dòng phát sinh.' },
    { role: 'mua', go: 'bao-gia', t: 'Mua hàng hỏi giá và duyệt giá', d: 'Gộp các dòng đã duyệt, nhập giá từng nhà cung cấp, so ba mức giá (dự toán, lần gần nhất, giá chào), chọn nhà cung cấp rồi trình duyệt giá.' },
    { role: 'mua', go: 'don-hang', t: 'Lên đơn hàng', d: 'Tạo đơn từ giá đã duyệt hoặc hợp đồng khung. Đơn từ 200 triệu phải qua Tổng GĐ, dưới ngưỡng gửi thẳng nhà cung cấp.' },
    { role: 'thukho', go: 'kho/nhap', t: 'Thủ kho nhập và xuất', d: 'Nhập kho theo đơn, nhận một phần được. Xuất cho tổ đội hoặc thầu phụ: app chặn khi vượt tồn hoặc vượt dự toán còn lại của gói.' },
    { role: 'ketoan', go: 'doi-chieu', t: 'Kế toán đối chiếu và xuất MISA', d: 'Nhập báo cáo MISA tuần, so đơn, phiếu nhập, hoá đơn. Dòng lệch tiền bị chặn thanh toán. Sau đó xuất file MISA mẫu tạm.' },
    { role: 'qt', go: 'quan-tri', t: 'Thử khi Base không phản hồi', d: 'Bật "Giả lập Base lỗi", trình một phiếu: phiếu nằm ở Chờ gửi Base và vào hàng chờ gửi lại. Tắt giả lập rồi gửi lại ở màn Đồng bộ.' }
  ];
  ACT['script'] = (el) => { const s = A.SCRIPT[+el.dataset.i]; A.S.role = s.role; A.save(); A.closeDrawer(); A.go(s.go); A.toast('Đang ở vai trò ' + A.role().name, 'ok'); };
  A.scriptHTML = () => '<ol class="script">' + A.SCRIPT.map((s, i) => '<li><div><b>' + esc(s.t) + '</b><span class="rl">' + esc(A.roleById(s.role).name) + '</span><p>' + esc(s.d) + '</p></div><button class="btn sm" data-act="script" data-i="' + i + '">Làm bước này</button></li>').join('') + '</ol>';

  // ===== Việc của tôi
  V['tong-quan'] = () => {
    const S = A.S; const r = A.role(); const st = A.stock();
    const mine = A.pendingFor(r.id);
    const cards = [];
    const item = (tone, title, sub, href, btn) => '<li class="todo ' + tone + '"><div><b>' + title + '</b><span>' + sub + '</span></div><a class="btn sm ghost" href="#' + href + '">' + (btn || 'Mở') + '</a></li>';
    mine.forEach((b) => cards.push(item('amber', esc(b.title), 'Chờ bạn duyệt trên Base ' + b.app + ' · lập ' + A.d(b.date), 'base/' + b.id, 'Duyệt')));
    if (['cht', 'kt'].includes(r.id)) {
      S.requests.filter((x) => A.inScope(x.proj) && ['Nháp', 'Trả lại'].includes(x.status)).forEach((x) => cards.push(item(x.status === 'Trả lại' ? 'violet' : 'gray', esc(x.id) + ' · ' + esc(x.status), x.status === 'Trả lại' ? 'Lý do trả: ' + esc(x.retNote || '') : esc(A.goiLabel(x.proj, x.goi)) + ' · ' + x.lines.length + ' dòng', 'de-nghi/' + x.id, 'Sửa')));
      S.loans.filter((x) => A.inScope(x.proj) && x.status === 'Đã duyệt' && x.to < A.today()).forEach((x) => cards.push(item('red', 'Máy quá hạn trả · ' + esc(x.m), 'Hạn trả ' + A.d(x.to), 'may-moc', 'Xem')));
    }
    if (['thukho', 'cht', 'kt'].includes(r.id)) {
      S.pos.filter((p) => ['Đã gửi NCC', 'Giao một phần'].includes(p.status) && A.khoScope(p.kho)).forEach((p) => cards.push(item(p.due < A.today() ? 'red' : 'blue', 'Chờ nhận hàng ' + esc(p.id), esc(A.ncc(p.ncc).name) + ' · hẹn ' + A.d(p.due) + (p.due < A.today() ? ' · đã quá hạn' : ''), 'kho/nhap', 'Nhập kho')));
      S.transfers.filter((t) => t.status === 'Đang đi' && A.khoScope(t.to)).forEach((t) => cards.push(item('blue', 'Hàng đang đi tới ' + esc(A.kho(t.to).name), esc(t.id) + ' · xuất ' + A.d(t.out), 'kho/dieu-chuyen', 'Nhận')));
    }
    if (r.id === 'mua') {
      const appr = S.requests.filter((x) => x.status === 'Đã duyệt');
      const inPa = new Set(); S.priceApprovals.forEach((p) => p.lines.forEach((l) => inPa.add(l.dn + l.code)));
      S.pos.filter((p) => p.src === 'HĐK-2026-03').forEach((p) => p.lines.forEach((l) => inPa.add(l.dn + l.code)));
      const open = []; appr.forEach((x) => x.lines.forEach((l) => { if (!inPa.has(x.id + l.code) && A.inEst(x.proj, x.goi, l.code)) open.push(l); }));
      if (open.length) cards.push(item('amber', open.length + ' dòng đề nghị đã duyệt chưa hỏi giá', 'Gộp vào một phiếu duyệt giá', 'bao-gia', 'Hỏi giá'));
      S.priceApprovals.filter((p) => p.status === 'Nháp').forEach((p) => cards.push(item('gray', 'Phiếu duyệt giá ' + esc(p.id) + ' đang nháp', 'Chưa chọn nhà cung cấp', 'bao-gia/' + p.id, 'Mở')));
      S.pos.filter((p) => p.status === 'Đã duyệt').forEach((p) => cards.push(item('blue', 'Đơn ' + esc(p.id) + ' đã duyệt, chưa gửi nhà cung cấp', esc(A.ncc(p.ncc).name), 'don-hang/' + p.id, 'Gửi')));
    }
    if (r.id === 'ketoan') {
      const nx = S.issues.filter((x) => !x.misa).length; if (nx) cards.push(item('amber', nx + ' phiếu xuất chưa đưa sang MISA', 'Xuất file theo mẫu tạm', 'misa', 'Xuất file'));
      cards.push(item('blue', 'Đối chiếu ba bên tuần này', 'Nhập báo cáo hoá đơn từ MISA rồi so với đơn và phiếu nhập', 'doi-chieu', 'Đối chiếu'));
    }
    if (r.id === 'qt' && S.queue.length) cards.push(item('red', S.queue.length + ' phiếu chưa gửi được sang Base', 'Đang thử lại theo lịch 1, 5, 15, 60 phút', 'dong-bo', 'Xem'));
    if (r.id === 'pvt') S.newCodes.filter((x) => x.status === 'Chờ duyệt').forEach((x) => cards.push(item('amber', 'Đề xuất mã mới · ' + esc(x.name), 'Chờ kiểm trùng trên Base Workflow', 'base/' + x.base, 'Duyệt')));
    if (r.id === 'qltb') S.loans.filter((x) => x.status === 'Chờ duyệt').forEach((x) => cards.push(item('amber', 'Phiếu mượn máy ' + esc(x.id), esc(A.S.machines.find((m) => m.id === x.m).name), 'base/' + x.base, 'Duyệt')));

    // số liệu nhanh trong phạm vi vai trò
    const reqs = S.requests.filter((x) => A.inScope(x.proj));
    const k1 = reqs.filter((x) => x.status === 'Chờ duyệt' || x.status === 'Chờ gửi Base').length;
    const k2 = S.pos.filter((p) => A.inScope(p.proj) && ['Đã gửi NCC', 'Giao một phần'].includes(p.status) && p.due < A.today()).length;
    let stockVal = 0; Object.values(st.bal).forEach((b) => { if (A.khoScope(b.k)) stockVal += b.v; });
    const transit = S.transfers.filter((t) => t.status === 'Đang đi').length;
    const kpis = '<div class="kpis">' + A.kpi('Đề nghị đang chờ duyệt', k1, 'đang giữ phần dự toán') + A.kpi('Đơn giao trễ', k2, 'quá ngày hẹn', k2 ? 'warn' : '') + A.kpi('Giá trị tồn trong phạm vi', A.short(stockVal), 'bình quân gia quyền') + A.kpi('Phiếu điều chuyển đang đi', transit, 'chưa tính tồn ở hai đầu') + '</div>';
    const hi = '<div class="hello"><div><span class="mut">Xin chào</span><h1>' + esc(r.person) + '</h1><p>' + esc(r.name) + ' · ' + esc(r.scope) + (r.price ? '' : ' · vai trò này không xem giá') + '</p></div><button class="btn ghost" data-act="open-drawer">Kịch bản demo</button></div>';
    return '<div class="page">' + hi + kpis + '<div class="grid2"><section class="card"><div class="chead"><h2>Cần bạn làm</h2><span class="mut">' + cards.length + ' việc</span></div>' + (cards.length ? '<ul class="todos">' + cards.join('') + '</ul>' : A.empty('Không có việc nào chờ vai trò này. Đổi vai trò ở góc trên để xem việc của người khác.')) + '</section><section class="card"><div class="chead"><h2>Kịch bản demo gợi ý</h2></div>' + A.scriptHTML() + '</section></div></div>';
  };

  // ===== Base Request mô phỏng
  V['base'] = (arg) => {
    if (arg && arg.startsWith('BR-')) return baseDetail(arg);
    const S = A.S; const f = arg || 'cho-toi';
    const mine = A.pendingFor(A.S.role);
    let list = S.base;
    if (f === 'cho-toi') list = mine; else if (f === 'dang-cho') list = S.base.filter((b) => b.status === 'Chờ duyệt'); else if (f === 'xong') list = S.base.filter((b) => b.status !== 'Chờ duyệt');
    const rows = list.map((b) => { const cur = b.steps.find((s) => s.status === 'Chờ duyệt'); return '<tr class="click" data-href="base/' + b.id + '"><td><b>' + b.id + '</b><div class="mut sm">' + b.app + '</div></td><td>' + esc(b.title) + '</td><td>' + A.d(b.date) + '</td><td>' + (cur ? esc(A.roleById(cur.role).name) : '—') + '</td><td>' + A.badge(b.status) + '</td></tr>'; });
    return A.page('Base Request và Workflow <span class="sim">mô phỏng</span>', 'Màn này đóng vai Base: app gửi phiếu sang bằng API, người duyệt bấm ở đây, kết quả bắn webhook về app. Luồng và con số là thật theo BA, chỉ phần gọi API là giả lập.', '',
      A.tabs(f, [['cho-toi', 'Chờ tôi duyệt', mine.length], ['dang-cho', 'Đang chờ duyệt'], ['xong', 'Đã xong'], ['tat-ca', 'Tất cả']], 'base') +
      '<div class="card">' + A.table([['Số phiếu Base'], ['Nội dung'], ['Ngày lập'], ['Đang chờ'], ['Trạng thái']], rows) + '</div>');
  };
  function baseDetail(id) {
    const b = A.S.base.find((x) => x.id === id); if (!b) return A.page('Không thấy phiếu', '', '', '');
    const obj = A.findObj(b.kind, b.ref);
    const cur = b.steps.find((s) => s.status === 'Chờ duyệt');
    const me = A.role();
    const timeline = '<ol class="steps">' + b.steps.map((s) => '<li class="' + ({ 'Đã duyệt': 'done', 'Đã lập': 'done', 'Đề xuất': 'done', 'Chờ duyệt': 'now', 'Trả lại': 'ret', 'Từ chối': 'rej' }[s.status] || '') + '"><b>' + esc(A.roleById(s.role).name) + '</b><span>' + esc(s.who || '') + (s.at ? ' · ' + esc(s.at) : '') + '</span>' + A.badge(s.status) + (s.note ? '<p class="note">' + esc(s.note) + '</p>' : '') + '</li>').join('') + '</ol>';
    let act = '';
    if (cur) {
      if (cur.role === me.id) act = '<div class="bact"><label>Ý kiến<textarea id="brNote" rows="2" placeholder="Ghi chú cho người lập (bắt buộc khi trả lại hoặc từ chối)"></textarea></label><div class="row"><button class="btn green" data-act="br" data-a="approve" data-id="' + b.id + '">Duyệt</button><button class="btn ghost" data-act="br" data-a="return" data-id="' + b.id + '">Trả lại</button><button class="btn ghost danger" data-act="br" data-a="reject" data-id="' + b.id + '">Từ chối</button></div></div>';
      else act = '<div class="hint">Bước này đang chờ ' + esc(A.roleById(cur.role).name) + '. <button class="link" data-act="as-role" data-role="' + cur.role + '">Chuyển sang vai trò này để duyệt</button></div>';
    }
    const fields = baseFields(b, obj);
    const back = obj ? '<a class="btn ghost sm" href="#' + A.appLink(b.kind, b.ref) + '">Mở phiếu trong app vật tư</a>' : '';
    return '<div class="page"><a class="back" href="#base">← Danh sách phiếu Base</a><div class="basebox"><div class="bhead"><span class="blogo">Base ' + b.app + '</span><span class="sim">mô phỏng</span></div><div class="bbody"><div class="btitle"><h1>' + esc(b.title) + '</h1>' + A.badge(b.status) + '</div><p class="mut">' + b.id + ' · tạo từ app vật tư lúc ' + A.d(b.date) + ' · mã phiếu gốc ' + esc(b.ref) + '</p>' + fields + '<h3>Các bước duyệt</h3>' + timeline + act + '<div class="row">' + back + '</div><details class="json"><summary>Dữ liệu app gửi sang Base (POST)</summary><pre>' + esc(JSON.stringify(b.payload || { ref: b.ref, note: 'Phiếu mẫu có sẵn, không lưu payload' }, null, 2)) + '</pre></details>' + (b.hook ? '<details class="json" open><summary>Webhook Base bắn về app</summary><pre>' + esc(JSON.stringify(b.hook, null, 2)) + '</pre></details>' : '') + '</div></div></div>';
  }
  A.baseFields = (b, obj) => baseFields(b, obj);
  A.appLink = (kind, ref) => ({ dn: 'de-nghi/' + ref, gia: 'bao-gia/' + ref, po: 'don-hang/' + ref, dck: 'kho/dieu-chuyen', tl: 'kho/hoan-tra', kk: 'kho/kiem-ke', mm: 'may-moc', ma: 'danh-muc/de-xuat', tt: 'doi-chieu', qt: 'quyet-toan', dt: 'du-toan/' + ref.split(':')[0], dc: 'du-toan/' + ref.split(':')[0] }[kind] || 'tong-quan');
  function baseFields(b, obj) {
    if (!obj) return '';
    const f = (k, v) => '<div><span>' + k + '</span><b>' + v + '</b></div>';
    if (b.kind === 'dn') {
      const an = A.analyze(obj);
      return '<div class="bf">' + f('Dự án', esc(A.proj(obj.proj).short)) + f('Gói thầu', esc(A.goiLabel(obj.proj, obj.goi))) + f('Loại phiếu', esc(an.type)) + f('Giá trị theo đơn giá dự toán', A.m(an.value)) + f('Ngày cần', A.d(obj.need)) + f('Người lập', esc(obj.by)) + '</div>' +
        A.table([['Mã'], ['Tên vật tư'], ['SL xin', 'r'], ['Còn lại dự toán', 'r'], ['Cờ'], ['Lý do']], an.rows.map((x) => '<tr><td><b>' + esc(x.l.code) + '</b></td><td>' + esc(A.matName(x.l.code)) + '</td><td class="r">' + A.n(x.l.qty) + ' ' + esc(A.uom(x.l.code)) + '</td><td class="r">' + (x.led ? A.n(x.led.conlai) : '—') + '</td><td>' + A.flagBadge(x.flag) + '</td><td>' + esc(x.l.reason || '') + '</td></tr>'), 'compact');
    }
    if (b.kind === 'gia') { const ch = obj.chosen ? A.ncc(obj.chosen).name : '—'; return '<div class="bf">' + f('Nhà cung cấp chọn', esc(ch)) + f('Giá trị', A.m(A.paTotal(obj))) + f('Số dòng', obj.lines.length) + f('Lý do chọn', esc(obj.reason || 'Giá thấp nhất')) + '</div>'; }
    if (b.kind === 'po') return '<div class="bf">' + f('Nhà cung cấp', esc(A.ncc(obj.ncc).name)) + f('Giá trị trước thuế', A.m(A.poTotal(obj))) + f('Kho nhận', esc(A.kho(obj.kho).name)) + f('Ngày giao', A.d(obj.due)) + '</div>';
    if (b.kind === 'mm') { const m = A.S.machines.find((x) => x.id === obj.m); return '<div class="bf">' + f('Máy', esc(m.name)) + f('Dự án', esc(A.proj(obj.proj).short)) + f('Từ ngày', A.d(obj.from)) + f('Đến ngày', A.d(obj.to)) + '</div>'; }
    if (b.kind === 'ma') return '<div class="bf">' + f('Tên đề xuất', esc(obj.name)) + f('Quy cách', esc(obj.spec)) + f('Nhóm', esc(obj.g)) + f('Đơn vị', esc(obj.uom)) + '</div>';
    if (b.kind === 'kk') return '<div class="bf">' + f('Kho', esc(A.kho(obj.kho).name)) + f('Số dòng lệch', obj.lines.filter((l) => l.real !== l.book).length) + '</div>';
    if (b.kind === 'dt' || b.kind === 'dc') return '<div class="bf">' + f('Dự án', esc(A.proj(b.ref.split(':')[0]).short)) + f('Phiên bản', 'v' + obj.v) + f('Loại', esc(obj.kind)) + f('Ghi chú', esc(obj.note || '')) + '</div>';
    if (b.kind === 'dck' || b.kind === 'tl') return '<div class="bf">' + f('Từ kho', esc(A.kho(obj.from || obj.kho).name)) + f('Đến', esc(obj.to ? (A.kho(obj.to) ? A.kho(obj.to).name : obj.to) : '—')) + f('Lý do', esc(obj.reason || '')) + '</div>';
    if (b.kind === 'tt') return '<div class="bf">' + f('Nhà cung cấp', esc(A.ncc(obj.ncc).name)) + f('Số tiền', A.m(obj.amount)) + f('Hoá đơn', esc(obj.invoices.join(', '))) + '</div>';
    if (b.kind === 'qt') return '<div class="bf">' + f('Thầu phụ', esc(obj.tp)) + f('Vật tư', esc(obj.code)) + '</div>';
    return '';
  }
  ACT['br'] = (el) => {
    const note = (document.getElementById('brNote') || {}).value || '';
    const a = el.dataset.a;
    if (a !== 'approve' && !note.trim()) { A.toast('Ghi ý kiến trước khi trả lại hoặc từ chối', 'warn'); return; }
    A.act(el.dataset.id, a, note.trim());
    A.save(); A.render();
    const b = A.S.base.find((x) => x.id === el.dataset.id);
    A.toast(b.status === 'Chờ duyệt' ? 'Đã duyệt bước này, phiếu chuyển sang ' + A.roleById(b.steps.find((s) => s.status === 'Chờ duyệt').role).name : 'Base đã bắn kết quả "' + b.status + '" về app', 'ok');
  };
  ACT['as-role'] = (el) => { A.S.role = el.dataset.role; A.save(); A.render(); A.toast('Đang ở vai trò ' + A.role().name, 'ok'); };

  // ===== Đồng bộ
  V['dong-bo'] = () => {
    const S = A.S;
    const q = S.queue.map((x) => '<tr><td><b>' + esc(x.ref) + '</b></td><td>' + esc(A.KIND[x.kind].name) + '</td><td class="r">' + x.tries + '/6</td><td>' + esc(x.err) + '</td><td>' + esc(x.last) + '</td><td>' + esc(x.next) + '</td><td><button class="btn sm" data-act="retry" data-id="' + x.id + '">Gửi lại ngay</button></td></tr>');
    const log = S.sync.slice(0, 60).map((x) => '<tr><td class="nw">' + esc(x.at) + '</td><td>' + esc(x.dir) + '</td><td><code>' + esc(x.how) + '</code></td><td><b>' + esc(x.ref) + '</b></td><td>' + (x.ok ? A.badge('Thành công', 'green') : A.badge('Lỗi', 'red')) + '</td><td>' + esc(x.msg) + '</td></tr>');
    return A.page('Đồng bộ với Base', 'Khi Base không phản hồi, phiếu vẫn lưu trong app ở trạng thái Chờ gửi Base, giữ phần dự toán và tự thử lại sau 1, 5, 15, 60 phút, tối đa 6 lần, rồi báo quản trị app.', S.cfg.baseFail ? '<span class="bd bd-red">Đang giả lập Base lỗi</span>' : '',
      '<section class="card"><div class="chead"><h2>Hàng chờ gửi lại</h2><span class="mut">' + S.queue.length + ' phiếu</span></div>' + A.table([['Phiếu'], ['Loại'], ['Lần thử', 'r'], ['Lỗi gần nhất'], ['Lúc'], ['Thử tiếp'], ['']], q) + '</section>' +
      '<section class="card"><div class="chead"><h2>Nhật ký gọi API và webhook</h2></div>' + A.table([['Lúc'], ['Chiều'], ['Kiểu'], ['Phiếu'], ['Kết quả'], ['Chi tiết']], log) + '</section>');
  };
  ACT['retry'] = (el) => { const ok = A.retry(el.dataset.id); A.save(); A.render(); A.toast(ok ? 'Đã gửi sang Base' : 'Base vẫn chưa phản hồi, phiếu giữ trong hàng chờ', ok ? 'ok' : 'warn'); };

  // ===== Nhật ký
  V['nhat-ky'] = () => {
    const rows = A.S.audit.slice(0, 200).map((x) => '<tr><td class="nw">' + esc(x.at) + '</td><td>' + esc(x.who) + '</td><td>' + esc(x.act) + '</td><td><b>' + esc(x.obj) + '</b></td><td>' + esc(x.before) + '</td><td>' + esc(x.after) + '</td></tr>');
    return A.page('Nhật ký thay đổi', 'Mọi lần tạo, sửa, trình, duyệt, xuất file đều ghi lại ai, lúc nào, trước và sau. Nhật ký không ai xoá được, kể cả quản trị app.', '<input class="search" placeholder="Tìm theo phiếu, người, thao tác" data-filter="audit">', '<div class="card" id="audit">' + A.table([['Lúc'], ['Người làm'], ['Thao tác'], ['Đối tượng'], ['Trước'], ['Sau']], rows) + '</div>');
  };

  // ===== Quản trị
  V['quan-tri'] = (arg) => {
    const S = A.S; const c = S.cfg; const tab = arg || 'quyen';
    const tabs = A.tabs(tab, [['quyen', 'Ma trận phân quyền'], ['nguong', 'Ngưỡng và luồng duyệt'], ['he-thong', 'Giả lập và dữ liệu']], 'quan-tri');
    let body = '';
    if (tab === 'quyen') {
      const lv = (p) => ({ Q: '<span class="pm q">Quản lý</span>', L: '<span class="pm l">Lập</span>', X: '<span class="pm x">Xem</span>', 'X*': '<span class="pm x">Xem KL</span>', C: '<span class="pm c">Cài đặt</span>', '-': '<span class="pm n">—</span>' }[p] || p);
      const rows = A.ROLES.map((r) => '<tr' + (r.id === S.role ? ' class="me"' : '') + '><td><b>' + esc(r.name) + '</b><div class="mut sm">' + esc(r.person) + '</div></td><td>' + esc(r.scope) + '</td><td>' + lv(r.p.dm) + '</td><td>' + lv(r.p.dt) + '</td><td>' + lv(r.p.dn) + '</td><td>' + lv(r.p.po) + '</td><td>' + lv(r.p.kho) + '</td><td>' + lv(r.p.may) + '</td><td>' + (r.price ? '✓' : '<span class="mut">Không</span>') + '</td><td class="sm">' + esc(r.approves) + '</td></tr>');
      body = '<div class="card">' + A.table([['Vai trò'], ['Phạm vi dữ liệu'], ['Danh mục'], ['Dự toán'], ['Đề nghị'], ['Báo giá, đơn'], ['Kho'], ['Máy'], ['Xem giá'], ['Duyệt trên Base']], rows) + '<p class="foot mut">Xem KL: thấy khối lượng dự toán, không thấy tiền. Vai trò không xem giá thì mọi màn hình và file xuất đều ẩn đơn giá, thành tiền. Kỹ thuật công trường dùng chung quyền Chỉ huy trưởng.</p></div>';
    } else if (tab === 'nguong') {
      const inp = (k, label, unit, note) => '<label class="fld"><span>' + label + '</span><div class="iu"><input type="number" step="any" data-cfg="' + k + '" value="' + c[k] + '"' + (A.isAdmin() ? '' : ' disabled') + '><em>' + unit + '</em></div><small>' + note + '</small></label>';
      const flows = [
        ['Đề nghị vật tư', 'Trong dự toán, dưới ' + A.short(c.dnTGD), 'Chỉ huy trưởng → GĐ dự án'],
        ['Đề nghị vật tư', 'Trong dự toán, từ ' + A.short(c.dnTGD), 'Chỉ huy trưởng → GĐ dự án → P. Dự án – Đấu thầu → Tổng GĐ'],
        ['Đề nghị vật tư', 'Có dòng vượt ≤ ' + c.vuot + '% (cần lý do)', 'Chỉ huy trưởng → GĐ dự án → P. Dự án – Đấu thầu'],
        ['Đề nghị vật tư vượt dự toán', 'Có dòng vượt > ' + c.vuot + '%', 'Chỉ huy trưởng → GĐ dự án → P. Dự án – Đấu thầu → Tổng GĐ'],
        ['Đề nghị vật tư phát sinh', 'Có mã ngoài dự toán', 'Chỉ huy trưởng → GĐ dự án → P. Dự án – Đấu thầu (→ Tổng GĐ nếu từ ' + A.short(c.dnTGD) + ')'],
        ['Duyệt giá mua', 'Có dòng cao hơn cả giá dự toán và giá lần trước, hoặc từ ' + A.short(c.dnTGD), 'Mua hàng → Tổng GĐ'],
        ['Duyệt đơn hàng', 'Đơn từ ' + A.short(c.poDuyet), 'Mua hàng → Tổng GĐ (dưới ngưỡng gửi thẳng)'],
        ['Điều chuyển liên dự án', 'Kho thuộc hai dự án khác nhau', 'Thủ kho → GĐ dự án'],
        ['Chênh lệch kiểm kê', 'Có dòng lệch', 'Thủ kho → Kế toán (→ GĐ dự án nếu giảm)'],
        ['Mượn máy', 'Mọi phiếu', 'Người mượn → Quản lý thiết bị'],
        ['Cấp mã vật tư mới', 'Base Workflow', 'Người đề xuất → Phòng Vật tư'],
        ['Đề nghị thanh toán', 'Sau đối chiếu ba bên khớp', 'Kế toán → Tổng GĐ']
      ];
      body = '<div class="card pad"><h2>Ngưỡng</h2>' + (A.isAdmin() ? '' : '<p class="hint">Chỉ Quản trị app sửa ngưỡng. <button class="link" data-act="as-role" data-role="qt">Chuyển sang Quản trị app</button></p>') + '<div class="fgrid">' +
        inp('vuot', 'Ngưỡng vượt dự toán mỗi dòng', '%', 'Đến ngưỡng: cờ vàng, ghi lý do. Quá ngưỡng: cờ đỏ, luồng vượt dự toán.') +
        inp('dnTGD', 'Giá trị đề nghị phải tới Tổng GĐ', 'đồng', 'Tính theo đơn giá dự toán nhân số lượng.') +
        inp('poDuyet', 'Giá trị đơn hàng phải duyệt', 'đồng', 'Dưới ngưỡng gửi thẳng vì giá đã duyệt ở bước báo giá.') +
        inp('dungSai', 'Dung sai nhận hàng', '%', 'Nhận vượt số đặt trong mức này vẫn cho nhập.') +
        inp('chuaMa', 'Tỷ lệ dòng chưa cấp mã cho phép trình dự toán', '%', 'Dự toán còn nhiều dòng chưa có mã thì chưa cho trình.') +
        inp('hhThauPhu', 'Hao hụt cho phép khi quyết toán thầu phụ', '%', 'Áp mặc định, sửa được theo từng hợp đồng.') +
        '</div>' + (A.isAdmin() ? '<button class="btn" data-act="save-cfg">Lưu ngưỡng</button>' : '') + '</div><div class="card"><div class="chead"><h2>Loại phiếu và luồng trên Base</h2><span class="mut">App chọn loại phiếu, người lập không tự chọn</span></div>' + A.table([['Loại phiếu'], ['Khi nào'], ['Các bước duyệt']], flows.map((f) => '<tr><td><b>' + esc(f[0]) + '</b></td><td>' + f[1] + '</td><td>' + esc(f[2]) + '</td></tr>')) + '</div>';
    } else {
      body = '<div class="grid2"><div class="card pad"><h2>Giả lập Base lỗi</h2><p class="mut">Bật để thử khi Base Request không phản hồi: phiếu trình đi sẽ nằm ở Chờ gửi Base và vào hàng chờ gửi lại.</p><label class="sw"><input type="checkbox" data-act="toggle-fail"' + (c.baseFail ? ' checked' : '') + '><span></span>' + (c.baseFail ? 'Đang bật' : 'Đang tắt') + '</label></div><div class="card pad"><h2>Dữ liệu mẫu</h2><p class="mut">Dữ liệu của bản demo lưu trong trình duyệt này. Đặt lại để về đúng bộ dữ liệu ban đầu.</p><button class="btn ghost danger" data-act="ask-reset">Đặt lại dữ liệu mẫu</button></div><div class="card pad"><h2>Cách tính giá xuất kho</h2><p>' + esc(c.giaXuat) + ', tính riêng từng kho.</p><p class="mut">Hàng đang đi trên đường không tính vào tồn khả dụng ở kho đi lẫn kho đến.</p></div><div class="card pad"><h2>Mã dự án</h2><p class="mut">Mã dự án nhập tay trong app, khớp mã trên MS Project. Chỉ quản trị app tạo và sửa dự án.</p></div></div>';
    }
    return A.page('Phân quyền và cài đặt', 'Ai thấy gì, làm gì, ngưỡng nào đổi luồng duyệt.', '', tabs + body);
  };
  ACT['save-cfg'] = () => {
    document.querySelectorAll('[data-cfg]').forEach((i) => { const k = i.dataset.cfg; const v = parseFloat(i.value); if (!isNaN(v) && v >= 0 && v !== A.S.cfg[k]) { A.log('Đổi ngưỡng', k, A.S.cfg[k], v); A.S.cfg[k] = v; } });
    A.save(); A.render(); A.toast('Đã lưu ngưỡng, các phiếu mới tính theo ngưỡng này', 'ok');
  };
  ACT['toggle-fail'] = (el) => { A.S.cfg.baseFail = el.checked; A.log('Giả lập Base lỗi', 'Cài đặt', !el.checked ? 'Bật' : 'Tắt', el.checked ? 'Bật' : 'Tắt'); A.save(); A.render(); A.toast(el.checked ? 'Đã bật giả lập: phiếu trình sau đây sẽ chờ gửi lại' : 'Đã tắt giả lập', el.checked ? 'warn' : 'ok'); };
  ACT['ask-reset'] = () => A.modal('Đặt lại dữ liệu mẫu?', '<p>Mọi phiếu bạn đã tạo trong bản demo này sẽ mất, dữ liệu về như lúc mới mở.</p>', '<button class="btn ghost" data-act="close-modal">Thôi</button><button class="btn danger" data-act="do-reset">Đặt lại</button>');
  ACT['do-reset'] = () => { A.reset(); A.close(); A.go('tong-quan'); A.toast('Đã đặt lại dữ liệu mẫu', 'ok'); };
})(window.A);
