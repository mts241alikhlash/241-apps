import { randomBytes } from 'node:crypto'
import {
  BadRequestException,
  ServiceUnavailableException,
} from '@nestjs/common'
import { RdmGatewayError, type RdmSession } from '../../domain/rdm-gateway.js'
import { RdmCredentialCipher } from '../../infrastructure/rdm-credential-cipher.js'
import {
  FakeRdmGateway,
  InMemoryRdmAccountRepository,
} from '../../testing/rdm-fakes.js'
import { RdmConfig } from '../rdm-config.js'
import { GetRdmAccountUseCase } from './get-rdm-account.use-case.js'
import { SaveRdmAccountUseCase } from './save-rdm-account.use-case.js'

const cipher = new RdmCredentialCipher(randomBytes(32).toString('base64'))
const config = new RdmConfig('http://web', 'rdm.example', cipher)
const session = {} as RdmSession

function setup(gateway: FakeRdmGateway, rdmConfig = config) {
  const repository = new InMemoryRdmAccountRepository()
  return {
    repository,
    save: new SaveRdmAccountUseCase(rdmConfig, repository, gateway),
    get: new GetRdmAccountUseCase(rdmConfig, repository),
  }
}

describe('SaveRdmAccountUseCase', () => {
  it('saves only after a successful login', async () => {
    const gateway = new FakeRdmGateway(() => Promise.resolve(session))
    const { repository, save } = setup(gateway)

    const result = await save.execute({
      userId: 'u1',
      username: 'guru1',
      password: 'rahasia',
    })

    expect(gateway.logins).toEqual([{ username: 'guru1', password: 'rahasia' }])
    const stored = repository.records.get('u1')
    expect(stored?.username).toBe('guru1')
    expect(cipher.decrypt(stored!.passwordCiphertext)).toBe('rahasia')
    expect(result.configured).toBe(true)
    expect(result.verifiedAt).toBeInstanceOf(Date)
  })

  it('does not store on login failure and returns RDM message as 400', async () => {
    const gateway = new FakeRdmGateway(() =>
      Promise.reject(
        new RdmGatewayError('login', 'Username atau password salah', true),
      ),
    )
    const { repository, save } = setup(gateway)

    await expect(
      save.execute({ userId: 'u1', username: 'guru1', password: 'salah' }),
    ).rejects.toThrow(
      new BadRequestException('RDM: Username atau password salah'),
    )
    expect(repository.records.size).toBe(0)
  })

  it('never returns the password', async () => {
    const gateway = new FakeRdmGateway(() => Promise.resolve(session))
    const { save } = setup(gateway)
    const result = await save.execute({
      userId: 'u1',
      username: 'guru1',
      password: 'rahasia',
    })
    expect(JSON.stringify(result)).not.toContain('rahasia')
    expect(Object.keys(result).sort()).toEqual([
      'configured',
      'username',
      'verifiedAt',
    ])
  })

  it('refuses when RDM is not configured', async () => {
    const gateway = new FakeRdmGateway(() => Promise.resolve(session))
    const { save } = setup(gateway, new RdmConfig(null, null, null))
    await expect(
      save.execute({ userId: 'u1', username: 'g', password: 'p' }),
    ).rejects.toBeInstanceOf(ServiceUnavailableException)
    expect(gateway.logins).toHaveLength(0)
  })
})

describe('GetRdmAccountUseCase', () => {
  it('answers configured:false when env is missing', async () => {
    const gateway = new FakeRdmGateway(() => Promise.resolve(session))
    const { get } = setup(gateway, new RdmConfig(null, null, null))
    expect(await get.execute('u1')).toEqual({
      configured: false,
      username: null,
      verifiedAt: null,
    })
  })

  it('returns the stored username and verification time', async () => {
    const gateway = new FakeRdmGateway(() => Promise.resolve(session))
    const { repository, get } = setup(gateway)
    const at = new Date('2026-12-12T08:00:00Z')
    await repository.upsert('u1', 'guru1', cipher.encrypt('x'), at)
    expect(await get.execute('u1')).toEqual({
      configured: true,
      username: 'guru1',
      verifiedAt: at,
    })
  })
})
