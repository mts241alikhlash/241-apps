<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type {
  SchoolAcademicExtracurricular,
  SchoolAcademicGrade,
  SchoolAcademicSnapshot,
} from '../types'

const props = defineProps<{
  academic: SchoolAcademicSnapshot | null
  loading: boolean
  error: boolean
}>()

const emit = defineEmits<{
  retry: []
}>()

const keyword = ref('')
const activeTabId = ref<string>('')
const userSelectedTab = ref(false)

const sortedGrades = computed<SchoolAcademicGrade[]>(() => {
  if (!props.academic) return []
  return [...props.academic.grades].sort((a, b) => a.level - b.level)
})

const tabs = computed(() => {
  const gradeTabs = sortedGrades.value.map((grade) => ({
    id: grade.id,
    label: grade.name,
  }))
  return [...gradeTabs, { id: 'ekstrakurikuler', label: 'Ekstrakurikuler' }]
})

function selectTab(id: string) {
  userSelectedTab.value = true
  activeTabId.value = id
}

watch(
  sortedGrades,
  (grades) => {
    if (grades.length === 0) {
      activeTabId.value = 'ekstrakurikuler'
      return
    }
    if (!userSelectedTab.value) {
      activeTabId.value = grades[0].id
      return
    }
    const stillExists =
      activeTabId.value === 'ekstrakurikuler' ||
      grades.some((grade) => grade.id === activeTabId.value)
    if (!stillExists) {
      activeTabId.value = grades[0].id
    }
  },
  { immediate: true },
)

const normalizedKeyword = computed(() => keyword.value.trim().toLowerCase())

const activeGrade = computed<SchoolAcademicGrade | null>(() => {
  if (activeTabId.value === 'ekstrakurikuler') return null
  return (
    sortedGrades.value.find((grade) => grade.id === activeTabId.value) ?? null
  )
})

const filteredSubjectGroups = computed(() => {
  if (!activeGrade.value) return []
  const needle = normalizedKeyword.value
  return activeGrade.value.subjectGroups
    .map((group) => {
      if (!needle) return group
      const groupMatches = group.label.toLowerCase().includes(needle)
      const subjects = groupMatches
        ? group.subjects
        : group.subjects.filter((subject) =>
            `${subject.name} ${subject.code ?? ''}`
              .toLowerCase()
              .includes(needle),
          )
      return { ...group, subjects }
    })
    .filter((group) => group.subjects.length > 0)
})

const filteredExtracurriculars = computed<SchoolAcademicExtracurricular[]>(
  () => {
    const extras = props.academic?.extracurriculars ?? []
    const needle = normalizedKeyword.value
    if (!needle) return extras
    return extras.filter((item) =>
      `${item.name} ${item.description ?? ''}`.toLowerCase().includes(needle),
    )
  },
)

const hasData = computed(
  () =>
    props.academic !== null &&
    (props.academic.grades.length > 0 ||
      props.academic.extracurriculars.length > 0),
)
</script>

<template>
  <section
    id="kurikulum"
    class="curriculum-section"
    aria-labelledby="curriculum-heading"
  >
    <div class="curriculum-inner">
      <div class="curriculum-head">
        <div>
          <p class="curriculum-kicker">
            {{
              academic?.primaryCurriculumName
                ? `Struktur ${academic.primaryCurriculumName}`
                : 'Struktur Pembelajaran'
            }}
          </p>
          <h2
            id="curriculum-heading"
            class="curriculum-heading"
          >
            Eksplorasi Kurikulum & Ekstrakurikuler
          </h2>
          <p
            v-if="academic?.classrooms.length"
            class="curriculum-meta"
          >
            Rombongan belajar aktif: {{ academic.classrooms.join(', ') }}
          </p>
        </div>
      </div>

      <div
        v-if="loading"
        role="status"
        class="curriculum-state"
      >
        <p class="state-title">Memuat struktur kurikulum madrasah...</p>
        <div class="skeleton-grid">
          <div class="skeleton-bar" />
          <div class="skeleton-bar" />
          <div class="skeleton-bar" />
        </div>
      </div>

      <div
        v-else-if="error"
        class="curriculum-state curriculum-state--error"
      >
        <p class="state-title">
          Data kurikulum sedang tidak dapat dimuat dari layanan akademik.
        </p>
        <button
          type="button"
          class="state-retry-btn"
          @click="emit('retry')"
        >
          Muat ulang
        </button>
      </div>

      <div
        v-else-if="!hasData"
        class="curriculum-state"
      >
        <p class="state-title">
          Data kurikulum belum tersedia untuk tahun ajaran berjalan.
        </p>
        <p class="state-subtitle">
          Informasi mata pelajaran dan ekstrakurikuler akan muncul otomatis
          setelah disinkronkan oleh layanan akademik.
        </p>
      </div>

      <div
        v-else
        class="curriculum-explorer"
      >
        <div class="explorer-toolbar">
          <div
            role="tablist"
            aria-label="Tingkat kelas dan ekstrakurikuler"
            class="explorer-tabs"
          >
            <button
              v-for="tab in tabs"
              :key="tab.id"
              type="button"
              role="tab"
              :aria-selected="activeTabId === tab.id"
              class="explorer-tab"
              :class="{ 'explorer-tab--active': activeTabId === tab.id }"
              @click="selectTab(tab.id)"
            >
              {{ tab.label }}
            </button>
          </div>

          <div class="explorer-filter">
            <label
              for="curriculum-filter"
              class="filter-label"
            >
              Saring mata pelajaran atau ekstrakurikuler
            </label>
            <div class="filter-input-row">
              <input
                id="curriculum-filter"
                v-model="keyword"
                type="search"
                class="filter-input"
                placeholder="Cari mapel, kode, atau ekskul..."
              />
              <button
                v-if="keyword.length > 0"
                type="button"
                class="filter-clear-btn"
                @click="keyword = ''"
              >
                Reset
              </button>
            </div>
          </div>
        </div>

        <div
          role="tabpanel"
          class="explorer-panel"
        >
          <template v-if="activeTabId === 'ekstrakurikuler'">
            <div
              v-if="filteredExtracurriculars.length === 0"
              class="panel-empty"
            >
              <p v-if="normalizedKeyword">
                Tidak ada ekstrakurikuler yang cocok dengan "{{ keyword }}".
              </p>
              <p v-else>Belum ada kegiatan ekstrakurikuler aktif.</p>
            </div>
            <ul
              v-else
              class="extra-grid"
            >
              <li
                v-for="extra in filteredExtracurriculars"
                :key="extra.id"
                class="extra-card"
              >
                <h3 class="extra-name">{{ extra.name }}</h3>
                <p
                  v-if="extra.description"
                  class="extra-desc"
                >
                  {{ extra.description }}
                </p>
              </li>
            </ul>
          </template>

          <template v-else-if="activeGrade">
            <p
              v-if="activeGrade.curriculumName"
              class="grade-curriculum-note"
            >
              {{ activeGrade.name }} menggunakan
              {{ activeGrade.curriculumName }}
            </p>

            <div
              v-if="filteredSubjectGroups.length === 0"
              class="panel-empty"
            >
              <p v-if="normalizedKeyword">
                Tidak ada mata pelajaran di {{ activeGrade.name }} yang cocok
                dengan "{{ keyword }}".
              </p>
              <p v-else>
                Belum ada daftar mata pelajaran untuk {{ activeGrade.name }}.
              </p>
            </div>

            <div
              v-else
              class="subject-groups"
            >
              <div
                v-for="group in filteredSubjectGroups"
                :key="group.label"
                class="subject-group-card"
              >
                <h3 class="subject-group-title">{{ group.label }}</h3>
                <ul class="subject-list">
                  <li
                    v-for="subject in group.subjects"
                    :key="`${subject.code ?? ''}-${subject.name}`"
                    class="subject-item"
                  >
                    <span
                      v-if="subject.code"
                      class="subject-code"
                    >
                      {{ subject.code }}
                    </span>
                    <span class="subject-name">{{ subject.name }}</span>
                  </li>
                </ul>
              </div>
            </div>
          </template>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.curriculum-section {
  background-color: #ffffff;
  padding: 3rem 1rem;
  border-top: 1px solid rgba(22, 45, 83, 0.1);
  border-bottom: 1px solid rgba(22, 45, 83, 0.1);
}

@media (min-width: 640px) {
  .curriculum-section {
    padding: 4rem 1.5rem;
  }
}

.curriculum-inner {
  max-width: 78rem;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 1.75rem;
}

.curriculum-kicker {
  margin: 0;
  font-size: 0.8125rem;
  font-weight: 500;
  color: #735e22;
}

.curriculum-heading {
  margin: 0.25rem 0 0;
  font-size: clamp(1.5rem, 3vw, 2.25rem);
  font-weight: 600;
  color: #162d53;
}

.curriculum-meta {
  margin: 0.5rem 0 0;
  font-size: 0.9375rem;
  color: #334155;
}

.curriculum-state {
  padding: 1.5rem;
  border-radius: 1rem;
  background-color: #f7f4ec;
  border: 1px solid rgba(22, 45, 83, 0.14);
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.75rem;
}

.state-title {
  margin: 0;
  font-size: 0.9375rem;
  font-weight: 600;
  color: #162d53;
}

.state-subtitle {
  margin: 0;
  font-size: 0.875rem;
  color: #334155;
}

.skeleton-grid {
  width: 100%;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr));
  gap: 0.75rem;
}

.skeleton-bar {
  height: 4.5rem;
  border-radius: 0.75rem;
  background-color: #e2e8f0;
}

.state-retry-btn {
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

.state-retry-btn:hover {
  background-color: #0f4737;
}

.curriculum-explorer {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.explorer-toolbar {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

@media (min-width: 1024px) {
  .explorer-toolbar {
    flex-direction: row;
    align-items: flex-end;
    justify-content: space-between;
  }
}

.explorer-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.explorer-tab {
  min-height: 2.75rem;
  padding: 0.5rem 1rem;
  border-radius: 0.5rem;
  border: 1.5px solid #64748b;
  background-color: #ffffff;
  color: #162d53;
  font-size: 0.875rem;
  font-weight: 600;
  cursor: pointer;
}

.explorer-tab:hover {
  border-color: #162d53;
  background-color: #f7f4ec;
}

.explorer-tab--active {
  border-color: #145a46;
  background-color: #145a46;
  color: #ffffff;
}

.explorer-tab--active:hover {
  background-color: #0f4737;
  border-color: #0f4737;
}

.explorer-filter {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
  min-width: 0;
}

@media (min-width: 1024px) {
  .explorer-filter {
    min-width: 21rem;
  }
}

.filter-label {
  font-size: 0.8125rem;
  font-weight: 500;
  color: #334155;
}

.filter-input-row {
  display: flex;
  gap: 0.5rem;
}

.filter-input {
  flex: 1;
  min-width: 0;
  min-height: 2.75rem;
  padding: 0.5rem 0.875rem;
  border-radius: 0.5rem;
  border: 1.5px solid #64748b;
  background-color: #ffffff;
  color: #162d53;
  font-size: 0.9375rem;
}

.filter-clear-btn {
  min-height: 2.75rem;
  padding: 0.5rem 0.875rem;
  border-radius: 0.5rem;
  border: 1.5px solid #162d53;
  background-color: #ffffff;
  color: #162d53;
  font-size: 0.875rem;
  font-weight: 600;
  cursor: pointer;
}

.explorer-tab:focus-visible,
.filter-input:focus-visible,
.filter-clear-btn:focus-visible,
.state-retry-btn:focus-visible {
  outline: 2px solid #162d53;
  outline-offset: 2px;
}

.grade-curriculum-note {
  margin: 0 0 1rem;
  font-size: 0.875rem;
  font-weight: 500;
  color: #735e22;
}

.panel-empty {
  padding: 1.25rem;
  border-radius: 0.75rem;
  background-color: #f7f4ec;
  color: #334155;
  font-size: 0.9375rem;
}

.panel-empty p {
  margin: 0;
}

.subject-groups {
  display: grid;
  grid-template-columns: 1fr;
  gap: 1.25rem;
}

@media (min-width: 768px) {
  .subject-groups {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.subject-group-card {
  padding: 1.25rem;
  border-radius: 1rem;
  background-color: #f7f4ec;
  border: 1px solid rgba(22, 45, 83, 0.14);
}

.subject-group-title {
  margin: 0 0 0.875rem;
  font-size: 1rem;
  font-weight: 600;
  color: #162d53;
}

.subject-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.subject-item {
  display: flex;
  align-items: baseline;
  gap: 0.625rem;
  padding: 0.5rem 0.75rem;
  border-radius: 0.5rem;
  background-color: #ffffff;
}

.subject-code {
  font-size: 0.75rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: #735e22;
  min-width: 3.25rem;
}

.subject-name {
  font-size: 0.9375rem;
  font-weight: 500;
  color: #162d53;
}

.extra-grid {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(15rem, 1fr));
  gap: 1rem;
}

.extra-card {
  padding: 1.25rem;
  border-radius: 1rem;
  background-color: #f7f4ec;
  border: 1px solid rgba(22, 45, 83, 0.14);
}

.extra-name {
  margin: 0;
  font-size: 1rem;
  font-weight: 600;
  color: #162d53;
}

.extra-desc {
  margin: 0.375rem 0 0;
  font-size: 0.875rem;
  line-height: 1.55;
  color: #334155;
}
</style>
