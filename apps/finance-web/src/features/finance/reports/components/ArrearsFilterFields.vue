<script setup lang="ts">
import { computed, useId } from 'vue'
import { DatePicker } from '@mts241alikhlash/ui'
import { FloatingLabelField } from '@mts241alikhlash/ui/form'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@mts241alikhlash/ui/select'
import {
  ARREARS_STUDENT_STATUS_LABELS,
  PAYER_KIND_LABELS,
} from '../../shared/config'
import { isOperationalFund } from '../../shared/format'
import type {
  AcademicYearRefItem,
  ArrearsPayerItem,
  ArrearsStudentStatus,
  FundItem,
} from '../../shared/types'

const props = defineProps<{
  funds: FundItem[]
  academicYears: AcademicYearRefItem[]
  gradeOptions?: string[]
  inline?: boolean
}>()

const operationalFunds = computed(() => props.funds.filter(isOperationalFund))

const payerKind = defineModel<'ALL' | ArrearsPayerItem['payerKind']>(
  'payerKind',
  { required: true },
)
const fundId = defineModel<string>('fundId', { required: true })
const academicYearId = defineModel<string>('academicYearId', { required: true })
const overdueOnly = defineModel<'ALL' | 'OVERDUE'>('overdueOnly', {
  required: true,
})
const gradeName = defineModel<string>('gradeName', { default: 'ALL' })
const studentStatus = defineModel<'ALL' | ArrearsStudentStatus>(
  'studentStatus',
  { default: 'ALL' },
)
const asOfDate = defineModel<string>('asOfDate', { required: true })

const payerKindId = useId()
const fundSelectId = useId()
const yearSelectId = useId()
const overdueSelectId = useId()
const gradeSelectId = useId()
const studentStatusSelectId = useId()
const asOfId = useId()
</script>

<template>
  <FloatingLabelField
    label="Kategori"
    :for="payerKindId"
    :class="inline ? 'w-fit min-w-36' : undefined"
    floating
  >
    <Select
      v-model="payerKind"
      data-testid="arrears-payer-kind-filter"
    >
      <SelectTrigger
        :id="payerKindId"
        class="w-full"
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="ALL">Semua Pembayar</SelectItem>
        <SelectItem
          v-for="(label, key) in PAYER_KIND_LABELS"
          :key="key"
          :value="key"
        >
          {{ label }}
        </SelectItem>
      </SelectContent>
    </Select>
  </FloatingLabelField>

  <FloatingLabelField
    label="Pos Dana"
    :for="fundSelectId"
    :class="inline ? 'w-fit min-w-36' : undefined"
    floating
  >
    <Select
      v-model="fundId"
      data-testid="arrears-fund-filter"
    >
      <SelectTrigger
        :id="fundSelectId"
        class="w-full"
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="ALL">Semua Pos</SelectItem>
        <SelectItem
          v-for="fund in operationalFunds"
          :key="fund.id"
          :value="fund.id"
        >
          {{ fund.name }}
        </SelectItem>
      </SelectContent>
    </Select>
  </FloatingLabelField>

  <FloatingLabelField
    label="Tahun Ajaran"
    :for="yearSelectId"
    :class="inline ? 'w-fit min-w-32' : undefined"
    floating
  >
    <Select
      v-model="academicYearId"
      data-testid="arrears-year-filter"
    >
      <SelectTrigger
        :id="yearSelectId"
        class="w-full"
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="ALL">Semua Tahun</SelectItem>
        <SelectItem
          v-for="year in academicYears"
          :key="year.id"
          :value="year.id"
        >
          {{ year.name }}
        </SelectItem>
      </SelectContent>
    </Select>
  </FloatingLabelField>

  <FloatingLabelField
    label="Jatuh Tempo"
    :for="overdueSelectId"
    :class="inline ? 'w-fit min-w-36' : undefined"
    floating
  >
    <Select
      v-model="overdueOnly"
      data-testid="arrears-overdue-filter"
    >
      <SelectTrigger
        :id="overdueSelectId"
        class="w-full"
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="ALL">Semua Terbuka</SelectItem>
        <SelectItem value="OVERDUE">Menunggak Saja</SelectItem>
      </SelectContent>
    </Select>
  </FloatingLabelField>

  <FloatingLabelField
    v-if="gradeOptions && gradeOptions.length > 0"
    label="Tingkat / Kelas"
    :for="gradeSelectId"
    :class="inline ? 'w-fit min-w-32' : undefined"
    floating
  >
    <Select
      v-model="gradeName"
      data-testid="arrears-grade-filter"
    >
      <SelectTrigger
        :id="gradeSelectId"
        class="w-full"
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="ALL">Semua</SelectItem>
        <SelectItem
          v-for="grade in gradeOptions"
          :key="grade"
          :value="grade"
        >
          {{ grade }}
        </SelectItem>
      </SelectContent>
    </Select>
  </FloatingLabelField>

  <FloatingLabelField
    label="Status Santri"
    :for="studentStatusSelectId"
    :class="inline ? 'w-fit min-w-36' : undefined"
    floating
  >
    <Select
      v-model="studentStatus"
      data-testid="arrears-student-status-filter"
    >
      <SelectTrigger
        :id="studentStatusSelectId"
        class="w-full"
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="ALL">Semua Status</SelectItem>
        <SelectItem
          v-for="(label, key) in ARREARS_STUDENT_STATUS_LABELS"
          :key="key"
          :value="key"
        >
          {{ label }}
        </SelectItem>
      </SelectContent>
    </Select>
  </FloatingLabelField>

  <FloatingLabelField
    label="Per Tanggal"
    :for="asOfId"
    :class="inline ? 'w-fit min-w-40' : undefined"
    floating
  >
    <DatePicker
      :id="asOfId"
      v-model="asOfDate"
      allow-future-dates
    />
  </FloatingLabelField>
</template>
