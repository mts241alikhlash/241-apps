import api from '@mts241alikhlash/web-shared/utils/api'
import type { ApiPaginatedResponse } from '@mts241alikhlash/web-shared/types/api'

export interface UpcomingAgenda {
  id: string
  title: string
  location: string
  startTime: string
}

export const agendaService = {
  upcoming: async (limit: number): Promise<UpcomingAgenda[]> => {
    try {
      const { data } = await api.get<ApiPaginatedResponse<UpcomingAgenda>>(
        '/portal/public/agenda',
        { params: { scope: 'upcoming', limit } },
      )
      return data.data
    } catch {
      return []
    }
  },
}
