/**
 * Nơi lưu dữ liệu. Có hai nơi:
 *  - 'claude': khi ứng dụng mở trên claude.ai, dữ liệu nằm trong vùng riêng của tài khoản và tự đồng bộ giữa các máy.
 *  - 'may': khi tự chạy ở chỗ khác, dữ liệu chỉ nằm trong trình duyệt của máy này.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { CONG_TY, type CongTy, type Ky, type NV } from './loi/tinh'

type Doc = Record<string, unknown>
interface Snap { id: string; data(): Doc | undefined }
interface QSnap { docs: Snap[]; metadata: { fromCache: boolean } }
interface Ref { set(d: Doc): Promise<void>; update(d: Doc): Promise<void>; delete(): Promise<void> }
interface DB { collection(p: string): { doc(id: string): Ref; onSnapshot(n: (s: QSnap) => void, e: (x: { code: string }) => void): () => void } }
interface Claude { use(n: 'db'): Promise<DB | null>; use(n: 'user'): Promise<{ id(): Promise<string | null> } | null>; use(n: 'downloads'): Promise<{ save(f: { filename: string; data: Blob }): Promise<unknown> } | null> }
export const claude = (globalThis as { claude?: Partial<Claude> }).claude?.use ? (globalThis as unknown as { claude: Claude }).claude : null

interface Kho {
  noi: 'claude' | 'may'
  nghe(cb: (d: Record<string, Doc>, chac: boolean) => void, loi: () => void): () => void
  ghi(id: string, d: Doc): Promise<void>
  va(id: string, d: Doc): Promise<void>
  xoa(id: string): Promise<void>
}

const TIEN_TO = 'cb-tool:'
const gop = (a: Doc, b: Doc): Doc => {
  const o = { ...a }
  for (const [k, v] of Object.entries(b)) {
    const cu = o[k]
    o[k] = v && cu && typeof v === 'object' && typeof cu === 'object' && !Array.isArray(v) && !Array.isArray(cu) ? gop(cu as Doc, v as Doc) : v
  }
  return o
}

function khoMay(): Kho {
  const doc = () => {
    const o: Record<string, Doc> = {}
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)!
      if (k.startsWith(TIEN_TO)) try { o[k.slice(TIEN_TO.length)] = JSON.parse(localStorage.getItem(k)!) } catch { /* bỏ qua mục hỏng */ }
    }
    return o
  }
  let goi: () => void = () => {}
  const ghi = async (id: string, d: Doc) => { localStorage.setItem(TIEN_TO + id, JSON.stringify(d)); goi() }
  return {
    noi: 'may',
    nghe(cb, loi) {
      goi = () => { try { cb(doc(), true) } catch { loi() } }
      const f = (e: StorageEvent) => { if (!e.key || e.key.startsWith(TIEN_TO)) goi() }
      addEventListener('storage', f)
      goi()
      return () => removeEventListener('storage', f)
    },
    ghi,
    va: (id, d) => ghi(id, gop(doc()[id] ?? {}, d)),
    async xoa(id) { localStorage.removeItem(TIEN_TO + id); goi() },
  }
}

async function moKho(): Promise<Kho> {
  if (claude) {
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')])
    const id = await user?.id()
    if (db && id) {
      const col = db.collection('data/users/' + id)
      return {
        noi: 'claude',
        nghe: (cb, loi) => col.onSnapshot((s) => cb(Object.fromEntries(s.docs.map((d) => [d.id, d.data() ?? {}])), !s.metadata.fromCache), loi),
        ghi: (i, d) => col.doc(i).set(d), va: (i, d) => col.doc(i).update(d), xoa: (i) => col.doc(i).delete(),
      }
    }
  }
  return khoMay()
}

/* ---- đổi giữa dạng dùng trong ứng dụng và dạng lưu ---- */
const goiNV = (e: NV) => [e.ma, e.ten, e.phong, e.loai, e.luong, e.luongBH, e.cong, e.chiu, e.mien, e.tru, e.pt]
const so = (x: unknown) => (typeof x === 'number' && Number.isFinite(x) ? x : 0)
const chu = (x: unknown) => (typeof x === 'string' ? x : '')
const moNV = (a: unknown): NV | null => {
  if (!Array.isArray(a) || !chu(a[0])) return null
  return { ma: chu(a[0]), ten: chu(a[1]), phong: chu(a[2]), loai: a[3] === 'tv' || a[3] === 'ck' ? a[3] : 'ct', luong: so(a[4]), luongBH: typeof a[5] === 'number' ? a[5] : null, cong: so(a[6]), chiu: so(a[7]), mien: so(a[8]), tru: so(a[9]), pt: so(a[10]) }
}
export const goiKy = (k: Ky): Doc => ({ ...k, nv: k.nv.map(goiNV) })
export function moKy(d: Doc | undefined): Ky | null {
  if (!d || !/^\d{4}-(0[1-9]|1[0-2])$/.test(chu(d.ky)) || !Array.isArray(d.nv)) return null
  const bang = (x: unknown) => (x && typeof x === 'object' ? (x as Record<string, never>) : {})
  return { ky: chu(d.ky), chuan: so(d.chuan) || 1, nv: d.nv.map(moNV).filter((x) => x != null), xong: bang(d.xong), gui: bang(d.gui), chot: chu(d.chot) || null, cty: d.cty && typeof d.cty === 'object' ? moCty(d.cty as Doc) : null }
}
export const moCty = (d: Doc | undefined): CongTy => ({
  ten: chu(d?.ten), vung: ([1, 2, 3, 4] as const).find((v) => v === d?.vung) ?? CONG_TY.vung,
  nghiT7: typeof d?.nghiT7 === 'boolean' ? d.nghiT7 : CONG_TY.nghiT7, kpcd: typeof d?.kpcd === 'boolean' ? d.kpcd : CONG_TY.kpcd,
})

/** Giới hạn của mỗi mục lưu trên claude.ai là 256 KB. */
const TOI_DA = 250_000

export type TinhTrang = 'cho' | 'san' | 'cham' | 'loi'

export function useDuLieu(bao: (s: string) => void) {
  const [tt, setTt] = useState<TinhTrang>('cho'), [docs, setDocs] = useState<Record<string, Doc>>({}), [noi, setNoi] = useState<Kho['noi'] | null>(null)
  const kho = useRef<Kho | null>(null), hang = useRef<Record<string, Promise<unknown>>>({}), san = useRef(false)

  useEffect(() => {
    let bo = () => {}, song = true
    const dem = setTimeout(() => setTt((x) => (x === 'cho' ? 'cham' : x)), 10_000)
    moKho().then((k) => {
      if (!song) return
      kho.current = k
      setNoi(k.noi)
      bo = k.nghe((d, chac) => {
        setDocs(d)
        // Bản trong bộ nhớ đệm có thể cũ hơn bản máy khác vừa lưu: chỉ cho sửa khi kho đã xác nhận.
        if (chac) { clearTimeout(dem); san.current = true; setTt('san') }
      }, () => { clearTimeout(dem); san.current = false; setTt('loi') })
    }).catch(() => setTt('loi'))
    return () => { song = false; clearTimeout(dem); bo() }
  }, [])

  const lam = useCallback(async (id: string, f: (k: Kho) => Promise<void>): Promise<boolean> => {
    if (!kho.current || !san.current) { bao('Chưa kết nối được nơi lưu dữ liệu, thử lại sau ít giây'); return false }
    const k = kho.current, p = (hang.current[id] ?? Promise.resolve()).catch(() => {}).then(() => f(k))
    hang.current[id] = p
    try { await p; return true } catch { bao('Chưa lưu được thay đổi. Kiểm tra mạng rồi thử lại'); return false }
  }, [bao])

  const ghi = useCallback((id: string, d: Doc) => {
    if (new Blob([JSON.stringify(d)]).size > TOI_DA) { bao('Danh sách quá dài, mỗi kỳ chứa được khoảng 2.000 nhân viên'); return Promise.resolve(false) }
    return lam(id, (k) => k.ghi(id, d))
  }, [lam, bao])

  return useMemo(() => {
    const ky = Object.entries(docs).filter(([i]) => i.startsWith('ky-')).map(([, d]) => moKy(d)).filter((x) => x != null).sort((a, b) => (a.ky < b.ky ? 1 : -1))
    return {
      tt, noi, docs, ky, cty: moCty(docs.cty), ghi,
      va: (id: string, d: Doc) => lam(id, (k) => k.va(id, d)),
      xoa: (id: string) => lam(id, (k) => k.xoa(id)),
    }
  }, [tt, noi, docs, ghi, lam])
}
export type DuLieu = ReturnType<typeof useDuLieu>

/** Lưu file về máy. Trả về lời báo cho người dùng, hoặc null nếu họ tự bấm hủy. */
export async function luuFile(data: Blob, filename: string): Promise<string | null> {
  if (claude) {
    const d = await claude.use('downloads')
    if (!d) return 'Không tải được file ở đây. Mở trang bằng tài khoản của bạn trên trình duyệt'
    try { await d.save({ filename, data }); return 'Đã tải ' + filename } catch (e) {
      const c = (e as { code?: string }).code
      if (c === 'declined') return null
      return c === 'rate_limited' ? 'Đang có một file chờ tải, thử lại sau ít giây' : 'Không tải được file. Thử mở trang trên trình duyệt máy tính'
    }
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(data)
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 30_000)
  return 'Đã tải ' + filename
}
