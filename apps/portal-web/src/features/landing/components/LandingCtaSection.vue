<script setup lang="ts">
import { computed } from 'vue'
import { ADMISSION_URL, safeActionUrl } from '../utils/publicLinks'

const props = withDefaults(
  defineProps<{
    ctaLabel?: string
    ctaUrl?: string
  }>(),
  {
    ctaLabel: 'Daftar Santri Baru',
    ctaUrl: ADMISSION_URL,
  },
)

const resolvedUrl = computed(() => safeActionUrl(props.ctaUrl))
const isExternal = computed(() => /^https?:\/\//i.test(resolvedUrl.value))
</script>

<template>
  <section
    class="cta-section"
    aria-labelledby="closing-cta-heading"
  >
    <div class="cta-inner">
      <div class="cta-copy">
        <p class="cta-kicker">Penerimaan Santri Baru</p>
        <h2
          id="closing-cta-heading"
          class="cta-heading"
        >
          Bergabung bersama keluarga besar MTs Persis 241 Al-Ikhlash
        </h2>
        <p class="cta-desc">
          Pendaftaran calon santri baru dilakukan langsung melalui portal resmi
          PPDB 241 Apps dengan alur berkas dan seleksi yang transparan.
        </p>
      </div>

      <div class="cta-actions">
        <a
          :href="resolvedUrl"
          :target="isExternal ? '_blank' : undefined"
          :rel="isExternal ? 'noopener noreferrer' : undefined"
          class="cta-primary-btn"
        >
          {{ ctaLabel }}
        </a>
        <a
          href="#kontak"
          class="cta-secondary-btn"
        >
          Hubungi Madrasah
        </a>
      </div>
    </div>
  </section>
</template>

<style scoped>
.cta-section {
  background-color: #162d53;
  color: #ffffff;
  padding: 3.5rem 1rem;
}

@media (min-width: 640px) {
  .cta-section {
    padding: 4.5rem 1.5rem;
  }
}

.cta-inner {
  max-width: 78rem;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 1.75rem;
  align-items: flex-start;
  justify-content: space-between;
}

@media (min-width: 1024px) {
  .cta-inner {
    flex-direction: row;
    align-items: center;
  }
}

.cta-copy {
  max-width: 42rem;
  display: flex;
  flex-direction: column;
  gap: 0.625rem;
}

.cta-kicker {
  margin: 0;
  font-size: 0.8125rem;
  font-weight: 500;
  color: #e2e8f0;
}

.cta-heading {
  margin: 0;
  font-size: clamp(1.5rem, 3vw, 2.25rem);
  font-weight: 600;
  line-height: 1.2;
  color: #ffffff;
}

.cta-desc {
  margin: 0;
  font-size: 0.9375rem;
  line-height: 1.65;
  color: #e2e8f0;
}

.cta-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}

.cta-primary-btn {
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

.cta-primary-btn:hover {
  background-color: #0f4737;
}

.cta-secondary-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 2.75rem;
  padding: 0.75rem 1.25rem;
  border-radius: 0.5rem;
  border: 1.5px solid #ffffff;
  background-color: transparent;
  color: #ffffff;
  font-size: 0.9375rem;
  font-weight: 600;
  text-decoration: none;
}

.cta-secondary-btn:hover {
  background-color: #ffffff;
  color: #162d53;
}

.cta-primary-btn:focus-visible,
.cta-secondary-btn:focus-visible {
  outline: 2px solid #ffffff;
  outline-offset: 2px;
}
</style>
