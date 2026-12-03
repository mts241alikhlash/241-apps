import type { TypedSchema, TypedSchemaError } from 'vee-validate'

type PathSegment = PropertyKey | { readonly key: PropertyKey }

interface StandardIssue {
  readonly message: string
  readonly path?: ReadonlyArray<PathSegment>
}

type StandardResult<Output> =
  | { readonly value: Output; readonly issues?: undefined }
  | { readonly issues: ReadonlyArray<StandardIssue> }

export interface StandardSchema<Input = unknown, Output = Input> {
  readonly '~standard': {
    readonly version: 1
    readonly vendor: string
    readonly validate: (
      value: unknown,
    ) => StandardResult<Output> | Promise<StandardResult<Output>>
    readonly types?: { readonly input: Input; readonly output: Output }
  }
}

function formPath(path: ReadonlyArray<PathSegment> = []): string {
  return path
    .map((segment) =>
      typeof segment === 'object' && segment !== null ? segment.key : segment,
    )
    .reduce<string>((joined, key) => {
      const name = String(key)
      if (/^\d+$/.test(name)) return `${joined}[${name}]`
      return joined ? `${joined}.${name}` : name
    }, '')
}

export function toTypedSchema<Input, Output>(
  schema: StandardSchema<Input, Output>,
): TypedSchema<Input, Output> {
  const validate = schema['~standard'].validate
  return {
    __type: 'VVTypedSchema',
    async parse(values) {
      const result = await validate(values)
      if (!result.issues) return { value: result.value, errors: [] }
      const errors = new Map<string, TypedSchemaError>()
      for (const issue of result.issues) {
        const path = formPath(issue.path)
        const entry = errors.get(path) ?? { path, errors: [] }
        entry.errors.push(issue.message)
        errors.set(path, entry)
      }
      return { errors: [...errors.values()] }
    },
    cast(values) {
      const result = validate(values)
      if (result instanceof Promise || result.issues) return values as Input
      return result.value as unknown as Input
    },
  }
}
