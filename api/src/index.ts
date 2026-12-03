import 'dotenv/config'
import { serve } from '@hono/node-server'
import { Hono } from 'hono'
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SECRET_KEY!
)

const app = new Hono()

app.get('/', (c) => c.text('Hello Hono!'))

app.get('/members', async (c) => {
  const { data, error } = await supabase
    .from('members')
    .select('id, name, email, paid_at, coach_id')

  if (error) return c.json({ error: error.message }, 500)
  return c.json(data)
})

serve({ fetch: app.fetch, port: 3000 }, (info) => {
  console.log(`Server is running on http://localhost:${info.port}`)
})