import {
  RdmGateway,
  RdmGatewayError,
  type RdmClassEntry,
  type RdmImportResult,
  type RdmRaporRow,
  type RdmRows,
  type RdmSession,
  type RdmStep,
  type RdmTemplateKind,
} from '../domain/rdm-gateway.js'
import { encodeRdmForm } from './rdm-form.js'
import {
  computeRdmRows,
  type RdmStudent,
  type RdmSumatifParts,
  type RdmWeights,
} from './rdm-rapor-rows.js'

type FetchFn = (input: string, init?: RequestInit) => Promise<Response>

interface RdmReply {
  success?: boolean
  message?: string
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
    const page = await this.send('login', '', { method: 'GET' })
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
        selectKelas: row.ajar_id,
        className: row.nama_kelas,
        subjectName: row.mapel_nama,
      }
    })
  }

  async template(kind: RdmTemplateKind, selectKelas: string): Promise<Buffer> {
    const response = await this.send(
      'template',
      `guru/pengetahuan/template/${kind}/${encodeURIComponent(selectKelas)}`,
      { method: 'GET' },
      selectKelas,
    )
    if (!(response.headers.get('content-type') ?? '').includes('spreadsheet')) {
      throw new RdmGatewayError('template', 'RDM tidak mengirim template Excel')
    }
    return Buffer.from(await response.arrayBuffer())
  }

  async importWorkbook(
    kind: RdmTemplateKind,
    selectKelas: string,
    file: Buffer,
    fileName: string,
  ): Promise<RdmImportResult> {
    const form = new FormData()
    form.append('file', new Blob([new Uint8Array(file)]), fileName)
    const response = await this.send(
      'import',
      `guru/pengetahuan/importnilai/${kind}/${encodeURIComponent(selectKelas)}`,
      { method: 'POST', body: form },
      selectKelas,
    )
    const reply = await this.parse<
      RdmReply & { sukses?: unknown; gagal?: unknown; double1?: unknown }
    >('import', response)
    return {
      sukses: Number(reply.sukses ?? 0),
      gagal: Number(reply.gagal ?? 0),
      double: Number(reply.double1 ?? 0),
    }
  }

  async rows(selectKelas: string): Promise<RdmRows> {
    const id = encodeURIComponent(selectKelas)
    const students = await this.json<{ data?: RdmStudent[] }>(
      'rows',
      `guru/kelas/datasiswa/${id}`,
      {},
      selectKelas,
    )
    const weights = await this.json<{ bobot?: { bobotkelas?: RdmWeights } }>(
      'rows',
      `guru/kelas/bobot/${id}`,
      {},
      selectKelas,
    )
    const parts = await this.json<RdmSumatifParts>(
      'rows',
      'guru/pengetahuan/sumatif',
      {},
      selectKelas,
    )
    const bobot = weights.bobot?.bobotkelas
    if (!bobot)
      throw new RdmGatewayError('rows', 'Bobot kelas di RDM belum diatur')
    return computeRdmRows(
      students.data ?? [],
      parts,
      { harian: Number(bobot.harian), paspat: Number(bobot.paspat) },
      this.electives.get(selectKelas) ?? false,
    )
  }

  async kirim(selectKelas: string, rows: RdmRaporRow[]): Promise<void> {
    await this.json(
      'kirim',
      'guru/pengetahuan/kirimnilai',
      {
        kirimnilai: rows.map((row) => ({
          siswa_id: row.siswaId,
          rapor: row.rapor,
          predikat: row.predikat,
          desc: row.desc,
          desc_min: row.descMin,
        })),
        selectKelas,
      },
      selectKelas,
    )
  }

  async batal(selectKelas: string): Promise<void> {
    await this.json(
      'batal',
      'guru/pengetahuan/batalnilai',
      { kirimnilai: [], selectKelas },
      selectKelas,
    )
  }

  private async json<T extends object>(
    step: RdmStep,
    path: string,
    form: Record<string, unknown>,
    selectKelas?: string,
  ): Promise<T & RdmReply> {
    const response = await this.send(
      step,
      path,
      {
        method: 'POST',
        body: encodeRdmForm(form),
        headers: { 'content-type': FORM },
      },
      selectKelas,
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

  private async send(
    step: RdmStep,
    path: string,
    init: RequestInit,
    selectKelas?: string,
  ): Promise<Response> {
    const cookies = [...this.cookies].map(([name, value]) => `${name}=${value}`)
    if (selectKelas !== undefined) {
      cookies.push(`selectkelas=${encodeURIComponent(selectKelas)}`)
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
