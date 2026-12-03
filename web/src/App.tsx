import { useCallback, useEffect, useState } from 'react'
import { ApiError, assignCoach, fetchMembers, type Member } from './api.ts'
import './App.css'

const messageOf = (err: unknown) =>
  err instanceof ApiError ? err.message : 'Something went wrong. Please try again.'

function App() {
  const [members, setMembers] = useState<Member[] | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [assigning, setAssigning] = useState<Set<string>>(new Set())
  const [rowErrors, setRowErrors] = useState<Record<string, string>>({})

  const load = useCallback(async () => {
    setLoading(true)
    setLoadError(null)
    try {
      setMembers(await fetchMembers())
    } catch (err) {
      setLoadError(messageOf(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  async function handleAssign(memberId: string) {
    setAssigning((s) => new Set(s).add(memberId))
    setRowErrors((e) => {
      const next = { ...e }
      delete next[memberId]
      return next
    })
    try {
      await assignCoach(memberId)
    } catch (err) {
      setRowErrors((e) => ({ ...e, [memberId]: messageOf(err) }))
      setAssigning((s) => withoutId(s, memberId))
      return
    }
    try {
      // Reload so the row shows the coach's name, not just its id.
      setMembers(await fetchMembers())
    } catch {
      setRowErrors((e) => ({
        ...e,
        [memberId]: 'Coach assigned, but the list could not be refreshed. Try reloading.',
      }))
    } finally {
      setAssigning((s) => withoutId(s, memberId))
    }
  }

  return (
    <main className="page">
      <header className="page-header">
        <h1>Members</h1>
        <button type="button" className="secondary" onClick={() => void load()} disabled={loading}>
          {loading ? 'Loading…' : 'Refresh'}
        </button>
      </header>

      {loadError && (
        <p className="banner error" role="alert">
          {loadError}
        </p>
      )}

      {loading && members === null && <p className="muted" role="status">Loading members…</p>}

      {members !== null && members.length === 0 && <p className="muted">No members yet.</p>}

      {members !== null && members.length > 0 && (
        <table className="members">
          <thead>
            <tr>
              <th scope="col">Name</th>
              <th scope="col">Email</th>
              <th scope="col">Coach</th>
            </tr>
          </thead>
          <tbody>
            {members.map((m) => {
              const busy = assigning.has(m.id)
              const error = rowErrors[m.id]
              return (
                <tr key={m.id}>
                  <td data-label="Name" className="name">
                    {m.name}
                  </td>
                  <td data-label="Email" className="email">
                    {m.email}
                  </td>
                  <td data-label="Coach">
                    {m.coach_id ? (
                      m.coach_name ?? 'Unknown coach'
                    ) : (
                      <div className="assign">
                        <span className="muted">No coach yet</span>
                        <button type="button" onClick={() => void handleAssign(m.id)} disabled={busy}>
                          {busy ? 'Assigning…' : 'Assign coach'}
                        </button>
                      </div>
                    )}
                    {error && (
                      <p className="row-error" role="alert">
                        {error}
                      </p>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      )}
    </main>
  )
}

function withoutId(set: Set<string>, id: string) {
  const next = new Set(set)
  next.delete(id)
  return next
}

export default App
