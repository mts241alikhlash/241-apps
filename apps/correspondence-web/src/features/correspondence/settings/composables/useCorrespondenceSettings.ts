import { computed, ref, watch } from 'vue'
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import { toast } from 'vue-sonner'
import { useAuthSession } from '@mts241alikhlash/platform/auth'
import { extractCorrespondenceError } from '@/shared/api/errorMessage'
import { useAuthenticatedAsset } from '@/shared/api/useAuthenticatedAsset'
import {
  type CreateSignerPayload,
  type SettingAssetSlot,
  settingsService,
  type UpdateSettingPayload,
  type UpdateSignerPayload,
} from '../services/settingsService'

export function useCorrespondenceSettings() {
  const { hasPermission } = useAuthSession()
  const queryClient = useQueryClient()

  const canManage = computed(() =>
    hasPermission('correspondence-settings.manage'),
  )

  const settingQuery = useQuery({
    queryKey: ['correspondence', 'settings'],
    queryFn: () => settingsService.getSetting(),
  })

  const signersQuery = useQuery({
    queryKey: ['correspondence', 'signers'],
    queryFn: () => settingsService.listSigners(true),
  })

  const logoAsset = useAuthenticatedAsset(
    () =>
      settingsService.downloadAssetOrNull(
        'logo',
        Boolean(settingQuery.data.value?.logoStorageKey),
      ),
    { immediate: false },
  )

  const stampAsset = useAuthenticatedAsset(
    () =>
      settingsService.downloadAssetOrNull(
        'stamp',
        Boolean(settingQuery.data.value?.stampStorageKey),
      ),
    { immediate: false },
  )

  const basmalahAsset = useAuthenticatedAsset(
    () =>
      settingsService.downloadAssetOrNull(
        'basmalah',
        Boolean(settingQuery.data.value?.basmalahStorageKey),
      ),
    { immediate: false },
  )

  watch(
    () => settingQuery.data.value?.logoStorageKey,
    (key) => {
      if (key) void logoAsset.reload()
      else logoAsset.clear()
    },
    { immediate: true },
  )

  watch(
    () => settingQuery.data.value?.stampStorageKey,
    (key) => {
      if (key) void stampAsset.reload()
      else stampAsset.clear()
    },
    { immediate: true },
  )

  watch(
    () => settingQuery.data.value?.basmalahStorageKey,
    (key) => {
      if (key) void basmalahAsset.reload()
      else basmalahAsset.clear()
    },
    { immediate: true },
  )

  const assetUrls = computed<Record<SettingAssetSlot, string | null>>(() => ({
    logo: logoAsset.objectUrl.value,
    stamp: stampAsset.objectUrl.value,
    basmalah: basmalahAsset.objectUrl.value,
  }))

  const uploadingSlot = ref<SettingAssetSlot | null>(null)

  const updateSettingMutation = useMutation({
    mutationFn: (payload: UpdateSettingPayload) =>
      settingsService.updateSetting(payload),
    onSuccess: (updated) => {
      queryClient.setQueryData(['correspondence', 'settings'], updated)
      void queryClient.invalidateQueries({
        queryKey: ['correspondence', 'settings'],
      })
      toast.success('Pengaturan kop surat berhasil disimpan.')
    },
    onError: (error: unknown) => {
      toast.error(
        extractCorrespondenceError(
          error,
          'Gagal menyimpan pengaturan kop surat.',
        ),
      )
    },
  })

  const uploadAssetMutation = useMutation({
    mutationFn: async (input: { slot: SettingAssetSlot; file: File }) => {
      uploadingSlot.value = input.slot
      return settingsService.uploadAsset(input.slot, input.file)
    },
    onSuccess: async (updated, input) => {
      queryClient.setQueryData(['correspondence', 'settings'], updated)
      if (input.slot === 'logo') await logoAsset.reload()
      else if (input.slot === 'stamp') await stampAsset.reload()
      else await basmalahAsset.reload()
      void queryClient.invalidateQueries({
        queryKey: ['correspondence', 'settings'],
      })
      toast.success('Gambar aset berhasil diunggah.')
    },
    onError: (error: unknown) => {
      toast.error(
        extractCorrespondenceError(error, 'Gagal mengunggah gambar aset.'),
      )
    },
    onSettled: () => {
      uploadingSlot.value = null
    },
  })

  const createSignerMutation = useMutation({
    mutationFn: async (input: {
      payload: CreateSignerPayload
      signatureFile?: File | null
    }) => {
      const created = await settingsService.createSigner(input.payload)
      if (!input.signatureFile) {
        return { signer: created, uploadError: null as unknown }
      }
      try {
        const updated = await settingsService.uploadSignerSignature(
          created.id,
          input.signatureFile,
        )
        return { signer: updated, uploadError: null as unknown }
      } catch (error: unknown) {
        return { signer: created, uploadError: error }
      }
    },
    onSuccess: (result) => {
      if (!result.uploadError) {
        toast.success('Penandatangan berhasil ditambahkan.')
      }
    },
    onSettled: () => {
      void queryClient.invalidateQueries({
        queryKey: ['correspondence', 'signers'],
      })
    },
  })

  const updateSignerMutation = useMutation({
    mutationFn: async (input: {
      id: string
      payload: UpdateSignerPayload
      signatureFile?: File | null
    }) => {
      const updated = await settingsService.updateSigner(
        input.id,
        input.payload,
      )
      if (input.signatureFile) {
        return settingsService.uploadSignerSignature(
          updated.id,
          input.signatureFile,
        )
      }
      return updated
    },
    onSuccess: () => {
      toast.success('Penandatangan berhasil diperbarui.')
    },
    onSettled: () => {
      void queryClient.invalidateQueries({
        queryKey: ['correspondence', 'signers'],
      })
    },
  })

  const deleteSignerMutation = useMutation({
    mutationFn: (id: string) => settingsService.deleteSigner(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ['correspondence', 'signers'],
      })
      toast.success('Penandatangan berhasil dihapus.')
    },
    onError: (error: unknown) => {
      toast.error(
        extractCorrespondenceError(error, 'Gagal menghapus penandatangan.'),
      )
    },
  })

  return {
    canManage,
    setting: settingQuery.data,
    settingPending: settingQuery.isPending,
    settingError: settingQuery.isError,
    refetchSetting: settingQuery.refetch,
    signers: computed(() => signersQuery.data.value ?? []),
    signersPending: signersQuery.isPending,
    signersError: signersQuery.isError,
    refetchSigners: signersQuery.refetch,
    assetUrls,
    uploadingSlot: computed(() => uploadingSlot.value),
    updateSettingMutation,
    uploadAssetMutation,
    createSignerMutation,
    updateSignerMutation,
    deleteSignerMutation,
  }
}
