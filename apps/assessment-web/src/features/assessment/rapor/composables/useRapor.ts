import { storeToRefs } from 'pinia'
import { useRaporStore } from '../stores/raporStore'
import { raporService } from '../services/raporService'

export const useRapor = () => {
  const store = useRaporStore()

  return {
    ...storeToRefs(store),

    fetchRapors: raporService.fetchRapors.bind(raporService),
    generateRapor: raporService.generateRapor.bind(raporService),
    updateRapor: raporService.updateRapor.bind(raporService),
    publishRapor: raporService.publishRapor.bind(raporService),
    fetchRaporDetail: raporService.fetchRaporDetail.bind(raporService),
    publishClass: raporService.publishClass.bind(raporService),
    unpublishClass: raporService.unpublishClass.bind(raporService),
    togglePublish: raporService.togglePublish.bind(raporService),
    fetchScoresForRapor: raporService.fetchScoresForRapor.bind(raporService),
  }
}
