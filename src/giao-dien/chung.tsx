import { useEffect, useRef, useState, type ReactNode } from 'react'
import { docSo } from '../loi/excel'
import { vnd } from '../loi/tinh'

const NET: Record<string, string> = {
  luong: 'M4 5h16v14H4zM4 10h16M10 10v9', loi: 'M12 4l9 16H3zM12 10v4M12 17v.1', gross: 'M6 3h12v18H6zM9 7h6M9 12h.1M15 12h.1M9 16h.1M15 16h.1',
  nhap: 'M12 16V4M7 9l5-5 5 5M4 16v4h16v-4', xuat: 'M12 4v12M7 11l5 5 5-5M4 16v4h16v-4', phieu: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6', qd: 'M5 4h11l3 3v13H5zM9 10h6M9 14h6', mau: 'M4 5h16v11H10l-5 4v-4H4z',
  them: 'M12 5v14M5 12h14', ky: 'M4 6h16v14H4zM4 11h16M8 3v5M16 3v5', caidat: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4', tim: 'M11 5a6 6 0 100 12 6 6 0 000-12M16 16l4 4', dong: 'M6 6l12 12M18 6L6 18', lui: 'M15 5l-7 7 7 7', menu: 'M4 8h16M4 16h16', sang: 'M4 12h15M13 6l6 6-6 6',
}
export const Net = ({ k, co = 18 }: { k: string; co?: number }) => (
  <svg width={co} height={co} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={NET[k]} /></svg>
)

export const it = () => matchMedia('(prefers-reduced-motion: reduce)').matches
export const cham = () => matchMedia('(pointer:coarse)').matches
export function useMedia(q: string) {
  const [v, setV] = useState(() => matchMedia(q).matches)
  useEffect(() => { const m = matchMedia(q), f = () => setV(m.matches); f(); m.addEventListener('change', f); return () => m.removeEventListener('change', f) }, [q])
  return v
}

/** Con số chạy dần tới giá trị mới. */
export function So({ v, duoi = ' đ' }: { v: number; duoi?: string }) {
  const [x, setX] = useState(v), tu = useRef(v)
  useEffect(() => {
    const a = tu.current
    if (a === v || it()) { tu.current = v; setX(v); return }
    let r = 0
    const t0 = performance.now(), f = (t: number) => {
      const p = Math.min(1, Math.max(0, (t - t0) / 700)), y = p === 1 ? v : a + (v - a) * (1 - (1 - p) ** 4)
      tu.current = y; setX(y)
      if (p < 1) r = requestAnimationFrame(f)
    }
    r = requestAnimationFrame(f)
    return () => cancelAnimationFrame(r)
  }, [v])
  return <span className="num">{vnd(x)}{duoi}</span>
}

/** Hộp thoại có tiêu đề. Trên điện thoại mở gần kín màn hình. */
export function Hop({ ten, dong, children, chan, rong }: { ten: string; dong: () => void; children: ReactNode; chan?: ReactNode; rong?: boolean }) {
  const d = useRef<HTMLDialogElement>(null)
  useEffect(() => { d.current?.showModal(); d.current?.querySelector<HTMLElement>('.hop')?.focus({ preventScroll: true }) }, [])
  return (
    <dialog ref={d} className={'form' + (rong ? ' rong' : '')} aria-label={ten} onCancel={(e) => { e.preventDefault(); dong() }} onClick={(e) => { if (e.target === d.current) dong() }}>
      <div className="hop" tabIndex={-1}>
        <header><h2>{ten}</h2><button type="button" className="back" onClick={dong} aria-label="Đóng"><Net k="dong" /></button></header>
        <div className="than">{children}</div>
        {chan && <footer className="chan">{chan}</footer>}
      </div>
    </dialog>
  )
}

export const O = ({ ten, gc, loi, children, ca }: { ten: string; gc?: string; loi?: string; children: ReactNode; ca?: boolean }) => (
  <label className={'o' + (ca ? ' ca' : '')}><span>{ten}</span>{children}{loi ? <small className="do">{loi}</small> : gc ? <small>{gc}</small> : null}</label>
)

/** Ô nhập số: gõ tự do, rời ô thì hiện lại cho dễ đọc. */
export function OSo({ v, dat, le, trong, ...p }: { v: number | null; dat: (n: number | null) => void; le?: boolean; trong?: string; id: string; disabled?: boolean }) {
  const hien = (n: number | null) => (n == null ? '' : le ? n.toLocaleString('vi-VN', { maximumFractionDigits: 2, useGrouping: false }) : vnd(n))
  const [t, setT] = useState<string | null>(null)
  return <input {...p} type="text" inputMode={le ? 'decimal' : 'numeric'} autoComplete="off" placeholder={trong} value={t ?? hien(v)}
    onFocus={(e) => { setT(hien(v)); const x = e.currentTarget; requestAnimationFrame(() => x.select()) }} onBlur={() => setT(null)}
    onChange={(e) => { setT(e.target.value); const n = docSo(e.target.value); dat(n != null && Number.isNaN(n) ? null : n) }} />
}

/** Cột sáng phía sau phần đầu trang. */
export function CotSang() {
  const c = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const cv = c.current!, cx = cv.getContext('2d')
    if (!cx) return
    const lang = matchMedia('(prefers-reduced-motion: reduce)')
    let W = 0, H = 0, mx = -1, sm = 0.5, raf = 0, thay = true
    const ve = (t: number) => {
      cx.clearRect(0, 0, W, H)
      const n = Math.max(16, Math.round(W / 34)), w = W / n, s = t / 1000
      if (mx >= 0) sm += (mx - sm) * 0.06
      const vao = lang.matches ? 1 : 1 - (1 - Math.min(1, t / 1600)) ** 3
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5) / n, ria = Math.abs(u - 0.5) * 2, song = 0.5 + 0.5 * Math.sin(i * 1.7 + s * 0.7) * Math.cos(i * 0.53 - s * 0.45)
        const gan = mx < 0 ? 0 : Math.exp(-(((u - sm) * 7) ** 2)), h = H * (0.05 + ria ** 1.5 * 0.6 + song * (0.07 + ria * 0.16) + gan * 0.08) * vao, y = H - h, a = 0.2 + ria * 0.44 + gan * 0.34
        const g = cx.createLinearGradient(0, y, 0, H)
        g.addColorStop(0, `rgba(214,228,255,${a})`); g.addColorStop(0.04, `rgba(98,146,255,${a * 0.85})`); g.addColorStop(0.5, `rgba(28,74,214,${a * 0.55})`); g.addColorStop(1, 'rgba(8,9,11,0)')
        cx.fillStyle = g; cx.beginPath(); cx.roundRect(i * w + 2, y, w - 4, h, [6, 6, 0, 0]); cx.fill()
      }
    }
    const co = () => { const d = Math.min(devicePixelRatio || 1, 1.5); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * d; cv.height = H * d; cx.setTransform(d, 0, 0, d, 0, 0); ve(lang.matches ? 4000 : performance.now()) }
    const vong = (t: number) => { raf = requestAnimationFrame(vong); if (thay && !lang.matches && !document.hidden) ve(t) }
    const ro = new ResizeObserver(co), io = new IntersectionObserver((e) => { thay = e[0]!.isIntersecting }), di = (e: PointerEvent) => { mx = e.clientX / innerWidth }
    ro.observe(cv); io.observe(cv); addEventListener('pointermove', di); raf = requestAnimationFrame(vong)
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); removeEventListener('pointermove', di) }
  }, [])
  return <canvas ref={c} aria-hidden="true" />
}
