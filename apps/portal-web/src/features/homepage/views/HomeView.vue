<script setup lang="ts">
import { computed, onMounted } from 'vue'
import {
  buildGravityPills,
  DEFAULT_MEDIA_BASE,
  LandingContactSection,
  LandingCtaSection,
  LandingCurriculumSection,
  LandingGravityStage,
  LandingHeroSection,
  LandingMetricsBand,
  LandingPortalFeedSection,
  LandingProfileSection,
  useSchoolProfileStore,
  type LandingHomepageSection,
  type PublicSchoolProfile,
} from '@/features/landing'
import '@/features/landing/styles/landing.css'
import { homepageService } from '../services/homepageService'
import { useHomepageStore } from '../stores/homepageStore'

const props = withDefaults(
  defineProps<{
    draftOverride?: PublicSchoolProfile | null
    mediaUrlBase?: string
    mediaUrls?: Record<string, string>
    mode?: 'published' | 'draft'
  }>(),
  {
    draftOverride: null,
    mediaUrlBase: DEFAULT_MEDIA_BASE,
    mode: 'published',
  },
)

const schoolProfileStore = useSchoolProfileStore()
const homepageStore = useHomepageStore()

onMounted(() => {
  if (props.mode !== 'draft' && !props.draftOverride) {
    void schoolProfileStore.load()
  }
  void homepageService.fetchPublic()
})

const activeProfile = computed<PublicSchoolProfile | null>(
  () =>
    props.draftOverride ??
    (props.mode === 'draft' ? null : schoolProfileStore.profile),
)

const gravityPills = computed(() =>
  activeProfile.value ? buildGravityPills(activeProfile.value) : [],
)

const isProfileLoading = computed(
  () =>
    props.mode !== 'draft' &&
    !props.draftOverride &&
    schoolProfileStore.loading &&
    !schoolProfileStore.profile,
)

const isProfileError = computed(
  () =>
    props.mode !== 'draft' &&
    !props.draftOverride &&
    schoolProfileStore.error &&
    !schoolProfileStore.profile,
)

const homepageSections = computed<LandingHomepageSection[]>(
  () => homepageStore.sections,
)

function retryProfile() {
  void schoolProfileStore.load(true)
}

function retryHomepage() {
  void homepageService.fetchPublic()
}
</script>

<template>
  <div class="landing-home-canvas">
    <div
      v-if="isProfileLoading"
      role="status"
      class="landing-state-shell"
    >
      <div class="landing-state-card">
        <p class="landing-state-title">
          Memuat profil MTs Persis 241 Al-Ikhlash...
        </p>
        <div class="landing-skeleton-line" />
        <div class="landing-skeleton-line" />
      </div>
    </div>

    <div
      v-else-if="isProfileError"
      class="landing-state-shell"
    >
      <div class="landing-state-card">
        <p class="landing-state-title">
          Profil madrasah sedang tidak dapat dimuat.
        </p>
        <p class="landing-state-text">
          Periksa koneksi Anda lalu muat ulang halaman untuk melihat profil
          terbaru.
        </p>
        <button
          type="button"
          class="landing-state-retry"
          @click="retryProfile"
        >
          Muat ulang
        </button>
      </div>
    </div>

    <template v-else-if="activeProfile">
      <LandingHeroSection
        :editorial="activeProfile.editorial"
        :identity="activeProfile.identity"
        :academic="activeProfile.academic"
        :media-url-base="mediaUrlBase"
        :media-urls="mediaUrls"
      />

      <LandingGravityStage :pills="gravityPills" />

      <LandingMetricsBand
        :student="activeProfile.student"
        :hr="activeProfile.hr"
        :academic="activeProfile.academic"
      />

      <LandingProfileSection
        :editorial="activeProfile.editorial"
        :identity="activeProfile.identity"
        :academic="activeProfile.academic"
        :hr="activeProfile.hr"
        :media-url-base="mediaUrlBase"
        :media-urls="mediaUrls"
      />

      <LandingCurriculumSection
        :academic="activeProfile.academic"
        :loading="false"
        :error="false"
        @retry="retryProfile"
      />

      <LandingPortalFeedSection
        :sections="homepageSections"
        :loading="homepageStore.loading"
        :unavailable="homepageStore.unavailable"
        @retry="retryHomepage"
      />

      <LandingContactSection
        :identity="activeProfile.identity"
        :service-hours="activeProfile.editorial.about.serviceHours"
      />

      <LandingCtaSection
        :cta-label="activeProfile.editorial.hero.primaryCtaLabel"
        :cta-url="activeProfile.editorial.hero.primaryCtaUrl"
      />
    </template>
  </div>
</template>
