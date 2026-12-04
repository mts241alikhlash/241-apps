<script setup lang="ts">
import { useFormContext } from 'vee-validate'
import { FloatingField, FormControl } from '@mts241alikhlash/ui/form'
import { Input } from '@mts241alikhlash/ui/input'
import { Textarea } from '@mts241alikhlash/ui/textarea'
import type { SchoolProfileFormValues } from '../types'
import ProfileImageField from './ProfileImageField.vue'

defineProps<{
  disabled: boolean
  uploadedUrls: Record<string, string>
}>()

const emit = defineEmits<{
  uploaded: [payload: { id: string; url: string }]
}>()

const { values, setFieldValue } = useFormContext<SchoolProfileFormValues>()
</script>

<template>
  <div class="space-y-4">
    <ProfileImageField
      :file-id="values.about.principalPhotoFileId"
      label="Foto Kepala Madrasah (Opsional)"
      optional
      :uploaded-urls="uploadedUrls"
      :disabled="disabled"
      @update:file-id="setFieldValue('about.principalPhotoFileId', $event)"
      @uploaded="emit('uploaded', $event)"
    />

    <div class="grid gap-4 sm:grid-cols-2">
      <FloatingField
        v-slot="{ componentField }"
        name="about.principalGreetingTitle"
        label="Judul Sambutan"
      >
        <FormControl>
          <Input
            v-bind="componentField"
            maxlength="120"
            :disabled="disabled"
          />
        </FormControl>
      </FloatingField>

      <FloatingField
        v-slot="{ componentField }"
        name="about.serviceHours"
        label="Jam Layanan Madrasah"
      >
        <FormControl>
          <Input
            v-bind="componentField"
            maxlength="300"
            :disabled="disabled"
          />
        </FormControl>
      </FloatingField>

      <FloatingField
        v-slot="{ componentField }"
        name="about.principalGreetingBody"
        label="Isi Sambutan Kepala Madrasah"
        class="sm:col-span-2"
      >
        <FormControl>
          <Textarea
            v-bind="componentField"
            rows="5"
            maxlength="4000"
            :disabled="disabled"
          />
        </FormControl>
      </FloatingField>

      <FloatingField
        v-slot="{ componentField }"
        name="about.history"
        label="Sejarah Madrasah"
        class="sm:col-span-2"
      >
        <FormControl>
          <Textarea
            v-bind="componentField"
            rows="5"
            maxlength="5000"
            :disabled="disabled"
          />
        </FormControl>
      </FloatingField>
    </div>
  </div>
</template>
