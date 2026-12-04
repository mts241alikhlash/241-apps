<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from '@mts241alikhlash/ui/empty'

const route = useRoute()

const pageTitle = computed(() =>
  typeof route.meta.title === 'string' ? route.meta.title : 'Segera Hadir',
)
</script>

<template>
  <div class="px-4 pb-4 pt-1 sm:px-6 sm:pb-6 sm:pt-2">
    <Empty>
      <EmptyHeader>
        <EmptyTitle>{{ pageTitle }} (Segera Hadir)</EmptyTitle>
        <EmptyDescription>
          Halaman ini sedang disiapkan dan akan tersedia pada tahap berikutnya.
        </EmptyDescription>
      </EmptyHeader>
    </Empty>
  </div>
</template>
