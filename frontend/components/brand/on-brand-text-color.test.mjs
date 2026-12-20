import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

const here = dirname(fileURLToPath(import.meta.url))

function loadOnBrandTextColor() {
  const sourcePath = join(here, 'brand-workspace.tsx')
  const { outputText } = ts.transpileModule(readFileSync(sourcePath, 'utf8'), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      jsx: ts.JsxEmit.ReactJSX,
      esModuleInterop: true,
    },
    fileName: sourcePath,
  })
  const compiled = { exports: {} }
  const require = createRequire(sourcePath)
  new Function('require', 'module', 'exports', outputText)(require, compiled, compiled.exports)
  return compiled.exports.onBrandTextColor
}

function channel(hex, start) {
  const value = parseInt(hex.slice(start, start + 2), 16) / 255
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
}

function luminance(hex) {
  const c = hex.replace('#', '')
  return 0.2126 * channel(c, 0) + 0.7152 * channel(c, 2) + 0.0722 * channel(c, 4)
}

function contrastRatio(a, b) {
  const [lighter, darker] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (lighter + 0.05) / (darker + 0.05)
}

const onBrandTextColor = loadOnBrandTextColor()

for (const [name, hex] of [
  ['amber', '#CA8A04'],
  ['orange', '#EA580C'],
  ['green', '#16A34A'],
]) {
  test(`${name} on-brand text has at least 4.5:1 contrast`, () => {
    const text = onBrandTextColor(hex)
    const ratio = contrastRatio(hex, text)
    assert.ok(ratio >= 4.5, `${name} ${hex} with ${text} is ${ratio.toFixed(2)}:1`)
  })
}
