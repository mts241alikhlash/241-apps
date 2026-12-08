export const HIJRI_MONTHS = [
  'Muharram',
  'Safar',
  'Rabiul Awal',
  'Rabiul Akhir',
  'Jumadil Awal',
  'Jumadil Akhir',
  'Rajab',
  "Sya'ban",
  'Ramadhan',
  'Syawal',
  "Dzulqa'dah",
  'Dzulhijjah',
] as const

const hijriFormatter = new Intl.DateTimeFormat(
  'en-u-ca-islamic-umalqura-nu-latn',
  {
    timeZone: 'UTC',
    day: 'numeric',
    month: 'numeric',
    year: 'numeric',
  },
)

export function formatHijriDate(date: Date): string {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    throw new RangeError('Invalid date')
  }
  const parts = hijriFormatter.formatToParts(date)
  const partValue = (type: string) =>
    Number(parts.find((item) => item.type === type)?.value)
  const day = partValue('day')
  const month = partValue('month')
  const year = partValue('year')
  const monthName = HIJRI_MONTHS[month - 1]
  if (!monthName || !Number.isFinite(day) || !Number.isFinite(year)) {
    throw new RangeError('Unable to format Hijri date')
  }
  return `${day} ${monthName} ${year} H`
}
