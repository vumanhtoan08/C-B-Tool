import { useRef, useState } from 'react'
import { luat, type Vung } from '../loi/luat'
import { congChuan, kySau, maTiep, soLe, TEN_LOAI, tenKy, tinh, vnd, type CongTy, type Ky, type Loai, type NV } from '../loi/tinh'
import type { DuLieu } from '../kho'
import { Hop, O, OSo, So } from './chung'
import { ChonKy } from './Nhap'

export function SuaNV({ e, k, cty, luu, xoa, dong }: { e: NV | null; k: Ky; cty: CongTy; luu: (n: NV, maCu: string | null) => Promise<boolean>; xoa: (ma: string) => Promise<boolean>; dong: () => void }) {
  const [d, setD] = useState<NV>(() => e ?? { ma: maTiep(k.nv.map((x) => x.ma)), ten: '', phong: '', loai: 'ct', luong: 0, luongBH: null, cong: k.chuan, chiu: 0, mien: 0, tru: 0, pt: 0 }), [thu, setThu] = useState(false), [hoi, setHoi] = useState(false)
  const dat = (o: Partial<NV>) => setD((x) => ({ ...x, ...o })), r = tinh(d, k, cty)
  const L = {
    ma: !d.ma.trim() ? 'Nhập mã nhân viên' : k.nv.some((x) => x.ma === d.ma.trim() && x.ma !== e?.ma) ? 'Mã này đã có người dùng' : '', ten: d.ten.trim() ? '' : 'Nhập họ tên', luong: d.luong > 0 ? '' : 'Nhập lương',
    cong: d.cong >= 0 && d.cong <= k.chuan ? '' : `Nhập từ 0 đến ${soLe(k.chuan)}`, pt: Number.isInteger(d.pt) && d.pt >= 0 && d.pt <= 20 ? '' : 'Nhập số nguyên từ 0 đến 20',
    am: [d.chiu, d.mien, d.tru, d.luongBH ?? 0].some((x) => x < 0) ? 'Các khoản tiền không được âm' : '',
  }
  const hien = (x: string) => (thu ? x || undefined : undefined)
  const phong = [...new Set(k.nv.map((x) => x.phong).filter(Boolean))]
  return <Hop ten={e ? e.ten : 'Thêm nhân viên'} dong={dong} rong chan={<>
    <div className="kq"><span>Thực nhận</span><b><So v={r.thucNhan} /></b></div>
    <button className="btn" onClick={async () => { setThu(true); if (!Object.values(L).some(Boolean) && await luu({ ...d, ma: d.ma.trim(), ten: d.ten.trim(), phong: d.phong.trim() }, e?.ma ?? null)) dong() }}>Lưu</button></>}>
    <div className="luoi">
      <O ten="Họ tên" loi={hien(L.ten)} ca><input id="f-ten" value={d.ten} onChange={(x) => dat({ ten: x.target.value })} autoComplete="off" /></O>
      <O ten="Mã nhân viên" loi={hien(L.ma)}><input id="f-ma" value={d.ma} onChange={(x) => dat({ ma: x.target.value })} autoComplete="off" /></O>
      <O ten="Phòng ban"><input id="f-phong" list="phong" value={d.phong} onChange={(x) => dat({ phong: x.target.value })} autoComplete="off" /><datalist id="phong">{phong.map((x) => <option key={x} value={x} />)}</datalist></O>
      <O ten="Loại hợp đồng" ca><select id="f-loai" value={d.loai} onChange={(x) => dat({ loai: x.target.value as Loai })}>{Object.entries(TEN_LOAI).map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></O>
      <O ten="Lương hợp đồng" gc="Gross, cho đủ công" loi={hien(L.luong)}><OSo id="f-luong" v={d.luong} dat={(n) => dat({ luong: n ?? 0 })} /></O>
      <O ten="Lương đóng bảo hiểm" gc="Để trống nếu bằng lương hợp đồng"><OSo id="f-luongBH" v={d.luongBH} dat={(n) => dat({ luongBH: n })} trong={vnd(d.luong)} disabled={d.loai !== 'ct'} /></O>
      <O ten={`Ngày công, tháng ${tenKy(k.ky)}`} gc={`Gồm cả phép năm và ngày lễ, chuẩn ${soLe(k.chuan)}`} loi={hien(L.cong)}><OSo id="f-cong" le v={d.cong} dat={(n) => dat({ cong: n ?? 0 })} /></O>
      <O ten="Số người phụ thuộc" loi={hien(L.pt)}><OSo id="f-pt" le v={d.pt} dat={(n) => dat({ pt: n ?? 0 })} disabled={d.loai !== 'ct'} /></O>
      <O ten="Thưởng, phụ cấp chịu thuế"><OSo id="f-chiu" v={d.chiu} dat={(n) => dat({ chiu: n ?? 0 })} /></O>
      <O ten="Phụ cấp miễn thuế" gc="Gồm tiền làm thêm giờ, làm đêm trong mức luật cho phép"><OSo id="f-mien" v={d.mien} dat={(n) => dat({ mien: n ?? 0 })} /></O>
      <O ten="Tạm ứng, khoản trừ"><OSo id="f-tru" v={d.tru} dat={(n) => dat({ tru: n ?? 0 })} /></O>
    </div>
    {hien(L.am) && <div className="warn" role="alert">{L.am}</div>}
    <p className="nhat">Bảo hiểm {vnd(r.bh)}, thuế {vnd(r.thue)}, công ty chi {vnd(r.chiPhi)} đồng.</p>
    {e && (hoi ? <div className="warn hoi"><p>Xóa {e.ten} khỏi kỳ {tenKy(k.ky)}? Các kỳ khác giữ nguyên.</p><button className="btn g nho" onClick={() => setHoi(false)}>Giữ lại</button><button className="btn nho xoa" onClick={async () => { if (await xoa(e.ma)) dong() }}>Xóa</button></div> : <button type="button" className="lk do" onClick={() => setHoi(true)}>Xóa khỏi kỳ này</button>)}
  </Hop>
}

export function TaoKy({ kyDau, cacKy, cty, luu, dong }: { kyDau: string; cacKy: Ky[]; cty: CongTy; luu: (k: Ky) => Promise<boolean>; dong: () => void }) {
  const [ky, setKy] = useState(kyDau), [ch, setCh] = useState<number | null>(null), chuan = ch ?? congChuan(ky, cty.nghiT7), truoc = cacKy.find((k) => k.ky < ky), co = cacKy.some((k) => k.ky === ky)
  const [chep, setChep] = useState(true), sai = !(chuan > 0 && chuan <= 31)
  return <Hop ten="Tạo kỳ lương mới" dong={dong} chan={<button className="btn" disabled={co || sai} onClick={async () => {
    const nv = chep && truoc ? truoc.nv.map((e) => ({ ...e, cong: chuan, chiu: 0, tru: 0 })) : []
    if (await luu({ ky, chuan, nv, xong: {}, gui: {}, chot: null })) dong()
  }}>{co ? `Kỳ ${tenKy(ky)} đã có` : `Tạo kỳ ${tenKy(ky)}`}</button>}>
    <div className="luoi">
      <O ten="Kỳ lương"><ChonKy id="kky" ky={ky} dat={(k) => { setKy(k); setCh(null) }} /></O>
      <O ten="Ngày công chuẩn" gc="Ngày lễ vẫn tính là ngày hưởng lương" loi={sai ? 'Nhập số từ 1 đến 31' : undefined}><OSo id="kchuan" le v={chuan} dat={(n) => setCh(n ?? 0)} /></O>
    </div>
    {truoc && <label className="tick"><input id="kchep" type="checkbox" checked={chep} onChange={(e) => setChep(e.target.checked)} /><span><b>Chép {truoc.nv.length} nhân viên từ kỳ {tenKy(truoc.ky)}</b>Giữ lương, phụ cấp miễn thuế và người phụ thuộc. Ngày công đặt về đủ, thưởng và tạm ứng đặt về 0.</span></label>}
  </Hop>
}

export function CaiDat({ dl, k, luuCty, xoaKy, saoLuu, khoiPhuc, dong }: { dl: DuLieu; k: Ky | null; luuCty: (c: CongTy) => Promise<boolean>; xoaKy: () => Promise<boolean>; saoLuu: () => void; khoiPhuc: (f: File) => Promise<string>; dong: () => void }) {
  const [c, setC] = useState(dl.cty), [hoi, setHoi] = useState(false), [tin, setTin] = useState(''), [file, setFile] = useState<File | null>(null), f = useRef<HTMLInputElement>(null)
  const ky = k?.ky ?? kySau(`${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`, 0)
  return <Hop ten="Cài đặt và sao lưu" dong={dong} chan={<button className="btn" onClick={async () => { if (await luuCty({ ...c, ten: c.ten.trim() })) dong() }}>Lưu cài đặt</button>}>
    <div className="luoi">
      <O ten="Tên công ty" gc="Hiện trên phiếu lương và file Excel" ca><input id="c-ten" value={c.ten} onChange={(e) => setC({ ...c, ten: e.target.value })} autoComplete="organization" /></O>
      <O ten="Vùng lương tối thiểu" gc={`Kỳ ${tenKy(ky)}: ${vnd(luat(ky, c.vung).toiThieu)} đồng mỗi tháng`} ca><select id="c-vung" value={c.vung} onChange={(e) => setC({ ...c, vung: +e.target.value as Vung })}>{['I', 'II', 'III', 'IV'].map((v, i) => <option key={v} value={i + 1}>Vùng {v}</option>)}</select></O>
    </div>
    <label className="tick"><input id="c-t7" type="checkbox" checked={c.nghiT7} onChange={(e) => setC({ ...c, nghiT7: e.target.checked })} /><span><b>Nghỉ thứ Bảy</b>Dùng để đếm ngày công chuẩn khi tạo kỳ mới.</span></label>
    <label className="tick"><input id="c-kpcd" type="checkbox" checked={c.kpcd} onChange={(e) => setC({ ...c, kpcd: e.target.checked })} /><span><b>Tính kinh phí công đoàn 2%</b>Công ty đóng, không trừ vào lương nhân viên.</span></label>
    {dl.ky.some((x) => x.chot) && <p className="nhat">Thay đổi chỉ áp dụng cho các kỳ chưa chốt.</p>}
    <h3>Dữ liệu</h3>
    <p className="nhat">{dl.noi === 'claude' ? 'Đang lưu trong vùng riêng của tài khoản Claude này và tự cập nhật giữa điện thoại, máy tính bảng và máy tính.' : 'Đang lưu trong trình duyệt của máy này. Muốn chuyển sang máy khác, tải bản sao lưu rồi khôi phục ở máy đó.'}</p>
    <div className="hang"><button type="button" className="btn g nho" onClick={saoLuu}>Tải bản sao lưu</button><button type="button" className="btn g nho" onClick={() => f.current?.click()}>Khôi phục từ file</button><input ref={f} id="c-file" type="file" hidden accept=".json,application/json" onChange={(e) => { setFile(e.target.files?.[0] ?? null); setTin(''); e.target.value = '' }} /></div>
    {file && <div className="warn hoi"><p>Khôi phục từ {file.name}? Kỳ nào trùng sẽ bị thay bằng bản trong file.</p><button className="btn g nho" onClick={() => setFile(null)}>Thôi</button><button className="btn nho" onClick={async () => { const x = file; setFile(null); setTin(await khoiPhuc(x)) }}>Khôi phục</button></div>}
    {tin && <p role="status">{tin}</p>}
    {k && (hoi ? <div className="warn hoi"><p>Xóa toàn bộ kỳ {tenKy(k.ky)} với {k.nv.length} nhân viên? Không lấy lại được nếu chưa sao lưu.</p><button className="btn g nho" onClick={() => setHoi(false)}>Giữ lại</button><button className="btn nho xoa" onClick={async () => { if (await xoaKy()) dong() }}>Xóa kỳ này</button></div> : <button type="button" className="lk do" onClick={() => setHoi(true)}>Xóa kỳ {tenKy(k.ky)}</button>)}
  </Hop>
}
