<script setup lang="ts">
import { computed } from 'vue'
import { useRoleGuard } from '@mts241alikhlash/platform/auth'
import RdmAccountSection from '../components/RdmAccountSection.vue'
import RdmMappingSection from '../components/RdmMappingSection.vue'

const { can } = useRoleGuard()
const canRdm = computed(() => can('assessment-items.rdm'))
const canReadSettings = computed(() => can('assessment-settings.read'))
</script>

<template>
  <div class="flex min-h-0 flex-1 flex-col space-y-4 overflow-auto">
    <RdmAccountSection v-if="canRdm" />
    <RdmMappingSection v-if="canReadSettings" />
  </div>
</template>
