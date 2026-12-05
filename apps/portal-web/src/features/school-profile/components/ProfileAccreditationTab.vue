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
import type { SchoolProfileFormValues, SchoolProfileHighlight } from '../types'

defineProps<{
  disabled: boolean
}>()

const formContext = useFormContext<SchoolProfileFormValues>()
const highlightArray = useFieldArray<SchoolProfileHighlight>('highlights')
const pillArray = useFieldArray<string>('gravityPills')

function addHighlight() {
  if (highlightArray.fields.value.length >= 8) return
  highlightArray.push({ title: '', description: '' })
}

function addPill() {
  if (pillArray.fields.value.length >= 16) return
  pillArray.push('')
}

function clearAccreditation() {
  formContext.setFieldValue('about.accreditation', {
    grade: '',
    certificateNumber: '',
    year: '',
  })
}
</script>

<template>
  <div class="space-y-4">
    <Card gap="none">
      <CardHeader standard>
        <CardTitle size="md">Akreditasi Madrasah</CardTitle>
        <Button
          v-if="
            formContext.values.about.accreditation.grade ||
            formContext.values.about.accreditation.certificateNumber ||
            formContext.values.about.accreditation.year
          "
          type="button"
          variant="ghost"
          size="sm"
          :disabled="disabled"
          @click="clearAccreditation"
        >
          Kosongkan akreditasi
        </Button>
      </CardHeader>
      <CardContent
        variant="standard"
        class="grid gap-4 sm:grid-cols-3"
      >
        <FloatingField
          v-slot="{ componentField }"
          name="about.accreditation.grade"
          label="Peringkat (mis. A)"
        >
          <FormControl>
            <Input
              v-bind="componentField"
              maxlength="20"
              :disabled="disabled"
            />
          </FormControl>
        </FloatingField>

        <FloatingField
          v-slot="{ componentField }"
          name="about.accreditation.certificateNumber"
          label="Nomor Sertifikat"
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
          name="about.accreditation.year"
          label="Tahun Penetapan"
        >
          <FormControl>
            <Input
              v-bind="componentField"
              inputmode="numeric"
              maxlength="4"
              :disabled="disabled"
            />
          </FormControl>
        </FloatingField>
      </CardContent>
    </Card>

    <div class="space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p class="text-control font-medium">
            Program Unggulan ({{ highlightArray.fields.value.length }} dari
            maks. 8)
          </p>
          <p class="text-xs text-muted-foreground">
            Program pertama disorot di halaman publik.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          :disabled="disabled || highlightArray.fields.value.length >= 8"
          @click="addHighlight"
        >
          <Plus
            class="size-4"
            aria-hidden="true"
          />
          Tambah program unggulan
        </Button>
      </div>

      <p
        v-if="highlightArray.fields.value.length === 0"
        class="rounded-md border border-dashed p-4 text-center text-xs text-muted-foreground"
      >
        Belum ada program unggulan. Bagian ini disembunyikan di halaman publik
        sampai Anda menambahkan program.
      </p>

      <Card
        v-for="(item, index) in highlightArray.fields.value"
        :key="item.key"
        gap="none"
      >
        <CardHeader standard>
          <CardTitle size="md">
            Program {{ index + 1 }}: {{ item.value.title || 'Belum diisi' }}
          </CardTitle>
          <div class="flex shrink-0 items-center gap-1">
            <Button
              type="button"
              variant="outline"
              size="icon"
              :aria-label="`Naikkan program ${index + 1}`"
              :disabled="disabled || index === 0"
              @click="highlightArray.move(index, index - 1)"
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
              :aria-label="`Turunkan program ${index + 1}`"
              :disabled="
                disabled || index === highlightArray.fields.value.length - 1
              "
              @click="highlightArray.move(index, index + 1)"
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
              :aria-label="`Hapus program ${index + 1}`"
              :disabled="disabled"
              @click="highlightArray.remove(index)"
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
          <FloatingField
            v-slot="{ componentField }"
            :name="`highlights[${index}].title`"
            label="Nama Program"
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
            :name="`highlights[${index}].description`"
            label="Penjelasan Program"
            required
          >
            <FormControl>
              <Textarea
                v-bind="componentField"
                rows="2"
                maxlength="400"
                :disabled="disabled"
              />
            </FormControl>
          </FloatingField>
        </CardContent>
      </Card>
    </div>

    <div class="space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p class="text-control font-medium">
            Kapsul Sorotan Opsional ({{ pillArray.fields.value.length }} dari
            maks. 16)
          </p>
          <p class="text-xs text-muted-foreground">
            Bila kosong, kapsul dibuat otomatis dari data live madrasah.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          :disabled="disabled || pillArray.fields.value.length >= 16"
          @click="addPill"
        >
          <Plus
            class="size-4"
            aria-hidden="true"
          />
          Tambah kapsul sorotan
        </Button>
      </div>

      <p
        v-if="pillArray.fields.value.length === 0"
        class="rounded-md border border-dashed p-4 text-center text-xs text-muted-foreground"
      >
        Kapsul sorotan kosong. Halaman publik akan mengisi otomatis dari data
        live madrasah.
      </p>

      <div
        v-for="(pill, index) in pillArray.fields.value"
        :key="pill.key"
        class="flex items-start gap-2"
      >
        <div class="min-w-0 flex-1">
          <FloatingField
            v-slot="{ componentField }"
            :name="`gravityPills[${index}]`"
            :label="`Kapsul ${index + 1}`"
            required
          >
            <FormControl>
              <Input
                v-bind="componentField"
                maxlength="50"
                :disabled="disabled"
              />
            </FormControl>
          </FloatingField>
        </div>
        <div class="pt-3">
          <Button
            type="button"
            variant="outline"
            size="icon"
            :aria-label="`Hapus kapsul ${index + 1}`"
            :disabled="disabled"
            @click="pillArray.remove(index)"
          >
            <Trash2
              class="size-4"
              aria-hidden="true"
            />
          </Button>
        </div>
      </div>
    </div>
  </div>
</template>
