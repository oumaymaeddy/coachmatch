export type CoachLoad = {
  id: string
  name: string
  max_members: number
  /** Number of members currently assigned to this coach. */
  assigned: number
}

export type MemberRef = {
  id: string
  coach_id: string | null
  paid_at: string | null
}

export type AssignmentDecision =
  | { kind: 'existing'; coachId: string }
  | { kind: 'assign'; coachId: string }
  | { kind: 'no_capacity' }
  | { kind: 'unpaid' }

/**
 * Pick the coach with the fewest assigned members who still has room.
 * Ties are broken by name, alphabetically. Returns null if every coach is full.
 */
export function pickCoach(coaches: CoachLoad[]): CoachLoad | null {
  let best: CoachLoad | null = null
  for (const c of coaches) {
    if (c.assigned >= c.max_members) continue
    if (
      best === null ||
      c.assigned < best.assigned ||
      (c.assigned === best.assigned && c.name.localeCompare(best.name) < 0)
    ) {
      best = c
    }
  }
  return best
}

/**
 * Decide what to do for a member: keep their coach, refuse if they have not paid,
 * assign one, or report no capacity. An existing assignment is always kept as is.
 */
export function resolveAssignment(member: MemberRef, coaches: CoachLoad[]): AssignmentDecision {
  if (member.coach_id) return { kind: 'existing', coachId: member.coach_id }
  if (!member.paid_at) return { kind: 'unpaid' }
  const coach = pickCoach(coaches)
  return coach ? { kind: 'assign', coachId: coach.id } : { kind: 'no_capacity' }
}

/** Build coach loads from coach rows and the coach_id of every member. */
export function buildCoachLoads(
  coaches: { id: string; name: string; max_members: number }[],
  memberCoachIds: (string | null)[]
): CoachLoad[] {
  const counts = new Map<string, number>()
  for (const id of memberCoachIds) {
    if (id) counts.set(id, (counts.get(id) ?? 0) + 1)
  }
  return coaches.map((c) => ({ ...c, assigned: counts.get(c.id) ?? 0 }))
}
