<script setup lang="ts">
import { useBreadcrumbs } from '@mts241alikhlash/web-shared/composables/useBreadcrumbs'
import { computed, nextTick, onMounted, ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@mts241alikhlash/ui/card'
import { DataTable, BackButton } from '@mts241alikhlash/ui'
import { toast } from 'vue-sonner'
import type {
  InventoryAsset,
  InventoryAssetUnit,
  InventoryMetadata,
  AssetSavePayload,
  LabelUnit,
} from '../types'
import AssetForm from '../components/AssetForm.vue'
import UnitLabelSheet from '../components/UnitLabelSheet.vue'
import UnitEditDialog from '../components/UnitEditDialog.vue'
import {
  DEFAULT_PAPER_ID,
  PAPER_SIZES,
  labelSheetLayout,
} from '../logic/labelSheetLayout'
import { createUnitColumns } from '../components/unitColumns'
import { Button } from '@mts241alikhlash/ui'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@mts241alikhlash/ui/select'
import { Plus, Printer } from '@lucide/vue'
import { inventoryReferenceService } from '../services/inventoryReferenceService'
import { assetService } from '../services/assetService'
import { notifyIfOutage } from '@mts241alikhlash/web-shared/utils/notify-outage'

const router = useRouter()
const route = useRoute()
const assetId = route.params.id as string

const isSaving = ref(false)
const isLoadingAsset = ref(true)
const asset = ref<InventoryAsset | null>(null)

const metadata = ref<InventoryMetadata>({
  categories: [],
  locations: [],
  conditions: [],
  statuses: [],
  fundingSources: [],
})

async function loadMetadataAndAsset() {
  try {
    const [meta, fetched] = await Promise.all([
      inventoryReferenceService.fetchMetadata(),
      assetService.fetchOne(assetId),
    ])
    if (meta) {
      metadata.value = meta
    }
    if (fetched) {
      asset.value = fetched
    }
  } catch {
    toast.error('Gagal memuat detail data aset.')
  } finally {
    isLoadingAsset.value = false
  }
}

onMounted(() => {
  void loadMetadataAndAsset()
})

async function handleSave(payload: AssetSavePayload) {
  isSaving.value = true
  const updated = await assetService.update(assetId, payload)
  isSaving.value = false
  if (updated) void router.push({ name: 'inventory-assets' })
}

function handleCancel() {
  void router.push({ name: 'inventory-assets' })
}

const isUnitSaving = ref(false)

async function reloadAsset() {
  try {
    const fresh = await assetService.fetchOne(assetId)
    if (fresh) asset.value = fresh
  } catch (err) {
    notifyIfOutage(err)
  }
}

async function addOneUnit() {
  const first = asset.value?.units?.[0]
  if (!first) {
    toast.error('Tidak ada unit acuan untuk default kondisi/status/lokasi.')
    return
  }
  isUnitSaving.value = true
  const added = await assetService.addUnit(assetId, {
    conditionId: first.conditionId,
    statusId: first.statusId,
    locationId: first.locationId,
  })
  isUnitSaving.value = false
  if (added) await reloadAsset()
}

async function removeUnit(unitId: string) {
  isUnitSaving.value = true
  const removed = await assetService.removeUnit(unitId)
  isUnitSaving.value = false
  if (removed) await reloadAsset()
}

const isUnitEditOpen = ref(false)
const editingUnit = ref<InventoryAssetUnit | null>(null)

function openEditUnit(u: InventoryAssetUnit) {
  editingUnit.value = u
  isUnitEditOpen.value = true
}

const labelSheetRef = ref<{ print: () => Promise<void> } | null>(null)
const printUnits = ref<LabelUnit[]>([])
const paperSize = ref(DEFAULT_PAPER_ID)

const sheetPlan = computed(() => labelSheetLayout(paperSize.value))

async function printLabels(units: InventoryAssetUnit[]) {
  if (units.length === 0) return
  printUnits.value = units.map((u) => ({
    id: u.id,
    unitNumber: u.unitNumber,
    assetName: asset.value?.name ?? '',
  }))
  await nextTick()
  await labelSheetRef.value?.print()
}

const selectedUnits = ref<InventoryAssetUnit[]>([])

function handleUnitSelectionChange(rows: InventoryAssetUnit[]) {
  selectedUnits.value = rows
}

function printSelectedUnits() {
  void printLabels(selectedUnits.value)
}

const unitColumns = computed(() =>
  createUnitColumns({
    isSaving: isUnitSaving.value,
    canDelete: (asset.value?.units?.length ?? 0) > 1,
    onPrint: (unit) => {
      void printLabels([unit])
    },
    onEdit: openEditUnit,
    onDelete: (unit) => {
      void removeUnit(unit.id)
    },
  }),
)

useBreadcrumbs(() => {
  const name = asset.value?.name
  if (!name) return null
  const trail = route.meta.breadcrumbs ?? []
  return [...trail.slice(0, -1), { title: name }]
})
</script>

<template>
  <div class="w-full space-y-6 p-4 sm:p-6">
    <Card
      gap="none"
      class="overflow-visible rounded-none border-0 bg-transparent shadow-none ring-0"
    >
      <CardHeader plain>
        <div class="flex items-center gap-3">
          <BackButton
            label="Kembali ke daftar aset"
            @click="handleCancel"
          />
          <div>
            <CardTitle size="lg">Ubah Detail Aset</CardTitle>
            <p class="text-sm text-muted-foreground mt-1">
              Sesuaikan informasi detail aset logistik sekolah di bawah ini.
            </p>
          </div>
        </div>
      </CardHeader>
      <CardContent class="p-0 sm:px-0">
        <div
          v-if="isLoadingAsset"
          class="flex items-center justify-center py-12"
        >
          <span class="text-muted-foreground">Memuat data aset...</span>
        </div>
        <AssetForm
          v-else-if="asset"
          :asset="asset"
          :metadata="metadata"
          :is-saving="isSaving"
          @save="handleSave"
          @cancel="handleCancel"
        />
      </CardContent>
    </Card>

    <Card
      v-if="asset"
      gap="none"
      class="mt-6 overflow-hidden"
    >
      <CardHeader plain>
        <div>
          <CardTitle size="md">
            Unit ({{ asset.units?.length ?? 0 }})
          </CardTitle>
          <p class="text-sm text-muted-foreground mt-1">
            Tiap unit punya nomornya sendiri untuk ditempel & dipinjam.
          </p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <span class="text-xs text-muted-foreground mr-1">
            {{ sheetPlan.labelsPerPage }} label/halaman
          </span>
          <Select
            :model-value="paperSize"
            @update:model-value="paperSize = String($event)"
          >
            <SelectTrigger class="w-[190px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem
                v-for="paper in PAPER_SIZES"
                :key="paper.id"
                :value="paper.id"
              >
                {{ paper.label }}
              </SelectItem>
            </SelectContent>
          </Select>
          <Button
            v-if="selectedUnits.length > 0"
            variant="outline"
            @click="printSelectedUnits"
          >
            <Printer class="h-4 w-4" /> Cetak Terpilih ({{
              selectedUnits.length
            }})
          </Button>
          <Button
            variant="outline"
            :disabled="!asset.units || asset.units.length === 0"
            @click="printLabels(asset.units ?? [])"
          >
            <Printer class="h-4 w-4" /> Cetak Semua
          </Button>
          <Button
            variant="outline"
            :disabled="isUnitSaving"
            @click="addOneUnit"
          >
            <Plus class="h-4 w-4" /> Tambah Unit
          </Button>
        </div>
      </CardHeader>
      <CardContent class="p-0 sm:px-0">
        <DataTable
          :columns="unitColumns"
          :data="asset.units ?? []"
          :is-loading="false"
          item-label="unit"
          @selection-change="handleUnitSelectionChange"
        />
      </CardContent>
    </Card>
  </div>

  <UnitEditDialog
    v-model:open="isUnitEditOpen"
    :unit="editingUnit"
    :metadata="metadata"
    @saved="reloadAsset"
  />

  <UnitLabelSheet
    ref="labelSheetRef"
    :units="printUnits"
    :paper-size="paperSize"
  />
</template>
