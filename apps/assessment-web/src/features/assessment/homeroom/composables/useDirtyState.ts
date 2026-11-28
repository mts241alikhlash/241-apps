import { computed, ref, type Ref } from 'vue'

export function useDirtyState<T>(initial: T) {
  const draft: Ref<T> = ref(structuredClone(initial)) as Ref<T>
  let baseline = JSON.stringify(initial)
  const isDirty = computed(() => JSON.stringify(draft.value) !== baseline)

  function reset(next: T) {
    baseline = JSON.stringify(next)
    draft.value = structuredClone(next)
  }

  return { draft, isDirty, reset }
}
