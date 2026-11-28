import {
  CalendarCheck,
  ClipboardList,
  FileText,
  LayoutDashboard,
  ListChecks,
  Medal,
  Scale,
  SlidersHorizontal,
} from '@lucide/vue'

export type {
  SubMenuItem,
  MenuItem,
  MenuSection,
} from '@mts241alikhlash/web-shared/types/menu.types'
import type { MenuSection } from '@mts241alikhlash/web-shared/types/menu.types'

export const menuSections: MenuSection[] = [
  {
    key: 'overview',
    label: 'menu.section.overview',
    items: [
      {
        key: 'dashboard',
        title: 'menu.dashboard',
        url: '/dashboard',
        icon: LayoutDashboard,
      },
    ],
  },
  {
    key: 'assessment',
    label: 'menu.section.assessment',
    items: [
      {
        key: 'assessment-classwork',
        title: 'menu.assessmentClasswork',
        url: '#',
        icon: ListChecks,
        items: [
          {
            title: 'menu.assessmentTasks',
            url: '/assessment/tasks',
            requiredPermission: 'assessment-items.read',
          },
          {
            title: 'menu.assessmentItems',
            url: '/assessment/items',
            requiredPermission: 'student-scores.read',
          },
        ],
      },
      {
        key: 'assessment-exam',
        title: 'menu.assessmentExam',
        url: '#',
        icon: Medal,
        items: [
          {
            title: 'menu.examAssessmentTasks',
            url: '/assessment/exam-tasks',
            requiredPermission: 'assessment-items.read',
          },
          {
            title: 'menu.examAssessmentItems',
            url: '/assessment/exam-items',
            requiredPermission: 'student-scores.read',
          },
          {
            title: 'menu.examScores',
            url: '/nilai-ujian',
            requiredPermission: 'exam-scores.read',
          },
        ],
      },
      {
        key: 'assessment-weights',
        title: 'menu.assessmentWeights',
        url: '/assessment/weights',
        icon: Scale,
        requiredPermission: 'assessment-items.read',
      },
      {
        key: 'report-card',
        title: 'menu.reportCard',
        url: '/report-card',
        icon: FileText,
        requiredPermission: 'report-cards.read',
      },
      {
        key: 'homeroom-legger',
        title: 'menu.homeroomLegger',
        url: '/wali-kelas/legger',
        icon: FileText,
        requiredPermission: 'homeroom-records.read',
      },
      {
        key: 'homeroom-rapor-data',
        title: 'menu.homeroomRapor',
        url: '/wali-kelas/rapor',
        icon: FileText,
        requiredPermission: 'homeroom-records.read',
      },
      {
        key: 'rdm-settings',
        title: 'menu.rdmSettings',
        url: '/settings/rdm',
        icon: SlidersHorizontal,
        requiredPermission: 'assessment-settings.read',
      },
      {
        key: 'persis-rapor-settings',
        title: 'menu.persisRaporSettings',
        url: '/pengaturan/rapor-persis',
        icon: SlidersHorizontal,
        requiredPermission: 'report-cards.update',
      },
    ],
  },
  {
    key: 'attendance',
    label: 'menu.section.attendance',
    items: [
      {
        key: 'attendance',
        title: 'menu.attendance',
        url: '#',
        icon: CalendarCheck,
        items: [
          {
            title: 'menu.attendanceInput',
            url: '/attendance/input',
            requiredPermission: 'attendances.manage',
          },
          {
            title: 'menu.attendanceRecap',
            url: '/attendance/recap',
            requiredPermission: 'attendances.read',
          },
        ],
      },
    ],
  },
  {
    key: 'mine',
    label: 'menu.section.mine',
    items: [
      {
        key: 'my-scores',
        title: 'menu.myScores',
        url: '/my/scores',
        icon: ClipboardList,
        requiredPermission: 'student-scores.read-own',
      },
      {
        key: 'my-report-card',
        title: 'menu.myReportCard',
        url: '/my/report-card',
        icon: FileText,
        requiredPermission: 'report-cards.read-own',
      },
      {
        key: 'my-attendance',
        title: 'menu.myAttendance',
        url: '/my/attendance',
        icon: CalendarCheck,
        requiredPermission: 'attendances.read-own',
      },
    ],
  },
]
