<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { onBeforeRouteLeave, useRouter } from 'vue-router'
import { useForm } from 'vee-validate'
import { toast } from 'vue-sonner'
import { useRoleGuard } from '@mts241alikhlash/platform/auth'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@mts241alikhlash/ui/alert-dialog'
import { Badge } from '@mts241alikhlash/ui/badge'
import { Button } from '@mts241alikhlash/ui/button'
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@mts241alikhlash/ui/card'
import { toTypedSchema } from '@mts241alikhlash/ui/form'
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@mts241alikhlash/ui/tabs'
import ProfileAboutTab from '../components/ProfileAboutTab.vue'
import ProfileAccreditationTab from '../components/ProfileAccreditationTab.vue'
import ProfileHeroTab from '../components/ProfileHeroTab.vue'
import ProfileLiveSnapshotTab from '../components/ProfileLiveSnapshotTab.vue'
import ProfileVisionTab from '../components/ProfileVisionTab.vue'
import {
  schoolProfileFormSchema,
  toDraftPayload,
  toFormValues,
} from '../schemas/schoolProfileFormSchema'
import { schoolProfileAdminService } from '../services/schoolProfileAdminService'
import type {
  AdminSchoolProfileResponse,
  SchoolProfileFormValues,
  SchoolProfileTab,
} from '../types'

const router = useRouter()
const { can } = useRoleGuard()
const canUpdate = computed(() => can('portal-settings.update'))

const loading = ref(true)
const loadError = ref<string | null>(null)
const busy = ref(false)
const profileState = ref<AdminSchoolProfileResponse | null>(null)
const activeTab = ref<SchoolProfileTab>('hero')
const uploadedUrls = ref<Record<string, string>>({})
const confirmOpen = ref(false)
const confirmAction = ref<'publish' | 'discard'>('publish')

const { handleSubmit, resetForm, setValues, meta } =
  useForm<SchoolProfileFormValues>({
    validationSchema: toTypedSchema(schoolProfileFormSchema),
    keepValuesOnUnmount: true,
  })

function activeEditorial(response: AdminSchoolProfileResponse) {
  return response.draft ?? response.published ?? response.defaults
}

function applyResponse(
  response: AdminSchoolProfileResponse,
  resetFields = true,
) {
  profileState.value = response
  if (resetFields) {
    resetForm({ values: toFormValues(activeEditorial(response)) })
  }
}

async function loadProfile() {
  loading.value = true
  loadError.value = null
  const result = await schoolProfileAdminService.fetchProfile()
  loading.value = false
  if ('error' in result) {
    loadError.value = result.error
    return
  }
  applyResponse(result.data)
}

function tabForErrorPath(path: string): SchoolProfileTab {
  if (path.startsWith('hero.')) return 'hero'
  if (path.startsWith('about.vision') || path.startsWith('about.missions')) {
    return 'vision'
  }
  if (
    path.startsWith('about.accreditation') ||
    path.startsWith('highlights') ||
    path.startsWith('gravityPills')
  ) {
    return 'accreditation'
  }
  return 'about'
}

const saveDraft = handleSubmit(
  async (formValues) => {
    if (!canUpdate.value) return
    busy.value = true
    const result = await schoolProfileAdminService.saveDraft(
      toDraftPayload(formValues),
    )
    busy.value = false
    if ('error' in result) return
    applyResponse(result.data)
  },
  (validation) => {
    const firstPath = Object.keys(validation.errors)[0]
    if (firstPath) activeTab.value = tabForErrorPath(firstPath)
    toast.error('Periksa kembali isian yang belum lengkap.')
  },
)

function askConfirm(action: 'publish' | 'discard') {
  if (action === 'publish' && meta.value.dirty) return
  confirmAction.value = action
  confirmOpen.value = true
}

async function runConfirm(action: 'publish' | 'discard') {
  if (!canUpdate.value) return
  if (action === 'publish' && meta.value.dirty) return
  busy.value = true
  const result =
    action === 'publish'
      ? await schoolProfileAdminService.publish()
      : await schoolProfileAdminService.discard()
  busy.value = false
  confirmOpen.value = false
  if ('error' in result) {
    if (action === 'publish' && result.conflict) {
      await loadProfile()
    }
    return
  }
  applyResponse(result.data)
}

function fillBuiltIn() {
  if (!profileState.value || !canUpdate.value) return
  setValues(toFormValues(profileState.value.defaults), true)
}

function onUploaded(payload: { id: string; url: string }) {
  uploadedUrls.value = {
    ...uploadedUrls.value,
    [payload.id]: payload.url,
  }
}

const publishedLabel = computed(() => {
  const iso = profileState.value?.publishedAt
  if (!iso) return 'Belum pernah diterbitkan'
  const parsed = new Date(iso)
  if (Number.isNaN(parsed.getTime())) return `Terakhir terbit ${iso}`
  return `Terakhir terbit ${new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(parsed)}`
})

onBeforeRouteLeave(() => {
  if (!meta.value.dirty) return true
  if (typeof window.confirm !== 'function') return true
  return window.confirm(
    'Ada perubahan yang belum disimpan. Tinggalkan halaman ini?',
  )
})

onMounted(loadProfile)
</script>

<template>
  <div class="space-y-4 p-4 sm:p-6">
    <Card gap="none">
      <CardHeader standard>
        <CardTitle size="lg">Profil Madrasah</CardTitle>
        <Button
          type="button"
          variant="outline"
          :disabled="loading || Boolean(loadError)"
          @click="router.push('/admin/profile/preview')"
        >
          Pratinjau
        </Button>
      </CardHeader>

      <CardContent
        variant="standard"
        class="space-y-4"
      >
        <p
          v-if="loading"
          role="status"
          class="text-control text-muted-foreground"
        >
          Memuat pengaturan profil madrasah…
        </p>

        <div
          v-else-if="loadError"
          role="alert"
          class="space-y-3 rounded-md border p-4"
        >
          <p class="text-control text-destructive">{{ loadError }}</p>
          <Button
            type="button"
            variant="outline"
            @click="loadProfile"
          >
            Coba lagi
          </Button>
        </div>

        <template v-else-if="profileState">
          <div
            data-test="profile-status"
            class="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-muted/30 p-4"
          >
            <div class="space-y-1">
              <Badge
                :variant="
                  profileState.hasUnpublishedChanges
                    ? 'warning'
                    : profileState.publishedAt
                      ? 'success'
                      : 'secondary'
                "
              >
                {{
                  profileState.hasUnpublishedChanges
                    ? 'Ada perubahan belum diterbitkan'
                    : profileState.publishedAt
                      ? 'Sudah terbit'
                      : 'Isi bawaan'
                }}
              </Badge>
              <p class="text-xs text-muted-foreground">
                {{ publishedLabel }}
              </p>
              <p
                v-if="canUpdate && meta.dirty"
                class="text-xs text-warning"
              >
                Simpan draf terlebih dahulu sebelum menerbitkan.
              </p>
            </div>

            <div class="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                :disabled="
                  !canUpdate || !profileState.hasUnpublishedChanges || busy
                "
                @click="askConfirm('discard')"
              >
                Buang perubahan
              </Button>
              <Button
                type="button"
                :disabled="
                  !canUpdate ||
                  !profileState.hasUnpublishedChanges ||
                  meta.dirty ||
                  busy
                "
                @click="askConfirm('publish')"
              >
                Terbitkan
              </Button>
            </div>
          </div>

          <Tabs v-model="activeTab">
            <TabsList class="flex-wrap">
              <TabsTrigger value="hero">Hero &amp; Foto</TabsTrigger>
              <TabsTrigger value="about">Sambutan &amp; Tentang</TabsTrigger>
              <TabsTrigger value="vision">Visi &amp; Misi</TabsTrigger>
              <TabsTrigger value="accreditation"
                >Akreditasi &amp; Program</TabsTrigger
              >
              <TabsTrigger value="live">Data Live</TabsTrigger>
            </TabsList>

            <TabsContent
              v-show="activeTab === 'hero'"
              force-mount
              value="hero"
            >
              <ProfileHeroTab
                :disabled="!canUpdate || busy"
                :uploaded-urls="uploadedUrls"
                @uploaded="onUploaded"
              />
            </TabsContent>

            <TabsContent
              v-show="activeTab === 'about'"
              force-mount
              value="about"
            >
              <ProfileAboutTab
                :disabled="!canUpdate || busy"
                :uploaded-urls="uploadedUrls"
                @uploaded="onUploaded"
              />
            </TabsContent>

            <TabsContent
              v-show="activeTab === 'vision'"
              force-mount
              value="vision"
            >
              <ProfileVisionTab :disabled="!canUpdate || busy" />
            </TabsContent>

            <TabsContent
              v-show="activeTab === 'accreditation'"
              force-mount
              value="accreditation"
            >
              <ProfileAccreditationTab :disabled="!canUpdate || busy" />
            </TabsContent>

            <TabsContent
              v-show="activeTab === 'live'"
              force-mount
              value="live"
            >
              <ProfileLiveSnapshotTab :snapshot="profileState.liveSnapshot" />
            </TabsContent>
          </Tabs>
        </template>
      </CardContent>

      <CardFooter v-if="profileState && !loadError">
        <Button
          type="button"
          variant="outline"
          :disabled="!canUpdate || busy"
          @click="fillBuiltIn"
        >
          Isi dengan bawaan
        </Button>
        <Button
          type="button"
          :disabled="!canUpdate || busy"
          @click="saveDraft"
        >
          {{ busy ? 'Menyimpan…' : 'Simpan draf' }}
        </Button>
      </CardFooter>
    </Card>

    <AlertDialog
      :open="confirmOpen"
      @update:open="
        (open) => {
          if (!open) confirmOpen = false
        }
      "
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {{
              confirmAction === 'publish'
                ? 'Terbitkan profil madrasah?'
                : 'Buang semua perubahan draf?'
            }}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {{
              confirmAction === 'publish'
                ? 'Semua konten draf yang sudah disimpan akan langsung tayang di halaman utama situs madrasah.'
                : 'Draf yang belum diterbitkan akan dihapus dan digantikan oleh versi terakhir yang sudah terbit.'
            }}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Batal</AlertDialogCancel>
          <AlertDialogAction
            :disabled="busy"
            @click="runConfirm(confirmAction)"
          >
            {{
              confirmAction === 'publish'
                ? 'Terbitkan sekarang'
                : 'Buang sekarang'
            }}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </div>
</template>
