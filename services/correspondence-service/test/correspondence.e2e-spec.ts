import request from 'supertest'
import {
  ACTOR_IDS,
  type CorrespondenceE2eContext,
  createCorrespondenceE2eContext,
  makePdfBuffer,
  makePngBuffer,
  parseBinaryBody,
} from './correspondence-e2e.harness.js'

interface Envelope<T> {
  statusCode: number
  message: string
  data: T
}

interface SettingBody {
  id: string
  institutionCode: string
  defaultCity: string
  institutionTitle: string
  addressLines: string
  phone: string | null
  email: string | null
  accreditationBar: string | null
  logoStorageKey: string | null
  stampStorageKey: string | null
}

interface SignerBody {
  id: string
  name: string
  title: string
  nip: string | null
  signatureStorageKey: string | null
  isDefault: boolean
  isActive: boolean
}

interface CategoryBody {
  id: string
  name: string
  code: string
  sequencePadding: number
}

interface OutgoingLetterBody {
  id: string
  categoryId: string
  mode: string
  status: string
  letterYear: number
  sequenceNumber: number | null
  letterNumber: string | null
  subject: string
  signerId: string | null
  useDigitalSignature: boolean
  useDigitalStamp: boolean
  voidReason: string | null
  voidedAt: string | null
  voidedById: string | null
  letterheadSnapshot: {
    institutionCode: string
    institutionTitle: string
    logoStorageKey: string | null
    stampStorageKey: string | null
  } | null
  signerSnapshot: {
    name: string
    title: string
    nip: string | null
    signatureStorageKey: string | null
  } | null
}

interface IncomingLetterBody {
  id: string
  agendaYear: number
  agendaNumber: number
  originLetterNumber: string
  senderName: string
  subject: string
  fileStorageKey: string | null
  fileOriginalName: string | null
  fileMimeType: string | null
  dispositions: unknown[]
}

interface DispositionBody {
  id: string
  incomingLetterId: string
  assigneeUserId: string
  assigneeNameSnapshot: string
  assigneePositionSnapshot: string | null
  instruction: string
  status: string
  completionNote: string | null
  assignedById: string
  updatedById: string | null
  completedAt: string | null
}

interface DashboardBody {
  year: number
  outgoingIssuedCount: number
  outgoingDraftCount: number
  outgoingReservedCount: number
  incomingCount: number
  pendingDispositionCount: number
}

describe('Correspondence Stage 1 & 2 Full HTTP & Postgres Lifecycle (e2e)', () => {
  let ctx: CorrespondenceE2eContext

  beforeAll(async () => {
    ctx = await createCorrespondenceE2eContext()
  }, 60_000)

  beforeEach(async () => {
    await ctx.reset()
  })

  afterAll(async () => {
    if (ctx) {
      await ctx.close()
    }
  })

  it('handles settings, signer, sequence offset, parallel issue, and frozen snapshot retention', async () => {
    const initialSettingRes = await request(ctx.server)
      .get('/correspondence/settings')
      .set('Authorization', ctx.tokens.TU_USER)
      .expect(200)
    const initialSetting = (initialSettingRes.body as Envelope<SettingBody>)
      .data
    expect(initialSetting.institutionCode).toBe('PPI-MTs')
    expect(initialSetting.accreditationBar).toBe('NSM: 121232050001')

    await request(ctx.server)
      .put('/correspondence/settings')
      .set('Authorization', ctx.tokens.TU_USER)
      .send({
        institutionCode: 'PPI-241',
        defaultCity: 'Garut',
        institutionTitle: 'MADRASAH TSANAWIYAH PERSIS 241 AL-IKHLASH GARUT',
        addressLines: 'Jl. Raya Garut No. 241',
        phone: '0262-123456',
        email: 'surat@mts241.sch.id',
      })
      .expect(200)

    const logoV1 = makePngBuffer('logo-v1')
    const stampV1 = makePngBuffer('stamp-v1')

    const logoUploadRes = await request(ctx.server)
      .post('/correspondence/settings/assets/logo')
      .set('Authorization', ctx.tokens.TU_USER)
      .attach('file', logoV1, {
        filename: 'logo-v1.png',
        contentType: 'image/png',
      })
      .expect(200)
    const originalLogoKey = (logoUploadRes.body as Envelope<SettingBody>).data
      .logoStorageKey
    expect(originalLogoKey).toBeTruthy()

    const stampUploadRes = await request(ctx.server)
      .post('/correspondence/settings/assets/stamp')
      .set('Authorization', ctx.tokens.TU_USER)
      .attach('file', stampV1, {
        filename: 'stamp-v1.png',
        contentType: 'image/png',
      })
      .expect(200)
    const originalStampKey = (stampUploadRes.body as Envelope<SettingBody>).data
      .stampStorageKey
    expect(originalStampKey).toBeTruthy()

    const signerRes = await request(ctx.server)
      .post('/correspondence/signers')
      .set('Authorization', ctx.tokens.TU_USER)
      .send({
        name: 'H. Ahmad Fauzi, S.Pd.I.',
        title: 'Kepala Madrasah',
        nip: '197501012005011001',
        isDefault: true,
        isActive: true,
      })
      .expect(201)
    const signerId = (signerRes.body as Envelope<SignerBody>).data.id

    const sigV1 = makePngBuffer('signature-v1')
    const sigUploadRes = await request(ctx.server)
      .post(`/correspondence/signers/${signerId}/signature`)
      .set('Authorization', ctx.tokens.TU_USER)
      .attach('file', sigV1, {
        filename: 'signature-v1.png',
        contentType: 'image/png',
      })
      .expect(200)
    const originalSignatureKey = (sigUploadRes.body as Envelope<SignerBody>)
      .data.signatureStorageKey
    expect(originalSignatureKey).toBeTruthy()

    const categoryRes = await request(ctx.server)
      .post('/correspondence/categories')
      .set('Authorization', ctx.tokens.TU_USER)
      .send({
        name: 'Uji Paralel',
        code: 'SUji',
        defaultLayout: 'FORMAL_LETTER',
        sequencePadding: 3,
      })
      .expect(201)
    const categoryId = (categoryRes.body as Envelope<CategoryBody>).data.id

    const seqRes = await request(ctx.server)
      .put(`/correspondence/categories/${categoryId}/sequence`)
      .set('Authorization', ctx.tokens.TU_USER)
      .send({ year: 2026, lastNumber: 22 })
      .expect(200)
    expect(
      (seqRes.body as Envelope<{ lastNumber: number }>).data.lastNumber,
    ).toBe(22)

    const [draft1Res, draft2Res] = await Promise.all([
      request(ctx.server)
        .post('/correspondence/outgoing-letters')
        .set('Authorization', ctx.tokens.TU_USER)
        .send({
          categoryId,
          mode: 'COMPOSED',
          letterDate: '2026-12-07',
          subject: 'Surat Paralel Pertama',
          bodyHtml: '<p>Isi surat pertama</p>',
          signerId,
        })
        .expect(201),
      request(ctx.server)
        .post('/correspondence/outgoing-letters')
        .set('Authorization', ctx.tokens.TU_USER)
        .send({
          categoryId,
          mode: 'COMPOSED',
          letterDate: '2026-12-07',
          subject: 'Surat Paralel Kedua',
          bodyHtml: '<p>Isi surat kedua</p>',
          signerId,
        })
        .expect(201),
    ])

    const draft1Id = (draft1Res.body as Envelope<OutgoingLetterBody>).data.id
    const draft2Id = (draft2Res.body as Envelope<OutgoingLetterBody>).data.id

    const [issue1Res, issue2Res] = await Promise.all([
      request(ctx.server)
        .post(`/correspondence/outgoing-letters/${draft1Id}/issue`)
        .set('Authorization', ctx.tokens.TU_USER)
        .expect(200),
      request(ctx.server)
        .post(`/correspondence/outgoing-letters/${draft2Id}/issue`)
        .set('Authorization', ctx.tokens.TU_USER)
        .expect(200),
    ])

    const issuedLetters = [
      (issue1Res.body as Envelope<OutgoingLetterBody>).data,
      (issue2Res.body as Envelope<OutgoingLetterBody>).data,
    ].sort((a, b) => (a.sequenceNumber ?? 0) - (b.sequenceNumber ?? 0))

    expect(issuedLetters.map((item) => item.sequenceNumber)).toEqual([23, 24])
    expect(issuedLetters.map((item) => item.letterNumber)).toEqual([
      '023/PPI-241/SUji/XII/2026',
      '024/PPI-241/SUji/XII/2026',
    ])

    const frozenLetterId = issuedLetters[0].id

    await request(ctx.server)
      .put('/correspondence/settings')
      .set('Authorization', ctx.tokens.TU_USER)
      .send({
        institutionTitle: 'NAMA LEMBAGA SESUDAH DIUBAH',
      })
      .expect(200)

    const logoV2 = makePngBuffer('logo-v2')
    const logoV2Res = await request(ctx.server)
      .post('/correspondence/settings/assets/logo')
      .set('Authorization', ctx.tokens.TU_USER)
      .attach('file', logoV2, {
        filename: 'logo-v2.png',
        contentType: 'image/png',
      })
      .expect(200)
    const updatedLogoKey = (logoV2Res.body as Envelope<SettingBody>).data
      .logoStorageKey
    expect(updatedLogoKey).not.toBe(originalLogoKey)

    await request(ctx.server)
      .patch(`/correspondence/signers/${signerId}`)
      .set('Authorization', ctx.tokens.TU_USER)
      .send({
        name: 'Kepala Madrasah Pengganti, M.Pd.',
      })
      .expect(200)

    const sigV2 = makePngBuffer('signature-v2')
    const sigV2Res = await request(ctx.server)
      .post(`/correspondence/signers/${signerId}/signature`)
      .set('Authorization', ctx.tokens.TU_USER)
      .attach('file', sigV2, {
        filename: 'signature-v2.png',
        contentType: 'image/png',
      })
      .expect(200)
    const updatedSigKey = (sigV2Res.body as Envelope<SignerBody>).data
      .signatureStorageKey
    expect(updatedSigKey).not.toBe(originalSignatureKey)

    expect(ctx.storedObjects.has(originalLogoKey!)).toBe(true)
    expect(ctx.storedObjects.has(originalSignatureKey!)).toBe(true)

    const refetchedRes = await request(ctx.server)
      .get(`/correspondence/outgoing-letters/${frozenLetterId}`)
      .set('Authorization', ctx.tokens.TU_USER)
      .expect(200)
    const refetched = (refetchedRes.body as Envelope<OutgoingLetterBody>).data

    expect(refetched.letterheadSnapshot).toMatchObject({
      institutionCode: 'PPI-241',
      institutionTitle: 'MADRASAH TSANAWIYAH PERSIS 241 AL-IKHLASH GARUT',
      logoStorageKey: originalLogoKey,
      stampStorageKey: originalStampKey,
    })
    expect(refetched.signerSnapshot).toEqual({
      name: 'H. Ahmad Fauzi, S.Pd.I.',
      title: 'Kepala Madrasah',
      nip: '197501012005011001',
      signatureStorageKey: originalSignatureKey,
    })

    const snapLogoRes = await request(ctx.server)
      .get(
        `/correspondence/outgoing-letters/${frozenLetterId}/snapshot-asset/logo`,
      )
      .set('Authorization', ctx.tokens.TU_USER)
      .buffer(true)
      .parse(parseBinaryBody)
      .expect(200)
    expect(snapLogoRes.headers['x-content-type-options']).toBe('nosniff')
    expect(snapLogoRes.headers['cache-control']).toBe('private, no-store')
    expect(Buffer.compare(snapLogoRes.body as Buffer, logoV1)).toBe(0)

    const snapSigRes = await request(ctx.server)
      .get(
        `/correspondence/outgoing-letters/${frozenLetterId}/snapshot-asset/signature`,
      )
      .set('Authorization', ctx.tokens.TU_USER)
      .buffer(true)
      .parse(parseBinaryBody)
      .expect(200)
    expect(snapSigRes.headers['x-content-type-options']).toBe('nosniff')
    expect(snapSigRes.headers['cache-control']).toBe('private, no-store')
    expect(Buffer.compare(snapSigRes.body as Buffer, sigV1)).toBe(0)

    const activeLogoRes = await request(ctx.server)
      .get('/correspondence/settings/assets/logo')
      .set('Authorization', ctx.tokens.TU_USER)
      .buffer(true)
      .parse(parseBinaryBody)
      .expect(200)
    expect(Buffer.compare(activeLogoRes.body as Buffer, logoV2)).toBe(0)
  })

  it('enforces reserved numbering, issued immutability, voiding, sign-digital permission guard, and live SQL partial unique indexes', async () => {
    const categoriesRes = await request(ctx.server)
      .get('/correspondence/categories?year=2026')
      .set('Authorization', ctx.tokens.TU_USER)
      .expect(200)
    const sketCategory = (
      categoriesRes.body as Envelope<CategoryBody[]>
    ).data.find((item) => item.code === 'SKet')
    expect(sketCategory).toBeDefined()
    const categoryId = sketCategory!.id

    const signerRes = await request(ctx.server)
      .post('/correspondence/signers')
      .set('Authorization', ctx.tokens.TU_USER)
      .send({
        name: 'H. Ahmad Fauzi, S.Pd.I.',
        title: 'Kepala Madrasah',
        isDefault: true,
        isActive: true,
      })
      .expect(201)
    const signerId = (signerRes.body as Envelope<SignerBody>).data.id

    const reservedRes = await request(ctx.server)
      .post('/correspondence/outgoing-letters/reserve')
      .set('Authorization', ctx.tokens.TU_USER)
      .send({
        categoryId,
        letterDate: '2026-12-07',
      })
      .expect(201)
    const reserved = (reservedRes.body as Envelope<OutgoingLetterBody>).data
    expect(reserved.status).toBe('RESERVED')
    expect(reserved.sequenceNumber).toBe(1)
    expect(reserved.letterNumber).toBe('001/PPI-MTs/SKet/XII/2026')

    const directIssueRes = await request(ctx.server)
      .post(`/correspondence/outgoing-letters/${reserved.id}/issue`)
      .set('Authorization', ctx.tokens.TU_USER)
      .expect(400)
    expect(JSON.stringify(directIssueRes.body)).toContain(
      'Surat reservasi nomor harus dilengkapi sebagai surat tertulis atau arsip eksternal sebelum diterbitkan',
    )

    await request(ctx.server)
      .patch(`/correspondence/outgoing-letters/${reserved.id}`)
      .set('Authorization', ctx.tokens.TU_USER)
      .send({
        mode: 'COMPOSED',
        subject: 'Surat Keterangan Reservasi',
        bodyHtml: '<p>Isi surat dari nomor reservasi</p>',
        signerId,
      })
      .expect(200)

    const issuedFromReserveRes = await request(ctx.server)
      .post(`/correspondence/outgoing-letters/${reserved.id}/issue`)
      .set('Authorization', ctx.tokens.TU_USER)
      .expect(200)
    const issuedFromReserve = (
      issuedFromReserveRes.body as Envelope<OutgoingLetterBody>
    ).data
    expect(issuedFromReserve.status).toBe('ISSUED')
    expect(issuedFromReserve.sequenceNumber).toBe(1)
    expect(issuedFromReserve.letterNumber).toBe('001/PPI-MTs/SKet/XII/2026')

    const counterRow = await ctx.prisma.letterSequenceCounter.findUniqueOrThrow(
      {
        where: { categoryId_year: { categoryId, year: 2026 } },
      },
    )
    expect(counterRow.lastNumber).toBe(1)

    await request(ctx.server)
      .patch(`/correspondence/outgoing-letters/${reserved.id}`)
      .set('Authorization', ctx.tokens.TU_USER)
      .send({ subject: 'Mencoba ubah surat terbit' })
      .expect(409)

    await request(ctx.server)
      .delete(`/correspondence/outgoing-letters/${reserved.id}`)
      .set('Authorization', ctx.tokens.TU_USER)
      .expect(409)

    const voidedRes = await request(ctx.server)
      .post(`/correspondence/outgoing-letters/${reserved.id}/void`)
      .set('Authorization', ctx.tokens.TU_USER)
      .send({ voidReason: 'Kesalahan penulisan identitas penerima' })
      .expect(200)
    const voided = (voidedRes.body as Envelope<OutgoingLetterBody>).data
    expect(voided.status).toBe('VOID')
    expect(voided.voidReason).toBe('Kesalahan penulisan identitas penerima')
    expect(voided.voidedById).toBe(ACTOR_IDS.TU_USER)
    expect(voided.voidedAt).not.toBeNull()

    await request(ctx.server)
      .post('/correspondence/outgoing-letters')
      .set('Authorization', ctx.tokens.TU_USER)
      .send({
        categoryId,
        mode: 'COMPOSED',
        letterDate: '2026-12-07',
        subject: 'Surat Tanda Tangan Digital Tanpa Izin',
        bodyHtml: '<p>Dilarang</p>',
        signerId,
        useDigitalSignature: true,
      })
      .expect(403)

    const signedDraftRes = await request(ctx.server)
      .post('/correspondence/outgoing-letters')
      .set('Authorization', ctx.tokens.DIGITAL_SIGNER)
      .send({
        categoryId,
        mode: 'COMPOSED',
        letterDate: '2026-12-07',
        subject: 'Surat Resmi Tanda Tangan Digital',
        bodyHtml: '<p>Sah secara digital</p>',
        signerId,
        useDigitalSignature: true,
      })
      .expect(201)
    const signedDraftId = (signedDraftRes.body as Envelope<OutgoingLetterBody>)
      .data.id

    await request(ctx.server)
      .post(`/correspondence/outgoing-letters/${signedDraftId}/issue`)
      .set('Authorization', ctx.tokens.TU_USER)
      .expect(403)

    const signedIssuedRes = await request(ctx.server)
      .post(`/correspondence/outgoing-letters/${signedDraftId}/issue`)
      .set('Authorization', ctx.tokens.DIGITAL_SIGNER)
      .expect(200)
    const signedIssued = (signedIssuedRes.body as Envelope<OutgoingLetterBody>)
      .data
    expect(signedIssued.status).toBe('ISSUED')
    expect(signedIssued.useDigitalSignature).toBe(true)
    expect(signedIssued.sequenceNumber).toBe(2)

    const tempCategoryRes = await request(ctx.server)
      .post('/correspondence/categories')
      .set('Authorization', ctx.tokens.TU_USER)
      .send({ name: 'Kategori Sementara', code: 'STmp' })
      .expect(201)
    const tempCategoryId = (tempCategoryRes.body as Envelope<CategoryBody>).data
      .id

    await request(ctx.server)
      .post('/correspondence/categories')
      .set('Authorization', ctx.tokens.TU_USER)
      .send({ name: 'Kategori Duplikat Aktif', code: 'STmp' })
      .expect(409)

    await request(ctx.server)
      .delete(`/correspondence/categories/${tempCategoryId}`)
      .set('Authorization', ctx.tokens.TU_USER)
      .expect(204)

    await request(ctx.server)
      .post('/correspondence/categories')
      .set('Authorization', ctx.tokens.TU_USER)
      .send({ name: 'Kategori Pakai Ulang Kode', code: 'STmp' })
      .expect(201)

    const secondDefaultRes = await request(ctx.server)
      .post('/correspondence/signers')
      .set('Authorization', ctx.tokens.TU_USER)
      .send({
        name: 'Wakil Kepala Madrasah',
        title: 'Wakamad Kurikulum',
        isDefault: true,
        isActive: true,
      })
      .expect(201)
    const secondSignerId = (secondDefaultRes.body as Envelope<SignerBody>).data
      .id

    const firstSignerAfter =
      await ctx.prisma.correspondenceSigner.findUniqueOrThrow({
        where: { id: signerId },
      })
    expect(firstSignerAfter.isDefault).toBe(false)

    await expect(
      ctx.prisma.$executeRaw`
        INSERT INTO "correspondence_signers" ("id", "name", "title", "is_default", "is_active", "updated_at")
        VALUES (gen_random_uuid(), 'Duplicate Default', 'Tester', true, true, now())
      `,
    ).rejects.toThrow()

    await request(ctx.server)
      .delete(`/correspondence/signers/${secondSignerId}`)
      .set('Authorization', ctx.tokens.TU_USER)
      .expect(204)

    await request(ctx.server)
      .post('/correspondence/signers')
      .set('Authorization', ctx.tokens.TU_USER)
      .send({
        name: 'Kepala Pengganti',
        title: 'Plt. Kepala Madrasah',
        isDefault: true,
        isActive: true,
      })
      .expect(201)
  })

  it('handles incoming letters atomic agenda numbering, scan validation, disposition ownership isolation, dual status updates, and live dashboard counters', async () => {
    const [incoming1Res, incoming2Res] = await Promise.all([
      request(ctx.server)
        .post('/correspondence/incoming-letters')
        .set('Authorization', ctx.tokens.TU_USER)
        .send({
          originLetterNumber: '421.3/010/DISDIK/2026',
          letterDate: '2026-12-05',
          receivedDate: '2026-12-07',
          senderName: 'Dinas Pendidikan Kab. Garut',
          subject: 'Undangan Rapat Koordinasi Kepala Madrasah',
          urgency: 'IMPORTANT',
        })
        .expect(201),
      request(ctx.server)
        .post('/correspondence/incoming-letters')
        .set('Authorization', ctx.tokens.TU_USER)
        .send({
          originLetterNumber: '005/088/KEMENAG/2026',
          letterDate: '2026-12-06',
          receivedDate: '2026-12-07',
          senderName: 'Kemenag Kab. Garut',
          subject: 'Edaran Persiapan Evaluasi Semester',
          urgency: 'NORMAL',
        })
        .expect(201),
    ])

    const incomingLetters = [
      (incoming1Res.body as Envelope<IncomingLetterBody>).data,
      (incoming2Res.body as Envelope<IncomingLetterBody>).data,
    ].sort((a, b) => a.agendaNumber - b.agendaNumber)

    expect(incomingLetters.map((item) => item.agendaYear)).toEqual([2026, 2026])
    expect(incomingLetters.map((item) => item.agendaNumber)).toEqual([1, 2])
    expect(incomingLetters[0].dispositions).toEqual([])
    expect(incomingLetters[1].dispositions).toEqual([])

    const targetIncomingId = incomingLetters[0].id

    await request(ctx.server)
      .post(`/correspondence/incoming-letters/${targetIncomingId}/file`)
      .set('Authorization', ctx.tokens.TU_USER)
      .attach(
        'file',
        Buffer.from('<html><body>spoofed pdf</body></html>', 'utf8'),
        { filename: 'spoofed.pdf', contentType: 'application/pdf' },
      )
      .expect(400)

    const validPdf = makePdfBuffer('incoming-scan-001')
    const uploadedScanRes = await request(ctx.server)
      .post(`/correspondence/incoming-letters/${targetIncomingId}/file`)
      .set('Authorization', ctx.tokens.TU_USER)
      .attach('file', validPdf, {
        filename: 'undangan-kemenag.pdf',
        contentType: 'application/pdf',
      })
      .expect(200)
    const uploadedScan = (uploadedScanRes.body as Envelope<IncomingLetterBody>)
      .data
    expect(uploadedScan.fileMimeType).toBe('application/pdf')
    expect(uploadedScan.fileOriginalName).toBe('undangan-kemenag.pdf')
    expect(uploadedScan.fileStorageKey).toBeTruthy()

    const dispositionRes = await request(ctx.server)
      .post(`/correspondence/incoming-letters/${targetIncomingId}/dispositions`)
      .set('Authorization', ctx.tokens.TU_USER)
      .send({
        assigneeUserId: ACTOR_IDS.STAFF_A,
        instruction: 'Mohon hadiri rapat koordinasi dan serahkan notulen',
        dueDate: '2026-12-12',
      })
      .expect(201)
    const disposition = (dispositionRes.body as Envelope<DispositionBody>).data
    expect(disposition.assigneeUserId).toBe(ACTOR_IDS.STAFF_A)
    expect(disposition.assigneeNameSnapshot).toBe('Ahmad Staff')
    expect(disposition.assigneePositionSnapshot).toBe('Guru Bahasa Arab')
    expect(disposition.status).toBe('PENDING')
    expect(disposition.completedAt).toBeNull()

    await request(ctx.server)
      .get(`/correspondence/me/dispositions/${disposition.id}`)
      .set('Authorization', ctx.tokens.STAFF_B)
      .expect(404)

    await request(ctx.server)
      .patch(`/correspondence/me/dispositions/${disposition.id}`)
      .set('Authorization', ctx.tokens.STAFF_B)
      .send({ status: 'IN_PROGRESS' })
      .expect(404)

    await request(ctx.server)
      .get(`/correspondence/me/dispositions/${disposition.id}/incoming-file`)
      .set('Authorization', ctx.tokens.STAFF_B)
      .expect(404)

    await request(ctx.server)
      .get('/correspondence/incoming-letters')
      .set('Authorization', ctx.tokens.STAFF_A)
      .expect(403)

    const staffADownloadRes = await request(ctx.server)
      .get(`/correspondence/me/dispositions/${disposition.id}/incoming-file`)
      .set('Authorization', ctx.tokens.STAFF_A)
      .buffer(true)
      .parse(parseBinaryBody)
      .expect(200)
    expect(staffADownloadRes.headers['x-content-type-options']).toBe('nosniff')
    expect(staffADownloadRes.headers['cache-control']).toBe('private, no-store')
    expect(staffADownloadRes.headers['content-disposition']).toContain(
      'attachment;',
    )
    expect(Buffer.compare(staffADownloadRes.body as Buffer, validPdf)).toBe(0)

    const staffADoneRes = await request(ctx.server)
      .patch(`/correspondence/me/dispositions/${disposition.id}`)
      .set('Authorization', ctx.tokens.STAFF_A)
      .send({
        status: 'DONE',
        completionNote: 'Rapat dihadiri dan ringkasan diserahkan',
      })
      .expect(200)
    const staffADone = (staffADoneRes.body as Envelope<DispositionBody>).data
    expect(staffADone.status).toBe('DONE')
    expect(staffADone.completedAt).not.toBeNull()
    expect(staffADone.updatedById).toBe(ACTOR_IDS.STAFF_A)

    const managerReopenRes = await request(ctx.server)
      .patch(`/correspondence/dispositions/${disposition.id}`)
      .set('Authorization', ctx.tokens.TU_USER)
      .send({
        status: 'IN_PROGRESS',
        completionNote: 'Mohon lengkapi daftar hadir peserta',
      })
      .expect(200)
    const managerReopen = (managerReopenRes.body as Envelope<DispositionBody>)
      .data
    expect(managerReopen.assigneeUserId).toBe(ACTOR_IDS.STAFF_A)
    expect(managerReopen.status).toBe('IN_PROGRESS')
    expect(managerReopen.completedAt).toBeNull()
    expect(managerReopen.updatedById).toBe(ACTOR_IDS.TU_USER)

    const categoriesRes = await request(ctx.server)
      .get('/correspondence/categories?year=2026')
      .set('Authorization', ctx.tokens.TU_USER)
      .expect(200)
    const spemCategoryId = (
      categoriesRes.body as Envelope<CategoryBody[]>
    ).data.find((item) => item.code === 'SPem')!.id

    const signerRes = await request(ctx.server)
      .post('/correspondence/signers')
      .set('Authorization', ctx.tokens.TU_USER)
      .send({
        name: 'H. Ahmad Fauzi, S.Pd.I.',
        title: 'Kepala Madrasah',
        isDefault: true,
        isActive: true,
      })
      .expect(201)
    const signerId = (signerRes.body as Envelope<SignerBody>).data.id

    await request(ctx.server)
      .post('/correspondence/outgoing-letters')
      .set('Authorization', ctx.tokens.TU_USER)
      .send({
        categoryId: spemCategoryId,
        mode: 'COMPOSED',
        letterDate: '2026-12-07',
        subject: 'Surat Terbit Dashboard',
        bodyHtml: '<p>Terbit</p>',
        signerId,
        issueImmediately: true,
      })
      .expect(201)

    await request(ctx.server)
      .post('/correspondence/outgoing-letters')
      .set('Authorization', ctx.tokens.TU_USER)
      .send({
        categoryId: spemCategoryId,
        mode: 'COMPOSED',
        letterDate: '2026-12-07',
        subject: 'Surat Draf Dashboard',
        bodyHtml: '<p>Draf</p>',
        signerId,
      })
      .expect(201)

    await request(ctx.server)
      .post('/correspondence/outgoing-letters/reserve')
      .set('Authorization', ctx.tokens.TU_USER)
      .send({
        categoryId: spemCategoryId,
        letterDate: '2026-12-07',
      })
      .expect(201)

    const doneDispositionRes = await request(ctx.server)
      .post(
        `/correspondence/incoming-letters/${incomingLetters[1].id}/dispositions`,
      )
      .set('Authorization', ctx.tokens.TU_USER)
      .send({
        assigneeUserId: ACTOR_IDS.STAFF_B,
        instruction: 'Arsipkan surat masuk kedua',
      })
      .expect(201)
    const doneDispositionId = (
      doneDispositionRes.body as Envelope<DispositionBody>
    ).data.id
    await request(ctx.server)
      .patch(`/correspondence/me/dispositions/${doneDispositionId}`)
      .set('Authorization', ctx.tokens.STAFF_B)
      .send({ status: 'DONE' })
      .expect(200)

    const dashboardRes = await request(ctx.server)
      .get('/correspondence/dashboard?year=2026')
      .set('Authorization', ctx.tokens.STAFF_A)
      .expect(200)
    const dashboard = (dashboardRes.body as Envelope<DashboardBody>).data
    expect(dashboard).toEqual({
      year: 2026,
      outgoingIssuedCount: 1,
      outgoingDraftCount: 1,
      outgoingReservedCount: 1,
      incomingCount: 2,
      pendingDispositionCount: 1,
    })

    await request(ctx.server)
      .get('/correspondence/dashboard?year=2026')
      .set('Authorization', ctx.tokens.OUTSIDER)
      .expect(403)
  })
})
