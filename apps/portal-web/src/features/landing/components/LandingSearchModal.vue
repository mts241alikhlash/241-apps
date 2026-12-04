<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { landingApi } from '../api/landingApi'
import type { PublicSchoolProfile, PublicSearchResult } from '../types'
import { trapFocus } from '../utils/focusTrap'
import { postPublicPath } from '../utils/publicLinks'

const props = defineProps<{
  open: boolean
  profile: PublicSchoolProfile | null
}>()

const emit = defineEmits<{
  close: []
}>()

interface LocalSearchHit {
  id: string
  title: string
  category: string
  to: string
}

const query = ref('')
const dialogRef = ref<HTMLElement | null>(null)
const inputRef = ref<HTMLInputElement | null>(null)
const remoteLoading = ref(false)
const remoteError = ref(false)
const remoteResult = ref<PublicSearchResult>({
  posts: [],
  pages: [],
  agendas: [],
  albums: [],
})

let debounceTimer: ReturnType<typeof setTimeout> | null = null
let requestToken = 0
let lastFocusedElement: HTMLElement | null = null

const trimmedQuery = computed(() => query.value.trim())

const localHits = computed<LocalSearchHit[]>(() => {
  const needle = trimmedQuery.value.toLowerCase()
  if (!needle || !props.profile) return []

  const hits: LocalSearchHit[] = []
  const seen = new Set<string>()
  const pushHit = (hit: LocalSearchHit) => {
    if (seen.has(hit.id)) return
    seen.add(hit.id)
    hits.push(hit)
  }

  for (const grade of props.profile.academic?.grades ?? []) {
    for (const group of grade.subjectGroups) {
      for (const subject of group.subjects) {
        const haystack =
          `${subject.name} ${subject.code ?? ''} ${grade.name} ${group.label}`.toLowerCase()
        if (haystack.includes(needle)) {
          pushHit({
            id: `subj-${grade.id}-${subject.code ?? subject.name}`,
            title: subject.code
              ? `${subject.code} ${subject.name}`
              : subject.name,
            category: `${grade.name} · ${group.label}`,
            to: '/#kurikulum',
          })
        }
      }
    }
  }

  for (const extra of props.profile.academic?.extracurriculars ?? []) {
    const haystack = `${extra.name} ${extra.description ?? ''}`.toLowerCase()
    if (haystack.includes(needle)) {
      pushHit({
        id: `extra-${extra.id}`,
        title: extra.name,
        category: 'Ekstrakurikuler',
        to: '/#kurikulum',
      })
    }
  }

  for (const leader of props.profile.hr?.leadership ?? []) {
    const label = leader.name ?? 'Pimpinan Madrasah'
    const haystack = `${label} ${leader.positionName}`.toLowerCase()
    if (haystack.includes(needle)) {
      pushHit({
        id: `lead-${leader.userId}-${leader.positionName}`,
        title: label,
        category: leader.positionName,
        to: '/#profil',
      })
    }
  }

  for (const highlight of props.profile.editorial.highlights) {
    const haystack = `${highlight.title} ${highlight.description}`.toLowerCase()
    if (haystack.includes(needle)) {
      pushHit({
        id: `hl-${highlight.title}`,
        title: highlight.title,
        category: 'Program Unggulan',
        to: '/#profil',
      })
    }
  }

  const identity = props.profile.identity
  if (identity) {
    const identityText =
      `${identity.name} ${identity.address ?? ''} ${identity.nsm ?? ''} ${identity.npsn ?? ''} ${identity.email ?? ''} ${identity.phone ?? ''}`.toLowerCase()
    if (identityText.includes(needle)) {
      pushHit({
        id: 'identity-contact',
        title: identity.name,
        category: identity.address ?? 'Identitas & Kontak Madrasah',
        to: '/#kontak',
      })
    }
  }

  return hits.slice(0, 8)
})

const remoteCount = computed(
  () =>
    remoteResult.value.posts.length +
    remoteResult.value.pages.length +
    remoteResult.value.agendas.length +
    remoteResult.value.albums.length,
)

const hasAnyResult = computed(
  () => localHits.value.length > 0 || remoteCount.value > 0,
)

async function runRemoteSearch(q: string) {
  const token = ++requestToken
  remoteLoading.value = true
  remoteError.value = false
  try {
    const data = await landingApi.search(q)
    if (token !== requestToken) return
    remoteResult.value = data
  } catch {
    if (token !== requestToken) return
    remoteError.value = true
    remoteResult.value = { posts: [], pages: [], agendas: [], albums: [] }
  } finally {
    if (token === requestToken) {
      remoteLoading.value = false
    }
  }
}

function handleRetry() {
  if (trimmedQuery.value.length >= 2) {
    void runRemoteSearch(trimmedQuery.value)
  }
}

function closeModal() {
  emit('close')
}

function handleWindowKeydown(event: KeyboardEvent) {
  if (!props.open) return
  if (event.key === 'Escape') {
    event.preventDefault()
    closeModal()
    return
  }
  if (event.key === 'Tab') {
    trapFocus(dialogRef.value, event)
  }
}

watch(
  () => props.open,
  async (isOpen) => {
    if (isOpen) {
      lastFocusedElement =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null
      if (typeof window !== 'undefined') {
        window.addEventListener('keydown', handleWindowKeydown)
      }
      await nextTick()
      inputRef.value?.focus()
    } else {
      if (typeof window !== 'undefined') {
        window.removeEventListener('keydown', handleWindowKeydown)
      }
      if (debounceTimer) {
        clearTimeout(debounceTimer)
        debounceTimer = null
      }
      query.value = ''
      remoteLoading.value = false
      remoteError.value = false
      remoteResult.value = { posts: [], pages: [], agendas: [], albums: [] }
      await nextTick()
      lastFocusedElement?.focus()
      lastFocusedElement = null
    }
  },
  { immediate: true },
)

watch(trimmedQuery, (next) => {
  if (debounceTimer) {
    clearTimeout(debounceTimer)
    debounceTimer = null
  }
  remoteError.value = false
  if (next.length < 2) {
    requestToken += 1
    remoteLoading.value = false
    remoteResult.value = { posts: [], pages: [], agendas: [], albums: [] }
    return
  }
  debounceTimer = setTimeout(() => {
    void runRemoteSearch(next)
  }, 250)
})

onBeforeUnmount(() => {
  if (debounceTimer) clearTimeout(debounceTimer)
  if (typeof window !== 'undefined') {
    window.removeEventListener('keydown', handleWindowKeydown)
  }
})
</script>

<template>
  <div
    v-if="open"
    ref="dialogRef"
    class="search-backdrop"
    role="dialog"
    aria-modal="true"
    aria-labelledby="landing-search-title"
    @click.self="closeModal"
    @keydown.escape.prevent="closeModal"
  >
    <div class="search-panel">
      <div class="search-panel-head">
        <h2
          id="landing-search-title"
          class="search-panel-title"
        >
          Cari di MTs Persis 241 Al-Ikhlash
        </h2>
        <button
          type="button"
          class="search-close-btn"
          aria-label="Tutup pencarian"
          @click="closeModal"
        >
          Tutup
        </button>
      </div>

      <div class="search-field-wrap">
        <label
          for="landing-search-input"
          class="search-label"
        >
          Ketik kata kunci mata pelajaran, kegiatan, berita, atau halaman
        </label>
        <input
          id="landing-search-input"
          ref="inputRef"
          v-model="query"
          type="search"
          class="search-input"
          placeholder="Contoh: Tahfidz, Matematika, PPDB, atau Agenda..."
          autocomplete="off"
        />
      </div>

      <div class="search-results">
        <div
          v-if="trimmedQuery.length === 0"
          class="search-quick-links"
        >
          <p class="search-group-heading">Pintasan Cepat</p>
          <div class="search-chip-row">
            <RouterLink
              to="/#kurikulum"
              class="search-chip"
              @click="closeModal"
            >
              Kurikulum & Mapel
            </RouterLink>
            <RouterLink
              to="/news"
              class="search-chip"
              @click="closeModal"
            >
              Berita Madrasah
            </RouterLink>
            <RouterLink
              to="/announcements"
              class="search-chip"
              @click="closeModal"
            >
              Pengumuman
            </RouterLink>
            <RouterLink
              to="/agenda"
              class="search-chip"
              @click="closeModal"
            >
              Agenda Kegiatan
            </RouterLink>
            <RouterLink
              to="/gallery"
              class="search-chip"
              @click="closeModal"
            >
              Galeri Foto
            </RouterLink>
          </div>
        </div>

        <template v-else>
          <section
            v-if="localHits.length > 0"
            class="search-group"
          >
            <p class="search-group-heading">Profil & Kurikulum</p>
            <ul class="search-list">
              <li
                v-for="hit in localHits"
                :key="hit.id"
              >
                <RouterLink
                  :to="hit.to"
                  class="search-item-link"
                  @click="closeModal"
                >
                  <span class="search-item-title">{{ hit.title }}</span>
                  <span class="search-item-meta">{{ hit.category }}</span>
                </RouterLink>
              </li>
            </ul>
          </section>

          <p
            v-if="remoteLoading"
            role="status"
            class="search-status"
          >
            Memuat hasil pencarian dari arsip portal...
          </p>

          <div
            v-else-if="remoteError"
            class="search-error"
          >
            <p>Gagal mencari di arsip berita dan halaman.</p>
            <button
              type="button"
              class="search-retry-btn"
              @click="handleRetry"
            >
              Coba lagi
            </button>
          </div>

          <template v-else>
            <section
              v-if="remoteResult.posts.length > 0"
              class="search-group"
            >
              <p class="search-group-heading">Berita, Artikel & Pengumuman</p>
              <ul class="search-list">
                <li
                  v-for="post in remoteResult.posts"
                  :key="post.id"
                >
                  <RouterLink
                    :to="postPublicPath(post.type, post.slug)"
                    class="search-item-link"
                    @click="closeModal"
                  >
                    <span class="search-item-title">{{ post.title }}</span>
                    <span class="search-item-meta">{{ post.summary }}</span>
                  </RouterLink>
                </li>
              </ul>
            </section>

            <section
              v-if="remoteResult.pages.length > 0"
              class="search-group"
            >
              <p class="search-group-heading">Halaman Informasi</p>
              <ul class="search-list">
                <li
                  v-for="page in remoteResult.pages"
                  :key="page.id"
                >
                  <RouterLink
                    :to="`/${page.slug}`"
                    class="search-item-link"
                    @click="closeModal"
                  >
                    <span class="search-item-title">{{ page.title }}</span>
                    <span class="search-item-meta">{{ page.summary }}</span>
                  </RouterLink>
                </li>
              </ul>
            </section>

            <section
              v-if="remoteResult.agendas.length > 0"
              class="search-group"
            >
              <p class="search-group-heading">Agenda Kegiatan</p>
              <ul class="search-list">
                <li
                  v-for="agenda in remoteResult.agendas"
                  :key="agenda.id"
                >
                  <RouterLink
                    :to="`/agenda/${agenda.slug}`"
                    class="search-item-link"
                    @click="closeModal"
                  >
                    <span class="search-item-title">{{ agenda.title }}</span>
                    <span class="search-item-meta">{{ agenda.location }}</span>
                  </RouterLink>
                </li>
              </ul>
            </section>

            <section
              v-if="remoteResult.albums.length > 0"
              class="search-group"
            >
              <p class="search-group-heading">Galeri Foto</p>
              <ul class="search-list">
                <li
                  v-for="album in remoteResult.albums"
                  :key="album.id"
                >
                  <RouterLink
                    :to="`/gallery/${album.slug}`"
                    class="search-item-link"
                    @click="closeModal"
                  >
                    <span class="search-item-title">{{ album.title }}</span>
                    <span class="search-item-meta"
                      >{{ album.photoCount }} foto</span
                    >
                  </RouterLink>
                </li>
              </ul>
            </section>

            <p
              v-if="trimmedQuery.length >= 2 && !hasAnyResult"
              class="search-empty"
            >
              Tidak ada hasil yang cocok untuk "{{ trimmedQuery }}". Coba kata
              kunci lain seperti mata pelajaran, ekstrakurikuler, atau berita.
            </p>
            <p
              v-else-if="trimmedQuery.length === 1 && localHits.length === 0"
              class="search-status"
            >
              Ketik minimal 2 huruf untuk mencari berita, pengumuman, agenda,
              dan halaman.
            </p>
          </template>
        </template>
      </div>
    </div>
  </div>
</template>

<style scoped>
.search-backdrop {
  position: fixed;
  inset: 0;
  z-index: 60;
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding: 4rem 1rem 1.5rem;
  background-color: rgba(22, 45, 83, 0.52);
}

.search-panel {
  width: 100%;
  max-width: 44rem;
  max-height: calc(100dvh - 5.5rem);
  display: flex;
  flex-direction: column;
  border-radius: 1rem;
  background-color: #ffffff;
  color: #162d53;
  border: 1px solid rgba(22, 45, 83, 0.16);
  box-shadow: 0 24px 48px rgba(22, 45, 83, 0.24);
  overflow: hidden;
}

.search-panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 1rem 1.25rem;
  border-bottom: 1px solid #e2e8f0;
  background-color: #f7f4ec;
}

.search-panel-title {
  margin: 0;
  font-size: 1rem;
  font-weight: 600;
  color: #162d53;
}

.search-close-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 2.75rem;
  min-width: 4rem;
  padding: 0 1rem;
  border-radius: 0.5rem;
  border: 1px solid #162d53;
  background-color: #ffffff;
  color: #162d53;
  font-size: 0.875rem;
  font-weight: 600;
  cursor: pointer;
}

.search-close-btn:hover {
  background-color: #162d53;
  color: #ffffff;
}

.search-close-btn:focus-visible,
.search-input:focus-visible,
.search-chip:focus-visible,
.search-item-link:focus-visible,
.search-retry-btn:focus-visible {
  outline: 2px solid #162d53;
  outline-offset: 2px;
}

.search-field-wrap {
  padding: 1rem 1.25rem 0.75rem;
  border-bottom: 1px solid #e2e8f0;
}

.search-label {
  display: block;
  margin-bottom: 0.5rem;
  font-size: 0.8125rem;
  font-weight: 500;
  color: #334155;
}

.search-input {
  width: 100%;
  min-height: 2.75rem;
  padding: 0.625rem 0.875rem;
  border-radius: 0.5rem;
  border: 1.5px solid #64748b;
  background-color: #ffffff;
  color: #162d53;
  font-size: 0.9375rem;
}

.search-results {
  overflow-y: auto;
  padding: 1rem 1.25rem 1.25rem;
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.search-group {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.search-group-heading {
  margin: 0;
  font-size: 0.75rem;
  font-weight: 600;
  color: #735e22;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.search-chip-row {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-top: 0.5rem;
}

.search-chip {
  display: inline-flex;
  align-items: center;
  min-height: 2.75rem;
  padding: 0.5rem 0.875rem;
  border-radius: 0.5rem;
  border: 1px solid rgba(22, 45, 83, 0.25);
  background-color: #f7f4ec;
  color: #162d53;
  font-size: 0.875rem;
  font-weight: 500;
  text-decoration: none;
}

.search-chip:hover {
  background-color: #145a46;
  color: #ffffff;
  border-color: #145a46;
}

.search-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
}

.search-item-link {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 0.125rem;
  min-height: 2.75rem;
  padding: 0.625rem 0.875rem;
  border-radius: 0.5rem;
  border: 1px solid #e2e8f0;
  background-color: #ffffff;
  color: #162d53;
  text-decoration: none;
}

.search-item-link:hover {
  background-color: #f7f4ec;
  border-color: #145a46;
}

.search-item-title {
  font-size: 0.9375rem;
  font-weight: 600;
  color: #162d53;
}

.search-item-meta {
  font-size: 0.8125rem;
  color: #334155;
}

.search-status,
.search-empty {
  margin: 0;
  padding: 1rem;
  border-radius: 0.5rem;
  background-color: #f7f4ec;
  color: #334155;
  font-size: 0.875rem;
}

.search-error {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 1rem;
  border-radius: 0.5rem;
  border: 1px solid #162d53;
  background-color: #f7f4ec;
  color: #162d53;
  font-size: 0.875rem;
}

.search-error p {
  margin: 0;
}

.search-retry-btn {
  min-height: 2.75rem;
  padding: 0.5rem 1rem;
  border-radius: 0.5rem;
  border: none;
  background-color: #145a46;
  color: #ffffff;
  font-size: 0.875rem;
  font-weight: 600;
  cursor: pointer;
}

.search-retry-btn:hover {
  background-color: #0f4737;
}
</style>
