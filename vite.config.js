import { defineConfig } from 'vite';

// Relatieve paden, zodat de site ook in een submap werkt.
export default defineConfig({ base: './', build: { target: 'es2022', chunkSizeWarningLimit: 800 } });
