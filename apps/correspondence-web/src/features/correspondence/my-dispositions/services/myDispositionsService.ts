import {
  type DispositionStatus,
  type IncomingLetterUrgency,
  type ListMyDispositionsQuery,
  type MyDisposition,
  type MyDispositionIncomingLetter,
  type MyDispositionPaginationMeta,
  type UpdateMyDispositionPayload,
  myDispositionsApi,
} from '../api/myDispositionsApi'

export type {
  DispositionStatus,
  IncomingLetterUrgency,
  ListMyDispositionsQuery,
  MyDisposition,
  MyDispositionIncomingLetter,
  MyDispositionPaginationMeta,
  UpdateMyDispositionPayload,
}

export const myDispositionsService = {
  list: (query?: ListMyDispositionsQuery) => myDispositionsApi.list(query),

  getById: (id: string): Promise<MyDisposition> =>
    myDispositionsApi.getById(id),

  update: (
    id: string,
    payload: UpdateMyDispositionPayload,
  ): Promise<MyDisposition> => myDispositionsApi.update(id, payload),

  downloadIncomingFile: (id: string): Promise<Blob> =>
    myDispositionsApi.downloadIncomingFile(id),
}
