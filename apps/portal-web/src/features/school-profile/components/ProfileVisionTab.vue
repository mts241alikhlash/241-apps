<script setup lang="ts">
import { useFieldArray } from 'vee-validate'
import { ArrowDown, ArrowUp, Plus, Trash2 } from '@lucide/vue'
import { Button } from '@mts241alikhlash/ui/button'
import { FloatingField, FormControl } from '@mts241alikhlash/ui/form'
import { Input } from '@mts241alikhlash/ui/input'
import { Textarea } from '@mts241alikhlash/ui/textarea'

defineProps<{
  disabled: boolean
}>()

const missionArray = useFieldArray<string>('about.missions')

function addMission() {
  if (missionArray.fields.value.length >= 20) return
  missionArray.push('')
}
</script>

<template>
  <div class="space-y-4">
    <FloatingField
      v-slot="{ componentField }"
      name="about.vision"
      label="Visi Madrasah"
    >
      <FormControl>
        <Textarea
          v-bind="componentField"
          rows="3"
          maxlength="1000"
          :disabled="disabled"
        />
      </FormControl>
    </FloatingField>

    <div class="space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p class="text-control font-medium">
            Misi Madrasah ({{ missionArray.fields.value.length }} dari maks. 20)
          </p>
          <p class="text-xs text-muted-foreground">
            Kosongkan visi dan misi bila bagian ini belum ingin ditampilkan di
            beranda publik.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          :disabled="disabled || missionArray.fields.value.length >= 20"
          @click="addMission"
        >
          <Plus
            class="size-4"
            aria-hidden="true"
          />
          Tambah misi
        </Button>
      </div>

      <p
        v-if="missionArray.fields.value.length === 0"
        class="rounded-md border border-dashed p-4 text-center text-xs text-muted-foreground"
      >
        Belum ada butir misi.
      </p>

      <div
        v-for="(mission, index) in missionArray.fields.value"
        :key="mission.key"
        class="flex items-start gap-2"
      >
        <div class="min-w-0 flex-1">
          <FloatingField
            v-slot="{ componentField }"
            :name="`about.missions[${index}]`"
            :label="`Misi ${index + 1}`"
            required
          >
            <FormControl>
              <Input
                v-bind="componentField"
                maxlength="400"
                :disabled="disabled"
              />
            </FormControl>
          </FloatingField>
        </div>
        <div class="flex shrink-0 items-center gap-1 pt-3">
          <Button
            type="button"
            variant="outline"
            size="icon"
            :aria-label="`Naikkan misi ${index + 1}`"
            :disabled="disabled || index === 0"
            @click="missionArray.move(index, index - 1)"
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
            :aria-label="`Turunkan misi ${index + 1}`"
            :disabled="
              disabled || index === missionArray.fields.value.length - 1
            "
            @click="missionArray.move(index, index + 1)"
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
            :aria-label="`Hapus misi ${index + 1}`"
            :disabled="disabled"
            @click="missionArray.remove(index)"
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
