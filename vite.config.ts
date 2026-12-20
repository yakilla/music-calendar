import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import packageJson from './package.json' with { type: 'json' }

// Сайт лежит в подпапке с именем репозитория. Не менять после установки
// на телефон: записи привязаны к адресу.
const BASE = '/music-calendar/'

export default defineConfig({
  base: BASE,
  define: {
    __APP_VERSION__: JSON.stringify(packageJson.version),
    __BUILD_TIME__: JSON.stringify(new Date().toISOString()),
  },
  plugins: [
    react(),
    VitePWA({
      // Новая версия ждёт нажатия кнопки, сама страница не перезагружается
      registerType: 'prompt',
      // Регистрирует UpdatePrompt, второй раз не нужно
      injectRegister: false,
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png}'],
        // Иначе страница первого запуска не узнает о смене версии
        clientsClaim: true,
      },
      manifest: {
        id: BASE,
        name: 'Музыкальный календарь',
        short_name: 'Уроки',
        description: 'Личный календарь уроков скрипки и пианино',
        lang: 'ru',
        start_url: BASE,
        scope: BASE,
        display: 'standalone',
        background_color: '#faf7f2',
        theme_color: '#faf7f2',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
    }),
  ],
})
