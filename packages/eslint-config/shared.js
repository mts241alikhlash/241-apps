import comments from '@eslint-community/eslint-plugin-eslint-comments/configs'
import js from '@eslint/js'
import prettier from 'eslint-config-prettier/flat'
import tseslint from 'typescript-eslint'

export const GENERATED = [
  '**/dist/',
  '**/node_modules/',
  '**/coverage/',
  '**/src/generated/',
  'eslint.config.mjs',
]

export const TEST_FILES = [
  '**/*.spec.ts',
  '**/*.e2e-spec.ts',
  'test/**/*.ts',
  'smoke/**/*.ts',
]

export const BOUNDARY_PATTERNS = [
  {
    group: ['**/services/*/src/**', '**/*-service/src/**'],
    message: 'Never import another service; call it over HTTP.',
  },
  {
    group: ['@mts241alikhlash/*/src/**', '@mts241alikhlash/*/dist/**'],
    message: 'Import a workspace package through its exports, not its files.',
  },
]

export const UNUSED_VARS = [
  'error',
  {
    argsIgnorePattern: '^_',
    varsIgnorePattern: '^_',
    caughtErrorsIgnorePattern: '^_',
  },
]

export const TYPESCRIPT = [
  ...tseslint.configs.recommendedTypeChecked,
  ...tseslint.configs.stylisticTypeChecked,
]

export const TYPECHECK_RULES = {
  '@typescript-eslint/prefer-nullish-coalescing': [
    'error',
    { ignorePrimitives: { string: true } },
  ],
  '@typescript-eslint/no-floating-promises': 'error',
  '@typescript-eslint/no-misused-promises': 'error',
  '@typescript-eslint/await-thenable': 'error',
  '@typescript-eslint/no-unsafe-argument': 'error',
  '@typescript-eslint/no-unsafe-assignment': 'error',
  '@typescript-eslint/no-unsafe-call': 'error',
  '@typescript-eslint/no-unsafe-member-access': 'error',
  '@typescript-eslint/no-unsafe-return': 'error',
  '@typescript-eslint/unbound-method': 'error',
  '@typescript-eslint/no-unnecessary-type-assertion': 'error',
  '@typescript-eslint/no-redundant-type-constituents': 'error',
}

export const COMMON_RULES = {
  '@typescript-eslint/no-explicit-any': 'error',
  '@typescript-eslint/no-unused-vars': UNUSED_VARS,
  '@typescript-eslint/no-empty-object-type': 'error',
  '@typescript-eslint/no-namespace': ['error', { allowDeclarations: true }],
  'no-restricted-imports': ['error', { patterns: BOUNDARY_PATTERNS }],
  '@eslint-community/eslint-comments/require-description': 'error',
  '@eslint-community/eslint-comments/no-unlimited-disable': 'error',
  '@eslint-community/eslint-comments/no-restricted-disable': [
    'error',
    '*',
    '!vue/no-v-html',
  ],
  '@typescript-eslint/ban-ts-comment': [
    'error',
    { 'ts-expect-error': true, 'ts-ignore': true, 'ts-nocheck': true },
  ],
}

export const CAST_RESTRICTIONS = [
  {
    selector:
      "TSAsExpression[expression.type='TSAsExpression'][expression.typeAnnotation.type='TSUnknownKeyword']",
    message:
      'Do not force a type through `as unknown as`: fix the type at its source (the contract, the DTO, the client generic). A cast the type system cannot avoid belongs in a typed helper in @mts241alikhlash/ui or web-shared (docs/standards/frontend.md).',
  },
  {
    selector: "TSAsExpression[typeAnnotation.type='TSNeverKeyword']",
    message:
      'Do not cast to never: pass the value with its real type (for multipart bodies: the typed body with bodySerializer: toFormData) (docs/standards/frontend.md).',
  },
]

const PARSER_NAME = '/^(parse|is|has|assert|read|normalize|to)[A-Z]/'

export const UI_RULES = {
  'no-restricted-syntax': [
    'error',
    {
      selector: `:function:not([returnType.typeAnnotation.type='TSTypePredicate']):not(FunctionDeclaration[id.name=${PARSER_NAME}]):not(VariableDeclarator[id.name=${PARSER_NAME}] > ArrowFunctionExpression) > Identifier[name!=/^(err|error|cause|reason)$/][typeAnnotation.typeAnnotation.type='TSUnknownKeyword']`,
      message:
        'Type this parameter with the value it really receives (for a Select: AcceptableValue from @mts241alikhlash/ui/select; for an Input: string | number). unknown is for catch, type guards and parsers (docs/standards/frontend.md).',
    },
    {
      selector:
        "CallExpression[callee.property.name='slice'][arguments.length=2][arguments.1.type='BinaryExpression'][arguments.1.operator='+'][arguments.1.left.name=/^(start|offset|from|begin)$/]:has(> BinaryExpression > :matches(Identifier[name=/^(pageSize|limit)$/], MemberExpression > Identifier.property[name=/^(pageSize|limit)$/]))",
      message:
        'Do not slice a table page in the page component: hand every row to DataTable (it pages and sorts), or let the server page and sort (docs/standards/ui.md, Tables).',
    },
    ...CAST_RESTRICTIONS,
  ],
}

export function frame({ ignores = [], body, overrides = [] }) {
  return [
    { ignores: [...GENERATED, ...ignores] },
    {
      linterOptions: {
        reportUnusedDisableDirectives: 'error',
        reportUnusedInlineConfigs: 'error',
      },
    },
    js.configs.recommended,
    comments.recommended,
    ...body,
    ...overrides,
    prettier,
  ]
}

export const TEST_RULES = {
  '@typescript-eslint/ban-ts-comment': [
    'error',
    {
      'ts-expect-error': 'allow-with-description',
      'ts-ignore': true,
      'ts-nocheck': true,
    },
  ],
  'no-restricted-syntax': 'off',
  '@typescript-eslint/unbound-method': 'off',
  '@typescript-eslint/no-explicit-any': 'off',
  '@typescript-eslint/no-unsafe-argument': 'off',
  '@typescript-eslint/no-unsafe-assignment': 'off',
  '@typescript-eslint/no-unsafe-call': 'off',
  '@typescript-eslint/no-unsafe-member-access': 'off',
  '@typescript-eslint/no-unsafe-return': 'off',
}
