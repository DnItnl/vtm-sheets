import { defineConfig } from 'vite'
import { svelte } from '@sveltejs/vite-plugin-svelte'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: './',
  plugins: [
    svelte(),
    VitePWA({
      workbox: {
        globPatterns: ['**/*.{js,css,html,webp,png,woff2,svg,webmanifest}'],
        navigateFallback: 'index.html',
      },
      manifest: {
        name: 'Vampire: The Masquerade — V20',
        lang: 'ru',
        short_name: 'Masquerade',
        display: 'standalone',
        background_color: '#0e0d10',
        theme_color: '#100e11',
        start_url: './',
        icons: [192, 512].map((size) => ({
          src: 'icon-' + size + '.png',
          sizes: size + 'x' + size,
          type: 'image/png',
        })),
      },
    }),
  ],
})
