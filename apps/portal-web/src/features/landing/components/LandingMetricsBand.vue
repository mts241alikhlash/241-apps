<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type {
  SchoolAcademicSnapshot,
  SchoolHrSnapshot,
  SchoolStudentSnapshot,
} from '../types'

const props = defineProps<{
  student: SchoolStudentSnapshot | null
  hr: SchoolHrSnapshot | null
  academic: SchoolAcademicSnapshot | null
}>()

interface MetricTile {
  id: string
  value: number
  label: string
  detail: string
  target: string
}

const metrics = computed<MetricTile[]>(() => {
  const list: MetricTile[] = []

  if (props.student) {
    list.push({
      id: 'students',
      value: props.student.activeStudentCount,
      label: 'Santri aktif',
      detail:
        props.student.graduatedStudentCount > 0
          ? `${props.student.graduatedStudentCount} alumni tercatat`
          : 'Terdaftar aktif di SIAKAD',
      target: '#profil',
    })
  }

  if (props.hr) {
    list.push({
      id: 'teachers',
      value: props.hr.teacherCount,
      label: 'Guru pendidik',
      detail: `${props.hr.totalEmployees} total pegawai aktif`,
      target: '#profil',
    })
  }

  if (props.academic) {
    list.push({
      id: 'classrooms',
      value: props.academic.classroomCount,
      label: 'Rombel aktif',
      detail: props.academic.academicYear?.name
        ? `Tahun Ajaran ${props.academic.academicYear.name}`
        : 'Rombongan belajar berjalan',
      target: '#kurikulum',
    })
    list.push({
      id: 'subjects',
      value: props.academic.subjectCount,
      label: 'Mata pelajaran',
      detail:
        props.academic.primaryCurriculumName ?? 'Struktur kurikulum aktif',
      target: '#kurikulum',
    })
    list.push({
      id: 'extracurriculars',
      value: props.academic.extracurriculars.length,
      label: 'Ekstrakurikuler',
      detail: 'Pembinaan minat dan bakat',
      target: '#kurikulum',
    })
  }

  return list
})

const bandRef = ref<HTMLElement | null>(null)
const displayValues = ref<Record<string, number>>({})
let rafId: number | null = null
let observer: IntersectionObserver | null = null
let animatedOnce = false

function isReducedMotion(): boolean {
  if (
    typeof window === 'undefined' ||
    typeof window.matchMedia !== 'function'
  ) {
    return false
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function setFinalValues() {
  const next: Record<string, number> = {}
  for (const item of metrics.value) {
    next[item.id] = item.value
  }
  displayValues.value = next
}

function animateCountUp() {
  if (animatedOnce || metrics.value.length === 0) return
  animatedOnce = true

  if (isReducedMotion() || typeof window === 'undefined') {
    setFinalValues()
    return
  }

  const duration = 650
  const start = performance.now()
  const targets = metrics.value.map((item) => ({ ...item }))

  const step = (now: number) => {
    const elapsed = now - start
    const progress = Math.min(1, elapsed / duration)
    const eased = 1 - Math.pow(1 - progress, 3)

    const next: Record<string, number> = {}
    for (const item of targets) {
      next[item.id] = Math.round(item.value * eased)
    }
    displayValues.value = next

    if (progress < 1) {
      rafId = window.requestAnimationFrame(step)
    } else {
      rafId = null
      setFinalValues()
    }
  }

  rafId = window.requestAnimationFrame(step)
}

function scrollToSection(target: string) {
  if (typeof document === 'undefined') return
  const el = document.querySelector(target)
  if (el && typeof el.scrollIntoView === 'function') {
    el.scrollIntoView({
      behavior: isReducedMotion() ? 'auto' : 'smooth',
      block: 'start',
    })
  }
}

watch(metrics, () => {
  if (animatedOnce || isReducedMotion()) {
    setFinalValues()
  }
})

onMounted(() => {
  setFinalValues()
  if (metrics.value.length === 0) return

  if (isReducedMotion()) {
    animatedOnce = true
    return
  }

  if (typeof IntersectionObserver !== 'undefined' && bandRef.value) {
    observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          animateCountUp()
          observer?.disconnect()
          observer = null
        }
      },
      { threshold: 0.25 },
    )
    observer.observe(bandRef.value)
  }
})

onBeforeUnmount(() => {
  if (rafId !== null && typeof window !== 'undefined') {
    window.cancelAnimationFrame(rafId)
  }
  observer?.disconnect()
  observer = null
})
</script>

<template>
  <section
    v-if="metrics.length > 0"
    ref="bandRef"
    class="metrics-band"
    aria-label="Statistik langsung madrasah"
  >
    <div class="metrics-inner">
      <button
        v-for="item in metrics"
        :key="item.id"
        type="button"
        class="metric-tile"
        @click="scrollToSection(item.target)"
      >
        <span class="metric-value">
          {{ displayValues[item.id] ?? item.value }}
        </span>
        <span class="metric-label">{{ item.label }}</span>
        <span class="metric-detail">{{ item.detail }}</span>
      </button>
    </div>
  </section>
</template>

<style scoped>
.metrics-band {
  background-color: #162d53;
  color: #ffffff;
  padding: 2rem 1rem;
}

@media (min-width: 640px) {
  .metrics-band {
    padding: 2.5rem 1.5rem;
  }
}

.metrics-inner {
  max-width: 78rem;
  margin: 0 auto;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(11.5rem, 1fr));
  gap: 0.875rem;
}

.metric-tile {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  gap: 0.25rem;
  min-height: 5.5rem;
  padding: 1rem 1.125rem;
  border-radius: 0.75rem;
  border: 1px solid rgba(226, 232, 240, 0.28);
  background-color: rgba(255, 255, 255, 0.06);
  color: #ffffff;
  text-align: left;
  cursor: pointer;
}

.metric-tile:hover {
  background-color: #145a46;
  border-color: #ffffff;
}

.metric-tile:focus-visible {
  outline: 2px solid #ffffff;
  outline-offset: 2px;
}

.metric-value {
  font-size: clamp(1.75rem, 3vw, 2.25rem);
  font-weight: 600;
  line-height: 1.1;
  font-variant-numeric: tabular-nums;
  color: #ffffff;
}

.metric-label {
  font-size: 0.9375rem;
  font-weight: 600;
  color: #f7f4ec;
}

.metric-detail {
  font-size: 0.75rem;
  color: #e2e8f0;
}
</style>
