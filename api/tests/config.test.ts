import { describe, it, expect } from 'vitest'
import { resolvePort } from '../src/config.js'

describe('resolvePort', () => {
  it('uses PORT when it is set (Render sets it)', () => {
    expect(resolvePort('10000')).toBe(10000)
  })

  it('falls back to 3000 when PORT is missing or empty', () => {
    expect(resolvePort(undefined)).toBe(3000)
    expect(resolvePort('')).toBe(3000)
  })

  it('ignores surrounding whitespace', () => {
    expect(resolvePort(' 8080 ')).toBe(8080)
  })

  it.each(['abc', '0', '-1', '65536', '80.5', '3000abc'])('rejects invalid PORT %j', (value) => {
    expect(() => resolvePort(value)).toThrow(/Invalid PORT/)
  })
})
