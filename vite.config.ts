import { defineConfig } from 'vite';

export default defineConfig({
  server: { hmr: false, port: Number(process.env.PORT ?? 5317), strictPort: true },
  build: { target: 'esnext', chunkSizeWarningLimit: 2000 },
});
