import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { resolve } from 'node:path'

// https://vite.dev/config/
export default defineConfig({
  base: '/paylite-lightweight-payroll/',
  plugins: [react()],
  build: {
    rolldownOptions: {
      input: {
        app: resolve(process.cwd(), 'index.html'),
        flow: resolve(process.cwd(), 'flow.html'),
      },
    },
  },
})
