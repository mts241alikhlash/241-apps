export async function runDeleteAction(
  payload: { closeAlert: () => void; setLoading: (state: boolean) => void },
  action: () => Promise<unknown>,
): Promise<void> {
  payload.setLoading(true)
  try {
    await action()
    payload.setLoading(false)
    payload.closeAlert()
  } catch {
    payload.setLoading(false)
  }
}
