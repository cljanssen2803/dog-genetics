import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

// Relative base so the built app works wherever it is hosted, including a
// GitHub Pages project subfolder.
export default defineConfig({
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon-180.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'icon.svg'],
      manifest: {
        name: 'Dog Genetics — Breeding Simulator',
        short_name: 'Dog Genetics',
        description:
          'A selective dog-breeding sandbox built on real canine genetics. Design a breed, then create it across generations.',
        theme_color: '#fffaf0',
        background_color: '#fffaf0',
        display: 'standalone',
        orientation: 'portrait',
        start_url: './',
        scope: './',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          // Android crops a maskable icon to a circle or a squircle and keeps
          // only the middle of it, so this one is the same picture shrunk
          // inside a wider field of the background colour. Pointed at the
          // ordinary icon it used to lose the dog's nose and feet.
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // The whole game is local, so cache everything for full offline play.
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        cleanupOutdatedCaches: true,
      },
    }),
  ],
});
