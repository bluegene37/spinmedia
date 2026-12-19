// Gene - Nov, 28, 2026: Optional Supabase browser client supporting VITE_ and Vercel Marketplace NEXT_PUBLIC_ env vars
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

export const SPIN_STORAGE_BUCKET = 'spin-media'

const supabaseUrl = (
  import.meta.env.VITE_SUPABASE_URL ||
  import.meta.env.NEXT_PUBLIC_SUPABASE_URL ||
  ''
).trim()

const supabaseAnonKey = (
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  import.meta.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  ''
).trim()

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey)

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storageKey: 'spinmedia-admin-auth',
      },
    })
  : null

/*
// Gene - Dec, 5, 2026: Lightweight REST probe to check if Supabase is awake, paused, or unreachable
export type SupabaseHealthState = 'checking' | 'online' | 'offline' | 'degraded' | 'unconfigured'

export interface SupabaseHealthResult {
  state: Exclude<SupabaseHealthState, 'checking'>
  label: string
  detail: string
  latencyMs?: number
  checkedAt: string
}

export async function checkSupabaseHealth(options?: {
  timeoutMs?: number
  signal?: AbortSignal
}): Promise<SupabaseHealthResult> {
  const checkedAt = new Date().toISOString()

  if (!isSupabaseConfigured) {
    return {
      state: 'unconfigured',
      label: 'Database Not Configured',
      detail: 'Supabase environment variables are missing.',
      checkedAt,
    }
  }

  const controller = new AbortController()
  let timedOut = false
  const timeoutMs = options?.timeoutMs ?? 7000
  const timer = setTimeout(() => {
    timedOut = true
    controller.abort()
  }, timeoutMs)

  const externalSignal = options?.signal
  const onExternalAbort = () => controller.abort()
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort()
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true })
    }
  }

  const endpoint = `${supabaseUrl.replace(/\/+$/, '')}/rest/v1/live_broadcasts?select=id&limit=1`
  const headers: Record<string, string> = {
    apikey: supabaseAnonKey,
    Accept: 'application/json',
  }
  // Skip Bearer header for non-JWT sb_publishable_/sb_secret_ keys
  if (!supabaseAnonKey.startsWith('sb_publishable_') && !supabaseAnonKey.startsWith('sb_secret_')) {
    headers.Authorization = `Bearer ${supabaseAnonKey}`
  }

  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now())
  const startedAt = now()

  try {
    const res = await fetch(endpoint, {
      method: 'GET',
      headers,
      cache: 'no-store',
      signal: controller.signal,
    })
    const latencyMs = Math.max(1, Math.round(now() - startedAt))

    if (res.ok) {
      return {
        state: 'online',
        label: 'Database Online',
        detail: 'Supabase is awake and accessible.',
        latencyMs,
        checkedAt,
      }
    }

    if (res.status === 401 || res.status === 403) {
      return {
        state: 'degraded',
        label: 'Database Reachable (Access Error)',
        detail: `Supabase responded (HTTP ${res.status}), but rejected the public key or permissions.`,
        latencyMs,
        checkedAt,
      }
    }

    if (res.status === 404) {
      return {
        state: 'degraded',
        label: 'Database Reachable (Schema Missing)',
        detail: 'Supabase is awake, but required tables were not found. Run the SQL migration first.',
        latencyMs,
        checkedAt,
      }
    }

    if (res.status === 540 || res.status >= 500) {
      return {
        state: 'offline',
        label: 'Database Offline / Paused',
        detail: `Supabase returned HTTP ${res.status}. Free-tier projects auto-pause after inactivity; restore it in the Supabase Dashboard, then click Re-check.`,
        latencyMs,
        checkedAt,
      }
    }

    return {
      state: 'degraded',
      label: `Database Warning (HTTP ${res.status})`,
      detail: `Supabase responded with status ${res.status}.`,
      latencyMs,
      checkedAt,
    }
  } catch {
    if (timedOut) {
      return {
        state: 'offline',
        label: 'Database Unreachable (Timed Out)',
        detail:
          'Supabase did not respond in time. Free-tier projects auto-pause after inactivity; restore it in the Supabase Dashboard, then click Re-check.',
        checkedAt,
      }
    }

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return {
        state: 'offline',
        label: 'No Internet Connection',
        detail: 'Your browser appears offline. Reconnect and click Re-check.',
        checkedAt,
      }
    }

    return {
      state: 'offline',
      label: 'Database Offline / Paused',
      detail:
        'Cannot reach Supabase right now. Free-tier projects auto-pause after inactivity; resume it in the Supabase Dashboard, then click Re-check.',
      checkedAt,
    }
  } finally {
    clearTimeout(timer)
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onExternalAbort)
    }
  }
}
*/
// Gene - Dec, 19, 2026: Check /api/db-health first so paused 540 responses show clearly, with direct fallback
export type SupabaseHealthState =
  | 'checking'
  | 'online'
  | 'paused'
  | 'offline'
  | 'degraded'
  | 'unconfigured'

export interface SupabaseHealthResult {
  state: Exclude<SupabaseHealthState, 'checking'>
  label: string
  detail: string
  limitNotice?: string
  latencyMs?: number
  checkedAt: string
}

const VALID_HEALTH_STATES = new Set<SupabaseHealthResult['state']>([
  'online',
  'paused',
  'offline',
  'degraded',
  'unconfigured',
])

const PAUSED_LIMIT_NOTICE =
  'The database has reached its limit and needs a paid database plan to keep running. Upgrade or pay for the database plan, then click Re-check.'

const LIMIT_RESTORE_NOTICE =
  'The database has reached its limit and needs a paid database plan to restore access. Upgrade or pay for the database plan, then click Re-check.'

const MAYBE_PAUSED_LIMIT_NOTICE =
  'The database may have reached its limit and need a paid database plan to resume service. Upgrade or pay for the database plan, then click Re-check.'

function isValidHealthResult(data: unknown): data is SupabaseHealthResult {
  if (!data || typeof data !== 'object') return false
  const record = data as Record<string, unknown>
  return (
    typeof record.state === 'string' &&
    VALID_HEALTH_STATES.has(record.state as SupabaseHealthResult['state']) &&
    typeof record.label === 'string' &&
    typeof record.detail === 'string' &&
    typeof record.checkedAt === 'string' &&
    (record.limitNotice === undefined || typeof record.limitNotice === 'string')
  )
}

export async function checkSupabaseHealth(options?: {
  timeoutMs?: number
  signal?: AbortSignal
}): Promise<SupabaseHealthResult> {
  const checkedAt = new Date().toISOString()

  if (!isSupabaseConfigured) {
    return {
      state: 'unconfigured',
      label: 'Database Not Configured',
      detail: 'Supabase environment variables are missing.',
      checkedAt,
    }
  }

  const controller = new AbortController()
  let timedOut = false
  const timeoutMs = options?.timeoutMs ?? 7000
  const timer = setTimeout(() => {
    timedOut = true
    controller.abort()
  }, timeoutMs)

  const externalSignal = options?.signal
  const onExternalAbort = () => controller.abort()
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort()
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true })
    }
  }

  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now())

  try {
    try {
      const apiRes = await fetch('/api/db-health', {
        method: 'GET',
        cache: 'no-store',
        signal: controller.signal,
      })
      const contentType = apiRes.headers.get('content-type') || ''
      if (apiRes.ok && contentType.includes('application/json')) {
        const parsed: unknown = await apiRes.json()
        if (
          isValidHealthResult(parsed) &&
          !(parsed.state === 'unconfigured' && isSupabaseConfigured)
        ) {
          return parsed
        }
      }
    } catch {
      // Fall back to direct probe when /api/db-health is missing or unreachable
    }

    if (controller.signal.aborted) {
      if (timedOut) {
        return {
          state: 'offline',
          label: 'Database Unreachable (Timed Out)',
          detail: 'Supabase did not respond in time. The database may be paused.',
          limitNotice: MAYBE_PAUSED_LIMIT_NOTICE,
          checkedAt,
        }
      }
      return {
        state: 'offline',
        label: 'Database Check Cancelled',
        detail: 'Database check was cancelled.',
        checkedAt,
      }
    }

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return {
        state: 'offline',
        label: 'No Internet Connection',
        detail: 'Your browser appears offline. Reconnect and click Re-check.',
        checkedAt,
      }
    }

    const endpoint = `${supabaseUrl.replace(/\/+$/, '')}/rest/v1/live_broadcasts?select=id&limit=1`
    const headers: Record<string, string> = {
      apikey: supabaseAnonKey,
      Accept: 'application/json',
    }
    // Skip Bearer header for non-JWT sb_publishable_/sb_secret_ keys
    if (!supabaseAnonKey.startsWith('sb_publishable_') && !supabaseAnonKey.startsWith('sb_secret_')) {
      headers.Authorization = `Bearer ${supabaseAnonKey}`
    }

    const startedAt = now()
    try {
      const res = await fetch(endpoint, {
        method: 'GET',
        headers,
        cache: 'no-store',
        signal: controller.signal,
      })
      const latencyMs = Math.max(1, Math.round(now() - startedAt))

      if (res.ok) {
        return {
          state: 'online',
          label: 'Database Online',
          detail: 'Supabase is awake and accessible.',
          latencyMs,
          checkedAt,
        }
      }

      if (res.status === 540) {
        return {
          state: 'paused',
          label: 'Supabase Database Paused',
          detail: 'The Supabase database is currently paused, so admin sign-in is unavailable.',
          limitNotice: PAUSED_LIMIT_NOTICE,
          latencyMs,
          checkedAt,
        }
      }

      if (res.status === 402 || res.status === 429) {
        return {
          state: 'paused',
          label: 'Supabase Database Paused (Limit Reached)',
          detail: 'The Supabase database is paused or restricted because it reached its usage limit.',
          limitNotice: LIMIT_RESTORE_NOTICE,
          latencyMs,
          checkedAt,
        }
      }

      if (res.status === 401 || res.status === 403) {
        return {
          state: 'degraded',
          label: 'Database Reachable (Access Error)',
          detail: `Supabase responded (HTTP ${res.status}), but rejected the public key or permissions.`,
          latencyMs,
          checkedAt,
        }
      }

      if (res.status === 404) {
        return {
          state: 'degraded',
          label: 'Database Reachable (Schema Missing)',
          detail: 'Supabase is awake, but required tables were not found. Run the SQL migration first.',
          latencyMs,
          checkedAt,
        }
      }

      if (res.status >= 500) {
        return {
          state: 'offline',
          label: 'Database Offline / Paused',
          detail: `Supabase returned HTTP ${res.status}. The database may be paused right now.`,
          limitNotice: MAYBE_PAUSED_LIMIT_NOTICE,
          latencyMs,
          checkedAt,
        }
      }

      return {
        state: 'degraded',
        label: `Database Warning (HTTP ${res.status})`,
        detail: `Supabase responded with status ${res.status}.`,
        latencyMs,
        checkedAt,
      }
    } catch {
      if (timedOut) {
        return {
          state: 'offline',
          label: 'Database Unreachable (Timed Out)',
          detail: 'Supabase did not respond in time. The database may be paused.',
          limitNotice: MAYBE_PAUSED_LIMIT_NOTICE,
          checkedAt,
        }
      }

      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        return {
          state: 'offline',
          label: 'No Internet Connection',
          detail: 'Your browser appears offline. Reconnect and click Re-check.',
          checkedAt,
        }
      }

      return {
        state: 'offline',
        label: 'Database Offline / Paused',
        detail: 'Cannot reach Supabase right now. The database is likely paused.',
        limitNotice: MAYBE_PAUSED_LIMIT_NOTICE,
        checkedAt,
      }
    }
  } finally {
    clearTimeout(timer)
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onExternalAbort)
    }
  }
}

// Gene - Dec, 5, 2026: Canonical production domain helpers for Supabase auth redirects
export const CANONICAL_SITE_URL = 'https://spinmedia.tv'

export function getAuthSiteUrl(): string {
  const configured = (
    import.meta.env.VITE_SITE_URL ||
    import.meta.env.NEXT_PUBLIC_SITE_URL ||
    ''
  )
    .trim()
    .replace(/\/+$/, '')

  if (configured) return configured

  if (typeof window !== 'undefined') {
    const origin = window.location.origin.replace(/\/+$/, '')
    if (origin === 'https://spinmedia.tv' || origin === 'https://www.spinmedia.tv') {
      return origin
    }
  }

  return CANONICAL_SITE_URL
}

export function getAuthRedirectUrl(path = '/admin/login'): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  return `${getAuthSiteUrl()}${normalizedPath}`
}
