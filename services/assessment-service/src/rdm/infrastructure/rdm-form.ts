export function encodeRdmForm(value: Record<string, unknown>): string {
  const pairs: string[] = []
  const add = (key: string, item: unknown): void => {
    if (Array.isArray(item)) {
      item.forEach((child, index) =>
        add(
          `${key}[${child !== null && typeof child === 'object' ? index : ''}]`,
          child,
        ),
      )
    } else if (item !== null && typeof item === 'object') {
      for (const [childKey, child] of Object.entries(item)) {
        add(`${key}[${childKey}]`, child)
      }
    } else {
      const text =
        item === null || item === undefined
          ? ''
          : typeof item === 'string'
            ? item
            : JSON.stringify(item)
      pairs.push(`${encodeURIComponent(key)}=${encodeURIComponent(text)}`)
    }
  }
  for (const [key, item] of Object.entries(value)) add(key, item)
  return pairs.join('&')
}
