import type { IAccountRepository } from '../../../domain/repositories/account.repository.js'
import { ListAccountsUseCase } from './list-accounts.use-case.js'

describe('ListAccountsUseCase', () => {
  it('trims search and delegates filters to repository', async () => {
    const findAll = vi.fn().mockResolvedValue([])
    const useCase = new ListAccountsUseCase({
      findAll,
    } as unknown as IAccountRepository)

    await useCase.execute({
      type: 'ASSET',
      isPosting: true,
      isActive: true,
      search: '  1101 ',
    })

    expect(findAll).toHaveBeenCalledWith({
      type: 'ASSET',
      isPosting: true,
      isActive: true,
      search: '1101',
    })
  })
})
