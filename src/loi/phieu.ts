import { soLe, tenKy, tinh, vnd, type CongTy, type Ky, type NV } from './tinh'

const thoat = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

/** Các dòng của một phiếu lương: [tên, số tiền, dòng tổng] */
export function dongPhieu(e: NV, k: Ky, c: CongTy): [string, string, boolean?][] {
  const r = tinh(e, k, c), tru = (n: number) => (n ? '−' : '') + vnd(n)
  const o: [string, string, boolean?][] = [
    [`Lương ${soLe(e.cong)}/${soLe(k.chuan)} ngày công`, vnd(r.luongCong)],
    ['Thưởng, phụ cấp chịu thuế', vnd(e.chiu)],
    ['Phụ cấp miễn thuế', vnd(e.mien)],
    ['Tổng thu nhập', vnd(r.thuNhap), true],
    ['BHXH 8%', tru(r.bhxh)],
    ['BHYT 1,5%', tru(r.bhyt)],
    ['BHTN 1%', tru(r.bhtn)],
    [e.loai === 'tv' ? 'Thuế TNCN khấu trừ 10%' : 'Thuế TNCN', tru(r.thue)],
  ]
  if (e.tru) o.push(['Tạm ứng, khoản trừ', tru(e.tru)])
  o.push(['Thực nhận', vnd(r.thucNhan), true])
  return o
}

export const phieuChu = (e: NV, k: Ky, c: CongTy) =>
  [`PHIẾU LƯƠNG THÁNG ${tenKy(k.ky)}`, ...(c.ten ? [c.ten] : []), `${e.ten} (${e.ma})`, '', ...dongPhieu(e, k, c).map(([t, v]) => `${t}: ${v} đ`)].join('\n')

export const CSS_PHIEU = `.pl{break-inside:avoid;max-width:560px;margin:0 auto 32px;padding:24px;border:1px solid #c9ced8;border-radius:10px;color:#101418;background:#fff;font:15px/1.5 Inter,system-ui,sans-serif}.pl h2{margin:0;font-size:20px;max-width:none;letter-spacing:0;line-height:1.3;text-align:left}.pl p{margin:4px 0 16px;color:#4a5160}.pl table{width:100%;min-width:0;display:table;border-collapse:collapse;font-size:15px}.pl tr{display:table-row}.pl td{display:table-cell;height:auto;padding:7px 0;border:0;border-top:1px solid #e3e6ec;font-size:15px}.pl td+td{text-align:right;font-variant-numeric:tabular-nums}.pl .s td{font-weight:700;border-top:1px solid #101418}`

export const phieuHTML = (ds: NV[], k: Ky, c: CongTy) => ds.map((e) =>
  `<section class="pl"><h2>Phiếu lương tháng ${tenKy(k.ky)}</h2><p>${c.ten ? thoat(c.ten) + '<br>' : ''}<b>${thoat(e.ten)}</b>, ${thoat(e.ma)}${e.phong ? ', ' + thoat(e.phong) : ''}${e.pt ? `, ${e.pt} người phụ thuộc` : ''}</p><table>${dongPhieu(e, k, c).map(([t, v, s]) => `<tr${s ? ' class="s"' : ''}><td>${t}</td><td>${v} đ</td></tr>`).join('')}</table></section>`).join('')

export const trangPhieu = (ds: NV[], k: Ky, c: CongTy) =>
  new Blob([`<!DOCTYPE html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Phiếu lương ${tenKy(k.ky)}</title><style>body{margin:24px;background:#fff}${CSS_PHIEU}</style>${phieuHTML(ds, k, c)}</html>`], { type: 'text/html' })
