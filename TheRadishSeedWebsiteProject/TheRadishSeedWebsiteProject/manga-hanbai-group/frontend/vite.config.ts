import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    // 忽略编辑器/写入工具的临时文件，避免文件监听器 EBUSY 崩溃
    watch: {
      ignored: [/\.tmpdir[\\/]/, /\.tmp$/],
    },
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
});
