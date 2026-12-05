<script setup lang="ts">
import { useFieldArray, useFormContext } from 'vee-validate'
import { ArrowDown, ArrowUp, Plus, Trash2 } from '@lucide/vue'
import { Button } from '@mts241alikhlash/ui/button'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@mts241alikhlash/ui/card'
import { FloatingField, FormControl } from '@mts241alikhlash/ui/form'
import { Input } from '@mts241alikhlash/ui/input'
import { Textarea } from '@mts241alikhlash/ui/textarea'
import type { SchoolProfileFormValues, SchoolProfileHeroSlide } from '../types'
import ProfileImageField from './ProfileImageField.vue'

defineProps<{
  disabled: boolean
  uploadedUrls: Record<string, string>
}>()

const emit = defineEmits<{
  uploaded: [payload: { id: string; url: string }]
}>()

const { setFieldValue } = useFormContext<SchoolProfileFormValues>()
const setSlideMediaField = setFieldValue as (
  field: `hero.slides[${number}].fileId` | `hero.slides[${number}].builtInSrc`,
  value: string | null,
) => void
const slideArray = useFieldArray<SchoolProfileHeroSlide>('hero.slides')

function addSlide() {
  if (slideArray.fields.value.length >= 10) return
  slideArray.push({
    fileId: null,
    builtInSrc: '/hero/baiat.webp',
    title: '',
    caption: '',
    alt: '',
  })
}

function setSlideFile(index: number, value: string | null) {
  setSlideMediaField(`hero.slides[${index}].fileId`, value)
}

function setSlideBuiltIn(index: number, value: string | null) {
  setSlideMediaField(`hero.slides[${index}].builtInSrc`, value)
}
</script>

<template>
  <div class="space-y-4">
    <div class="grid gap-4 sm:grid-cols-2">
      <FloatingField
        v-slot="{ componentField }"
        name="hero.headline"
        label="Judul Utama Hero"
        required
        class="sm:col-span-2"
      >
        <FormControl>
          <Input
            v-bind="componentField"
            maxlength="160"
            :disabled="disabled"
          />
        </FormControl>
      </FloatingField>

      <FloatingField
        v-slot="{ componentField }"
        name="hero.description"
        label="Deskripsi Hero"
        required
        class="sm:col-span-2"
      >
        <FormControl>
          <Textarea
            v-bind="componentField"
            rows="3"
            maxlength="400"
            :disabled="disabled"
          />
        </FormControl>
      </FloatingField>

      <FloatingField
        v-slot="{ componentField }"
        name="hero.primaryCtaLabel"
        label="Label Tombol Utama"
        required
      >
        <FormControl>
          <Input
            v-bind="componentField"
            maxlength="60"
            :disabled="disabled"
          />
        </FormControl>
      </FloatingField>

      <FloatingField
        v-slot="{ componentField }"
        name="hero.primaryCtaUrl"
        label="URL Tombol Utama"
        required
      >
        <FormControl>
          <Input
            v-bind="componentField"
            maxlength="300"
            :disabled="disabled"
          />
        </FormControl>
      </FloatingField>
    </div>

    <div class="space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p class="text-control font-medium">
            Foto Hero ({{ slideArray.fields.value.length }} dari maks. 10)
          </p>
          <p class="text-xs text-muted-foreground">
            Gunakan foto bawaan madrasah atau unggah foto kegiatan baru.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          :disabled="disabled || slideArray.fields.value.length >= 10"
          @click="addSlide"
        >
          <Plus
            class="size-4"
            aria-hidden="true"
          />
          Tambah foto hero
        </Button>
      </div>

      <p
        v-if="slideArray.fields.value.length === 0"
        class="rounded-md border border-dashed p-4 text-center text-xs text-muted-foreground"
      >
        Belum ada slide foto hero. Halaman publik menampilkan foto bawaan
        madrasah sampai Anda menambahkan slide.
      </p>

      <Card
        v-for="(slide, index) in slideArray.fields.value"
        :key="slide.key"
        gap="none"
      >
        <CardHeader standard>
          <CardTitle size="md">
            Slide {{ index + 1 }}:
            {{ slide.value.title || 'Belum diberi judul' }}
          </CardTitle>
          <div class="flex shrink-0 items-center gap-1">
            <Button
              type="button"
              variant="outline"
              size="icon"
              :aria-label="`Naikkan slide ${index + 1}`"
              :disabled="disabled || index === 0"
              @click="slideArray.move(index, index - 1)"
            >
              <ArrowUp
                class="size-4"
                aria-hidden="true"
              />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              :aria-label="`Turunkan slide ${index + 1}`"
              :disabled="
                disabled || index === slideArray.fields.value.length - 1
              "
              @click="slideArray.move(index, index + 1)"
            >
              <ArrowDown
                class="size-4"
                aria-hidden="true"
              />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              :aria-label="`Hapus slide ${index + 1}`"
              :disabled="disabled"
              @click="slideArray.remove(index)"
            >
              <Trash2
                class="size-4"
                aria-hidden="true"
              />
            </Button>
          </div>
        </CardHeader>

        <CardContent
          variant="standard"
          class="space-y-3"
        >
          <ProfileImageField
            :file-id="slide.value.fileId"
            :built-in-src="slide.value.builtInSrc"
            :label="`Foto Slide ${index + 1}`"
            allow-built-in
            :uploaded-urls="uploadedUrls"
            :disabled="disabled"
            @update:file-id="setSlideFile(index, $event)"
            @update:built-in-src="setSlideBuiltIn(index, $event)"
            @uploaded="emit('uploaded', $event)"
          />

          <div class="grid gap-3 sm:grid-cols-2">
            <FloatingField
              v-slot="{ componentField }"
              :name="`hero.slides[${index}].title`"
              label="Judul Foto"
              required
            >
              <FormControl>
                <Input
                  v-bind="componentField"
                  maxlength="100"
                  :disabled="disabled"
                />
              </FormControl>
            </FloatingField>

            <FloatingField
              v-slot="{ componentField }"
              :name="`hero.slides[${index}].alt`"
              label="Teks Alternatif (Aksesibilitas)"
              required
            >
              <FormControl>
                <Input
                  v-bind="componentField"
                  maxlength="200"
                  :disabled="disabled"
                />
              </FormControl>
            </FloatingField>

            <FloatingField
              v-slot="{ componentField }"
              :name="`hero.slides[${index}].caption`"
              label="Keterangan Singkat"
              class="sm:col-span-2"
            >
              <FormControl>
                <Input
                  v-bind="componentField"
                  maxlength="240"
                  :disabled="disabled"
                />
              </FormControl>
            </FloatingField>
          </div>
        </CardContent>
      </Card>
    </div>
  </div>
</template>
