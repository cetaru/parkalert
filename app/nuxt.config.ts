export default defineNuxtConfig({
  devtools: { enabled: true },
  ssr: false,

  modules: [
    '@pinia/nuxt',
    '@nuxtjs/tailwindcss',
  ],

  css: ['maplibre-gl/dist/maplibre-gl.css'],

  runtimeConfig: {
    public: {
      pocketbaseUrl: process.env.POCKETBASE_URL || 'http://127.0.0.1:8090',
      mapTilesUrl: process.env.MAP_TILES_URL || 'https://tiles.stadiamaps.com/styles/alidade_smooth.json',
    },
  },

  vite: {
    optimizeDeps: {
      include: ['maplibre-gl'],
    },
  },
})
