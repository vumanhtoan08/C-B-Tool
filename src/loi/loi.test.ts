import { describe, expect, it } from 'vitest'
import { doanCot, docFile, docLoai, docSo, fileMau, nhanBang, soat, tachDong, thanhNV, xuatBang, type O, type Truong } from './excel'
import { luat, thueLuyTien } from './luat'
import { canhBao, CONG_TY, congChuan, docLenh, kySau, maTiep, tinh, tuGross, tuNet, type Ky, type NV } from './tinh'

const nv = (o: Partial<NV> = {}): NV => ({ ma: 'A1', ten: 'Người Mẫu', phong: '', loai: 'ct', luong: 30e6, luongBH: null, cong: 23, chiu: 0, mien: 0, tru: 0, pt: 0, ...o })
const K = { ky: '2026-12', chuan: 23 }
const ky = (ds: NV[], k = '2026-12'): Ky => ({ ky: k, chuan: 23, nv: ds, xong: {}, gui: {}, chot: null })

describe('luật', () => {
  it('thuế theo từng bậc, tính tay', () => {
    // 10tr×5% = 0,5tr; +20tr×10% = 2,5tr; +30tr×20% = 8,5tr; +40tr×30% = 20,5tr; +20tr×35% = 27,5tr
    expect([0, 10e6, 30e6, 40e6, 60e6, 100e6, 120e6].map(thueLuyTien)).toEqual([0, 5e5, 25e5, 45e5, 85e5, 205e5, 275e5])
  })
  it('mức đổi đúng kỳ', () => {
    expect(luat('2026-06', 1).tranBH).toBe(46_800_000)
    expect(luat('2026-07', 1).tranBH).toBe(50_600_000)
    expect(luat('2026-12', 1).tranBHTN).toBe(106_200_000)
    expect(luat('2027-01', 1).tranBHTN).toBe(114_000_000)
    expect(luat('2027-01', 4).toiThieu).toBe(4_040_000)
  })
})

describe('tính lương', () => {
  it('30 triệu, 1 người phụ thuộc', () => {
    const r = tinh(nv({ pt: 1 }), K, CONG_TY)
    // bảo hiểm 3.150.000; tính thuế 30 − 3,15 − 21,7 = 5,15tr; thuế 257.500
    expect([r.bh, r.tinhThue, r.thue, r.thucNhan]).toEqual([3_150_000, 5_150_000, 257_500, 26_592_500])
    expect([r.ctyBH, r.kpcd, r.chiPhi]).toEqual([6_450_000, 600_000, 37_050_000])
  })
  it('lương cao chạm trần từng loại bảo hiểm', () => {
    const r = tinh(nv({ luong: 120e6 }), K, CONG_TY)
    expect([r.bhxh, r.bhyt, r.bhtn]).toEqual([4_048_000, 759_000, 1_062_000])
  })
  it('khoản miễn thuế không vào thuế, tạm ứng chỉ trừ thực nhận', () => {
    const a = tinh(nv(), K, CONG_TY), b = tinh(nv({ mien: 1e6, tru: 2e6 }), K, CONG_TY)
    expect(b.thue).toBe(a.thue)
    expect(b.thucNhan).toBe(a.thucNhan - 1e6)
  })
  it('nghỉ không lương từ 14 ngày thì không đóng bảo hiểm', () => {
    expect(tinh(nv({ cong: 10 }), K, CONG_TY).bh).toBe(3_150_000)
    expect(tinh(nv({ cong: 9 }), K, CONG_TY).bh).toBe(0)
  })
  it('thử việc khấu trừ 10% khi đạt ngưỡng của kỳ', () => {
    expect(tinh(nv({ loai: 'tv', luong: 12e6 }), K, CONG_TY)).toMatchObject({ bh: 0, thue: 1_200_000, thucNhan: 10_800_000 })
    expect(tinh(nv({ loai: 'tv', luong: 4e6 }), K, CONG_TY).thue).toBe(0)
    expect(tinh(nv({ loai: 'tv', luong: 4e6 }), { ky: '2026-06', chuan: 23 }, CONG_TY).thue).toBe(400_000)
    expect(tinh(nv({ loai: 'ck', luong: 12e6 }), K, CONG_TY).thue).toBe(0)
  })
  it('đổi net sang gross rồi ngược lại', () => {
    for (const net of [8e6, 26_592_500, 45e6, 90e6, 200e6]) for (const pt of [0, 2]) {
      const g = tuNet(net, pt, '2026-12', CONG_TY)
      expect(tuGross(g, pt, '2026-12', CONG_TY).thucNhan).toBeGreaterThanOrEqual(net)
      expect(tuGross(g, pt, '2026-12', CONG_TY).thucNhan - net).toBeLessThanOrEqual(1)
    }
  })
  it('ngày công chuẩn và kỳ', () => {
    expect([congChuan('2026-12', true), congChuan('2026-12', false), congChuan('2027-02', true)]).toEqual([23, 27, 20])
    expect([kySau('2026-12'), kySau('2027-01', -1)]).toEqual(['2027-01', '2026-12'])
  })
  it('cảnh báo so với tháng trước, và đổi khi số liệu đổi', () => {
    const truoc = ky([nv({ chiu: 1e6, pt: 1 })], '2026-11'), e = nv({ cong: 19, chiu: 4e6, luong: 32e6 }), k = ky([e])
    const cb = canhBao(e, tinh(e, k, CONG_TY), k, CONG_TY, truoc)
    expect(cb).toHaveLength(4)
    expect(canhBao(nv(), tinh(nv(), k, CONG_TY), k, CONG_TY)).toEqual([])
  })
  it('mã tiếp theo giữ kiểu mã đang dùng', () => {
    expect([maTiep([]), maTiep(['A01', 'A07', 'X-1']), maTiep(['HN099']), maTiep(['abc'])]).toEqual(['NV001', 'A08', 'HN100', 'NV001'])
  })
  it('đọc câu lệnh', () => {
    expect(docLenh('30tr 1pt')).toEqual({ so: 30e6, net: false, pt: 1 })
    expect(docLenh('25,5 triệu net')).toEqual({ so: 25_500_000, net: true, pt: 0 })
    expect(docLenh('30.000.000')).toEqual({ so: 30e6, net: false, pt: 0 })
    expect(docLenh('nv001')).toBeNull()
    expect(docLenh('hà')).toBeNull()
  })
})

describe('excel', () => {
  it('hiểu số viết nhiều kiểu', () => {
    expect(['12.000.000', '12,000,000 đ', '22,5', '1.234,5', 18, '', '-', 'abc'].map(docSo)).toEqual([12e6, 12e6, 22.5, 1234.5, 18, null, null, NaN])
  })
  it('đoán cột', () => {
    const c: Record<string, Truong | null> = {
      'Mã NV': 'ma', 'Họ và tên': 'ten', 'Phòng ban': 'phong', 'Lương cơ bản': 'luong', 'Lương hợp đồng': 'luong', 'Lương đóng BHXH': 'luongBH', 'Ngày công thực tế': 'cong',
      'Công chuẩn': null, 'Cộng': null, 'Tổng cộng': null, 'Thưởng KPI': 'chiu', 'Phụ cấp chịu thuế': 'chiu', 'PC xăng xe': 'chiu', 'PC ăn trưa miễn thuế': 'mien', 'Phụ cấp miễn thuế': 'mien', 'Tiền làm thêm giờ': 'mien', 'Số giờ làm thêm': null,
      'Thuế TNCN': null, 'BHXH': null, 'Tạm ứng': 'tru', 'Số người phụ thuộc': 'pt', 'NPT': 'pt', 'Thực nhận': null, 'Lương theo công': null, 'STT': null, 'Số tài khoản': null, 'Loại hợp đồng': 'loai',
    }
    for (const [k, v] of Object.entries(c)) expect([k, doanCot(k)]).toEqual([k, v])
  })
  it('bảng có dòng tựa đề, cột cộng dồn và dòng tổng', () => {
    const d: O[][] = [['CÔNG TY MẪU'], ['Bảng lương tháng 12'], ['STT', 'Mã NV', 'Họ tên', 'Lương', 'Ngày công', 'Thưởng', 'Phụ cấp xăng', 'NPT'],
      [1, 'A1', 'Một', '20.000.000', 23, 1e6, 5e5, 1], [2, 'A2', 'Hai', 15e6, 22.5, null, 3e5, null], [null, null, 'Tổng cộng', 35e6, null, null, null, null]]
    const b = nhanBang('S', d), ds = tachDong(b), co = new Set(b.cot.map((c) => c.truong!).filter(Boolean))
    expect(b.dongDau).toBe(4)
    expect(soat(ds, 23, co)).toEqual([])
    expect(thanhNV(ds, 23, co)).toMatchObject([{ ma: 'A1', luong: 20e6, chiu: 15e5, pt: 1 }, { ma: 'A2', cong: 22.5, chiu: 3e5, pt: 0 }])
  })
  it('bắt lỗi và gợi ý từ tháng trước', () => {
    const co = new Set<Truong>(['ma', 'ten', 'luong', 'cong', 'pt'])
    const ds = [
      { so: 2, gt: { ma: 'A1', ten: 'Người Mẫu', luong: 30e6, cong: 32, pt: 1 } },
      { so: 3, gt: { ma: 'A1', ten: 'Khác', luong: '25', cong: '', pt: 1.5 } },
      { so: 4, gt: { ma: 'A9', ten: 'Chín', luong: 9e6, cong: 23, pt: '' } },
    ]
    const l = soat(ds, 23, co, ky([nv({ ma: 'A2', ten: 'Khác', luong: 25e6 }), nv({ ma: 'A9', ten: 'Chín', pt: 2 })]))
    expect(l.map((x) => [x.i, x.truong, x.goiY])).toEqual([[0, 'cong', 23], [1, 'ma', 'A2'], [1, 'luong', 25e6], [1, 'cong', 23], [1, 'pt', 0], [2, 'pt', 2]])
  })
  it('loại hợp đồng', () => {
    expect(['', 'HĐLĐ 12 tháng', 'Thử việc', 'Cam kết 08', 'Thử việc, dưới 3 tháng (thuế 10%)', 'Thử việc, có cam kết 08'].map(docLoai)).toEqual(['ct', 'ct', 'tv', 'ck', 'tv', 'ck'])
  })
  it('xuất ra rồi đọc lại vẫn đúng', async () => {
    const ds = [nv({ chiu: 2e6, mien: 8e5, pt: 1, phong: 'Kế toán' }), nv({ ma: 'A2', ten: 'Đặng Ý', loai: 'tv', luong: 12e6, luongBH: 5_400_000, tru: 1e6, cong: 21.5 })]
    const b = (await docFile(await (await fileMau(ds)).arrayBuffer()))[0]!, co = new Set(b.cot.map((c) => c.truong!).filter(Boolean)), d = tachDong(b)
    expect(co.size).toBe(11)
    expect(soat(d, 23, co)).toEqual([])
    expect(thanhNV(d, 23, co)).toEqual(ds)
    const x = (await docFile(await (await xuatBang(ky(ds), CONG_TY)).arrayBuffer()))[0]!
    const cot = x.cot.findIndex((c) => c.ten === 'Thực nhận')
    expect(x.hang.map((r) => r[cot])).toEqual([...ds.map((e) => tinh(e, K, CONG_TY).thucNhan), ds.reduce((a, e) => a + tinh(e, K, CONG_TY).thucNhan, 0)])
  })
})
