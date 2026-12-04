<script setup lang="ts">
import { computed, ref } from 'vue'
import type { SchoolIdentitySnapshot } from '../types'
import {
  buildSocialUrl,
  formatIdentityAddress,
  safeWebsiteUrl,
} from '../utils/publicLinks'

const props = defineProps<{
  identity: SchoolIdentitySnapshot | null
  serviceHours: string | null
}>()

const copyStatus = ref('')
const mapLoaded = ref(false)

const formattedAddress = computed(() => formatIdentityAddress(props.identity))

const hasCoordinates = computed(
  () =>
    typeof props.identity?.latitude === 'number' &&
    typeof props.identity?.longitude === 'number',
)

const googleMapsUrl = computed(() => {
  if (hasCoordinates.value && props.identity) {
    return `https://www.google.com/maps/search/?api=1&query=${props.identity.latitude},${props.identity.longitude}`
  }
  const query = formattedAddress.value || 'MTs Persis 241 Al-Ikhlash'
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`
})

const osmEmbedUrl = computed(() => {
  if (!hasCoordinates.value || !props.identity) return null
  const lat = props.identity.latitude!
  const lng = props.identity.longitude!
  const left = (lng - 0.006).toFixed(6)
  const bottom = (lat - 0.004).toFixed(6)
  const right = (lng + 0.006).toFixed(6)
  const top = (lat + 0.004).toFixed(6)
  return `https://www.openstreetmap.org/export/embed.html?bbox=${left}%2C${bottom}%2C${right}%2C${top}&layer=mapnik&marker=${lat}%2C${lng}`
})

const socialLinks = computed(() =>
  (props.identity?.socialMedias ?? [])
    .map((item) => ({
      ...item,
      url: buildSocialUrl(item.baseUrl, item.username),
    }))
    .filter((item): item is typeof item & { url: string } => item.url !== null),
)

const websiteUrl = computed(() => safeWebsiteUrl(props.identity?.website))

async function copyAddress() {
  if (!formattedAddress.value) return
  try {
    if (
      typeof navigator !== 'undefined' &&
      navigator.clipboard &&
      typeof navigator.clipboard.writeText === 'function'
    ) {
      await navigator.clipboard.writeText(formattedAddress.value)
      copyStatus.value = 'Alamat madrasah berhasil disalin.'
      return
    }
    copyStatus.value =
      'Penyalinan otomatis tidak didukung peramban ini. Silakan salin alamat secara manual.'
  } catch {
    copyStatus.value = 'Gagal menyalin alamat. Silakan salin secara manual.'
  }
}
</script>

<template>
  <section
    id="kontak"
    class="contact-section"
    aria-labelledby="contact-heading"
  >
    <div class="contact-inner">
      <div class="contact-info">
        <p class="contact-kicker">Lokasi & Kontak Resmi</p>
        <h2
          id="contact-heading"
          class="contact-heading"
        >
          Kunjungi atau Hubungi Madrasah
        </h2>

        <div class="contact-card">
          <div class="contact-block">
            <p class="contact-label">Alamat</p>
            <p class="contact-value">
              {{ formattedAddress || 'Alamat madrasah belum tersedia.' }}
            </p>
            <div class="contact-actions">
              <button
                v-if="formattedAddress"
                type="button"
                class="contact-btn-secondary"
                @click="copyAddress"
              >
                Salin alamat
              </button>
              <a
                :href="googleMapsUrl"
                target="_blank"
                rel="noopener noreferrer"
                class="contact-btn-primary"
              >
                Buka Google Maps
              </a>
            </div>
            <p
              aria-live="polite"
              class="copy-feedback"
            >
              {{ copyStatus }}
            </p>
          </div>

          <dl class="contact-details">
            <div
              v-if="identity?.phone"
              class="contact-detail-row"
            >
              <dt>Telepon</dt>
              <dd>
                <a
                  :href="`tel:${identity.phone}`"
                  class="contact-inline-link"
                >
                  {{ identity.phone }}
                </a>
              </dd>
            </div>
            <div
              v-if="identity?.email"
              class="contact-detail-row"
            >
              <dt>Surel</dt>
              <dd>
                <a
                  :href="`mailto:${identity.email}`"
                  class="contact-inline-link"
                >
                  {{ identity.email }}
                </a>
              </dd>
            </div>
            <div
              v-if="identity?.website"
              class="contact-detail-row"
            >
              <dt>Situs</dt>
              <dd>
                <a
                  v-if="websiteUrl"
                  :href="websiteUrl"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="contact-inline-link"
                >
                  {{ identity.website }}
                </a>
                <span v-else>{{ identity.website }}</span>
              </dd>
            </div>
            <div
              v-if="serviceHours"
              class="contact-detail-row"
            >
              <dt>Jam Layanan</dt>
              <dd>{{ serviceHours }}</dd>
            </div>
          </dl>

          <div
            v-if="socialLinks.length > 0"
            class="social-row"
          >
            <p class="contact-label">Kanal Resmi</p>
            <div class="social-links">
              <a
                v-for="social in socialLinks"
                :key="`${social.name}-${social.username}`"
                :href="social.url"
                target="_blank"
                rel="noopener noreferrer"
                class="social-link"
              >
                {{ social.name }}: @{{ social.username }}
              </a>
            </div>
          </div>
        </div>
      </div>

      <div class="contact-map-card">
        <div
          v-if="!mapLoaded"
          class="map-placeholder"
        >
          <p class="map-placeholder-title">Peta Interaktif Madrasah</p>
          <p class="map-placeholder-desc">
            <template v-if="hasCoordinates">
              Muat peta OpenStreetMap hanya saat diperlukan agar halaman awal
              tetap ringan dan cepat dibuka.
            </template>
            <template v-else>
              Koordinat peta belum diisi di profil satuan pendidikan. Gunakan
              tombol Buka Google Maps di samping.
            </template>
          </p>
          <button
            v-if="hasCoordinates"
            type="button"
            class="map-load-btn"
            @click="mapLoaded = true"
          >
            Muat peta interaktif
          </button>
        </div>

        <iframe
          v-else-if="osmEmbedUrl"
          title="Peta lokasi MTs Persis 241 Al-Ikhlash"
          :src="osmEmbedUrl"
          width="640"
          height="360"
          loading="lazy"
          referrerpolicy="no-referrer-when-downgrade"
          class="map-iframe"
        />
      </div>
    </div>
  </section>
</template>

<style scoped>
.contact-section {
  background-color: #ffffff;
  padding: 3rem 1rem;
  border-top: 1px solid rgba(22, 45, 83, 0.1);
}

@media (min-width: 640px) {
  .contact-section {
    padding: 4rem 1.5rem;
  }
}

.contact-inner {
  max-width: 78rem;
  margin: 0 auto;
  display: grid;
  grid-template-columns: 1fr;
  gap: 1.75rem;
  align-items: stretch;
}

@media (min-width: 1024px) {
  .contact-inner {
    grid-template-columns: 1.05fr 0.95fr;
    gap: 2.25rem;
  }
}

.contact-info {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.contact-kicker {
  margin: 0;
  font-size: 0.8125rem;
  font-weight: 500;
  color: #735e22;
}

.contact-heading {
  margin: 0;
  font-size: clamp(1.5rem, 3vw, 2.25rem);
  font-weight: 600;
  color: #162d53;
}

.contact-card {
  padding: 1.5rem;
  border-radius: 1rem;
  background-color: #f7f4ec;
  border: 1px solid rgba(22, 45, 83, 0.14);
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.contact-block {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.contact-label {
  margin: 0;
  font-size: 0.75rem;
  font-weight: 600;
  color: #735e22;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.contact-value {
  margin: 0;
  font-size: 1rem;
  line-height: 1.6;
  color: #162d53;
}

.contact-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin-top: 0.25rem;
}

.contact-btn-primary,
.contact-btn-secondary,
.map-load-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 2.75rem;
  padding: 0.5rem 1.125rem;
  border-radius: 0.5rem;
  font-size: 0.875rem;
  font-weight: 600;
  text-decoration: none;
  cursor: pointer;
}

.contact-btn-primary,
.map-load-btn {
  border: none;
  background-color: #145a46;
  color: #ffffff;
}

.contact-btn-primary:hover,
.map-load-btn:hover {
  background-color: #0f4737;
}

.contact-btn-secondary {
  border: 1.5px solid #162d53;
  background-color: #ffffff;
  color: #162d53;
}

.contact-btn-secondary:hover {
  background-color: #162d53;
  color: #ffffff;
}

.copy-feedback {
  margin: 0;
  min-height: 1.25rem;
  font-size: 0.8125rem;
  font-weight: 500;
  color: #145a46;
}

.contact-details {
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  padding-top: 1rem;
  border-top: 1px solid rgba(22, 45, 83, 0.14);
}

.contact-detail-row {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 0.25rem 1rem;
}

.contact-detail-row dt {
  font-size: 0.875rem;
  font-weight: 500;
  color: #334155;
}

.contact-detail-row dd {
  margin: 0;
  font-size: 0.9375rem;
  font-weight: 600;
  color: #162d53;
}

.contact-inline-link {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  color: #162d53;
  text-decoration: underline;
  text-underline-offset: 3px;
}

.social-row {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  padding-top: 1rem;
  border-top: 1px solid rgba(22, 45, 83, 0.14);
}

.social-links {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.social-link {
  display: inline-flex;
  align-items: center;
  min-height: 2.75rem;
  padding: 0.5rem 0.875rem;
  border-radius: 0.5rem;
  border: 1px solid rgba(22, 45, 83, 0.24);
  background-color: #ffffff;
  color: #162d53;
  font-size: 0.875rem;
  font-weight: 500;
  text-decoration: none;
}

.social-link:hover {
  background-color: #162d53;
  color: #ffffff;
}

.contact-map-card {
  min-width: 0;
  border-radius: 1rem;
  overflow: hidden;
  border: 1px solid rgba(22, 45, 83, 0.16);
  background-color: #f7f4ec;
  display: flex;
}

.map-placeholder {
  flex: 1;
  padding: 2rem 1.5rem;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  gap: 0.875rem;
}

.map-placeholder-title {
  margin: 0;
  font-size: 1.125rem;
  font-weight: 600;
  color: #162d53;
}

.map-placeholder-desc {
  margin: 0;
  font-size: 0.9375rem;
  line-height: 1.6;
  color: #334155;
}

.map-iframe {
  width: 100%;
  min-height: 22rem;
  height: 100%;
  border: 0;
}

.contact-btn-primary:focus-visible,
.contact-btn-secondary:focus-visible,
.contact-inline-link:focus-visible,
.social-link:focus-visible,
.map-load-btn:focus-visible {
  outline: 2px solid #162d53;
  outline-offset: 2px;
}
</style>
