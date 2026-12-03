import 'dotenv/config'
import { Hono } from 'hono'
import { createClient } from '@supabase/supabase-js'
import { buildCoachLoads, resolveAssignment } from './assignCoach.js'
import { toMemberView, type MemberRow } from './members.js'

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SECRET_KEY!
)

const unpaidError = (memberId: string) =>
  `Member ${memberId} has not paid yet, so no coach can be assigned`

const app = new Hono()

app.get('/', (c) => c.text('Hello Hono!'))

app.get('/members', async (c) => {
  const { data, error } = await supabase
    .from('members')
    .select('id, name, email, paid_at, coach_id, coach:coaches(name)')
    .order('name')

  if (error) return c.json({ error: error.message }, 500)
  return c.json((data as MemberRow[]).map(toMemberView))
})

app.post('/members/:id/assign-coach', async (c) => {
  const memberId = c.req.param('id')

  const { data: member, error: memberError } = await supabase
    .from('members')
    .select('id, coach_id, paid_at')
    .eq('id', memberId)
    .maybeSingle()
  if (memberError) return c.json({ error: memberError.message }, 500)
  if (!member) return c.json({ error: `Member ${memberId} not found` }, 404)

  if (member.coach_id) {
    return c.json({ member_id: member.id, coach_id: member.coach_id, already_assigned: true })
  }
  if (!member.paid_at) {
    return c.json({ error: unpaidError(member.id) }, 400)
  }

  const [coachesRes, assignedRes] = await Promise.all([
    supabase.from('coaches').select('id, name, max_members'),
    supabase.from('members').select('coach_id').not('coach_id', 'is', null),
  ])
  if (coachesRes.error) return c.json({ error: coachesRes.error.message }, 500)
  if (assignedRes.error) return c.json({ error: assignedRes.error.message }, 500)

  const loads = buildCoachLoads(
    coachesRes.data,
    assignedRes.data.map((m) => m.coach_id)
  )
  const decision = resolveAssignment(member, loads)

  if (decision.kind === 'unpaid') {
    return c.json({ error: unpaidError(member.id) }, 400)
  }
  if (decision.kind === 'no_capacity') {
    return c.json({ error: 'No coach has room for a new member' }, 409)
  }
  if (decision.kind === 'existing') {
    return c.json({ member_id: member.id, coach_id: decision.coachId, already_assigned: true })
  }

  // Only update if the member is still unassigned, so a concurrent request cannot overwrite it.
  const { data: updated, error: updateError } = await supabase
    .from('members')
    .update({ coach_id: decision.coachId })
    .eq('id', member.id)
    .is('coach_id', null)
    .select('id, coach_id')
    .maybeSingle()
  if (updateError) return c.json({ error: updateError.message }, 500)

  if (!updated) {
    // Another request assigned a coach in the meantime: return that assignment.
    const { data: current, error } = await supabase
      .from('members')
      .select('id, coach_id')
      .eq('id', member.id)
      .single()
    if (error) return c.json({ error: error.message }, 500)
    return c.json({ member_id: current.id, coach_id: current.coach_id, already_assigned: true })
  }

  return c.json({ member_id: updated.id, coach_id: updated.coach_id, already_assigned: false }, 201)
})

export default app