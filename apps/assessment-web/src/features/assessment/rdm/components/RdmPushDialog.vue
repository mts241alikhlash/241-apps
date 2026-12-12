<script setup lang="ts">
import { ref, watch } from 'vue'
import { AlertTriangle, CheckCircle2, Loader2, Send } from '@lucide/vue'
import { Alert, AlertDescription } from '@mts241alikhlash/ui/alert'
import { Button } from '@mts241alikhlash/ui/button'
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@mts241alikhlash/ui/dialog'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@mts241alikhlash/ui/table'
import { rdmApi } from '../api/rdmApi'
import { RDM_PUSH_STEP_LABELS, RDM_RESEND_PREFIX } from '../rdm-push-steps'
import { extractRdmErrorMessage } from '../services/rdmService'
import type { RdmAccount, RdmPushResult } from '../types'
import RdmAccountCard from './RdmAccountCard.vue'

const props = defineProps<{
  teachingAssignmentId: string
  title: string
}>()
const open = defineModel<boolean>('open', { required: true })

const account = ref<RdmAccount | null>(null)
const pushing = ref(false)
const result = ref<RdmPushResult | null>(null)
const resendMessage = ref('')
const error = ref('')

watch(open, async (isOpen) => {
  if (!isOpen) return
  result.value = null
  resendMessage.value = ''
  error.value = ''
  try {
    account.value = (await rdmApi.getAccount()).data.data
  } catch (err) {
    error.value = await extractRdmErrorMessage(err, 'Gagal memuat akun RDM.')
  }
})

async function push(confirmResend: boolean) {
  pushing.value = true
  error.value = ''
  resendMessage.value = ''
  try {
    result.value = (
      await rdmApi.push(props.teachingAssignmentId, confirmResend)
    ).data.data
  } catch (err) {
    const message = await extractRdmErrorMessage(
      err,
      'Gagal mengirim nilai ke RDM.',
    )
    if (message.startsWith(RDM_RESEND_PREFIX)) resendMessage.value = message
    else error.value = message
  } finally {
    pushing.value = false
  }
}

const stepLabel = (step: string | null) =>
  step ? (RDM_PUSH_STEP_LABELS[step] ?? step) : ''
</script>

<template>
  <Dialog v-model:open="open">
    <DialogContent class="gap-2">
      <DialogHeader standard>
        <DialogTitle class="flex items-center gap-2">
          <Send />
          Kirim ke RDM
        </DialogTitle>
        <DialogDescription>{{ title }}</DialogDescription>
      </DialogHeader>

      <DialogBody class="flex flex-col gap-3">
        <RdmAccountCard
          v-if="account && !account.verifiedAt"
          @saved="account = $event"
        />

        <template v-else-if="account">
          <p v-if="!result && !resendMessage">
            Kirim nilai yang sudah dikirim ke wali kelas ke RDM?
          </p>

          <Alert v-if="resendMessage">
            <AlertDescription>{{ resendMessage }}</AlertDescription>
          </Alert>

          <template v-if="result">
            <Alert
              v-if="result.status === 'SUCCESS'"
              class="border-success/30 bg-success/10 text-success"
            >
              <CheckCircle2 class="size-4" />
              <AlertDescription class="text-success">
                Terkirim ke RDM: {{ result.written }} nilai
              </AlertDescription>
            </Alert>
            <Alert
              v-else
              variant="destructive"
            >
              <AlertDescription>
                {{ stepLabel(result.step) }}: {{ result.message }}
              </AlertDescription>
            </Alert>
            <Alert
              v-if="result.unsentChanges"
              class="border-warning/30 bg-warning/10 text-warning"
            >
              <AlertTriangle class="size-4" />
              <AlertDescription class="text-warning">
                Ada perubahan nilai yang belum dikirim ke wali kelas; RDM berisi
                nilai yang terakhir dikirim.
              </AlertDescription>
            </Alert>
            <Table v-if="result.differences.length > 0">
              <TableHeader>
                <TableRow>
                  <TableHead>Nama</TableHead>
                  <TableHead>Aplikasi</TableHead>
                  <TableHead>RDM</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow
                  v-for="row in result.differences"
                  :key="row.studentName"
                >
                  <TableCell>{{ row.studentName }}</TableCell>
                  <TableCell>{{ row.app ?? '-' }}</TableCell>
                  <TableCell>{{ row.rdm }}</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </template>
        </template>

        <Alert
          v-if="error"
          variant="destructive"
        >
          <AlertDescription>{{ error }}</AlertDescription>
        </Alert>
      </DialogBody>

      <DialogFooter v-if="account?.verifiedAt && !result">
        <Button
          variant="outline"
          :disabled="pushing"
          @click="open = false"
        >
          Batal
        </Button>
        <Button
          v-if="resendMessage"
          :disabled="pushing"
          @click="push(true)"
        >
          <Loader2
            v-if="pushing"
            class="animate-spin"
          />
          Kirim ulang
        </Button>
        <Button
          v-else
          :disabled="pushing"
          @click="push(false)"
        >
          <Loader2
            v-if="pushing"
            class="animate-spin"
          />
          Kirim
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
