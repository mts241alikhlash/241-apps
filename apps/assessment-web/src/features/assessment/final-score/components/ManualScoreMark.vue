<script setup lang="ts">
import { Pencil } from '@lucide/vue'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@mts241alikhlash/ui/tooltip'

defineProps<{ score: string; calculated: string }>()
</script>

<template>
  <span class="relative inline-block">
    {{ score }}
    <TooltipProvider :delay-duration="200">
      <Tooltip>
        <TooltipTrigger as-child>
          <span
            class="absolute top-1/2 left-full ml-1 -translate-y-1/2 text-muted-foreground"
            aria-label="Nilai manual"
          >
            <Pencil class="size-3" />
          </span>
        </TooltipTrigger>
        <TooltipContent side="top">
          Nilai manual. Hitungan sistem: {{ calculated }}.
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  </span>
</template>
