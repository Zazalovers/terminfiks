import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Own ports, so TerminFiks (5173/5080) can run at the same time.
  server: {
    port: 5174,
    strictPort: true,
    // The API must see who is really asked for: without a password it only answers to localhost.
    proxy: { '/api': { target: 'http://localhost:5081', changeOrigin: false } },
  },
  test: { environment: 'node', include: ['src/**/*.test.ts'] },
})
