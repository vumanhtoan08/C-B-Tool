import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { BangLenh, LENH, type HangLuong, type MoLenh, type Viec } from './giao-dien/BangLenh'
import { CotSang, Net, So } from './giao-dien/chung'
import { CaiDat, SuaNV, TaoKy } from './giao-dien/Form'
import { Nhap } from './giao-dien/Nhap'
import { claude, goiKy, luuFile, moCty, moKy, useDuLieu } from './kho'
import { fileMau, xuatBang } from './loi/excel'
import { KY_DAU } from './loi/luat'
import { kyMau } from './loi/mau'
import { CSS_PHIEU, phieuHTML, trangPhieu } from './loi/phieu'
import { canhBao, ctyCua, kySau, soLe, tenKy, tinh, vnd, type CongTy, type Ky, type NV } from './loi/tinh'

const thangNay = () => { const d = new Date(), k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; return k < KY_DAU ? KY_DAU : k }
const NHO_KY = 'cb-tool-ky-dang-xem'
type Hop = { loai: 'nhap' | 'ky' | 'caidat' } | { loai: 'nv'; ma: string | null } | null

export function App() {
  const [tin, setTin] = useState(''), dem = useRef(0), hud = useRef<HTMLDivElement>(null)
  const bao = useCallback((s: string) => {
    setTin(s)
    clearTimeout(dem.current)
    const h = hud.current
    // Đưa thông báo lên lớp trên cùng để không bị hộp thoại đang mở che mất
    try { h?.hidePopover(); h?.showPopover() } catch { /* trình duyệt cũ: vẫn hiện bằng CSS */ }
    dem.current = window.setTimeout(() => { setTin(''); try { h?.hidePopover() } catch { /* như trên */ } }, 3200)
  }, [])
  const dl = useDuLieu(bao)
  const [chon, setChon] = useState<string | null>(() => { try { return localStorage.getItem(NHO_KY) } catch { return null } })
  const k: Ky | null = dl.ky.find((x) => x.ky === chon) ?? dl.ky[0] ?? null
  const cty = ctyCua(k, dl.cty), truoc = k ? dl.ky.find((x) => x.ky < k.ky) : undefined, khoa = !!k?.chot
  const [lenh, setLenh] = useState<MoLenh | null>(null), [hop, setHop] = useState<Hop>(null), [loc, setLoc] = useState(false), [het, setHet] = useState(150), [menu, setMenu] = useState(false), [phieu, setPhieu] = useState('')

  const xemKy = (x: string) => { setChon(x); setLoc(false); setHet(150); try { localStorage.setItem(NHO_KY, x) } catch { /* không nhớ được cũng không sao */ } }
  const luuKy = useCallback((x: Ky) => dl.ghi('ky-' + x.ky, goiKy(x)), [dl])
  const vaKy = (d: Record<string, unknown>) => (k ? dl.va('ky-' + k.ky, d) : Promise.resolve(false))

  const hang = useMemo<HangLuong[]>(() => (k ? k.nv.map((e) => {
    const r = tinh(e, k, cty), cb = canhBao(e, r, k, cty, truoc)
    return { e, r, cb, can: cb.length > 0 && !k.chot && k.xong[e.ma] !== cb.join(' ') }
  }) : []), [k, cty, truoc])
  const can = hang.filter((x) => x.can).length
  const T = useMemo(() => hang.reduce((a, { r }) => ({ nhan: a.nhan + r.thucNhan, bh: a.bh + r.bh + r.ctyBH + r.kpcd, thue: a.thue + r.thue, tru: a.tru + (r.thuNhap - r.bh - r.thue - r.thucNhan), chi: a.chi + r.chiPhi }), { nhan: 0, bh: 0, thue: 0, tru: 0, chi: 0 }), [hang])

  const chep = async (t: string, m: string) => { try { await navigator.clipboard.writeText(t); bao(m) } catch { bao('Trình duyệt chặn sao chép') } }
  const tai = async (p: Promise<Blob>, ten: string) => { try { const m = await luuFile(await p, ten); if (m) bao(m) } catch { bao('Không tạo được file, thử lại giúp') } }
  const taiMau = () => void tai(fileMau(k?.nv ?? []), `mau-nhap-lieu-${k?.ky ?? thangNay()}.xlsx`)
  const inPhieu = (ds: NV[]) => {
    if (!k || !ds.length) return
    if (claude) { void tai(Promise.resolve(trangPhieu(ds, k, cty)), ds.length === 1 ? `phieu-luong-${k.ky}-${ds[0]!.ma.replace(/[^\w-]/g, '_')}.html` : `phieu-luong-${k.ky}.html`); return }
    flushSync(() => setPhieu(phieuHTML(ds, k, cty)))
    print()
  }
  const sauKhoa = (f: () => void) => () => { if (khoa) bao(`Kỳ ${tenKy(k!.ky)} đã chốt, mở khóa trước khi sửa`); else f() }
  const viec: Viec = {
    ky: k, kyTinh: k?.ky ?? thangNay(), cty, hang, khoa,
    xacNhan: (ds) => void vaKy({ xong: Object.fromEntries(ds.map((x) => [x.e.ma, x.cb.join(' ')])) }).then((ok) => ok && bao(ds.length === 1 ? 'Đã xác nhận ' + ds[0]!.e.ten : `Đã xác nhận ${ds.length} dòng`)),
    danhDauGui: (ma, v) => void vaKy({ gui: Object.fromEntries(ma.map((m) => [m, v ? 1 : null])) }).then((ok) => ok && bao(v ? `Đã đánh dấu ${ma.length === 1 ? 'gửi phiếu' : ma.length + ' phiếu'}` : 'Đã bỏ đánh dấu')),
    sua: (ma) => sauKhoa(() => setHop({ loai: 'nv', ma }))(), inPhieu, tenIn: claude ? 'Tải phiếu để in' : 'In hoặc lưu PDF', nhap: () => setHop({ loai: 'nhap' }),
    xuat: () => { if (k) void tai(xuatBang(k, cty, truoc), `bang-luong-${k.ky}.xlsx`) }, themKy: () => setHop({ loai: 'ky' }), caiDat: () => setHop({ loai: 'caidat' }), chep: (t, m) => void chep(t, m),
  }
  const san = dl.tt === 'san', mo = (m: MoLenh) => { if (san) setLenh(m) }, dongLenh = useCallback(() => setLenh(null), [])
  const chay = (id: string) => {
    setMenu(false)
    if (!san) return
    if (id === 'gross') mo({ man: 'goc', q: '30tr 1pt' })
    else if (id === 'nhap') viec.nhap(); else if (id === 'xuat') viec.xuat(); else if (id === 'them') viec.sua(null); else if (id === 'ky') viec.themKy(); else if (id === 'caidat') viec.caiDat()
    else mo({ man: id as MoLenh['man'] })
  }

  const phimRef = useRef(chay)
  useLayoutEffect(() => { phimRef.current = chay })
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (document.querySelector('dialog[open]')) return
      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key.toLowerCase() === 'k') { e.preventDefault(); phimRef.current('goc'); return }
      if (e.key === 'Escape') setMenu(false)
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || /INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement).tagName)) return
      const l = LENH.find((x) => x[3] === e.key.toUpperCase())
      if (l) { e.preventDefault(); phimRef.current(l[0]) }
    }
    addEventListener('keydown', f)
    return () => removeEventListener('keydown', f)
  }, [])
  useEffect(() => {
    const V = window.visualViewport, f = () => document.documentElement.style.setProperty('--vh', (V?.height ?? innerHeight) + 'px')
    f(); V?.addEventListener('resize', f); addEventListener('resize', f)
    return () => { V?.removeEventListener('resize', f); removeEventListener('resize', f) }
  }, [])

  const luuNV = async (n: NV, cu: string | null) => {
    if (!k) return false
    const nv = cu ? k.nv.map((x) => (x.ma === cu ? n : x)) : [...k.nv, n]
    const ok = await vaKy({ nv: goiKy({ ...k, nv }).nv })
    if (ok) bao(cu ? 'Đã lưu ' + n.ten : 'Đã thêm ' + n.ten)
    return ok
  }
  const chot = async () => {
    if (!k) return
    if (await vaKy(khoa ? { chot: null } : { chot: new Date().toISOString(), cty: { ...dl.cty } })) bao(khoa ? 'Đã mở khóa kỳ ' + tenKy(k.ky) : `Đã chốt kỳ ${tenKy(k.ky)}, số liệu được khóa lại`)
  }
  const khoiPhuc = async (f: File) => {
    try {
      const j = JSON.parse(await f.text()) as { app?: string; docs?: Record<string, Record<string, unknown>> }
      const ky = Object.values(j.docs ?? {}).map((d) => moKy(d)).filter((x) => x != null)
      if (j.app !== 'cb-tool' || !ky.length) return 'File này không phải bản sao lưu của C&B Tool.'
      if (j.docs?.cty && !(await dl.ghi('cty', { ...moCty(j.docs.cty) }))) return 'Chưa khôi phục được, thử lại giúp.'
      for (const x of ky) if (!(await luuKy(x))) return 'Mới khôi phục được một phần, thử lại giúp.'
      return `Đã khôi phục ${ky.length} kỳ lương.`
    } catch { return 'Không đọc được file này.' }
  }
  const mauThu = async () => {
    for (const x of kyMau(thangNay() === KY_DAU ? kySau(KY_DAU) : thangNay())) if (!(await luuKy(x))) return
    bao('Đã thêm dữ liệu mẫu, xóa được trong Cài đặt')
  }

  const hien = loc ? hang.filter((x) => x.can) : hang
  const phan: [string, number, string][] = [['Thực nhận', T.nhan, '#7ea6ff'], ['Bảo hiểm' + (cty.kpcd ? ', công đoàn' : ' hai bên'), T.bh, '#d6e4ff'], ['Thuế TNCN', T.thue, '#ffb59e'], ...(T.tru > 0 ? [['Tạm ứng, khoản trừ', T.tru, '#8a91a0'] as [string, number, string]] : [])]
  const kyMoi = dl.ky.length ? kySau(dl.ky[0]!.ky) : thangNay()

  return <>
    <div className="app">
      <div className="top w"><nav aria-label="Menu chính"><b>C&amp;B Tool</b>
        {(k ? ['nhap', 'xuat', 'phieu', 'qd', 'caidat'] : ['nhap', 'qd', 'caidat']).map((i) => <button key={i} className="nv" onClick={() => chay(i)}>{({ nhap: 'Nhập Excel', xuat: 'Xuất Excel', phieu: 'Phiếu lương', qd: 'Quy định', caidat: 'Cài đặt' } as Record<string, string>)[i]}</button>)}
        <button className="btn" onClick={() => chay('goc')}>Mở bảng lệnh <kbd data-k>{/Mac|iPhone|iPad/.test(navigator.userAgent) ? '⌘ K' : 'Ctrl K'}</kbd></button>
        <button className="menu" aria-label="Mở menu" aria-expanded={menu} onClick={() => setMenu(!menu)}><Net k={menu ? 'dong' : 'menu'} co={22} /></button></nav>
        {menu && <div className="links">{LENH.filter((l) => k || !['luong', 'loi', 'phieu', 'xuat', 'them'].includes(l[0])).filter((l) => l[0] !== 'luong').map((l) => <button key={l[0]} onClick={() => chay(l[0])}><Net k={l[0]} />{l[1]}</button>)}</div>}
      </div>
      <main>
        <div className={'hero' + (k ? ' gon' : '')}><CotSang /><div className="w">
          {dl.tt === 'loi' ? <header><h1>Chưa mở được dữ liệu</h1><p>Kết nối tới nơi lưu đang bị gián đoạn. Dữ liệu của bạn vẫn còn, hãy tải lại trang.</p></header>
            : !san && !k ? <header aria-busy="true"><h1>C&amp;B Tool</h1><p>{dl.tt === 'cham' ? 'Kết nối đang chậm, vẫn tiếp tục thử…' : 'Đang mở dữ liệu của bạn…'}</p></header>
              : !k ? <header><h1>Chốt lương bằng vài phím bấm</h1><p>Đưa file Excel bảng công vào. Ứng dụng soát lỗi, tính bảo hiểm, thuế và chuẩn bị phiếu lương cho cả công ty.</p>
                <div className="cta"><button className="btn" onClick={() => chay('nhap')}><Net k="nhap" />Nhập file Excel</button><button className="btn g" onClick={taiMau}>Tải file mẫu</button></div>
                <p className="phu"><button className="lk" onClick={() => void mauThu()}>Xem thử với dữ liệu mẫu</button><button className="lk" onClick={() => chay('ky')}>Tạo kỳ trống rồi nhập tay</button></p></header>
                : <header><h1>Bảng lương tháng {tenKy(k.ky)}</h1>
                  <p>{hang.length} nhân viên, {soLe(k.chuan)} ngày công chuẩn. {khoa ? `Đã chốt ${new Date(k.chot!).toLocaleDateString('vi-VN')}.` : can ? `Còn ${can} dòng cần xem trước khi chốt.` : hang.length ? 'Mọi dòng đã sẵn sàng để chốt.' : 'Nhập Excel hoặc thêm từng người để bắt đầu.'}{dl.tt === 'cham' && ' Kết nối đang chậm, tạm thời chưa sửa được.'}</p>
                  <div className="cta"><label className="chonky"><span className="sr">Chọn kỳ lương</span><Net k="ky" /><select id="ky" value={k.ky} onChange={(e) => xemKy(e.target.value)}>{dl.ky.map((x) => <option key={x.ky} value={x.ky}>Tháng {tenKy(x.ky)}{x.chot ? ', đã chốt' : ''}</option>)}</select></label>
                    <button className="btn g" onClick={() => chay('ky')}>Kỳ mới</button>{hang.length ? <button className="btn g" onClick={() => chay('xuat')}>Xuất Excel</button> : <button className="btn" onClick={() => chay('nhap')}>Nhập Excel</button>}</div></header>}
        </div></div>

        {k && <div className="w"><section className={'pay' + (khoa ? ' done' : '')} aria-label="Bảng lương">
          <div className="sum"><div><span>Công ty chi trong tháng</span><b><So v={T.chi} /></b></div>
            {phan.map(([t, v, c]) => <div key={t}><span><i style={{ background: c }} />{t}</span><b><So v={v} /></b></div>)}
            <button className={'btn' + (khoa ? ' g' : '')} disabled={!san || (!khoa && (can > 0 || !hang.length))} onClick={() => void chot()}>{khoa ? 'Mở khóa để sửa' : !hang.length ? 'Chưa có nhân viên' : can ? `Còn ${can} dòng cần xem` : 'Chốt bảng lương'}</button></div>
          {T.chi > 0 && <div className="strip" aria-hidden="true">{phan.map(([t, v, c]) => <i key={t} style={{ width: `${(Math.max(0, v) / T.chi) * 100}%`, background: c }} />)}</div>}
          <div className="tool"><div className="seg" role="group" aria-label="Lọc"><button aria-pressed={!loc} onClick={() => setLoc(false)}>Tất cả {hang.length}</button><button aria-pressed={loc} onClick={() => setLoc(true)}>Cần xem {can}</button></div>
            {!khoa && <div className="phai">{can > 1 && loc && <button className="btn g nho" onClick={() => viec.xacNhan(hang.filter((x) => x.can))}>Xác nhận cả {can} dòng</button>}<button className="btn g nho" onClick={() => chay('them')}><Net k="them" />Thêm người</button></div>}</div>
          <div className="scroll"><table><thead><tr>{['Nhân viên', 'Công', 'Thu nhập', 'Bảo hiểm', 'Thuế', 'Thực nhận'].map((x) => <th key={x} scope="col">{x}</th>)}</tr></thead>
            <tbody>{hien.slice(0, het).map(({ e, r, can: c }, i) => <tr key={e.ma} style={{ '--r': Math.min(i, 20) } as React.CSSProperties}>
              <td><button onClick={() => mo({ man: 'luong', ma: e.ma })}>{e.ten}{c && <em>Cần xem</em>}{!!k.gui[e.ma] && <em className="gui">Đã gửi</em>}<span>{[e.ma, e.phong].filter(Boolean).join(', ')}</span></button></td>
              {([['Công', soLe(e.cong)], ['Thu nhập', vnd(r.thuNhap)], ['Bảo hiểm', vnd(r.bh)], ['Thuế', vnd(r.thue)], ['Thực nhận', vnd(r.thucNhan)]] as const).map(([l, x]) => <td key={l} className="num" data-l={l}>{x}</td>)}</tr>)}
              {!hien.length && <tr><td colSpan={6}>{loc ? 'Không còn dòng nào cần xem. Bạn có thể chốt bảng lương.' : 'Kỳ này chưa có nhân viên.'}</td></tr>}</tbody></table>
            {hien.length > het && <button className="btn g them" onClick={() => setHet(het + 300)}>Hiện thêm {Math.min(300, hien.length - het)} người</button>}</div>
        </section></div>}
      </main>
      <footer><div className="w"><p>{dl.noi === 'claude' ? 'Dữ liệu nằm trong vùng riêng của tài khoản bạn, dùng chung trên mọi máy bạn đăng nhập.' : 'Dữ liệu chỉ nằm trên máy này và không được gửi đi đâu.'} Hãy đối chiếu các mức trong mục Quy định với văn bản gốc trước lần chốt lương đầu tiên.</p></div></footer>
      <nav className="tabs" aria-label="Lối tắt">{([['luong', 'Lương'], ['loi', 'Cần xem'], ['goc', 'Tìm'], ['phieu', 'Phiếu'], ['gross', 'Tính']] as const).map(([i, t]) => <button key={i} className={i === 'goc' ? 'mid0' : undefined} disabled={!k && i !== 'goc' && i !== 'gross'} onClick={() => chay(i)}><span><Net k={i === 'goc' ? 'tim' : i} co={22} /></span>{i === 'loi' && can > 0 && <em>{can}</em>}{t}</button>)}</nav>
    </div>

    {lenh && <BangLenh mo={lenh} v={viec} dong={dongLenh} />}
    {hop?.loai === 'nhap' && <Nhap kyDau={k && !khoa ? k.ky : kyMoi} cacKy={dl.ky} cty={dl.cty} taiMau={taiMau} dong={() => setHop(null)} luu={async (x) => { const ok = await luuKy(x); if (ok) { xemKy(x.ky); bao(`Đã đưa ${x.nv.length} người vào kỳ ${tenKy(x.ky)}`) } return ok }} />}
    {hop?.loai === 'ky' && <TaoKy kyDau={kyMoi} cacKy={dl.ky} cty={dl.cty} dong={() => setHop(null)} luu={async (x) => { const ok = await luuKy(x); if (ok) { xemKy(x.ky); bao('Đã tạo kỳ ' + tenKy(x.ky)) } return ok }} />}
    {hop?.loai === 'nv' && k && <SuaNV e={k.nv.find((x) => x.ma === hop.ma) ?? null} k={k} cty={cty} dong={() => setHop(null)} luu={luuNV} xoa={async (ma) => { const ok = await vaKy({ nv: goiKy({ ...k, nv: k.nv.filter((x) => x.ma !== ma) }).nv }); if (ok) bao('Đã xóa khỏi kỳ này'); return ok }} />}
    {hop?.loai === 'caidat' && <CaiDat dl={dl} k={k} dong={() => setHop(null)} khoiPhuc={khoiPhuc} saoLuu={() => void tai(Promise.resolve(new Blob([JSON.stringify({ app: 'cb-tool', v: 1, luc: new Date().toISOString(), docs: { cty: dl.cty, ...Object.fromEntries(dl.ky.map((x) => ['ky-' + x.ky, goiKy(x)])) } })], { type: 'application/json' })), `sao-luu-cb-tool-${new Date().toLocaleDateString('sv')}.json`)}
      luuCty={async (c: CongTy) => { const ok = await dl.ghi('cty', { ...c }); if (ok) bao('Đã lưu cài đặt'); return ok }} xoaKy={async () => { if (!k) return false; const ok = await dl.xoa('ky-' + k.ky); if (ok) bao('Đã xóa kỳ ' + tenKy(k.ky)); return ok }} />}
    <div ref={hud} className={'hud' + (tin ? ' on' : '')} popover="manual" role="status">{tin}</div>
    <div className="in"><style>{CSS_PHIEU}</style><div dangerouslySetInnerHTML={{ __html: phieu }} /></div>
  </>
}
