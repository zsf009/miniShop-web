import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // 后端本地跑在 8080，无 CORS 配置，开发期由 Vite 转发 /api 前缀的请求。
    // 前端代码只写相对路径（如 /api/users），不要出现 http://localhost:8080。
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
      },
    },
  },
})
