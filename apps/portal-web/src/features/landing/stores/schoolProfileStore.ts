import { defineStore } from 'pinia'
import { ref } from 'vue'
import { landingApi } from '../api/landingApi'
import type { PublicSchoolProfile } from '../types'

export const useSchoolProfileStore = defineStore(
  'portal-school-profile',
  () => {
    const profile = ref<PublicSchoolProfile | null>(null)
    const loading = ref(false)
    const error = ref(false)
    const loaded = ref(false)
    let inflight: Promise<PublicSchoolProfile | null> | null = null

    async function load(force = false): Promise<PublicSchoolProfile | null> {
      if (loaded.value && !force && profile.value) {
        return profile.value
      }
      if (inflight && !force) {
        return inflight
      }

      loading.value = true
      error.value = false

      inflight = landingApi
        .getSchoolProfile()
        .then((data) => {
          profile.value = data
          loaded.value = true
          return data
        })
        .catch(() => {
          error.value = true
          return null
        })
        .finally(() => {
          loading.value = false
          inflight = null
        })

      return inflight
    }

    function reset() {
      profile.value = null
      loading.value = false
      error.value = false
      loaded.value = false
      inflight = null
    }

    return {
      profile,
      loading,
      error,
      loaded,
      load,
      reset,
    }
  },
)
