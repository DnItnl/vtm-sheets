import { defineConfig } from 'vite'
import { svelte } from '@sveltejs/vite-plugin-svelte'
import { VitePWA } from 'vite-plugin-pwa'
import { sitePages } from './scripts/site'

export default defineConfig({
  base: './',
  build: {
    rollupOptions: { input: ['index.html', 'en/index.html'] },
  },
  plugins: [
    svelte(),
    sitePages(),
    VitePWA({
      // Each language has its own start URL but shares the same worker and archive.
      manifest: false,
      injectRegister: false,
      workbox: {
        globPatterns: ['**/*.{js,css,html,webp,png,woff2,svg,webmanifest}'],
        navigateFallback: undefined,
        ignoreURLParametersMatching: [/^utm_/, /^fbclid$/, /^gclid$/, /^yclid$/],
      },
    }),
  ],
})
