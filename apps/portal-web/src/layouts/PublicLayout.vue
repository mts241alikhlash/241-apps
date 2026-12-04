<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { RouterView, useRoute } from 'vue-router'
import { navigationService, usePageStore } from '@/features/page'
import {
  LandingFooter,
  LandingHeader,
  useSchoolProfileStore,
} from '@/features/landing'
import '@/features/landing/styles/landing.css'

const route = useRoute()
const pageStore = usePageStore()
const schoolProfileStore = useSchoolProfileStore()

const isFullBleed = computed(() => Boolean(route.meta.fullBleed))

onMounted(() => {
  void navigationService.fetchPublic()
  void schoolProfileStore.load()
})
</script>

<template>
  <div class="landing-page-shell flex min-h-svh flex-col">
    <a
      href="#main-content"
      class="landing-skip-link"
    >
      Langsung ke isi halaman
    </a>

    <LandingHeader
      :nav-items="pageStore.publicNav"
      :profile="schoolProfileStore.profile"
    />

    <main
      id="main-content"
      :class="
        isFullBleed ? 'flex-1' : 'mx-auto w-full max-w-5xl flex-1 px-4 py-6'
      "
    >
      <RouterView />
    </main>

    <LandingFooter
      :nav-items="pageStore.publicNav"
      :identity="schoolProfileStore.profile?.identity ?? null"
    />
  </div>
</template>
