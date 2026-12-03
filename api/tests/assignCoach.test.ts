import { describe, it, expect } from 'vitest'
import { buildCoachLoads, pickCoach, resolveAssignment, type CoachLoad } from '../src/assignCoach.js'

const coach = (id: string, name: string, max_members: number, assigned: number): CoachLoad => ({
  id,
  name,
  max_members,
  assigned,
})

describe('pickCoach', () => {
  it('picks the coach with the fewest assigned members', () => {
    const coaches = [coach('a', 'Alice', 5, 3), coach('b', 'Bob', 5, 1), coach('c', 'Carla', 5, 2)]
    expect(pickCoach(coaches)?.id).toBe('b')
  })

  it('breaks ties by name, alphabetically', () => {
    const coaches = [coach('z', 'Zoe', 5, 1), coach('m', 'Mia', 5, 1), coach('a', 'Adam', 5, 2)]
    expect(pickCoach(coaches)?.id).toBe('m')
  })

  it('skips a coach who is full, even with the fewest members', () => {
    const coaches = [coach('a', 'Alice', 1, 1), coach('b', 'Bob', 5, 3)]
    expect(pickCoach(coaches)?.id).toBe('b')
  })

  it('returns null when all coaches are full', () => {
    const coaches = [coach('a', 'Alice', 2, 2), coach('b', 'Bob', 3, 3)]
    expect(pickCoach(coaches)).toBeNull()
  })

  it('returns null when there are no coaches', () => {
    expect(pickCoach([])).toBeNull()
  })
})

describe('resolveAssignment', () => {
  const PAID = '2026-11-30T10:00:00Z'
  const coaches = [coach('a', 'Alice', 5, 2), coach('b', 'Bob', 5, 0)]

  it('keeps the existing coach when the member is already assigned', () => {
    expect(resolveAssignment({ id: 'm1', coach_id: 'a', paid_at: PAID }, coaches)).toEqual({
      kind: 'existing',
      coachId: 'a',
    })
  })

  it('assigns the best coach when the member has none', () => {
    expect(resolveAssignment({ id: 'm1', coach_id: null, paid_at: PAID }, coaches)).toEqual({
      kind: 'assign',
      coachId: 'b',
    })
  })

  it('reports no capacity when all coaches are full', () => {
    const full = [coach('a', 'Alice', 1, 1)]
    expect(resolveAssignment({ id: 'm1', coach_id: null, paid_at: PAID }, full)).toEqual({ kind: 'no_capacity' })
  })

  it('refuses to assign a coach to a member who has not paid', () => {
    expect(resolveAssignment({ id: 'm1', coach_id: null, paid_at: null }, coaches)).toEqual({
      kind: 'unpaid',
    })
  })
})

describe('buildCoachLoads', () => {
  it('counts assigned members per coach, ignoring unassigned members', () => {
    const loads = buildCoachLoads(
      [
        { id: 'a', name: 'Alice', max_members: 5 },
        { id: 'b', name: 'Bob', max_members: 5 },
      ],
      ['a', null, 'a', 'x']
    )
    expect(loads.map((l) => [l.id, l.assigned])).toEqual([
      ['a', 2],
      ['b', 0],
    ])
  })
})
