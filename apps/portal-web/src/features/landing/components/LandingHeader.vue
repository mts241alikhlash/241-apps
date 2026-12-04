<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import type { PublicNavItem, PublicSchoolProfile } from '../types'
import { ADMISSION_URL, normalizePublicHref } from '../utils/publicLinks'
import LandingMenuModal from './LandingMenuModal.vue'
import LandingSearchModal from './LandingSearchModal.vue'

const props = withDefaults(
  defineProps<{
    navItems?: PublicNavItem[]
    profile?: PublicSchoolProfile | null
  }>(),
  {
    navItems: () => [],
    profile: null,
  },
)

const isSearchOpen = ref(false)
const isMenuOpen = ref(false)

const DEFAULT_TOP_NAV: PublicNavItem[] = [
  { id: 'home', label: 'Beranda', href: '/', isExternal: false },
  { id: 'news', label: 'Berita', href: '/news', isExternal: false },
  {
    id: 'announcements',
    label: 'Pengumuman',
    href: '/announcements',
    isExternal: false,
  },
  { id: 'agenda', label: 'Agenda', href: '/agenda', isExternal: false },
  { id: 'gallery', label: 'Galeri', href: '/gallery', isExternal: false },
]

const topNav = computed(() => {
  const source = props.navItems.length > 0 ? props.navItems : DEFAULT_TOP_NAV
  return source.slice(0, 5).map((item) => ({
    ...item,
    href: normalizePublicHref(item.href, item.isExternal),
  }))
})

const schoolName = computed(
  () => props.profile?.identity?.name ?? 'MTs Persis 241 Al-Ikhlash',
)

function openSearch() {
  isMenuOpen.value = false
  isSearchOpen.value = true
}

function openMenu() {
  isSearchOpen.value = false
  isMenuOpen.value = true
}

function handleShortcut(event: KeyboardEvent) {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault()
    openSearch()
  }
}

onMounted(() => {
  if (typeof window !== 'undefined') {
    window.addEventListener('keydown', handleShortcut)
  }
})

onBeforeUnmount(() => {
  if (typeof window !== 'undefined') {
    window.removeEventListener('keydown', handleShortcut)
  }
})
</script>

<template>
  <header class="landing-header">
    <div class="landing-header-inner">
      <RouterLink
        to="/"
        class="brand-link"
      >
        <img
          src="/logo.webp"
          alt="Logo MTs Persis 241 Al-Ikhlash"
          width="40"
          height="40"
          class="brand-logo"
        />
        <span class="brand-text">
          <span class="brand-name">{{ schoolName }}</span>
          <span class="brand-sub">Situs Resmi Madrasah</span>
        </span>
      </RouterLink>

      <nav
        class="desktop-nav"
        aria-label="Navigasi utama"
      >
        <template
          v-for="item in topNav"
          :key="item.id"
        >
          <a
            v-if="item.isExternal"
            :href="item.href"
            target="_blank"
            rel="noopener noreferrer"
            class="desktop-nav-link"
          >
            {{ item.label }}
          </a>
          <RouterLink
            v-else
            :to="item.href"
            class="desktop-nav-link"
            active-class="desktop-nav-link--active"
          >
            {{ item.label }}
          </RouterLink>
        </template>
      </nav>

      <div class="header-actions">
        <button
          type="button"
          class="header-action-btn"
          aria-label="Cari cepat"
          @click="openSearch"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <circle
              cx="11"
              cy="11"
              r="8"
            />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <span class="search-label-short">Cari</span>
          <span class="search-label-full">Cari cepat</span>
        </button>

        <button
          type="button"
          class="header-action-btn"
          aria-haspopup="dialog"
          :aria-expanded="isMenuOpen"
          @click="openMenu"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            aria-hidden="true"
          >
            <path d="M4 7h16M4 12h16M4 17h16" />
          </svg>
          <span>Menu</span>
        </button>

        <a
          :href="ADMISSION_URL"
          target="_blank"
          rel="noopener noreferrer"
          class="header-ppdb-btn"
        >
          Daftar PPDB
        </a>
      </div>
    </div>

    <LandingSearchModal
      :open="isSearchOpen"
      :profile="profile"
      @close="isSearchOpen = false"
    />

    <LandingMenuModal
      :open="isMenuOpen"
      :nav-items="navItems"
      :identity="profile?.identity ?? null"
      @close="isMenuOpen = false"
    />
  </header>
</template>

<style scoped>
.landing-header {
  position: sticky;
  top: 0;
  z-index: 40;
  background-color: #f7f4ec;
  border-bottom: 1px solid rgba(22, 45, 83, 0.14);
}

.landing-header-inner {
  max-width: 78rem;
  margin: 0 auto;
  padding: 0.625rem 1rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}

@media (min-width: 640px) {
  .landing-header-inner {
    padding: 0.75rem 1.5rem;
  }
}

.brand-link {
  display: inline-flex;
  align-items: center;
  gap: 0.625rem;
  min-height: 2.75rem;
  min-width: 0;
  color: #162d53;
  text-decoration: none;
  border-radius: 0.5rem;
}

.brand-link:focus-visible,
.desktop-nav-link:focus-visible,
.header-action-btn:focus-visible,
.header-ppdb-btn:focus-visible {
  outline: 2px solid #162d53;
  outline-offset: 2px;
}

.brand-logo {
  width: 2.375rem;
  height: 2.375rem;
  object-fit: contain;
  flex-shrink: 0;
}

.brand-text {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.brand-name {
  font-size: 0.9375rem;
  font-weight: 600;
  line-height: 1.25;
  color: #162d53;
}

.brand-sub {
  font-size: 0.75rem;
  color: #735e22;
  font-weight: 500;
}

@media (max-width: 479px) {
  .brand-name {
    font-size: 0.8125rem;
  }
  .brand-sub {
    display: none;
  }
}

.desktop-nav {
  display: none;
}

@media (min-width: 1024px) {
  .desktop-nav {
    display: flex;
    align-items: center;
    gap: 0.25rem;
  }
}

.desktop-nav-link {
  display: inline-flex;
  align-items: center;
  min-height: 2.75rem;
  padding: 0.5rem 0.75rem;
  border-radius: 0.5rem;
  font-size: 0.875rem;
  font-weight: 500;
  color: #334155;
  text-decoration: none;
}

.desktop-nav-link:hover,
.desktop-nav-link--active {
  color: #162d53;
  background-color: #ffffff;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-shrink: 0;
}

.header-action-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.375rem;
  min-height: 2.75rem;
  padding: 0.5rem 0.75rem;
  border-radius: 0.5rem;
  border: 1.5px solid #64748b;
  background-color: #ffffff;
  color: #162d53;
  font-size: 0.875rem;
  font-weight: 500;
  cursor: pointer;
}

.header-action-btn:hover {
  border-color: #162d53;
  background-color: #ffffff;
}

.search-label-full {
  display: none;
}

@media (min-width: 640px) {
  .search-label-short {
    display: none;
  }
  .search-label-full {
    display: inline;
  }
}

.header-ppdb-btn {
  display: none;
}

@media (min-width: 640px) {
  .header-ppdb-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: 2.75rem;
    padding: 0.5rem 1rem;
    border-radius: 0.5rem;
    background-color: #145a46;
    color: #ffffff;
    font-size: 0.875rem;
    font-weight: 600;
    text-decoration: none;
  }

  .header-ppdb-btn:hover {
    background-color: #0f4737;
  }
}
</style>
