import {phaserVisibility} from './scripts/phaser-visibility'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  base: './',
  plugins: [phaserVisibility(), react(), tailwindcss()],
  server: {port: 3000, allowedHosts: ['.preview.chatgpt.site']},
  preview: {port: 3000, allowedHosts: ['.preview.chatgpt.site']},
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 1600,
    rollupOptions: {
      output: { manualChunks: { phaser: ['phaser'] } }
    }
  }
})
