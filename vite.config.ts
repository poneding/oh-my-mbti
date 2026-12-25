import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const site = new URL(env.VITE_SITE_URL || 'http://localhost:5173').origin
  return {
    plugins: [react(), tailwindcss()],
    define: {
      __SITE_URL__: JSON.stringify(site),
      __API_ENABLED__: JSON.stringify(env.VITE_ENABLE_API === 'true'),
    },
    server: {
      proxy: env.DEV_API_ORIGIN ? { '/api': env.DEV_API_ORIGIN } : undefined,
    },
  }
})
