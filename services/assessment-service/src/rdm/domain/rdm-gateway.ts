export type RdmStep =
  'login' | 'classes' | 'template' | 'import' | 'rows' | 'kirim' | 'batal'

export type RdmTemplateKind = 'sumatif' | 'sas'

export interface RdmClassEntry {
  selectKelas: string
  className: string
  subjectName: string
}

export interface RdmRaporRow {
  siswaId: string
  nis: string
  rapor: string
  predikat: string
  desc: string
  descMin: string
}

export interface RdmRows {
  rows: RdmRaporRow[]
  sent: boolean
}

export interface RdmImportResult {
  sukses: number
  gagal: number
  double: number
}

export class RdmGatewayError extends Error {
  constructor(
    readonly step: RdmStep,
    message: string,
    readonly auth = false,
  ) {
    super(message)
    this.name = 'RdmGatewayError'
  }
}

export interface RdmSession {
  classes(): Promise<RdmClassEntry[]>
  template(kind: RdmTemplateKind, selectKelas: string): Promise<Buffer>
  importWorkbook(
    kind: RdmTemplateKind,
    selectKelas: string,
    file: Buffer,
    fileName: string,
  ): Promise<RdmImportResult>
  rows(selectKelas: string): Promise<RdmRows>
  kirim(selectKelas: string, rows: RdmRaporRow[]): Promise<void>
  batal(selectKelas: string): Promise<void>
}

export abstract class RdmGateway {
  abstract openSession(username: string, password: string): Promise<RdmSession>
}
