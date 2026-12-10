import assert from 'node:assert/strict'
import test from 'node:test'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import {
  commentedFiles,
  scanJavaScript,
  scanSource,
  scanText,
} from './check-comments.mjs'

const found = (text) =>
  scanJavaScript(text).map((hit) => text.slice(hit.index, hit.end))

test('scanJavaScript finds a line comment after a template interpolation', () => {
  assert.deepEqual(found('const a = `x${b}y`;\n// hidden\n'), ['// hidden'])
})

test('scanJavaScript finds a comment after a nested interpolation', () => {
  assert.deepEqual(found('const a = `x${ { b: `${c}` } }y`;\n/* hidden */\n'), [
    '/* hidden */',
  ])
})

test('scanJavaScript leaves URLs, slash regexes and slash templates alone', () => {
  assert.deepEqual(found("const u = 'https://example.test/a'\n"), [])
  assert.deepEqual(found('const re = /\\/\\//g\n'), [])
  assert.deepEqual(found('const t = `https://example.test//path`\n'), [])
})

test('scanJavaScript finds a block comment at the top of a file', () => {
  assert.deepEqual(found('/** doc */\nconst a = 1\n'), ['/** doc */'])
})

test('scanSource finds comments in CSS and in every Vue block', () => {
  assert.equal(
    scanSource('a.css', 'a { color: red; } /* hidden */\n').length,
    1,
  )
  assert.equal(
    scanSource(
      'a.vue',
      '<template>\n  <!-- hidden -->\n  <div />\n</template>\n',
    ).length,
    1,
  )
  assert.equal(
    scanSource(
      'a.vue',
      '<script setup lang="ts">\n// hidden\nconst a = 1\n</script>\n',
    ).length,
    1,
  )
  assert.equal(
    scanSource('a.vue', '<style>\n/* hidden */\n</style>\n').length,
    1,
  )
})

test('scanText flags a comment trailing code', () => {
  assert.equal(scanText('a.ts', 'const a = 1 // hidden').length, 1)
})

test('scanText keeps tool directives', () => {
  const ts = [
    '/// <reference types="vite/client" />',
    '// @vitest-environment happy-dom',
    '// @ts-expect-error deletedAt is not in the contract',
    '/* @vite-ignore */ href',
    'const a = 1',
  ].join('\n')
  assert.deepEqual(scanText('a.ts', ts), [])
  const vue = [
    '<template>',
    '  <!-- eslint-disable vue/no-v-html -- sanitized -->',
    '  <div v-html="x" />',
    '</template>',
  ].join('\n')
  assert.deepEqual(scanText('a.vue', vue), [])
})

test('the repository carries no code comments', () => {
  const files = execFileSync('git', ['ls-files'], { encoding: 'utf8' })
    .split('\n')
    .filter(Boolean)
  assert.deepEqual(
    commentedFiles(files, (path) => readFileSync(path, 'utf8')),
    [],
  )
})
