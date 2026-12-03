import { computed, ref, watch } from 'vue'
import { useForm } from 'vee-validate'
import * as z from 'zod'
import { toTypedSchema } from '@mts241alikhlash/ui/form'
import { useExamBankStore } from '@/features/exam-bank/stores/examBankStore'
import { examPackageService } from '../services/examPackageService'

const packageCreateSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Judul wajib diisi.')
    .max(200, 'Judul maksimal 200 karakter.'),
  subjectId: z.string().min(1, 'Mata pelajaran wajib dipilih.'),
  gradeId: z.string().min(1, 'Tingkat wajib dipilih.'),
})

export function usePackageCreate() {
  const store = useExamBankStore()
  const error = ref<string | null>(null)

  const { handleSubmit, values, setFieldValue, errors, isSubmitting } = useForm(
    {
      validationSchema: toTypedSchema(packageCreateSchema),
      initialValues: { title: '', subjectId: '', gradeId: '' },
    },
  )

  const subjectOptions = computed(() => store.subjectOptions)
  const gradeOptions = computed(() =>
    store.gradeOptionsFor(values.subjectId ? values.subjectId : null),
  )

  watch(
    subjectOptions,
    (options) => {
      if (!values.subjectId && options.length === 1) {
        setFieldValue('subjectId', options[0].id, false)
      }
    },
    { immediate: true, flush: 'sync' },
  )

  watch(
    gradeOptions,
    (options) => {
      if (!options.some((option) => option.id === values.gradeId)) {
        setFieldValue(
          'gradeId',
          options.length === 1 ? options[0].id : '',
          false,
        )
      }
    },
    { immediate: true, flush: 'sync' },
  )

  const submit = handleSubmit(async (form) => {
    error.value = null
    const result = await examPackageService.create(form)
    if (!result.success) {
      error.value = result.error
      return null
    }
    return result.data.id
  })

  return {
    values,
    setFieldValue,
    errors,
    subjectOptions,
    gradeOptions,
    saving: isSubmitting,
    error,
    submit,
  }
}
