import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import os from 'node:os'
import path from 'path'
import { fileURLToPath } from 'node:url'

const rootDir = fileURLToPath(new URL('.', import.meta.url))
const cacheDir = process.env.LOCALAPPDATA
  ? path.resolve(process.env.LOCALAPPDATA, 'argentum-frontend-vite-cache')
  : path.resolve(os.tmpdir(), 'argentum-frontend-vite-cache')

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), '')

  if (command === 'serve') {
    const apiUrl = (process.env.VITE_API_URL || env.VITE_API_URL || '').trim()
    if (apiUrl) {
      const isRelative = apiUrl.startsWith('/')
      const isLocalhost = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/.*)?$/i.test(apiUrl)
      if (!isRelative && !isLocalhost) {
        throw new Error('En tu PC el front usa solo el backend local: sacá VITE_API_URL del .env del front.')
      }
    }
  }
  const turnstileSiteKey =
    process.env.TURNSTILE_SITE_KEY ||
    process.env.VITE_TURNSTILE_SITE_KEY ||
    env.TURNSTILE_SITE_KEY ||
    env.VITE_TURNSTILE_SITE_KEY ||
    ''

  return {
    cacheDir,
    envPrefix: ['VITE_', 'TURNSTILE_'],
    define: {
      'import.meta.env.TURNSTILE_SITE_KEY': JSON.stringify(turnstileSiteKey),
      'import.meta.env.VITE_TURNSTILE_SITE_KEY': JSON.stringify(turnstileSiteKey),
    },
  plugins: [
    react(),
  ],
  optimizeDeps: {
    entries: ['src/main.tsx'],
  },
  resolve: {
    alias: {
      '@': path.resolve(rootDir, './src'),
      '@catalogo': path.resolve(rootDir, './src/lib/constants/catalogo_suscripciones.json'),
    },
  },
  server: {
    headers: {
      // Evita el warning de Cross-Origin-Opener-Policy del popup de Google Identity Services en dev
      'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
    },
    fs: {
      allow: [rootDir],
    },
    watch: {
      usePolling: true,
      interval: 1000,
    },
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
        // Necesario para que las cookies seteadas por el backend (127.0.0.1:8000)
        // sean aceptadas por el browser como cookies de localhost:5173
        cookieDomainRewrite: 'localhost',
        // Reescribe el path de refresh_token (/auth) para que coincida con el prefijo /api en desarrollo
        cookiePathRewrite: { '/auth': '/api/auth' },
        // Previene que el proxy reescriba Secure en cookies cuando corre en HTTP
        secure: false,
        timeout: 60000,
      },
      '/media': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
        cookieDomainRewrite: 'localhost',
        secure: false,
      },
    },
  },
  build: {
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('react') || id.includes('react-dom') || id.includes('react-router-dom')) {
              return 'vendor-react';
            }
            if (id.includes('recharts')) {
              return 'vendor-charts';
            }
            if (id.includes('@radix-ui/react-dialog') ||
                id.includes('@radix-ui/react-dropdown-menu') ||
                id.includes('@radix-ui/react-slot') ||
                id.includes('@radix-ui/react-toast')) {
              return 'vendor-radix';
            }
          }
        },
      },
    },
  },
}
})