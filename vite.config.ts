import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

/** Gộp mọi thứ vào một file index.html, dùng cho bản mở trên claude.ai (npm run build:trang). */
const motFile = (): Plugin => ({
  name: 'mot-file',
  enforce: 'post',
  generateBundle(_, b) {
    const html = b['index.html']
    if (html?.type !== 'asset') return
    let s = String(html.source).replace(/\s*<link rel="(manifest|icon|apple-touch-icon)"[^>]*>/g, '')
    let js = ''
    for (const [ten, f] of Object.entries(b)) {
      if (f.type === 'chunk') js += f.code.replace(/<\/script/gi, '<\\/script')
      else if (ten.endsWith('.css')) s = s.replace('</head>', () => `<style>${String(f.source)}</style></head>`)
      if (f !== html) delete b[ten]
    }
    s = s.replace(/\s*<script type="module"[^>]*><\/script>/, '').replace(/\s*<link rel="stylesheet"[^>]*>/, '').replace('</body>', () => `<script type="module">${js}</script></body>`)
    html.source = s
  },
})

export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [react(), ...(mode === 'trang' ? [motFile()] : [])],
  build: mode === 'trang' ? { outDir: 'dist-trang', assetsInlineLimit: 1e8, copyPublicDir: false, target: 'es2022' } : { target: 'es2022' },
}))
