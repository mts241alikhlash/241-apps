<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { ssoService } from '@mts241alikhlash/platform/auth'
import type { PublicNavItem, SchoolIdentitySnapshot } from '../types'
import {
  ADMISSION_URL,
  formatIdentityAddress,
  normalizePublicHref,
} from '../utils/publicLinks'

const props = withDefaults(
  defineProps<{
    navItems?: PublicNavItem[]
    identity?: SchoolIdentitySnapshot | null
  }>(),
  {
    navItems: () => [],
    identity: null,
  },
)

const currentYear = new Date().getFullYear()
const addressText = computed(() => formatIdentityAddress(props.identity))

const defaultNav = [
  { label: 'Beranda', to: '/' },
  { label: 'Berita', to: '/news' },
  { label: 'Artikel', to: '/articles' },
  { label: 'Pengumuman', to: '/announcements' },
  { label: 'Agenda', to: '/agenda' },
  { label: 'Galeri', to: '/gallery' },
]

const defaultHrefSet = new Set(defaultNav.map((item) => item.to))

const extraNav = computed(() =>
  props.navItems
    .map((item) => ({
      ...item,
      href: normalizePublicHref(item.href, item.isExternal),
    }))
    .filter((item) => item.isExternal || !defaultHrefSet.has(item.href)),
)
</script>

<template>
  <footer class="landing-footer">
    <div class="footer-inner">
      <div class="footer-grid">
        <div class="footer-brand-col">
          <div class="footer-brand-head">
            <img
              src="/logo.webp"
              alt="Logo MTs Persis 241 Al-Ikhlash"
              width="40"
              height="40"
              loading="lazy"
              class="footer-logo"
            />
            <div>
              <p class="footer-brand-name">
                {{ identity?.name ?? 'MTs Persis 241 Al-Ikhlash' }}
              </p>
              <p
                v-if="identity?.nsm || identity?.npsn"
                class="footer-brand-ids"
              >
                <span v-if="identity?.nsm">NSM {{ identity.nsm }}</span>
                <span v-if="identity?.nsm && identity?.npsn"> · </span>
                <span v-if="identity?.npsn">NPSN {{ identity.npsn }}</span>
              </p>
            </div>
          </div>
          <p
            v-if="addressText"
            class="footer-address"
          >
            {{ addressText }}
          </p>
          <p
            v-if="identity?.phone || identity?.email"
            class="footer-contact-meta"
          >
            <span v-if="identity?.phone">{{ identity.phone }}</span>
            <span v-if="identity?.phone && identity?.email"> · </span>
            <span v-if="identity?.email">{{ identity.email }}</span>
          </p>
        </div>

        <nav
          aria-labelledby="footer-nav-heading"
          class="footer-col"
        >
          <h2
            id="footer-nav-heading"
            class="footer-col-heading"
          >
            Navigasi Halaman
          </h2>
          <ul class="footer-link-list">
            <li
              v-for="item in defaultNav"
              :key="item.to"
            >
              <RouterLink
                :to="item.to"
                class="footer-link"
              >
                {{ item.label }}
              </RouterLink>
            </li>
            <li
              v-for="item in extraNav"
              :key="item.id"
            >
              <a
                v-if="item.isExternal"
                :href="item.href"
                target="_blank"
                rel="noopener noreferrer"
                class="footer-link"
              >
                {{ item.label }}
              </a>
              <RouterLink
                v-else
                :to="item.href"
                class="footer-link"
              >
                {{ item.label }}
              </RouterLink>
            </li>
          </ul>
        </nav>

        <nav
          aria-labelledby="footer-services-heading"
          class="footer-col"
        >
          <h2
            id="footer-services-heading"
            class="footer-col-heading"
          >
            Layanan 241 Apps
          </h2>
          <ul class="footer-link-list">
            <li>
              <a
                :href="ADMISSION_URL"
                target="_blank"
                rel="noopener noreferrer"
                class="footer-link"
              >
                Penerimaan Santri Baru (PPDB)
              </a>
            </li>
            <li>
              <a
                :href="ssoService.accountsUrl('/')"
                class="footer-link"
              >
                Portal Staf (241 Akun)
              </a>
            </li>
          </ul>
        </nav>
      </div>

      <p class="footer-copyright">
        &copy; {{ currentYear }} MTs Persis 241 Al-Ikhlash
      </p>
    </div>
  </footer>
</template>

<style scoped>
.landing-footer {
  background-color: #f7f4ec;
  border-top: 1px solid rgba(22, 45, 83, 0.16);
  color: #162d53;
}

.footer-inner {
  max-width: 78rem;
  margin: 0 auto;
  padding: 2.5rem 1rem 2rem;
  display: flex;
  flex-direction: column;
  gap: 2rem;
}

@media (min-width: 640px) {
  .footer-inner {
    padding: 3rem 1.5rem 2rem;
  }
}

.footer-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 2rem;
}

@media (min-width: 768px) {
  .footer-grid {
    grid-template-columns: 1.5fr 1fr 1fr;
  }
}

.footer-brand-col {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.footer-brand-head {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.footer-logo {
  width: 2.5rem;
  height: 2.5rem;
  object-fit: contain;
}

.footer-brand-name {
  margin: 0;
  font-size: 1rem;
  font-weight: 600;
  color: #162d53;
}

.footer-brand-ids {
  margin: 0.125rem 0 0;
  font-size: 0.8125rem;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  color: #735e22;
}

.footer-address,
.footer-contact-meta {
  margin: 0;
  max-width: 26rem;
  font-size: 0.875rem;
  line-height: 1.6;
  color: #334155;
}

.footer-col-heading {
  margin: 0 0 0.75rem;
  font-size: 0.75rem;
  font-weight: 600;
  color: #735e22;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.footer-link-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.footer-link {
  display: inline-flex;
  align-items: center;
  min-height: 2.75rem;
  color: #162d53;
  font-size: 0.875rem;
  font-weight: 500;
  text-decoration: none;
}

.footer-link:hover {
  color: #145a46;
  text-decoration: underline;
  text-underline-offset: 4px;
}

.footer-link:focus-visible {
  outline: 2px solid #162d53;
  outline-offset: 2px;
}

.footer-copyright {
  margin: 0;
  padding-top: 1.5rem;
  border-top: 1px solid rgba(22, 45, 83, 0.14);
  font-size: 0.8125rem;
  color: #334155;
}
</style>
