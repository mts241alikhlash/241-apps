<script setup lang="ts">
import { Textarea } from '@mts241alikhlash/ui/textarea'

defineProps<{
  name: string
  address: string
  isSaving: boolean
  canEdit?: boolean
}>()

defineEmits<{
  'update:name': [value: string]
  'update:address': [value: string]
}>()
</script>

<template>
  <div class="space-y-6 max-w-3xl">
    <div class="space-y-1">
      <h3 class="text-base font-semibold text-foreground">
        Identitas Madrasah
      </h3>
      <p class="text-sm text-muted-foreground max-w-prose">
        Dicetak pada kop rapor dan dokumen resmi lainnya.
      </p>
    </div>

    <div class="space-y-3">
      <label
        for="school-name"
        class="text-xs font-semibold text-muted-foreground uppercase tracking-wider block"
      >
        Nama Madrasah
      </label>
      <Textarea
        id="school-name"
        rows="2"
        maxlength="150"
        :model-value="name"
        :disabled="isSaving || !canEdit"
        @update:model-value="$emit('update:name', String($event))"
      />
      <p class="text-sm text-muted-foreground max-w-prose">
        Setiap baris dicetak sebagai satu baris pada kop rapor.
      </p>
    </div>

    <div class="space-y-3">
      <label
        for="school-address"
        class="text-xs font-semibold text-muted-foreground uppercase tracking-wider block"
      >
        Alamat
      </label>
      <Textarea
        id="school-address"
        rows="3"
        maxlength="400"
        :model-value="address"
        :disabled="isSaving || !canEdit"
        @update:model-value="$emit('update:address', String($event))"
      />
      <p class="text-sm text-muted-foreground max-w-prose">
        Setiap baris dicetak sebagai satu baris di bawah nama madrasah.
      </p>
    </div>
  </div>
</template>
