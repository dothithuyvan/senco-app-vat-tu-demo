/* Dự án, danh mục vật tư, dự toán nhiều phiên bản và sổ luỹ kế. */
(function (A) {
  const V = A.V; const ACT = (A.ACT = A.ACT || {}); const esc = A.esc;

  // ===== Dự án
  V['du-an'] = () => {
    const S = A.S;
    const cards = S.projects.filter((p) => A.inScope(p.id)).map((p) => {
      const ver = A.estVer(p.id);
      const val = ver ? ver.lines.reduce((s, l) => s + A.tongKL(l) * l.price, 0) : 0;
      const khos = S.kho.filter((k) => k.proj === p.id).map((k) => '<span class="chip">' + esc(k.name) + '</span>').join('');
      return '<section class="card"><div class="chead"><div><h2>' + esc(p.name) + '</h2><span class="mut">Mã dự án ' + esc(p.code) + ' · khởi công ' + A.d(p.start) + '</span></div><a class="btn sm ghost" href="#du-toan/' + p.id + '">Mở dự toán</a></div>' +
        '<div class="kpis sm">' + A.kpi('Dự toán vật tư hiệu lực', A.short(val), ver ? 'phiên bản v' + ver.v : 'chưa có') + A.kpi('Gói thầu', p.goi.length) + A.kpi('Kho công trường', S.kho.filter((k) => k.proj === p.id).length) + '</div>' +
        A.table([['Hạng mục'], ['Gói thầu'], ['Số dòng dự toán', 'r']], p.goi.map((g) => '<tr><td>' + esc(S.HM[g.hm] || g.hm) + '</td><td><b>' + esc(g.id) + '</b> · ' + esc(g.name) + '</td><td class="r">' + (ver ? ver.lines.filter((l) => l.goi === g.id).length : 0) + '</td></tr>')) +
        '<div class="row pad">' + khos + '</div></section>';
    }).join('');
    const kho = '<section class="card"><div class="chead"><h2>Danh sách kho</h2></div>' + A.table([['Mã kho'], ['Tên kho'], ['Loại'], ['Dự án'], ['Thủ kho']], S.kho.map((k) => '<tr><td><b>' + esc(k.id) + '</b></td><td>' + esc(k.name) + '</td><td>' + esc(k.type) + '</td><td>' + (k.proj ? esc(A.proj(k.proj).short) : 'Dùng chung') + '</td><td>' + esc(k.keeper) + '</td></tr>')) + '</section>';
    const act = A.isAdmin() ? '<button class="btn" data-act="new-proj">Thêm dự án</button>' : '';
    return A.page('Dự án và gói thầu', 'Mã dự án nhập tay, khớp mã trên MS Project. Chỉ quản trị app tạo và sửa dự án, hạng mục, gói thầu, kho.', act, cards + kho);
  };
  ACT['new-proj'] = () => A.modal('Thêm dự án', '<div class="fgrid"><label class="fld"><span>Mã dự án (theo MS Project)</span><input id="npCode" placeholder="VD: SC-C"></label><label class="fld"><span>Tên dự án</span><input id="npName" placeholder="Dự án C · ..."></label></div><p class="mut sm">Bản demo tạo sẵn 4 gói theo khung dự toán: Tuyến ống, Xây dựng bể, Thiết bị công nghệ, Điện. Dự toán của dự án mới do P. Dự án – Đấu thầu nhập.</p>', '<button class="btn ghost" data-act="close-modal">Thôi</button><button class="btn" data-act="save-proj">Tạo dự án</button>');
  ACT['save-proj'] = () => {
    const code = document.getElementById('npCode').value.trim(); const name = document.getElementById('npName').value.trim();
    if (!code || !name) { A.toast('Nhập đủ mã và tên dự án', 'warn'); return; }
    if (A.S.projects.some((p) => p.code.toLowerCase() === code.toLowerCase())) { A.toast('Mã dự án đã có', 'warn'); return; }
    const id = 'P' + (A.S.projects.length + 1);
    A.S.projects.push({ id, code, name, short: name.split('·')[0].trim(), start: A.today(), goi: [{ id: '01-TO', hm: 'CN', name: 'Tuyến ống' }, { id: '02-BE', hm: 'XD', name: 'Xây dựng bể' }, { id: '03-TB', hm: 'CN', name: 'Thiết bị công nghệ' }, { id: '04-DL', hm: 'ĐI', name: 'Điện' }] });
    A.S.estimates.push({ proj: id, versions: [] });
    A.log('Tạo dự án', code, '', name); A.save(); A.close(); A.render(); A.toast('Đã tạo dự án ' + code, 'ok');
  };

  // ===== Danh mục vật tư
  V['danh-muc'] = (arg) => {
    const S = A.S; const tab = arg || 'ma';
    const chua = []; S.estimates.forEach((e) => e.versions.filter((v) => v.status !== 'Hết hiệu lực').forEach((v) => v.lines.filter((l) => !l.code).forEach((l) => chua.push({ e, v, l }))));
    const tabs = A.tabs(tab, [['ma', 'Mã vật tư', S.materials.length], ['chua-ma', 'Dòng chưa cấp mã', chua.length], ['de-xuat', 'Đề xuất mã mới', S.newCodes.filter((x) => x.status === 'Chờ duyệt').length], ['quy-tac', 'Quy tắc mã']], 'danh-muc');
    let body = '';
    if (tab === 'ma') {
      const rows = S.materials.map((m) => '<tr data-g="' + m.g + '"><td><b>' + esc(m.code) + '</b></td><td>' + esc(m.name) + (m.reserve ? ' <span class="fl fl-y">Dự phòng</span>' : '') + '</td><td>' + esc(A.S.GROUPS ? '' : '') + esc((A.GROUPS.find((g) => g.id === m.g) || {}).name) + '</td><td>' + esc(m.uom) + '</td><td class="sm">' + m.alt.map((a) => '1 ' + esc(a.u) + ' = ' + A.n(a.f) + ' ' + esc(m.uom)).join('<br>') + '</td><td>' + (m.serial ? 'Theo serial' : m.lot ? 'Theo lô' : '—') + '</td><td class="r">' + A.m(m.price) + '</td><td>' + A.badge(m.st) + (A.can('dm', 'Q') ? ' <button class="link sm" data-act="mat-toggle" data-c="' + m.code + '">' + (m.st === 'Đang dùng' ? 'Ngừng' : 'Dùng lại') + '</button>' : '') + '</td></tr>');
      body = '<div class="card"><div class="toolbar"><input class="search" placeholder="Tìm mã hoặc tên" data-filter="mat-tb"><select data-filter-g="mat-tb"><option value="">Mọi nhóm</option>' + A.GROUPS.map((g) => A.opt(g.id, g.id + ' · ' + g.name)).join('') + '</select></div><div id="mat-tb">' + A.table([['Mã'], ['Tên, quy cách'], ['Nhóm'], ['ĐVT'], ['Quy đổi'], ['Theo dõi'], ['Đơn giá tham khảo', 'r'], ['Trạng thái']], rows) + '</div></div>';
    } else if (tab === 'chua-ma') {
      body = '<div class="card"><p class="pad mut">Dòng dự toán có tên vật tư nhưng chưa khớp mã nào. Dự toán chỉ được trình duyệt khi tỷ lệ dòng chưa cấp mã dưới ' + S.cfg.chuaMa + '%.</p>' + A.table([['Dự án'], ['Phiên bản'], ['Gói'], ['Tên trong dự toán'], ['ĐVT'], ['Khối lượng', 'r'], ['']], chua.map((x) => {
        const pend = S.newCodes.find((n) => n.name === x.l.tmpName && n.status === 'Chờ duyệt');
        return '<tr><td>' + esc(A.proj(x.e.proj).short) + '</td><td>v' + x.v.v + '</td><td>' + esc(x.l.goi) + '</td><td>' + esc(x.l.tmpName) + '</td><td>' + esc(x.l.tmpUom) + '</td><td class="r">' + A.n(x.l.kl) + '</td><td>' + (pend ? A.badge('Đang xin mã · ' + pend.id, 'amber') : '<button class="btn sm ghost" data-act="new-code" data-name="' + esc(x.l.tmpName) + '" data-uom="' + esc(x.l.tmpUom) + '" data-p="' + x.e.proj + '">Đề xuất mã</button>') + '</td></tr>';
      })) + '</div>';
    } else if (tab === 'de-xuat') {
      body = '<div class="card"><div class="chead"><h2>Đề xuất cấp mã mới</h2><button class="btn sm" data-act="new-code">Đề xuất mã mới</button></div>' + A.table([['Số'], ['Tên đề xuất'], ['Quy cách'], ['Nhóm'], ['ĐVT'], ['Người đề xuất'], ['Mã được cấp'], ['Trạng thái']], S.newCodes.map((x) => '<tr><td><b>' + esc(x.id) + '</b></td><td>' + esc(x.name) + '</td><td>' + esc(x.spec) + '</td><td>' + esc(x.g) + '</td><td>' + esc(x.uom) + '</td><td>' + esc(x.by) + '</td><td>' + (x.code ? '<b>' + esc(x.code) + '</b>' : '—') + '</td><td>' + A.badge(x.status) + (x.base ? ' <a class="link sm" href="#base/' + x.base + '">' + x.base + '</a>' : '') + '</td></tr>')) + '</div>';
    } else {
      body = '<div class="grid2"><div class="card pad"><h2>Cấu trúc mã</h2><p>Mã gồm <b>nhóm.số thứ tự</b>, ví dụ <b>203.09</b> là ống HDPE OD560 PN6 thuộc nhóm 203 Ống HDPE.</p><p>Đuôi <b>.99</b> là dòng dự phòng của nhóm, có trong dự toán nhưng không được đặt hàng.</p><p>Mã đã dùng trên phiếu thì không xoá, chỉ chuyển sang Ngừng dùng.</p></div><div class="card pad"><h2>Quy đổi đơn vị</h2><p>Mỗi mã có một đơn vị gốc dùng để tính tồn. Phiếu có thể nhập theo đơn vị phụ, app quy về đơn vị gốc.</p><ul class="dots"><li>Ống HDPE: 1 cây = 6 m</li><li>Thép: 1 tấn = 1.000 kg</li><li>Cáp: 1 cuộn = 500 m hoặc 200 m</li><li>PAC: 1 bao = 25 kg</li></ul></div><div class="card pad"><h2>Cấp mã mới</h2><p>Ai cần mã mới thì đề xuất trong app, phiếu đi Base Workflow tới Phòng Vật tư kiểm trùng. Duyệt xong app tự cấp số tiếp theo trong nhóm và gắn vào các dòng dự toán đang chờ.</p></div><div class="card pad"><h2>Nhóm vật tư</h2><ul class="dots">' + A.GROUPS.map((g) => '<li><b>' + g.id + '</b> ' + esc(g.name) + '</li>').join('') + '</ul></div></div>';
    }
    return A.page('Danh mục vật tư', 'Một danh mục chung cho mọi dự án. Phòng Vật tư quản lý, mọi vai trò tra cứu được.', '', tabs + body);
  };
  ACT['mat-toggle'] = (el) => { const m = A.mat(el.dataset.c); const b = m.st; m.st = m.st === 'Đang dùng' ? 'Ngừng dùng' : 'Đang dùng'; A.log('Đổi trạng thái mã', m.code, b, m.st); A.save(); A.render(); };
  ACT['new-code'] = (el) => {
    const name = el.dataset.name || ''; const uom = el.dataset.uom || '';
    A.modal('Đề xuất cấp mã vật tư mới', '<div class="fgrid"><label class="fld"><span>Tên vật tư</span><input id="ncName" value="' + esc(name) + '"></label><label class="fld"><span>Quy cách</span><input id="ncSpec" placeholder="VD: PN10, mặt bích hai đầu"></label><label class="fld"><span>Nhóm</span><select id="ncG">' + A.GROUPS.map((g) => A.opt(g.id, g.id + ' · ' + g.name, '205')).join('') + '</select></label><label class="fld"><span>Đơn vị tính</span><input id="ncUom" value="' + esc(uom) + '"></label></div><p class="mut sm">Phiếu đi Base Workflow tới Phòng Vật tư kiểm trùng và duyệt.</p>', '<button class="btn ghost" data-act="close-modal">Thôi</button><button class="btn" data-act="save-code" data-p="' + esc(el.dataset.p || '') + '">Gửi đề xuất</button>');
  };
  ACT['save-code'] = (el) => {
    const v = (id) => document.getElementById(id).value.trim();
    if (!v('ncName') || !v('ncUom')) { A.toast('Nhập tên và đơn vị tính', 'warn'); return; }
    const dup = A.S.materials.find((m) => m.name.toLowerCase() === v('ncName').toLowerCase());
    if (dup) { A.toast('Đã có mã ' + dup.code + ' trùng tên', 'warn'); return; }
    const id = A.next('MA');
    A.S.newCodes.unshift({ id, name: v('ncName'), spec: v('ncSpec'), g: v('ncG'), uom: v('ncUom'), price: 0, by: A.role().person, proj: el.dataset.p, status: 'Nháp', date: A.today(), t: A.tick() });
    A.submit('ma', id, 'Cấp mã vật tư mới · ' + v('ncName'), [A.S.role, 'pvt'], { name: v('ncName'), group: v('ncG'), uom: v('ncUom') });
    A.save(); A.close(); A.go('danh-muc/de-xuat'); A.toast('Đã gửi đề xuất sang Base Workflow', 'ok');
  };
  A.APPLY.ma = (o) => {
    const inG = A.S.materials.filter((m) => m.g === o.g && !m.reserve).map((m) => +m.code.split('.')[1]);
    const code = o.g + '.' + String((inG.length ? Math.max.apply(null, inG) : 0) + 1).padStart(2, '0');
    A.S.materials.push({ code, g: o.g, name: o.name + (o.spec ? ' (' + o.spec + ')' : ''), uom: o.uom, price: o.price || 0, alt: [], st: 'Đang dùng' });
    A.S.materials.sort((a, b) => (a.code < b.code ? -1 : 1));
    o.code = code; o.status = 'Đã duyệt';
    A.S.estimates.forEach((e) => e.versions.forEach((v) => v.lines.forEach((l) => { if (!l.code && l.tmpName === o.name) { l.code = code; if (!l.price) l.price = 0; } })));
  };

  // ===== Dự toán
  V['du-toan'] = (arg) => {
    const S = A.S; const parts = (arg || '').split('/');
    const projs = S.projects.filter((p) => A.inScope(p.id));
    const pid = projs.find((p) => p.id === parts[0]) ? parts[0] : projs[0].id;
    const tab = parts[1] || 'so';
    const p = A.proj(pid); const est = A.estObj(pid); const ver = A.estVer(pid);
    const xKL = A.perm('dt') === 'X*';
    const draft = est.versions.find((v) => ['Nháp', 'Chờ duyệt', 'Chờ gửi Base'].includes(v.status));
    const sel = '<select data-act-change="pick-proj">' + projs.map((x) => A.opt(x.id, x.name, pid)).join('') + '</select>';
    const tabs = A.tabs(tab, [['so', 'Sổ luỹ kế'], ['cay', 'Dự toán theo hạng mục'], ['phien-ban', 'Phiên bản và điều chỉnh', draft ? '1' : ''], ['nhap', 'Nhập từ Excel']], 'du-toan/' + pid);
    let body = '';
    const goiSel = parts[2] || 'all';
    if (tab === 'so') {
      const goiTabs = '<div class="seg">' + [['all', 'Tất cả gói']].concat(p.goi.map((g) => [g.id, g.id + ' · ' + g.name])).map(([id, l]) => '<a href="#du-toan/' + pid + '/so/' + id + '" class="' + (goiSel === id ? 'on' : '') + '">' + esc(l) + '</a>').join('') + '</div>';
      const rows = [];
      p.goi.filter((g) => goiSel === 'all' || g.id === goiSel).forEach((g) => {
        const lines = A.estLines(pid, g.id); const seen = {};
        if (!lines.length) return;
        rows.push('<tr class="grp"><td colspan="10">' + esc(g.id + ' · ' + g.name) + ' <span class="mut">· ' + esc(S.HM[g.hm]) + '</span></td></tr>');
        lines.forEach((l) => {
          if (!l.code || seen[l.code]) return; seen[l.code] = 1;
          const m = A.mat(l.code); const led = A.ledger(pid, g.id, l.code);
          const used = led.dt ? ((led.duyet + led.giu) / led.dt) * 100 : 0;
          const tone = used > 100 ? 'r' : used > 90 ? 'y' : 'g';
          rows.push('<tr class="click" data-act="drill" data-p="' + pid + '" data-g="' + g.id + '" data-c="' + l.code + '"><td>' + A.matCell(l.code) + (l.src === 'ps' ? ' <span class="fl fl-b">Phát sinh</span>' : '') + (m.reserve ? ' <span class="fl fl-y">Dự phòng</span>' : '') + '</td><td>' + esc(m.uom) + '</td><td class="r b">' + A.n(led.dt) + '</td><td class="r">' + A.n(led.duyet) + '</td><td class="r mut">' + (led.giu ? A.n(led.giu) : '—') + '</td><td class="r">' + A.n(led.dat) + '</td><td class="r">' + A.n(led.nhap) + '</td><td class="r">' + A.n(led.xuat) + '</td><td class="r b ' + (led.conlai < 0 ? 'neg' : '') + '">' + A.n(led.conlai) + '</td><td><div class="bar ' + tone + '"><i style="width:' + Math.min(100, used) + '%"></i></div><small>' + A.pct(used) + '</small></td></tr>');
        });
      });
      body = goiTabs + '<div class="card">' + A.table([['Vật tư'], ['ĐVT'], ['Dự toán', 'r'], ['Đã duyệt đề nghị', 'r'], ['Đang giữ', 'r'], ['Đã đặt', 'r'], ['Đã nhập', 'r'], ['Đã xuất', 'r'], ['Còn lại được xin', 'r'], ['Đã dùng dự toán']], rows, 'ledger') + '<p class="foot mut">Còn lại được xin = dự toán hiệu lực − đề nghị đã duyệt − đề nghị đang chờ duyệt. Bấm một dòng để xem các phiếu tạo nên con số.</p></div>';
    } else if (tab === 'cay') {
      if (!ver) body = A.empty('Dự án chưa có dự toán hiệu lực');
      else {
        const rows = []; let total = 0;
        const hms = {}; p.goi.forEach((g) => { (hms[g.hm] = hms[g.hm] || []).push(g); });
        Object.keys(hms).forEach((hm) => {
          let hmVal = 0; ver.lines.filter((l) => hms[hm].some((g) => g.id === l.goi)).forEach((l) => { hmVal += A.tongKL(l) * l.price; });
          rows.push('<tr class="grp lv1"><td colspan="' + (xKL ? 6 : 8) + '">Hạng mục ' + esc(S.HM[hm]) + (xKL ? '' : '<span class="r-in">' + A.m(hmVal) + '</span>') + '</td></tr>');
          hms[hm].forEach((g) => {
            const ls = ver.lines.filter((l) => l.goi === g.id);
            const gv = ls.reduce((s, l) => s + A.tongKL(l) * l.price, 0); total += gv;
            rows.push('<tr class="grp lv2"><td colspan="' + (xKL ? 6 : 8) + '">Gói ' + esc(g.id + ' · ' + g.name) + (xKL ? '' : '<span class="r-in">' + A.m(gv) + '</span>') + '</td></tr>');
            ls.forEach((l) => rows.push('<tr><td>' + (l.code ? A.matCell(l.code) : '<div class="mc"><b class="warn-t">Chưa cấp mã</b><span>' + esc(l.tmpName) + '</span></div>') + '</td><td>' + esc(l.code ? A.uom(l.code) : l.tmpUom) + '</td><td class="r">' + A.n(l.kl) + '</td><td class="r">' + (l.hh ? A.n(l.hh) + '%' : '—') + '</td><td class="r b">' + A.n(A.tongKL(l)) + '</td>' + (xKL ? '<td class="mut sm">Không xem giá</td>' : '<td class="r">' + A.m(l.price) + '</td><td class="r">' + A.m(A.tongKL(l) * l.price) + '</td>') + '<td></td></tr>'));
          });
        });
        const head = [['Vật tư'], ['ĐVT'], ['Khối lượng', 'r'], ['Hao hụt', 'r'], ['Tổng KL', 'r']].concat(xKL ? [['Giá']] : [['Đơn giá', 'r'], ['Thành tiền', 'r']]).concat([['']]);
        body = '<div class="card"><div class="chead"><div><h2>Dự toán vật tư v' + ver.v + '</h2><span class="mut">' + esc(ver.note) + ' · khoá ngày ' + A.d(ver.date) + (ver.base ? ' · ' + ver.base : '') + '</span></div>' + (xKL ? '' : '<b class="big">' + A.m(total) + '</b>') + '</div>' + A.table(head, rows, 'tree') + '</div>';
      }
    } else if (tab === 'phien-ban') {
      body = versionsView(pid, est, ver, draft);
    } else {
      body = importView(pid);
    }
    return A.page('Dự toán và sổ luỹ kế', 'Dự toán khoá sau khi duyệt. Điều chỉnh tạo phiên bản mới, không ghi đè bản cũ.', sel, tabs + body);
  };
  ACT['pick-proj'] = (el) => A.go('du-toan/' + el.value + '/' + (A.route().arg.split('/')[1] || 'so'));

  ACT['drill'] = (el) => {
    const p = el.dataset.p, g = el.dataset.g, c = el.dataset.c; const S = A.S; const rows = [];
    A.estLines(p, g).filter((l) => l.code === c).forEach((l) => rows.push(['Dự toán', l.src === 'ps' ? 'Phát sinh ' + (l.ref || '') : 'v' + A.estVer(p).v, '', A.tongKL(l), '']));
    S.requests.filter((r) => r.proj === p && r.goi === g).forEach((r) => r.lines.filter((l) => l.code === c).forEach((l) => rows.push(['Đề nghị', r.id, A.d(r.date), l.qty, r.status])));
    S.pos.forEach((po) => po.lines.forEach((l, i) => { if (l.proj === p && l.goi === g && l.code === c) { rows.push(['Đơn hàng', po.id, A.d(po.date), l.qty, po.status]); S.receipts.filter((r) => r.po === po.id).forEach((r) => r.lines.filter((x) => x.poi === i).forEach((x) => rows.push(['Nhập kho', r.id, A.d(r.date), x.qty, r.status]))); } }));
    S.issues.filter((r) => r.proj === p && r.goi === g).forEach((r) => r.lines.filter((l) => l.code === c).forEach((l) => rows.push(['Xuất kho', r.id + ' · ' + r.recv, A.d(r.date), l.qty, r.status])));
    const led = A.ledger(p, g, c);
    A.modal(c + ' · ' + A.matName(c), '<div class="kpis sm">' + A.kpi('Dự toán', A.n(led.dt)) + A.kpi('Đã duyệt', A.n(led.duyet)) + A.kpi('Đang giữ', A.n(led.giu)) + A.kpi('Còn lại được xin', A.n(led.conlai), '', led.conlai < 0 ? 'warn' : '') + '</div>' + A.table([['Loại'], ['Phiếu'], ['Ngày'], ['Số lượng (' + esc(A.uom(c)) + ')', 'r'], ['Trạng thái']], rows.map((r) => '<tr><td>' + r[0] + '</td><td><b>' + esc(r[1]) + '</b></td><td>' + r[2] + '</td><td class="r">' + A.n(r[3]) + '</td><td>' + (r[4] ? A.badge(r[4]) : '') + '</td></tr>')), '', true);
  };

  function versionsView(pid, est, ver, draft) {
    const canQ = A.can('dt', 'Q');
    const list = A.table([['Phiên bản'], ['Loại'], ['Ngày'], ['Ghi chú'], ['Số dòng', 'r'], ['Trạng thái']], est.versions.slice().reverse().map((v) => '<tr><td><b>v' + v.v + '</b></td><td>' + esc(v.kind) + '</td><td>' + A.d(v.date) + '</td><td>' + esc(v.note) + '</td><td class="r">' + v.lines.length + '</td><td>' + A.badge(v.status) + (v.base ? ' <a class="link sm" href="#base/' + v.base + '">' + v.base + '</a>' : '') + '</td></tr>'));
    let d = '';
    if (draft) {
      const editable = draft.status === 'Nháp' && canQ;
      const rows = draft.lines.map((l, i) => {
        const old = ver ? ver.lines.find((x) => x.goi === l.goi && x.code === l.code && l.code) : null;
        const led = l.code ? A.ledger(pid, l.goi, l.code) : null;
        const low = led && A.tongKL(l) < led.xuat;
        const chg = !old ? '<span class="fl fl-b">Mới</span>' : A.tongKL(old) !== A.tongKL(l) ? '<span class="fl fl-y">' + (A.tongKL(l) > A.tongKL(old) ? '+' : '') + A.n(A.tongKL(l) - A.tongKL(old)) + '</span>' : '';
        return '<tr class="' + (low ? 'bad' : '') + '"><td>' + esc(l.goi) + '</td><td>' + (l.code ? A.matCell(l.code) : '<span class="warn-t">' + esc(l.tmpName || 'Chưa cấp mã') + '</span>') + '</td><td class="r">' + (old ? A.n(A.tongKL(old)) : '—') + '</td><td class="r">' + (editable ? '<input class="num" type="number" step="any" data-act-change="dv-kl" data-i="' + i + '" value="' + l.kl + '">' : A.n(l.kl)) + '</td><td class="r">' + (editable ? '<input class="num sm" type="number" step="any" data-act-change="dv-hh" data-i="' + i + '" value="' + (l.hh || 0) + '">' : A.n(l.hh)) + '</td><td class="r b">' + A.n(A.tongKL(l)) + '</td><td class="r">' + (led ? A.n(led.xuat) : '—') + '</td><td>' + chg + (low ? ' <span class="fl fl-r">Thấp hơn đã xuất</span>' : '') + '</td></tr>';
      });
      d = '<section class="card"><div class="chead"><div><h2>Bản v' + draft.v + ' · ' + esc(draft.kind) + '</h2><span class="mut">' + esc(draft.note) + '</span></div>' + A.badge(draft.status) + '</div>' + A.table([['Gói'], ['Vật tư'], ['Tổng KL bản hiệu lực', 'r'], ['KL mới', 'r'], ['Hao hụt %', 'r'], ['Tổng KL mới', 'r'], ['Đã xuất', 'r'], ['Thay đổi']], rows) +
        (editable ? '<div class="row pad"><label class="fld inl"><span>Lý do điều chỉnh</span><input id="dvNote" value="' + esc(draft.note) + '" placeholder="VD: Bổ sung khối lượng theo thiết kế điều chỉnh tuyến ống"></label><button class="btn ghost danger" data-act="dv-drop" data-p="' + pid + '">Bỏ bản nháp</button><button class="btn" data-act="dv-submit" data-p="' + pid + '">Trình duyệt điều chỉnh</button></div><p class="foot mut">Khối lượng mới không được thấp hơn số đã xuất. Bản này đi Base Workflow: P. Dự án – Đấu thầu → GĐ dự án → Tổng GĐ, duyệt xong mới có hiệu lực.</p>' : '') + '</section>';
    }
    const btn = !draft && canQ && ver ? '<button class="btn" data-act="dv-new" data-p="' + pid + '">Tạo phiên bản điều chỉnh</button>' : !canQ ? A.needRole(['pda'], 'điều chỉnh dự toán') : '';
    let cmp = '';
    if (est.versions.length > 1) {
      const a = est.versions[est.versions.length - 2], b = est.versions[est.versions.length - 1];
      const diff = [];
      b.lines.forEach((l) => { const o = a.lines.find((x) => x.goi === l.goi && x.code === l.code); if (!o || A.tongKL(o) !== A.tongKL(l)) diff.push('<tr><td>' + esc(l.goi) + '</td><td>' + (l.code ? A.matCell(l.code) : esc(l.tmpName)) + '</td><td class="r">' + (o ? A.n(A.tongKL(o)) : '—') + '</td><td class="r">' + A.n(A.tongKL(l)) + '</td></tr>'); });
      cmp = '<section class="card"><div class="chead"><h2>So sánh v' + a.v + ' và v' + b.v + '</h2><span class="mut">' + diff.length + ' dòng khác</span></div>' + A.table([['Gói'], ['Vật tư'], ['v' + a.v, 'r'], ['v' + b.v, 'r']], diff) + '</section>';
    }
    return '<section class="card"><div class="chead"><h2>Các phiên bản</h2>' + btn + '</div>' + list + '</section>' + d + cmp;
  }
  ACT['dv-new'] = (el) => {
    const e = A.estObj(el.dataset.p); const ver = A.estVer(el.dataset.p);
    e.versions.push({ v: e.versions.length + 1, status: 'Nháp', date: A.today(), kind: 'Điều chỉnh', note: '', lines: JSON.parse(JSON.stringify(ver.lines)) });
    A.log('Tạo phiên bản dự toán', A.proj(el.dataset.p).code + ' v' + e.versions.length, '', 'Nháp'); A.save(); A.render();
  };
  const draftOf = (p) => A.estObj(p).versions.find((v) => v.status === 'Nháp');
  ACT['dv-kl'] = (el) => { const p = A.route().arg.split('/')[0] || A.S.projects[0].id; const d = draftOf(p); d.lines[+el.dataset.i].kl = parseFloat(el.value) || 0; A.save(); A.render(); };
  ACT['dv-hh'] = (el) => { const p = A.route().arg.split('/')[0] || A.S.projects[0].id; const d = draftOf(p); d.lines[+el.dataset.i].hh = parseFloat(el.value) || 0; A.save(); A.render(); };
  ACT['dv-drop'] = (el) => { const e = A.estObj(el.dataset.p); e.versions = e.versions.filter((v) => v.status !== 'Nháp'); A.save(); A.render(); A.toast('Đã bỏ bản nháp', 'ok'); };
  ACT['dv-submit'] = (el) => {
    const p = el.dataset.p; const d = draftOf(p); const note = (document.getElementById('dvNote') || {}).value || '';
    if (!note.trim()) { A.toast('Ghi lý do điều chỉnh', 'warn'); return; }
    const low = d.lines.filter((l) => l.code && A.tongKL(l) < A.ledger(p, l.goi, l.code).xuat);
    if (low.length) { A.toast('Có ' + low.length + ' dòng thấp hơn số đã xuất', 'warn'); return; }
    const noCode = d.lines.filter((l) => !l.code).length / d.lines.length * 100;
    if (noCode >= A.S.cfg.chuaMa) { A.toast('Còn ' + A.pct(noCode) + ' dòng chưa cấp mã, quá ngưỡng ' + A.S.cfg.chuaMa + '%', 'warn'); return; }
    d.note = note.trim();
    const kind = A.estObj(p).versions.some((v) => v.status === 'Đã khoá') ? 'dc' : 'dt';
    A.submit(kind, p + ':' + d.v, (kind === 'dc' ? 'Điều chỉnh dự toán vật tư · ' : 'Duyệt dự toán vật tư · ') + A.proj(p).short + ' v' + d.v, ['pda', 'gdda', 'tgd'], { project: A.proj(p).code, version: d.v, reason: d.note, lines: d.lines.length });
    A.save(); A.render(); A.toast('Đã trình phiên bản v' + d.v, 'ok');
  };
  const applyVer = (o, b) => {
    const [p] = b.ref.split(':'); const e = A.estObj(p);
    e.versions.forEach((v) => { if (v !== o && v.status === 'Đã khoá') v.status = 'Hết hiệu lực'; });
    o.status = 'Đã khoá'; o.base = b.id; o.date = A.today();
  };
  A.APPLY.dt = applyVer; A.APPLY.dc = applyVer;

  function importView(pid) {
    const canQ = A.can('dt', 'Q');
    if (!canQ) return '<div class="card pad">' + A.needRole(['pda'], 'nhập dự toán') + '</div>';
    const sample = ['01-TO\t203.09\tỐng HDPE OD560 PN6\tm\t4300\t1,5\t2650000', '01-TO\t206.17\tVan cổng ty chìm D400\tcái\t44\t0\t29000000', '01-TO\t\tKhớp nối mềm EPDM D600\tcái\t12\t0\t6800000', '01-TO\t205.12\tBích thép đặc D600\tcái\t120\t0\t3900000'].join('\n');
    return '<div class="card pad"><h2>Dán bảng dự toán từ Excel</h2><p class="mut">Chép các cột theo thứ tự: Gói · Mã · Tên · ĐVT · Khối lượng · Hao hụt % · Đơn giá, rồi dán vào ô dưới. App kiểm tổng khối lượng, thành tiền, mã chưa có trong danh mục.</p><textarea id="impTxt" rows="7" class="mono">' + esc(sample) + '</textarea><div class="row"><button class="btn ghost" data-act="imp-check" data-p="' + pid + '">Kiểm tra</button></div><div id="impOut"></div></div>';
  }
  const parseImp = (pid) => {
    const txt = document.getElementById('impTxt').value; const p = A.proj(pid);
    return txt.split(/\r?\n/).filter((x) => x.trim()).map((line, i) => {
      const c = line.split('\t'); const num = (s) => parseFloat(String(s || '').replace(/\./g, '').replace(',', '.'));
      const r = { row: i + 1, goi: (c[0] || '').trim(), code: (c[1] || '').trim(), name: (c[2] || '').trim(), uom: (c[3] || '').trim(), kl: num(c[4]), hh: num(c[5]) || 0, price: num(c[6]), errs: [] };
      if (!p.goi.some((g) => g.id === r.goi)) r.errs.push('Gói không có trong dự án');
      if (!(r.kl > 0)) r.errs.push('Khối lượng không hợp lệ');
      if (r.code && !A.mat(r.code)) r.errs.push('Mã chưa có trong danh mục');
      if (!r.code) r.warn = 'Chưa cấp mã';
      return r;
    });
  };
  ACT['imp-check'] = (el) => {
    const rows = parseImp(el.dataset.p); const bad = rows.filter((r) => r.errs.length).length; const nc = rows.filter((r) => r.warn).length;
    const html = A.table([['Dòng'], ['Gói'], ['Mã'], ['Tên'], ['KL', 'r'], ['HH', 'r'], ['Tổng KL', 'r'], ['Thành tiền', 'r'], ['Kiểm tra']], rows.map((r) => { const t = Math.round(r.kl * (1 + r.hh / 100) * 100) / 100; return '<tr class="' + (r.errs.length ? 'bad' : '') + '"><td>' + r.row + '</td><td>' + esc(r.goi) + '</td><td>' + esc(r.code || '—') + '</td><td>' + esc(r.name) + '</td><td class="r">' + A.n(r.kl) + '</td><td class="r">' + A.n(r.hh) + '%</td><td class="r">' + A.n(t) + '</td><td class="r">' + A.m(t * r.price) + '</td><td>' + (r.errs.length ? '<span class="fl fl-r">' + esc(r.errs.join(', ')) + '</span>' : r.warn ? '<span class="fl fl-y">' + r.warn + '</span>' : '<span class="fl fl-ok">Hợp lệ</span>') + '</td></tr>'; }));
    const pctNc = rows.length ? (nc / rows.length) * 100 : 0;
    document.getElementById('impOut').innerHTML = '<div class="kpis sm">' + A.kpi('Dòng hợp lệ', rows.length - bad) + A.kpi('Dòng lỗi', bad, '', bad ? 'warn' : '') + A.kpi('Chưa cấp mã', nc, A.pct(pctNc) + ' · ngưỡng ' + A.S.cfg.chuaMa + '%', pctNc >= A.S.cfg.chuaMa ? 'warn' : '') + '</div>' + html + (bad ? '<p class="hint">Sửa các dòng lỗi trong Excel rồi dán lại.</p>' : '<div class="row"><button class="btn" data-act="imp-save" data-p="' + el.dataset.p + '">Tạo phiên bản nháp từ bảng này</button></div>');
  };
  ACT['imp-save'] = (el) => {
    const p = el.dataset.p; const rows = parseImp(p); const e = A.estObj(p);
    if (e.versions.some((v) => ['Nháp', 'Chờ duyệt', 'Chờ gửi Base'].includes(v.status))) { A.toast('Dự án đang có một bản chưa duyệt xong', 'warn'); return; }
    const ver = A.estVer(p); const lines = ver ? JSON.parse(JSON.stringify(ver.lines)) : [];
    rows.forEach((r) => {
      const ex = lines.find((l) => l.goi === r.goi && ((r.code && l.code === r.code) || (!r.code && l.tmpName === r.name)));
      if (ex) { ex.kl = r.kl; ex.hh = r.hh; ex.price = r.price; } else lines.push({ id: 'L' + (lines.length + 1), goi: r.goi, code: r.code || null, kl: r.kl, hh: r.hh, price: r.price, tmpName: r.code ? undefined : r.name, tmpUom: r.code ? undefined : r.uom });
    });
    e.versions.push({ v: e.versions.length + 1, status: 'Nháp', date: A.today(), kind: ver ? 'Điều chỉnh' : 'Ban đầu', note: 'Nhập từ Excel', lines });
    A.log('Nhập dự toán từ Excel', A.proj(p).code, '', rows.length + ' dòng'); A.save(); A.go('du-toan/' + p + '/phien-ban'); A.toast('Đã tạo bản nháp, rà lại rồi trình duyệt', 'ok');
  };
})(window.A);
