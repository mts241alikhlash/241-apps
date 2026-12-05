<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'
import { useRoleGuard } from '@mts241alikhlash/platform/auth'
import { Button } from '@mts241alikhlash/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  type AcceptableValue,
} from '@mts241alikhlash/ui/select'
import { MediaLibraryDialog, type MediaSelection } from '@/features/media'
import { useProfileMediaUrls } from '../composables/useProfileMediaUrls'
import {
  schoolProfileAdminService,
  validateProfileImageFile,
} from '../services/schoolProfileAdminService'
import { BUILT_IN_HERO_OPTIONS } from '../types'

const props = withDefaults(
  defineProps<{
    fileId: string | null
    builtInSrc?: string | null
    label: string
    optional?: boolean
    allowBuiltIn?: boolean
    uploadedUrls?: Record<string, string>
    disabled?: boolean
    error?: string
  }>(),
  {
    builtInSrc: null,
    optional: false,
    allowBuiltIn: false,
    disabled: false,
  },
)

const emit = defineEmits<{
  'update:fileId': [value: string | null]
  'update:builtInSrc': [value: string | null]
  uploaded: [payload: { id: string; url: string }]
}>()

const { can } = useRoleGuard()
const canPickLibrary = computed(() => can('portal-posts.read'))

const inputId = useId()
const fileInput = ref<HTMLInputElement | null>(null)
const uploading = ref(false)
const localError = ref<string | null>(null)
const libraryOpen = ref(false)

const {
  mediaUrls,
  rememberUploadedUrl,
  ensureMediaUrl,
  resolveUrl,
  isLoading,
  hasFailed,
} = useProfileMediaUrls()

watch(
  () => props.fileId,
  (nextId) => {
    if (!nextId) return
    if (props.uploadedUrls?.[nextId] || mediaUrls.value[nextId]) return
    void ensureMediaUrl(nextId)
  },
  { immediate: true },
)

const previewSrc = computed(() => {
  if (props.fileId) {
    return props.uploadedUrls?.[props.fileId] ?? resolveUrl(props.fileId)
  }
  return props.builtInSrc ?? null
})

const isLoadingPreview = computed(() =>
  Boolean(props.fileId && !previewSrc.value && isLoading(props.fileId)),
)

const isPreviewError = computed(() =>
  Boolean(
    props.fileId &&
    !previewSrc.value &&
    !isLoadingPreview.value &&
    hasFailed(props.fileId),
  ),
)

const shownError = computed<string | null>(
  () => localError.value ?? props.error ?? null,
)

async function onPick(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return

  const problem = validateProfileImageFile(file)
  localError.value = problem
  if (problem) {
    input.value = ''
    return
  }

  uploading.value = true
  const result = await schoolProfileAdminService.uploadImage(file)
  uploading.value = false
  input.value = ''

  if ('error' in result) {
    localError.value = result.error
    return
  }

  localError.value = null
  rememberUploadedUrl(result.data.id, result.data.url)
  emit('uploaded', { id: result.data.id, url: result.data.url })
  emit('update:fileId', result.data.id)
  emit('update:builtInSrc', null)
}

function onBuiltInSelect(value: AcceptableValue) {
  if (typeof value !== 'string' || !value) return
  localError.value = null
  emit('update:fileId', null)
  emit('update:builtInSrc', value)
}

function onLibrarySelect(selection: MediaSelection) {
  localError.value = null
  rememberUploadedUrl(
    selection.fileId,
    selection.previewUrl ?? selection.publicUrl,
  )
  emit('uploaded', {
    id: selection.fileId,
    url: selection.previewUrl ?? selection.publicUrl,
  })
  emit('update:fileId', selection.fileId)
  emit('update:builtInSrc', null)
}

function clearImage() {
  localError.value = null
  emit('update:fileId', null)
  emit('update:builtInSrc', null)
}
</script>

<template>
  <div class="space-y-2">
    <p class="text-control font-medium">{{ label }}</p>

    <div class="flex flex-wrap items-start gap-3">
      <div
        class="flex aspect-[3/2] w-36 shrink-0 items-center justify-center overflow-hidden rounded-md border bg-muted/30"
      >
        <img
          v-if="previewSrc"
          :src="previewSrc"
          :alt="label"
          width="144"
          height="96"
          class="size-full object-cover"
        />
        <span
          v-else-if="isLoadingPreview"
          role="status"
          class="px-2 text-center text-xs text-muted-foreground"
        >
          Memuat foto…
        </span>
        <span
          v-else-if="isPreviewError"
          role="alert"
          class="px-2 text-center text-xs text-destructive"
        >
          Foto pratinjau gagal dimuat
        </span>
        <span
          v-else
          class="px-2 text-center text-xs text-muted-foreground"
        >
          Belum ada foto
        </span>
      </div>

      <div class="flex min-w-0 flex-1 flex-col items-start gap-2">
        <label
          :for="inputId"
          class="sr-only"
          >{{ label }}</label
        >
        <input
          :id="inputId"
          ref="fileInput"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          class="sr-only"
          tabindex="-1"
          :disabled="disabled || uploading"
          @change="onPick"
        />

        <div class="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            :aria-label="`${uploading ? 'Mengunggah' : previewSrc ? 'Ganti foto' : 'Unggah foto'}: ${label}`"
            :disabled="disabled || uploading"
            @click="fileInput?.click()"
          >
            {{
              uploading
                ? 'Mengunggah…'
                : previewSrc
                  ? 'Ganti foto'
                  : 'Unggah foto'
            }}
          </Button>

          <Button
            v-if="canPickLibrary"
            type="button"
            variant="outline"
            :disabled="disabled || uploading"
            @click="libraryOpen = true"
          >
            Pilih dari Pustaka Media
          </Button>

          <Select
            v-if="allowBuiltIn"
            :model-value="builtInSrc ?? undefined"
            :disabled="disabled || uploading"
            @update:model-value="onBuiltInSelect"
          >
            <SelectTrigger
              aria-label="Pilih foto bawaan"
              class="w-48"
            >
              <SelectValue placeholder="Pakai foto bawaan" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem
                v-for="preset in BUILT_IN_HERO_OPTIONS"
                :key="preset.src"
                :value="preset.src"
              >
                {{ preset.label }}
              </SelectItem>
            </SelectContent>
          </Select>

          <Button
            v-if="optional && (fileId || builtInSrc)"
            type="button"
            variant="ghost"
            :aria-label="`Hapus foto: ${label}`"
            :disabled="disabled || uploading"
            @click="clearImage"
          >
            Hapus foto
          </Button>
        </div>

        <p class="text-xs text-muted-foreground">
          JPG, PNG, atau WebP, maksimal 5 MB.
        </p>
      </div>
    </div>

    <p
      v-if="shownError"
      role="alert"
      class="text-xs text-destructive"
    >
      {{ shownError }}
    </p>

    <MediaLibraryDialog
      v-if="canPickLibrary"
      v-model:open="libraryOpen"
      @select="onLibrarySelect"
    />
  </div>
</template>
