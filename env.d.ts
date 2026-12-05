/// <reference types="vite/client" />

// Gene - Nov, 28, 2026: Type Supabase Vite and Vercel Marketplace environment variables
interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string
  readonly VITE_SUPABASE_PUBLISHABLE_KEY?: string
  readonly VITE_SUPABASE_ANON_KEY?: string
  readonly NEXT_PUBLIC_SUPABASE_URL?: string
  readonly NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?: string
  readonly NEXT_PUBLIC_SUPABASE_ANON_KEY?: string
  // Gene - Dec, 5, 2026: Optional canonical site URL env vars for auth email redirects
  readonly VITE_SITE_URL?: string
  readonly NEXT_PUBLIC_SITE_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
