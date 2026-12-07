import type { ILetterTemplateRepository } from '../../../domain/repositories/letter-template.repository.js'
import { ListTemplatesUseCase } from './list-templates.use-case.js'

describe('ListTemplatesUseCase', () => {
  it('passes categoryId, layoutType, trimmed search, and includeInactive default false', async () => {
    const findAll = vi.fn().mockResolvedValue([])
    const repo = { findAll } as unknown as ILetterTemplateRepository
    const useCase = new ListTemplatesUseCase(repo)

    await useCase.execute({
      categoryId: 'cat-1',
      layoutType: 'FORMAL_LETTER',
      search: '  aktif  ',
    })

    expect(findAll).toHaveBeenCalledWith({
      categoryId: 'cat-1',
      layoutType: 'FORMAL_LETTER',
      includeInactive: false,
      search: 'aktif',
    })
  })
})
