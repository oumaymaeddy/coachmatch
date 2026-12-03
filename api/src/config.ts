const DEFAULT_PORT = 3000

/**
 * Port to listen on: the PORT environment variable (set by Render and most hosts),
 * or 3000 for local development. Throws on a value that is not a valid TCP port.
 */
export function resolvePort(value: string | undefined): number {
  const raw = value?.trim()
  if (!raw) return DEFAULT_PORT
  const port = Number(raw)
  if (!/^\d+$/.test(raw) || port < 1 || port > 65535) {
    throw new Error(`Invalid PORT "${value}": expected an integer between 1 and 65535`)
  }
  return port
}
