export const RDM_PUSH_BUSY_MESSAGE = 'Pengiriman ke RDM sedang berjalan'

export abstract class IRdmPushLock {
  abstract run<T>(work: () => Promise<T>): Promise<T>
}
