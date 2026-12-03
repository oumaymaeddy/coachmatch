type CoachRef = { name: string }

/** A members row as returned by `select('..., coach:coaches(name)')`. */
export type MemberRow = {
  id: string
  name: string
  email: string
  paid_at: string | null
  coach_id: string | null
  // Supabase returns the joined row as an object, but its untyped client may describe it as an array.
  coach: CoachRef | CoachRef[] | null
}

export type MemberView = Omit<MemberRow, 'coach'> & { coach_name: string | null }

/** Flatten the joined coach into a `coach_name` field (null when there is no coach). */
export function toMemberView({ coach, ...member }: MemberRow): MemberView {
  const joined = Array.isArray(coach) ? coach[0] : coach
  return { ...member, coach_name: joined?.name ?? null }
}
