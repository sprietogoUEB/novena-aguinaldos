import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  build: { target: 'chrome64', cssTarget: 'chrome64' },
})
