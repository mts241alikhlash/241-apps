<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  clampBodyToBounds,
  createInitialBodies,
  stepGravityBodies,
  type GravityBody,
  type StageBounds,
} from '../utils/gravityPhysics'

const props = defineProps<{
  pills: string[]
}>()

function detectReducedMotion(): boolean {
  if (
    typeof window === 'undefined' ||
    typeof window.matchMedia !== 'function'
  ) {
    return false
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

const reducedMotion = ref(detectReducedMotion())
const stageRef = ref<HTMLElement | null>(null)
const bodies = ref<GravityBody[]>([])
const stageBounds = ref<StageBounds>({ width: 760, height: 280 })
const hasDropped = ref(false)

let rafId: number | null = null
let lastTimestamp = 0
let observer: IntersectionObserver | null = null
let dragState: {
  id: string
  offsetX: number
  offsetY: number
  startX: number
  startY: number
  lastClientX: number
  lastClientY: number
  lastTime: number
  vx: number
  vy: number
} | null = null

const normalizedPills = computed(() =>
  props.pills
    .map((label, index) => ({
      id: `pill-${index}-${label.slice(0, 16)}`,
      label,
    }))
    .filter((item) => item.label.trim().length > 0),
)

function estimateWidth(label: string, maxWidth = 260): number {
  const clampedMax = Math.max(120, maxWidth)
  return Math.min(clampedMax, Math.max(120, label.length * 8.5 + 36))
}

function measureStage(): StageBounds {
  const el = stageRef.value
  const width = el && el.clientWidth > 120 ? el.clientWidth : 760
  const pad = 8
  const pillHeight = 44
  const gap = 8
  const usableWidth = Math.max(120, width - pad * 2)
  const maxPillWidth = Math.min(260, usableWidth)

  let rows = 1
  let rowWidth = 0
  for (const pill of normalizedPills.value) {
    const w = estimateWidth(pill.label, maxPillWidth)
    if (rowWidth > 0 && rowWidth + gap + w > usableWidth) {
      rows += 1
      rowWidth = w
    } else {
      rowWidth = rowWidth === 0 ? w : rowWidth + gap + w
    }
  }

  const minHeight = width < 640 ? 310 : 270
  const requiredHeight = rows * (pillHeight + gap) + pad * 2 + 44
  return { width, height: Math.max(minHeight, requiredHeight) }
}

function stopLoop() {
  if (rafId !== null && typeof window !== 'undefined') {
    window.cancelAnimationFrame(rafId)
  }
  rafId = null
  lastTimestamp = 0
}

function tick(timestamp: number) {
  if (reducedMotion.value) {
    stopLoop()
    return
  }
  if (lastTimestamp === 0) {
    lastTimestamp = timestamp
  }
  const dt = (timestamp - lastTimestamp) / 1000
  lastTimestamp = timestamp

  const result = stepGravityBodies(bodies.value, stageBounds.value, dt)
  if (result.settled) {
    stopLoop()
    return
  }

  rafId = window.requestAnimationFrame(tick)
}

function startLoop() {
  if (reducedMotion.value || typeof window === 'undefined') return
  if (rafId !== null) return
  lastTimestamp = 0
  rafId = window.requestAnimationFrame(tick)
}

function dropPills() {
  hasDropped.value = true
  stageBounds.value = measureStage()
  const maxPillWidth = Math.min(
    260,
    Math.max(120, stageBounds.value.width - 16),
  )
  bodies.value = createInitialBodies(
    normalizedPills.value.map((item) => ({
      id: item.id,
      width: estimateWidth(item.label, maxPillWidth),
      height: 44,
    })),
    stageBounds.value,
  )
  if (!reducedMotion.value) {
    stopLoop()
    startLoop()
  }
}

function labelFor(id: string): string {
  return normalizedPills.value.find((item) => item.id === id)?.label ?? ''
}

function hopBody(id: string) {
  if (reducedMotion.value) return
  const body = bodies.value.find((item) => item.id === id)
  if (!body) return
  body.vy = -340
  body.vx = body.x < stageBounds.value.width * 0.5 ? 90 : -90
  body.va = 12
  startLoop()
}

function onPointerDown(event: PointerEvent, id: string) {
  if (reducedMotion.value) return
  const body = bodies.value.find((item) => item.id === id)
  const stage = stageRef.value
  if (!body || !stage) return

  const rect = stage.getBoundingClientRect()
  const localX = event.clientX - rect.left
  const localY = event.clientY - rect.top
  body.dragging = true
  body.vx = 0
  body.vy = 0

  dragState = {
    id,
    offsetX: localX - body.x,
    offsetY: localY - body.y,
    startX: event.clientX,
    startY: event.clientY,
    lastClientX: event.clientX,
    lastClientY: event.clientY,
    lastTime: event.timeStamp || performance.now(),
    vx: 0,
    vy: 0,
  }

  const target = event.currentTarget as HTMLElement | null
  if (target && typeof target.setPointerCapture === 'function') {
    try {
      target.setPointerCapture(event.pointerId)
    } catch {
      target.focus()
    }
  }
  startLoop()
}

function onPointerMove(event: PointerEvent) {
  if (!dragState || reducedMotion.value) return
  const body = bodies.value.find((item) => item.id === dragState?.id)
  const stage = stageRef.value
  if (!body || !stage) return

  const rect = stage.getBoundingClientRect()
  body.x = event.clientX - rect.left - dragState.offsetX
  body.y = event.clientY - rect.top - dragState.offsetY
  clampBodyToBounds(body, stageBounds.value)

  const now = event.timeStamp || performance.now()
  const dt = Math.max(0.008, (now - dragState.lastTime) / 1000)
  dragState.vx = Math.max(
    -900,
    Math.min(900, (event.clientX - dragState.lastClientX) / dt),
  )
  dragState.vy = Math.max(
    -900,
    Math.min(900, (event.clientY - dragState.lastClientY) / dt),
  )
  dragState.lastClientX = event.clientX
  dragState.lastClientY = event.clientY
  dragState.lastTime = now
}

function onPointerUp(event: PointerEvent) {
  if (!dragState) return
  const body = bodies.value.find((item) => item.id === dragState?.id)
  const moved =
    Math.hypot(
      event.clientX - dragState.startX,
      event.clientY - dragState.startY,
    ) >= 5

  if (body) {
    body.dragging = false
    if (moved) {
      body.vx = dragState.vx
      body.vy = dragState.vy
    } else {
      body.vy = -260
    }
  }
  dragState = null
  startLoop()
}

function onResize() {
  if (reducedMotion.value) return
  stageBounds.value = measureStage()
  for (const body of bodies.value) {
    clampBodyToBounds(body, stageBounds.value)
  }
}

function initializeStaticPositions() {
  stageBounds.value = measureStage()
  const maxPillWidth = Math.min(
    260,
    Math.max(120, stageBounds.value.width - 16),
  )
  bodies.value = createInitialBodies(
    normalizedPills.value.map((item) => ({
      id: item.id,
      width: estimateWidth(item.label, maxPillWidth),
      height: 44,
    })),
    stageBounds.value,
  )
}

initializeStaticPositions()

watch(
  () => props.pills,
  () => {
    initializeStaticPositions()
    if (!reducedMotion.value && hasDropped.value) {
      stopLoop()
      startLoop()
    }
  },
)

onMounted(() => {
  reducedMotion.value = detectReducedMotion()
  if (reducedMotion.value) return

  initializeStaticPositions()

  if (typeof window !== 'undefined') {
    window.addEventListener('resize', onResize)
  }

  if (typeof IntersectionObserver !== 'undefined' && stageRef.value) {
    observer = new IntersectionObserver(
      (entries) => {
        if (
          entries.some((entry) => entry.isIntersecting) &&
          !hasDropped.value
        ) {
          dropPills()
          observer?.disconnect()
          observer = null
        }
      },
      { threshold: 0.2 },
    )
    observer.observe(stageRef.value)
  } else {
    dropPills()
  }
})

onBeforeUnmount(() => {
  stopLoop()
  observer?.disconnect()
  observer = null
  if (typeof window !== 'undefined') {
    window.removeEventListener('resize', onResize)
  }
})
</script>

<template>
  <section
    v-if="normalizedPills.length > 0"
    class="gravity-section"
    aria-labelledby="gravity-stage-title"
  >
    <div class="gravity-inner">
      <div class="gravity-header">
        <div>
          <p class="gravity-kicker">Pilar & Fakta Madrasah</p>
          <h2
            id="gravity-stage-title"
            class="gravity-title"
          >
            Keseharian belajar yang terukur dan hidup.
          </h2>
          <p class="gravity-subtitle">
            <template v-if="reducedMotion">
              Ringkasan pilar pembelajaran dan fakta aktif madrasah.
            </template>
            <template v-else>
              Seret atau ketuk tiap kapsul untuk melihat susunan pilar dan data
              aktif madrasah.
            </template>
          </p>
        </div>

        <button
          v-if="!reducedMotion"
          type="button"
          class="gravity-reset-btn"
          @click="dropPills"
        >
          Jatuhkan ulang
        </button>
      </div>

      <div
        v-if="reducedMotion"
        class="gravity-stage gravity-stage--static"
        data-reduced-motion="true"
      >
        <ul class="gravity-static-list">
          <li
            v-for="pill in normalizedPills"
            :key="pill.id"
            class="gravity-static-item"
          >
            {{ pill.label }}
          </li>
        </ul>
      </div>

      <div
        v-else
        ref="stageRef"
        class="gravity-stage"
        data-reduced-motion="false"
        :style="{ height: `${stageBounds.height}px` }"
        @pointermove="onPointerMove"
        @pointerup="onPointerUp"
        @pointercancel="onPointerUp"
      >
        <button
          v-for="(body, index) in bodies"
          :key="body.id"
          type="button"
          class="gravity-pill"
          :class="{ 'gravity-pill--accent': index % 3 === 0 }"
          :style="{
            width: `${body.width}px`,
            height: `${body.height}px`,
            transform: `translate3d(${body.x}px, ${body.y}px, 0) rotate(${body.angle}deg)`,
          }"
          @pointerdown="onPointerDown($event, body.id)"
          @keydown.enter.prevent="hopBody(body.id)"
          @keydown.space.prevent="hopBody(body.id)"
        >
          {{ labelFor(body.id) }}
        </button>
      </div>
    </div>
  </section>
</template>

<style scoped>
.gravity-section {
  background-color: #f7f4ec;
  padding: 0 1rem 3rem;
}

@media (min-width: 640px) {
  .gravity-section {
    padding: 0 1.5rem 3.5rem;
  }
}

.gravity-inner {
  max-width: 78rem;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.gravity-header {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 1rem;
}

.gravity-kicker {
  margin: 0;
  font-size: 0.8125rem;
  font-weight: 500;
  color: #735e22;
}

.gravity-title {
  margin: 0.25rem 0 0;
  font-size: clamp(1.375rem, 2.5vw, 1.875rem);
  font-weight: 600;
  color: #162d53;
}

.gravity-subtitle {
  margin: 0.375rem 0 0;
  font-size: 0.9375rem;
  color: #334155;
}

.gravity-reset-btn {
  min-height: 2.75rem;
  padding: 0.5rem 1.125rem;
  border-radius: 0.5rem;
  border: 1.5px solid #162d53;
  background-color: #ffffff;
  color: #162d53;
  font-size: 0.875rem;
  font-weight: 600;
  cursor: pointer;
}

.gravity-reset-btn:hover {
  background-color: #162d53;
  color: #ffffff;
}

.gravity-reset-btn:focus-visible,
.gravity-pill:focus-visible {
  outline: 2px solid #162d53;
  outline-offset: 2px;
}

.gravity-stage {
  position: relative;
  width: 100%;
  overflow: hidden;
  border-radius: 1.25rem;
  border: 1px solid rgba(22, 45, 83, 0.16);
  background-color: #ffffff;
}

.gravity-stage--static {
  height: auto;
  padding: 1.25rem;
}

.gravity-static-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 0.625rem;
}

.gravity-static-item {
  display: inline-flex;
  align-items: center;
  min-height: 2.75rem;
  padding: 0.5rem 1rem;
  border-radius: 999px;
  border: 1px solid #162d53;
  background-color: #f7f4ec;
  color: #162d53;
  font-size: 0.875rem;
  font-weight: 600;
}

.gravity-pill {
  position: absolute;
  left: 0;
  top: 0;
  display: block;
  min-height: 2.75rem;
  max-width: calc(100% - 1rem);
  padding: 0.625rem 0.875rem;
  border-radius: 999px;
  border: 1.5px solid #162d53;
  background-color: #f7f4ec;
  color: #162d53;
  font-size: 0.875rem;
  font-weight: 600;
  line-height: 1.3;
  text-align: center;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  user-select: none;
  touch-action: none;
  cursor: grab;
  will-change: transform;
}

.gravity-pill:active {
  cursor: grabbing;
}

.gravity-pill--accent {
  background-color: #145a46;
  border-color: #145a46;
  color: #ffffff;
}
</style>
