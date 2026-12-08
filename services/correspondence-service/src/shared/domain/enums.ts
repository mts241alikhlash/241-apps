export const LETTER_LAYOUT_TYPES = ['FORMAL_LETTER', 'DECREE'] as const
export type LetterLayoutType = (typeof LETTER_LAYOUT_TYPES)[number]

export const TEMPLATE_ENTITY_SOURCES = [
  'NONE',
  'STUDENT',
  'EMPLOYEE',
  'EMPLOYEES_MULTI',
] as const
export type TemplateEntitySource = (typeof TEMPLATE_ENTITY_SOURCES)[number]

export const OUTGOING_LETTER_STATUSES = [
  'DRAFT',
  'RESERVED',
  'ISSUED',
  'VOID',
] as const
export type OutgoingLetterStatus = (typeof OUTGOING_LETTER_STATUSES)[number]

export const OUTGOING_LETTER_MODES = [
  'COMPOSED',
  'EXTERNAL_UPLOAD',
  'RESERVED_ONLY',
] as const
export type OutgoingLetterMode = (typeof OUTGOING_LETTER_MODES)[number]

export const INCOMING_LETTER_URGENCIES = [
  'NORMAL',
  'IMPORTANT',
  'URGENT',
] as const
export type IncomingLetterUrgency = (typeof INCOMING_LETTER_URGENCIES)[number]

export const DISPOSITION_STATUSES = ['PENDING', 'IN_PROGRESS', 'DONE'] as const
export type DispositionStatus = (typeof DISPOSITION_STATUSES)[number]
