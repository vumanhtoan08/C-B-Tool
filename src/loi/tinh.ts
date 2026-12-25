import { GIAM_TRU, luat, NGHI_KHONG_DONG, PHU_THUOC, thueLuyTien, TY_LE, type Vung } from './luat'

/** ct: chính thức. tv: thử việc, dưới 3 tháng, khấu trừ 10%. ck: như tv nhưng có bản cam kết 08/CK-TNCN. */
export type Loai = 'ct' | 'tv' | 'ck'
export const TEN_LOAI: Record<Loai, string> = {
  ct: 'Chính thức',
  tv: 'Thử việc, dưới 3 tháng (thuế 10%)',
  ck: 'Thử việc, có cam kết 08',
}

export interface NV {
  ma: string
  ten: string
  phong: string
  loai: Loai
  /** Lương gross theo hợp đồng, cho đủ công */
  luong: number
  /** Lương đóng bảo hiểm. null: lấy bằng lương hợp đồng */
  luongBH: number | null
  /** Ngày công hưởng lương, gồm cả phép năm và ngày lễ */
  cong: number
  chiu: number
  mien: number
  /** Tạm ứng và các khoản trừ sau thuế */
  tru: number
  pt: number
}

export interface CongTy { ten: string; vung: Vung; nghiT7: boolean; kpcd: boolean }
export const CONG_TY: CongTy = { ten: '', vung: 1, nghiT7: true, kpcd: true }

export interface Ky {
  ky: string
  /** Ngày công chuẩn của tháng */
  chuan: number
  nv: NV[]
  /** Mã nhân viên → nội dung cảnh báo đã xác nhận. Số liệu đổi thì cảnh báo đổi, phải xác nhận lại. */
  xong: Record<string, string | null>
  gui: Record<string, number | null>
  /** Thời điểm chốt, null là chưa chốt */
  chot: string | null
  /** Cài đặt công ty tại lúc chốt, để đổi cài đặt sau này không làm đổi số đã chốt */
  cty?: CongTy | null
}
/** Cài đặt dùng để tính một kỳ: kỳ đã chốt dùng bản đã lưu, kỳ đang làm dùng bản hiện tại. */
export const ctyCua = (k: Ky | null | undefined, c: CongTy): CongTy => (k?.chot && k.cty ? k.cty : c)

export interface KetQua {
  luongCong: number
  thuNhap: number
  coBH: boolean
  bhxh: number
  bhyt: number
  bhtn: number
  bh: number
  ctyBH: number
  kpcd: number
  giamTru: number
  tinhThue: number
  thue: number
  thucNhan: number
  chiPhi: number
}

const tron = Math.round

export function tinh(e: NV, k: { ky: string; chuan: number }, c: CongTy): KetQua {
  const L = luat(k.ky, c.vung)
  const luongCong = k.chuan > 0 ? tron((e.luong * Math.min(e.cong, k.chuan)) / k.chuan) : 0
  const thuNhap = luongCong + e.chiu + e.mien
  const coBH = e.loai === 'ct' && k.chuan - e.cong < NGHI_KHONG_DONG
  const goc = coBH ? (e.luongBH ?? e.luong) : 0
  const a = Math.min(goc, L.tranBH), b = Math.min(goc, L.tranBHTN)
  const bhxh = tron(a * TY_LE.nld.bhxh), bhyt = tron(a * TY_LE.nld.bhyt), bhtn = tron(b * TY_LE.nld.bhtn)
  const bh = bhxh + bhyt + bhtn
  const ctyBH = tron(a * TY_LE.cty.bhxh) + tron(a * TY_LE.cty.bhyt) + tron(b * TY_LE.cty.bhtn)
  const kpcd = c.kpcd ? tron(a * TY_LE.kpcd) : 0
  const chiuThue = luongCong + e.chiu
  let giamTru = 0, tinhThue = 0, thue = 0
  if (e.loai === 'ct') {
    giamTru = GIAM_TRU + PHU_THUOC * e.pt
    tinhThue = Math.max(0, chiuThue - bh - giamTru)
    thue = thueLuyTien(tinhThue)
  } else if (e.loai === 'tv' && chiuThue >= L.nguong10) {
    tinhThue = chiuThue
    thue = tron(chiuThue * 0.1)
  }
  const thucNhan = thuNhap - bh - thue - e.tru
  return { luongCong, thuNhap, coBH, bhxh, bhyt, bhtn, bh, ctyBH, kpcd, giamTru, tinhThue, thue, thucNhan, chiPhi: thuNhap + ctyBH + kpcd }
}

const nvGia = (luong: number, pt: number): NV =>
  ({ ma: '', ten: '', phong: '', loai: 'ct', luong, luongBH: null, cong: 1, chiu: 0, mien: 0, tru: 0, pt })

/** Tính nhanh từ lương gross, coi như đủ công và đóng bảo hiểm trên toàn bộ lương. */
export const tuGross = (gross: number, pt: number, ky: string, c: CongTy) => tinh(nvGia(gross, pt), { ky, chuan: 1 }, c)

/** Mức gross thấp nhất để thực nhận đạt `net`. */
export function tuNet(net: number, pt: number, ky: string, c: CongTy): number {
  let lo = 0, hi = Math.ceil(net * 2 + 1_000_000)
  while (lo < hi) {
    const x = Math.floor((lo + hi) / 2)
    if (tuGross(x, pt, ky, c).thucNhan < net) lo = x + 1
    else hi = x
  }
  return lo
}

/** Số ngày làm việc trong tháng, chưa trừ ngày lễ vì ngày lễ vẫn hưởng lương. */
export function congChuan(ky: string, nghiT7: boolean): number {
  const [y, m] = ky.split('-').map(Number) as [number, number]
  let n = 0
  for (let d = 1, het = new Date(y, m, 0).getDate(); d <= het; d++) {
    const t = new Date(y, m - 1, d).getDay()
    if (t !== 0 && !(nghiT7 && t === 6)) n++
  }
  return n
}

export const kySau = (ky: string, n = 1) => {
  const [y, m] = ky.split('-').map(Number) as [number, number]
  const t = y * 12 + m - 1 + n
  return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, '0')}`
}

export const vnd = (n: number) => Math.round(n).toLocaleString('vi-VN')
export const soLe = (n: number) => n.toLocaleString('vi-VN', { maximumFractionDigits: 2 })
export const tenKy = (ky: string) => `${Number(ky.slice(5))}/${ky.slice(0, 4)}`

/** Những điểm bất thường nên có người nhìn lại trước khi chốt. */
export function canhBao(e: NV, r: KetQua, k: Ky, c: CongTy, truoc?: Ky): string[] {
  const o: string[] = [], thieu = k.chuan - e.cong
  if (e.loai === 'ct' && !r.coBH) o.push(`Nghỉ không lương ${soLe(thieu)} ngày, từ ${NGHI_KHONG_DONG} ngày trở lên nên tháng này không đóng bảo hiểm.`)
  else if (thieu > 0) o.push(`Thiếu ${soLe(thieu)} ngày công so với ${soLe(k.chuan)} ngày chuẩn.`)
  const min = luat(k.ky, c.vung).toiThieu
  if (e.luong < min) o.push(`Lương hợp đồng thấp hơn mức tối thiểu vùng ${vnd(min)} đồng.`)
  if (e.loai === 'ct' && e.luongBH != null && e.luongBH < min) o.push(`Lương đóng bảo hiểm thấp hơn mức tối thiểu vùng ${vnd(min)} đồng.`)
  if (r.thucNhan < 0) o.push('Thực nhận đang âm, khoản trừ lớn hơn thu nhập.')
  const cu = truoc?.nv.find((x) => x.ma === e.ma)
  if (cu && truoc) {
    if (cu.luong !== e.luong) o.push(`Lương hợp đồng đổi từ ${vnd(cu.luong)} sang ${vnd(e.luong)} đồng.`)
    if (e.chiu >= 1_000_000 && cu.chiu > 0 && e.chiu >= cu.chiu * 3) o.push(`Thưởng, phụ cấp chịu thuế gấp ${soLe(Math.floor((e.chiu / cu.chiu) * 10) / 10)} lần tháng trước.`)
    if (cu.pt !== e.pt) o.push(`Số người phụ thuộc đổi từ ${cu.pt} sang ${e.pt}.`)
  }
  return o
}

/** Mã tiếp theo, theo đúng kiểu mã đang dùng nhiều nhất: có A01, A02 thì trả về A03. */
export function maTiep(co: Iterable<string>): string {
  const nhom = new Map<string, { n: number; max: number; rong: number }>(), tat = new Set(co)
  for (const m of tat) {
    const x = m.match(/^(.*?)(\d{1,9})$/)
    if (!x) continue
    const g = nhom.get(x[1]!) ?? { n: 0, max: 0, rong: 0 }
    g.n++; g.max = Math.max(g.max, +x[2]!); g.rong = Math.max(g.rong, x[2]!.length)
    nhom.set(x[1]!, g)
  }
  const [dau, g] = [...nhom].sort((a, b) => b[1].n - a[1].n)[0] ?? ['NV', { max: 0, rong: 3 }]
  for (let i = g.max + 1; ; i++) { const m = dau + String(i).padStart(g.rong, '0'); if (!tat.has(m)) return m }
}

/* ---- đọc câu lệnh trong ô tìm: "30tr 1pt", "25 triệu net" ---- */
export const boDau = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd')

export function docLenh(q: string): { so: number; net: boolean; pt: number } | null {
  let s = boDau(q), pt = 0
  s = s.replace(/(\d+)\s*(npt|pt|phu thuoc|nguoi)\b/, (_, n) => { pt = Math.min(+n, 20); return '' })
  const m = s.match(/^\D*?(\d[\d.,]*)\s*(trieu|tr|m|k)?\b/)
  if (!m || /^\s*[a-z]+\d/.test(s)) return null
  const dv = m[2]
  let n = dv && dv !== 'k' ? parseFloat(m[1]!.replace(',', '.')) * 1e6 : +m[1]!.replace(/\D/g, '') * (dv ? 1e3 : 1)
  if (!dv && n < 1000) n *= 1e6
  n = Math.round(n)
  if (!(n >= 1e5 && n <= 1e10)) return null
  return { so: n, net: /\bnet\b/.test(s) && !/gross\s*(sang|->)?\s*net/.test(s), pt }
}
