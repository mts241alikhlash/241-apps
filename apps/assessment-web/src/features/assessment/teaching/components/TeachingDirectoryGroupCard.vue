<script setup lang="ts">
import { BookOpen, ChevronRight, User } from '@lucide/vue'
import { Badge } from '@mts241alikhlash/ui/badge'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@mts241alikhlash/ui/card'
import {
  classroomLabel,
  teacherNameOf,
  type TeachingSubjectGroup,
} from '../logic/groupTeachingAssignments'

defineProps<{
  group: TeachingSubjectGroup
}>()

const emit = defineEmits<{ select: [teachingAssignmentId: string] }>()
</script>

<template>
  <Card gap="none">
    <CardHeader standard>
      <div class="flex min-w-0 items-center gap-2">
        <BookOpen class="size-4 shrink-0 text-primary" />
        <CardTitle size="md">{{ group.subjectName }}</CardTitle>
        <Badge
          v-if="group.subjectCode"
          variant="outline"
        >
          {{ group.subjectCode }}
        </Badge>
      </div>
      <span class="shrink-0 text-xs text-muted-foreground">
        {{ group.assignments.length }} kelas
      </span>
    </CardHeader>

    <CardContent variant="standard">
      <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        <button
          v-for="ta in group.assignments"
          :key="ta.id"
          type="button"
          class="group flex items-center justify-between gap-2 rounded-md border border-border bg-background px-3 py-2 text-left transition-colors hover:border-primary/50 hover:bg-muted/40"
          @click="emit('select', ta.id)"
        >
          <div class="min-w-0">
            <p class="font-medium text-foreground">
              Kelas {{ classroomLabel(ta) }}
            </p>
            <p
              class="mt-0.5 flex items-center gap-1 truncate text-xs text-muted-foreground"
            >
              <User class="size-3 shrink-0" />
              <span class="truncate">{{ teacherNameOf(ta) }}</span>
            </p>
          </div>
          <ChevronRight
            class="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground"
          />
        </button>
      </div>
    </CardContent>
  </Card>
</template>
