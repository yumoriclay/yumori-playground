import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

const BUILD = String(Date.now());

export default defineConfig({
  base: './',
  define: { __BUILD__: JSON.stringify(BUILD) },
  plugins: [
    react(),
    {
      // lets an old copy on a phone find out that a newer one is online
      name: 'build-version',
      transformIndexHtml: () => [{ tag: 'meta', attrs: { name: 'build', content: BUILD }, injectTo: 'head' as const }],
      generateBundle() { this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ v: BUILD }) }); },
    },
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false,
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        id: './',
        name: "Yumori Playground — Yumori's Little World",
        short_name: 'Yumori',
        description: 'A Tiny Place for Little Moments of Joy. Mini games, rewards and gentle messages from Yumori by YUMORI CLAY.',
        lang: 'en',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'portrait',
        theme_color: '#f6e9ff',
        background_color: '#fff8ef',
        categories: ['games', 'kids', 'entertainment'],
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,webmanifest,mp3}'],
        // only chat apps read this one
        globIgnores: ['og-card.jpg'],
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
        // a new version takes over right away instead of waiting for every tab to close
        skipWaiting: true,
        clientsClaim: true,
      },
    }),
  ],
});
