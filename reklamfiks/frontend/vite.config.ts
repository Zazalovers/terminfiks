import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Own ports, so TerminFiks (5173/5080) can run at the same time.
  server: {
    port: 5174,
    strictPort: true,
    proxy: { '/api': 'http://localhost:5081' },
  },
  test: { environment: 'node', include: ['src/**/*.test.ts'] },
})
