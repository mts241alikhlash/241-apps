<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useRoleGuard } from '@mts241alikhlash/platform/auth'
import { Button } from '@mts241alikhlash/ui/button'
import HomeView from '@/features/homepage/views/HomeView.vue'
import {
  LandingFooter,
  LandingHeader,
  type PublicSchoolProfile,
} from '@/features/landing'
import '@/features/landing/styles/landing.css'
import { navigationService, usePageStore } from '@/features/page'
import { useProfileMediaUrls } from '../composables/useProfileMediaUrls'
import { schoolProfileAdminService } from '../services/schoolProfileAdminService'
import type { AdminSchoolProfileResponse } from '../types'

const router = useRouter()
const { can } = useRoleGuard()
const canUpdate = computed(() => can('portal-settings.update'))
const pageStore = usePageStore()

const loading = ref(true)
const publishing = ref(false)
const loadError = ref<string | null>(null)
const profileState = ref<AdminSchoolProfileResponse | null>(null)

const { mediaUrls, ensureMany } = useProfileMediaUrls()

const previewProfile = computed<PublicSchoolProfile | null>(() => {
  if (!profileState.value) return null
  const editorial =
    profileState.value.draft ??
    profileState.value.published ??
    profileState.value.defaults
  return {
    editorial,
    identity: profileState.value.liveSnapshot.identity,
    academic: profileState.value.liveSnapshot.academic,
    hr: profileState.value.liveSnapshot.hr,
    student: profileState.value.liveSnapshot.student,
    syncedAt: profileState.value.liveSnapshot.syncedAt,
  }
})

async function hydratePreviewMedia(profile: PublicSchoolProfile) {
  const fileIds = [
    ...profile.editorial.hero.slides.map((slide) => slide.fileId),
    profile.editorial.about.principalPhotoFileId,
  ]
  await ensureMany(fileIds)
}

async function loadPreview() {
  loading.value = true
  loadError.value = null
  try {
    const result = await schoolProfileAdminService.fetchProfile()
    if ('error' in result) {
      loadError.value = result.error
      return
    }
    profileState.value = result.data
    if (previewProfile.value) {
      await hydratePreviewMedia(previewProfile.value)
    }
  } finally {
    loading.value = false
  }
}

async function publishDraft() {
  if (!canUpdate.value || !profileState.value?.hasUnpublishedChanges) return
  publishing.value = true
  const result = await schoolProfileAdminService.publish()
  publishing.value = false
  if ('error' in result) {
    if (result.conflict) {
      await loadPreview()
    }
    return
  }
  profileState.value = result.data
  if (previewProfile.value) {
    await hydratePreviewMedia(previewProfile.value)
  }
}

const bannerState = computed(() => {
  if (!profileState.value) {
    return {
      label: 'Pratinjau profil madrasah',
      borderClass: 'border-border',
      textClass: 'font-medium text-muted-foreground',
    }
  }
  if (profileState.value.hasUnpublishedChanges) {
    return {
      label: 'Pratinjau draf: belum terbit',
      borderClass: 'border-warning/30',
      textClass: 'font-semibold text-warning',
    }
  }
  if (profileState.value.publishedAt) {
    return {
      label: 'Menampilkan profil yang sudah terbit',
      borderClass: 'border-success/30',
      textClass: 'font-semibold text-success',
    }
  }
  return {
    label: 'Menampilkan isi bawaan',
    borderClass: 'border-border',
    textClass: 'font-medium text-muted-foreground',
  }
})

onMounted(() => {
  void navigationService.fetchPublic().catch(() => undefined)
  void loadPreview()
})
</script>

<template>
  <div class="landing-page-shell flex min-h-svh flex-col">
    <div
      data-test="preview-banner"
      role="status"
      :class="[
        'sticky top-0 z-50 flex flex-wrap items-center justify-between gap-2 border-b bg-card px-4 py-3 text-control shadow-sm',
        bannerState.borderClass,
      ]"
    >
      <span :class="bannerState.textClass">
        {{ bannerState.label }}
      </span>
      <div class="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          @click="router.push('/admin/profile')"
        >
          Kembali ke Pengaturan
        </Button>
        <Button
          v-if="canUpdate"
          type="button"
          :disabled="publishing || !profileState?.hasUnpublishedChanges"
          @click="publishDraft"
        >
          {{ publishing ? 'Menerbitkan…' : 'Terbitkan' }}
        </Button>
      </div>
    </div>

    <div
      v-if="loading"
      role="status"
      class="mx-auto w-full max-w-xl p-6 text-center text-control text-muted-foreground"
    >
      Memuat pratinjau profil madrasah…
    </div>

    <div
      v-else-if="loadError"
      role="alert"
      class="mx-auto my-6 w-full max-w-xl space-y-3 rounded-lg border bg-card p-4 text-center"
    >
      <p class="text-control text-destructive">{{ loadError }}</p>
      <Button
        type="button"
        variant="outline"
        @click="loadPreview"
      >
        Coba lagi
      </Button>
    </div>

    <template v-else-if="previewProfile">
      <div class="preview-canvas flex flex-1 flex-col">
        <LandingHeader
          :nav-items="pageStore.publicNav"
          :profile="previewProfile"
        />

        <main
          id="main-content"
          class="flex-1"
        >
          <HomeView
            mode="draft"
            :draft-override="previewProfile"
            :media-urls="mediaUrls"
          />
        </main>

        <LandingFooter
          :nav-items="pageStore.publicNav"
          :identity="previewProfile.identity"
        />
      </div>
    </template>
  </div>
</template>

<style scoped>
.preview-canvas :deep(.landing-header) {
  position: static;
}
</style>
