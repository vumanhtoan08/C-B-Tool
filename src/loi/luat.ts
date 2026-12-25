/**
 * Các mức do pháp luật quy định, theo kỳ lương.
 * Khi có quy định mới: thêm một mốc vào bảng tương ứng, không sửa mốc cũ,
 * để các tháng đã chốt tính lại vẫn ra đúng số.
 */
export type Vung = 1 | 2 | 3 | 4

/** Ứng dụng chỉ tính từ kỳ này, vì trước đó là biểu thuế 7 bậc cũ. */
export const KY_DAU = '2026-01'

interface Moc<T> { tu: string; gt: T }

const chon = <T,>(ds: Moc<T>[], ky: string): T => {
  let r = ds[0]!.gt
  for (const m of ds) if (m.tu <= ky) r = m.gt
  return r
}

/** Mức tham chiếu, bằng lương cơ sở. Trần đóng BHXH, BHYT là 20 lần mức này. */
export const THAM_CHIEU: Moc<number>[] = [
  { tu: '2026-01', gt: 2_340_000 },
  { tu: '2026-07', gt: 2_530_000 },
]

/** Lương tối thiểu tháng, vùng I đến IV. Trần đóng BHTN là 20 lần mức này. */
export const TOI_THIEU: Moc<[number, number, number, number]>[] = [
  { tu: '2026-01', gt: [5_310_000, 4_730_000, 4_140_000, 3_700_000] },
  { tu: '2027-01', gt: [5_700_000, 5_080_000, 4_450_000, 4_040_000] },
]

/** Khoản chi trả từ mức này trở lên thì khấu trừ 10% với hợp đồng dưới 3 tháng. */
export const NGUONG_10: Moc<number>[] = [
  { tu: '2026-01', gt: 2_000_000 },
  { tu: '2026-07', gt: 5_000_000 },
]

export const GIAM_TRU = 15_500_000
export const PHU_THUOC = 6_200_000

/** Biểu thuế lũy tiến theo tháng: [đến mức, thuế suất]. */
export const BIEU_THUE: [number, number][] = [
  [10_000_000, 0.05],
  [30_000_000, 0.1],
  [60_000_000, 0.2],
  [100_000_000, 0.3],
  [Infinity, 0.35],
]

export const TY_LE = {
  nld: { bhxh: 0.08, bhyt: 0.015, bhtn: 0.01 },
  /** BHXH 14% hưu trí + 3% ốm đau, thai sản + 0,5% tai nạn lao động */
  cty: { bhxh: 0.175, bhyt: 0.03, bhtn: 0.01 },
  kpcd: 0.02,
}

/** Nghỉ không lương từ số ngày này trở lên thì tháng đó không đóng bảo hiểm. */
export const NGHI_KHONG_DONG = 14

export interface Luat {
  thamChieu: number
  tranBH: number
  toiThieu: number
  tranBHTN: number
  nguong10: number
}

export function luat(ky: string, vung: Vung): Luat {
  const thamChieu = chon(THAM_CHIEU, ky)
  const toiThieu = chon(TOI_THIEU, ky)[vung - 1]!
  return { thamChieu, tranBH: thamChieu * 20, toiThieu, tranBHTN: toiThieu * 20, nguong10: chon(NGUONG_10, ky) }
}

export function thueLuyTien(tt: number): number {
  let t = 0, duoi = 0
  for (const [den, ts] of BIEU_THUE) {
    if (tt <= duoi) break
    t += (Math.min(tt, den) - duoi) * ts
    duoi = den
  }
  return Math.round(t)
}
