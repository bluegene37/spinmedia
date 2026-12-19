// Gene - Dec, 19, 2026: Server-side Supabase health probe so paused 540 responses are not hidden by browser CORS
export type DbHealthState = 'online' | 'paused' | 'offline' | 'degraded' | 'unconfigured'

export interface DbHealthResult {
  state: DbHealthState
  label: string
  detail: string
  limitNotice?: string
  latencyMs?: number
  checkedAt: string
}

export interface DbHealthEnvOverrides {
  supabaseUrl?: string
  supabaseAnonKey?: string
}

const PAUSED_LIMIT_NOTICE =
  'The database has reached its limit and needs a paid database plan to keep running. Upgrade or pay for the database plan, then click Re-check.'

const MAYBE_PAUSED_LIMIT_NOTICE =
  'The database may be paused because it reached its limit and needs a paid database plan to resume service. Check your database billing or plan, then click Re-check.'

function jsonResponse(body: unknown, status = 200): Response {
  return Response.json(body, {
    status,
    headers: {
      'Cache-Control': 'no-store',
    },
  })
}

export async function handleDbHealthRequest(
  envOverrides?: DbHealthEnvOverrides,
): Promise<Response> {
  const checkedAt = new Date().toISOString()

  const supabaseUrl = (
    envOverrides?.supabaseUrl ||
    process.env.SUPABASE_URL ||
    process.env.VITE_SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    ''
  ).trim()

  const supabaseAnonKey = (
    envOverrides?.supabaseAnonKey ||
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    ''
  ).trim()

  if (!supabaseUrl || !supabaseAnonKey) {
    const result: DbHealthResult = {
      state: 'unconfigured',
      label: 'Database Not Configured',
      detail: 'Supabase environment variables are missing.',
      checkedAt,
    }
    return jsonResponse(result, 200)
  }

  const controller = new AbortController()
  let timedOut = false
  const timer = setTimeout(() => {
    timedOut = true
    controller.abort()
  }, 5500)

  const endpoint = `${supabaseUrl.replace(/\/+$/, '')}/rest/v1/live_broadcasts?select=id&limit=1`
  const headers: Record<string, string> = {
    apikey: supabaseAnonKey,
    Accept: 'application/json',
  }
  // Skip Bearer header for non-JWT sb_publishable_/sb_secret_ keys
  if (!supabaseAnonKey.startsWith('sb_publishable_') && !supabaseAnonKey.startsWith('sb_secret_')) {
    headers.Authorization = `Bearer ${supabaseAnonKey}`
  }

  const startedAt = performance.now()

  try {
    const res = await fetch(endpoint, {
      method: 'GET',
      headers,
      signal: controller.signal,
    })
    const latencyMs = Math.max(1, Math.round(performance.now() - startedAt))

    if (res.ok) {
      const result: DbHealthResult = {
        state: 'online',
        label: 'Database Online',
        detail: 'Supabase is awake and accessible.',
        latencyMs,
        checkedAt,
      }
      return jsonResponse(result, 200)
    }

    const bodyText = (await res.text().catch(() => '')).trim().slice(0, 500)

    if (res.status === 540 || /project\s+paused|is\s+paused|unpause/i.test(bodyText)) {
      const result: DbHealthResult = {
        state: 'paused',
        label: 'Supabase Database Paused',
        detail: 'The Supabase database is currently paused, so admin sign-in is unavailable.',
        limitNotice: PAUSED_LIMIT_NOTICE,
        latencyMs,
        checkedAt,
      }
      return jsonResponse(result, 200)
    }

    if (
      res.status === 402 ||
      res.status === 429 ||
      /exceeded.*limit|limit\s+exceeded|quota|spend\s+cap|billing|payment\s+required|project\s+restricted/i.test(
        bodyText,
      )
    ) {
      const result: DbHealthResult = {
        state: 'paused',
        label: 'Supabase Database Paused (Limit Reached)',
        detail: 'The Supabase database is paused or restricted because it reached its usage limit.',
        limitNotice: PAUSED_LIMIT_NOTICE,
        latencyMs,
        checkedAt,
      }
      return jsonResponse(result, 200)
    }

    if (res.status === 401 || res.status === 403) {
      const result: DbHealthResult = {
        state: 'degraded',
        label: 'Database Reachable (Access Error)',
        detail: `Supabase responded (HTTP ${res.status}), but rejected the public key or permissions.`,
        latencyMs,
        checkedAt,
      }
      return jsonResponse(result, 200)
    }

    if (res.status === 404) {
      const result: DbHealthResult = {
        state: 'degraded',
        label: 'Database Reachable (Schema Missing)',
        detail: 'Supabase is awake, but required tables were not found. Run the SQL migration first.',
        latencyMs,
        checkedAt,
      }
      return jsonResponse(result, 200)
    }

    if (res.status >= 500) {
      const result: DbHealthResult = {
        state: 'offline',
        label: 'Database Offline / Paused',
        detail: `Supabase returned HTTP ${res.status}. The database may be paused right now.`,
        limitNotice: MAYBE_PAUSED_LIMIT_NOTICE,
        latencyMs,
        checkedAt,
      }
      return jsonResponse(result, 200)
    }

    const result: DbHealthResult = {
      state: 'degraded',
      label: `Database Warning (HTTP ${res.status})`,
      detail: `Supabase responded with status ${res.status}.`,
      latencyMs,
      checkedAt,
    }
    return jsonResponse(result, 200)
  } catch {
    if (timedOut) {
      const result: DbHealthResult = {
        state: 'offline',
        label: 'Database Unreachable (Timed Out)',
        detail: 'Supabase did not respond in time. The database may be paused.',
        limitNotice: MAYBE_PAUSED_LIMIT_NOTICE,
        checkedAt,
      }
      return jsonResponse(result, 200)
    }

    const result: DbHealthResult = {
      state: 'offline',
      label: 'Database Offline / Paused',
      detail: 'Cannot reach the Supabase database right now. It may be paused.',
      limitNotice: MAYBE_PAUSED_LIMIT_NOTICE,
      checkedAt,
    }
    return jsonResponse(result, 200)
  } finally {
    clearTimeout(timer)
  }
}

export async function GET(): Promise<Response> {
  return handleDbHealthRequest()
}
