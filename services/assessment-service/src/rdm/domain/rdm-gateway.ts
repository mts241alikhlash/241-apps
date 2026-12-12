export type RdmStep =
  | 'login'
  | 'classes'
  | 'template'
  | 'import'
  | 'rows'
  | 'send'
  | 'cancel'
  | 'weights'

export type RdmTemplateKind = 'sumatif' | 'sas'

export interface RdmClassEntry {
  rdmClassId: string
  className: string
  subjectName: string
}

export interface RdmReportRow {
  studentId: string
  nis: string
  nisn: string
  score: string
  predicate: string
  description: string
  guidanceDescription: string
}

export interface RdmClassWeights {
  summative: number
  final: number
}

export interface RdmRows {
  rows: RdmReportRow[]
  sent: boolean
  weights: RdmClassWeights
}

export interface RdmImportResult {
  imported: number
  rejected: number
  duplicates: number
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
  template(kind: RdmTemplateKind, rdmClassId: string): Promise<Buffer>
  importWorkbook(
    kind: RdmTemplateKind,
    rdmClassId: string,
    file: Buffer,
    fileName: string,
  ): Promise<RdmImportResult>
  rows(rdmClassId: string): Promise<RdmRows>
  send(rdmClassId: string, rows: RdmReportRow[]): Promise<void>
  cancelSend(rdmClassId: string): Promise<void>
  saveWeights(rdmClassId: string, weights: RdmClassWeights): Promise<void>
}

export abstract class RdmGateway {
  abstract openSession(username: string, password: string): Promise<RdmSession>
}
