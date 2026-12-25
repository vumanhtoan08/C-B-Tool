import readXlsx from 'read-excel-file/universal-single-thread'
import writeXlsx from 'write-excel-file/universal-single-thread'
import { boDau, canhBao, maTiep, soLe, TEN_LOAI, tenKy, tinh, type CongTy, type Ky, type Loai, type NV } from './tinh'

export type O = string | number | boolean | Date | null | undefined
export type Truong = 'ma' | 'ten' | 'phong' | 'loai' | 'luong' | 'luongBH' | 'cong' | 'chiu' | 'mien' | 'tru' | 'pt'

export const TRUONG: { id: Truong; ten: string; can?: boolean; gop?: boolean }[] = [
  { id: 'ma', ten: 'Mã nhân viên' },
  { id: 'ten', ten: 'Họ tên', can: true },
  { id: 'phong', ten: 'Phòng ban' },
  { id: 'loai', ten: 'Loại hợp đồng' },
  { id: 'luong', ten: 'Lương hợp đồng', can: true },
  { id: 'luongBH', ten: 'Lương đóng bảo hiểm' },
  { id: 'cong', ten: 'Ngày công' },
  { id: 'chiu', ten: 'Thưởng, phụ cấp chịu thuế', gop: true },
  { id: 'mien', ten: 'Phụ cấp miễn thuế', gop: true },
  { id: 'tru', ten: 'Tạm ứng, khoản trừ', gop: true },
  { id: 'pt', ten: 'Số người phụ thuộc' },
]
export const tenTruong = (t: Truong) => TRUONG.find((x) => x.id === t)!.ten

/** Đoán ý nghĩa một cột từ tên của nó. Cột đã là kết quả tính (thuế, thực nhận, tổng) thì bỏ qua. */
export function doanCot(tieuDe: string): Truong | null {
  const goc = tieuDe.toLowerCase().normalize('NFC').trim(), s = boDau(goc).replace(/[^a-z0-9]+/g, ' ').trim()
  if (!s) return null
  if (/luong.*(bao hiem|bh|dong)|muc dong/.test(s) && !/luong hop dong$/.test(s)) return 'luongBH'
  if (/tong|thuc nhan|thuc linh|con lai|chuan/.test(s) || goc === 'cộng') return null
  if (/mien thue|khong chiu thue|lam them|tang ca|\bot\b|overtime/.test(s)) return /gio|so gio|hours/.test(s) && !/mien|tien/.test(s) ? null : 'mien'
  if (/chiu thue/.test(s)) return 'chiu'
  if (/thue|bhxh|bhyt|bhtn|bao hiem|cong doan|stk|tai khoan|cccd|cmnd|ngay (sinh|vao)/.test(s)) return null
  if (/phu thuoc|\bnpt\b/.test(s)) return /ten/.test(s) ? null : 'pt'
  if (/^ma\b(?!.*(phong|bo phan))|msnv|manv|^id$|employee (id|code)/.test(s)) return 'ma'
  if (/ho (va )?ten|ten (nv|nhan vien|nguoi lao dong)|^ten$|^nhan vien$|full ?name|^name$/.test(s)) return 'ten'
  if (/phong|bo phan|don vi|department/.test(s)) return 'phong'
  if (/loai|hinh thuc/.test(s)) return 'loai'
  if (/tam ung|khau tru|truy thu|khoan tru|^tru\b/.test(s)) return 'tru'
  if (/thuong|phu cap|\bpc\b|hoa hong|kpi|tro cap|commission|bonus|allowance/.test(s)) return 'chiu'
  if (/ngay cong|so cong|cong thuc te|cong huong luong|^cong$|ngay lam viec/.test(s)) return 'cong'
  if (/luong|gross|salary/.test(s)) return /cong|gio|ngay/.test(s) ? null : 'luong'
  return null
}

export interface Bang { ten: string; dongDau: number; cot: { ten: string; vd: string; truong: Truong | null }[]; hang: O[][] }

const chu = (o: O) => (o == null ? '' : o instanceof Date ? o.toLocaleDateString('vi-VN') : String(o).trim())

/** Tìm dòng tiêu đề rồi gán mỗi trường cho cột đầu tiên khớp (các khoản cộng dồn được nhận nhiều cột). */
export function nhanBang(ten: string, data: O[][]): Bang {
  let hang = 0, diem = -1
  data.slice(0, 25).forEach((r, i) => {
    const d = new Set(r.filter((o) => typeof o === 'string').map((o) => doanCot(chu(o))).filter(Boolean)).size
    if (d > diem) { diem = d; hang = i }
  })
  const rong = Math.max(0, ...data.map((r) => r.length)), dung = new Set<Truong>(), than = data.slice(hang + 1)
  const cot = Array.from({ length: rong }, (_, i) => {
    const t = chu(data[hang]?.[i])
    let tr = doanCot(t)
    if (tr && dung.has(tr) && !TRUONG.find((x) => x.id === tr)!.gop) tr = null
    if (tr) dung.add(tr)
    return { ten: t, vd: chu(than.find((r) => chu(r[i]))?.[i]), truong: tr }
  })
  return { ten, dongDau: hang + 2, cot, hang: than }
}

/** Đọc file .xlsx, trả về các sheet, sheet giống bảng lương nhất đứng đầu. */
export async function docFile(buf: ArrayBuffer): Promise<Bang[]> {
  const ds = await readXlsx(buf)
  return ds.map((s) => nhanBang(s.sheet, s.data as O[][])).filter((b) => b.hang.length)
    .map((b) => ({ b, d: new Set(b.cot.map((c) => c.truong).filter(Boolean)).size }))
    .sort((x, y) => y.d - x.d).map((x) => x.b)
}

/** Số viết trong Excel hoặc gõ tay: 12.000.000, 12,000,000, 22,5, "12000000 đ". NaN nếu không hiểu. */
export function docSo(o: O): number | null {
  if (typeof o === 'number') return o
  const s = chu(o).replace(/\s|đ|₫|vnd|đồng/gi, '')
  if (!s || s === '-') return null
  if (/^-?\d{1,3}([.,]\d{3})+$/.test(s)) return +s.replace(/[.,]/g, '')
  if (/^-?\d{1,3}(\.\d{3})+,\d+$/.test(s)) return +s.replace(/\./g, '').replace(',', '.')
  if (/^-?\d{1,3}(,\d{3})+\.\d+$/.test(s)) return +s.replace(/,/g, '')
  return /^-?\d+([.,]\d+)?$/.test(s) ? +s.replace(',', '.') : NaN
}

export const docLoai = (o: O): Loai => {
  const s = boDau(chu(o))
  if (/cam ket|\b08\b/.test(s)) return 'ck'
  return /thu viec|thoi vu|duoi 3 thang|ctv|cong tac vien|10\s*%/.test(s) ? 'tv' : 'ct'
}

/** Một dòng đang soát: giá trị thô theo trường, và số dòng trong file để người dùng dò lại. */
export interface Dong { so: number; gt: Partial<Record<Truong, O>> }

export function tachDong(b: Bang): Dong[] {
  const o: Dong[] = []
  b.hang.forEach((r, i) => {
    const gt: Dong['gt'] = {}
    b.cot.forEach((c, j) => {
      const v = r[j], t = c.truong
      if (!t) return
      if (!TRUONG.find((x) => x.id === t)!.gop) { gt[t] = v; return }
      const cu = gt[t], a = docSo(cu), n = docSo(v)
      if (Number.isNaN(a)) return
      gt[t] = n == null ? cu : Number.isNaN(n) ? v : (a ?? 0) + n
    })
    const ma = chu(gt.ma), ten = chu(gt.ten)
    if ((!ma && !ten) || /^(tong|cong)\b/.test(boDau(ten || ma)) && !(ma && ten)) return
    o.push({ so: b.dongDau + i, gt })
  })
  return o
}

export interface LoiO { i: number; truong: Truong; vi: string; goiY?: string | number }

/** Soát từng ô. Chỉ báo những chỗ làm sai kết quả tính, kèm gợi ý nếu đoán được. */
export function soat(ds: Dong[], chuan: number, coCot: Set<Truong>, truoc?: Ky): LoiO[] {
  const o: LoiO[] = [], thay = new Map<string, number>()
  const theoTen = new Map(truoc?.nv.map((x) => [boDau(x.ten), x])), theoMa = new Map(truoc?.nv.map((x) => [x.ma, x]))
  const daCo = new Set([...ds.map((d) => chu(d.gt.ma)), ...theoMa.keys()].filter(Boolean))
  const maMoi = () => { const m = maTiep(daCo); daCo.add(m); return m }
  ds.forEach((d, i) => {
    const ma = chu(d.gt.ma), ten = chu(d.gt.ten), cu = theoMa.get(ma) ?? theoTen.get(boDau(ten))
    const loi = (truong: Truong, vi: string, goiY?: string | number) => o.push({ i, truong, vi, goiY })
    const cuTheoTen = theoTen.get(boDau(ten))?.ma
    const maCu = cuTheoTen && !ds.some((x) => chu(x.gt.ma) === cuTheoTen) ? cuTheoTen : undefined
    if (coCot.has('ma')) {
      if (!ma) loi('ma', 'Chưa có mã nhân viên.', maCu ?? maMoi())
      else if (thay.has(ma)) loi('ma', `Trùng mã với ${chu(ds[thay.get(ma)!]!.gt.ten) || 'dòng ' + ds[thay.get(ma)!]!.so}.`, maCu ?? maMoi())
      else thay.set(ma, i)
    }
    if (!ten) loi('ten', 'Chưa có họ tên.', theoMa.get(ma)?.ten)
    const l = docSo(d.gt.luong)
    if (l == null || !(l > 0)) loi('luong', l == null ? 'Chưa có lương.' : 'Lương không phải là số hợp lệ.', cu?.luong)
    else if (l < 100_000) loi('luong', 'Số quá nhỏ, có thể đang ghi theo triệu hoặc nghìn đồng.', cu?.luong ?? (l < 1000 ? l * 1e6 : l * 1e3))
    const b = docSo(d.gt.luongBH)
    if (b != null && !(b >= 100_000)) loi('luongBH', 'Lương đóng bảo hiểm không hợp lệ.', cu?.luongBH ?? (l && l > 0 ? l : undefined))
    if (coCot.has('cong')) {
      const c = docSo(d.gt.cong)
      if (c == null) loi('cong', 'Ô đang trống.', chuan)
      else if (!(c >= 0)) loi('cong', 'Ngày công không phải là số hợp lệ.', chuan)
      else if (c > chuan) loi('cong', `Tháng này chỉ có ${soLe(chuan)} ngày công chuẩn.`, chuan)
    }
    for (const t of ['chiu', 'mien', 'tru'] as const) {
      const n = docSo(d.gt[t])
      if (n != null && !(n >= 0)) loi(t, 'Khoản tiền không hợp lệ.', Number.isNaN(n) ? undefined : Math.abs(n))
    }
    const p = docSo(d.gt.pt)
    if (p == null) { if (coCot.has('pt') && cu?.pt) loi('pt', `Ô đang trống, tháng trước là ${cu.pt}.`, cu.pt) }
    else if (!Number.isInteger(p) || p < 0 || p > 20) loi('pt', 'Số người phụ thuộc không hợp lệ.', cu?.pt)
  })
  return o
}

/** Đổi các dòng đã hết lỗi thành nhân viên. Trường không có trong file lấy theo tháng trước nếu có. */
export function thanhNV(ds: Dong[], chuan: number, coCot: Set<Truong>, truoc?: Ky): NV[] {
  const theoTen = new Map(truoc?.nv.map((x) => [boDau(x.ten), x])), theoMa = new Map(truoc?.nv.map((x) => [x.ma, x]))
  const dung = new Set(ds.map((d) => chu(d.gt.ma)).filter(Boolean))
  const capMa = (m?: string) => {
    const x = m && !dung.has(m) ? m : maTiep([...dung, ...theoMa.keys()])
    dung.add(x)
    return x
  }
  return ds.map((d) => {
    const ten = chu(d.gt.ten), so = (t: Truong) => docSo(d.gt[t])
    const cu = theoMa.get(chu(d.gt.ma)) ?? theoTen.get(boDau(ten))
    return {
      ma: chu(d.gt.ma) || capMa(cu?.ma), ten,
      phong: coCot.has('phong') ? chu(d.gt.phong) : (cu?.phong ?? ''),
      loai: coCot.has('loai') ? docLoai(d.gt.loai) : (cu?.loai ?? 'ct'),
      luong: Math.round(so('luong')!),
      luongBH: coCot.has('luongBH') ? so('luongBH') : (cu?.luongBH ?? null),
      cong: so('cong') ?? chuan,
      chiu: Math.round(so('chiu') ?? 0), mien: Math.round(so('mien') ?? 0), tru: Math.round(so('tru') ?? 0),
      pt: coCot.has('pt') ? (so('pt') ?? 0) : (cu?.pt ?? 0),
    }
  })
}

/* ---- xuất file ---- */
const DAU = { fontWeight: 'bold', backgroundColor: '#1f4fc4', textColor: '#ffffff', alignVertical: 'center', wrap: true } as const
const tien = (v: number, dam = false) => ({ value: v, type: Number, format: '#,##0', ...(dam ? { fontWeight: 'bold' as const } : {}) })
const le = (v: number) => ({ value: v, type: Number, format: '0.##' })
const vb = (v: string, dam = false) => ({ value: v, type: String, ...(dam ? { fontWeight: 'bold' as const } : {}) })

const COT_NHAP = [14, 26, 18, 24, 18, 20, 11, 20, 18, 18, 14]
const hangNhap = (e: NV) => [vb(e.ma), vb(e.ten), vb(e.phong), vb(TEN_LOAI[e.loai]), tien(e.luong), e.luongBH == null ? null : tien(e.luongBH), le(e.cong), tien(e.chiu), tien(e.mien), tien(e.tru), le(e.pt)]

/** File mẫu để nhập. Có sẵn danh sách thì điền luôn, người dùng chỉ sửa công và thưởng. */
export const fileMau = (nv: NV[]): Promise<Blob> => writeXlsx([
  { sheet: 'Nhập liệu', stickyRowsCount: 1, columns: COT_NHAP.map((width) => ({ width })), data: [TRUONG.map((t) => ({ value: t.ten, ...DAU })), ...nv.map(hangNhap)] },
  { sheet: 'Hướng dẫn', columns: [{ width: 28 }, { width: 90 }], data: ([
    ['Cột', 'Cách điền'],
    ['Mã nhân viên', 'Mỗi người một mã, không trùng. Có thể bỏ cả cột, ứng dụng sẽ tự cấp mã.'],
    ['Họ tên', 'Bắt buộc.'],
    ['Loại hợp đồng', 'Để trống nếu là nhân viên chính thức. Ghi "Thử việc" nếu dưới 3 tháng và khấu trừ 10%. Ghi "Cam kết 08" nếu người đó đã làm bản cam kết.'],
    ['Lương hợp đồng', 'Bắt buộc. Lương gross cho đủ công, tính bằng đồng.'],
    ['Lương đóng bảo hiểm', 'Để trống nếu bằng lương hợp đồng.'],
    ['Ngày công', 'Số ngày hưởng lương, gồm cả phép năm và ngày lễ.'],
    ['Phụ cấp miễn thuế', 'Gồm cả tiền làm thêm giờ, làm đêm trong mức pháp luật cho phép.'],
    ['Tạm ứng, khoản trừ', 'Trừ vào thực nhận, không ảnh hưởng thuế.'],
    ['Số người phụ thuộc', 'Số người đã đăng ký giảm trừ.'],
  ]).map((r, i) => r.map((v) => ({ value: v, wrap: true, ...(i ? {} : DAU) }))) },
]).toBlob()

export function xuatBang(k: Ky, c: CongTy, truoc?: Ky): Promise<Blob> {
  const kq = k.nv.map((e) => ({ e, r: tinh(e, k, c) }))
  const T = (f: (x: (typeof kq)[number]) => number) => kq.reduce((a, x) => a + f(x), 0)
  const cot: [string, number, (x: (typeof kq)[number]) => ReturnType<typeof tien> | ReturnType<typeof vb>, ((x: (typeof kq)[number]) => number)?][] = [
    ['Mã nhân viên', 13, (x) => vb(x.e.ma)],
    ['Họ tên', 26, (x) => vb(x.e.ten)],
    ['Phòng ban', 18, (x) => vb(x.e.phong)],
    ['Loại hợp đồng', 22, (x) => vb(TEN_LOAI[x.e.loai])],
    ['Lương hợp đồng', 16, (x) => tien(x.e.luong), (x) => x.e.luong],
    ['Ngày công', 10, (x) => le(x.e.cong)],
    ['Lương theo công', 16, (x) => tien(x.r.luongCong), (x) => x.r.luongCong],
    ['Thưởng, phụ cấp chịu thuế', 17, (x) => tien(x.e.chiu), (x) => x.e.chiu],
    ['Phụ cấp miễn thuế', 15, (x) => tien(x.e.mien), (x) => x.e.mien],
    ['Tổng thu nhập', 16, (x) => tien(x.r.thuNhap), (x) => x.r.thuNhap],
    ['BHXH 8%', 13, (x) => tien(x.r.bhxh), (x) => x.r.bhxh],
    ['BHYT 1,5%', 13, (x) => tien(x.r.bhyt), (x) => x.r.bhyt],
    ['BHTN 1%', 13, (x) => tien(x.r.bhtn), (x) => x.r.bhtn],
    ['Số người phụ thuộc', 11, (x) => le(x.e.pt)],
    ['Giảm trừ gia cảnh', 15, (x) => tien(x.r.giamTru), (x) => x.r.giamTru],
    ['Thu nhập tính thuế', 16, (x) => tien(x.r.tinhThue), (x) => x.r.tinhThue],
    ['Thuế TNCN', 14, (x) => tien(x.r.thue), (x) => x.r.thue],
    ['Tạm ứng, khoản trừ', 14, (x) => tien(x.e.tru), (x) => x.e.tru],
    ['Thực nhận', 16, (x) => tien(x.r.thucNhan, true), (x) => x.r.thucNhan],
    ['Công ty đóng bảo hiểm', 16, (x) => tien(x.r.ctyBH), (x) => x.r.ctyBH],
    ['Kinh phí công đoàn', 14, (x) => tien(x.r.kpcd), (x) => x.r.kpcd],
    ['Tổng chi phí công ty', 17, (x) => tien(x.r.chiPhi), (x) => x.r.chiPhi],
    ['Ghi chú', 50, (x) => vb(canhBao(x.e, x.r, k, c, truoc).join(' '))],
  ]
  return writeXlsx([
    [{ value: `Bảng lương tháng ${tenKy(k.ky)}${c.ten ? ', ' + c.ten : ''}`, fontWeight: 'bold', fontSize: 14 }],
    [{ value: `${k.nv.length} nhân viên, ${soLe(k.chuan)} ngày công chuẩn, vùng ${['I', 'II', 'III', 'IV'][c.vung - 1]}. ${k.chot ? 'Đã chốt ' + new Date(k.chot).toLocaleString('vi-VN') : 'Chưa chốt'}.` }],
    cot.map((x) => ({ value: x[0], ...DAU })),
    ...kq.map((x) => cot.map((y) => y[2](x))),
    cot.map((x, i) => (x[3] ? tien(T(x[3]), true) : i === 1 ? vb('Tổng cộng', true) : null)),
  ], { sheet: `Lương ${k.ky}`, stickyRowsCount: 3, stickyColumnsCount: 2, orientation: 'landscape', columns: cot.map((x) => ({ width: x[1] })) }).toBlob()
}
