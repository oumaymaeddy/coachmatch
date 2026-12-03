import { describe, it, expect } from 'vitest'
import { toMemberView } from '../src/members.js'

const base = {
  id: 'm1',
  name: 'Sara',
  email: 'sara@example.com',
  paid_at: '2026-11-30T10:00:00Z',
}

describe('toMemberView', () => {
  it('adds the coach name when the member has a coach', () => {
    expect(toMemberView({ ...base, coach_id: 'c1', coach: { name: 'Alice' } })).toEqual({
      ...base,
      coach_id: 'c1',
      coach_name: 'Alice',
    })
  })

  it('uses null as coach name when the member has no coach', () => {
    expect(toMemberView({ ...base, coach_id: null, coach: null })).toEqual({
      ...base,
      coach_id: null,
      coach_name: null,
    })
  })

  it('accepts the joined coach as a one-element array', () => {
    expect(toMemberView({ ...base, coach_id: 'c1', coach: [{ name: 'Alice' }] }).coach_name).toBe(
      'Alice'
    )
  })
})
