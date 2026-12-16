<script setup lang="ts">
import { watch } from 'vue'
import { useForm } from 'vee-validate'
import * as z from 'zod'
import {
  FloatingField,
  FormControl,
  toTypedSchema,
} from '@mts241alikhlash/ui/form'
import { Input } from '@mts241alikhlash/ui/input'
import type { RdmAccountFormValues } from '../types'

const props = defineProps<{
  initialUsername?: string | null
  verified?: boolean
}>()

const emit = defineEmits<{
  submit: [values: RdmAccountFormValues]
}>()

const { handleSubmit, resetForm } = useForm<RdmAccountFormValues>({
  validationSchema: toTypedSchema(
    z.object({
      username: z.string().trim().min(1, 'Username RDM wajib diisi.'),
      password: z.string().min(1, 'Password RDM wajib diisi.'),
    }),
  ),
  initialValues: { username: props.initialUsername ?? '', password: '' },
})

watch(
  () => props.initialUsername,
  (username) => {
    resetForm({ values: { username: username ?? '', password: '' } })
  },
)

const onSubmit = handleSubmit((values) => emit('submit', values))
</script>

<template>
  <form
    id="rdm-account-form"
    class="space-y-4"
    @submit.prevent="onSubmit"
  >
    <p class="text-muted-foreground">
      {{
        initialUsername && verified
          ? 'Masukkan username dan password baru untuk memperbarui akun RDM.'
          : initialUsername
            ? 'Akun RDM belum terverifikasi. Simpan ulang untuk mengecek login.'
            : 'Simpan akun RDM Anda sekali untuk mengirim nilai.'
      }}
    </p>
    <FloatingField
      v-slot="{ value, handleChange }"
      name="username"
      label="Username RDM"
      required
    >
      <div class="content-start">
        <FormControl>
          <Input
            :model-value="value ?? ''"
            autocomplete="off"
            @update:model-value="handleChange"
          />
        </FormControl>
      </div>
    </FloatingField>
    <FloatingField
      v-slot="{ value, handleChange }"
      name="password"
      label="Password RDM"
      required
    >
      <div class="content-start">
        <FormControl>
          <Input
            :model-value="value ?? ''"
            type="password"
            autocomplete="new-password"
            @update:model-value="handleChange"
          />
        </FormControl>
      </div>
    </FloatingField>
  </form>
</template>
