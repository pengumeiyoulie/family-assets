import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,
    host: true,
    proxy: {
      '/api/fund': {
        target: 'https://api.fund.eastmoney.com',
        changeOrigin: true,
        rewrite: (p) => p.replace('/api/fund', ''),
        headers: {
          'Referer': 'https://fundf10.eastmoney.com/',
        },
      },
      '/api/forex': {
        target: 'https://api.frankfurter.app',
        changeOrigin: true,
        rewrite: (p) => p.replace('/api/forex', ''),
      },
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
    },
  },
})
