<script setup lang="ts">
import { computed } from 'vue'
import type {
  SchoolAcademicSnapshot,
  SchoolHrSnapshot,
  SchoolIdentitySnapshot,
  SchoolProfileEditorial,
} from '../types'
import { DEFAULT_MEDIA_BASE, resolveMediaUrl } from '../utils/publicLinks'

const props = withDefaults(
  defineProps<{
    editorial: SchoolProfileEditorial
    identity: SchoolIdentitySnapshot | null
    academic: SchoolAcademicSnapshot | null
    hr: SchoolHrSnapshot | null
    mediaUrlBase?: string
    mediaUrls?: Record<string, string>
  }>(),
  {
    mediaUrlBase: DEFAULT_MEDIA_BASE,
  },
)

function splitParagraphs(value: string | null): string[] {
  if (!value) return []
  return value
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean)
}

const about = computed(() => props.editorial.about)

const principalPhotoUrl = computed(() =>
  resolveMediaUrl(
    about.value.principalPhotoFileId,
    props.mediaUrlBase,
    props.mediaUrls,
  ),
)

const greetingParagraphs = computed(() =>
  splitParagraphs(about.value.principalGreetingBody),
)

const historyParagraphs = computed(() => splitParagraphs(about.value.history))

const hasVisionOrMissions = computed(
  () => Boolean(about.value.vision?.trim()) || about.value.missions.length > 0,
)

const hasGreeting = computed(() => greetingParagraphs.value.length > 0)
const hasHistory = computed(() => historyParagraphs.value.length > 0)
const hasAccreditation = computed(() => about.value.accreditation !== null)
const hasHighlights = computed(() => props.editorial.highlights.length > 0)

const hasAnyEditorial = computed(
  () =>
    hasGreeting.value ||
    hasVisionOrMissions.value ||
    hasHistory.value ||
    hasAccreditation.value ||
    hasHighlights.value,
)

const statusLabel = computed(() => {
  if (props.identity?.status === 'PRIVATE') return 'Swasta'
  if (props.identity?.status === 'PUBLIC') return 'Negeri'
  return null
})

const identityRows = computed(() => {
  const rows: { label: string; value: string }[] = []
  rows.push({
    label: 'Nama Satuan',
    value: props.identity?.name ?? 'MTs Persis 241 Al-Ikhlash',
  })
  if (props.identity?.nsm) {
    rows.push({ label: 'NSM', value: props.identity.nsm })
  }
  if (props.identity?.npsn) {
    rows.push({ label: 'NPSN', value: props.identity.npsn })
  }
  if (statusLabel.value) {
    rows.push({ label: 'Status', value: statusLabel.value })
  }
  if (props.identity?.typeName) {
    rows.push({ label: 'Jenjang', value: props.identity.typeName })
  }
  if (props.academic?.academicYear?.name) {
    rows.push({
      label: 'Tahun Ajaran',
      value: props.academic.academicYear.name,
    })
  }
  if (props.academic && props.academic.curricula.length > 0) {
    rows.push({
      label: 'Kurikulum',
      value: props.academic.curricula.join(', '),
    })
  }
  if (about.value.serviceHours) {
    rows.push({ label: 'Jam Layanan', value: about.value.serviceHours })
  }
  return rows
})

const leadershipList = computed(() => props.hr?.leadership ?? [])
</script>

<template>
  <section
    id="profil"
    class="profile-section"
    aria-labelledby="profile-section-heading"
  >
    <div class="profile-inner">
      <div class="profile-header">
        <p class="profile-kicker">Identitas & Profil Resmi</p>
        <h2
          id="profile-section-heading"
          class="profile-heading"
        >
          Mengenal {{ identity?.name ?? 'MTs Persis 241 Al-Ikhlash' }}
        </h2>
      </div>

      <div
        class="profile-grid"
        :class="{ 'profile-grid--split': hasAnyEditorial }"
      >
        <div class="profile-left-col">
          <div class="identity-card">
            <h3 class="card-heading">Identitas Resmi Madrasah</h3>
            <dl class="identity-list">
              <div
                v-for="row in identityRows"
                :key="row.label"
                class="identity-row"
              >
                <dt>{{ row.label }}</dt>
                <dd>{{ row.value }}</dd>
              </div>
            </dl>
          </div>

          <div
            v-if="leadershipList.length > 0"
            class="leadership-card"
          >
            <h3 class="card-heading">Pimpinan Madrasah</h3>
            <ul class="leadership-list">
              <li
                v-for="member in leadershipList"
                :key="`${member.userId}-${member.positionName}`"
                class="leadership-item"
              >
                <span class="leadership-name">
                  {{ member.name ?? 'Pimpinan Madrasah' }}
                </span>
                <span class="leadership-role">{{ member.positionName }}</span>
              </li>
            </ul>
          </div>
        </div>

        <div
          v-if="hasAnyEditorial"
          class="profile-right-col"
        >
          <article
            v-if="hasGreeting"
            class="editorial-block greeting-block"
          >
            <div class="greeting-layout">
              <img
                v-if="principalPhotoUrl"
                :src="principalPhotoUrl"
                alt="Foto Kepala Madrasah MTs Persis 241 Al-Ikhlash"
                width="200"
                height="240"
                loading="lazy"
                class="greeting-photo"
              />
              <div class="greeting-copy">
                <h3 class="editorial-heading">
                  {{
                    about.principalGreetingTitle ?? 'Sambutan Kepala Madrasah'
                  }}
                </h3>
                <p
                  v-for="(paragraph, index) in greetingParagraphs"
                  :key="index"
                  class="editorial-paragraph"
                >
                  {{ paragraph }}
                </p>
              </div>
            </div>
          </article>

          <article
            v-if="hasVisionOrMissions"
            class="editorial-block"
          >
            <h3 class="editorial-heading">Visi & Misi</h3>
            <div
              v-if="about.vision"
              class="vision-box"
            >
              <p class="vision-label">Visi</p>
              <p class="vision-text">{{ about.vision }}</p>
            </div>
            <div
              v-if="about.missions.length > 0"
              class="missions-box"
            >
              <p class="vision-label">Misi</p>
              <ol class="missions-list">
                <li
                  v-for="(mission, index) in about.missions"
                  :key="index"
                >
                  {{ mission }}
                </li>
              </ol>
            </div>
          </article>

          <article
            v-if="hasHistory"
            class="editorial-block"
          >
            <h3 class="editorial-heading">Sejarah Madrasah</h3>
            <p
              v-for="(paragraph, index) in historyParagraphs"
              :key="index"
              class="editorial-paragraph"
            >
              {{ paragraph }}
            </p>
          </article>

          <article
            v-if="hasAccreditation && about.accreditation"
            class="editorial-block accreditation-block"
          >
            <h3 class="editorial-heading">Akreditasi</h3>
            <div class="accreditation-grid">
              <div>
                <p class="accreditation-label">Peringkat</p>
                <p class="accreditation-grade">
                  {{ about.accreditation.grade }}
                </p>
              </div>
              <div v-if="about.accreditation.certificateNumber">
                <p class="accreditation-label">Nomor Sertifikat</p>
                <p class="accreditation-meta">
                  {{ about.accreditation.certificateNumber }}
                </p>
              </div>
              <div v-if="about.accreditation.year">
                <p class="accreditation-label">Tahun Penetapan</p>
                <p class="accreditation-meta">{{ about.accreditation.year }}</p>
              </div>
            </div>
          </article>

          <article
            v-if="hasHighlights"
            class="editorial-block"
          >
            <h3 class="editorial-heading">Program Unggulan</h3>
            <ol class="highlights-list">
              <li
                v-for="(item, index) in editorial.highlights"
                :key="`${index}-${item.title}`"
                class="highlight-item"
                :class="{ 'highlight-item--featured': index === 0 }"
              >
                <span class="highlight-index">
                  {{ String(index + 1).padStart(2, '0') }}
                </span>
                <div>
                  <h4 class="highlight-title">{{ item.title }}</h4>
                  <p class="highlight-desc">{{ item.description }}</p>
                </div>
              </li>
            </ol>
          </article>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.profile-section {
  background-color: #f7f4ec;
  padding: 3rem 1rem;
}

@media (min-width: 640px) {
  .profile-section {
    padding: 4rem 1.5rem;
  }
}

.profile-inner {
  max-width: 78rem;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 2rem;
}

.profile-header {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
}

.profile-kicker {
  margin: 0;
  font-size: 0.8125rem;
  font-weight: 500;
  color: #735e22;
}

.profile-heading {
  margin: 0;
  font-size: clamp(1.5rem, 3vw, 2.25rem);
  font-weight: 600;
  color: #162d53;
}

.profile-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 1.5rem;
  align-items: start;
}

@media (min-width: 1024px) {
  .profile-grid--split {
    grid-template-columns: 0.9fr 1.1fr;
    gap: 2.25rem;
  }
}

.profile-left-col,
.profile-right-col {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.identity-card,
.leadership-card,
.editorial-block {
  padding: 1.5rem;
  border-radius: 1rem;
  border: 1px solid rgba(22, 45, 83, 0.14);
  background-color: #ffffff;
  color: #162d53;
}

.card-heading,
.editorial-heading {
  margin: 0 0 1rem;
  font-size: 1.125rem;
  font-weight: 600;
  color: #162d53;
}

.identity-list {
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.identity-row {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 0.25rem 1rem;
  padding-bottom: 0.625rem;
  border-bottom: 1px solid #e2e8f0;
}

.identity-row:last-child {
  padding-bottom: 0;
  border-bottom: none;
}

.identity-row dt {
  font-size: 0.875rem;
  font-weight: 500;
  color: #334155;
}

.identity-row dd {
  margin: 0;
  font-size: 0.9375rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: #162d53;
}

.leadership-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.leadership-item {
  display: flex;
  flex-direction: column;
  gap: 0.125rem;
  padding-bottom: 0.625rem;
  border-bottom: 1px solid #e2e8f0;
}

.leadership-item:last-child {
  padding-bottom: 0;
  border-bottom: none;
}

.leadership-name {
  font-size: 0.9375rem;
  font-weight: 600;
  color: #162d53;
}

.leadership-role {
  font-size: 0.8125rem;
  font-weight: 500;
  color: #735e22;
}

.greeting-layout {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

@media (min-width: 640px) {
  .greeting-layout {
    flex-direction: row;
    align-items: flex-start;
  }
}

.greeting-photo {
  width: 7.5rem;
  height: auto;
  aspect-ratio: 5 / 6;
  border-radius: 0.75rem;
  object-fit: cover;
  flex-shrink: 0;
  border: 1px solid rgba(22, 45, 83, 0.16);
}

.greeting-copy {
  min-width: 0;
  flex: 1;
}

.editorial-paragraph {
  margin: 0 0 0.75rem;
  font-size: 0.9375rem;
  line-height: 1.7;
  color: #334155;
}

.editorial-paragraph:last-child {
  margin-bottom: 0;
}

.vision-box {
  padding: 1rem 1.125rem;
  border-radius: 0.75rem;
  background-color: #f7f4ec;
  margin-bottom: 1rem;
}

.vision-label {
  margin: 0 0 0.375rem;
  font-size: 0.75rem;
  font-weight: 600;
  color: #735e22;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.vision-text {
  margin: 0;
  font-size: 1rem;
  font-weight: 500;
  line-height: 1.6;
  color: #162d53;
}

.missions-list {
  margin: 0;
  padding-left: 1.25rem;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  font-size: 0.9375rem;
  line-height: 1.6;
  color: #334155;
}

.accreditation-block {
  background-color: #162d53;
  color: #ffffff;
}

.accreditation-block .editorial-heading {
  color: #ffffff;
}

.accreditation-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(9rem, 1fr));
  gap: 1rem;
}

.accreditation-label {
  margin: 0;
  font-size: 0.75rem;
  color: #e2e8f0;
}

.accreditation-grade {
  margin: 0.25rem 0 0;
  font-size: 2rem;
  font-weight: 600;
  color: #ffffff;
}

.accreditation-meta {
  margin: 0.25rem 0 0;
  font-size: 0.9375rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: #ffffff;
}

.highlights-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.875rem;
}

.highlight-item {
  display: flex;
  align-items: flex-start;
  gap: 0.875rem;
  padding: 0.875rem 1rem;
  border-radius: 0.75rem;
  background-color: #f7f4ec;
}

.highlight-item--featured {
  background-color: #145a46;
  color: #ffffff;
}

.highlight-index {
  font-size: 0.875rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: #735e22;
  flex-shrink: 0;
}

.highlight-item--featured .highlight-index {
  color: #f7f4ec;
}

.highlight-title {
  margin: 0;
  font-size: 0.9375rem;
  font-weight: 600;
  color: inherit;
}

.highlight-desc {
  margin: 0.25rem 0 0;
  font-size: 0.875rem;
  line-height: 1.55;
  color: #334155;
}

.highlight-item--featured .highlight-desc {
  color: #e2e8f0;
}
</style>
