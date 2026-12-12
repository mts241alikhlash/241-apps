import {
  RdmGateway,
  RdmGatewayError,
  type RdmClassEntry,
  type RdmClassWeights,
  type RdmImportResult,
  type RdmReportRow,
  type RdmRows,
  type RdmSession,
  type RdmStep,
  type RdmTemplateKind,
} from '../domain/rdm-gateway.js'
import { encodeRdmForm } from './rdm-form.js'
import {
  computeRdmReportRows,
  type RdmGradesReply,
  type RdmStudent,
} from './rdm-report-rows.js'

type FetchFn = (input: string, init?: RequestInit) => Promise<Response>

interface RdmReply {
  success?: boolean
  message?: string
}

interface RdmWeightsReply {
  bobot?: {
    bebanjtm?: number | string
    bobotkelas?: Record<string, number | string> & {
      harian: number | string
      paspat: number | string
    }
  }
}

interface RdmClassRow {
  ajar_id: string
  nama_kelas: string
  mapel_nama: string
  mapel_pilihan?: string
}

const FORM = 'application/x-www-form-urlencoded; charset=UTF-8'

const attribute = (tag: string, name: string): string | undefined =>
  new RegExp(`\\s${name}\\s*=\\s*"([^"]*)"`).exec(tag)?.[1]

const tags = (html: string, name: string): string[] =>
  html.match(new RegExp(`<${name}\\b[^>]*>`, 'g')) ?? []

function csrfToken(html: string): string | undefined {
  const input = tags(html, 'input').find(
    (tag) => attribute(tag, 'name') === 'csrf_token',
  )
  return input ? attribute(input, 'value') : undefined
}

function selectedOption(html: string, name: string): string {
  const body = new RegExp(
    `<select\\b[^>]*\\sname\\s*=\\s*"${name}"[^>]*>([\\s\\S]*?)</select>`,
  ).exec(html)?.[1]
  const option = tags(body ?? '', 'option').find((tag) =>
    /\sselected\b/.test(tag),
  )
  return option ? (attribute(option, 'value') ?? '') : ''
}

class RefusedError extends RdmGatewayError {}

class HttpRdmSession implements RdmSession {
  private readonly cookies = new Map<string, string>()
  private readonly electives = new Map<string, boolean>()

  constructor(
    private readonly baseUrl: string,
    private readonly fetchFn: FetchFn,
    private readonly timeoutMs: number,
  ) {}

  async login(username: string, password: string): Promise<void> {
    const page = await this.request('login', '', { method: 'GET' })
    const html = await page.text()
    const csrf = csrfToken(html)
    if (!csrf)
      throw new RdmGatewayError('login', 'Halaman login RDM tidak dikenali')
    const reply = await this.json<RdmReply>('login', 'login/dologin', {
      csrf_token: csrf,
      username,
      password,
      tahunajaran: selectedOption(html, 'tahunajaran'),
      semester: selectedOption(html, 'semester'),
    }).catch((error: unknown) => {
      if (error instanceof RefusedError) {
        throw new RdmGatewayError('login', error.message, true)
      }
      throw error
    })
    if (reply.success !== true) {
      throw new RdmGatewayError('login', 'Login RDM gagal', true)
    }
  }

  async classes(): Promise<RdmClassEntry[]> {
    const reply = await this.json<{ data?: RdmClassRow[] }>(
      'classes',
      'guru/getkelas',
      {},
    )
    return (reply.data ?? []).map((row) => {
      this.electives.set(row.ajar_id, row.mapel_pilihan === '1')
      return {
        rdmClassId: row.ajar_id,
        className: row.nama_kelas,
        subjectName: row.mapel_nama,
      }
    })
  }

  async template(kind: RdmTemplateKind, rdmClassId: string): Promise<Buffer> {
    const response = await this.request(
      'template',
      `guru/pengetahuan/template/${kind}/${encodeURIComponent(rdmClassId)}`,
      { method: 'GET' },
      rdmClassId,
    )
    if (!(response.headers.get('content-type') ?? '').includes('spreadsheet')) {
      throw new RdmGatewayError('template', 'RDM tidak mengirim template Excel')
    }
    return Buffer.from(await response.arrayBuffer())
  }

  async importWorkbook(
    kind: RdmTemplateKind,
    rdmClassId: string,
    file: Buffer,
    fileName: string,
  ): Promise<RdmImportResult> {
    const form = new FormData()
    form.append('file', new Blob([new Uint8Array(file)]), fileName)
    const response = await this.request(
      'import',
      `guru/pengetahuan/importnilai/${kind}/${encodeURIComponent(rdmClassId)}`,
      { method: 'POST', body: form },
      rdmClassId,
    )
    const reply = await this.parse<
      RdmReply & { sukses?: unknown; gagal?: unknown; double1?: unknown }
    >('import', response)
    return {
      imported: Number(reply.sukses ?? 0),
      rejected: Number(reply.gagal ?? 0),
      duplicates: Number(reply.double1 ?? 0),
    }
  }

  async rows(rdmClassId: string): Promise<RdmRows> {
    const id = encodeURIComponent(rdmClassId)
    const students = await this.json<{ data?: RdmStudent[] }>(
      'rows',
      `guru/kelas/datasiswa/${id}`,
      {},
      rdmClassId,
    )
    const weights = await this.weightsOf('rows', rdmClassId)
    const grades = await this.json<RdmGradesReply>(
      'rows',
      'guru/pengetahuan/sumatif',
      {},
      rdmClassId,
    )
    const classWeights = weights.bobot?.bobotkelas
    if (!classWeights)
      throw new RdmGatewayError('rows', 'Bobot kelas di RDM belum diatur')
    return computeRdmReportRows(
      students.data ?? [],
      grades,
      {
        summative: Number(classWeights.harian),
        final: Number(classWeights.paspat),
      },
      this.electives.get(rdmClassId) ?? false,
    )
  }

  async send(rdmClassId: string, rows: RdmReportRow[]): Promise<void> {
    await this.json(
      'send',
      'guru/pengetahuan/kirimnilai',
      {
        kirimnilai: rows.map((row) => ({
          siswa_id: row.studentId,
          rapor: row.score,
          predikat: row.predicate,
          desc: row.description,
          desc_min: row.guidanceDescription,
        })),
        selectKelas: rdmClassId,
      },
      rdmClassId,
    )
  }

  async saveWeights(
    rdmClassId: string,
    weights: RdmClassWeights,
  ): Promise<void> {
    const current = (await this.weightsOf('weights', rdmClassId)).bobot
    await this.json(
      'weights',
      `guru/kelas/savebobot/${encodeURIComponent(rdmClassId)}`,
      {
        ...current,
        bobotkelas: {
          ...current?.bobotkelas,
          harian: weights.summative,
          paspat: weights.final,
        },
      },
      rdmClassId,
    )
  }

  private weightsOf(
    step: RdmStep,
    rdmClassId: string,
  ): Promise<RdmWeightsReply & RdmReply> {
    return this.json<RdmWeightsReply>(
      step,
      `guru/kelas/bobot/${encodeURIComponent(rdmClassId)}`,
      {},
      rdmClassId,
    )
  }

  async cancelSend(rdmClassId: string): Promise<void> {
    await this.json(
      'cancel',
      'guru/pengetahuan/batalnilai',
      { kirimnilai: [], selectKelas: rdmClassId },
      rdmClassId,
    )
  }

  private async json<T extends object>(
    step: RdmStep,
    path: string,
    form: Record<string, unknown>,
    rdmClassId?: string,
  ): Promise<T & RdmReply> {
    const response = await this.request(
      step,
      path,
      {
        method: 'POST',
        body: encodeRdmForm(form),
        headers: { 'content-type': FORM },
      },
      rdmClassId,
    )
    return this.parse<T>(step, response)
  }

  private async parse<T extends object>(
    step: RdmStep,
    response: Response,
  ): Promise<T & RdmReply> {
    if (!(response.headers.get('content-type') ?? '').includes('json')) {
      throw new RdmGatewayError(step, 'Balasan RDM tidak dikenali')
    }
    const reply = (await response.json().catch(() => null)) as
      (T & RdmReply) | null
    if (reply === null || typeof reply !== 'object') {
      throw new RdmGatewayError(step, 'Balasan RDM tidak dikenali')
    }
    if (reply.success === false) {
      throw new RefusedError(step, reply.message ?? 'RDM menolak permintaan')
    }
    return reply
  }

  private async request(
    step: RdmStep,
    path: string,
    init: RequestInit,
    rdmClassId?: string,
  ): Promise<Response> {
    const cookies = [...this.cookies].map(([name, value]) => `${name}=${value}`)
    if (rdmClassId !== undefined) {
      cookies.push(`selectkelas=${encodeURIComponent(rdmClassId)}`)
    }
    let response: Response
    try {
      response = await this.fetchFn(`${this.baseUrl}/${path}`, {
        ...init,
        headers: {
          ...(init.headers as Record<string, string> | undefined),
          'x-requested-with': 'XMLHttpRequest',
          ...(cookies.length ? { cookie: cookies.join('; ') } : {}),
        },
        redirect: 'manual',
        signal: AbortSignal.timeout(this.timeoutMs),
      })
    } catch {
      throw new RdmGatewayError(step, 'RDM tidak dapat dihubungi')
    }
    for (const line of response.headers.getSetCookie()) {
      const pair = line.split(';')[0]
      const at = pair.indexOf('=')
      if (at > 0) this.cookies.set(pair.slice(0, at).trim(), pair.slice(at + 1))
    }
    if (!response.ok) {
      throw new RdmGatewayError(step, `RDM membalas HTTP ${response.status}`)
    }
    return response
  }
}

export class HttpRdmGateway extends RdmGateway {
  constructor(
    private readonly baseUrl: string,
    private readonly fetchFn: FetchFn = (input, init) => fetch(input, init),
    private readonly timeoutMs = 30_000,
  ) {
    super()
  }

  async openSession(username: string, password: string): Promise<RdmSession> {
    const session = new HttpRdmSession(
      this.baseUrl.replace(/\/+$/, ''),
      this.fetchFn,
      this.timeoutMs,
    )
    await session.login(username, password)
    return session
  }
}
