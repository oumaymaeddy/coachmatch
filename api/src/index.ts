import { serve } from '@hono/node-server'
import app from './app.js'
import { resolvePort } from './config.js'

const port = resolvePort(process.env.PORT)

serve({ fetch: app.fetch, port }, (info) => {
  console.log(`Server is running on port ${info.port}`)
})
