import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    // Build the SPA into Vercel's public directory. Existing public assets are
    // preserved because AI Studio also stores runtime images there.
    publicDir: false as const,
    build: {
      outDir: path.resolve(__dirname, 'public'),
      emptyOutDir: false,
    },
    plugins: [
      react(),
      tailwindcss(),
      // Vercel serves static files from public/. Keep source assets available
      // at their existing root-relative /src/assets/... URLs after the build.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const publicDir = path.resolve(__dirname, 'public');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const publicAssets = path.resolve(publicDir, 'src/assets');
          if (fs.existsSync(publicDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, publicAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
