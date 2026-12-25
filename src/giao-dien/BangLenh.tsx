import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { GIAM_TRU, luat, PHU_THUOC, THAM_CHIEU, TOI_THIEU } from '../loi/luat'
import { MAU_CAU } from '../loi/mau'
import { dongPhieu, phieuChu } from '../loi/phieu'
import { boDau, docLenh, tenKy, tuGross, tuNet, vnd, type CongTy, type KetQua, type Ky, type NV } from '../loi/tinh'
import { cham, Net, useMedia } from './chung'

export type Man = 'goc' | 'luong' | 'loi' | 'phieu' | 'qd' | 'mau'
export interface HangLuong { e: NV; r: KetQua; cb: string[]; can: boolean }
export interface MoLenh { man: Man; ma?: string; q?: string }

export interface Viec {
  ky: Ky | null
  kyTinh: string
  cty: CongTy
  hang: HangLuong[]
  khoa: boolean
  xacNhan(ds: HangLuong[]): void
  danhDauGui(ma: string[], v: boolean): void
  sua(ma: string | null): void
  inPhieu(ds: NV[]): void
  tenIn: string
  nhap(): void
  xuat(): void
  themKy(): void
  caiDat(): void
  chep(t: string, m: string): void
}

interface Muc {
  id: string; g: string; ten: string; phu?: string; ic?: string; chu?: string; c?: string; tag?: string; tc?: string; phim?: string; nguoi?: boolean
  det?: () => ReactNode; tinh?: { trai: [string, string]; phai: [string, string]; ghi: string }; acts: [string, () => void][]
}

export const LENH: [string, string, string, string, string][] = [
  ['luong', 'Bảng lương', '', 'B', '#2f63e6'], ['loi', 'Dòng cần xem lại', 'trước khi chốt', 'X', '#b8492a'], ['gross', 'Đổi Gross và Net', 'gõ 30tr 1pt', 'G', '#3c4454'],
  ['nhap', 'Nhập file Excel', 'soát lỗi rồi mới lưu', 'N', '#1c7a8c'], ['xuat', 'Xuất bảng lương Excel', '', 'E', '#1c7a8c'], ['phieu', 'Phiếu lương', 'in, sao chép, đánh dấu gửi', 'P', '#4a5fb0'],
  ['them', 'Thêm nhân viên', '', 'T', '#3c4454'], ['ky', 'Tạo kỳ lương mới', 'chép danh sách từ tháng trước', 'K', '#3c4454'], ['qd', 'Tra mức bảo hiểm, thuế', 'theo ngày hiệu lực', 'Q', '#5a6070'],
  ['mau', 'Mẫu trả lời nhân viên', 'sao chép nhanh', 'M', '#8a4b6e'], ['caidat', 'Cài đặt và sao lưu', '', 'C', '#5a6070'],
]
const GOI_Y: Record<Man, string> = { goc: 'Tìm lệnh, tên nhân viên hoặc gõ 30tr 1pt', luong: 'Tìm trong bảng lương', loi: 'Tìm dòng cần xem', phieu: 'Tìm phiếu lương', qd: 'Tìm quy định', mau: 'Tìm mẫu câu' }

const chuDau = (t: string) => t.trim().split(/\s+/).slice(-2).map((w) => w[0] ?? '').join('').toUpperCase()
export const Dl = ({ d }: { d: [string, string, boolean?][] }) => <dl>{d.map(([t, v, s]) => <div key={t} className={s ? 's' : undefined}><dt>{t}</dt><dd className="num">{v}</dd></div>)}</dl>

function mocQD(ky: string, c: CongTy): { ten: string; phu: string; moc: [string, number][] }[] {
  const t = (tu: string) => `Từ 1/${tenKy(tu)}`, v = c.vung - 1, V = ['I', 'II', 'III', 'IV'][v]
  return [
    { ten: 'Trần lương đóng BHXH, BHYT', phu: '20 lần mức tham chiếu', moc: THAM_CHIEU.map((m) => [t(m.tu), m.gt * 20]) },
    { ten: `Lương tối thiểu vùng ${V}`, phu: 'Theo tháng', moc: TOI_THIEU.map((m) => [t(m.tu), m.gt[v]!]) },
    { ten: `Trần lương đóng BHTN, vùng ${V}`, phu: '20 lần lương tối thiểu vùng', moc: TOI_THIEU.map((m) => [t(m.tu), m.gt[v]! * 20]) },
    { ten: 'Giảm trừ bản thân', phu: 'Mỗi tháng', moc: [['Từ kỳ 2026', GIAM_TRU]] },
    { ten: 'Giảm trừ người phụ thuộc', phu: 'Mỗi người, mỗi tháng', moc: [['Từ kỳ 2026', PHU_THUOC]] },
    { ten: 'Ngưỡng khấu trừ 10%', phu: `Hợp đồng dưới 3 tháng, kỳ ${tenKy(ky)}`, moc: [['Đang dùng', luat(ky, c.vung).nguong10]] },
  ]
}

export function BangLenh({ mo, v, dong }: { mo: MoLenh; v: Viec; dong: () => void }) {
  const nho = useMedia('(max-width:640px)')
  const [man, setMan] = useState<Man>(mo.man), [q, setQ] = useState(mo.q ?? ''), [i, setI] = useState(0), [det, setDet] = useState(!!mo.ma), [act, setAct] = useState(false), [ai, setAi] = useState(0)
  const dlg = useRef<HTMLDialogElement>(null), win = useRef<HTMLDivElement>(null), inp = useRef<HTMLInputElement>(null), list = useRef<HTMLDivElement>(null), pill = useRef<HTMLDivElement>(null), dt = useRef<HTMLDivElement>(null)
  const kyChu = tenKy(v.kyTinh), n = v.hang.filter((x) => x.can).length

  const toi = (m: Man, ma?: string) => { setMan(m); setQ(''); setAct(false); setDet(!!ma); setI(ma ? Math.max(0, v.hang.findIndex((x) => x.e.ma === ma)) : 0) }
  const roi = (f: () => void) => () => { dong(); f() }
  const go = (t: string) => { setMan('goc'); setQ(t); setI(0); setDet(false); setAct(false); inp.current?.focus({ preventScroll: true }) }

  const chay = (id: string) => {
    if (id === 'gross') go('30tr 1pt')
    else if (id === 'nhap') roi(v.nhap)()
    else if (id === 'xuat') roi(v.xuat)()
    else if (id === 'them') roi(() => v.sua(null))()
    else if (id === 'ky') roi(v.themKy)()
    else if (id === 'caidat') roi(v.caiDat)()
    else toi(id as Man)
  }

  const ITS = useMemo<Muc[]>(() => {
    const k = boDau(q.trim()), hop = (...a: string[]) => !k || a.some((x) => boDau(x).includes(k))
    const chiTiet = ({ e, r, cb, can }: HangLuong) => () => <>
      <div><h3>{e.ten}</h3><span>{[e.ma, e.phong, e.loai === 'ct' ? `${e.pt} người phụ thuộc` : 'dưới 3 tháng'].filter(Boolean).join(', ')}</span></div>
      <div><small>Thực nhận</small><div className="big num">{vnd(r.thucNhan)} đ</div></div>
      {cb.length > 0 && <div className={can ? 'warn' : 'warn xong'}>{cb.map((x) => <p key={x}>{x}</p>)}{!can && <p>Bạn đã xác nhận.</p>}</div>}
      <Dl d={v.ky ? dongPhieu(e, v.ky, v.cty) : []} />
      <Dl d={[['Giảm trừ gia cảnh', vnd(r.giamTru)], ['Thu nhập tính thuế', vnd(r.tinhThue)], ['Công ty đóng bảo hiểm', vnd(r.ctyBH)], ...(v.cty.kpcd ? [['Kinh phí công đoàn', vnd(r.kpcd)] as [string, string]] : []), ['Tổng chi phí công ty', vnd(r.chiPhi), true]]} />
    </>
    const viecNV = (x: HangLuong): Muc['acts'] => {
      const { e, r } = x, a: Muc['acts'] = [], g = !!v.ky?.gui[e.ma]
      const gui: Muc['acts'][number] = [g ? 'Bỏ đánh dấu đã gửi' : 'Đánh dấu đã gửi phiếu', () => v.danhDauGui([e.ma], !g)]
      const chep: Muc['acts'] = [['Sao chép nội dung phiếu', () => v.chep(phieuChu(e, v.ky!, v.cty), 'Đã sao chép phiếu của ' + e.ten)], ['Sao chép số thực nhận', () => v.chep(vnd(r.thucNhan), 'Đã sao chép ' + vnd(r.thucNhan))], [v.tenIn, () => v.inPhieu([e])]]
      if (x.can && !v.khoa) a.push(['Xác nhận số này đúng', () => v.xacNhan([x])])
      const sua: Muc['acts'] = v.khoa ? [] : [['Sửa thông tin và công', roi(() => v.sua(e.ma))]]
      if (man === 'phieu') return [gui, ...chep, ['Đánh dấu gửi tất cả', () => v.danhDauGui(v.hang.map((h) => h.e.ma), true)], [v.tenIn + ' cho tất cả', () => v.inPhieu(v.hang.map((h) => h.e))], ...sua]
      return [...a, ...sua, ...chep, gui]
    }
    const nguoi = (g: string, x: HangLuong): Muc => {
      const gui = !!v.ky?.gui[x.e.ma], P = man === 'phieu'
      return { id: x.e.ma, g, ten: x.e.ten, phu: x.e.phong || x.e.ma, nguoi: true, chu: chuDau(x.e.ten), tag: P ? (gui ? 'Đã gửi' : 'Chưa gửi') : x.can ? 'Cần xem' : vnd(x.r.thucNhan), tc: P ? (gui ? 'b1' : '') : x.can ? 'w1' : '', det: chiTiet(x),
        acts: man === 'goc' ? [['Xem cách tính', () => toi('luong', x.e.ma)], ...viecNV(x)] : viecNV(x) }
    }
    const loc = (h: HangLuong[]) => h.filter((x) => hop(x.e.ten, x.e.phong, x.e.ma)).slice(0, 300)
    if (man === 'luong' || man === 'phieu') return loc(v.hang).map((x) => nguoi(man === 'phieu' ? `Phiếu tháng ${kyChu}` : `Tháng ${kyChu}`, x))
    if (man === 'loi') return loc(v.hang.filter((x) => x.cb.length)).map((x) => ({ ...nguoi('Dòng bất thường', x), tag: x.can ? 'Cần xem' : 'Đã xác nhận', tc: x.can ? 'w1' : 'b1' }))
    if (man === 'qd') return mocQD(v.kyTinh, v.cty).filter((r) => hop(r.ten, r.phu)).map((r) => {
      const hien = r.moc.filter(([t]) => { const m = t.match(/1\/(\d+)\/(\d+)/); return !m || `${m[2]}-${m[1]!.padStart(2, '0')}` <= v.kyTinh }).at(-1) ?? r.moc[0]!
      return { id: r.ten, g: `Đang áp dụng cho kỳ ${kyChu}`, ten: r.ten, ic: 'qd', c: '#5a6070', acts: [['Sao chép mức đang dùng', () => v.chep(vnd(hien[1]), 'Đã sao chép ' + vnd(hien[1]))]],
        det: () => <><div><h3>{r.ten}</h3><span>{r.phu}</span></div><div className="big num">{vnd(hien[1])} đ</div><Dl d={r.moc.map((m) => [m[0] + (m === hien ? ', đang dùng' : ''), vnd(m[1]) + ' đ'])} /><small>Hãy đối chiếu với văn bản gốc trước lần chốt lương đầu tiên.</small></> }
    })
    if (man === 'mau') return MAU_CAU(kyChu).filter((m) => hop(...m)).map(([ten, t]) => ({ id: ten, g: 'Mẫu câu', ten, ic: 'mau', c: '#8a4b6e', det: () => <><h3>{ten}</h3><p>{t}</p></>, acts: [['Sao chép mẫu', () => v.chep(t, 'Đã sao chép mẫu')]] }))
    const o: Muc[] = [], c = docLenh(q)
    if (c) {
      const g = c.net ? tuNet(c.so, c.pt, v.kyTinh, v.cty) : c.so, r = tuGross(g, c.pt, v.kyTinh, v.cty), kq = c.net ? g : r.thucNhan
      o.push({ id: 'tinh', g: 'Máy tính', ten: 'Kết quả', tinh: {
        trai: c.net ? [vnd(c.so), 'Net mong muốn'] : [vnd(g), 'Gross'], phai: c.net ? [vnd(g), 'Gross cần trả'] : [vnd(r.thucNhan), 'Net thực nhận'],
        ghi: `Bảo hiểm ${vnd(r.bh)}, thuế ${vnd(r.thue)}, ${c.pt} người phụ thuộc. Công ty chi ${vnd(r.chiPhi)}. Mức của kỳ ${kyChu}.` },
        acts: [['Sao chép kết quả', () => v.chep(vnd(kq), 'Đã sao chép ' + vnd(kq))], ['Đổi chiều tính', () => go(vnd(kq) + (c.net ? '' : ' net') + (c.pt ? ` ${c.pt}pt` : ''))], ['Thêm một người phụ thuộc', () => go(vnd(c.so) + (c.net ? ' net' : '') + ` ${c.pt + 1}pt`)]] })
    }
    for (const [id, ten, phu, phim, mau] of LENH) {
      const t = id === 'luong' ? `Bảng lương tháng ${kyChu}` : ten, p = id === 'luong' ? `${v.hang.length} nhân viên` : phu
      if (!hop(t, p) || (!v.ky && ['luong', 'loi', 'phieu', 'xuat', 'them'].includes(id))) continue
      o.push({ id, g: k ? 'Lệnh' : 'Gợi ý', ten: t, phu: p, ic: id, c: mau, phim, tag: id === 'loi' ? (n ? n + ' dòng' : 'Đã xong') : '', tc: id === 'loi' && n ? 'w1' : '', acts: [['Mở', () => chay(id)]] })
    }
    if (k && !c) for (const x of loc(v.hang)) o.push(nguoi('Nhân viên', x))
    return o
  }, [man, q, v, dong])

  const ix = Math.min(i, Math.max(0, ITS.length - 1)), x = ITS[ix], hai = man !== 'goc' && ITS.length > 0, chi = hai && det && nho

  useEffect(() => {
    dlg.current?.showModal()
    if (mo.ma) setI(Math.max(0, ITS.findIndex((y) => y.id === mo.ma)))
    else if (mo.man === 'loi') setI(Math.max(0, ITS.findIndex((y) => y.tc === 'w1')))
    ;(cham() && !(mo.man === 'goc') ? win.current : inp.current)?.focus({ preventScroll: true })
  }, [])

  useLayoutEffect(() => {
    const p = pill.current, L = list.current, el = L?.querySelector<HTMLElement>(`[data-i="${ix}"]`)
    if (!p || !L) return
    if (!el) { p.style.height = '0'; return }
    p.style.transform = `translateY(${el.offsetTop}px)`; p.style.height = el.offsetHeight + 'px'
    if (ix === 0) L.scrollTop = 0
    else if (el.offsetTop < L.scrollTop) L.scrollTop = el.offsetTop - 8
    else if (el.offsetTop + el.offsetHeight > L.scrollTop + L.clientHeight) L.scrollTop = el.offsetTop + el.offsetHeight - L.clientHeight + 8
  }, [ix, ITS, nho, chi])
  useEffect(() => { if (dt.current) dt.current.scrollTop = 0 }, [x?.id, man])

  const run = (k: number) => { setAct(false); x?.acts[k]?.[1]() }
  const lui = () => {
    if (act) setAct(false)
    else if (chi) setDet(false)
    else if (man !== 'goc') toi('goc')
    else if (q) { setQ(''); setI(0) }
    else dong()
  }
  const phim = (e: React.KeyboardEvent) => {
    if (e.nativeEvent.isComposing) return
    const k = e.key, m = act ? (x?.acts.length ?? 0) : ITS.length
    if (k === 'ArrowDown' || k === 'ArrowUp') { e.preventDefault(); if (!m) return; const d = k === 'ArrowDown' ? 1 : -1; if (act) setAi((ai + d + m) % m); else setI((ix + d + m) % m) }
    else if (k === 'Enter' && (e.target === inp.current || act)) { e.preventDefault(); run(act ? ai : 0) }
    else if (k === 'Backspace' && !q && man !== 'goc' && e.target === inp.current) { e.preventDefault(); lui() }
    else if ((e.metaKey || e.ctrlKey) && k.toLowerCase() === 'k') { e.preventDefault(); e.stopPropagation(); if (x) { setAct(!act); setAi(0) } }
  }
  const bam = (k: number) => {
    const cu = k === ix
    setI(k)
    if (man !== 'goc') { if (nho) setDet(true); return }
    const y = ITS[k]
    if (y && !y.tinh) { setAct(false); y.acts[0]?.[1]() } else if (cu) setAct(false)
  }
  let g = ''
  const goi = man === 'goc' && nho ? 'Tên, việc hoặc 30tr 1pt' : GOI_Y[man]

  return (
    <dialog ref={dlg} className="lenh" aria-label="Bảng lệnh" onCancel={(e) => { e.preventDefault(); lui() }} onClick={(e) => { if (e.target === dlg.current) dong() }}>
      <div ref={win} className={'win' + (hai ? ' two' : '') + (chi ? ' dt' : '')} tabIndex={-1} onKeyDown={phim}>
        <div className="find">
          <button type="button" className="back" aria-label={man === 'goc' ? 'Đóng' : 'Quay lại'} onClick={() => { if (man === 'goc') dong(); else lui() }}><Net k={man === 'goc' ? 'dong' : 'lui'} /></button>
          <input ref={inp} id="tim" type="text" value={q} placeholder={goi} aria-label={goi} role="combobox" aria-expanded="true" aria-controls="ds" aria-activedescendant={x ? 'm' + ix : undefined} autoComplete="off" autoCapitalize="off" spellCheck={false} enterKeyHint="go"
            onChange={(e) => { setQ(e.target.value); setI(0); setAct(false); setDet(false) }} />
        </div>
        <div className={'mid' + (hai ? ' two' : '')}>
          <div ref={list} id="ds" className="list" role="listbox" aria-label="Kết quả">
            <div ref={pill} className="pill" />
            {ITS.map((y, k) => {
              const dau = y.g !== g ? (g = y.g) : ''
              return <div key={y.id} role="presentation">
                {dau && <div className="grp">{dau}</div>}
                <div id={'m' + k} data-i={k} className={'it' + (y.nguoi ? ' p' : '')} role="option" aria-selected={k === ix} onClick={() => bam(k)} onDoubleClick={() => { if (man !== 'goc' && !nho) run(0) }}
                  onPointerMove={(e) => { if (man === 'goc' && k !== ix && !act && (e.movementX || e.movementY)) setI(k) }}>
                  {y.tinh ? <div className="calc"><div><b className="num">{y.tinh.trai[0]}</b><span>{y.tinh.trai[1]}</span></div><Net k="sang" co={26} /><div><b className="num">{y.tinh.phai[0]}</b><span>{y.tinh.phai[1]}</span></div><p>{y.tinh.ghi}</p></div> : <>
                    <span className="ic" style={{ '--c': y.c } as React.CSSProperties}>{y.ic ? <Net k={y.ic} co={17} /> : y.chu}</span>
                    <span className="n">{y.ten}{y.phu && <span>{y.phu}</span>}</span><span className={'t ' + (y.tc ?? '')}>{y.tag}</span>{y.phim && <kbd>{y.phim}</kbd>}</>}
                </div>
              </div>
            })}
            {!ITS.length && <p className="rong0">{q ? `Không thấy “${q}”. Thử tên nhân viên hoặc một mức lương như 25tr.` : man === 'loi' ? 'Không có dòng nào bất thường. Bạn có thể chốt bảng lương.' : 'Chưa có nhân viên nào trong kỳ này.'}</p>}
          </div>
          {hai && <div ref={dt} className="det" key={x?.id}>{x?.det?.()}</div>}
        </div>
        <div className="bar">
          <output>{man === 'goc' ? 'C&B Tool' : LENH.find((l) => l[0] === man)?.[1]}</output>
          {x && <><button type="button" id="go" onClick={() => run(0)}>{x.acts[0]?.[0]} <kbd>↵</kbd></button><button type="button" id="more" aria-expanded={act} onClick={() => { setAct(!act); setAi(0) }}>Thao tác <kbd>{/Mac|iPhone|iPad/.test(navigator.userAgent) ? '⌘ K' : 'Ctrl K'}</kbd></button></>}
        </div>
        {act && x && <div className="acts" role="listbox" aria-label="Thao tác">{x.acts.map((a, k) => <button type="button" key={a[0]} role="option" aria-selected={k === ai} onClick={() => run(k)}>{a[0]}</button>)}</div>}
      </div>
    </dialog>
  )
}
