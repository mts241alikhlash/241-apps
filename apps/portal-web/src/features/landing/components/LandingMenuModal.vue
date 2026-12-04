<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { ssoService } from '@mts241alikhlash/platform/auth'
import type { PublicNavItem, SchoolIdentitySnapshot } from '../types'
import { trapFocus } from '../utils/focusTrap'
import { ADMISSION_URL, normalizePublicHref } from '../utils/publicLinks'

const props = defineProps<{
  open: boolean
  navItems: PublicNavItem[]
  identity: SchoolIdentitySnapshot | null
}>()

const emit = defineEmits<{
  close: []
}>()

const dialogRef = ref<HTMLElement | null>(null)
const closeButtonRef = ref<HTMLButtonElement | null>(null)
let lastFocusedElement: HTMLElement | null = null

const normalizedCmsNav = computed(() =>
  props.navItems.map((item) => ({
    ...item,
    href: normalizePublicHref(item.href, item.isExternal),
  })),
)

const sectionLinks = [
  { label: 'Beranda', to: '/' },
  { label: 'Profil & Identitas Madrasah', to: '/#profil' },
  { label: 'Eksplorasi Kurikulum', to: '/#kurikulum' },
  { label: 'Kabar & Agenda Terbaru', to: '/#kabar' },
  { label: 'Lokasi & Kontak', to: '/#kontak' },
]

const portalListings = [
  { label: 'Berita Madrasah', to: '/news' },
  { label: 'Artikel Pendidikan', to: '/articles' },
  { label: 'Pengumuman Resmi', to: '/announcements' },
  { label: 'Agenda Kegiatan', to: '/agenda' },
  { label: 'Galeri Dokumentasi', to: '/gallery' },
]

function closeMenu() {
  emit('close')
}

function handleWindowKeydown(event: KeyboardEvent) {
  if (!props.open) return
  if (event.key === 'Escape') {
    event.preventDefault()
    closeMenu()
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
      closeButtonRef.value?.focus()
    } else {
      if (typeof window !== 'undefined') {
        window.removeEventListener('keydown', handleWindowKeydown)
      }
      await nextTick()
      lastFocusedElement?.focus()
      lastFocusedElement = null
    }
  },
  { immediate: true },
)

onBeforeUnmount(() => {
  if (typeof window !== 'undefined') {
    window.removeEventListener('keydown', handleWindowKeydown)
  }
})
</script>

<template>
  <div
    v-if="open"
    ref="dialogRef"
    class="menu-backdrop"
    role="dialog"
    aria-modal="true"
    aria-labelledby="landing-menu-title"
    @click.self="closeMenu"
    @keydown.escape.prevent="closeMenu"
  >
    <div class="menu-sheet">
      <div class="menu-sheet-head">
        <div>
          <p class="menu-sheet-kicker">Navigasi Situs</p>
          <h2
            id="landing-menu-title"
            class="menu-sheet-title"
          >
            {{ identity?.name ?? 'MTs Persis 241 Al-Ikhlash' }}
          </h2>
        </div>
        <button
          ref="closeButtonRef"
          type="button"
          class="menu-close-btn"
          aria-label="Tutup menu navigasi"
          @click="closeMenu"
        >
          Tutup
        </button>
      </div>

      <div class="menu-sheet-body">
        <div class="menu-action-banner">
          <a
            :href="ADMISSION_URL"
            target="_blank"
            rel="noopener noreferrer"
            class="menu-primary-cta"
            @click="closeMenu"
          >
            Daftar Santri Baru (PPDB)
          </a>
          <a
            :href="ssoService.accountsUrl('/')"
            class="menu-secondary-cta"
            @click="closeMenu"
          >
            Masuk Portal Staf (241 Akun)
          </a>
        </div>

        <div class="menu-columns">
          <nav aria-label="Bagian beranda">
            <p class="menu-col-heading">Jelajahi Profil</p>
            <ul class="menu-link-list">
              <li
                v-for="item in sectionLinks"
                :key="item.to"
              >
                <RouterLink
                  :to="item.to"
                  class="menu-nav-link"
                  @click="closeMenu"
                >
                  {{ item.label }}
                </RouterLink>
              </li>
            </ul>
          </nav>

          <nav aria-label="Kanal informasi">
            <p class="menu-col-heading">Publikasi & Agenda</p>
            <ul class="menu-link-list">
              <li
                v-for="item in portalListings"
                :key="item.to"
              >
                <RouterLink
                  :to="item.to"
                  class="menu-nav-link"
                  @click="closeMenu"
                >
                  {{ item.label }}
                </RouterLink>
              </li>
            </ul>
          </nav>

          <nav
            v-if="normalizedCmsNav.length > 0"
            aria-label="Tautan pilihan madrasah"
          >
            <p class="menu-col-heading">Halaman Madrasah</p>
            <ul class="menu-link-list">
              <li
                v-for="item in normalizedCmsNav"
                :key="item.id"
              >
                <a
                  v-if="item.isExternal"
                  :href="item.href"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="menu-nav-link"
                  @click="closeMenu"
                >
                  {{ item.label }}
                </a>
                <RouterLink
                  v-else
                  :to="item.href"
                  class="menu-nav-link"
                  @click="closeMenu"
                >
                  {{ item.label }}
                </RouterLink>
              </li>
            </ul>
          </nav>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.menu-backdrop {
  position: fixed;
  inset: 0;
  z-index: 60;
  display: flex;
  justify-content: flex-end;
  background-color: rgba(22, 45, 83, 0.55);
}

.menu-sheet {
  width: 100%;
  max-width: 42rem;
  height: 100%;
  overflow-y: auto;
  background-color: #f7f4ec;
  color: #162d53;
  display: flex;
  flex-direction: column;
  box-shadow: -12px 0 36px rgba(22, 45, 83, 0.25);
}

.menu-sheet-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 1.25rem 1.5rem;
  background-color: #162d53;
  color: #ffffff;
}

.menu-sheet-kicker {
  margin: 0;
  font-size: 0.75rem;
  font-weight: 500;
  color: #e2e8f0;
}

.menu-sheet-title {
  margin: 0.2rem 0 0;
  font-size: 1.125rem;
  font-weight: 600;
  color: #ffffff;
}

.menu-close-btn {
  min-height: 2.75rem;
  padding: 0 1rem;
  border-radius: 0.5rem;
  border: 1.5px solid #ffffff;
  background-color: transparent;
  color: #ffffff;
  font-size: 0.875rem;
  font-weight: 600;
  cursor: pointer;
}

.menu-close-btn:hover {
  background-color: #ffffff;
  color: #162d53;
}

.menu-close-btn:focus-visible {
  outline: 2px solid #ffffff;
  outline-offset: 2px;
}

.menu-sheet-body {
  padding: 1.5rem;
  display: flex;
  flex-direction: column;
  gap: 1.75rem;
}

.menu-action-banner {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}

.menu-primary-cta {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 2.75rem;
  padding: 0.625rem 1.25rem;
  border-radius: 0.5rem;
  background-color: #145a46;
  color: #ffffff;
  font-size: 0.9375rem;
  font-weight: 600;
  text-decoration: none;
}

.menu-primary-cta:hover {
  background-color: #0f4737;
}

.menu-secondary-cta {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 2.75rem;
  padding: 0.625rem 1.25rem;
  border-radius: 0.5rem;
  border: 1.5px solid #162d53;
  background-color: #ffffff;
  color: #162d53;
  font-size: 0.9375rem;
  font-weight: 600;
  text-decoration: none;
}

.menu-secondary-cta:hover {
  background-color: #162d53;
  color: #ffffff;
}

.menu-primary-cta:focus-visible,
.menu-secondary-cta:focus-visible,
.menu-nav-link:focus-visible {
  outline: 2px solid #162d53;
  outline-offset: 2px;
}

.menu-columns {
  display: grid;
  grid-template-columns: 1fr;
  gap: 1.5rem;
}

@media (min-width: 640px) {
  .menu-columns {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.menu-col-heading {
  margin: 0 0 0.625rem;
  font-size: 0.75rem;
  font-weight: 600;
  color: #735e22;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.menu-link-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.menu-nav-link {
  display: flex;
  align-items: center;
  min-height: 2.75rem;
  padding: 0.5rem 0.75rem;
  border-radius: 0.5rem;
  color: #162d53;
  font-size: 0.9375rem;
  font-weight: 500;
  text-decoration: none;
}

.menu-nav-link:hover {
  background-color: #ffffff;
  color: #145a46;
}
</style>
