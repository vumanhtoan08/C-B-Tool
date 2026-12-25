import { createRoot } from 'react-dom/client'
import { App } from './App'
import './phong-cach.css'

createRoot(document.getElementById('goc')!).render(<App />)

// Chạy được cả khi mất mạng, và cài được lên màn hình chính. Trang trên claude.ai không cho dùng nên bỏ qua.
if (import.meta.env.PROD && import.meta.env.MODE !== 'trang' && 'serviceWorker' in navigator) void navigator.serviceWorker.register('./sw.js')
