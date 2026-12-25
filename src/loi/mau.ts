import { congChuan, kySau, type Ky, type NV } from './tinh'

/** Dữ liệu tự nghĩ ra để xem thử, không phải người thật. */
const DS: [string, string, string, number, number, number, number, number, number][] = [
  // mã, tên, phòng, lương, thiếu công, thưởng tháng này, thưởng tháng trước, miễn thuế, phụ thuộc
  ['NV001', 'Nguyễn Thu Hà', 'Kế toán', 32, 0, 2, 1.8, 0.8, 1],
  ['NV002', 'Trần Quốc Bảo', 'Kỹ thuật', 45, 0, 5.6, 4.9, 0.8, 2],
  ['NV003', 'Lê Minh Châu', 'Nhân sự', 18, 0, 1, 1, 0.8, 0],
  ['NV004', 'Phạm Đức Long', 'Kinh doanh', 22, 4, 6.5, 5, 0.8, 0],
  ['NV005', 'Võ Ngọc Anh', 'Vận hành', 14, 0, 2.4, 2, 0.8, 0],
  ['NV006', 'Đặng Hoàng Nam', 'Ban giám đốc', 85, 0, 8, 8, 0.8, 2],
  ['NV007', 'Bùi Thị Mai', 'Vận hành', 12.5, 0, 4.7, 1.5, 0.8, 1],
  ['NV008', 'Hồ Gia Khánh', 'Kỹ thuật', 28, 0, 1.5, 1.5, 0.8, 0],
]

export function kyMau(ky: string): Ky[] {
  return [kySau(ky, -1), ky].map((k, i) => {
    const chuan = congChuan(k, true)
    const nv = DS.map(([ma, ten, phong, l, thieu, th, truoc, mt, pt]): NV => ({
      ma, ten, phong, loai: 'ct', luong: l * 1e6, luongBH: null, cong: i ? chuan - thieu : chuan, chiu: Math.round((i ? th : truoc) * 1e6), mien: mt * 1e6, tru: 0, pt,
    }))
    return { ky: k, chuan, nv, xong: {}, gui: {}, chot: i ? null : new Date().toISOString() }
  })
}

export const MAU_CAU = (ky: string): [string, string][] => [
  ['Báo đã chuyển lương', `Chào anh/chị, lương tháng ${ky} đã được chuyển. Anh/chị kiểm tra phiếu lương và phản hồi trong 3 ngày làm việc nếu thấy sai lệch. Cảm ơn anh/chị.`],
  ['Xin bổ sung đơn nghỉ phép', `Chào anh/chị, bảng công tháng ${ky} đang thiếu ngày công so với chuẩn. Anh/chị gửi giúp đơn nghỉ phép hoặc xác nhận công để phòng Nhân sự tính lương đúng hạn.`],
  ['Giải thích thuế tăng', 'Chào anh/chị, thuế TNCN tháng này cao hơn vì khoản thưởng được cộng vào thu nhập chịu thuế của tháng. Số thuế cả năm sẽ được tính lại khi quyết toán.'],
  ['Nhắc đăng ký người phụ thuộc', 'Chào anh/chị, để được giảm trừ gia cảnh, anh/chị gửi hồ sơ người phụ thuộc cho phòng Nhân sự trước ngày chốt lương.'],
]
