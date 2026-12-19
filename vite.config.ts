import { fileURLToPath, URL } from 'node:url'
// Gene - Nov, 19, 2026: Added dev-only /api/youtube-feed middleware so local npm run dev mirrors Vercel Function output
// Gene - Nov, 28, 2026: Added dev-only /api/admin-users middleware + loadEnv support for local Supabase user management
import { defineConfig, loadEnv, type Plugin } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import { SPIN_YOUTUBE_CHANNEL_ID, fetchLiveYoutubeRss } from './src/utils/youtubeRss'
import { handleAdminUsersRequest } from './api/admin-users'
// Gene - Dec, 19, 2026: Import db-health handler for local dev parity with Vercel
import { handleDbHealthRequest } from './api/db-health'
import type { MediaItem } from './src/types/spin'

let devFeedCache: { expiresAt: number; payload: string } | null = null

function liveYoutubeDevApiPlugin(): Plugin {
  return {
    name: 'spin-live-youtube-dev-api',
    configureServer(server) {
      server.middlewares.use('/api/youtube-feed', async (req, res, next) => {
        if (req.method !== 'GET') {
          next()
          return
        }
        try {
          const now = Date.now()
          if (devFeedCache && devFeedCache.expiresAt > now) {
            res.statusCode = 200
            res.setHeader('Content-Type', 'application/json')
            res.end(devFeedCache.payload)
            return
          }

          const items: MediaItem[] = await fetchLiveYoutubeRss(SPIN_YOUTUBE_CHANNEL_ID)
          const payload = JSON.stringify({
            source: 'youtube-rss',
            channelId: SPIN_YOUTUBE_CHANNEL_ID,
            syncedAt: new Date().toISOString(),
            items,
          })
          devFeedCache = { expiresAt: now + 300_000, payload }

          res.statusCode = 200
          res.setHeader('Content-Type', 'application/json')
          res.end(payload)
        } catch (err) {
          console.error('[vite-dev /api/youtube-feed] Failed to sync YouTube RSS:', err)
          res.statusCode = 502
          res.setHeader('Content-Type', 'application/json')
          res.end(
            JSON.stringify({
              source: 'youtube-rss',
              channelId: SPIN_YOUTUBE_CHANNEL_ID,
              error: 'YouTube feed temporarily unavailable',
              items: [],
            }),
          )
        }
      })
    },
  }
}

/*
export default defineConfig({
  plugins: [vue(), tailwindcss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
*/
/*
export default defineConfig({
  plugins: [vue(), tailwindcss(), liveYoutubeDevApiPlugin()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
*/
/*
// Gene - Nov, 28, 2026: Support both VITE_ and Vercel Marketplace NEXT_PUBLIC_ public env prefixes
export default defineConfig({
  envPrefix: ['VITE_', 'NEXT_PUBLIC_'],
  plugins: [vue(), tailwindcss(), liveYoutubeDevApiPlugin()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
*/
// Gene - Nov, 28, 2026: Mirror /api/admin-users locally in Vite dev server using loadEnv server-side keys
function adminUsersDevApiPlugin(env: Record<string, string>): Plugin {
  return {
    name: 'spin-admin-users-dev-api',
    configureServer(server) {
      server.middlewares.use('/api/admin-users', async (req, res) => {
        try {
          const method = (req.method || 'GET').toUpperCase()
          const chunks: Buffer[] = []
          if (method !== 'GET' && method !== 'HEAD') {
            for await (const chunk of req) {
              chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk)
            }
          }

          const headers = new Headers()
          for (const [key, value] of Object.entries(req.headers)) {
            if (typeof value === 'string') {
              headers.set(key, value)
            } else if (Array.isArray(value)) {
              headers.set(key, value.join(', '))
            }
          }

          const rawUrl = req.originalUrl || req.url || '/api/admin-users'
          const fullUrl = new URL(rawUrl, 'http://localhost').toString()
          const bodyText = chunks.length > 0 ? Buffer.concat(chunks).toString('utf8') : undefined
          const webRequest = new Request(fullUrl, {
            method,
            headers,
            ...(bodyText !== undefined ? { body: bodyText } : {}),
          })

          const supabaseUrl = (
            env.SUPABASE_URL ||
            env.VITE_SUPABASE_URL ||
            env.NEXT_PUBLIC_SUPABASE_URL ||
            ''
          ).trim()
          const serviceRoleKey = (env.SUPABASE_SERVICE_ROLE_KEY || '').trim()

          /*
          const webResponse = await handleAdminUsersRequest(webRequest, {
            supabaseUrl,
            serviceRoleKey,
          })
          */
          // Gene - Dec, 5, 2026: Pass optional SITE_URL env override into local admin-users handler
          const siteUrl = (
            env.SITE_URL ||
            env.VITE_SITE_URL ||
            env.NEXT_PUBLIC_SITE_URL ||
            ''
          ).trim()
          const webResponse = await handleAdminUsersRequest(webRequest, {
            supabaseUrl,
            serviceRoleKey,
            siteUrl,
          })

          res.statusCode = webResponse.status
          webResponse.headers.forEach((value, key) => {
            res.setHeader(key, value)
          })
          res.end(await webResponse.text())
        } catch (err) {
          console.error('[vite-dev /api/admin-users] Unexpected error:', err)
          res.statusCode = 500
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ error: 'Local dev /api/admin-users middleware failed.' }))
        }
      })
    },
  }
}

/*
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    envPrefix: ['VITE_', 'NEXT_PUBLIC_'],
    plugins: [vue(), tailwindcss(), liveYoutubeDevApiPlugin(), adminUsersDevApiPlugin(env)],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
  }
})
*/
// Gene - Dec, 19, 2026: Mirror /api/db-health locally in Vite dev server using loadEnv public keys
function dbHealthDevApiPlugin(env: Record<string, string>): Plugin {
  return {
    name: 'spin-db-health-dev-api',
    configureServer(server) {
      server.middlewares.use('/api/db-health', async (req, res) => {
        try {
          if ((req.method || 'GET').toUpperCase() !== 'GET') {
            res.statusCode = 405
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify({ error: 'Method not allowed.' }))
            return
          }

          const supabaseUrl = (
            env.SUPABASE_URL ||
            env.VITE_SUPABASE_URL ||
            env.NEXT_PUBLIC_SUPABASE_URL ||
            ''
          ).trim()
          const supabaseAnonKey = (
            env.SUPABASE_PUBLISHABLE_KEY ||
            env.VITE_SUPABASE_PUBLISHABLE_KEY ||
            env.VITE_SUPABASE_ANON_KEY ||
            env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
            env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
            env.SUPABASE_ANON_KEY ||
            ''
          ).trim()

          const webResponse = await handleDbHealthRequest({
            supabaseUrl,
            supabaseAnonKey,
          })

          res.statusCode = webResponse.status
          webResponse.headers.forEach((value, key) => {
            res.setHeader(key, value)
          })
          res.end(await webResponse.text())
        } catch (err) {
          console.error('[vite-dev /api/db-health] Unexpected error:', err)
          res.statusCode = 500
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ error: 'Local dev /api/db-health middleware failed.' }))
        }
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    envPrefix: ['VITE_', 'NEXT_PUBLIC_'],
    plugins: [
      vue(),
      tailwindcss(),
      liveYoutubeDevApiPlugin(),
      adminUsersDevApiPlugin(env),
      dbHealthDevApiPlugin(env),
    ],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
  }
})
