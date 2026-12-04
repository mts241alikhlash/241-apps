<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type {
  SchoolAcademicSnapshot,
  SchoolIdentitySnapshot,
  SchoolProfileEditorial,
} from '../types'
import {
  DEFAULT_MEDIA_BASE,
  resolveSlideImageUrl,
  safeActionUrl,
} from '../utils/publicLinks'

const props = withDefaults(
  defineProps<{
    editorial: SchoolProfileEditorial
    identity: SchoolIdentitySnapshot | null
    academic: SchoolAcademicSnapshot | null
    mediaUrlBase?: string
    mediaUrls?: Record<string, string>
  }>(),
  {
    mediaUrlBase: DEFAULT_MEDIA_BASE,
  },
)

const activeIndex = ref(0)

const slides = computed(() =>
  props.editorial.hero.slides.length > 0
    ? props.editorial.hero.slides
    : [
        {
          fileId: null,
          builtInSrc: '/hero/baiat.webp',
          title: 'Kegiatan Madrasah',
          caption: 'Keseharian belajar dan pembinaan santri di madrasah.',
          alt: 'Kegiatan santri MTs Persis 241 Al-Ikhlash',
        },
      ],
)

watch(
  () => slides.value.length,
  (len) => {
    if (activeIndex.value >= len) activeIndex.value = 0
  },
)

const currentSlide = computed(
  () => slides.value[activeIndex.value] ?? slides.value[0],
)
const currentSlideSrc = computed(() =>
  resolveSlideImageUrl(currentSlide.value, props.mediaUrlBase, props.mediaUrls),
)

const kickerLine = computed(() => {
  const parts: string[] = []
  if (props.academic?.academicYear?.name) {
    parts.push(`Tahun Ajaran ${props.academic.academicYear.name}`)
  }
  if (props.identity?.nsm) {
    parts.push(`NSM ${props.identity.nsm}`)
  }
  if (props.identity?.npsn) {
    parts.push(`NPSN ${props.identity.npsn}`)
  }
  return parts.length > 0 ? parts.join(' · ') : 'MTs Persis 241 Al-Ikhlash'
})

const primaryHref = computed(() =>
  safeActionUrl(props.editorial.hero.primaryCtaUrl),
)
const isExternalPrimary = computed(() =>
  /^https?:\/\//i.test(primaryHref.value),
)

function prevSlide() {
  activeIndex.value =
    (activeIndex.value - 1 + slides.value.length) % slides.value.length
}

function nextSlide() {
  activeIndex.value = (activeIndex.value + 1) % slides.value.length
}
</script>

<template>
  <section class="hero-section">
    <div class="hero-inner">
      <div class="hero-copy">
        <p class="hero-kicker">
          {{ kickerLine }}
        </p>
        <h1 class="hero-headline">
          {{ editorial.hero.headline }}
        </h1>
        <p class="hero-description">
          {{ editorial.hero.description }}
        </p>

        <div class="hero-cta-row">
          <a
            :href="primaryHref"
            :target="isExternalPrimary ? '_blank' : undefined"
            :rel="isExternalPrimary ? 'noopener noreferrer' : undefined"
            class="hero-cta-primary"
          >
            {{ editorial.hero.primaryCtaLabel }}
          </a>
          <a
            href="#kurikulum"
            class="hero-cta-secondary"
          >
            Jelajahi Kurikulum
          </a>
        </div>
      </div>

      <div class="hero-media">
        <figure class="hero-frame">
          <img
            :src="currentSlideSrc"
            :alt="currentSlide.alt"
            width="1600"
            height="1066"
            fetchpriority="high"
            class="hero-image"
          />
          <figcaption class="hero-caption">
            <div class="hero-caption-copy">
              <p class="hero-caption-title">{{ currentSlide.title }}</p>
              <p
                v-if="currentSlide.caption"
                class="hero-caption-text"
              >
                {{ currentSlide.caption }}
              </p>
            </div>
            <div
              v-if="slides.length > 1"
              class="hero-slide-controls"
            >
              <button
                type="button"
                class="hero-slide-btn"
                aria-label="Foto sebelumnya"
                @click="prevSlide"
              >
                Sebelumnya
              </button>
              <span class="hero-slide-counter">
                {{ activeIndex + 1 }} / {{ slides.length }}
              </span>
              <button
                type="button"
                class="hero-slide-btn"
                aria-label="Foto berikutnya"
                @click="nextSlide"
              >
                Berikutnya
              </button>
            </div>
          </figcaption>
        </figure>
      </div>
    </div>
  </section>
</template>

<style scoped>
.hero-section {
  background-color: #f7f4ec;
  color: #162d53;
}

.hero-inner {
  max-width: 78rem;
  margin: 0 auto;
  padding: 2rem 1rem 2.5rem;
  display: grid;
  grid-template-columns: 1fr;
  gap: 2rem;
  align-items: center;
}

@media (min-width: 768px) {
  .hero-inner {
    padding: 3rem 1.5rem 3.5rem;
  }
}

@media (min-width: 1024px) {
  .hero-inner {
    grid-template-columns: 1.05fr 0.95fr;
    gap: 3rem;
    padding: 3.5rem 1.5rem 4rem;
  }
}

.hero-copy {
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 1.25rem;
}

.hero-kicker {
  margin: 0;
  font-size: 0.875rem;
  font-weight: 500;
  color: #735e22;
}

.hero-headline {
  margin: 0;
  font-size: clamp(2rem, 4vw, 3.25rem);
  font-weight: 600;
  line-height: 1.12;
  letter-spacing: -0.025em;
  color: #162d53;
}

.hero-description {
  margin: 0;
  max-width: 36rem;
  font-size: 1rem;
  line-height: 1.7;
  color: #334155;
}

.hero-cta-row {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin-top: 0.25rem;
}

.hero-cta-primary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 2.75rem;
  padding: 0.75rem 1.5rem;
  border-radius: 0.5rem;
  background-color: #145a46;
  color: #ffffff;
  font-size: 0.9375rem;
  font-weight: 600;
  text-decoration: none;
}

.hero-cta-primary:hover {
  background-color: #0f4737;
}

.hero-cta-secondary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 2.75rem;
  padding: 0.75rem 1.25rem;
  border-radius: 0.5rem;
  border: 1.5px solid #162d53;
  background-color: #ffffff;
  color: #162d53;
  font-size: 0.9375rem;
  font-weight: 600;
  text-decoration: none;
}

.hero-cta-secondary:hover {
  background-color: #162d53;
  color: #ffffff;
}

.hero-cta-primary:focus-visible,
.hero-cta-secondary:focus-visible {
  outline: 2px solid #162d53;
  outline-offset: 2px;
}

.hero-media {
  min-width: 0;
}

.hero-frame {
  margin: 0;
  overflow: hidden;
  border-radius: 32px 32px 32px 8px;
  border: 1px solid rgba(22, 45, 83, 0.16);
  background-color: #162d53;
  box-shadow: 0 20px 44px rgba(22, 45, 83, 0.14);
}

.hero-image {
  display: block;
  width: 100%;
  height: auto;
  aspect-ratio: 3 / 2;
  object-fit: cover;
}

.hero-caption {
  padding: 1rem 1.25rem;
  background-color: #162d53;
  color: #ffffff;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.hero-caption-copy {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.hero-caption-title {
  margin: 0;
  font-size: 1rem;
  font-weight: 600;
  color: #ffffff;
}

.hero-caption-text {
  margin: 0;
  font-size: 0.875rem;
  line-height: 1.5;
  color: #e2e8f0;
}

.hero-slide-controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  padding-top: 0.5rem;
  border-top: 1px solid rgba(226, 232, 240, 0.22);
}

.hero-slide-btn {
  min-height: 2.75rem;
  padding: 0.5rem 0.875rem;
  border-radius: 0.5rem;
  border: 1px solid #e2e8f0;
  background-color: transparent;
  color: #ffffff;
  font-size: 0.8125rem;
  font-weight: 500;
  cursor: pointer;
}

.hero-slide-btn:hover {
  background-color: #ffffff;
  color: #162d53;
}

.hero-slide-btn:focus-visible {
  outline: 2px solid #ffffff;
  outline-offset: 2px;
}

.hero-slide-counter {
  font-size: 0.8125rem;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  color: #e2e8f0;
}
</style>
