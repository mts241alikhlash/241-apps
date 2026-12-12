import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { RdmGatewayError } from '../domain/rdm-gateway.js'
import { HttpRdmGateway } from './http-rdm-gateway.js'

const fixture = (name: string): string =>
  readFileSync(join(__dirname, '../testing/fixtures/rdm-http', name), 'utf8')

const PASSWORD = 'rahasia-guru-123'
const IXA = 'YWphci1peGE+/w==:a2V5'

interface Call {
  method: string
  path: string
  cookie: string
  body: string
}

type Route = (call: Call) => Response

const json = (body: string, status = 200): Response =>
  new Response(body, {
    status,
    headers: { 'content-type': 'application/json' },
  })

const loginRoutes = (
  loginBody = fixture('ok.json'),
): Record<string, Route> => ({
  'GET /': () =>
    new Response(fixture('login-page.html'), {
      headers: {
        'content-type': 'text/html',
        'set-cookie': '_revision=20261212; path=/',
      },
    }),
  'POST /login/dologin': () =>
    new Response(loginBody, {
      headers: {
        'content-type': 'application/json',
        'set-cookie':
          'rdmData=session-abc; Max-Age=86400; path=/; secure; HttpOnly',
      },
    }),
})

function fakeRdm(routes: Record<string, Route>) {
  const calls: Call[] = []
  const fetchFn = (input: string, init?: RequestInit): Promise<Response> => {
    const url = new URL(input)
    const headers = new Headers(init?.headers)
    const call: Call = {
      method: init?.method ?? 'GET',
      path: decodeURIComponent(url.pathname),
      cookie: headers.get('cookie') ?? '',
      body: typeof init?.body === 'string' ? init.body : '',
    }
    calls.push(call)
    const route = routes[`${call.method} ${call.path}`]
    return Promise.resolve(
      route ? route(call) : new Response('not found', { status: 404 }),
    )
  }
  const gateway = new HttpRdmGateway('http://web', fetchFn)
  return { gateway, calls }
}

const classRoutes: Record<string, Route> = {
  'POST /guru/getkelas': () => json(fixture('teacher-classes.json')),
  [`POST /guru/kelas/datasiswa/${IXA}`]: () =>
    json(fixture('class-students.json')),
  [`POST /guru/kelas/bobot/${IXA}`]: () => json(fixture('class-weights.json')),
}

async function captureError(
  run: () => Promise<unknown>,
): Promise<RdmGatewayError> {
  try {
    await run()
  } catch (error) {
    if (error instanceof RdmGatewayError) return error
    throw error
  }
  throw new Error('expected RdmGatewayError')
}

describe('HttpRdmGateway', () => {
  it('logs in with the selected year and semester and keeps the session cookie', async () => {
    const { gateway, calls } = fakeRdm({ ...loginRoutes(), ...classRoutes })

    const session = await gateway.openSession('guru01', PASSWORD)
    const classes = await session.classes()

    const login = calls.find((call) => call.path === '/login/dologin')
    expect(new URLSearchParams(login?.body)).toEqual(
      new URLSearchParams({
        csrf_token: 'csrf-token-1',
        username: 'guru01',
        password: PASSWORD,
        tahunajaran: 'ta-2026',
        semester: 'sem-1',
      }),
    )
    expect(login?.cookie).toContain('_revision=20261212')
    expect(calls.at(-1)?.cookie).toContain('rdmData=session-abc')
    expect(classes).toEqual([
      {
        rdmClassId: 'YWphci12aWlpYQ==:a2V5',
        className: 'VIII.A',
        subjectName: 'Seni dan Budaya',
      },
      { rdmClassId: IXA, className: 'IX.A', subjectName: 'Informatika' },
    ])
  })

  it('throws an auth error with RDM message when the login is refused', async () => {
    const { gateway } = fakeRdm(loginRoutes(fixture('login-failure.json')))

    const error = await captureError(() =>
      gateway.openSession('guru01', PASSWORD),
    )

    expect(error.step).toBe('login')
    expect(error.auth).toBe(true)
    expect(error.message).toBe('Username dan password tidak sesuai.')
    expect(
      JSON.stringify(error) + error.message + String(error.stack),
    ).not.toContain(PASSWORD)
  })

  it('computes the report rows RDM shows before sending', async () => {
    const { gateway, calls } = fakeRdm({
      ...loginRoutes(),
      ...classRoutes,
      'POST /guru/pengetahuan/sumatif': () =>
        json(fixture('grades-unsent.json')),
    })
    const session = await gateway.openSession('guru01', PASSWORD)
    await session.classes()

    const rows = await session.rows(IXA)

    expect(rows).toEqual({
      sent: false,
      weights: { summative: 60, final: 40 },
      rows: [
        {
          studentId: 'c2lzd2EtMQ==',
          nis: '990001',
          nisn: '0099000001',
          score: '82',
          predicate: '',
          description:
            'Menunjukkan penguasaan yang sangat baik dalam Literasi Digital',
          guidanceDescription: '',
        },
        {
          studentId: 'c2lzd2EtMg==',
          nis: '990002',
          nisn: '0099000002',
          score: '69',
          predicate: '',
          description:
            'Menunjukkan penguasaan yang baik dalam Pemrograman Python Dasar',
          guidanceDescription: 'Perlu bimbingan dalam Literasi Digital',
        },
      ],
    })
    const sumatif = calls.find(
      (call) => call.path === '/guru/pengetahuan/sumatif',
    )
    expect(sumatif?.cookie).toContain(`selectkelas=${encodeURIComponent(IXA)}`)
  })

  it('returns the stored rows once the class is sent', async () => {
    const { gateway } = fakeRdm({
      ...loginRoutes(),
      ...classRoutes,
      'POST /guru/pengetahuan/sumatif': () => json(fixture('grades-sent.json')),
    })
    const session = await gateway.openSession('guru01', PASSWORD)

    const rows = await session.rows(IXA)

    expect(rows.sent).toBe(true)
    expect(
      rows.rows.map((row) => [row.nis, row.score, row.guidanceDescription]),
    ).toEqual([
      ['990001', '82', ''],
      ['990002', '69', 'Perlu bimbingan dalam Literasi Digital'],
    ])
  })

  it('sends and cancels in RDM form encoding', async () => {
    const { gateway, calls } = fakeRdm({
      ...loginRoutes(),
      'POST /guru/pengetahuan/kirimnilai': () => json(fixture('ok.json')),
      'POST /guru/pengetahuan/batalnilai': () => json(fixture('ok.json')),
    })
    const session = await gateway.openSession('guru01', PASSWORD)

    await session.cancelSend(IXA)
    await session.send(IXA, [
      {
        studentId: 's1',
        nis: '990001',
        nisn: '0099000001',
        score: '82',
        predicate: '',
        description: 'Baik',
        guidanceDescription: '',
      },
    ])

    const cancel = calls.find(
      (call) => call.path === '/guru/pengetahuan/batalnilai',
    )
    expect(cancel?.body).toBe(`selectKelas=${encodeURIComponent(IXA)}`)
    const send = calls.find(
      (call) => call.path === '/guru/pengetahuan/kirimnilai',
    )
    expect(Object.fromEntries(new URLSearchParams(send?.body))).toEqual({
      'kirimnilai[0][siswa_id]': 's1',
      'kirimnilai[0][rapor]': '82',
      'kirimnilai[0][predikat]': '',
      'kirimnilai[0][desc]': 'Baik',
      'kirimnilai[0][desc_min]': '',
      selectKelas: IXA,
    })
  })

  it('saves class weights keeping the other RDM weight fields', async () => {
    const { gateway, calls } = fakeRdm({
      ...loginRoutes(),
      ...classRoutes,
      [`POST /guru/kelas/savebobot/${IXA}`]: () => json(fixture('ok.json')),
    })
    const session = await gateway.openSession('guru01', PASSWORD)

    await session.saveWeights(IXA, { summative: 70, final: 30 })

    const save = calls.find(
      (call) => call.path === `/guru/kelas/savebobot/${IXA}`,
    )
    expect(Object.fromEntries(new URLSearchParams(save?.body))).toEqual({
      bebanjtm: '2',
      'bobotkelas[harian]': '70',
      'bobotkelas[paspat]': '30',
      'bobotkelas[porto]': '1',
      'bobotkelas[praktek]': '0',
      'bobotkelas[proyek]': '0',
    })
    expect(save?.cookie).toContain(`selectkelas=${encodeURIComponent(IXA)}`)
  })

  it('downloads a template by the encoded class id', async () => {
    const { gateway } = fakeRdm({
      ...loginRoutes(),
      [`GET /guru/pengetahuan/template/sas/${IXA}`]: () =>
        new Response(Buffer.from('xlsx-bytes'), {
          headers: {
            'content-type':
              'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          },
        }),
    })
    const session = await gateway.openSession('guru01', PASSWORD)

    const file = await session.template('sas', IXA)

    expect(file.toString()).toBe('xlsx-bytes')
  })

  it('reports the import step on HTTP 500', async () => {
    const { gateway } = fakeRdm({
      ...loginRoutes(),
      [`POST /guru/pengetahuan/importnilai/sumatif/${IXA}`]: () =>
        new Response('error', { status: 500 }),
    })
    const session = await gateway.openSession('guru01', PASSWORD)

    const error = await captureError(() =>
      session.importWorkbook('sumatif', IXA, Buffer.from('x'), 'a.xlsx'),
    )

    expect(error.step).toBe('import')
    expect(error.auth).toBe(false)
  })

  it('reads the import counts', async () => {
    const { gateway } = fakeRdm({
      ...loginRoutes(),
      [`POST /guru/pengetahuan/importnilai/sas/${IXA}`]: () =>
        json('{"sukses":27,"gagal":0,"double1":0}'),
    })
    const session = await gateway.openSession('guru01', PASSWORD)

    const result = await session.importWorkbook(
      'sas',
      IXA,
      Buffer.from('x'),
      'a.xlsx',
    )

    expect(result).toEqual({ imported: 27, rejected: 0, duplicates: 0 })
  })

  it('reports the step when RDM does not answer JSON', async () => {
    const { gateway } = fakeRdm({
      ...loginRoutes(),
      'POST /guru/getkelas': () =>
        new Response('<html></html>', {
          headers: { 'content-type': 'text/html' },
        }),
    })
    const session = await gateway.openSession('guru01', PASSWORD)

    const error = await captureError(() => session.classes())

    expect(error.step).toBe('classes')
  })

  it('passes RDM refusal messages through', async () => {
    const { gateway } = fakeRdm({
      ...loginRoutes(),
      ...classRoutes,
      'POST /guru/pengetahuan/sumatif': () => json(fixture('no-access.json')),
    })
    const session = await gateway.openSession('guru01', PASSWORD)

    const error = await captureError(() => session.rows(IXA))

    expect(error.step).toBe('rows')
    expect(error.message).toBe('Anda tidak memiliki akses ke data ini.')
  })
})
