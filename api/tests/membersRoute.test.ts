import { describe, it, expect, vi, beforeEach } from 'vitest'

// Fake Supabase client: records the select() call and returns canned rows.
const db = vi.hoisted(() => ({
  table: '',
  columns: '',
  orderBy: '',
  result: { data: [] as unknown[] | null, error: null as { message: string } | null },
}))

vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({
    from: (table: string) => ({
      select: (columns: string) => {
        db.table = table
        db.columns = columns
        return {
          order: (column: string) => {
            db.orderBy = column
            return Promise.resolve(db.result)
          },
        }
      },
    }),
  }),
}))

const { default: app } = await import('../src/app.js')

describe('GET /members', () => {
  beforeEach(() => {
    db.table = ''
    db.columns = ''
    db.orderBy = ''
  })

  it('joins coaches and returns each member with a flat coach_name', async () => {
    db.result = {
      data: [
        { id: 'm1', name: 'Sara', email: 's@x.com', paid_at: null, coach_id: 'c1', coach: { name: 'Alice' } },
        { id: 'm2', name: 'Omar', email: 'o@x.com', paid_at: null, coach_id: null, coach: null },
      ],
      error: null,
    }

    const res = await app.request('/members')

    expect(res.status).toBe(200)
    expect(db.table).toBe('members')
    expect(db.columns.replace(/\s+/g, '')).toContain('coach:coaches(name)')
    expect(db.orderBy).toBe('name')
    expect(await res.json()).toEqual([
      { id: 'm1', name: 'Sara', email: 's@x.com', paid_at: null, coach_id: 'c1', coach_name: 'Alice' },
      { id: 'm2', name: 'Omar', email: 'o@x.com', paid_at: null, coach_id: null, coach_name: null },
    ])
  })

  it('returns 500 with the error message when the query fails', async () => {
    db.result = { data: null, error: { message: 'boom' } }

    const res = await app.request('/members')

    expect(res.status).toBe(500)
    expect(await res.json()).toEqual({ error: 'boom' })
  })
})
