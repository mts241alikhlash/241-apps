<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  AlertTriangle,
  Copy,
  Download,
  Printer,
  RefreshCw,
  Save,
  Send,
} from '@lucide/vue'
import { BackButton, DatePicker } from '@mts241alikhlash/ui'
import { Alert, AlertDescription, AlertTitle } from '@mts241alikhlash/ui/alert'
import { Badge } from '@mts241alikhlash/ui/badge'
import { Button } from '@mts241alikhlash/ui/button'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@mts241alikhlash/ui/card'
import { Checkbox } from '@mts241alikhlash/ui/checkbox'
import { FloatingLabelField } from '@mts241alikhlash/ui/form'
import { Input } from '@mts241alikhlash/ui/input'
import { Label } from '@mts241alikhlash/ui/label'
import {
  type AcceptableValue,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@mts241alikhlash/ui/select'
import { Skeleton } from '@mts241alikhlash/ui/skeleton'
import { Switch } from '@mts241alikhlash/ui/switch'
import { Textarea } from '@mts241alikhlash/ui/textarea'
import { useBreadcrumbs } from '@mts241alikhlash/web-shared/composables/useBreadcrumbs'
import { toast } from 'vue-sonner'
import DecreeSectionsEditor from '@/features/correspondence/templates/components/DecreeSectionsEditor.vue'
import RichTextEditor from '@/features/correspondence/templates/components/RichTextEditor.vue'
import {
  LAYOUT_TYPE_LABELS,
  placeholdersForEntitySource,
} from '@/features/correspondence/templates/config/placeholders'
import {
  createEmptyDecreeSections,
  decreeSectionsObjectSchema,
  sanitizeDecreeSections,
} from '@/features/correspondence/templates/schemas/templatesSchemas'
import type {
  DecreeSections,
  LetterLayoutType,
  TemplateEntitySource,
} from '@/features/correspondence/templates/services/templatesService'
import { extractCorrespondenceError } from '@/shared/api/errorMessage'
import LetterPrintDocument from '../components/LetterPrintDocument.vue'
import SiakadEntityPicker from '../components/SiakadEntityPicker.vue'
import { useOutgoingEditorData } from '../composables/useOutgoingLetters'
import {
  OUTGOING_STATUS_LABELS,
  OUTGOING_STATUS_VARIANTS,
} from '../schemas/outgoingSchemas'
import type {
  CreateOutgoingLetterPayload,
  LetterPrintLetterhead,
  LetterPrintSigner,
  OutgoingLetterMode,
  UpdateOutgoingLetterPayload,
} from '../services/outgoingService'
import { toDateInputValue, tryFormatHijriDate } from '../utils/hijriDate'
import {
  type EmployeeTableRow,
  substituteHtmlPlaceholders,
  substituteTextPlaceholders,
} from '../utils/sanitizeLetterHtml'

const route = useRoute()
const router = useRouter()

const letterId = computed(() =>
  typeof route.params.id === 'string' && route.params.id.length > 0
    ? route.params.id
    : undefined,
)
const isNewMode = computed(() => !letterId.value)

const signerId = ref<string | null>(null)
const {
  canCreate,
  canUpdate,
  canSignDigital,
  letter,
  letterPending,
  letterError,
  refetchLetter,
  categories,
  templates,
  setting,
  signers,
  context,
  contextDegraded,
  assetUrls,
  createMutation,
  updateMutation,
  issueMutation,
  duplicateMutation,
  downloadArchive,
} = useOutgoingEditorData(letterId, signerId)

const recipientSwitchId = useId()
const basmalahSwitchId = useId()
const hijriSwitchId = useId()
const mottoSwitchId = useId()
const appendixSwitchId = useId()
const digitalSignatureId = useId()
const digitalStampId = useId()

const categoryId = ref('')
const templateId = ref<string>('NONE')
const mode = ref<'COMPOSED' | 'EXTERNAL_UPLOAD'>('COMPOSED')
const layoutType = ref<LetterLayoutType>('FORMAL_LETTER')
const letterDate = ref(toDateInputValue(null))
const hijriDateText = ref(tryFormatHijriDate(letterDate.value))
const hijriCustomized = ref(false)
const city = ref('Bandung')
const subject = ref('')
const recipientSummary = ref('')
const attachmentLabel = ref('-')
const showRecipientBlock = ref(true)
const recipientHtml = ref('<p>Kepada Yth.<br>di Tempat</p>')
const showBasmalah = ref(false)
const showHijriDate = ref(true)
const showClosingMotto = ref(true)
const bodyHtml = ref('<p></p>')
const decreeSections = ref<DecreeSections>(createEmptyDecreeSections())
const hasAppendix = ref(false)
const appendixTitle = ref('')
const appendixHtml = ref('<p></p>')
const useDigitalSignature = ref(false)
const useDigitalStamp = ref(false)
const subjectEntityType = ref<string | null>(null)
const subjectEntityId = ref<string | null>(null)
const notes = ref('')
const formError = ref<string | null>(null)
const pickerDegraded = ref(false)
const initializedKey = ref<string | null>(null)

const isFrozen = computed(
  () =>
    !isNewMode.value &&
    (letter.value?.status === 'ISSUED' || letter.value?.status === 'VOID'),
)
const isEditable = computed(() => {
  if (isNewMode.value) return canCreate.value
  if (!letter.value) return false
  if (isFrozen.value) return false
  return canUpdate.value
})
const isCategoryLocked = computed(
  () => !isNewMode.value && letter.value?.status === 'RESERVED',
)
const isSaving = computed(
  () =>
    createMutation.isPending.value ||
    updateMutation.isPending.value ||
    issueMutation.isPending.value,
)

const selectedTemplate = computed(
  () => templates.value.find((tpl) => tpl.id === templateId.value) ?? null,
)
const activeEntitySource = computed<TemplateEntitySource>(
  () => selectedTemplate.value?.entitySource ?? 'NONE',
)
const activePlaceholders = computed(() =>
  placeholdersForEntitySource(activeEntitySource.value),
)

const activeCategories = computed(() =>
  categories.value.filter((cat) => cat.isActive || cat.id === categoryId.value),
)
const activeTemplates = computed(() =>
  templates.value.filter((tpl) => tpl.isActive || tpl.id === templateId.value),
)
const activeSigners = computed(() =>
  signers.value.filter((item) => item.isActive || item.id === signerId.value),
)

const selectedSigner = computed(
  () => signers.value.find((item) => item.id === signerId.value) ?? null,
)

const previewLetterhead = computed<LetterPrintLetterhead>(() => {
  const snap = isFrozen.value ? letter.value?.letterheadSnapshot : null
  const source = snap ?? setting.value
  return {
    arabicInstitutionName:
      source?.arabicInstitutionName ??
      'المدرسة الثانوية برساتوان إسلام ٢٤١ الإخلاص',
    institutionTitle:
      source?.institutionTitle ?? 'MADRASAH TSANAWIYAH PERSIS 241 AL-IKHLASH',
    addressLines: source?.addressLines ?? 'Bandung, Jawa Barat',
    phone: source?.phone ?? null,
    email: source?.email ?? null,
    accreditationBar: source?.accreditationBar ?? null,
    closingMottoArabic: source?.closingMottoArabic ?? null,
  }
})

const previewSigner = computed<LetterPrintSigner | null>(() => {
  if (isFrozen.value && letter.value?.signerSnapshot) {
    return letter.value.signerSnapshot
  }
  return selectedSigner.value
})

useBreadcrumbs(() => {
  if (isNewMode.value || !letter.value) return null
  const trail = route.meta.breadcrumbs ?? []
  const label =
    letter.value.letterNumber || letter.value.subject || 'Detail Surat'
  return [...trail.slice(0, -1), { title: label }]
})

function buildGeneralPlaceholderMap(): Record<string, string> {
  const map: Record<string, string> = {}
  if (context.value?.activeAcademicYearName) {
    map.tahun_ajaran = context.value.activeAcademicYearName
  }
  const schoolName =
    context.value?.schoolProfile?.name ?? setting.value?.institutionTitle
  if (schoolName) {
    map.nama_sekolah = schoolName
  }
  const schoolAddress =
    context.value?.schoolProfile?.address ?? setting.value?.addressLines
  if (schoolAddress) {
    map.alamat_sekolah = schoolAddress
  }
  if (selectedSigner.value) {
    map.nama_penandatangan = selectedSigner.value.name
    map.jabatan_penandatangan = selectedSigner.value.title
    map.nip_penandatangan = selectedSigner.value.nip ?? '-'
  }
  return map
}

function applyPlaceholdersToFields(
  textValues: Record<string, string>,
  htmlValues: Record<string, string> = {},
): void {
  if (
    Object.keys(textValues).length === 0 &&
    Object.keys(htmlValues).length === 0
  ) {
    return
  }
  subject.value = substituteTextPlaceholders(subject.value, textValues)
  recipientHtml.value = substituteHtmlPlaceholders(
    recipientHtml.value,
    textValues,
    htmlValues,
  )
  bodyHtml.value = substituteHtmlPlaceholders(
    bodyHtml.value,
    textValues,
    htmlValues,
  )
  appendixTitle.value = substituteTextPlaceholders(
    appendixTitle.value,
    textValues,
  )
  appendixHtml.value = substituteHtmlPlaceholders(
    appendixHtml.value,
    textValues,
    htmlValues,
  )
  decreeSections.value = {
    headerTitle: substituteTextPlaceholders(
      decreeSections.value.headerTitle,
      textValues,
    ),
    aboutTitle: substituteTextPlaceholders(
      decreeSections.value.aboutTitle,
      textValues,
    ),
    considering: decreeSections.value.considering.map((item) =>
      substituteTextPlaceholders(item, textValues),
    ),
    recalling: decreeSections.value.recalling.map((item) =>
      substituteTextPlaceholders(item, textValues),
    ),
    noticing: decreeSections.value.noticing.map((item) =>
      substituteTextPlaceholders(item, textValues),
    ),
    decisions: decreeSections.value.decisions.map((decision) => ({
      ordinal: substituteTextPlaceholders(decision.ordinal, textValues),
      content: substituteTextPlaceholders(decision.content, textValues),
    })),
    copies: decreeSections.value.copies.map((item) =>
      substituteTextPlaceholders(item, textValues),
    ),
  }
}

function resetNewEditorState(): void {
  const defaultCat = activeCategories.value[0]
  const defaultSigner =
    signers.value.find((item) => item.isDefault && item.isActive) ??
    signers.value.find((item) => item.isActive)
  const defaultDate = toDateInputValue(null)

  categoryId.value = defaultCat?.id ?? ''
  templateId.value = 'NONE'
  mode.value = 'COMPOSED'
  layoutType.value = defaultCat?.defaultLayout ?? 'FORMAL_LETTER'
  letterDate.value = defaultDate
  hijriCustomized.value = false
  hijriDateText.value = tryFormatHijriDate(defaultDate)
  city.value = setting.value?.defaultCity ?? 'Bandung'
  subject.value = ''
  recipientSummary.value = ''
  attachmentLabel.value = '-'
  showRecipientBlock.value = true
  recipientHtml.value = '<p>Kepada Yth.<br>di Tempat</p>'
  showBasmalah.value = false
  showHijriDate.value = true
  showClosingMotto.value = true
  bodyHtml.value = '<p></p>'
  decreeSections.value = createEmptyDecreeSections()
  hasAppendix.value = false
  appendixTitle.value = ''
  appendixHtml.value = '<p></p>'
  signerId.value = defaultSigner?.id ?? null
  useDigitalSignature.value = false
  useDigitalStamp.value = false
  subjectEntityType.value = null
  subjectEntityId.value = null
  notes.value = ''
  formError.value = null
  pickerDegraded.value = false
}

watch(
  () => [
    isNewMode.value,
    letter.value?.id,
    letter.value?.updatedAt,
    categories.value.length,
    setting.value?.id,
    signers.value.length,
  ],
  () => {
    if (isNewMode.value) {
      if (initializedKey.value !== 'new') {
        initializedKey.value = 'new'
        resetNewEditorState()
      } else {
        if (!categoryId.value && activeCategories.value[0]) {
          categoryId.value = activeCategories.value[0].id
          layoutType.value = activeCategories.value[0].defaultLayout
        }
        if (setting.value?.defaultCity && city.value === 'Bandung') {
          city.value = setting.value.defaultCity
        }
        if (!signerId.value && signers.value.length > 0) {
          const defaultSigner =
            signers.value.find((item) => item.isDefault && item.isActive) ??
            signers.value.find((item) => item.isActive)
          signerId.value = defaultSigner?.id ?? null
        }
      }
      return
    }

    const loaded = letter.value
    if (!loaded) return
    const key = `${loaded.id}:${loaded.updatedAt}`
    if (initializedKey.value === key) return
    initializedKey.value = key

    categoryId.value = loaded.categoryId
    templateId.value = loaded.templateId ?? 'NONE'
    mode.value =
      loaded.mode === 'EXTERNAL_UPLOAD' ? 'EXTERNAL_UPLOAD' : 'COMPOSED'
    layoutType.value = loaded.layoutType
    const loadedDate = toDateInputValue(loaded.letterDate)
    const syncedHijri = tryFormatHijriDate(loadedDate)
    const trimmedHijri = loaded.hijriDateText?.trim() ?? ''
    letterDate.value = loadedDate
    hijriDateText.value = trimmedHijri || syncedHijri
    hijriCustomized.value = Boolean(
      trimmedHijri && trimmedHijri !== syncedHijri,
    )
    city.value = loaded.city
    subject.value = loaded.subject
    recipientSummary.value = loaded.recipientSummary ?? ''
    attachmentLabel.value = loaded.attachmentLabel || '-'
    showRecipientBlock.value = loaded.showRecipientBlock
    recipientHtml.value = loaded.recipientHtml ?? ''
    showBasmalah.value = loaded.showBasmalah
    showHijriDate.value = loaded.showHijriDate
    showClosingMotto.value = loaded.showClosingMotto
    bodyHtml.value = loaded.bodyHtml ?? '<p></p>'
    decreeSections.value = loaded.decreeSections
      ? {
          headerTitle: loaded.decreeSections.headerTitle,
          aboutTitle: loaded.decreeSections.aboutTitle,
          considering: [...loaded.decreeSections.considering],
          recalling: [...loaded.decreeSections.recalling],
          noticing: [...loaded.decreeSections.noticing],
          decisions: loaded.decreeSections.decisions.map((item) => ({
            ...item,
          })),
          copies: [...loaded.decreeSections.copies],
        }
      : createEmptyDecreeSections()
    hasAppendix.value = loaded.hasAppendix
    appendixTitle.value = loaded.appendixTitle ?? ''
    appendixHtml.value = loaded.appendixHtml ?? '<p></p>'
    signerId.value =
      loaded.signerId ??
      (loaded.status === 'DRAFT' || loaded.status === 'RESERVED'
        ? (signers.value.find((item) => item.isDefault && item.isActive)?.id ??
          null)
        : null)
    useDigitalSignature.value = loaded.useDigitalSignature
    useDigitalStamp.value = loaded.useDigitalStamp
    subjectEntityType.value = loaded.subjectEntityType
    subjectEntityId.value = loaded.subjectEntityId
    notes.value = loaded.notes ?? ''
  },
  { immediate: true },
)

function handleLetterDateChange(nextDate: string): void {
  letterDate.value = nextDate
  if (!hijriCustomized.value) {
    hijriDateText.value = tryFormatHijriDate(nextDate)
  }
}

function handleHijriDateInput(val: string | number): void {
  hijriCustomized.value = true
  hijriDateText.value = String(val)
}

function handleCategoryChange(value: AcceptableValue): void {
  if (typeof value !== 'string') return
  categoryId.value = value
  if (isNewMode.value && templateId.value === 'NONE') {
    const selected = categories.value.find((cat) => cat.id === value)
    if (selected) {
      layoutType.value = selected.defaultLayout
    }
  }
}

function handleTemplateChange(value: AcceptableValue): void {
  if (typeof value !== 'string') return
  templateId.value = value
  if (value === 'NONE') return
  const tpl = templates.value.find((item) => item.id === value)
  if (!tpl) return

  if (!isCategoryLocked.value) {
    categoryId.value = tpl.categoryId
  }
  layoutType.value = tpl.layoutType
  subject.value = tpl.defaultSubject
  attachmentLabel.value = tpl.defaultAttachmentLabel || '-'
  showRecipientBlock.value = tpl.showRecipientBlock
  recipientHtml.value = tpl.defaultRecipientHtml ?? ''
  showBasmalah.value = tpl.showBasmalah
  showHijriDate.value = tpl.showHijriDate
  showClosingMotto.value = tpl.showClosingMotto
  bodyHtml.value = tpl.bodyHtml || '<p></p>'
  decreeSections.value = tpl.decreeSections
    ? {
        headerTitle: tpl.decreeSections.headerTitle,
        aboutTitle: tpl.decreeSections.aboutTitle,
        considering: [...tpl.decreeSections.considering],
        recalling: [...tpl.decreeSections.recalling],
        noticing: [...tpl.decreeSections.noticing],
        decisions: tpl.decreeSections.decisions.map((item) => ({ ...item })),
        copies: [...tpl.decreeSections.copies],
      }
    : createEmptyDecreeSections()
  hasAppendix.value = tpl.hasAppendix
  appendixTitle.value = tpl.appendixTitle ?? ''
  appendixHtml.value = tpl.appendixHtml ?? '<p></p>'

  applyPlaceholdersToFields(buildGeneralPlaceholderMap())
}

function handleLayoutChange(value: AcceptableValue): void {
  if (value === 'FORMAL_LETTER' || value === 'DECREE') {
    layoutType.value = value
  }
}

function handleSignerChange(value: AcceptableValue): void {
  if (value === 'NONE') {
    signerId.value = null
    return
  }
  if (typeof value === 'string') {
    signerId.value = value
    const chosen = signers.value.find((item) => item.id === value)
    if (chosen) {
      applyPlaceholdersToFields({
        nama_penandatangan: chosen.name,
        jabatan_penandatangan: chosen.title,
        nip_penandatangan: chosen.nip ?? '-',
      })
    }
  }
}

function handleApplyStudent(payload: {
  entityId: string
  entityType: 'STUDENT'
  placeholders: Record<string, string>
  summary: string
}): void {
  subjectEntityType.value = payload.entityType
  subjectEntityId.value = payload.entityId
  if (!recipientSummary.value.trim()) {
    recipientSummary.value = payload.summary
  }
  applyPlaceholdersToFields({
    ...buildGeneralPlaceholderMap(),
    ...payload.placeholders,
  })
  toast.success(`Data santri ${payload.placeholders.nama_siswa} diterapkan.`)
}

function handleApplyEmployee(payload: {
  entityId: string
  entityType: 'EMPLOYEE'
  placeholders: Record<string, string>
  summary: string
}): void {
  subjectEntityType.value = payload.entityType
  subjectEntityId.value = payload.entityId
  if (!recipientSummary.value.trim()) {
    recipientSummary.value = payload.summary
  }
  applyPlaceholdersToFields({
    ...buildGeneralPlaceholderMap(),
    ...payload.placeholders,
  })
  toast.success(`Data pegawai ${payload.placeholders.nama_pegawai} diterapkan.`)
}

function handleApplyEmployeesTable(payload: {
  rows: EmployeeTableRow[]
  tableHtml: string
  summary: string
}): void {
  if (!recipientSummary.value.trim()) {
    recipientSummary.value = payload.summary
  }
  const hasAppendixToken = /\{\{\s*tabel_pegawai\s*\}\}/.test(
    appendixHtml.value,
  )
  const hasBodyToken =
    layoutType.value === 'FORMAL_LETTER' &&
    /\{\{\s*tabel_pegawai\s*\}\}/.test(bodyHtml.value)

  if (hasAppendixToken || hasBodyToken) {
    applyPlaceholdersToFields(buildGeneralPlaceholderMap(), {
      tabel_pegawai: payload.tableHtml,
    })
  } else if (hasAppendix.value || layoutType.value === 'DECREE') {
    hasAppendix.value = true
    const baseAppendix =
      appendixHtml.value === '<p></p>' ? '' : appendixHtml.value || ''
    appendixHtml.value = `${baseAppendix}${payload.tableHtml}`
  } else {
    bodyHtml.value = `${bodyHtml.value || ''}${payload.tableHtml}`
  }
  toast.success(`Tabel ${payload.rows.length} pegawai disisipkan.`)
}

function validateBeforeSave(issueAfterSave: boolean): {
  decree: DecreeSections | null
} | null {
  formError.value = null
  if (!categoryId.value) {
    formError.value = 'Kategori surat wajib dipilih.'
    return null
  }
  if (!city.value.trim()) {
    formError.value = 'Kota surat wajib diisi.'
    return null
  }
  if (!subject.value.trim()) {
    formError.value = 'Perihal surat wajib diisi.'
    return null
  }
  let decree: DecreeSections | null = null
  if (layoutType.value === 'DECREE') {
    const cleaned = sanitizeDecreeSections(decreeSections.value)
    const parsed = decreeSectionsObjectSchema.safeParse(cleaned)
    if (!parsed.success) {
      formError.value =
        parsed.error.issues[0]?.message ?? 'Struktur SK belum lengkap.'
      return null
    }
    decree = parsed.data
  }
  if (issueAfterSave && mode.value === 'COMPOSED' && !signerId.value) {
    formError.value = 'Penandatangan wajib dipilih sebelum menerbitkan surat.'
    return null
  }
  return { decree }
}

async function handleSave(issueAfterSave: boolean): Promise<void> {
  const validated = validateBeforeSave(issueAfterSave)
  if (!validated) return

  const resolvedMode: OutgoingLetterMode =
    !isNewMode.value &&
    letter.value?.status === 'RESERVED' &&
    mode.value === 'COMPOSED'
      ? 'COMPOSED'
      : mode.value

  try {
    if (isNewMode.value) {
      const payload: CreateOutgoingLetterPayload = {
        categoryId: categoryId.value,
        templateId: templateId.value === 'NONE' ? null : templateId.value,
        mode: mode.value,
        layoutType: layoutType.value,
        letterDate: letterDate.value,
        hijriDateText: hijriDateText.value.trim() || null,
        city: city.value.trim(),
        subject: subject.value.trim(),
        recipientSummary: recipientSummary.value.trim() || null,
        attachmentLabel: attachmentLabel.value.trim() || '-',
        showRecipientBlock:
          layoutType.value === 'FORMAL_LETTER'
            ? showRecipientBlock.value
            : false,
        recipientHtml:
          layoutType.value === 'FORMAL_LETTER' && showRecipientBlock.value
            ? recipientHtml.value || null
            : null,
        showBasmalah: showBasmalah.value,
        showHijriDate: showHijriDate.value,
        showClosingMotto: showClosingMotto.value,
        bodyHtml:
          layoutType.value === 'FORMAL_LETTER' ? bodyHtml.value : '<p></p>',
        decreeSections: validated.decree,
        hasAppendix: hasAppendix.value,
        appendixTitle: hasAppendix.value
          ? appendixTitle.value.trim() || null
          : null,
        appendixHtml: hasAppendix.value ? appendixHtml.value || null : null,
        signerId: signerId.value,
        useDigitalSignature: canSignDigital.value
          ? useDigitalSignature.value
          : false,
        useDigitalStamp: canSignDigital.value ? useDigitalStamp.value : false,
        subjectEntityType: subjectEntityType.value,
        subjectEntityId: subjectEntityId.value,
        notes: notes.value.trim() || null,
        issueImmediately: issueAfterSave,
      }
      const created = await createMutation.mutateAsync(payload)
      toast.success(
        issueAfterSave
          ? `Surat diterbitkan (${created.letterNumber}).`
          : 'Draf surat keluar berhasil disimpan.',
      )
      await router.push(`/outgoing/${created.id}`)
      return
    }

    if (!letterId.value) return
    const updatePayload: UpdateOutgoingLetterPayload = {
      ...(isCategoryLocked.value ? {} : { categoryId: categoryId.value }),
      templateId: templateId.value === 'NONE' ? null : templateId.value,
      mode: resolvedMode,
      layoutType: layoutType.value,
      letterDate: letterDate.value,
      hijriDateText: hijriCustomized.value
        ? hijriDateText.value.trim() || null
        : tryFormatHijriDate(letterDate.value) || null,
      city: city.value.trim(),
      subject: subject.value.trim(),
      recipientSummary: recipientSummary.value.trim() || null,
      attachmentLabel: attachmentLabel.value.trim() || '-',
      showRecipientBlock:
        layoutType.value === 'FORMAL_LETTER' ? showRecipientBlock.value : false,
      recipientHtml:
        layoutType.value === 'FORMAL_LETTER' && showRecipientBlock.value
          ? recipientHtml.value || null
          : null,
      showBasmalah: showBasmalah.value,
      showHijriDate: showHijriDate.value,
      showClosingMotto: showClosingMotto.value,
      bodyHtml:
        layoutType.value === 'FORMAL_LETTER' ? bodyHtml.value : '<p></p>',
      decreeSections: validated.decree,
      hasAppendix: hasAppendix.value,
      appendixTitle: hasAppendix.value
        ? appendixTitle.value.trim() || null
        : null,
      appendixHtml: hasAppendix.value ? appendixHtml.value || null : null,
      signerId: signerId.value,
      ...(canSignDigital.value
        ? {
            useDigitalSignature: useDigitalSignature.value,
            useDigitalStamp: useDigitalStamp.value,
          }
        : {}),
      subjectEntityType: subjectEntityType.value,
      subjectEntityId: subjectEntityId.value,
      notes: notes.value.trim() || null,
    }
    await updateMutation.mutateAsync({
      id: letterId.value,
      payload: updatePayload,
    })
    if (issueAfterSave) {
      const issued = await issueMutation.mutateAsync(letterId.value)
      toast.success(`Surat berhasil diterbitkan (${issued.letterNumber}).`)
      return
    }
    toast.success('Perubahan surat keluar berhasil disimpan.')
  } catch (error: unknown) {
    formError.value = extractCorrespondenceError(
      error,
      'Gagal menyimpan surat keluar.',
    )
  }
}

async function handleDuplicate(): Promise<void> {
  if (!letterId.value) return
  try {
    const duplicated = await duplicateMutation.mutateAsync(letterId.value)
    toast.success('Surat diduplikasi menjadi draf baru.')
    await router.push(`/outgoing/${duplicated.id}`)
  } catch (error: unknown) {
    toast.error(
      extractCorrespondenceError(error, 'Gagal menduplikasi surat keluar.'),
    )
  }
}

function goBack(): void {
  void router.push('/outgoing')
}

function goPrint(): void {
  if (!letterId.value) return
  void router.push(`/outgoing/${letterId.value}/print`)
}

const LAYOUT_OPTIONS = Object.entries(LAYOUT_TYPE_LABELS) as [
  LetterLayoutType,
  string,
][]
</script>

<template>
  <div class="space-y-4 px-4 pb-4 pt-1 sm:px-6 sm:pb-6 sm:pt-2">
    <Card gap="none">
      <CardHeader standard>
        <div class="flex min-w-0 items-center gap-2">
          <BackButton
            label="Kembali ke surat keluar"
            @click="goBack"
          />
          <CardTitle size="lg">
            {{
              isNewMode
                ? 'Buat Surat Keluar'
                : isEditable
                  ? 'Ubah Surat Keluar'
                  : 'Detail Surat Keluar'
            }}
          </CardTitle>
          <Badge
            v-if="!isNewMode && letter"
            :variant="OUTGOING_STATUS_VARIANTS[letter.status]"
          >
            {{ OUTGOING_STATUS_LABELS[letter.status] }}
          </Badge>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <Button
            v-if="!isNewMode && letter?.archiveFileStorageKey"
            type="button"
            variant="outline"
            @click="() => letter && void downloadArchive(letter)"
          >
            <Download aria-hidden="true" />
            Unduh Arsip
          </Button>
          <Button
            v-if="!isNewMode && letter && letter.mode !== 'RESERVED_ONLY'"
            type="button"
            variant="outline"
            data-testid="open-print-view-button"
            @click="goPrint"
          >
            <Printer aria-hidden="true" />
            Cetak A4
          </Button>
          <Button
            v-if="!isNewMode && letter && isFrozen && canCreate"
            type="button"
            variant="outline"
            :disabled="duplicateMutation.isPending.value"
            @click="() => void handleDuplicate()"
          >
            <Copy aria-hidden="true" />
            Duplikat ke Draf
          </Button>
        </div>
      </CardHeader>

      <CardContent
        v-if="!isNewMode && letterPending"
        variant="standard"
        class="space-y-3"
      >
        <Skeleton class="h-8 w-64" />
        <Skeleton class="h-40 w-full" />
      </CardContent>

      <CardContent
        v-else-if="!isNewMode && letterError"
        variant="standard"
      >
        <Alert
          variant="destructive"
          role="alert"
        >
          <AlertTitle>Gagal memuat surat keluar</AlertTitle>
          <AlertDescription class="flex items-center justify-between gap-2">
            <span>Data surat keluar tidak dapat dimuat.</span>
            <Button
              type="button"
              variant="outline"
              @click="() => void refetchLetter()"
            >
              <RefreshCw aria-hidden="true" />
              Muat Ulang
            </Button>
          </AlertDescription>
        </Alert>
      </CardContent>

      <CardContent
        v-else
        variant="standard"
        class="space-y-4"
      >
        <Alert
          v-if="contextDegraded || pickerDegraded"
          data-testid="lookup-degraded-alert"
          class="border-warning/30 bg-warning/10 text-warning"
        >
          <AlertTriangle class="size-4" />
          <AlertTitle>Mode konteks terbatas</AlertTitle>
          <AlertDescription>
            Sebagian data tahun ajaran atau SIAKAD sedang terganggu. Anda tetap
            dapat mengisi seluruh kolom surat secara manual.
          </AlertDescription>
        </Alert>

        <Alert
          v-if="formError"
          variant="destructive"
          role="alert"
        >
          <AlertDescription>{{ formError }}</AlertDescription>
        </Alert>

        <div class="grid gap-4 xl:grid-cols-2">
          <div class="space-y-4">
            <div class="grid gap-4 sm:grid-cols-2">
              <FloatingLabelField
                label="Template Surat (Opsional)"
                floating
              >
                <Select
                  :model-value="templateId"
                  :disabled="!isEditable || isSaving"
                  data-testid="outgoing-template-select"
                  @update:model-value="handleTemplateChange"
                >
                  <SelectTrigger class="w-full">
                    <SelectValue placeholder="Pilih template" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="NONE">Tanpa Template</SelectItem>
                    <SelectItem
                      v-for="tpl in activeTemplates"
                      :key="tpl.id"
                      :value="tpl.id"
                    >
                      {{ tpl.name }}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </FloatingLabelField>

              <FloatingLabelField
                label="Kategori Surat"
                required
                floating
              >
                <Select
                  :model-value="categoryId"
                  :disabled="!isEditable || isCategoryLocked || isSaving"
                  data-testid="outgoing-category-select"
                  @update:model-value="handleCategoryChange"
                >
                  <SelectTrigger class="w-full">
                    <SelectValue placeholder="Pilih kategori" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem
                      v-for="cat in activeCategories"
                      :key="cat.id"
                      :value="cat.id"
                    >
                      {{ cat.code }} — {{ cat.name }}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </FloatingLabelField>

              <FloatingLabelField
                label="Tata Letak"
                required
                floating
              >
                <Select
                  :model-value="layoutType"
                  :disabled="!isEditable || isSaving"
                  data-testid="outgoing-layout-select"
                  @update:model-value="handleLayoutChange"
                >
                  <SelectTrigger class="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem
                      v-for="[key, label] in LAYOUT_OPTIONS"
                      :key="key"
                      :value="key"
                    >
                      {{ label }}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </FloatingLabelField>

              <FloatingLabelField
                label="Kota"
                required
                :floating="Boolean(city)"
              >
                <Input
                  :model-value="city"
                  :disabled="!isEditable || isSaving"
                  @update:model-value="(val) => (city = String(val))"
                />
              </FloatingLabelField>

              <FloatingLabelField
                label="Tanggal Surat (Masehi)"
                required
                floating
              >
                <DatePicker
                  :model-value="letterDate"
                  allow-future-dates
                  :disabled="!isEditable || isSaving"
                  @update:model-value="handleLetterDateChange"
                />
              </FloatingLabelField>

              <FloatingLabelField
                label="Tanggal Hijriah"
                :floating="Boolean(hijriDateText)"
              >
                <Input
                  :model-value="hijriDateText"
                  :disabled="!isEditable || isSaving"
                  @update:model-value="handleHijriDateInput"
                />
              </FloatingLabelField>

              <FloatingLabelField
                label="Perihal"
                required
                :floating="Boolean(subject)"
                class="sm:col-span-2"
              >
                <Input
                  :model-value="subject"
                  :disabled="!isEditable || isSaving"
                  data-testid="outgoing-subject-input"
                  @update:model-value="(val) => (subject = String(val))"
                />
              </FloatingLabelField>

              <FloatingLabelField
                label="Ringkasan Tujuan"
                :floating="Boolean(recipientSummary)"
              >
                <Input
                  :model-value="recipientSummary"
                  :disabled="!isEditable || isSaving"
                  @update:model-value="
                    (val) => (recipientSummary = String(val))
                  "
                />
              </FloatingLabelField>

              <FloatingLabelField
                label="Lampiran"
                :floating="Boolean(attachmentLabel)"
              >
                <Input
                  :model-value="attachmentLabel"
                  :disabled="!isEditable || isSaving"
                  @update:model-value="(val) => (attachmentLabel = String(val))"
                />
              </FloatingLabelField>
            </div>

            <div class="grid gap-3 sm:grid-cols-2">
              <div
                v-if="layoutType === 'FORMAL_LETTER'"
                class="flex items-center justify-between rounded-md border px-3 py-2"
              >
                <Label :for="recipientSwitchId">Tampilkan Kepada Yth.</Label>
                <Switch
                  :id="recipientSwitchId"
                  :model-value="showRecipientBlock"
                  :disabled="!isEditable || isSaving"
                  @update:model-value="
                    (val: boolean) => (showRecipientBlock = val)
                  "
                />
              </div>

              <div
                class="flex items-center justify-between rounded-md border px-3 py-2"
              >
                <Label :for="basmalahSwitchId">Tampilkan Basmalah</Label>
                <Switch
                  :id="basmalahSwitchId"
                  :model-value="showBasmalah"
                  :disabled="!isEditable || isSaving"
                  @update:model-value="(val: boolean) => (showBasmalah = val)"
                />
              </div>

              <div
                class="flex items-center justify-between rounded-md border px-3 py-2"
              >
                <Label :for="hijriSwitchId">Tampilkan Tanggal Hijriah</Label>
                <Switch
                  :id="hijriSwitchId"
                  :model-value="showHijriDate"
                  :disabled="!isEditable || isSaving"
                  @update:model-value="(val: boolean) => (showHijriDate = val)"
                />
              </div>

              <div
                class="flex items-center justify-between rounded-md border px-3 py-2"
              >
                <Label :for="mottoSwitchId">Tampilkan Motto Persis</Label>
                <Switch
                  :id="mottoSwitchId"
                  :model-value="showClosingMotto"
                  :disabled="!isEditable || isSaving"
                  @update:model-value="
                    (val: boolean) => (showClosingMotto = val)
                  "
                />
              </div>

              <div
                class="flex items-center justify-between rounded-md border px-3 py-2 sm:col-span-2"
              >
                <Label :for="appendixSwitchId">Sertakan Halaman Lampiran</Label>
                <Switch
                  :id="appendixSwitchId"
                  :model-value="hasAppendix"
                  :disabled="!isEditable || isSaving"
                  @update:model-value="(val: boolean) => (hasAppendix = val)"
                />
              </div>
            </div>

            <SiakadEntityPicker
              v-if="isEditable"
              :key="letterId ?? 'new'"
              :entity-source="activeEntitySource"
              :disabled="isSaving"
              @apply-student="handleApplyStudent"
              @apply-employee="handleApplyEmployee"
              @apply-employees-table="handleApplyEmployeesTable"
              @degraded="(val) => (pickerDegraded = val)"
            />

            <div
              v-if="layoutType === 'FORMAL_LETTER' && showRecipientBlock"
              class="space-y-2"
            >
              <Label>Blok Tujuan (Kepada Yth.)</Label>
              <RichTextEditor
                v-model="recipientHtml"
                label="Blok Tujuan"
                min-height-class="min-h-20"
                :placeholders="activePlaceholders"
                :disabled="!isEditable || isSaving"
              />
            </div>

            <div
              v-if="layoutType === 'FORMAL_LETTER'"
              class="space-y-2"
            >
              <Label>Isi Surat</Label>
              <RichTextEditor
                v-model="bodyHtml"
                label="Isi Surat"
                :placeholders="activePlaceholders"
                :disabled="!isEditable || isSaving"
              />
            </div>

            <div
              v-else
              class="space-y-2"
            >
              <Label>Struktur Surat Keputusan (SK)</Label>
              <DecreeSectionsEditor
                v-model="decreeSections"
                :placeholders="activePlaceholders"
                :disabled="!isEditable || isSaving"
              />
            </div>

            <div
              v-if="hasAppendix"
              class="space-y-3 rounded-md border p-3"
            >
              <FloatingLabelField
                label="Judul Halaman Lampiran"
                :floating="Boolean(appendixTitle)"
              >
                <Input
                  :model-value="appendixTitle"
                  :disabled="!isEditable || isSaving"
                  @update:model-value="(val) => (appendixTitle = String(val))"
                />
              </FloatingLabelField>

              <div class="space-y-2">
                <Label>Isi Lampiran</Label>
                <RichTextEditor
                  v-model="appendixHtml"
                  label="Isi Lampiran"
                  :placeholders="activePlaceholders"
                  :disabled="!isEditable || isSaving"
                />
              </div>
            </div>

            <div class="space-y-3 rounded-md border p-3">
              <FloatingLabelField
                label="Pejabat Penandatangan"
                floating
              >
                <Select
                  :model-value="signerId ?? 'NONE'"
                  :disabled="!isEditable || isSaving"
                  data-testid="outgoing-signer-select"
                  @update:model-value="handleSignerChange"
                >
                  <SelectTrigger class="w-full">
                    <SelectValue placeholder="Pilih penandatangan" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="NONE">Belum dipilih</SelectItem>
                    <SelectItem
                      v-for="item in activeSigners"
                      :key="item.id"
                      :value="item.id"
                    >
                      {{ item.name }} — {{ item.title }}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </FloatingLabelField>

              <div
                v-if="canSignDigital"
                class="grid gap-2 sm:grid-cols-2"
              >
                <label
                  :for="digitalSignatureId"
                  class="flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2"
                >
                  <Checkbox
                    :id="digitalSignatureId"
                    :model-value="useDigitalSignature"
                    :disabled="!isEditable || isSaving"
                    data-testid="toggle-digital-signature"
                    @update:model-value="
                      (val) => (useDigitalSignature = val === true)
                    "
                  />
                  <span class="text-control">Tampilkan TTD Digital</span>
                </label>

                <label
                  :for="digitalStampId"
                  class="flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2"
                >
                  <Checkbox
                    :id="digitalStampId"
                    :model-value="useDigitalStamp"
                    :disabled="!isEditable || isSaving"
                    data-testid="toggle-digital-stamp"
                    @update:model-value="
                      (val) => (useDigitalStamp = val === true)
                    "
                  />
                  <span class="text-control">Tampilkan Stempel Digital</span>
                </label>
              </div>

              <FloatingLabelField
                label="Catatan Internal (Opsional)"
                always-float
              >
                <Textarea
                  :model-value="notes"
                  rows="2"
                  :disabled="!isEditable || isSaving"
                  @update:model-value="(val) => (notes = String(val))"
                />
              </FloatingLabelField>
            </div>

            <div
              v-if="isEditable"
              class="flex flex-wrap items-center justify-end gap-2"
            >
              <Button
                type="button"
                variant="outline"
                :disabled="isSaving"
                data-testid="save-draft-button"
                @click="() => void handleSave(false)"
              >
                <Save aria-hidden="true" />
                {{ isSaving ? 'Menyimpan...' : 'Simpan Draf' }}
              </Button>
              <Button
                v-if="canCreate"
                type="button"
                :disabled="isSaving"
                data-testid="save-and-issue-button"
                @click="() => void handleSave(true)"
              >
                <Send aria-hidden="true" />
                {{
                  isNewMode ? 'Simpan & Terbitkan' : 'Simpan & Terbitkan Nomor'
                }}
              </Button>
            </div>
          </div>

          <div class="space-y-2">
            <div class="flex items-center justify-between">
              <p class="text-control font-semibold text-foreground">
                Pratinjau Dokumen A4
              </p>
              <span class="text-control text-muted-foreground tabular-nums">
                {{
                  isNewMode
                    ? 'Nomor Otomatis Saat Terbit'
                    : letter?.letterNumber || 'Nomor Otomatis Saat Terbit'
                }}
              </span>
            </div>
            <div class="overflow-x-auto rounded-md border bg-muted/30 p-3">
              <LetterPrintDocument
                :layout-type="layoutType"
                :status="isNewMode ? 'DRAFT' : (letter?.status ?? 'DRAFT')"
                :letter-number="
                  isNewMode ? null : (letter?.letterNumber ?? null)
                "
                :letter-date="letterDate"
                :hijri-date-text="hijriDateText"
                :city="city"
                :subject="subject"
                :recipient-summary="recipientSummary"
                :attachment-label="attachmentLabel"
                :show-recipient-block="showRecipientBlock"
                :recipient-html="recipientHtml"
                :show-basmalah="showBasmalah"
                :show-hijri-date="showHijriDate"
                :show-closing-motto="showClosingMotto"
                :body-html="bodyHtml"
                :decree-sections="decreeSections"
                :has-appendix="hasAppendix"
                :appendix-title="appendixTitle"
                :appendix-html="appendixHtml"
                :use-digital-signature="useDigitalSignature"
                :use-digital-stamp="useDigitalStamp"
                :letterhead="previewLetterhead"
                :signer="previewSigner"
                :asset-urls="assetUrls"
              />
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  </div>
</template>
