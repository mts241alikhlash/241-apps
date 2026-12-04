import { computed } from 'vue'
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import { useAuthSession } from '@mts241alikhlash/platform/auth'
import { toast } from 'vue-sonner'
import { accountsService } from '../../settings/services/accountsService'
import { fundsService } from '../../settings/services/fundsService'
import { PAYER_KINDS } from '../../shared/config'
import { extractFinanceError } from '../../shared/format'
import { referencesService } from '../../shared/services/referencesService'
import type {
  CreateConcessionPayload,
  CreateFeePackagePayload,
  CreateFeeTypePayload,
  StudentBillItem,
  UpdateConcessionPayload,
  UpdateFeePackagePayload,
  UpdateFeeTypePayload,
} from '../../shared/types'
import { feeConfigsService } from '../services/feeConfigsService'

export interface PayerLookupDisplay {
  userId: string
  name: string
  code: string
  kind: StudentBillItem['payerKind']
}

export function useFeeConfigs() {
  const queryClient = useQueryClient()
  const { hasPermission } = useAuthSession()

  const canRead = computed(
    () =>
      hasPermission('finance-fee-configs.read') ||
      hasPermission('finance-fee-configs.manage'),
  )
  const canManage = computed(() => hasPermission('finance-fee-configs.manage'))
  const canReadReferences = computed(() =>
    hasPermission('finance-reports.read'),
  )

  const feeTypesQuery = useQuery({
    queryKey: ['finance', 'fee-configs', 'types'],
    queryFn: () => feeConfigsService.listFeeTypes(),
    enabled: canRead,
  })

  const feePackagesQuery = useQuery({
    queryKey: ['finance', 'fee-configs', 'packages'],
    queryFn: () => feeConfigsService.listFeePackages(),
    enabled: canRead,
  })

  const concessionsQuery = useQuery({
    queryKey: ['finance', 'fee-configs', 'concessions'],
    queryFn: () => feeConfigsService.listConcessions(),
    enabled: canRead,
  })

  const fundsQuery = useQuery({
    queryKey: ['finance', 'funds'],
    queryFn: () => fundsService.listFunds(),
  })

  const accountsQuery = useQuery({
    queryKey: ['finance', 'accounts'],
    queryFn: () => accountsService.listAccounts(),
  })

  const studentsQuery = useQuery({
    queryKey: ['finance', 'references', 'students', 'all'],
    queryFn: () => referencesService.searchStudents({ limit: 1000 }),
    enabled: canReadReferences,
  })

  const applicantsQuery = useQuery({
    queryKey: ['finance', 'references', 'applicants', 'all'],
    queryFn: () => referencesService.searchApplicants({ limit: 1000 }),
    enabled: canReadReferences,
  })

  const payersByUserId = computed(() => {
    const map = new Map<string, PayerLookupDisplay>()
    for (const applicant of applicantsQuery.data.value ?? []) {
      map.set(applicant.userId, {
        userId: applicant.userId,
        name: applicant.fullName,
        code: applicant.registrationNumber,
        kind: PAYER_KINDS.APPLICANT,
      })
    }
    for (const student of studentsQuery.data.value ?? []) {
      map.set(student.userId, {
        userId: student.userId,
        name: student.fullName?.trim() || student.nis,
        code: student.nis,
        kind: PAYER_KINDS.STUDENT,
      })
    }
    return map
  })

  async function invalidateFeeConfigs() {
    await queryClient.invalidateQueries({
      queryKey: ['finance', 'fee-configs'],
    })
  }

  const createFeeTypeMutation = useMutation({
    mutationFn: (payload: CreateFeeTypePayload) =>
      feeConfigsService.createFeeType(payload),
    onSuccess: async (created) => {
      toast.success(`Jenis biaya "${created.name}" berhasil ditambahkan.`)
      await invalidateFeeConfigs()
    },
    onError: (error: unknown) => {
      toast.error(extractFinanceError(error, 'Gagal menambahkan jenis biaya.'))
    },
  })

  const updateFeeTypeMutation = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string
      payload: UpdateFeeTypePayload
    }) => feeConfigsService.updateFeeType(id, payload),
    onSuccess: async (updated) => {
      toast.success(`Jenis biaya "${updated.name}" berhasil diperbarui.`)
      await invalidateFeeConfigs()
    },
    onError: (error: unknown) => {
      toast.error(extractFinanceError(error, 'Gagal memperbarui jenis biaya.'))
    },
  })

  const createFeePackageMutation = useMutation({
    mutationFn: (payload: CreateFeePackagePayload) =>
      feeConfigsService.createFeePackage(payload),
    onSuccess: async (created) => {
      toast.success(`Paket biaya "${created.name}" berhasil ditambahkan.`)
      await invalidateFeeConfigs()
    },
    onError: (error: unknown) => {
      toast.error(extractFinanceError(error, 'Gagal menambahkan paket biaya.'))
    },
  })

  const updateFeePackageMutation = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string
      payload: UpdateFeePackagePayload
    }) => feeConfigsService.updateFeePackage(id, payload),
    onSuccess: async (updated) => {
      toast.success(`Paket biaya "${updated.name}" berhasil diperbarui.`)
      await invalidateFeeConfigs()
    },
    onError: (error: unknown) => {
      toast.error(extractFinanceError(error, 'Gagal memperbarui paket biaya.'))
    },
  })

  const createConcessionMutation = useMutation({
    mutationFn: (payload: CreateConcessionPayload) =>
      feeConfigsService.createConcession(payload),
    onSuccess: async () => {
      toast.success('Keringanan biaya santri berhasil disimpan.')
      await invalidateFeeConfigs()
    },
    onError: (error: unknown) => {
      toast.error(extractFinanceError(error, 'Gagal menyimpan keringanan.'))
    },
  })

  const updateConcessionMutation = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string
      payload: UpdateConcessionPayload
    }) => feeConfigsService.updateConcession(id, payload),
    onSuccess: async () => {
      toast.success('Keringanan biaya santri berhasil diperbarui.')
      await invalidateFeeConfigs()
    },
    onError: (error: unknown) => {
      toast.error(extractFinanceError(error, 'Gagal memperbarui keringanan.'))
    },
  })

  return {
    canManage,
    feeTypes: computed(() => feeTypesQuery.data.value ?? []),
    feeTypesPending: feeTypesQuery.isPending,
    feeTypesError: feeTypesQuery.isError,
    refetchFeeTypes: feeTypesQuery.refetch,
    feePackages: computed(() => feePackagesQuery.data.value ?? []),
    feePackagesPending: feePackagesQuery.isPending,
    feePackagesError: feePackagesQuery.isError,
    refetchFeePackages: feePackagesQuery.refetch,
    concessions: computed(() => concessionsQuery.data.value ?? []),
    concessionsPending: concessionsQuery.isPending,
    concessionsError: concessionsQuery.isError,
    refetchConcessions: concessionsQuery.refetch,
    funds: computed(() => fundsQuery.data.value ?? []),
    accounts: computed(() => accountsQuery.data.value ?? []),
    students: computed(() => studentsQuery.data.value ?? []),
    applicants: computed(() => applicantsQuery.data.value ?? []),
    payersByUserId,
    createFeeTypeMutation,
    updateFeeTypeMutation,
    createFeePackageMutation,
    updateFeePackageMutation,
    createConcessionMutation,
    updateConcessionMutation,
  }
}
