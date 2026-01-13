import { defineConfig } from 'vite';

// Vite 配置文件
export default defineConfig({
  base: '/wuziqi/',
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: true,
  },
});
