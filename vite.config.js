import { defineConfig } from 'vite';

export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/smartboard3d/' : '/',
  build: {
    chunkSizeWarningLimit: 1000,
  },
}));