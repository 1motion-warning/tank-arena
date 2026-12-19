import { defineConfig } from 'vite';

export default defineConfig({
  // GitHub Pages 子路径 / itch.io 下用相对路径，否则资源 404
  base: './',
  build: { outDir: 'dist', assetsDir: 'assets' },
});
