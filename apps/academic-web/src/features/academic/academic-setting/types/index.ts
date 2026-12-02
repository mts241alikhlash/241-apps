export interface AcademicSetting {
  id: string
  weeklyHolidays: number[]
  defaultPassingScore: number
  schoolName: string | null
  schoolAddress: string | null
}

export interface AcademicSettingSavePayload {
  weeklyHolidays: number[]
  defaultPassingScore: number
  schoolName: string | null
  schoolAddress: string | null
}
