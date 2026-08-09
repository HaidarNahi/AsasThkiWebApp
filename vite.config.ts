import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // Relative base so the build can be dropped into any directory on the
  // target host (root domain, sub-path, or a preview folder) without a rebuild.
  base: './',
  build: {
    target: 'es2022',
    outDir: 'dist',
    assetsDir: 'assets',
    minify: 'terser',
    terserOptions: {
      compress: { drop_console: true, drop_debugger: true },
    },
    // three.js is by far the heaviest dependency; splitting it keeps the app
    // chunk small enough to parse before the intro sequence needs to run.
    rollupOptions: {
      output: {
        // Only the entry-side libraries are pinned. three/@react-three/
        // postprocessing are deliberately left unassigned so they stay inside
        // the dynamically-imported Scene chunk — naming them here creates a
        // static edge from the entry (via Vite's preload helper) and drags
        // ~200 kB of gzipped WebGL into the initial load.
        manualChunks(id: string) {
          if (!id.includes('node_modules')) return
          if (/node_modules\/(react|react-dom|scheduler)\//.test(id)) return 'react'
          if (id.includes('/gsap/') || id.includes('/lenis/')) return 'motion'
          return
        },
      },
    },
    chunkSizeWarningLimit: 1200,
  },
  server: { host: true, port: 5173 },
  preview: { host: true, port: 4173 },
})
