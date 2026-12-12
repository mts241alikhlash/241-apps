import { randomBytes } from 'node:crypto'
import { RdmCredentialCipher } from './rdm-credential-cipher.js'

const key = randomBytes(32).toString('base64')

describe('RdmCredentialCipher', () => {
  it('round-trips', () => {
    const cipher = new RdmCredentialCipher(key)
    expect(cipher.decrypt(cipher.encrypt('rahasia-guru'))).toBe('rahasia-guru')
  })

  it('two encryptions differ', () => {
    const cipher = new RdmCredentialCipher(key)
    expect(cipher.encrypt('sama')).not.toBe(cipher.encrypt('sama'))
  })

  it('does not contain the plain text', () => {
    const cipher = new RdmCredentialCipher(key)
    expect(cipher.encrypt('rahasia-guru')).not.toContain('rahasia')
    expect(cipher.encrypt('rahasia-guru').startsWith('v1.')).toBe(true)
  })

  it('rejects a tampered token', () => {
    const cipher = new RdmCredentialCipher(key)
    const [version, iv, tag, data] = cipher.encrypt('rahasia').split('.')
    const flipped = Buffer.from(data, 'base64')
    flipped[0] ^= 1
    expect(() =>
      cipher.decrypt([version, iv, tag, flipped.toString('base64')].join('.')),
    ).toThrow()
  })

  it('rejects a token from another key', () => {
    const token = new RdmCredentialCipher(key).encrypt('rahasia')
    const other = new RdmCredentialCipher(randomBytes(32).toString('base64'))
    expect(() => other.decrypt(token)).toThrow()
  })

  it('rejects a key that is not 32 bytes', () => {
    expect(
      () => new RdmCredentialCipher(randomBytes(16).toString('base64')),
    ).toThrow('RDM_CREDENTIAL_KEY')
  })
})
