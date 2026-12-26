import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { fileURLToPath, URL } from 'node:url';

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  assetsInclude: ['**/*.sog', '**/*.spz', '**/*.ply', '**/*.wasm'],
  optimizeDeps: {
    exclude: ['@sparkjsdev/spark'],
  },
  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: false,
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
    },
  },
  build: {
    target: 'es2022',
    sourcemap: false,
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('@sparkjsdev/spark')) return 'vendor-spark';
          if (id.includes('node_modules/three')) return 'vendor-three';
          if (id.includes('node_modules/vue')) return 'vendor-vue';
        },
      },
    },
  },
});
