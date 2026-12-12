<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { Loader2 } from '@lucide/vue'
import { toast } from 'vue-sonner'
import { Alert, AlertDescription } from '@mts241alikhlash/ui/alert'
import { Button } from '@mts241alikhlash/ui/button'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@mts241alikhlash/ui/card'
import { Input } from '@mts241alikhlash/ui/input'
import { Label } from '@mts241alikhlash/ui/label'
import { rdmApi } from '../api/rdmApi'
import { formatRdmDate } from '../rdm-dates'
import { extractRdmErrorMessage } from '../services/rdmService'
import type { RdmAccount } from '../types'

const emit = defineEmits<{ saved: [account: RdmAccount] }>()

const account = ref<RdmAccount | null>(null)
const username = ref('')
const password = ref('')
const saving = ref(false)
const error = ref('')

const status = computed(() =>
  account.value?.verifiedAt
    ? `Terverifikasi ${formatRdmDate(account.value.verifiedAt)}`
    : 'Belum terverifikasi',
)

onMounted(async () => {
  try {
    account.value = (await rdmApi.getAccount()).data.data
    username.value = account.value.username ?? ''
  } catch (err) {
    error.value = await extractRdmErrorMessage(err, 'Gagal memuat akun RDM.')
  }
})

async function save() {
  saving.value = true
  error.value = ''
  try {
    const saved = (
      await rdmApi.saveAccount({
        username: username.value.trim(),
        password: password.value,
      })
    ).data.data
    account.value = saved
    password.value = ''
    toast.success('Akun RDM tersimpan.')
    emit('saved', saved)
  } catch (err) {
    error.value = await extractRdmErrorMessage(err, 'Gagal menyimpan akun RDM.')
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle>Akun RDM saya</CardTitle>
      <p class="text-sm text-muted-foreground">
        {{ status }}
      </p>
    </CardHeader>
    <CardContent>
      <form
        class="flex flex-col gap-3"
        @submit.prevent="save"
      >
        <div class="flex flex-col gap-1.5">
          <Label for="rdm-username">Username RDM</Label>
          <Input
            id="rdm-username"
            v-model="username"
            name="rdm-username"
            autocomplete="off"
          />
        </div>
        <div class="flex flex-col gap-1.5">
          <Label for="rdm-password">Password RDM</Label>
          <Input
            id="rdm-password"
            v-model="password"
            name="rdm-password"
            type="password"
            autocomplete="new-password"
          />
        </div>
        <Alert
          v-if="error"
          variant="destructive"
        >
          <AlertDescription>{{ error }}</AlertDescription>
        </Alert>
        <Button
          type="submit"
          class="self-start"
          :disabled="saving || !username.trim() || !password"
        >
          <Loader2
            v-if="saving"
            class="animate-spin"
          />
          Simpan & cek
        </Button>
      </form>
    </CardContent>
  </Card>
</template>
