import { toast } from 'vue-sonner'
import { inventoryApi } from '../api/inventoryApi'
import type {
  ApprovalWorkflow,
  ApprovalInstance,
  CreateWorkflowPayload,
} from '../types'
import { notifyError } from '@mts241alikhlash/web-shared/utils/notify-error'

export const approvalService = {
  listPending: async (): Promise<ApprovalInstance[]> => {
    try {
      const res = await inventoryApi.getPendingApprovals()
      return res.data?.data ?? []
    } catch (e) {
      notifyError(e, 'Gagal memuat daftar persetujuan peminjaman.')
      return []
    }
  },

  listWorkflows: async (): Promise<ApprovalWorkflow[]> => {
    try {
      const res = await inventoryApi.getWorkflows()
      return res.data?.data ?? []
    } catch (error) {
      notifyError(error, 'Gagal memuat alur persetujuan.')
      return []
    }
  },

  createWorkflow: async (payload: CreateWorkflowPayload): Promise<boolean> => {
    try {
      await inventoryApi.createWorkflow(payload)
      toast.success('Alur persetujuan berhasil disimpan.')
      return true
    } catch (e) {
      notifyError(e, 'Gagal menyimpan alur persetujuan.')
      return false
    }
  },

  process: async (
    id: string,
    action: 'APPROVE' | 'REJECT',
    note?: string,
    forwardToNextApprover?: boolean,
  ): Promise<boolean> => {
    try {
      const res = await inventoryApi.processApproval(id, {
        action,
        note,
        forwardToNextApprover,
      })
      const outcome = res.data?.data?.action
      toast.success(
        outcome === 'REJECT'
          ? 'Pengajuan berhasil ditolak.'
          : outcome === 'APPROVE_STEP'
            ? 'Disetujui dan diteruskan ke penyetuju berikutnya.'
            : 'Pengajuan berhasil disetujui.',
      )
      return true
    } catch (e) {
      notifyError(e, 'Gagal memproses persetujuan.')
      return false
    }
  },
}
