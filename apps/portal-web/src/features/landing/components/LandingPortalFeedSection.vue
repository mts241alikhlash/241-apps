<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import type { PublicAgendaEntry } from '@/features/agenda'
import type { PublicAlbumSummary } from '@/features/gallery'
import type { PostSummary } from '@/features/post'
import type { LandingHomepageItem, LandingHomepageSection } from '../types'
import { postPublicPath } from '../utils/publicLinks'

const props = defineProps<{
  sections: LandingHomepageSection[]
  loading: boolean
  unavailable: boolean
}>()

const emit = defineEmits<{
  retry: []
}>()

const SECTION_META: Record<string, { title: string; href: string }> = {
  berita: { title: 'Berita Terbaru', href: '/news' },
  pengumuman: { title: 'Pengumuman Resmi', href: '/announcements' },
  agenda: { title: 'Agenda Terdekat', href: '/agenda' },
  galeri: { title: 'Galeri Kegiatan', href: '/gallery' },
}

const populatedSections = computed(() =>
  [...props.sections]
    .sort((a, b) => a.displayOrder - b.displayOrder)
    .filter((section) => section.items.length > 0)
    .map((section) => {
      const meta = SECTION_META[section.key] ?? {
        title: section.key,
        href: '/news',
      }
      return {
        ...section,
        title: meta.title,
        viewAllHref: meta.href,
        featured: section.items[0],
        rest: section.items.slice(1),
      }
    }),
)

function itemHref(
  kind: LandingHomepageSection['kind'],
  item: LandingHomepageItem,
): string {
  if (kind === 'agenda') {
    return `/agenda/${(item as PublicAgendaEntry).slug}`
  }
  if (kind === 'album') {
    return `/gallery/${(item as PublicAlbumSummary).slug}`
  }
  const post = item as PostSummary
  return postPublicPath(post.type, post.slug)
}

function itemCover(item: LandingHomepageItem): string | null {
  return 'coverImageUrl' in item ? (item.coverImageUrl ?? null) : null
}

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'long',
    timeZone: 'Asia/Jakarta',
  }).format(new Date(iso))
}

function itemMetaText(
  kind: LandingHomepageSection['kind'],
  item: LandingHomepageItem,
): string {
  if (kind === 'agenda') {
    const entry = item as PublicAgendaEntry
    return `${formatDate(entry.startTime)} · ${entry.location}`
  }
  if (kind === 'album') {
    const album = item as PublicAlbumSummary
    return `${formatDate(album.eventDate)} · ${album.photoCount} foto`
  }
  const post = item as PostSummary
  return formatDate(post.publishedAt)
}

function itemSummaryText(
  kind: LandingHomepageSection['kind'],
  item: LandingHomepageItem,
): string {
  if (kind === 'agenda') {
    return (item as PublicAgendaEntry).location
  }
  if (kind === 'album') {
    return (item as PublicAlbumSummary).description ?? ''
  }
  return (item as PostSummary).summary
}
</script>

<template>
  <section
    id="kabar"
    class="feed-section"
    aria-labelledby="portal-feed-heading"
  >
    <div class="feed-inner">
      <div class="feed-head">
        <div>
          <p class="feed-kicker">Publikasi & Agenda Madrasah</p>
          <h2
            id="portal-feed-heading"
            class="feed-heading"
          >
            Kabar, Pengumuman & Dokumentasi Terbaru
          </h2>
        </div>
      </div>

      <div
        v-if="loading"
        role="status"
        class="feed-state"
      >
        Memuat kabar dan agenda terbaru...
      </div>

      <div
        v-else-if="unavailable"
        class="feed-state"
      >
        <p>Kabar dan agenda portal sedang tidak dapat dimuat.</p>
        <button
          type="button"
          class="feed-retry-btn"
          @click="emit('retry')"
        >
          Muat ulang
        </button>
      </div>

      <div
        v-else-if="populatedSections.length === 0"
        class="feed-state"
      >
        <p>
          Belum ada berita, pengumuman, agenda, atau galeri yang diterbitkan.
        </p>
        <div class="feed-empty-links">
          <RouterLink
            to="/news"
            class="feed-all-link"
          >
            Buka Arsip Berita
          </RouterLink>
          <RouterLink
            to="/agenda"
            class="feed-all-link"
          >
            Buka Arsip Agenda
          </RouterLink>
        </div>
      </div>

      <div
        v-else
        class="feed-groups"
      >
        <div
          v-for="section in populatedSections"
          :key="section.key"
          class="feed-group"
        >
          <div class="feed-group-head">
            <h3 class="feed-group-title">{{ section.title }}</h3>
            <RouterLink
              :to="section.viewAllHref"
              class="feed-all-link"
            >
              Lihat semua
            </RouterLink>
          </div>

          <div
            class="feed-layout"
            :class="{ 'feed-layout--with-list': section.rest.length > 0 }"
          >
            <RouterLink
              :to="itemHref(section.kind, section.featured)"
              class="feed-featured-card"
            >
              <img
                v-if="itemCover(section.featured)"
                :src="itemCover(section.featured)!"
                :alt="section.featured.title"
                width="640"
                height="360"
                loading="lazy"
                class="feed-featured-img"
              />
              <div class="feed-featured-body">
                <p class="feed-item-date">
                  {{ itemMetaText(section.kind, section.featured) }}
                </p>
                <h4 class="feed-featured-title">
                  {{ section.featured.title }}
                </h4>
                <p
                  v-if="itemSummaryText(section.kind, section.featured)"
                  class="feed-featured-summary"
                >
                  {{ itemSummaryText(section.kind, section.featured) }}
                </p>
              </div>
            </RouterLink>

            <ul
              v-if="section.rest.length > 0"
              class="feed-compact-list"
            >
              <li
                v-for="item in section.rest"
                :key="item.id"
              >
                <RouterLink
                  :to="itemHref(section.kind, item)"
                  class="feed-compact-link"
                >
                  <span class="feed-item-date">
                    {{ itemMetaText(section.kind, item) }}
                  </span>
                  <span class="feed-compact-title">{{ item.title }}</span>
                </RouterLink>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.feed-section {
  background-color: #f7f4ec;
  padding: 3rem 1rem;
}

@media (min-width: 640px) {
  .feed-section {
    padding: 4rem 1.5rem;
  }
}

.feed-inner {
  max-width: 78rem;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 2rem;
}

.feed-kicker {
  margin: 0;
  font-size: 0.8125rem;
  font-weight: 500;
  color: #735e22;
}

.feed-heading {
  margin: 0.25rem 0 0;
  font-size: clamp(1.5rem, 3vw, 2.25rem);
  font-weight: 600;
  color: #162d53;
}

.feed-state {
  padding: 1.5rem;
  border-radius: 1rem;
  background-color: #ffffff;
  border: 1px solid rgba(22, 45, 83, 0.14);
  color: #334155;
  font-size: 0.9375rem;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.75rem;
}

.feed-state p {
  margin: 0;
}

.feed-empty-links {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}

.feed-retry-btn {
  min-height: 2.75rem;
  padding: 0.5rem 1.125rem;
  border-radius: 0.5rem;
  border: none;
  background-color: #145a46;
  color: #ffffff;
  font-size: 0.875rem;
  font-weight: 600;
  cursor: pointer;
}

.feed-retry-btn:hover {
  background-color: #0f4737;
}

.feed-groups {
  display: flex;
  flex-direction: column;
  gap: 2.25rem;
}

.feed-group {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.feed-group-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}

.feed-group-title {
  margin: 0;
  font-size: 1.25rem;
  font-weight: 600;
  color: #162d53;
}

.feed-all-link {
  display: inline-flex;
  align-items: center;
  min-height: 2.75rem;
  padding: 0 0.875rem;
  border-radius: 0.5rem;
  border: 1.5px solid #162d53;
  background-color: #ffffff;
  color: #162d53;
  font-size: 0.875rem;
  font-weight: 600;
  text-decoration: none;
}

.feed-all-link:hover {
  background-color: #162d53;
  color: #ffffff;
}

.feed-layout {
  display: grid;
  grid-template-columns: 1fr;
  gap: 1.25rem;
}

@media (min-width: 1024px) {
  .feed-layout--with-list {
    grid-template-columns: 1.1fr 0.9fr;
  }
}

.feed-featured-card {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border-radius: 1rem;
  border: 1px solid rgba(22, 45, 83, 0.14);
  background-color: #ffffff;
  color: #162d53;
  text-decoration: none;
}

.feed-featured-card:hover {
  border-color: #145a46;
}

.feed-featured-img {
  width: 100%;
  height: auto;
  aspect-ratio: 16 / 9;
  object-fit: cover;
}

.feed-featured-body {
  padding: 1.25rem;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.feed-item-date {
  margin: 0;
  font-size: 0.75rem;
  font-weight: 500;
  color: #735e22;
}

.feed-featured-title {
  margin: 0;
  font-size: 1.125rem;
  font-weight: 600;
  line-height: 1.35;
  color: #162d53;
}

.feed-featured-summary {
  margin: 0;
  font-size: 0.9375rem;
  line-height: 1.6;
  color: #334155;
}

.feed-compact-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.feed-compact-link {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  min-height: 2.75rem;
  padding: 1rem 1.125rem;
  border-radius: 0.875rem;
  border: 1px solid rgba(22, 45, 83, 0.14);
  background-color: #ffffff;
  color: #162d53;
  text-decoration: none;
}

.feed-compact-link:hover {
  border-color: #145a46;
}

.feed-compact-title {
  font-size: 0.9375rem;
  font-weight: 600;
  line-height: 1.4;
  color: #162d53;
}

.feed-retry-btn:focus-visible,
.feed-all-link:focus-visible,
.feed-featured-card:focus-visible,
.feed-compact-link:focus-visible {
  outline: 2px solid #162d53;
  outline-offset: 2px;
}
</style>
