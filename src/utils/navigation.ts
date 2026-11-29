// Gene - Nov, 29, 2026: Navigation normalizer, steady-Home invariant enforcement, URL sanitizer, and custom page slug helpers
import type {
  CustomPage,
  CustomPageSection,
  NavMenuItem,
  NavSubItem,
  NavigationConfig,
} from '@/types/spin'
import { sanitizeExternalUrl } from '@/utils/streamUrl'

export const RESERVED_PAGE_SLUGS = new Set(['admin', 'api', 'login', 'page'])

export const BUILTIN_ROUTE_PRESETS: Array<{ label: string; to: string }> = [
  { label: 'Media Hub', to: '/media' },
  { label: 'Gallery', to: '/gallery' },
  { label: 'Key Leaders Directory', to: '/leaders' },
  { label: 'Initiatives & Programs', to: '/initiatives' },
  { label: 'PSEPRI Research Partnership', to: '/initiatives#psepri' },
  { label: 'SPIN Jobs & Careers', to: '/initiatives#spin-jobs' },
  { label: 'Gawad Parangal 2026', to: '/gallery#gawad-parangal' },
  { label: 'About Us', to: '/about' },
  { label: 'News Desk / Contact', to: '/contact' },
]

export const DEFAULT_NAVIGATION_CONFIG: NavigationConfig = {
  maxDesktopVisible: 7,
  items: [
    {
      id: 'home',
      label: 'Front Page',
      to: '/',
      isExternal: false,
      openInNewTab: false,
      isPinnedHome: true,
      isVisible: true,
      showInFooter: true,
      sortOrder: 0,
      children: [],
    },
    {
      id: 'media',
      label: 'Media Hub',
      to: '/media',
      isExternal: false,
      openInNewTab: false,
      isVisible: true,
      showInFooter: true,
      sortOrder: 1,
      children: [],
    },
    {
      id: 'gallery',
      label: 'Gallery',
      to: '/gallery',
      isExternal: false,
      openInNewTab: false,
      isVisible: true,
      showInFooter: true,
      sortOrder: 2,
      children: [],
    },
    {
      id: 'leaders',
      label: 'Key Leaders',
      to: '/leaders',
      isExternal: false,
      openInNewTab: false,
      isVisible: true,
      showInFooter: true,
      sortOrder: 3,
      children: [],
    },
    {
      id: 'initiatives',
      label: 'Initiatives',
      to: '/initiatives',
      isExternal: false,
      openInNewTab: false,
      isVisible: true,
      showInFooter: true,
      sortOrder: 4,
      children: [
        {
          id: 'init-all',
          label: 'All Initiatives & Projects',
          description: 'Overview of SPIN ventures, awards & jobs',
          to: '/initiatives',
          isExternal: false,
          openInNewTab: false,
          isVisible: true,
          sortOrder: 0,
        },
        {
          id: 'init-psepri',
          label: 'PSEPRI Research Partnership',
          description: '2026 Investor Concept & 22-Slide Deck',
          to: '/initiatives#psepri',
          isExternal: false,
          openInNewTab: false,
          isVisible: true,
          sortOrder: 1,
        },
        {
          id: 'init-jobs',
          label: 'SPIN Jobs & Careers',
          description: 'Newsroom, chapter & field survey roles',
          to: '/initiatives#spin-jobs',
          isExternal: false,
          openInNewTab: false,
          isVisible: true,
          sortOrder: 2,
        },
        {
          id: 'init-gawad',
          label: 'Gawad Parangal 2026',
          description: 'Annual Awards Program & Deck',
          to: '/gallery#gawad-parangal',
          isExternal: false,
          openInNewTab: false,
          isVisible: true,
          sortOrder: 3,
        },
      ],
    },
    {
      id: 'about',
      label: 'About Us',
      to: '/about',
      isExternal: false,
      openInNewTab: false,
      isVisible: true,
      showInFooter: true,
      sortOrder: 5,
      children: [],
    },
    {
      id: 'contact',
      label: 'News Desk',
      to: '/contact',
      isExternal: false,
      openInNewTab: false,
      isVisible: true,
      showInFooter: true,
      sortOrder: 6,
      children: [],
    },
  ],
}

/**
 * Determine whether a navigation target is an external HTTP(S) link.
 */
export function isExternalNavTarget(to: string, explicitExternal?: boolean): boolean {
  const trimmed = (to ?? '').trim()
  if (/^https?:\/\//i.test(trimmed)) return true
  if (trimmed.startsWith('/')) return false
  return Boolean(explicitExternal)
}

/**
 * Sanitize an internal route path or external HTTP(S) URL for safe navigation rendering.
 */
export function sanitizeNavTarget(
  rawTo: string,
  explicitExternal?: boolean,
): { to: string; isExternal: boolean } {
  const trimmed = (rawTo ?? '').trim()
  if (!trimmed) {
    return { to: '/', isExternal: false }
  }

  const lower = trimmed.toLowerCase()
  if (/^(javascript|data|vbscript):/i.test(lower)) {
    return { to: '/', isExternal: false }
  }

  if (isExternalNavTarget(trimmed, explicitExternal)) {
    const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
    const safeUrl = sanitizeExternalUrl(candidate)
    if (!safeUrl) {
      return { to: '/', isExternal: false }
    }
    return { to: safeUrl, isExternal: true }
  }

  if (trimmed.startsWith('#')) {
    return { to: `/${trimmed}`, isExternal: false }
  }

  const normalizedPath = trimmed.startsWith('/') ? trimmed : `/${trimmed}`
  return { to: normalizedPath, isExternal: false }
}

function normalizeSubItems(rawChildren: unknown): NavSubItem[] {
  if (!Array.isArray(rawChildren)) return []

  const normalized: NavSubItem[] = []
  rawChildren.forEach((rawChild, index) => {
    if (!rawChild || typeof rawChild !== 'object') return
    const child = rawChild as Partial<NavSubItem>
    const label = typeof child.label === 'string' ? child.label.trim() : ''
    if (!label) return

    const target = sanitizeNavTarget(
      typeof child.to === 'string' ? child.to : '/',
      child.isExternal,
    )
    const id =
      typeof child.id === 'string' && child.id.trim() ? child.id.trim() : `sub-${index + 1}`
    const description =
      typeof child.description === 'string' && child.description.trim()
        ? child.description.trim()
        : undefined

    normalized.push({
      id,
      label,
      ...(description ? { description } : {}),
      to: target.to,
      isExternal: target.isExternal,
      openInNewTab: target.isExternal ? child.openInNewTab !== false : Boolean(child.openInNewTab),
      isVisible: child.isVisible !== false,
      sortOrder: typeof child.sortOrder === 'number' && Number.isFinite(child.sortOrder)
        ? child.sortOrder
        : index,
    })
  })

  return normalized
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((item, idx) => ({ ...item, sortOrder: idx }))
}

/**
 * Normalize navigation config and enforce the steady-Home invariant at position 0.
 */
export function normalizeNavigationConfig(raw?: Partial<NavigationConfig> | null): NavigationConfig {
  const sourceItems = Array.isArray(raw?.items)
    ? raw.items
    : DEFAULT_NAVIGATION_CONFIG.items

  const rawMax = Number(raw?.maxDesktopVisible ?? DEFAULT_NAVIGATION_CONFIG.maxDesktopVisible ?? 7)
  const clampedMax = Number.isFinite(rawMax)
    ? Math.max(5, Math.min(9, Math.round(rawMax)))
    : 7

  const isHomeCandidate = (item: Partial<NavMenuItem>) =>
    item.isPinnedHome === true || item.id === 'home' || item.to?.trim() === '/'

  let existingHome: Partial<NavMenuItem> | undefined
  const otherRawItems: Partial<NavMenuItem>[] = []

  for (const rawItem of sourceItems) {
    if (!rawItem || typeof rawItem !== 'object') continue
    if (!existingHome && isHomeCandidate(rawItem)) {
      existingHome = rawItem
      continue
    }
    if (isHomeCandidate(rawItem)) continue
    otherRawItems.push(rawItem)
  }

  const pinnedHome: NavMenuItem = {
    id: 'home',
    label:
      typeof existingHome?.label === 'string' && existingHome.label.trim()
        ? existingHome.label.trim()
        : 'Front Page',
    to: '/',
    isPinnedHome: true,
    isExternal: false,
    openInNewTab: false,
    isVisible: true,
    showInFooter: true,
    sortOrder: 0,
    children: [],
  }

  const normalizedOthers: NavMenuItem[] = []
  otherRawItems.forEach((rawItem, idx) => {
    const label = typeof rawItem.label === 'string' ? rawItem.label.trim() : ''
    if (!label) return

    const target = sanitizeNavTarget(
      typeof rawItem.to === 'string' ? rawItem.to : '/',
      rawItem.isExternal,
    )
    const id =
      typeof rawItem.id === 'string' && rawItem.id.trim() && rawItem.id.trim() !== 'home'
        ? rawItem.id.trim()
        : `menu-${idx + 1}`

    normalizedOthers.push({
      id,
      label,
      to: target.to,
      isExternal: target.isExternal,
      openInNewTab: target.isExternal
        ? rawItem.openInNewTab !== false
        : Boolean(rawItem.openInNewTab),
      isPinnedHome: false,
      isVisible: rawItem.isVisible !== false,
      showInFooter: rawItem.showInFooter !== false,
      sortOrder:
        typeof rawItem.sortOrder === 'number' && Number.isFinite(rawItem.sortOrder)
          ? rawItem.sortOrder
          : idx + 1,
      children: normalizeSubItems(rawItem.children),
    })
  })

  normalizedOthers.sort((a, b) => a.sortOrder - b.sortOrder)

  const items: NavMenuItem[] = [
    pinnedHome,
    ...normalizedOthers.map((item, idx) => ({
      ...item,
      sortOrder: idx + 1,
    })),
  ]

  return {
    maxDesktopVisible: clampedMax,
    items,
  }
}

/**
 * Convert raw text into a URL-safe custom page slug, returning empty string for reserved paths.
 */
export function slugifyPageSlug(raw: string): string {
  const slug = (raw ?? '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

  if (!slug || RESERVED_PAGE_SLUGS.has(slug)) {
    return ''
  }
  return slug
}

function normalizePageSections(rawSections: unknown): CustomPageSection[] {
  if (!Array.isArray(rawSections)) return []

  const sections: CustomPageSection[] = []
  rawSections.forEach((rawSec, index) => {
    if (!rawSec || typeof rawSec !== 'object') return
    const sec = rawSec as Partial<CustomPageSection>
    const heading = typeof sec.heading === 'string' ? sec.heading.trim() : ''
    const body = typeof sec.body === 'string' ? sec.body.trim() : ''
    const imageUrl =
      typeof sec.imageUrl === 'string' && sec.imageUrl.trim() ? sec.imageUrl.trim() : undefined

    if (!heading && !body && !imageUrl) return

    sections.push({
      id: typeof sec.id === 'string' && sec.id.trim() ? sec.id.trim() : `sec-${index + 1}`,
      heading,
      body,
      ...(imageUrl ? { imageUrl } : {}),
    })
  })

  return sections
}

/**
 * Validate and normalize custom CMS pages, ensuring unique non-reserved slugs.
 */
export function normalizeCustomPages(raw: unknown): CustomPage[] {
  if (!Array.isArray(raw)) return []

  const usedSlugs = new Set<string>()
  const pages: CustomPage[] = []

  raw.forEach((item, index) => {
    if (!item || typeof item !== 'object') return
    const page = item as Partial<CustomPage>
    const title = typeof page.title === 'string' ? page.title.trim() : ''
    const rawSlug = typeof page.slug === 'string' && page.slug.trim() ? page.slug : title
    const baseSlug = slugifyPageSlug(rawSlug)
    if (!baseSlug) return

    let uniqueSlug = baseSlug
    let suffix = 2
    while (usedSlugs.has(uniqueSlug) || RESERVED_PAGE_SLUGS.has(uniqueSlug)) {
      uniqueSlug = `${baseSlug}-${suffix}`
      suffix += 1
    }
    usedSlugs.add(uniqueSlug)

    const ctaUrlRaw = typeof page.ctaUrl === 'string' ? page.ctaUrl.trim() : ''
    const safeCtaUrl = ctaUrlRaw ? sanitizeNavTarget(ctaUrlRaw).to : undefined
    const ctaLabel =
      typeof page.ctaLabel === 'string' && page.ctaLabel.trim() ? page.ctaLabel.trim() : undefined

    pages.push({
      id: typeof page.id === 'string' && page.id.trim() ? page.id.trim() : `page-${index + 1}`,
      slug: uniqueSlug,
      badge: typeof page.badge === 'string' && page.badge.trim() ? page.badge.trim() : undefined,
      title: title || uniqueSlug,
      subtitle: typeof page.subtitle === 'string' ? page.subtitle.trim() : '',
      coverImageUrl:
        typeof page.coverImageUrl === 'string' && page.coverImageUrl.trim()
          ? page.coverImageUrl.trim()
          : undefined,
      body: typeof page.body === 'string' ? page.body.trim() : '',
      embedUrl:
        typeof page.embedUrl === 'string' && page.embedUrl.trim()
          ? page.embedUrl.trim()
          : undefined,
      ...(ctaLabel && safeCtaUrl ? { ctaLabel, ctaUrl: safeCtaUrl } : {}),
      sections: normalizePageSections(page.sections),
      isPublished: page.isPublished !== false,
      updatedAt: typeof page.updatedAt === 'string' ? page.updatedAt : undefined,
    })
  })

  return pages
}
