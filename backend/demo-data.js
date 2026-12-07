export const snapshotDate = '2026-11-30';

export const categories = ['Động cơ giảm tốc', 'Hộp số', 'Biến tần', 'Nhông xích', 'Khác'];

export const products = [
  ['MTR-075', 'Động cơ giảm tốc 0.75 kW', 0, 5100000],
  ['MTR-150', 'Động cơ giảm tốc 1.5 kW', 0, 6800000],
  ['MTR-220', 'Động cơ giảm tốc 2.2 kW', 0, 9200000],
  ['MTR-370', 'Động cơ giảm tốc 3.7 kW', 0, 13800000],
  ['GBX-050', 'Hộp số trục vít NMRV 050', 1, 1850000],
  ['GBX-063', 'Hộp số trục vít NMRV 063', 1, 2600000],
  ['GBX-090', 'Hộp số trục vít NMRV 090', 1, 4700000],
  ['INV-075', 'Biến tần 0.75 kW', 2, 3500000],
  ['INV-220', 'Biến tần 2.2 kW', 2, 6200000],
  ['INV-550', 'Biến tần 5.5 kW', 2, 11400000],
  ['SPR-040', 'Nhông xích tải 40 răng', 3, 780000],
  ['CHN-080', 'Xích con lăn 08B', 3, 520000]
].map(([code, name, group, price]) => ({ code, name, category: categories[group], price }));

const companyNames = [
  'Cơ khí An Lộc', 'Thiết bị Bình Minh', 'Chế tạo máy Đông Sơn', 'Tự động hóa Hải Âu',
  'Cơ điện Hướng Dương', 'Sản xuất Kim Long', 'Kỹ thuật Lam Giang', 'Công nghiệp Minh Châu',
  'Cơ khí Nam Hà', 'Thiết bị Phú An', 'Chế tạo máy Quang Minh', 'Kỹ thuật Sao Việt',
  'Sản xuất Tân Bình', 'Cơ điện Thăng Long', 'Thương mại Thiên Hải', 'Cơ khí Trường An',
  'Chế tạo máy Vạn Thành', 'Tự động hóa Việt Sơn', 'Công nghiệp Xuân Lâm', 'Kỹ thuật Yên Phú',
  'Cơ điện Bách Tùng', 'Cơ khí Đại Phúc', 'Thiết bị Đồng Tâm', 'Chế tạo máy Hà Lâm',
  'Tự động hóa Hiệp Phong', 'Cơ khí Hoàng Lâm', 'Thiết bị Hưng Phát', 'Sản xuất Khánh An',
  'Cơ điện Long Phúc', 'Công nghiệp Nam Phú', 'Kỹ thuật Ngân Hà', 'Cơ khí Thanh Bình'
];

export const customers = companyNames.map((name, index) => ({
  code: 'KH-' + String(index + 1).padStart(3, '0'), name, owner: index % 2 ? 'minh' : 'lan'
}));

function seedSales() {
  let seed = 212;
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const pick = items => items[Math.floor(rand() * items.length)];
  const output = [];
  const activity = [17, 12, 19, 15, 24, 20, 27, 23, 30, 26, 33, 34, 25, 36, 29, 43, 36, 44, 39, 48, 42, 49, 54];
  for (let month = 0; month < activity.length; month++) {
    const year = 2025 + Math.floor(month / 12);
    const mm = month % 12 + 1;
    const eligible = customers.filter((_, i) => {
      if (i < 15) return true;
      if (i < 20) return month < 19;
      if (i < 25) return month < 16;
      if (i < 28) return month >= 18;
      return month >= 21 && i % 2 === month % 2;
    });
    for (let i = 0; i < activity[month]; i++) {
      const c = rand() < .46 ? pick(customers.slice(0, 10)) : pick(eligible);
      const day = 1 + Math.floor(rand() * 28);
      const date = year + '-' + String(mm).padStart(2, '0') + '-' + String(day).padStart(2, '0');
      const order = 'DKB-' + year + String(mm).padStart(2, '0') + '-' + String(i + 1).padStart(3, '0');
      const count = rand() < .39 ? 2 : rand() < .13 ? 3 : 1;
      const chosen = new Set();
      for (let j = 0; j < count; j++) {
        const options = products.filter(p => !chosen.has(p.code));
        const primary = options.filter(p => p.category === categories[0]);
        const p = rand() < .33 && primary.length ? pick(primary) : pick(options);
        chosen.add(p.code);
        const qty = 1 + Math.floor(rand() * (c.code <= 'KH-010' ? 7 : 4));
        const price = Math.round(p.price * (0.92 + rand() * .15) / 10000) * 10000;
        output.push({ order, date, customer: c.code, sku: p.code, line: p.code, qty, price });
      }
    }
  }
  return output;
}

export const sales = seedSales();
export const sampleCsv = [
  'MaDonHang,NgayBan,MaKhachHang,MaSanPham,SoLuong,DonGia,MaDong,TenKhachHang,NhanVienPhuTrach,TenSanPham,NhomSanPham,MaChiNhanh,TrangThai,NganhNghe,QuyMoDoanhNghiep,NguoiLienHe,DienThoai,Email,DiaChi',
  'NHAP-MAU-001,2026-11-29,KH-001,MTR-075,2,5100000,,,,,,BAC,completed,,,,,,',
  'NHAP-MAU-001,2026-11-29,KH-001,INV-220,1,6200000,,,,,,BAC,completed,,,,,,',
  'NHAP-MAU-002,2026-11-30,KH-002,GBX-063,3,2600000,,,,,,BAC,completed,,,,,,',
  'NHAP-MAU-003,2026-11-30,KH-MAU-901,CHN-080,5,520000,,Công ty TNHH Mẫu Mới,lan,,,NAM,completed,Thương mại,Nhỏ,Nguyễn Văn A,0901234567,lienhe@mautest.vn,123 Đường ABC Quận 1 TP.HCM'
].join('\r\n') + '\r\n';
