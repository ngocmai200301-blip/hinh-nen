/* Bộ não của hình nền: chọn cảnh theo giờ và mùa, tải ảnh thật, đồng hồ, lịch, ngày quan trọng, tương tác và bí mật. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var CANH = window.CANH, GOI = window.GOI, HU = window.HieuUng, AT = window.AmThanh;
  var KHOA = 'hinhnen-mai.v1';

  // ---------- lưu cài đặt ----------
  var MAC_DINH = {
    goi: { 'ky-quan': true, 'phong-canh': true, 'con-vat': true, 'dem-sao': true, 'vu-tru': true },
    chuKy: 120, mua: 'tu-dong', hieuUng: true, matDo: 1, tietKiem: false,
    kieuDongHo: 'lon', gio24: true, hienGiay: false, viTri: 'trai', amLich: true, ngayLe: true,
    anhSang: true, tuVung: true, thoiTiet: true, thanhPho: '', toaDo: null, fxLuon: [], fxNgauNhien: true, fxPhut: 3, video: true, amThanh: false, amLuong: 0.5, ngay: [], yeuThich: [], daKham: {}, daDen: {}, lichSu: [], chiSo: {}, hienTai: null, daChao: false
  };
  var CD;
  try { CD = Object.assign({}, MAC_DINH, JSON.parse(localStorage.getItem(KHOA) || '{}')); } catch (e) { CD = Object.assign({}, MAC_DINH); }
  CD.goi = Object.assign({}, MAC_DINH.goi, CD.goi);
  function luu() { try { localStorage.setItem(KHOA, JSON.stringify(CD)); } catch (e) {} }

  // ---------- tiện ích ----------
  function homNay() { var d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
  function cachNgay(a, b) { return Math.round((b - a) / 86400000); }
  function hash(n) { n = (n ^ 61) ^ (n >>> 16); n = n + (n << 3); n = n ^ (n >>> 4); n = Math.imul(n, 0x27d4eb2d); return (n ^ (n >>> 15)) >>> 0; }
  function ngauNhien(seed) { var s = seed >>> 0; return function () { s += 0x6D2B79F5; var t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function muaHienTai() {
    if (CD.mua !== 'tu-dong') return CD.mua;
    var m = new Date().getMonth() + 1; return m >= 3 && m <= 5 ? 'xuan' : m >= 6 && m <= 8 ? 'ha' : m >= 9 && m <= 11 ? 'thu' : 'dong';
  }
  var TEN_MUA = { xuan: 'mùa xuân', ha: 'mùa hạ', thu: 'mùa thu', dong: 'mùa đông' };
  var MAU_MUA = { xuan: '#ffc9de', ha: '#a5f3d0', thu: '#ffc078', dong: '#bfe3ff' };
  function laDem(g) { return g >= 18 || g < 6; }
  var timCanh = {}; CANH.forEach(function (c) { timCanh[c.id] = c; });

  // ---------- thông báo ----------
  var henBao;
  function bao(html, giay) { var b = $('bao'); b.innerHTML = html; b.classList.add('hien'); clearTimeout(henBao); henBao = setTimeout(function () { b.classList.remove('hien'); }, (giay || 3.5) * 1000); }
  function anToan(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  // ---------- BÍ MẬT ----------
  var BI_MAT = [
    ['nghieng', 'Ảnh nghiêng theo chuột', 'Lướt chuột chậm qua bức ảnh.', 'Thử lướt chuột thật chậm qua bức ảnh.'],
    ['gieo', 'Gieo hạt bằng cú nhấp', 'Nhấp một lần lên ảnh.', 'Một cú nhấp có thể làm nảy ra điều gì?'],
    ['vesang', 'Vẽ bằng ánh sáng', 'Giữ chuột rồi kéo.', 'Giữ chuột và kéo một đường xem sao.'],
    ['thoitiet', 'Điều khiển thời tiết', 'Lăn chuột để tăng giảm hiệu ứng.', 'Con lăn chuột không chỉ để cuộn trang.'],
    ['namcham', 'Nam châm hút hạt', 'Giữ yên chuột hơn nửa giây rồi thả.', 'Nhấn và giữ yên lâu hơn một nhịp thở.'],
    ['quacau', 'Lắc quả cầu tuyết', 'Lắc chuột thật nhanh qua lại.', 'Nếu cả màn hình là một quả cầu tuyết...'],
    ['gioxoay', 'Gió từ bàn tay', 'Vung chuột nhanh qua tuyết, lá hay cánh hoa.', 'Vung tay qua những thứ đang rơi.'],
    ['gocnhin', 'Góc nhìn khác', 'Nhấp đúp để xem ảnh khác của cùng nơi.', 'Nhấp hai lần thật nhanh.'],
    ['bonnhap', 'Hình nền khác', 'Nhấp nhanh 4 lần để sang hình nền khác.', 'Nhấp liền 4 cái thật nhanh.'],
    ['namnhap', 'Hiệu ứng khác', 'Nhấp nhanh 5 lần để đổi sang hiệu ứng khác.', 'Nhấp liền 5 cái thật nhanh.'],
    ['collocation', 'Học collocation', 'Nhấp vào thẻ tiếng Anh để làm bài tập, phím V để mở nhanh.', 'Thẻ tiếng Anh dưới tên nơi có bài tập.'],
    ['buuthiep', 'Bưu thiếp', 'Nhấp ba lần liền để bật hoặc tắt.', 'Ba lần nhấp liền nhau thì sao?'],
    ['chomsao', 'Nối chòm sao', 'Nhấp lên trời đêm để đặt sao, các sao tự nối với nhau.', 'Ban đêm, bầu trời là trang giấy của bạn.'],
    ['zoom', 'Ống kính phóng to', 'Giữ Shift và lăn chuột.', 'Một phím giữ chữ hoa, cộng với con lăn.'],
    ['gocbimat', 'Góc bí mật', 'Đưa chuột vào góc dưới bên phải.', 'Có một góc màn hình biết nói.'],
    ['tuanhanh', 'Tua nhanh thời gian', 'Nhấp vào mặt trời hoặc mặt trăng nhỏ phía trên đồng hồ.', 'Thứ nhỏ tròn trên đồng hồ không chỉ để ngắm.'],
    ['kieudongho', 'Đồng hồ thay áo', 'Nhấp vào đồng hồ hoặc phím C.', 'Đồng hồ cũng thích đổi kiểu.'],
    ['lichthang', 'Lịch âm dương', 'Nhấp vào ngày tháng hoặc phím L.', 'Ngày tháng có hai gương mặt.'],
    ['dongbang', 'Đóng băng thời gian', 'Phím cách để dừng hoặc chạy hiệu ứng.', 'Phím dài nhất trên bàn phím.'],
    ['canhmoi', 'Đi du lịch tiếp', 'Phím mũi tên trái phải, hoặc vuốt trên điện thoại.', 'Mũi tên chỉ đường đi.'],
    ['thongtin', 'Chuyện về nơi này', 'Phím I hoặc nhấp vào tên nơi.', 'Tên của nơi này có chuyện để kể.'],
    ['thuvien', 'Thư viện cảnh', 'Phím G.', 'G như gallery.'],
    ['amthanh', 'Âm thanh thiên nhiên', 'Phím A.', 'A như âm thanh.'],
    ['thien', 'Chế độ tĩnh lặng', 'Phím Z để ẩn hết chữ.', 'Chữ cái cuối cùng của bảng chữ cái.'],
    ['hitho', 'Hít thở cùng cảnh', 'Phím B.', 'B như breathe.'],
    ['taptrung', 'Đồng hồ tập trung 25 phút', 'Phím O.', 'O tròn như quả cà chua.'],
    ['yeuthich', 'Thả tim cảnh đẹp', 'Phím F hoặc nút trái tim.', 'F như favorite.'],
    ['doihieuung', 'Đổi hiệu ứng', 'Phím E.', 'E như effect.'],
    ['ngaunhien', 'Cảnh bất ngờ', 'Phím R.', 'R như random.'],
    ['tuyet', 'Gõ chữ tuyet', 'Gõ: tuyet', 'Gõ tên thứ trắng xoá rơi từ trời.'],
    ['mua', 'Gõ chữ mua', 'Gõ: mua', 'Gõ tên thứ làm ướt cửa sổ.'],
    ['saobang', 'Gõ chữ saobang', 'Gõ: saobang', 'Gõ tên thứ vụt qua để ta ước.'],
    ['yeu', 'Gõ chữ yeu', 'Gõ: yeu', 'Gõ một chữ ba chữ cái về tình cảm.'],
    ['tet', 'Gõ chữ tet', 'Gõ: tet', 'Gõ tên ngày lễ lớn nhất năm.'],
    ['hoa', 'Gõ chữ hoa', 'Gõ: hoa', 'Gõ tên thứ nở vào mùa xuân.'],
    ['domdom', 'Gõ chữ domdom', 'Gõ: domdom', 'Gõ tên con vật mang đèn.'],
    ['cucquang', 'Gõ chữ cucquang', 'Gõ: cucquang', 'Gõ tên dải sáng nhảy múa ở hai cực.'],
    ['trungthu', 'Gõ chữ trungthu', 'Gõ: trungthu', 'Gõ tên ngày rằm có bánh nướng.'],
    ['buom', 'Gõ chữ buom', 'Gõ: buom', 'Gõ tên thứ từng là con sâu.'],
    ['sam', 'Gõ chữ sam', 'Gõ: sam', 'Gõ tên tiếng ầm vang ngày giông.'],
    ['chim', 'Gõ chữ chim', 'Gõ: chim', 'Gõ tên thứ hót trên cành.'],
    ['bongbong', 'Gõ chữ bongbong', 'Gõ: bongbong', 'Gõ tên thứ tròn, trong và hay vỡ.'],
    ['konami', 'Mã bí mật cổ điển', 'Lên lên xuống xuống trái phải trái phải B A.', 'Một mã bí mật nổi tiếng của trò chơi điện tử.'],
    ['moigio', 'Bất ngờ mỗi giờ', 'Đúng mỗi giờ tròn có đàn chim bay qua.', 'Để ý lúc kim phút chỉ số 12.'],
    ['langngam', 'Lặng ngắm', 'Để yên vài phút sau khi đã chơi.', 'Đôi khi không làm gì cả lại hay.']
  ];
  BI_MAT.forEach(function (b) { if (!CD.daKham[b[0]]) CD.daKham[b[0]] = 1; });
  function khamPha(k) {
    if (CD.daKham[k]) return;
    var b = BI_MAT.find(function (x) { return x[0] === k; }); if (!b) return;
    CD.daKham[k] = Date.now(); luu();
    var n = Object.keys(CD.daKham).length;
    bao('Bạn vừa khám phá: <b>' + anToan(b[1]) + '</b> · ' + n + '/' + BI_MAT.length, 4);
  }

  // ---------- NGÀY LỄ VÀ NGÀY QUAN TRỌNG ----------
  var LE_DUONG = [[1, 1, 'Tết Dương lịch', 'le'], [14, 2, 'Lễ Tình nhân', 'ky-niem'], [8, 3, 'Quốc tế Phụ nữ', 'ky-niem'], [30, 4, 'Ngày Giải phóng miền Nam', 'le'], [1, 5, 'Quốc tế Lao động', 'le'],
    [1, 6, 'Quốc tế Thiếu nhi', 'sinh-nhat'], [2, 9, 'Quốc khánh', 'le'], [20, 10, 'Ngày Phụ nữ Việt Nam', 'ky-niem'], [20, 11, 'Ngày Nhà giáo Việt Nam', 'viec'], [24, 12, 'Đêm Giáng sinh', 'giang-sinh'], [25, 12, 'Giáng sinh', 'giang-sinh']];
  var LE_AM = [[1, 1, 'Tết Nguyên đán', 'tet'], [2, 1, 'Mùng 2 Tết', 'tet'], [3, 1, 'Mùng 3 Tết', 'tet'], [15, 1, 'Rằm tháng Giêng', 'viec'], [10, 3, 'Giỗ Tổ Hùng Vương', 'le'], [15, 4, 'Lễ Phật đản', 'viec'],
    [5, 5, 'Tết Đoan Ngọ', 'viec'], [15, 7, 'Lễ Vu Lan', 'viec'], [15, 8, 'Tết Trung thu', 'trung-thu'], [23, 12, 'Ông Công Ông Táo', 'viec']];
  function tatCaNgayCuaMai() {
    var a = (window.NGAY_CUA_MAI || []).map(function (x) { return Object.assign({ tuFile: true }, x); });
    return a.concat(CD.ngay || []);
  }
  function lanToiCua(x, tu) { // trả về Date lần tới (>= tu)
    var y = tu.getFullYear();
    for (var i = -1; i < 3; i++) {
      var d;
      if (x.nam && x.motLan) { d = x.am ? window.AmLich.sangDuong(x.ngay, x.thang, x.nam, 0) : new Date(x.nam, x.thang - 1, x.ngay); return d && d >= tu ? d : null; }
      if (x.am) { d = window.AmLich.sangDuong(x.ngay, x.thang, y + i, 0); if (!d && x.ngay === 30) d = window.AmLich.sangDuong(29, x.thang, y + i, 0); }
      else d = new Date(y + i, x.thang - 1, x.ngay);
      if (d && d >= tu) return d;
    }
    return null;
  }
  function suKienSapToi(soNgay) {
    var nay = homNay(), ra = [];
    var ds = tatCaNgayCuaMai().map(function (x) { return Object.assign({ cuaMai: true }, x); });
    if (CD.ngayLe) {
      LE_DUONG.forEach(function (l) { ds.push({ ngay: l[0], thang: l[1], ten: l[2], kieu: l[3], nhacTruoc: 3 }); });
      LE_AM.forEach(function (l) { ds.push({ ngay: l[0], thang: l[1], am: true, ten: l[2], kieu: l[3], nhacTruoc: l[3] === 'tet' ? 14 : 3 }); });
      // giao thừa = ngày trước mùng 1 Tết
      var tet = window.AmLich.sangDuong(1, 1, nay.getFullYear(), 0); if (tet < nay) tet = window.AmLich.sangDuong(1, 1, nay.getFullYear() + 1, 0);
      var gt = new Date(tet.getFullYear(), tet.getMonth(), tet.getDate() - 1); ra.push({ ten: 'Giao thừa', kieu: 'tet', luc: gt, con: cachNgay(nay, gt), nhacTruoc: 14 });
    }
    ds.forEach(function (x) {
      var d = lanToiCua(x, nay); if (!d) return; var con = cachNgay(nay, d);
      var nt = x.nhacTruoc != null ? +x.nhacTruoc : (x.cuaMai ? 7 : 3);
      if (con <= Math.min(soNgay, nt)) ra.push(Object.assign({}, x, { luc: d, con: con }));
    });
    ra = ra.filter(function (x) { return x.con <= soNgay && (x.con <= (x.nhacTruoc != null ? x.nhacTruoc : 7)); });
    ra.sort(function (a, b) { return a.con - b.con || (b.cuaMai ? 1 : 0) - (a.cuaMai ? 1 : 0); });
    return ra;
  }
  var FX_NGAY = { 'sinh-nhat': ['phaogiay', 'tim'], 'ky-niem': ['tim', 'canhhoa'], le: ['phaohoa'], viec: ['saobang', 'lapanh'], tet: ['phaohoa', 'canhhoa'], 'giang-sinh': ['tuyet', 'lapanh'], 'trung-thu': ['longden'] };

  // ---------- ĐỒNG HỒ ----------
  var SO = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín', 'mười', 'mười một', 'mười hai'];
  var THU = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
  function buoiTrongNgay(h) { return h < 5 ? 'đêm' : h < 11 ? 'sáng' : h < 13 ? 'trưa' : h < 18 ? 'chiều' : h < 22 ? 'tối' : 'đêm'; }
  function gioBangChu(d) {
    var h = d.getHours(), m = Math.round(d.getMinutes() / 5) * 5, hh = h;
    if (m === 60) { m = 0; hh = h + 1; }
    var gioTen = function (x) { var y = x % 12; return SO[y === 0 ? 12 : y]; };
    var phut = { 5: 'năm', 10: 'mười', 15: 'mười lăm', 20: 'hai mươi', 25: 'hai mươi lăm' };
    var cau;
    if (m === 0) cau = gioTen(hh) + ' giờ đúng';
    else if (m === 30) cau = gioTen(hh) + ' giờ rưỡi';
    else if (m < 30) cau = gioTen(hh) + ' giờ ' + phut[m];
    else cau = gioTen(hh + 1) + ' giờ kém ' + phut[60 - m];
    return '<i>Bây giờ là</i>' + cau + ' ' + buoiTrongNgay(m > 30 ? (hh + 1) % 24 : hh % 24);
  }
  function so2(n) { return (n < 10 ? '0' : '') + n; }
  var latCu = '';
  function veDongHo() {
    var d = new Date(), h = d.getHours(), m = d.getMinutes(), s = d.getSeconds(), g = $('gio'), k = CD.kieuDongHo;
    var hh = CD.gio24 ? h : (h % 12 || 12), sau = CD.gio24 ? '' : (h < 12 ? 'SA' : 'CH');
    if (k === 'lon' || k === 'goc') g.innerHTML = so2(hh) + ':' + so2(m) + (CD.hienGiay ? '<small>' + so2(s) + '</small>' : '') + (sau ? '<small>' + sau + '</small>' : '');
    else if (k === 'chu') g.innerHTML = gioBangChu(d);
    else if (k === 'lat') {
      var chu = so2(hh) + so2(m) + (CD.hienGiay ? so2(s) : '');
      if (chu !== latCu || !g.querySelector('span')) {
        var cu = latCu; latCu = chu; var html = '';
        for (var i = 0; i < chu.length; i++) { if (i === 2 || i === 4) html += '<b>:</b>'; html += '<span' + (cu && cu[i] !== chu[i] ? ' class="lat"' : '') + '>' + chu[i] + '</span>'; }
        g.innerHTML = html;
      }
    } else if (k === 'kim' || k === 'vong') {
      var gocH = ((h % 12) + m / 60) * 30, gocM = (m + s / 60) * 6, gocS = s * 6, svg;
      if (k === 'kim') {
        var vach = ''; for (var j = 0; j < 12; j++) { var a = j * 30 * Math.PI / 180; vach += '<line x1="' + (100 + Math.sin(a) * 82) + '" y1="' + (100 - Math.cos(a) * 82) + '" x2="' + (100 + Math.sin(a) * (j % 3 ? 88 : 92)) + '" y2="' + (100 - Math.cos(a) * (j % 3 ? 88 : 92)) + '" stroke="#fff" stroke-width="' + (j % 3 ? 2 : 4) + '" stroke-linecap="round"/>'; }
        svg = '<svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="96" fill="rgba(14,18,28,.35)" stroke="rgba(255,255,255,.35)" stroke-width="2"/>' + vach +
          '<line x1="100" y1="100" x2="100" y2="52" stroke="#fff" stroke-width="6" stroke-linecap="round" transform="rotate(' + gocH + ' 100 100)"/>' +
          '<line x1="100" y1="100" x2="100" y2="28" stroke="#fff" stroke-width="3.5" stroke-linecap="round" transform="rotate(' + gocM + ' 100 100)"/>' +
          (CD.hienGiay ? '<line x1="100" y1="112" x2="100" y2="22" stroke="' + MAU_MUA[muaHienTai()] + '" stroke-width="1.5" transform="rotate(' + gocS + ' 100 100)"/>' : '') +
          '<circle cx="100" cy="100" r="5" fill="' + MAU_MUA[muaHienTai()] + '"/></svg>';
      } else {
        var phan = (h * 60 + m) / 1440, C = 2 * Math.PI * 86;
        svg = '<svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="86" fill="rgba(14,18,28,.35)" stroke="rgba(255,255,255,.18)" stroke-width="10"/>' +
          '<circle cx="100" cy="100" r="86" fill="none" stroke="' + MAU_MUA[muaHienTai()] + '" stroke-width="10" stroke-linecap="round" transform="rotate(-90 100 100)" stroke-dasharray="' + C + '" stroke-dashoffset="' + (C * (1 - phan)) + '"/>' +
          '<text x="100" y="106" text-anchor="middle" fill="#fff" font-size="40" font-weight="300" font-family="-apple-system,Helvetica">' + so2(hh) + ':' + so2(m) + '</text>' +
          '<text x="100" y="132" text-anchor="middle" fill="rgba(255,255,255,.7)" font-size="13" font-family="-apple-system,Helvetica">đã qua ' + Math.round(phan * 100) + '% ngày</text></svg>';
      }
      g.innerHTML = svg;
    }
    // mặt trời mặt trăng nhỏ
    var mt = $('mtmt'), dem = laDem(h);
    mt.style.background = dem ? 'radial-gradient(circle at 35% 35%,#fffbe6,#d9d4c0 55%,#8f8a7a)' : 'radial-gradient(circle,#fff6d0,#ffc95a 55%,#ff9a3c)';
    mt.style.boxShadow = dem ? '0 0 18px rgba(230,230,255,.55)' : '0 0 22px rgba(255,190,80,.8)';
  }
  var ngayCu = '';
  function veNgay() {
    var d = new Date(), khoa = d.toDateString();
    if (khoa === ngayCu) return; ngayCu = khoa;
    $('ngay').textContent = THU[d.getDay()] + ', ' + d.getDate() + ' tháng ' + (d.getMonth() + 1) + ', ' + d.getFullYear();
    if (CD.amLich) {
      var l = window.AmLich.tuNgay(d);
      $('amlich').innerHTML = (thoiTietNay ? '<b>' + thoiTietNay.nhiet + '°C</b> ' + anToan(MO_TA_TT[thoiTietNay.ma] || '') + ' ở ' + anToan((CD.toaDo && CD.toaDo.hien) || CD.thanhPho) + '<br>' : '') + '<b>' + l.ngay + ' tháng ' + (l.thang === 1 ? 'Giêng' : l.thang === 12 ? 'Chạp' : l.thang) + (l.nhuan ? ' nhuận' : '') + '</b> âm lịch · năm ' + l.namCanChi + ' · ' + l.tietKhi;
    } else $('amlich').textContent = '';
    veSuKien();
  }
  function veSuKien() {
    var sk = $('sk'); sk.textContent = '';
    suKienSapToi(30).slice(0, 4).forEach(function (x) {
      var c = el('div', 'chip' + (x.con === 0 ? ' homnay' : ''));
      var b = el('b', null, x.con === 0 ? 'Hôm nay' : x.con === 1 ? 'Ngày mai' : 'Còn ' + x.con + ' ngày');
      c.appendChild(b); c.appendChild(document.createTextNode(' · ' + x.ten + (x.nam && !x.motLan && x.cuaMai ? ' (' + (x.luc.getFullYear() - x.nam) + ' năm)' : '')));
      sk.appendChild(c);
    });
  }
  function ngayDacBiet() {
    var homnayDs = suKienSapToi(0), fx = [];
    homnayDs.forEach(function (x) { (FX_NGAY[x.kieu] || ['lapanh']).forEach(function (f) { if (fx.indexOf(f) < 0) fx.push(f); }); });
    var d = new Date(); if (d.getMonth() === 11 && d.getDate() === 31 && d.getHours() >= 20) fx.push('phaohoa');
    return { ds: homnayDs, fx: fx };
  }
  var chaoHomNay = '';
  function chaoNgayDacBiet() {
    var dd = ngayDacBiet(), khoa = new Date().toDateString() + new Date().getHours();
    if (!dd.ds.length || chaoHomNay === khoa) return;
    chaoHomNay = khoa;
    dd.fx.forEach(function (f) { HU.them(f, 60); });
    var lc = $('loichao'), uu = dd.ds.find(function (x) { return x.cuaMai; }) || dd.ds[0];
    lc.textContent = uu.ten; lc.classList.add('hien'); setTimeout(function () { lc.classList.remove('hien'); }, 12000);
  }

  // ---------- ẢNH THẬT TỪ WIKIMEDIA COMMONS ----------
  var docMan = function () { return window.innerHeight > window.innerWidth; };
  function coAnh() {
    var dpr = Math.min(2, window.devicePixelRatio || 1), can = Math.max(screen.width, screen.height) * dpr * (docMan() ? 1.6 : 1);
    var muc = [1280, 1920, 2560, 3840]; for (var i = 0; i < muc.length; i++) if (muc[i] >= can) return muc[i]; return 3840;
  }
  var DUNG_ANH = /^(public domain|pd|cc0|cc[ -]by|attribution|gfdl|no restrictions|copyrighted free use|free art license|nasa|esa)/i;
  function goiApi(timKiem, rong) {
    var url = 'https://commons.wikimedia.org/w/api.php?action=query&format=json&formatversion=2&generator=search&gsrnamespace=6&gsrlimit=40' +
      '&gsrsearch=' + encodeURIComponent(timKiem) + '&prop=imageinfo&iiprop=url%7Csize%7Cmime%7Cextmetadata&iiurlwidth=' + rong +
      '&iiextmetadatafilter=Artist%7CLicenseShortName%7CObjectName';
    return fetch(url + '&origin=*').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .catch(function () { return jsonp(url); });
  }
  var demJsonp = 0;
  function jsonp(url) {
    return new Promise(function (ok, loi) {
      var ten = '__hn' + (++demJsonp) + '_' + Date.now(), s = document.createElement('script'), het = setTimeout(function () { don(); loi(new Error('het gio')); }, 15000);
      function don() { clearTimeout(het); delete window[ten]; s.remove(); }
      window[ten] = function (d) { don(); ok(d); };
      s.onerror = function () { don(); loi(new Error('jsonp')); };
      s.src = url + '&callback=' + ten; document.head.appendChild(s);
    });
  }
  function boThe(html) { var d = document.createElement('div'); d.innerHTML = String(html || '').replace(/<script[\s\S]*?<\/script>/gi, ''); return (d.textContent || '').replace(/\s+/g, ' ').trim(); }
  function locAnh(data, canh) {
    var vutru = canh.goi === 'vu-tru', doc = docMan(), ra = [];
    ((data && data.query && data.query.pages) || []).forEach(function (p) {
      var ii = p.imageinfo && p.imageinfo[0]; if (!ii || !ii.thumburl) return;
      if (!/jpe?g|png/.test(ii.mime || '')) return;
      var tl = ii.width / ii.height;
      if (Math.max(ii.width, ii.height) < (vutru ? 1200 : 1800)) return;
      if (!doc && tl < (vutru ? 0.95 : 1.2)) return;
      if (doc && tl > 2.4) return;
      var md = ii.extmetadata || {}, gp = boThe(md.LicenseShortName && md.LicenseShortName.value);
      if (gp && !DUNG_ANH.test(gp)) return;
      ra.push({ u: ii.thumburl, w: ii.width, h: ii.height, tg: boThe(md.Artist && md.Artist.value).slice(0, 80) || 'Không rõ tác giả', gp: gp || 'Giấy phép tự do', link: ii.descriptionurl, ten: boThe(md.ObjectName && md.ObjectName.value) || p.title.replace(/^File:/, '').replace(/\.\w+$/, ''), td: p.index || 0, nhom: 0 });
    });
    ra.sort(function (a, b) { return a.td - b.td; });
    if (doc) ra.sort(function (a, b) { return (b.h / b.w > 1) - (a.h / a.w > 1); });
    return ra;
  }
  var _coVideo = null;
  function coVideo() { if (document.documentElement.classList.contains('is-plash-app')) return false; if (_coVideo === null) { var v = document.createElement('video'); _coVideo = !!(v.canPlayType && (v.canPlayType('video/webm; codecs="vp9"') || v.canPlayType('video/mp4'))); } return _coVideo; }
  function goiApiVideo(timKiem) {
    var url = 'https://commons.wikimedia.org/w/api.php?action=query&format=json&formatversion=2&generator=search&gsrnamespace=6&gsrlimit=40' +
      '&gsrsearch=' + encodeURIComponent(timKiem + ' filetype:video') + '&prop=videoinfo&viprop=url%7Csize%7Cmime%7Cderivatives%7Cextmetadata&viurlwidth=1920' +
      '&viextmetadatafilter=Artist%7CLicenseShortName%7CObjectName';
    return fetch(url + '&origin=*').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(function () { return jsonp(url); });
  }
  function locVideo(data) {
    var v = document.createElement('video'), ra = [];
    ((data && data.query && data.query.pages) || []).forEach(function (p) {
      var ii = p.videoinfo && p.videoinfo[0]; if (!ii || !ii.derivatives) return;
      if (ii.width < 1000 || (ii.duration && ii.duration < 6)) return;
      var tot = null;
      ii.derivatives.forEach(function (d) {
        if (!d.src || !d.type || !/^video\//.test(d.type) || !v.canPlayType(d.type)) return;
        var h = d.height || 0; if (h > 1080 || h < 480) return;
        var diem = h + (/mp4/.test(d.type) ? 5 : 0);
        if (!tot || diem > tot.diem) tot = { src: d.src, diem: diem };
      });
      if (!tot) return;
      var md = ii.extmetadata || {}, gp = boThe(md.LicenseShortName && md.LicenseShortName.value);
      if (gp && !DUNG_ANH.test(gp)) return;
      ra.push({ v: tot.src, u: ii.thumburl || '', w: ii.width, h: ii.height, tg: boThe(md.Artist && md.Artist.value).slice(0, 80) || 'Không rõ tác giả', gp: gp || 'Giấy phép tự do', link: ii.descriptionurl, ten: boThe(md.ObjectName && md.ObjectName.value) || p.title.replace(/^File:/, '').replace(/\.\w+$/, ''), td: p.index || 0 });
    });
    ra.sort(function (a, b) { return a.td - b.td; });
    return ra;
  }
  var dangTai = {};
  function danhSachAnh(canh) {
    var rong = coAnh(), khoa = 'hinhnen-mai.anh.' + canh.id + '.' + rong + (docMan() ? 'd' : 'n');
    try { var c = JSON.parse(localStorage.getItem(khoa) || 'null'); if (c && Date.now() - c.t < 30 * 864e5 && c.ds.length) return Promise.resolve(c.ds); } catch (e) {}
    if (dangTai[khoa]) return dangTai[khoa];
    var ds = [], co = {};
    if (canh.video) {
      var pv = goiApiVideo(canh.q).then(function (d) { ds = locVideo(d); delete dangTai[khoa]; if (ds.length) try { localStorage.setItem(khoa, JSON.stringify({ t: Date.now(), ds: ds.slice(0, 20) })); } catch (e) {} return ds; }, function (e) { delete dangTai[khoa]; throw e; });
      dangTai[khoa] = pv; return pv;
    }
    function them(m) { m.forEach(function (x) { if (!co[x.u]) { co[x.u] = 1; ds.push(x); } }); }
    var p = goiApi(canh.q + ' incategory:Featured_pictures_on_Wikimedia_Commons', rong).then(function (d) { them(locAnh(d, canh)); })
      .then(function () { if (ds.length < 8) return goiApi(canh.q + ' incategory:Quality_images', rong).then(function (d) { them(locAnh(d, canh)); }); })
      .then(function () { if (ds.length < 5) return goiApi(canh.q + ' filetype:bitmap', rong).then(function (d) { them(locAnh(d, canh)); }); })
      .then(function () {
        delete dangTai[khoa];
        if (ds.length) try { localStorage.setItem(khoa, JSON.stringify({ t: Date.now(), ds: ds.slice(0, 30) })); } catch (e) { try { Object.keys(localStorage).forEach(function (k) { if (k.indexOf('hinhnen-mai.anh.') === 0) localStorage.removeItem(k); }); } catch (e2) {} }
        return ds;
      }, function (e) { delete dangTai[khoa]; throw e; });
    dangTai[khoa] = p; return p;
  }

  // ---------- CHỌN CẢNH ----------
  function oHienTai() { var d = new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / (CD.chuKy * 60000)); }
  function chonCanh(o) {
    var mua = muaHienTai(), gio = new Date().getHours(), dem = laDem(gio);
    var ds = CANH.filter(function (c) { return CD.goi[c.goi] !== false && (!c.video || (CD.video && coVideo())) && (!c.mua || c.mua.indexOf(mua) >= 0) && (c.buoi !== 'dem' || dem); });
    if (!ds.length) ds = CANH.slice();
    var gan = CD.lichSu.slice(-Math.floor(ds.length * 0.6));
    var loc = ds.filter(function (c) { return gan.indexOf(c.id) < 0; }); if (loc.length) ds = loc;
    var soTrongGoi = {}; ds.forEach(function (c) { soTrongGoi[c.goi] = (soTrongGoi[c.goi] || 0) + 1; });
    var r = ngauNhien(hash(o * 7919 + 17)), tong = 0;
    var tso = ds.map(function (c) {
      var w = GOI[c.goi].trongSo * 40 / (soTrongGoi[c.goi] || 1) * (c.mua ? 3 : 1);
      if (dem && (c.goi === 'dem-sao' || c.goi === 'vu-tru')) w *= 4;
      if (CD.yeuThich.indexOf(c.id) >= 0) w *= 1.6;
      tong += w; return w;
    });
    var x = r() * tong;
    for (var i = 0; i < ds.length; i++) { x -= tso[i]; if (x <= 0) return ds[i]; }
    return ds[ds.length - 1];
  }

  // ---------- HIỂN THỊ CẢNH ----------
  var lopAnh = 0, canhNay = null, anhNay = null, dsAnhNay = [], thuTuTai = 0, lichSuXem = [], viTriXem = -1;
  function datNen(url, xong) {
    if (url && typeof url === 'object') {
      if (!url.v) url = url.u;
      else {
        var item = url, vd = document.createElement('video'), xongRoi = false;
        vd.muted = true; vd.loop = true; vd.autoplay = true; vd.playsInline = true; vd.setAttribute('playsinline', ''); vd.setAttribute('muted', '');
        if (item.u) vd.poster = item.u;
        vd.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover';
        var hong = function () { if (xongRoi) return; xongRoi = true; vd.remove(); if (item.u) datNen(item.u, xong); else if (xong) xong(false); };
        var het = setTimeout(hong, 12000);
        vd.addEventListener('canplay', function () {
          if (xongRoi) return; xongRoi = true; clearTimeout(het);
          var moi = $('anh' + (1 - lopAnh)), cu = $('anh' + lopAnh);
          moi.querySelectorAll('video').forEach(function (x) { x.remove(); });
          moi.style.backgroundImage = item.u ? 'url("' + item.u.replace(/"/g, '%22') + '")' : 'none'; moi.appendChild(vd); var pl = vd.play(); if (pl && pl.catch) pl.catch(function () {});
          moi.classList.add('hien'); cu.classList.remove('hien'); lopAnh = 1 - lopAnh;
          setTimeout(function () { cu.querySelectorAll('video').forEach(function (x) { x.pause(); x.remove(); }); }, 3000);
          xong && xong(true);
        }, { once: true });
        vd.addEventListener('error', function () { clearTimeout(het); hong(); }, { once: true });
        vd.src = item.v; vd.load();
        return;
      }
    }
    var img = new Image(); img.decoding = 'async';
    img.onload = function () {
      var moi = $('anh' + (1 - lopAnh)), cu = $('anh' + lopAnh);
      moi.querySelectorAll('video').forEach(function (x) { x.remove(); });
      moi.style.backgroundImage = 'url("' + url.replace(/"/g, '%22') + '")'; moi.style.animationDelay = (-Math.random() * 100) + 's';
      moi.classList.add('hien'); cu.classList.remove('hien'); lopAnh = 1 - lopAnh;
      setTimeout(function () { cu.querySelectorAll('video').forEach(function (x) { x.pause(); x.remove(); }); }, 3000);
      xong && xong(true);
    };
    img.onerror = function () { xong && xong(false); };
    img.src = url;
  }
  function canhVe(canh, mua) {
    var c = window.VeCanh(Math.min(1920, innerWidth), Math.min(1200, innerHeight), hash((canh ? canh.id.length * 131 : 7) + oHienTai()), new Date().getHours(), mua, canh && canh.goi);
    return c.toDataURL('image/jpeg', 0.88);
  }
  function hienCanh(canh, chiSoAnh, ghiLichSu) {
    var tt = ++thuTuTai, mua = muaHienTai();
    canhNay = canh;
    if (ghiLichSu !== false) {
      CD.lichSu = CD.lichSu.filter(function (x) { return x !== canh.id; }).concat(canh.id).slice(-80);
      lichSuXem = lichSuXem.slice(0, viTriXem + 1).concat(canh.id); viTriXem = lichSuXem.length - 1;
    }
    CD.daDen[canh.id] = 1;
    $('tennoi').textContent = canh.ten;
    $('chonoi').textContent = canh.noi + ' · ' + GOI[canh.goi].ten + (CD.yeuThich.indexOf(canh.id) >= 0 ? ' · đã thả tim' : '');
    $('bTim').classList.toggle('bat', CD.yeuThich.indexOf(canh.id) >= 0);
    var fx = CD.hieuUng ? canh.fx.concat(CD.fxLuon || []) : [];
    if (CD.hieuUng) ngayDacBiet().fx.forEach(function (f) { fx.push(f); });
    HU.dat(fx, mua);
    if (AT.dangPhat()) AT.bat(canh.am);
    $('nguon').textContent = 'Đang tìm ảnh…';
    danhSachAnh(canh).then(function (ds) {
      if (tt !== thuTuTai) return;
      dsAnhNay = ds;
      if (!ds.length) throw new Error('khong co anh');
      var i = chiSoAnh != null ? chiSoAnh : ((CD.chiSo[canh.id] == null ? -1 : CD.chiSo[canh.id]) + 1) % ds.length;
      thuAnh(canh, ds, i, 0, tt);
    }).catch(function () {
      if (tt !== thuTuTai) return;
      dsAnhNay = []; anhNay = null;
      datNen(canhVe(canh, mua));
      $('nguon').textContent = 'Cảnh vẽ tạm · chưa tải được ảnh thật, sẽ thử lại sau';
      $('xemthu').style.display = location.protocol === 'https:' && /claude|anthropic/.test(location.hostname) ? 'block' : 'none';
      setTimeout(function () { if (tt === thuTuTai) hienCanh(canh, null, false); }, 10 * 60000);
    });
    CD.hienTai = { o: oHienTai(), id: canh.id, ngay: new Date().toDateString() }; luu(); veTuVung();
    clearTimeout(henFxNN); henFxNN = setTimeout(fxNgauNhien, 6000);
    datAnhSang();
  }
  function thuAnh(canh, ds, i, lan, tt) {
    var a = ds[i];
    datNen(a, function (ok) {
      if (tt !== thuTuTai) return;
      if (!ok) { if (lan < 3 && ds.length > 1) return thuAnh(canh, ds, (i + 1) % ds.length, lan + 1, tt); datNen(canhVe(canh, muaHienTai())); $('nguon').textContent = 'Cảnh vẽ tạm · ảnh chưa tải được'; return; }
      anhNay = a; CD.chiSo[canh.id] = i; luu(); veTuVung();
      var ng = $('nguon'); ng.textContent = '';
      ng.appendChild(document.createTextNode((a.v ? 'Video ' : 'Ảnh ') + (i + 1) + '/' + ds.length + ' · ' + a.tg + ' · ' + a.gp + ' · '));
      var l = el('a', null, 'Wikimedia Commons'); l.href = a.link; l.target = '_blank'; l.rel = 'noopener'; ng.appendChild(l);
      $('xemthu').style.display = 'none';
    });
  }
  function canhTiep(huong) {
    if (huong < 0 && viTriXem > 0) { viTriXem--; hienCanh(timCanh[lichSuXem[viTriXem]], null, false); return; }
    if (huong > 0 && viTriXem < lichSuXem.length - 1) { viTriXem++; hienCanh(timCanh[lichSuXem[viTriXem]], null, false); return; }
    var c = chonCanh(oHienTai() * 31 + Date.now() % 100000); hienCanh(c);
  }
  function anhKhac() { if (!canhNay) return; if (dsAnhNay.length > 1) { var i = ((CD.chiSo[canhNay.id] || 0) + 1) % dsAnhNay.length; thuAnh(canhNay, dsAnhNay, i, 0, thuTuTai); bao('Góc nhìn khác của <b>' + anToan(canhNay.ten) + '</b>', 2.5); } else bao('Nơi này chưa có thêm ảnh khác', 2.5); }

  // hiệu ứng ngẫu nhiên hợp với cảnh
  var BO_FX = { gio: ['may', 'chim', 'nang', 'bocongan', 'bui'], mua: ['mua', 'suong', 'set'], song: ['lapanh', 'chim', 'may', 'nang'], thac: ['suong', 'lapanh', 'chim', 'buom'],
    rung: ['la', 'buom', 'domdom', 'nang', 'bocongan', 'chim'], dem: ['sao', 'saobang', 'domdom', 'longden', 'muasaobang'], 'vu-tru': ['sao', 'saobang', 'muasaobang', 'lapanh'], lua: ['tanlua', 'bui'] };
  var MUA_THEM = { xuan: ['canhhoa', 'buom', 'bocongan'], ha: ['buom', 'nang', 'domdom'], thu: ['la', 'suong'], dong: ['tuyet', 'lapanh'] };
  var henFxNN = null, fxVuaThem = [];
  function fxNgauNhien() {
    clearTimeout(henFxNN);
    if (!CD.hieuUng || !CD.fxNgauNhien || !canhNay) return;
    var mua = muaHienTai(), dem = laDem(new Date().getHours()), ve = canhNay.goi === 'vu-tru' || canhNay.goi === 'dem-sao';
    var bo = (BO_FX[canhNay.am] || BO_FX.gio).slice();
    if (!ve && canhNay.goi !== 'meo') MUA_THEM[mua].forEach(function (f) { bo.push(f); });
    if (dem && !ve) bo.push('saobang', 'domdom');
    if (canhNay.fx.indexOf('tuyet') >= 0 || mua === 'dong') bo.push('tuyet');
    if (/Na Uy|Iceland|Phần Lan|Canada|Alaska|Bắc Cực/.test(canhNay.noi) && (dem || ve)) bo.push('cucquang');
    var dang = HU.dangCo();
    bo = bo.filter(function (f, i) { return bo.indexOf(f) === i && dang.indexOf(f) < 0 && fxVuaThem.indexOf(f) < 0; });
    var so = Math.random() < 0.35 ? 2 : 1, giay = CD.fxPhut * 60;
    fxVuaThem = [];
    for (var i = 0; i < so && bo.length; i++) { var f = bo.splice(Math.random() * bo.length | 0, 1)[0]; HU.them(f, giay); fxVuaThem.push(f); }
    henFxNN = setTimeout(fxNgauNhien, giay * 1000);
  }

  // ---------- COLLOCATION TIẾNG ANH ----------
  var CHU_DE_GOI = { 'ky-quan': 'dl', 'quoc-gia': 'dl', 'phong-canh': 'tn', 'video': 'tn', 'con-vat': 'dv', 'meo': 'dv', 'dem-sao': 'vt', 'vu-tru': 'vt' };
  var colLech = 0, colNay = null;
  var KHEN = ['Chuẩn rồi!', 'Giỏi quá!', 'Đúng rồi!', 'Tuyệt!', 'Chính xác!', 'Quá đỉnh!'];
  function tronMang(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.random() * (i + 1) | 0, t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function timCol(ten) { var C = window.COLLOCATION || []; for (var i = 0; i < C.length; i++) if (C[i][0] === ten) return C[i]; return null; }
  function chonCol() {
    var C = window.COLLOCATION || []; if (!C.length || !canhNay) return null;
    CD.colSai = CD.colSai || [];
    var h = hash(canhNay.id.length * 977 + canhNay.id.charCodeAt(0) * 31 + canhNay.id.charCodeAt(canhNay.id.length - 1) + (CD.chiSo[canhNay.id] || 0) * 7 + Math.floor(Date.now() / 7200000) + colLech * 131);
    if (CD.colSai.length && h % 4 === 0) { var r = timCol(CD.colSai[h % CD.colSai.length]); if (r) return r; }
    var cd = CHU_DE_GOI[canhNay.goi] || 'tn';
    var nhom = C.filter(function (x) { return x[5] === (h % 10 < 3 ? 'ch' : cd); });
    if (!nhom.length) nhom = C;
    return nhom[(h >>> 4) % nhom.length];
  }
  function veTuVung() {
    var o = $('tuvung');
    if (!CD.tuVung || !canhNay || !(window.COLLOCATION || []).length) { o.style.display = 'none'; return; }
    var r = chonCol(); if (!r) { o.style.display = 'none'; return; }
    colNay = r; o.style.display = '';
    $('tvTu').textContent = r[0]; $('tvNghia').textContent = r[1]; $('tvVd').textContent = r[2];
    o.dataset.tu = r[0]; o.dataset.vd = r[2];
    CD.colDaGap = (CD.colDaGap || []).filter(function (x) { return x !== r[0]; }); CD.colDaGap.push(r[0]);
    if (CD.colDaGap.length > 60) CD.colDaGap.shift();
    taoBai();
  }
  function veDiem() {
    $('tvDiem').textContent = 'Đúng ' + (CD.colDung || 0) + ' câu · chuỗi ' + (CD.colChuoi || 0) + ((CD.colSai || []).length ? ' · cần ôn ' + CD.colSai.length : '');
  }
  function taoBai() {
    if (!colNay) return;
    var r = colNay, hoi = $('tvHoi'), lua = $('tvLua'), kq = $('tvKq'), cu = (CD.colDaGap || []).filter(function (x) { return x !== r[0]; });
    var kieu = Math.random(), cau = r, dung, cacLua;
    if (kieu < 0.3 && cu.length >= 3) {
      cau = timCol(cu[Math.random() * cu.length | 0]) || r;
      var nghiaKhac = tronMang((window.COLLOCATION || []).filter(function (x) { return x[1] !== cau[1]; })).slice(0, 3).map(function (x) { return x[1]; });
      hoi.innerHTML = 'Ôn lại: <b>' + cau[0] + '</b> nghĩa là gì?';
      dung = cau[1]; cacLua = tronMang([dung].concat(nghiaKhac));
    } else {
      if (kieu < 0.5 && cu.length >= 3) cau = timCol(cu[Math.random() * cu.length | 0]) || r;
      var i = cau[2].indexOf(cau[3]);
      hoi.innerHTML = 'Điền từ đúng: ' + cau[2].slice(0, i).replace(/</g, '&lt;') + '<b>_____</b>' + cau[2].slice(i + cau[3].length).replace(/</g, '&lt;');
      dung = cau[3]; cacLua = tronMang([dung].concat(cau[4]));
    }
    kq.textContent = ''; lua.innerHTML = ''; $('tvVd').style.display = 'none';
    cacLua.forEach(function (t) {
      var b = el('button', null, t);
      b.onclick = function (e) {
        e.stopPropagation(); if (lua.dataset.xong === '1') return; lua.dataset.xong = '1';
        CD.colSai = CD.colSai || [];
        Array.prototype.forEach.call(lua.children, function (x) { if (x.textContent === dung) x.classList.add('dung'); });
        if (t === dung) {
          CD.colDung = (CD.colDung || 0) + 1; CD.colChuoi = (CD.colChuoi || 0) + 1;
          CD.colSai = CD.colSai.filter(function (x) { return x !== cau[0]; });
          kq.textContent = KHEN[Math.random() * KHEN.length | 0] + ' ' + cau[0] + ': ' + cau[1];
          doc(cau[2]);
          var bb = b.getBoundingClientRect(); try { HU.no(bb.left + bb.width / 2, bb.top); } catch (er) {}
          if (CD.colChuoi % 5 === 0) { try { HU.phaoHoa(); } catch (er) {} bao('Chuỗi <b>' + CD.colChuoi + '</b> câu đúng liền!', 3); }
        } else {
          b.classList.add('sai'); CD.colChuoi = 0;
          if (CD.colSai.indexOf(cau[0]) < 0) CD.colSai.push(cau[0]);
          if (CD.colSai.length > 50) CD.colSai.shift();
          kq.textContent = 'Chưa đúng. Đáp án: ' + dung + ' (' + cau[0] + ': ' + cau[1] + ')';
        }
        $('tvVd').style.display = ''; khamPha('collocation'); luu(); veDiem();
      };
      lua.appendChild(b);
    });
    lua.dataset.xong = ''; veDiem();
  }
  function doc(chu) { try { var u = new window.SpeechSynthesisUtterance(chu); u.lang = "en-US"; u.rate = 0.9; window.speechSynthesis.cancel(); window.speechSynthesis.speak(u); } catch (e) {} }

  // ---------- THỜI TIẾT THẬT ----------
  var MO_TA_TT = { 0: 'trời quang', 1: 'ít mây', 2: 'có mây', 3: 'nhiều mây', 45: 'sương mù', 48: 'sương mù', 51: 'mưa phùn', 53: 'mưa phùn', 55: 'mưa phùn dày', 56: 'mưa phùn lạnh', 57: 'mưa phùn lạnh', 61: 'mưa nhỏ', 63: 'mưa vừa', 65: 'mưa to', 66: 'mưa lạnh', 67: 'mưa lạnh', 71: 'tuyết nhẹ', 73: 'tuyết', 75: 'tuyết dày', 77: 'mưa tuyết', 80: 'mưa rào', 81: 'mưa rào', 82: 'mưa rào to', 85: 'tuyết', 86: 'tuyết dày', 95: 'giông', 96: 'giông, mưa đá', 99: 'giông, mưa đá' };
  var thoiTietNay = null;
  function layJson(url) { return fetch(url).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }
  function capNhatThoiTiet() {
    if (!CD.thoiTiet || !CD.thanhPho) { thoiTietNay = null; return; }
    var toaDo = CD.toaDo && CD.toaDo.ten === CD.thanhPho ? Promise.resolve(CD.toaDo) :
      layJson('https://geocoding-api.open-meteo.com/v1/search?count=1&language=vi&name=' + encodeURIComponent(CD.thanhPho)).then(function (d) {
        var r = d.results && d.results[0]; if (!r) throw new Error('khong tim thay'); CD.toaDo = { ten: CD.thanhPho, lat: r.latitude, lon: r.longitude, hien: r.name }; luu(); return CD.toaDo; });
    toaDo.then(function (t) { return layJson('https://api.open-meteo.com/v1/forecast?timezone=auto&current=temperature_2m,weather_code,is_day&latitude=' + t.lat + '&longitude=' + t.lon); })
      .then(function (d) {
        var c = d.current || {}; thoiTietNay = { nhiet: Math.round(c.temperature_2m), ma: c.weather_code };
        ngayCu = ''; veNgay();
        if (!CD.hieuUng) return;
        var m = c.weather_code, fx = [];
        if (m >= 95) fx = ['set']; else if ((m >= 51 && m <= 67) || (m >= 80 && m <= 82)) fx = ['mua']; else if ((m >= 71 && m <= 77) || m === 85 || m === 86) fx = ['tuyet']; else if (m === 45 || m === 48) fx = ['suong']; else if (m === 2 || m === 3) fx = ['may'];
        fx.forEach(function (f) { HU.them(f, 35 * 60); });
      }).catch(function () { thoiTietNay = null; });
  }

  // ánh sáng theo giờ
  function datAnhSang() {
    var t = $('toi'), h = new Date().getHours() + new Date().getMinutes() / 60, bg = 'transparent';
    if (CD.anhSang && canhNay && canhNay.goi !== 'vu-tru' && canhNay.buoi !== 'dem') {
      if (h < 5 || h >= 21) bg = 'linear-gradient(180deg,rgba(8,14,40,.45),rgba(8,14,40,.3))';
      else if (h < 7) bg = 'linear-gradient(180deg,rgba(255,170,190,.16),rgba(60,60,120,.15))';
      else if (h >= 17 && h < 19) bg = 'linear-gradient(180deg,rgba(255,150,60,.08),rgba(255,120,50,.18))';
      else if (h >= 19) bg = 'linear-gradient(180deg,rgba(20,24,60,.35),rgba(40,20,50,.25))';
    }
    t.style.background = bg;
    document.documentElement.style.setProperty('--mau', MAU_MUA[muaHienTai()]);
  }

  // ---------- BẢNG ----------
  var bangMo = null;
  function moBang(id) { dongBang(); bangMo = id; $(id).classList.add('hien'); $('nen').classList.add('hien'); }
  function dongBang() { if (!bangMo) return; $(bangMo).classList.remove('hien'); $('nen').classList.remove('hien'); bangMo = null; }
  function nutDong(b) { var x = el('button', 'dong', '×'); x.title = 'Đóng (Esc)'; x.onclick = dongBang; b.appendChild(x); }

  function moThe() {
    if (!canhNay) return; khamPha('thongtin');
    var b = $('the'); b.textContent = ''; nutDong(b);
    b.appendChild(el('p', null, GOI[canhNay.goi].ten + ' · ' + canhNay.noi));
    b.appendChild(el('h2', 'lon', canhNay.ten));
    b.appendChild(el('p', 'chuyen', canhNay.info));
    if (anhNay) { var p = el('p'); p.textContent = 'Ảnh: ' + anhNay.ten + ' · ' + anhNay.tg + ' · ' + anhNay.gp + ' · '; var a = el('a', null, 'xem trang ảnh'); a.href = anhNay.link; a.target = '_blank'; a.rel = 'noopener'; a.style.color = 'var(--mau)'; p.appendChild(a); b.appendChild(p); }
    var hang = el('div'); hang.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;margin-top:14px';
    var n1 = el('button', 'nutchu chinh', 'Ảnh khác của nơi này'); n1.onclick = function () { dongBang(); anhKhac(); };
    var n2 = el('button', 'nutchu', CD.yeuThich.indexOf(canhNay.id) >= 0 ? 'Bỏ tim' : 'Thả tim'); n2.onclick = function () { thaTim(); moThe(); };
    var n3 = el('button', 'nutchu', 'Cảnh tiếp theo'); n3.onclick = function () { dongBang(); canhTiep(1); };
    hang.append(n1, n2, n3); b.appendChild(hang);
    moBang('the');
  }

  var tabTV = 'tat-ca';
  function moThuVien() {
    khamPha('thuvien');
    var b = $('thuvien'); b.textContent = ''; nutDong(b);
    var soDen = Object.keys(CD.daDen).length;
    b.appendChild(el('h2', null, 'Thư viện cảnh'));
    b.appendChild(el('p', null, 'Bạn đã ghé ' + soDen + '/' + CANH.length + ' nơi. Chấm vàng là nơi đã ghé. Nhấp để đến ngay.'));
    var th = el('div', 'thanh'); var i0 = el('i'); i0.style.width = (soDen / CANH.length * 100) + '%'; th.appendChild(i0); b.appendChild(th);
    var tim = el('input'); tim.id = 'timcanh'; tim.placeholder = 'Tìm nơi, quốc gia...'; b.appendChild(tim);
    var tab = el('div', 'tab'), luoi = el('div', 'luoi');
    [['tat-ca', 'Tất cả']].concat(Object.keys(GOI).map(function (k) { return [k, GOI[k].ten]; })).concat([['yeu-thich', 'Yêu thích']]).forEach(function (t) {
      var x = el('button', t[0] === tabTV ? 'bat' : '', t[1]); x.onclick = function () { tabTV = t[0]; moThuVien(); }; tab.appendChild(x);
    });
    b.append(tab, luoi);
    function ve() {
      luoi.textContent = ''; var q = tim.value.trim().toLowerCase();
      CANH.filter(function (c) { return (tabTV === 'tat-ca' || c.goi === tabTV || (tabTV === 'yeu-thich' && CD.yeuThich.indexOf(c.id) >= 0)) && (!q || (c.ten + ' ' + c.noi).toLowerCase().indexOf(q) >= 0); })
        .forEach(function (c) {
          var o = el('div', 'o' + (CD.daDen[c.id] ? ' da' : ''));
          try { var cc = JSON.parse(localStorage.getItem('hinhnen-mai.anh.' + c.id + '.' + coAnh() + (docMan() ? 'd' : 'n')) || 'null'); if (cc && cc.ds[0]) o.style.backgroundImage = 'url("' + cc.ds[0].u.replace(/\/\d+px-/, '/330px-').replace(/"/g, '%22') + '")'; } catch (e) {}
          o.append(el('b', null, c.ten), el('small', null, c.noi + (c.mua ? ' · ' + c.mua.map(function (m) { return TEN_MUA[m]; }).join(', ') : '')));
          o.onclick = function () { dongBang(); hienCanh(c); }; luoi.appendChild(o);
        });
      if (!luoi.children.length) luoi.appendChild(el('p', null, tabTV === 'yeu-thich' ? 'Chưa có cảnh nào được thả tim.' : 'Không tìm thấy nơi nào.'));
    }
    tim.oninput = ve; ve(); moBang('thuvien');
  }

  function moBiMat() {
    var b = $('bimat'); b.textContent = ''; nutDong(b);
    var n = Object.keys(CD.daKham).length;
    b.appendChild(el('h2', null, 'Tất cả cách chơi'));
    b.appendChild(el('p', null, 'Đã mở hết ' + BI_MAT.length + ' cách chơi. Hiệu ứng cũng tự thay đổi theo ảnh, bạn không cần nhớ phím nào.'));
    var g = el('div', 'bm');
    BI_MAT.slice().sort(function (a, c) { return (CD.daKham[c[0]] ? 1 : 0) - (CD.daKham[a[0]] ? 1 : 0); }).forEach(function (x) {
      var co = CD.daKham[x[0]], o = el('div', co ? 'co' : '');
      o.append(el('b', null, co ? x[1] : 'Chưa mở khoá'), el('span', null, co ? x[2] : x[3])); g.appendChild(o);
    });
    b.appendChild(g);
    b.appendChild(el('h3', null, 'Hộ chiếu du lịch'));
    b.appendChild(el('p', null, 'Đã ghé ' + Object.keys(CD.daDen).length + '/' + CANH.length + ' nơi, thả tim ' + CD.yeuThich.length + ' nơi.'));
    moBang('bimat');
  }

  var thangLich = null;
  function moLich(doi) {
    khamPha('lichthang');
    var nay = homNay(); if (!thangLich || doi === 0) thangLich = new Date(nay.getFullYear(), nay.getMonth(), 1);
    if (doi) thangLich = new Date(thangLich.getFullYear(), thangLich.getMonth() + doi, 1);
    var b = $('lich'); b.textContent = ''; nutDong(b);
    var dau = el('div', 'lichdau'), tr = el('button', 'nutchu', '‹'), sa = el('button', 'nutchu', '›'), tieuDe = el('h2', null, 'Tháng ' + (thangLich.getMonth() + 1) + ', ' + thangLich.getFullYear());
    tr.onclick = function () { moLich(-1); }; sa.onclick = function () { moLich(1); };
    var giua = el('div'); giua.appendChild(tieuDe); var l0 = window.AmLich.tuNgay(new Date(thangLich.getFullYear(), thangLich.getMonth(), 15)); giua.appendChild(el('p', null, 'Năm ' + l0.namCanChi + ' · tuổi ' + l0.conGiap));
    dau.append(tr, giua, sa); b.appendChild(dau);
    var luoi = el('div', 'lich');
    ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].forEach(function (t) { luoi.appendChild(el('div', 't', t)); });
    var batDau = (thangLich.getDay() + 6) % 7, d0 = new Date(thangLich.getFullYear(), thangLich.getMonth(), 1 - batDau);
    var leThang = {};
    var tatCa = tatCaNgayCuaMai().map(function (x) { return Object.assign({ cuaMai: true }, x); });
    LE_DUONG.forEach(function (l) { tatCa.push({ ngay: l[0], thang: l[1], ten: l[2] }); });
    LE_AM.forEach(function (l) { tatCa.push({ ngay: l[0], thang: l[1], am: true, ten: l[2] }); });
    tatCa.forEach(function (x) { if (!CD.ngayLe && !x.cuaMai) return; var d = lanToiCua(x, new Date(thangLich.getFullYear(), thangLich.getMonth(), 1)); if (d && d.getMonth() === thangLich.getMonth() && d.getFullYear() === thangLich.getFullYear()) (leThang[d.getDate()] = leThang[d.getDate()] || []).push(x.ten); });
    var soO = Math.ceil((batDau + new Date(thangLich.getFullYear(), thangLich.getMonth() + 1, 0).getDate()) / 7) * 7;
    for (var i = 0; i < soO; i++) {
      var d = new Date(d0.getFullYear(), d0.getMonth(), d0.getDate() + i), l = window.AmLich.tuNgay(d), trong = d.getMonth() === thangLich.getMonth();
      var o = el('div', 'd' + (trong ? '' : ' ngoai') + (+d === +nay ? ' nay' : '') + (trong && leThang[d.getDate()] ? ' le' : '') + (d.getDay() === 0 ? ' cn' : ''));
      o.append(el('b', null, d.getDate()), el('small', null, l.ngay === 1 ? l.ngay + '/' + l.thang : l.ngay));
      if (trong && leThang[d.getDate()]) o.title = leThang[d.getDate()].join(', ');
      luoi.appendChild(o);
    }
    b.appendChild(luoi);
    var ds = Object.keys(leThang).sort(function (a, c) { return a - c; });
    if (ds.length) { b.appendChild(el('h3', null, 'Ngày đáng nhớ trong tháng')); ds.forEach(function (k) { b.appendChild(el('p', null, k + '/' + (thangLich.getMonth() + 1) + ': ' + leThang[k].join(', '))); }); }
    var ve = el('button', 'nutchu', 'Về tháng này'); ve.style.marginTop = '12px'; ve.onclick = function () { moLich(0); }; b.appendChild(ve);
    moBang('lich');
  }

  function moCaiDat() {
    khamPha('tuychon');
    var b = $('caidat'); b.textContent = ''; nutDong(b);
    b.appendChild(el('h2', null, 'Cài đặt'));
    b.appendChild(el('p', null, 'Mọi thay đổi được lưu ngay trên máy này.'));
    function hang(nhan, dk) { var h = el('div', 'hang'), l = el('label', null, nhan); h.append(l, dk); return h; }
    function hop(giaTri, doi) { var c = el('input'); c.type = 'checkbox'; c.checked = !!giaTri; c.onchange = function () { doi(c.checked); luu(); }; return c; }
    function chon(ds, giaTri, doi) { var s = el('select'); ds.forEach(function (o) { var op = el('option', null, o[1]); op.value = o[0]; if (String(o[0]) === String(giaTri)) op.selected = true; s.appendChild(op); }); s.onchange = function () { doi(s.value); luu(); }; return s; }

    b.appendChild(el('h3', null, 'Chủ đề'));
    Object.keys(GOI).forEach(function (k) { b.appendChild(hang(GOI[k].ten + ' (' + CANH.filter(function (c) { return c.goi === k; }).length + ')', hop(CD.goi[k] !== false, function (v) { CD.goi[k] = v; }))); });
    b.appendChild(hang('Dùng video động (cần mạng nhanh hơn)', hop(CD.video, function (v) { CD.video = v; })));
    b.appendChild(el('h3', null, 'Đổi cảnh'));
    b.appendChild(hang('Tự đổi cảnh mỗi', chon([[30, '30 phút'], [60, '1 giờ'], [120, '2 giờ'], [180, '3 giờ'], [240, '4 giờ'], [360, '6 giờ'], [720, '12 giờ'], [1440, '1 ngày']], CD.chuKy, function (v) { CD.chuKy = +v; })));
    b.appendChild(hang('Mùa', chon([['tu-dong', 'Tự động theo tháng'], ['xuan', 'Luôn mùa xuân'], ['ha', 'Luôn mùa hạ'], ['thu', 'Luôn mùa thu'], ['dong', 'Luôn mùa đông']], CD.mua, function (v) { CD.mua = v; datAnhSang(); veDongHo(); })));
    b.appendChild(hang('Ánh sáng đổi theo giờ trong ngày', hop(CD.anhSang, function (v) { CD.anhSang = v; datAnhSang(); })));
    b.appendChild(el('h3', null, 'Hiệu ứng'));
    b.appendChild(hang('Bật hiệu ứng động', hop(CD.hieuUng, function (v) { CD.hieuUng = v; if (canhNay) hienCanh(canhNay, CD.chiSo[canhNay.id], false); })));
    var md = el('input'); md.type = 'range'; md.min = 0; md.max = 2.5; md.step = 0.1; md.value = CD.matDo; md.oninput = function () { CD.matDo = +md.value; HU.matDo(CD.matDo); luu(); };
    b.appendChild(hang('Mật độ hiệu ứng', md));
    b.appendChild(hang('Tiết kiệm pin (ít khung hình hơn)', hop(CD.tietKiem, function (v) { CD.tietKiem = v; HU.tietKiem(v); })));
    b.appendChild(el('h3', null, 'Đồng hồ và lịch'));
    b.appendChild(hang('Kiểu đồng hồ', chon(KIEU_DH.map(function (k) { return [k[0], k[1]]; }), CD.kieuDongHo, function (v) { datKieuDongHo(v); })));
    b.appendChild(hang('Vị trí', chon([['trai', 'Bên trái'], ['giua', 'Ở giữa'], ['phai', 'Bên phải']], CD.viTri, function (v) { CD.viTri = v; datViTri(); })));
    b.appendChild(hang('Giờ 24', hop(CD.gio24, function (v) { CD.gio24 = v; veDongHo(); })));
    b.appendChild(hang('Hiện giây', hop(CD.hienGiay, function (v) { CD.hienGiay = v; latCu = ''; veDongHo(); })));
    b.appendChild(hang('Hiện âm lịch', hop(CD.amLich, function (v) { CD.amLich = v; ngayCu = ''; veNgay(); })));
    b.appendChild(hang('Nhắc ngày lễ Việt Nam', hop(CD.ngayLe, function (v) { CD.ngayLe = v; ngayCu = ''; veNgay(); })));
    b.appendChild(el('h3', null, 'Thời tiết thật và tiếng Anh'));
    b.appendChild(hang('Hiệu ứng theo thời tiết thật', hop(CD.thoiTiet, function (v) { CD.thoiTiet = v; capNhatThoiTiet(); ngayCu = ''; veNgay(); })));
    var tp = el('input'); tp.id = 'thanhPho'; tp.placeholder = 'Ví dụ: Hà Nội'; tp.value = CD.thanhPho || ''; tp.style.cssText = 'background:rgba(255,255,255,.1);border:1px solid var(--vien);border-radius:10px;padding:7px 10px;font-size:16px;width:180px';
    tp.onchange = function () { CD.thanhPho = tp.value.trim(); luu(); capNhatThoiTiet(); bao(CD.thanhPho ? 'Đang lấy thời tiết ở <b>' + anToan(CD.thanhPho) + '</b>' : 'Đã tắt thời tiết', 2.5); };
    b.appendChild(hang('Thành phố của bạn', tp));
    b.appendChild(hang('Hiện collocation tiếng Anh kèm bài tập cho mỗi cảnh', hop(CD.tuVung, function (v) { CD.tuVung = v; veTuVung(); })));
    b.appendChild(el('h3', null, 'Âm thanh'));
    var al = el('input'); al.type = 'range'; al.min = 0; al.max = 1; al.step = 0.05; al.value = CD.amLuong; al.oninput = function () { CD.amLuong = +al.value; AT.amLuong(CD.amLuong); luu(); };
    b.appendChild(hang('Âm lượng âm thanh thiên nhiên', al));

    b.appendChild(el('h3', null, 'Ngày quan trọng'));
    b.appendChild(el('p', null, 'Hình nền sẽ nhắc trước và có hiệu ứng riêng vào đúng ngày.'));
    var ds = el('div', 'ngayds');
    tatCaNgayCuaMai().forEach(function (x, i) {
      var h = el('div'), t = el('div'); t.appendChild(el('span', null, x.ten + ' ')); t.appendChild(el('small', null, x.ngay + '/' + x.thang + (x.nam ? '/' + x.nam : '') + (x.am ? ' âm lịch' : '') + ' · nhắc trước ' + (x.nhacTruoc != null ? x.nhacTruoc : 7) + ' ngày' + (x.tuFile ? ' · ghi trong file' : '')));
      h.appendChild(t);
      if (!x.tuFile) { var xoa = el('button', 'nutchu', 'Xoá'); xoa.onclick = function () { var k = i - (window.NGAY_CUA_MAI || []).length; CD.ngay.splice(k, 1); luu(); ngayCu = ''; veNgay(); moCaiDat(); }; h.appendChild(xoa); }
      ds.appendChild(h);
    });
    if (!ds.children.length) ds.appendChild(el('p', null, 'Chưa có ngày nào.'));
    b.appendChild(ds);
    var f = el('form', 'f');
    f.innerHTML = '<input id="nTen" placeholder="Tên ngày, ví dụ Sinh nhật mẹ" required><input id="nNgay" type="number" min="1" max="31" placeholder="Ngày" required><input id="nThang" type="number" min="1" max="12" placeholder="Tháng" required><input id="nNam" type="number" min="1900" max="2100" placeholder="Năm (nếu có)">' +
      '<div class="rong"><label><input id="nAm" type="checkbox"> Âm lịch</label><label><input id="nMot" type="checkbox"> Chỉ một lần</label><select id="nKieu"><option value="sinh-nhat">Sinh nhật</option><option value="ky-niem">Kỷ niệm</option><option value="le">Ngày lễ</option><option value="viec">Việc cần nhớ</option></select>' +
      '<label>Nhắc trước <input id="nTruoc" type="number" min="0" max="60" value="7" style="width:70px"> ngày</label><button class="nutchu chinh" type="submit">Thêm ngày</button></div>';
    f.onsubmit = function (e) {
      e.preventDefault();
      var x = { ten: $('nTen').value.trim(), ngay: +$('nNgay').value, thang: +$('nThang').value, am: $('nAm').checked, kieu: $('nKieu').value, nhacTruoc: +$('nTruoc').value };
      if ($('nNam').value) x.nam = +$('nNam').value; if ($('nMot').checked && x.nam) x.motLan = true;
      if (!x.ten || !x.ngay || !x.thang) return;
      CD.ngay.push(x); luu(); ngayCu = ''; veNgay(); bao('Đã thêm <b>' + anToan(x.ten) + '</b>'); moCaiDat();
    };
    b.appendChild(f);

    b.appendChild(el('h3', null, 'Sao lưu'));
    b.appendChild(el('p', null, 'Chép đoạn mã này để chuyển ngày quan trọng, cảnh yêu thích và bí mật đã tìm sang máy khác, rồi dán vào ô bên dưới ở máy kia.'));
    var ta = el('textarea'); ta.value = JSON.stringify({ ngay: CD.ngay, yeuThich: CD.yeuThich, daKham: CD.daKham, daDen: CD.daDen }); b.appendChild(ta);
    var hn = el('div'); hn.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;margin-top:8px';
    var chep = el('button', 'nutchu', 'Chép'); chep.onclick = function () { ta.select(); try { navigator.clipboard.writeText(ta.value).then(function () { bao('Đã chép'); }, function () { document.execCommand('copy'); bao('Đã chép'); }); } catch (e) { document.execCommand('copy'); } };
    var nhap = el('button', 'nutchu', 'Nhập từ ô trên'); nhap.onclick = function () { try { var d = JSON.parse(ta.value); ['ngay', 'yeuThich'].forEach(function (k) { if (Array.isArray(d[k])) CD[k] = d[k]; }); ['daKham', 'daDen'].forEach(function (k) { if (d[k] && typeof d[k] === 'object') CD[k] = Object.assign({}, CD[k], d[k]); }); luu(); ngayCu = ''; veNgay(); bao('Đã nhập xong'); moCaiDat(); } catch (e) { bao('Đoạn mã chưa đúng'); } };
    var lam = el('button', 'nutchu', 'Tải lại danh sách ảnh'); lam.onclick = function () { try { Object.keys(localStorage).forEach(function (k) { if (k.indexOf('hinhnen-mai.anh.') === 0) localStorage.removeItem(k); }); } catch (e) {} bao('Sẽ tìm ảnh mới'); if (canhNay) hienCanh(canhNay, null, false); };
    hn.append(chep, nhap, lam); b.appendChild(hn);
    moBang('caidat');
  }

  function moHieuUng() {
    var b = $('hieuung'); b.textContent = ''; nutDong(b);
    b.appendChild(el('h2', null, 'Hiệu ứng'));
    b.appendChild(el('p', null, 'Nhấp một hiệu ứng để xem thử 30 giây. Đánh dấu Luôn bật để giữ nó trên mọi cảnh.'));
    b.appendChild((function () { var h = el('div', 'hang'), l = el('label', null, 'Tự thêm hiệu ứng ngẫu nhiên hợp với ảnh'), c = el('input'); c.type = 'checkbox'; c.checked = CD.fxNgauNhien; c.onchange = function () { CD.fxNgauNhien = c.checked; luu(); fxNgauNhien(); }; h.append(l, c); return h; })());
    b.appendChild((function () { var h = el('div', 'hang'), l = el('label', null, 'Đổi hiệu ứng ngẫu nhiên mỗi'), s = el('select'); [[1, '1 phút'], [3, '3 phút'], [5, '5 phút'], [10, '10 phút'], [30, '30 phút']].forEach(function (o) { var op = el('option', null, o[1]); op.value = o[0]; if (+o[0] === +CD.fxPhut) op.selected = true; s.appendChild(op); }); s.onchange = function () { CD.fxPhut = +s.value; luu(); fxNgauNhien(); }; h.append(l, s); return h; })());
    var g = el('div', 'bm');
    HU.DANH_SACH.forEach(function (f) {
      var o = el('div', (CD.fxLuon || []).indexOf(f) >= 0 ? 'co' : ''); o.style.cursor = 'pointer';
      var t = el('b', null, HU.TEN[f]); var lb = el('label'); lb.style.cssText = 'display:flex;gap:6px;align-items:center;font-size:13px;color:var(--mo);margin-top:4px';
      var c = el('input'); c.type = 'checkbox'; c.checked = (CD.fxLuon || []).indexOf(f) >= 0;
      c.onclick = function (e) { e.stopPropagation(); }; c.onchange = function () { CD.fxLuon = (CD.fxLuon || []).filter(function (x) { return x !== f; }); if (c.checked) CD.fxLuon.push(f); luu(); o.className = c.checked ? 'co' : ''; if (canhNay) { var fx = canhNay.fx.concat(CD.fxLuon); HU.dat(fx, muaHienTai()); } };
      lb.append(c, document.createTextNode('Luôn bật'));
      o.append(t, lb); o.onclick = function () { HU.them(f, 30); bao('Đang thử: <b>' + HU.TEN[f] + '</b>', 2); };
      g.appendChild(o);
    });
    b.appendChild(g);
    moBang('hieuung');
  }

  // ---------- KIỂU ĐỒNG HỒ, VỊ TRÍ ----------
  var KIEU_DH = [['lon', 'Số lớn'], ['kim', 'Đồng hồ kim'], ['chu', 'Giờ bằng chữ'], ['lat', 'Số lật'], ['vong', 'Vòng ngày'], ['goc', 'Gọn nhỏ']];
  function datKieuDongHo(k) { CD.kieuDongHo = k; KIEU_DH.forEach(function (x) { document.body.classList.remove('k-' + x[0]); }); document.body.classList.add('k-' + k); latCu = ''; veDongHo(); luu(); }
  function doiKieuDongHo() { var i = KIEU_DH.findIndex(function (x) { return x[0] === CD.kieuDongHo; }); datKieuDongHo(KIEU_DH[(i + 1) % KIEU_DH.length][0]); bao('Đồng hồ: <b>' + KIEU_DH[(i + 1) % KIEU_DH.length][1] + '</b>', 2); khamPha('kieudongho'); }
  function datViTri() { document.body.classList.remove('vi-trai', 'vi-giua', 'vi-phai'); document.body.classList.add('vi-' + CD.viTri); }

  // ---------- HÀNH ĐỘNG ----------
  function thaTim() {
    if (!canhNay) return; var i = CD.yeuThich.indexOf(canhNay.id);
    if (i >= 0) { CD.yeuThich.splice(i, 1); bao('Đã bỏ tim', 2); } else { CD.yeuThich.push(canhNay.id); HU.them('tim', 6); bao('Đã thả tim <b>' + anToan(canhNay.ten) + '</b>. Cảnh này sẽ xuất hiện thường hơn.', 3); khamPha('yeuthich'); }
    luu(); $('bTim').classList.toggle('bat', i < 0);
    $('chonoi').textContent = canhNay.noi + ' · ' + GOI[canhNay.goi].ten + (i < 0 ? ' · đã thả tim' : '');
  }
  function batTatAmThanh() {
    khamPha('amthanh');
    if (AT.dangPhat()) { AT.tat(); CD.amThanh = false; bao('Đã tắt âm thanh', 2); }
    else { AT.amLuong(CD.amLuong); if (AT.bat(canhNay ? canhNay.am : 'gio')) { CD.amThanh = true; bao('Âm thanh: <b>' + ({ gio: 'gió', mua: 'mưa', song: 'sóng biển', rung: 'rừng', dem: 'đêm', lua: 'lửa', 'vu-tru': 'vũ trụ', thac: 'thác nước' })[canhNay ? canhNay.am : 'gio'] + '</b>', 2.5); } }
    $('bAT').classList.toggle('bat', !!AT.dangPhat()); luu();
  }
  var dsFx = HU.DANH_SACH, viTriFx = -1;
  function doiHieuUng() {
    khamPha('doihieuung'); viTriFx = (viTriFx + 1) % (dsFx.length + 1);
    if (viTriFx === dsFx.length) { HU.dat(canhNay ? canhNay.fx : [], muaHienTai()); bao('Hiệu ứng: <b>theo cảnh</b>', 2); return; }
    HU.dat([dsFx[viTriFx]], muaHienTai()); bao('Hiệu ứng: <b>' + HU.TEN[dsFx[viTriFx]] + '</b> · nhấn E để đổi tiếp', 2);
  }
  function buuThiep() {
    var b = $('buuthiep'), co = !b.classList.contains('hien'); khamPha('buuthiep');
    if (co && canhNay) { $('tem').textContent = canhNay.ten; var d = new Date(); $('buuthiepchu').textContent = 'Gửi từ ' + canhNay.noi + ', ' + d.getDate() + '/' + (d.getMonth() + 1) + '/' + d.getFullYear(); }
    b.classList.toggle('hien', co);
  }
  var henHiTho = [];
  function hiTho() {
    var h = $('hitho'), v = h.querySelector('.vong'), chu = $('hithochu');
    if (h.classList.contains('hien')) { henHiTho.forEach(clearTimeout); h.classList.remove('hien'); return; }
    khamPha('hitho'); h.classList.add('hien');
    var buoc = [['Hít vào', 1], ['Giữ', 1], ['Thở ra', 0.55], ['Giữ', 0.55]], t = 0;
    for (var vong = 0; vong < 4; vong++) buoc.forEach(function (x) { henHiTho.push(setTimeout(function () { chu.textContent = x[0]; v.style.transform = 'scale(' + x[1] + ')'; }, t)); t += 4000; });
    henHiTho.push(setTimeout(function () { chu.textContent = 'Tốt lắm'; }, t)); henHiTho.push(setTimeout(function () { h.classList.remove('hien'); v.style.transform = 'scale(.55)'; }, t + 2500));
  }
  var ttHet = 0, ttHen = null;
  function tapTrung() {
    var o = $('taptrung');
    if (ttHet) { clearInterval(ttHen); ttHet = 0; o.classList.remove('hien'); bao('Đã dừng đồng hồ tập trung', 2); return; }
    khamPha('taptrung'); ttHet = Date.now() + 25 * 60000; o.classList.add('hien'); bao('Bắt đầu 25 phút tập trung. Nhấn O lần nữa để dừng.', 3);
    ttHen = setInterval(function () {
      var con = Math.max(0, ttHet - Date.now()); $('ttchu').textContent = Math.floor(con / 60000) + ':' + so2(Math.floor(con / 1000) % 60);
      $('ttvong').setAttribute('stroke-dashoffset', 276.5 * (1 - con / 1500000));
      if (!con) { clearInterval(ttHen); ttHet = 0; o.classList.remove('hien'); HU.them('phaogiay', 12); AT.chuong(); bao('Xong 25 phút. Nghỉ 5 phút nhé!', 8); }
    }, 1000);
  }
  function thien() { document.body.classList.toggle('thien'); khamPha('thien'); }
  function tuaNhanh() { HU.tuaNhanh(8); khamPha('tuanhanh'); bao('Tua nhanh thời gian', 2); var t = $('toi'), cu = t.style.background; t.style.transition = 'background 2s'; t.style.background = 'linear-gradient(180deg,rgba(255,140,60,.3),rgba(40,20,80,.35))'; setTimeout(function () { t.style.background = 'linear-gradient(180deg,rgba(8,14,40,.5),rgba(8,14,40,.4))'; }, 2500); setTimeout(function () { t.style.background = 'linear-gradient(180deg,rgba(255,180,200,.25),rgba(80,80,160,.15))'; }, 5000); setTimeout(function () { t.style.transition = ''; t.style.background = cu; datAnhSang(); }, 8000); }

  // ---------- CHỮ GÕ BÍ MẬT ----------
  var TU = { tuyet: ['tuyet', 'tuyet', 30], mua: ['mua', 'mua', 30], saobang: ['saobang', 'muasaobang', 25], yeu: ['yeu', 'tim', 20], love: ['yeu', 'tim', 20], tet: ['tet', 'phaohoa', 25], hoa: ['hoa', 'canhhoa', 30], domdom: ['domdom', 'domdom', 40], cucquang: ['cucquang', 'cucquang', 40], trungthu: ['trungthu', 'longden', 40], buom: ['buom', 'buom', 40], sam: ['sam', 'set', 30], chim: ['chim', 'chim', 30], bongbong: ['bongbong', 'bongbong', 30] };
  var NHAN = { tuyet: 'Tuyết rơi', mua: 'Mưa', saobang: 'Mưa sao băng', yeu: 'Trái tim bay', tet: 'Pháo hoa', hoa: 'Cánh hoa', domdom: 'Đom đóm', cucquang: 'Cực quang', trungthu: 'Đèn lồng', buom: 'Bướm', sam: 'Mưa giông', chim: 'Đàn chim', bongbong: 'Bong bóng' };
  var dem = '', henPhim = null, KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'], konami = [];
  var PHIM = { x: moHieuUng, s: moCaiDat, i: moThe, g: moThuVien, c: doiKieuDongHo, l: function () { moLich(0); }, a: batTatAmThanh, z: thien, b: hiTho, o: tapTrung, f: thaTim, e: doiHieuUng, v: function () { if (CD.tuVung) moCol(); }, h: moBiMat, r: function () { khamPha('ngaunhien'); hienCanh(CANH[Math.random() * CANH.length | 0]); }, p: buuThiep };
  document.addEventListener('keydown', function (e) {
    if (e.target.closest && e.target.closest('input,textarea,select')) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    hoatDong();
    konami.push(e.key.length === 1 ? e.key.toLowerCase() : e.key); konami = konami.slice(-10);
    if (konami.join() === KONAMI.join()) { khamPha('konami'); HU.them('muasaobang', 40); HU.them('cucquang', 40); HU.them('phaohoa', 15); bao('<b>Mã bí mật!</b> Một đêm kỳ diệu', 4); konami = []; return; }
    if (e.key === 'Escape') { if (bangMo) dongBang(); else if ($('hitho').classList.contains('hien')) hiTho(); else if ($('buuthiep').classList.contains('hien')) buuThiep(); else document.body.classList.remove('thien'); return; }
    if (bangMo) return;
    if (e.key === ' ') { e.preventDefault(); var d = HU.dung(); khamPha('dongbang'); bao(d ? 'Thời gian đứng yên' : 'Thời gian chạy tiếp', 1.5); return; }
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { khamPha('canhmoi'); canhTiep(e.key === 'ArrowRight' ? 1 : -1); return; }
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') return;
    if (e.key === '?') { moBiMat(); return; }
    var k = e.key.toLowerCase(); if (!/^[a-z]$/.test(k)) return;
    dem = (dem + k).slice(-12);
    var trung = null; Object.keys(TU).forEach(function (w) { if (dem.slice(-w.length) === w) trung = w; });
    clearTimeout(henPhim);
    if (trung) { var t = TU[trung]; dem = ''; khamPha(t[0]); HU.them(t[1], t[2]); bao('<b>' + NHAN[t[0]] + '</b>', 2); return; }
    var coTheLaTu = Object.keys(TU).some(function (w) { for (var n = 1; n <= Math.min(dem.length, w.length - 1); n++) if (w.slice(0, n) === dem.slice(-n)) return true; return false; });
    if (PHIM[k]) henPhim = setTimeout(function () { dem = ''; PHIM[k](); }, coTheLaTu ? 650 : 0);
  });

  // ---------- CHUỘT VÀ CẢM ỨNG ----------
  var nhan = null, cuoi = { x: 0, y: 0, t: 0 }, doiChieu = [], huongCu = 0, quangDuong = 0, henNC = null, laVe = false, henAn = null;
  function laTroiDem() { return canhNay && (canhNay.goi === 'dem-sao' || canhNay.goi === 'vu-tru' || canhNay.fx.indexOf('sao') >= 0); }
  function trenGiaoDien(t) { return t.closest && t.closest('#tuvung,#nut,.bang,#dh,#noi,#nguon,#mtmt,#taptrung,#hitho,#nen'); }
  addEventListener('pointermove', function (e) {
    hoatDong();
    var now = performance.now(), dt = Math.max(1, now - cuoi.t), vx = (e.clientX - cuoi.x) / dt * 1000, vy = (e.clientY - cuoi.y) / dt * 1000;
    cuoi = { x: e.clientX, y: e.clientY, t: now };
    if (e.pointerType === 'mouse') {
      document.documentElement.style.setProperty('--px', ((e.clientX / innerWidth - 0.5) * -22) + 'px');
      document.documentElement.style.setProperty('--py', ((e.clientY / innerHeight - 0.5) * -14) + 'px');
      quangDuong += Math.abs(vx) * dt / 1000; if (quangDuong > 3000) khamPha('nghieng');
      document.body.classList.add('hien-nut'); clearTimeout(henAn); henAn = setTimeout(function () { document.body.classList.remove('hien-nut'); }, 3000);
    }
    HU.chuot(e.clientX, e.clientY, vx, vy);
    if (Math.abs(vx) > 1500 && HU.dangCo().some(function (f) { return /tuyet|la|canhhoa|bui|cat|domdom/.test(f); })) { if (!nhan) khamPha('gioxoay'); }
    var h = Math.sign(vx); if (Math.abs(vx) > 900 && h && h !== huongCu) { doiChieu.push(now); huongCu = h; }
    doiChieu = doiChieu.filter(function (t) { return now - t < 900; });
    if (doiChieu.length >= 5) { doiChieu = []; HU.lac(); khamPha('quacau'); }
    if (e.clientX > innerWidth - 50 && e.clientY > innerHeight - 50) goc();
    if (nhan) {
      if (!laVe && Math.hypot(e.clientX - nhan.x, e.clientY - nhan.y) > 10) { laVe = true; clearTimeout(henNC); HU.veSang(e.clientX, e.clientY, true); }
      if (laVe) { HU.veSang(e.clientX, e.clientY); if (++nhan.n > 25) khamPha('vesang'); }
    }
  });
  addEventListener('pointerleave', function () { HU.roiChuot(); });
  addEventListener('pointerdown', function (e) {
    if (trenGiaoDien(e.target)) return;
    if (bangMo) { dongBang(); return; }
    nhan = { x: e.clientX, y: e.clientY, t: performance.now(), n: 0, loai: e.pointerType }; laVe = false;
    henNC = setTimeout(function () { if (nhan && !laVe) { HU.namCham(nhan.x, nhan.y); nhan.nc = true; } }, 550);
  });
  addEventListener('pointerup', function (e) {
    if (!nhan) return; clearTimeout(henNC);
    var n = nhan; nhan = null;
    if (n.nc) { HU.buong(); khamPha('namcham'); return; }
    var dx = e.clientX - n.x, dt = performance.now() - n.t;
    if (n.loai !== 'mouse' && Math.abs(dx) > 90 && dt < 450 && Math.abs(e.clientY - n.y) < 80) { khamPha('canhmoi'); canhTiep(dx < 0 ? 1 : -1); return; }
    if (laVe) return;
    if (laTroiDem()) { HU.chomSao(e.clientX, e.clientY); khamPha('chomsao'); }
    else { HU.no(e.clientX, e.clientY); khamPha('gieo'); }
  });
  var demNhap = 0, henNhap = null, fxNhapCu = null;
  function fxKhac() {
    var ds = HU.DANH_SACH.filter(function (f) { return f !== fxNhapCu; }), f = ds[Math.random() * ds.length | 0];
    fxNhapCu = f; HU.dat([f], muaHienTai()); khamPha('namnhap');
    bao('Hiệu ứng: <b>' + HU.TEN[f] + '</b> · nhấp 5 lần để đổi tiếp', 2.5);
  }
  addEventListener('click', function (e) {
    if (trenGiaoDien(e.target) || bangMo) return;
    demNhapTang();
  });
  // Khi chạy làm hình nền (sau biểu tượng), app trên Mac chuyển cú nhấp và di chuột vào đây
  window.__nhapNen = function (x, y) {
    hoatDong();
    var t = document.elementFromPoint ? document.elementFromPoint(x, y) : null;
    if (t && trenGiaoDien(t) && t.click) { t.click(); return; }
    if (bangMo) { dongBang(); return; }
    if (laTroiDem()) { HU.chomSao(x, y); khamPha('chomsao'); } else { HU.no(x, y); khamPha('gieo'); }
    demNhapTang();
  };
  window.__phim = function (k) {
    hoatDong();
    if (k === 'sau') { khamPha('bonnhap'); canhTiep(1); bao('<b>Hình nền khác</b>', 2); }
    else if (k === 'truoc') canhTiep(-1);
    else if (k === 'hieuung') fxKhac();
    else if (k === 'anh') { khamPha('gocnhin'); anhKhac(); }
  };
  window.__anhNen = function () { return (anhNay && anhNay.u) || ''; };
  // App hình nền trên Mac gửi lệnh qua phần # của địa chỉ (không cần quyền gì): c=nhấp, m=di chuột, p=phím, che=chế độ chơi
  addEventListener('hashchange', function () {
    var h = location.hash.slice(1).split('/'), lenh = h[0];
    try {
      if (lenh === 'c') window.__nhapNen(+h[1], +h[2]);
      else if (lenh === 'm') window.__diChuot(+h[1], +h[2]);
      else if (lenh === 'p') window.__phim(h[1]);
      else if (lenh === 'che') document.documentElement.classList.toggle('plash-is-browsing-mode', h[1] === '1');
    } catch (e) {}
  });
  // Khi là hình nền trên Mac: ghi ảnh đang hiện vào tiêu đề để app đặt cùng ảnh cho màn hình nền và màn hình khoá
  if (window.__laHinhNen) setInterval(function () { var u = window.__anhNen(); if (u && document.title !== 'anh:' + u) document.title = 'anh:' + u; }, 2000);
  window.__diChuot = function (x, y) {
    document.documentElement.style.setProperty('--px', ((x / innerWidth - 0.5) * -22) + 'px');
    document.documentElement.style.setProperty('--py', ((y / innerHeight - 0.5) * -14) + 'px');
    try { HU.chuot(x, y); } catch (e) {}
  };
  function demNhapTang() {
    demNhap++; clearTimeout(henNhap);
    henNhap = setTimeout(function () {
      var n = demNhap; demNhap = 0;
      if (n === 2) { khamPha('gocnhin'); anhKhac(); }
      else if (n === 3) buuThiep();
      else if (n === 4) { khamPha('bonnhap'); canhTiep(1); bao('<b>Hình nền khác</b> · nhấp 4 lần để đổi tiếp', 2); }
      else if (n >= 5) fxKhac();
    }, 420);
  }
  addEventListener('wheel', function (e) {
    if (bangMo || trenGiaoDien(e.target)) return;
    e.preventDefault(); hoatDong();
    if (e.shiftKey) { var z = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--zoom')) || 1; z = Math.max(1, Math.min(1.9, z - (e.deltaY || e.deltaX) * 0.0015)); document.documentElement.style.setProperty('--zoom', z); khamPha('zoom'); return; }
    var v = HU.matDo(HU.matDo() - e.deltaY * 0.0025); CD.matDo = v; luu(); khamPha('thoitiet');
    bao('Mật độ hiệu ứng: <b>' + Math.round(v * 40) + '%</b>', 1.2);
  }, { passive: false });

  var CAU = ['Hôm nay bạn đã làm tốt hơn bạn nghĩ.', 'Chậm một chút cũng là đang đi tới.', 'Thế giới rộng lắm, và bạn đang ngắm nó từng chút một.', 'Uống một ngụm nước đi, rồi làm tiếp nhé.', 'Việc lớn bắt đầu từ một bước nhỏ.', 'Có những ngày chỉ cần đi qua là đủ.', 'Nhìn xa một chút cho mắt được nghỉ.', 'Nụ cười của bạn đẹp hơn mọi cảnh trên đây.', 'Một ngày tốt lành đang chờ ở phía trước.', 'Hít sâu, thở chậm, mọi thứ sẽ ổn.', 'Học thêm một điều nhỏ mỗi ngày là đủ giỏi rồi.', 'Bạn xứng đáng có một buổi tối thật nhẹ nhàng.', 'Đừng quên khen chính mình hôm nay.', 'Nơi đẹp nhất là nơi có người thương.', 'Mỗi mùa đều có vẻ đẹp riêng của nó.'];
  var henGoc = null;
  function goc() {
    var c = $('cau'); if (c.classList.contains('hien')) return;
    c.textContent = CAU[(new Date().getDate() + new Date().getHours()) % CAU.length]; c.classList.add('hien'); khamPha('gocbimat');
    clearTimeout(henGoc); henGoc = setTimeout(function () { c.classList.remove('hien'); }, 6000);
  }

  // ---------- NHÀN RỖI ----------
  var lanCuoi = Date.now(), daChoi = false;
  function hoatDong() { lanCuoi = Date.now(); daChoi = true; document.body.classList.remove('lang'); }
  setInterval(function () { if (daChoi && Date.now() - lanCuoi > 180000 && !document.body.classList.contains('lang')) { document.body.classList.add('lang'); khamPha('langngam'); } }, 15000);

  // ---------- NÚT ----------
  $('bTruoc').onclick = function () { khamPha('canhmoi'); canhTiep(-1); };
  $('bSau').onclick = function () { khamPha('canhmoi'); canhTiep(1); };
  $('bTim').onclick = thaTim; $('bTT').onclick = moThe; $('bTV').onclick = moThuVien; $('bAT').onclick = batTatAmThanh; $('bBM').onclick = moBiMat; $('bCD').onclick = moCaiDat; $('bFX').onclick = moHieuUng;
  $('gio').onclick = doiKieuDongHo; $('ngay').onclick = function () { moLich(0); }; $('amlich').onclick = function () { moLich(0); };
  $('tennoi').onclick = moThe; $('mtmt').onclick = tuaNhanh; $('nen').onclick = dongBang;
  $('hitho').onclick = hiTho; $('taptrung').onclick = tapTrung;
  function moCol() { var o = $('tuvung'); o.classList.toggle('mo'); if (o.classList.contains('mo')) { doc(o.dataset.tu); khamPha('collocation'); } }
  $('tuvung').onclick = function (e) { e.stopPropagation(); if (e.target.closest('#tvMo')) return; moCol(); };
  $('tvNghe').onclick = function (e) { e.stopPropagation(); doc($('tuvung').dataset.tu + '. ' + $('tuvung').dataset.vd); };
  $('tvCau').onclick = function (e) { e.stopPropagation(); taoBai(); };
  $('tvKhac').onclick = function (e) { e.stopPropagation(); colLech++; veTuVung(); };

  // ---------- NHỊP CHẠY ----------
  var oCu = null, phutCu = -1;
  function nhip() {
    var d = new Date();
    veDongHo();
    if (d.getMinutes() !== phutCu) {
      phutCu = d.getMinutes(); veNgay(); datAnhSang();
      if (d.getMinutes() === 0) { HU.danChim(); if (AT.dangPhat()) AT.chuong(); if (!document.hidden) khamPha('moigio'); chaoNgayDacBiet(); }
      var o = oHienTai();
      if (oCu !== null && o !== oCu) hienCanh(chonCanh(o));
      oCu = o;
    }
  }

  // ---------- KHỞI ĐỘNG ----------
  HU.khoiDong($('fx')); HU.matDo(CD.matDo); HU.tietKiem(CD.tietKiem);
  datKieuDongHo(CD.kieuDongHo); datViTri();
  try { var tam = $('anh0'); tam.style.backgroundImage = 'url("' + canhVe(null, muaHienTai()) + '")'; tam.classList.add('hien'); lopAnh = 0; } catch (e) {}
  var o = oHienTai(); oCu = o;
  var dau = CD.hienTai && CD.hienTai.o === o && timCanh[CD.hienTai.id] ? timCanh[CD.hienTai.id] : chonCanh(o);
  hienCanh(dau, CD.hienTai && CD.hienTai.o === o ? CD.chiSo[dau.id] : null, !(CD.hienTai && CD.hienTai.o === o));
  nhip(); setInterval(nhip, 1000);
  capNhatThoiTiet(); setInterval(capNhatThoiTiet, 30 * 60000);
  setTimeout(chaoNgayDacBiet, 2500);
  if (!CD.daChao) { setTimeout(function () { bao('Chào Mai. Hình nền này có <b>' + BI_MAT.length + ' bí mật</b> để khám phá dần. Nhấn H hoặc nút ngôi sao để xem gợi ý.', 9); CD.daChao = true; luu(); }, 3000); }
  // tải trước danh sách ảnh của cảnh tiếp theo
  setTimeout(function () { var d = new Date(), toi = new Date(d.getTime() + CD.chuKy * 60000); var c = chonCanh(Math.floor((toi.getTime() - toi.getTimezoneOffset() * 60000) / (CD.chuKy * 60000))); danhSachAnh(c).catch(function () {}); }, 20000);
  if (/iPhone|iPad/.test(navigator.userAgent)) document.body.classList.add('dien-thoai');
  window.__hinhNen = { hienCanh: hienCanh, timCanh: timCanh, CD: CD, khamPha: khamPha };
})();
