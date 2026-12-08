<script setup lang="ts">
import { watch } from 'vue'
import { useForm } from 'vee-validate'
import { ImageOff, RefreshCw, Save } from '@lucide/vue'
import { FileDropzone } from '@mts241alikhlash/ui'
import { Alert, AlertDescription, AlertTitle } from '@mts241alikhlash/ui/alert'
import { Button } from '@mts241alikhlash/ui/button'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@mts241alikhlash/ui/card'
import { FloatingField, FormControl } from '@mts241alikhlash/ui/form'
import { Input } from '@mts241alikhlash/ui/input'
import { Skeleton } from '@mts241alikhlash/ui/skeleton'
import { Textarea } from '@mts241alikhlash/ui/textarea'
import { toast } from 'vue-sonner'
import { extractFirstFile, validateImageUpload } from '@/shared/api/imageUpload'
import { letterheadFormSchema } from '../schemas/settingsSchemas'
import type {
  CorrespondenceSetting,
  SettingAssetSlot,
  UpdateSettingPayload,
} from '../services/settingsService'

const props = defineProps<{
  setting: CorrespondenceSetting | undefined
  isLoading: boolean
  isError: boolean
  canManage: boolean
  saving: boolean
  uploadingSlot: SettingAssetSlot | null
  assetUrls: Record<SettingAssetSlot, string | null>
}>()

const emit = defineEmits<{
  save: [payload: UpdateSettingPayload]
  uploadAsset: [payload: { slot: SettingAssetSlot; file: File }]
  retry: []
}>()

const ASSET_SLOTS: readonly {
  slot: SettingAssetSlot
  title: string
  hint: string
  alt: string
}[] = [
  {
    slot: 'logo',
    title: 'Logo Kop & Watermark',
    hint: 'PNG/JPG/WebP, maks 5 MB. Dipakai pada kop surat kiri dan watermark.',
    alt: 'Logo kop madrasah',
  },
  {
    slot: 'stamp',
    title: 'Stempel Digital Madrasah',
    hint: 'PNG transparan disarankan, maks 5 MB.',
    alt: 'Stempel digital madrasah',
  },
  {
    slot: 'basmalah',
    title: 'Kaligrafi Basmalah (Opsional)',
    hint: 'PNG/JPG/WebP, maks 5 MB. Kosongkan untuk memakai teks Arab baku.',
    alt: 'Kaligrafi Basmalah',
  },
]

const { handleSubmit, resetForm } = useForm({
  validationSchema: letterheadFormSchema,
  initialValues: {
    institutionTitle: '',
    arabicInstitutionName: '',
    addressLines: '',
    phone: '',
    email: '',
    accreditationBar: '',
    institutionCode: '',
    defaultCity: '',
    defaultNumberPattern: '',
    closingMottoArabic: '',
  },
})

watch(
  () => props.setting,
  (setting) => {
    if (!setting) return
    resetForm({
      values: {
        institutionTitle: setting.institutionTitle,
        arabicInstitutionName: setting.arabicInstitutionName,
        addressLines: setting.addressLines,
        phone: setting.phone ?? '',
        email: setting.email ?? '',
        accreditationBar: setting.accreditationBar ?? '',
        institutionCode: setting.institutionCode,
        defaultCity: setting.defaultCity,
        defaultNumberPattern: setting.defaultNumberPattern,
        closingMottoArabic: setting.closingMottoArabic,
      },
    })
  },
  { immediate: true },
)

const onSubmit = handleSubmit((form) => {
  if (!props.canManage) return
  emit('save', {
    institutionTitle: form.institutionTitle.trim(),
    arabicInstitutionName: form.arabicInstitutionName.trim(),
    addressLines: form.addressLines.trim(),
    phone: form.phone.trim() || null,
    email: form.email.trim() || null,
    accreditationBar: form.accreditationBar.trim() || null,
    institutionCode: form.institutionCode.trim(),
    defaultCity: form.defaultCity.trim(),
    defaultNumberPattern: form.defaultNumberPattern.trim(),
    closingMottoArabic: form.closingMottoArabic.trim(),
  })
})

function handleAssetSelect(slot: SettingAssetSlot, event: Event): void {
  if (!props.canManage) return
  const file = extractFirstFile(event)
  if (!file) return
  const validationError = validateImageUpload(file)
  if (validationError) {
    toast.error(validationError)
    return
  }
  emit('uploadAsset', { slot, file })
}
</script>

<template>
  <div class="space-y-4">
    <div
      v-if="isLoading"
      class="space-y-4"
    >
      <Card gap="none">
        <CardContent
          variant="standard"
          class="space-y-3"
        >
          <Skeleton class="h-6 w-48" />
          <Skeleton class="h-10 w-full" />
          <Skeleton class="h-10 w-full" />
        </CardContent>
      </Card>
    </div>

    <Alert
      v-else-if="isError"
      variant="destructive"
      role="alert"
    >
      <AlertTitle>Gagal memuat pengaturan kop surat</AlertTitle>
      <AlertDescription
        class="flex flex-wrap items-center justify-between gap-2"
      >
        <span>Terjadi gangguan saat mengambil pengaturan persuratan.</span>
        <Button
          type="button"
          variant="outline"
          @click="emit('retry')"
        >
          <RefreshCw aria-hidden="true" />
          Muat Ulang
        </Button>
      </AlertDescription>
    </Alert>

    <template v-else-if="setting">
      <form
        class="space-y-4"
        @submit.prevent="onSubmit"
      >
        <div class="grid gap-4 lg:grid-cols-2">
          <Card gap="none">
            <CardHeader standard>
              <CardTitle size="md">Identitas Kop Surat</CardTitle>
            </CardHeader>
            <CardContent
              variant="standard"
              class="space-y-3"
            >
              <FloatingField
                v-slot="{ componentField }"
                name="institutionTitle"
                label="Nama Utama Lembaga"
                required
              >
                <FormControl>
                  <Input
                    v-bind="componentField"
                    name="institutionTitle"
                    :disabled="!canManage || saving"
                  />
                </FormControl>
              </FloatingField>

              <FloatingField
                v-slot="{ componentField }"
                name="arabicInstitutionName"
                label="Nama Lembaga (Teks Arab)"
                required
              >
                <FormControl>
                  <Input
                    v-bind="componentField"
                    name="arabicInstitutionName"
                    dir="rtl"
                    class="font-arabic"
                    :disabled="!canManage || saving"
                  />
                </FormControl>
              </FloatingField>

              <FloatingField
                v-slot="{ componentField }"
                name="addressLines"
                label="Alamat Kop Surat"
                required
                always-float
              >
                <FormControl>
                  <Textarea
                    v-bind="componentField"
                    name="addressLines"
                    rows="3"
                    :disabled="!canManage || saving"
                  />
                </FormControl>
              </FloatingField>

              <div class="grid gap-4 sm:grid-cols-2">
                <FloatingField
                  v-slot="{ componentField }"
                  name="phone"
                  label="Telepon"
                >
                  <FormControl>
                    <Input
                      v-bind="componentField"
                      name="phone"
                      :disabled="!canManage || saving"
                    />
                  </FormControl>
                </FloatingField>

                <FloatingField
                  v-slot="{ componentField }"
                  name="email"
                  label="Email"
                >
                  <FormControl>
                    <Input
                      v-bind="componentField"
                      name="email"
                      type="email"
                      :disabled="!canManage || saving"
                    />
                  </FormControl>
                </FloatingField>
              </div>

              <FloatingField
                v-slot="{ componentField }"
                name="accreditationBar"
                label="Baris NSM & Akreditasi"
              >
                <FormControl>
                  <Input
                    v-bind="componentField"
                    name="accreditationBar"
                    :disabled="!canManage || saving"
                  />
                </FormControl>
              </FloatingField>
            </CardContent>
          </Card>

          <Card gap="none">
            <CardHeader standard>
              <CardTitle size="md">Penomoran & Penutup Surat</CardTitle>
            </CardHeader>
            <CardContent
              variant="standard"
              class="space-y-3"
            >
              <div class="grid gap-4 sm:grid-cols-2">
                <FloatingField
                  v-slot="{ componentField }"
                  name="institutionCode"
                  label="Kode Lembaga"
                  required
                >
                  <FormControl>
                    <Input
                      v-bind="componentField"
                      name="institutionCode"
                      :disabled="!canManage || saving"
                    />
                  </FormControl>
                </FloatingField>

                <FloatingField
                  v-slot="{ componentField }"
                  name="defaultCity"
                  label="Kota Default Surat"
                  required
                >
                  <FormControl>
                    <Input
                      v-bind="componentField"
                      name="defaultCity"
                      :disabled="!canManage || saving"
                    />
                  </FormControl>
                </FloatingField>
              </div>

              <div class="space-y-1">
                <FloatingField
                  v-slot="{ componentField }"
                  name="defaultNumberPattern"
                  label="Pola Nomor Surat Default"
                  required
                >
                  <FormControl>
                    <Input
                      v-bind="componentField"
                      name="defaultNumberPattern"
                      class="tabular-nums"
                      :disabled="!canManage || saving"
                    />
                  </FormControl>
                </FloatingField>
                <p class="text-control text-muted-foreground">
                  Token yang tersedia: {seq}, {inst}, {code}, {romanMonth},
                  {month}, {year}.
                </p>
              </div>

              <FloatingField
                v-slot="{ componentField }"
                name="closingMottoArabic"
                label="Motto Penutup (Teks Arab)"
                required
                always-float
              >
                <FormControl>
                  <Textarea
                    v-bind="componentField"
                    name="closingMottoArabic"
                    dir="rtl"
                    rows="3"
                    class="font-arabic"
                    :disabled="!canManage || saving"
                  />
                </FormControl>
              </FloatingField>
            </CardContent>
          </Card>
        </div>

        <div
          v-if="canManage"
          class="flex justify-end"
        >
          <Button
            type="submit"
            :disabled="saving"
            data-testid="save-settings-button"
          >
            <Save aria-hidden="true" />
            {{ saving ? 'Menyimpan...' : 'Simpan Pengaturan' }}
          </Button>
        </div>
      </form>

      <Card gap="none">
        <CardHeader standard>
          <CardTitle size="md">Aset Gambar Kop & Stempel</CardTitle>
        </CardHeader>
        <CardContent variant="standard">
          <div class="grid gap-4 md:grid-cols-3">
            <div
              v-for="item in ASSET_SLOTS"
              :key="item.slot"
              class="flex flex-col gap-3 rounded-md border p-3"
              :data-testid="`setting-asset-${item.slot}`"
            >
              <div class="space-y-1">
                <p class="text-control font-medium text-foreground">
                  {{ item.title }}
                </p>
                <p class="text-control text-muted-foreground">
                  {{ item.hint }}
                </p>
              </div>

              <div
                class="flex h-28 items-center justify-center rounded-md border bg-muted/30 p-2"
              >
                <img
                  v-if="assetUrls[item.slot]"
                  :src="assetUrls[item.slot] ?? undefined"
                  :alt="item.alt"
                  class="max-h-full max-w-full object-contain"
                />
                <div
                  v-else
                  class="flex flex-col items-center gap-1 text-muted-foreground"
                >
                  <ImageOff
                    class="size-5"
                    aria-hidden="true"
                  />
                  <span class="text-control">Belum ada gambar</span>
                </div>
              </div>

              <FileDropzone
                v-if="canManage"
                accept=".png,.jpg,.jpeg,.webp"
                :aria-label="`Unggah ${item.title}`"
                placeholder="Klik atau tarik gambar ke sini"
                hint="PNG, JPG, atau WebP (maks 5 MB)"
                :disabled="uploadingSlot === item.slot"
                @change="(event) => handleAssetSelect(item.slot, event)"
              />
            </div>
          </div>
        </CardContent>
      </Card>
    </template>
  </div>
</template>
