import { useMemo, useRef, useState } from 'react'
import { docFile, soat, tachDong, tenTruong, thanhNV, TRUONG, type Bang, type Dong, type LoiO, type Truong } from '../loi/excel'
import { KY_DAU } from '../loi/luat'
import { congChuan, soLe, tenKy, tinh, vnd, type CongTy, type Ky, type NV } from '../loi/tinh'
import { Hop, Net, O, OSo } from './chung'

export function ChonKy({ ky, dat, id }: { ky: string; dat: (k: string) => void; id: string }) {
  const [y, m] = ky.split('-') as [string, string], nam = new Date().getFullYear()
  const ds = [...new Set([2026, nam - 1, nam, nam + 1, +y])].filter((n) => n >= +KY_DAU.slice(0, 4)).sort()
  return <div className="hai">
    <select id={id + '-m'} aria-label="Tháng" value={m} onChange={(e) => dat(`${y}-${e.target.value}`)}>{Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0')).map((x) => <option key={x} value={x}>Tháng {+x}</option>)}</select>
    <select id={id + '-y'} aria-label="Năm" value={y} onChange={(e) => dat(`${e.target.value}-${m}`)}>{ds.map((x) => <option key={x}>{x}</option>)}</select>
  </div>
}

const hien = (v: unknown) => (typeof v === 'number' ? v.toLocaleString('vi-VN', { maximumFractionDigits: 2 }) : v == null || v === '' ? 'Trống' : v instanceof Date ? v.toLocaleDateString('vi-VN') : String(v))

function OLoi({ l, d, sua }: { l: LoiO; d: Dong; sua: (v: string | number) => void }) {
  const [t, setT] = useState(''), id = `sua-${l.i}-${l.truong}`
  return <li>
    <div><b>Dòng {d.so}, {tenTruong(l.truong).toLowerCase()}</b><span>{[String(d.gt.ten ?? ''), l.vi].filter(Boolean).join(': ')}</span></div>
    <div className="sua"><span className="cu">{hien(d.gt[l.truong])}</span>
      <form onSubmit={(e) => { e.preventDefault(); if (t.trim()) sua(t.trim()) }}><input id={id} value={t} onChange={(e) => setT(e.target.value)} placeholder="Giá trị đúng" aria-label={`Giá trị đúng cho dòng ${d.so}, ${tenTruong(l.truong)}`} autoComplete="off" />{t.trim() ? <button className="btn nho">Sửa</button> : l.goiY != null && <button type="button" className="btn nho" onClick={() => sua(l.goiY!)}>Dùng {hien(l.goiY)}</button>}</form></div>
  </li>
}

export function Nhap({ kyDau, cacKy, cty, taiMau, luu, dong }: { kyDau: string; cacKy: Ky[]; cty: CongTy; taiMau: () => void; luu: (k: Ky) => Promise<boolean>; dong: () => void }) {
  const [ky, setKy] = useState(kyDau), cu = cacKy.find((k) => k.ky === ky), truoc = cacKy.find((k) => k.ky < ky)
  const [chuanSua, setChuan] = useState<number | null>(null), chuan = chuanSua ?? cu?.chuan ?? congChuan(ky, cty.nghiT7)
  const [bang, setBang] = useState<Bang[]>([]), [sheet, setSheet] = useState(0), [tenFile, setTenFile] = useState(''), [loi, setLoi] = useState(''), [dang, setDang] = useState(false), [buoc, setBuoc] = useState(1), [keo, setKeo] = useState(false)
  const [ds, setDs] = useState<Dong[]>([]), f = useRef<HTMLInputElement>(null), b = bang[sheet]
  const coCot = useMemo(() => new Set(b?.cot.map((c) => c.truong).filter((x) => x != null)), [b])
  const loiO = useMemo(() => (buoc === 3 ? soat(ds, chuan, coCot, truoc ?? cu) : []), [ds, chuan, coCot, truoc, cu, buoc])
  const nv = useMemo<NV[]>(() => (buoc === 3 && !loiO.length ? thanhNV(ds, chuan, coCot, truoc ?? cu) : []), [ds, chuan, coCot, truoc, cu, loiO, buoc])
  const thieuCot = TRUONG.filter((t) => t.can && !coCot.has(t.id)), khoa = !!cu?.chot, saiChuan = !(chuan > 0 && chuan <= 31)

  const nhan = async (x?: File) => {
    if (!x) return
    setLoi('')
    if (!/\.xls[xm]$/i.test(x.name)) { setLoi(/\.xls$/i.test(x.name) ? 'File .xls đời cũ chưa đọc được. Mở bằng Excel, chọn Lưu thành .xlsx rồi thử lại.' : 'Chỉ đọc được file Excel .xlsx. Nếu là Google Trang tính, chọn Tệp, Tải xuống, Microsoft Excel.'); return }
    setDang(true)
    try {
      const r = await docFile(await x.arrayBuffer())
      if (!r.length) setLoi('File không có dòng dữ liệu nào.')
      else { setBang(r); setSheet(0); setTenFile(x.name); setBuoc(2) }
    } catch { setLoi('Không mở được file. File có thể bị hỏng hoặc đang đặt mật khẩu.') } finally { setDang(false) }
  }
  const datCot = (j: number, t: Truong | null) => setBang((B) => B.map((x, i) => i !== sheet ? x : { ...x, cot: x.cot.map((c, k) => k === j ? { ...c, truong: t } : t && c.truong === t && !TRUONG.find((y) => y.id === t)!.gop ? { ...c, truong: null } : c) }))
  const sua = (l: LoiO[], gt: (x: LoiO) => string | number) => setDs((D) => { const o = [...D]; for (const x of l) o[x.i] = { ...o[x.i]!, gt: { ...o[x.i]!.gt, [x.truong]: gt(x) } }; return o })
  const coGoi = loiO.filter((l) => l.goiY != null)

  const chan = buoc === 1 ? undefined : buoc === 2
    ? <><button className="btn g" onClick={() => setBuoc(1)}>Chọn file khác</button><button className="btn" disabled={!!thieuCot.length} onClick={() => { setDs(tachDong(b!)); setBuoc(3) }}>{thieuCot.length ? `Chưa chọn cột ${thieuCot.map((t) => t.ten.toLowerCase()).join(', ')}` : 'Soát dữ liệu'}</button></>
    : <><button className="btn g" onClick={() => setBuoc(2)}>Quay lại</button><button className="btn" disabled={!!loiO.length || !nv.length || dang} onClick={async () => { setDang(true); if (await luu({ ky, chuan, nv, xong: cu?.xong ?? {}, gui: {}, chot: null })) dong(); else setDang(false) }}>{loiO.length ? `Còn ${loiO.length} ô cần sửa` : `Đưa ${nv.length} người vào bảng lương`}</button></>

  return <Hop ten={buoc === 1 ? 'Nhập file Excel' : buoc === 2 ? 'Kiểm tra các cột' : 'Soát dữ liệu'} dong={dong} chan={chan} rong>
    {buoc === 1 && <>
      <div className="luoi">
        <O ten="Kỳ lương"><ChonKy id="nky" ky={ky} dat={(k) => { setKy(k); setChuan(null) }} /></O>
        <O ten="Ngày công chuẩn" gc={`Tháng này có ${congChuan(ky, cty.nghiT7)} ngày, ${cty.nghiT7 ? 'nghỉ thứ Bảy và Chủ nhật' : 'nghỉ Chủ nhật'}`} loi={saiChuan ? 'Nhập số từ 1 đến 31' : undefined}><OSo id="nchuan" le v={chuan} dat={(n) => setChuan(n ?? 0)} /></O>
      </div>
      {khoa ? <div className="warn">Kỳ {tenKy(ky)} đã chốt. Mở khóa ở bảng lương trước khi nhập lại.</div> : cu && cu.nv.length > 0 && <div className="warn">Kỳ {tenKy(ky)} đang có {cu.nv.length} nhân viên. Nhập xong sẽ thay toàn bộ danh sách này.</div>}
      <button type="button" className={'tha' + (keo ? ' on' : '')} disabled={khoa || dang || saiChuan} onClick={() => f.current?.click()} onDragOver={(e) => { e.preventDefault(); setKeo(true) }} onDragLeave={() => setKeo(false)} onDrop={(e) => { e.preventDefault(); setKeo(false); if (!khoa && !saiChuan) void nhan(e.dataTransfer.files[0]) }}>
        <i><Net k="nhap" co={24} /></i><b>{dang ? 'Đang đọc file…' : 'Chọn file .xlsx'}</b><span>hoặc kéo file thả vào đây</span></button>
      <input ref={f} id="file" type="file" hidden accept=".xlsx,.xlsm,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" onChange={(e) => { void nhan(e.target.files?.[0]); e.target.value = '' }} />
      {loi && <div className="warn" role="alert">{loi}</div>}
      <p className="nhat">File được đọc ngay trên máy bạn. Cột nào cũng được, tên cột không cần đúng mẫu. <button type="button" className="lk" onClick={taiMau}>Tải file mẫu</button></p>
    </>}
    {buoc === 2 && b && <>
      <p className="nhat">{tenFile}, {b.hang.length} dòng. Mỗi cột trong file của bạn dùng để làm gì? Chọn sẵn theo tên cột, bạn sửa lại nếu chưa đúng.</p>
      {bang.length > 1 && <O ten="Trang tính"><select id="nsheet" value={sheet} onChange={(e) => setSheet(+e.target.value)}>{bang.map((x, i) => <option key={x.ten} value={i}>{x.ten}</option>)}</select></O>}
      <ul className="cot">{b.cot.map((c, j) => (c.ten || c.vd) && <li key={j} className={c.truong ? '' : 'bo'}><label htmlFor={'cot' + j}><b>{c.ten || `Cột ${j + 1}`}</b><span>{c.vd ? 'ví dụ: ' + (/^\d{5,}(\.\d+)?$/.test(c.vd) ? vnd(+c.vd) : c.vd) : 'trống'}</span></label>
        <select id={'cot' + j} value={c.truong ?? ''} onChange={(e) => datCot(j, (e.target.value || null) as Truong | null)}><option value="">Bỏ qua</option>{TRUONG.map((t) => <option key={t.id} value={t.id}>{t.ten}</option>)}</select></li>)}</ul>
      {(() => { const bo = b.cot.filter((c) => c.ten && c.vd && !c.truong); return bo.length > 0 && <div className="gc"><b>Đang bỏ qua {bo.length} cột</b><p className="nhat">{bo.map((c) => c.ten).join(', ')}. Nếu có khoản tiền cần tính trong số này, hãy chọn loại cho cột đó ở trên.</p></div> })()}
      <p className="nhat">Có thể chọn nhiều cột cho cùng một loại thưởng, phụ cấp hoặc khoản trừ, số tiền sẽ được cộng lại.</p>
    </>}
    {buoc === 3 && (loiO.length ? <>
      <div className="dau"><p>Có <b>{loiO.length}</b> ô cần sửa trong {ds.length} dòng. File gốc của bạn không bị thay đổi.</p>{coGoi.length > 1 && <button className="btn g nho" onClick={() => sua(coGoi, (x) => x.goiY!)}>Dùng cả {coGoi.length} gợi ý</button>}</div>
      <ul className="loi">{loiO.slice(0, 60).map((l) => <OLoi key={`${l.i}-${l.truong}-${hien(ds[l.i]!.gt[l.truong])}`} l={l} d={ds[l.i]!} sua={(v) => sua([l], () => v)} />)}</ul>
      {loiO.length > 60 && <p className="nhat">Còn {loiO.length - 60} ô nữa, sẽ hiện khi bạn sửa xong các ô trên.</p>}
    </> : !nv.length ? <div className="warn">Không tìm thấy nhân viên nào. Quay lại kiểm tra cột họ tên và lương.</div> : <>
      <div className="sach"><b>Dữ liệu đã sạch</b><span>{nv.length} nhân viên, kỳ {tenKy(ky)}, {soLe(chuan)} ngày công chuẩn. Tổng thực nhận dự kiến {vnd(nv.reduce((a, e) => a + tinh(e, { ky, chuan }, cty).thucNhan, 0))} đồng.</span></div>
      {(() => { const t = (['cong', 'pt', 'loai', 'luongBH'] as Truong[]).filter((x) => !coCot.has(x)), T = (truoc ?? cu); return t.length > 0 && <div className="gc"><b>File không có một số cột, ứng dụng đang hiểu là:</b><ul>{t.map((x) => <li key={x}>{x === 'cong' ? 'Mọi người đi làm đủ công.' : x === 'pt' ? (T ? `Số người phụ thuộc lấy theo kỳ ${tenKy(T.ky)}, người mới là 0.` : 'Không ai có người phụ thuộc.') : x === 'loai' ? (T ? `Loại hợp đồng lấy theo kỳ ${tenKy(T.ky)}, người mới là chính thức.` : 'Mọi người đều là nhân viên chính thức.') : T ? `Lương đóng bảo hiểm lấy theo kỳ ${tenKy(T.ky)}, người mới bằng lương hợp đồng.` : 'Lương đóng bảo hiểm bằng lương hợp đồng.'}</li>)}</ul></div> })()}
    </>)}
  </Hop>
}
