import { createApp } from 'vue'
import '@/style.css'
import App from '@/app/App.vue'
import router from '@/app/providers/router'
import store from '@/app/providers/store'
import type { Component } from 'vue'
import { authService, configureAuth } from '@mts241alikhlash/platform/auth'
import { VueQueryPlugin } from '@tanstack/vue-query'
import { queryClient } from '@mts241alikhlash/platform/reference-data'
import { i18n, initialLocale, setLocale } from '@/i18n'

configureAuth({
  appKey: 'CORRESPONDENCE',
  appTitle: '241 Persuratan',
  appSubtitle: 'Sistem Persuratan Madrasah',
  logoAlt: 'Logo 241 Persuratan',
  loginTitle: 'Masuk ke 241 Persuratan',
  loginSubtitle: 'Pengelolaan surat keluar, surat masuk, dan disposisi.',
  identifierLabel: 'Nama pengguna',
  homeRoute: '/',
  ssoApp: 'correspondence',
})

void Promise.all([
  authService.restoreSession(),
  setLocale(initialLocale(), false),
]).finally(() => {
  const app = createApp(App as Component)
    .use(store)
    .use(VueQueryPlugin, { queryClient })
    .use(i18n)

  app.config.errorHandler = (error) => console.error(error)

  app.use(router).mount('#app')
})
