import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import openapiTS, {
  COMMENT_HEADER,
  NULL,
  astToString,
} from 'openapi-typescript'
import ts from 'typescript'

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const contractsRoot = path.join(root, 'contracts')
const packagesRoot = path.join(root, 'packages')
const check = process.argv.includes('--check')
const BLOB = ts.factory.createTypeReferenceNode('Blob')

function binaryAsBlob(schema) {
  if (schema.format !== 'binary') return undefined
  return schema.nullable ? ts.factory.createUnionTypeNode([BLOB, NULL]) : BLOB
}
const services = [
  'academic',
  'admission',
  'assessment',
  'correspondence',
  'exam',
  'finance',
  'hr',
  'identity',
  'inventory',
  'portal',
  'presence',
  'student',
]

const tsconfig = `{
  "extends": "@mts241alikhlash/typescript-config/library.json",
  "include": ["src/**/*.ts"]
}
`

const client = `import createClient from 'openapi-fetch'\nimport type { paths } from './generated.js'\n\nexport type ApiClientOptions = {\n  baseUrl: string\n  fetch?: typeof globalThis.fetch\n  headers?: HeadersInit\n}\n\nexport function createApiClient({\n  baseUrl,\n  fetch,\n  headers,\n}: ApiClientOptions) {\n  return createClient<paths>({\n    baseUrl,\n    ...(fetch ? { fetch } : {}),\n    headers,\n  })\n}\n`

const index = `export { createApiClient } from './client.js'\nexport type { ApiClientOptions } from './client.js'\nexport type { components, operations, paths } from './generated.js'\n`

async function same(pathname, expected) {
  return (await readFile(pathname, 'utf8').catch(() => null)) === expected
}

async function writeOrCheck(pathname, contents) {
  if (check) {
    if (!(await same(pathname, contents))) {
      throw new Error(`stale generated file: ${path.relative(root, pathname)}`)
    }
    return
  }
  await writeFile(pathname, contents, 'utf8')
}

for (const service of services) {
  const packageDir = path.join(packagesRoot, `${service}-api`)
  const contract = path.join(contractsRoot, service, 'openapi.json')
  const generated = path.join(packageDir, 'src', 'generated.ts')
  const generatedDir = path.dirname(generated)
  await mkdir(generatedDir, { recursive: true })

  if (!existsSync(contract)) {
    throw new Error(
      `missing OpenAPI contract: ${path.relative(root, contract)}`,
    )
  }

  const schema = JSON.parse(await readFile(contract, 'utf8'))
  const generatedContents = `${COMMENT_HEADER}${astToString(
    await openapiTS(schema, {
      alphabetize: true,
      cwd: root,
      transform: binaryAsBlob,
    }),
  )}`
  if (check) {
    if (!(await same(generated, generatedContents))) {
      throw new Error(`stale generated file: ${path.relative(root, generated)}`)
    }
  } else {
    await writeFile(generated, generatedContents, 'utf8')
  }

  await writeOrCheck(path.join(generatedDir, 'client.ts'), client)
  await writeOrCheck(path.join(generatedDir, 'index.ts'), index)
  await writeOrCheck(path.join(packageDir, 'tsconfig.json'), tsconfig)

  const readme = `# @mts241alikhlash/${service}-api

## Purpose

The generated TypeScript client of ${service}-service: types from \`contracts/${service}/openapi.json\` and a typed \`createApiClient\`. Nothing here is written by hand.

## Depends on

- The contract \`contracts/${service}/openapi.json\`, emitted from ${service}-service.
- \`openapi-fetch\`.

## Rules specific to this package

- Generated: never edit \`src/**\`. Change the DTO or decorator in the service, then run \`pnpm run openapi:emit\` and \`pnpm run api:generate\` from the root.
- The package version equals the contract's \`info.version\` and the service version (\`pnpm run version:check\`).

## Gotchas

- \`pnpm run api:check\` fails when a generated file is stale.

## Open work

- None recorded.
`
  await writeOrCheck(path.join(packageDir, 'README.md'), readme)
  console.log(
    `${check ? 'client current' : 'client written'}: @mts241alikhlash/${service}-api`,
  )
}
