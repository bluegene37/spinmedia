<!-- Gene - Nov, 29, 2026: Admin panel for data-driven navigation menus, submenus, and Custom CMS Pages -->
<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  ListTree,
  Lock,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-vue-next'
import { useSpinData } from '@/composables/useSpinData'
import { saveSiteSection, uploadSpinImage } from '@/services/adminService'
import {
  BUILTIN_ROUTE_PRESETS,
  DEFAULT_NAVIGATION_CONFIG,
  RESERVED_PAGE_SLUGS,
  isExternalNavTarget,
  normalizeCustomPages,
  normalizeNavigationConfig,
  sanitizeNavTarget,
  slugifyPageSlug,
} from '@/utils/navigation'
import type {
  CustomPage,
  CustomPageSection,
  NavMenuItem,
  NavSubItem,
  NavigationConfig,
} from '@/types/spin'

type ManagerTab = 'menus' | 'pages'

const { navigation, customPages, shows, reloadSpinData } = useSpinData()

const activeTab = ref<ManagerTab>('menus')
const saving = ref(false)
const uploading = ref(false)
const statusMessage = ref<{ type: 'ok' | 'err'; text: string } | null>(null)
const confirmResetNav = ref(false)
const confirmDeletePageId = ref<string | null>(null)

// Navigation draft state
const navForm = reactive<NavigationConfig>({
  maxDesktopVisible: 7,
  items: [],
})

function cloneNavConfig(source: NavigationConfig): NavigationConfig {
  const normalized = normalizeNavigationConfig(source)
  return {
    maxDesktopVisible: normalized.maxDesktopVisible ?? 7,
    items: normalized.items.map((item) => ({
      ...item,
      children: item.children.map((sub) => ({ ...sub })),
    })),
  }
}

watch(
  navigation,
  (val) => {
    const cloned = cloneNavConfig(val)
    navForm.maxDesktopVisible = cloned.maxDesktopVisible
    navForm.items = cloned.items
  },
  { immediate: true },
)

// Custom pages state
const pagesList = ref<CustomPage[]>([])
const showPageForm = ref(false)
const slugManuallyEdited = ref(false)
const pageForm = reactive<CustomPage>({
  id: '',
  slug: '',
  badge: '',
  title: '',
  subtitle: '',
  coverImageUrl: '',
  body: '',
  embedUrl: '',
  ctaLabel: '',
  ctaUrl: '',
  sections: [],
  isPublished: true,
})

watch(
  customPages,
  (val) => {
    pagesList.value = val.map((page) => ({
      ...page,
      sections: page.sections.map((sec) => ({ ...sec })),
    }))
  },
  { immediate: true },
)

watch(
  () => pageForm.title,
  (newTitle) => {
    if (!showPageForm.value || slugManuallyEdited.value || pageForm.id) return
    pageForm.slug = slugifyPageSlug(newTitle)
  },
)

// Live preview helpers
const previewVisibleItems = computed(() =>
  navForm.items
    .filter((item) => item.isPinnedHome || item.isVisible)
    .map((item) => ({
      ...item,
      visibleChildCount: item.isPinnedHome
        ? 0
        : item.children.filter((sub) => sub.isVisible).length,
    })),
)

const previewMaxVisible = computed(() =>
  Math.max(5, Math.min(9, Number(navForm.maxDesktopVisible ?? 7))),
)

const previewPrimaryItems = computed(() => {
  const items = previewVisibleItems.value
  if (items.length <= previewMaxVisible.value) return items
  return items.slice(0, previewMaxVisible.value - 1)
})

const previewOverflowCount = computed(() => {
  const items = previewVisibleItems.value
  if (items.length <= previewMaxVisible.value) return 0
  return items.length - (previewMaxVisible.value - 1)
})

// Target preset picker options
const showRoutePresets = computed(() =>
  shows.value
    .filter((s) => s.slug !== 'breaking-news')
    .map((s) => ({ label: `Show: ${s.title}`, to: `/media?show=${s.slug}` })),
)

const customPagePresets = computed(() =>
  pagesList.value.map((p) => ({
    label: `Page: ${p.title}${p.isPublished ? '' : ' (Draft)'}`,
    to: `/page/${p.slug}`,
  })),
)

const allPresetValues = computed(() => {
  const set = new Set<string>()
  for (const p of BUILTIN_ROUTE_PRESETS) set.add(p.to)
  for (const p of showRoutePresets.value) set.add(p.to)
  for (const p of customPagePresets.value) set.add(p.to)
  return set
})

function matchingPresetValue(to: string): string {
  const trimmed = (to ?? '').trim()
  return allPresetValues.value.has(trimmed) ? trimmed : ''
}

function applyTargetPreset(target: { to: string; isExternal?: boolean; openInNewTab?: boolean }, value: string) {
  if (!value) return
  target.to = value
  target.isExternal = false
  target.openInNewTab = false
}

// Menu CRUD & reordering (Home stays locked at index 0)
function addTopLevelMenu() {
  const nextItem: NavMenuItem = {
    id: `menu-${Date.now()}`,
    label: 'New Menu',
    to: '/media',
    isExternal: false,
    openInNewTab: false,
    isPinnedHome: false,
    isVisible: true,
    showInFooter: true,
    sortOrder: navForm.items.length,
    children: [],
  }
  navForm.items.push(nextItem)
}

function removeTopLevelMenu(index: number) {
  const item = navForm.items[index]
  if (!item || item.isPinnedHome || index === 0) return
  navForm.items.splice(index, 1)
}

function moveTopLevelMenu(index: number, delta: -1 | 1) {
  if (index <= 0) return
  const targetIndex = index + delta
  if (targetIndex < 1 || targetIndex >= navForm.items.length) return
  const [moved] = navForm.items.splice(index, 1)
  if (!moved) return
  navForm.items.splice(targetIndex, 0, moved)
}

function addSubMenu(parentIndex: number) {
  const parent = navForm.items[parentIndex]
  if (!parent || parent.isPinnedHome) return
  const sub: NavSubItem = {
    id: `sub-${Date.now()}-${parent.children.length + 1}`,
    label: 'New Submenu',
    description: '',
    to: parent.to || '/initiatives',
    isExternal: parent.isExternal,
    openInNewTab: parent.openInNewTab,
    isVisible: true,
    sortOrder: parent.children.length,
  }
  parent.children.push(sub)
}

function removeSubMenu(parentIndex: number, subIndex: number) {
  const parent = navForm.items[parentIndex]
  if (!parent) return
  parent.children.splice(subIndex, 1)
}

function moveSubMenu(parentIndex: number, subIndex: number, delta: -1 | 1) {
  const parent = navForm.items[parentIndex]
  if (!parent) return
  const targetIndex = subIndex + delta
  if (targetIndex < 0 || targetIndex >= parent.children.length) return
  const [moved] = parent.children.splice(subIndex, 1)
  if (!moved) return
  parent.children.splice(targetIndex, 0, moved)
}

function validateNavTarget(rawTo: string): string | null {
  const trimmed = (rawTo ?? '').trim()
  if (!trimmed) return 'Destination path or URL is required.'
  if (/^(javascript|data|vbscript):/i.test(trimmed)) {
    return 'Unsafe URL protocol is not allowed.'
  }
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      new URL(trimmed)
    } catch {
      return `Invalid external URL "${trimmed}".`
    }
  }
  return null
}

function handleResetDefaults() {
  const defaults = cloneNavConfig(DEFAULT_NAVIGATION_CONFIG)
  navForm.maxDesktopVisible = defaults.maxDesktopVisible
  navForm.items = defaults.items
  confirmResetNav.value = false
  statusMessage.value = {
    type: 'ok',
    text: 'Draft reset to default SPIN Media menus. Click Save Navigation to publish.',
  }
}

async function handleSaveNavigation() {
  statusMessage.value = null

  for (let i = 0; i < navForm.items.length; i += 1) {
    const item = navForm.items[i]
    if (!item) continue
    if (!item.label.trim()) {
      statusMessage.value = { type: 'err', text: `Menu #${i + 1} needs a label.` }
      return
    }
    if (!item.isPinnedHome) {
      const targetErr = validateNavTarget(item.to)
      if (targetErr) {
        statusMessage.value = { type: 'err', text: `Menu "${item.label}": ${targetErr}` }
        return
      }
      for (let j = 0; j < item.children.length; j += 1) {
        const sub = item.children[j]
        if (!sub) continue
        if (!sub.label.trim()) {
          statusMessage.value = {
            type: 'err',
            text: `Submenu #${j + 1} under "${item.label}" needs a label.`,
          }
          return
        }
        const subErr = validateNavTarget(sub.to)
        if (subErr) {
          statusMessage.value = {
            type: 'err',
            text: `Submenu "${sub.label}" under "${item.label}": ${subErr}`,
          }
          return
        }
      }
    }
  }

  saving.value = true
  try {
    const normalized = normalizeNavigationConfig({
      maxDesktopVisible: navForm.maxDesktopVisible,
      items: navForm.items.map((item, idx) => {
        if (item.isPinnedHome || idx === 0) {
          return {
            ...item,
            id: 'home',
            to: '/',
            isPinnedHome: true,
            isExternal: false,
            openInNewTab: false,
            isVisible: true,
            showInFooter: true,
            sortOrder: 0,
            children: [],
          }
        }
        const target = sanitizeNavTarget(item.to, isExternalNavTarget(item.to, item.isExternal))
        return {
          ...item,
          to: target.to,
          isExternal: target.isExternal,
          openInNewTab: target.isExternal ? item.openInNewTab !== false : Boolean(item.openInNewTab),
          isPinnedHome: false,
          sortOrder: idx,
          children: item.children.map((sub, subIdx) => {
            const subTarget = sanitizeNavTarget(sub.to, isExternalNavTarget(sub.to, sub.isExternal))
            return {
              ...sub,
              to: subTarget.to,
              isExternal: subTarget.isExternal,
              openInNewTab: subTarget.isExternal
                ? sub.openInNewTab !== false
                : Boolean(sub.openInNewTab),
              sortOrder: subIdx,
            }
          }),
        }
      }),
    })

    await saveSiteSection('navigation', normalized)
    await reloadSpinData()
    statusMessage.value = {
      type: 'ok',
      text: 'Navigation menus saved and published across navbar and footer.',
    }
  } catch (err) {
    statusMessage.value = {
      type: 'err',
      text: err instanceof Error ? err.message : 'Unable to save navigation configuration.',
    }
  } finally {
    saving.value = false
  }
}

// Custom pages CRUD
function openNewPage() {
  slugManuallyEdited.value = false
  Object.assign(pageForm, {
    id: '',
    slug: '',
    badge: 'Special Feature',
    title: '',
    subtitle: '',
    coverImageUrl: '',
    body: '',
    embedUrl: '',
    ctaLabel: '',
    ctaUrl: '',
    sections: [],
    isPublished: true,
  })
  showPageForm.value = true
}

function editPage(page: CustomPage) {
  slugManuallyEdited.value = true
  Object.assign(pageForm, {
    ...page,
    badge: page.badge ?? '',
    coverImageUrl: page.coverImageUrl ?? '',
    embedUrl: page.embedUrl ?? '',
    ctaLabel: page.ctaLabel ?? '',
    ctaUrl: page.ctaUrl ?? '',
    sections: page.sections.map((sec) => ({ ...sec })),
  })
  showPageForm.value = true
}

function addPageSection() {
  const sec: CustomPageSection = {
    id: `sec-${Date.now()}-${pageForm.sections.length + 1}`,
    heading: '',
    body: '',
    imageUrl: '',
  }
  pageForm.sections.push(sec)
}

function removePageSection(index: number) {
  pageForm.sections.splice(index, 1)
}

function movePageSection(index: number, delta: -1 | 1) {
  const targetIndex = index + delta
  if (targetIndex < 0 || targetIndex >= pageForm.sections.length) return
  const [moved] = pageForm.sections.splice(index, 1)
  if (!moved) return
  pageForm.sections.splice(targetIndex, 0, moved)
}

async function handleCoverUpload(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  uploading.value = true
  statusMessage.value = null
  try {
    pageForm.coverImageUrl = await uploadSpinImage(file, 'pages')
    statusMessage.value = { type: 'ok', text: 'Cover image uploaded.' }
  } catch (err) {
    statusMessage.value = { type: 'err', text: err instanceof Error ? err.message : 'Upload failed.' }
  } finally {
    uploading.value = false
    input.value = ''
  }
}

async function handleSectionImageUpload(sectionIndex: number, event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  const section = pageForm.sections[sectionIndex]
  if (!file || !section) return
  uploading.value = true
  statusMessage.value = null
  try {
    section.imageUrl = await uploadSpinImage(file, 'pages')
    statusMessage.value = { type: 'ok', text: 'Section image uploaded.' }
  } catch (err) {
    statusMessage.value = { type: 'err', text: err instanceof Error ? err.message : 'Upload failed.' }
  } finally {
    uploading.value = false
    input.value = ''
  }
}

async function saveCustomPage() {
  statusMessage.value = null
  const title = pageForm.title.trim()
  if (!title) {
    statusMessage.value = { type: 'err', text: 'Page title is required.' }
    return
  }

  const rawSlugInput = (pageForm.slug || title).toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
  if (!rawSlugInput) {
    statusMessage.value = { type: 'err', text: 'Enter a valid URL slug (letters, numbers, hyphens).' }
    return
  }
  if (RESERVED_PAGE_SLUGS.has(rawSlugInput)) {
    statusMessage.value = {
      type: 'err',
      text: `Slug "${rawSlugInput}" is reserved. Choose another slug.`,
    }
    return
  }

  const duplicate = pagesList.value.some(
    (p) => p.slug === rawSlugInput && p.id !== pageForm.id,
  )
  if (duplicate) {
    statusMessage.value = {
      type: 'err',
      text: `Another page already uses "/page/${rawSlugInput}".`,
    }
    return
  }

  if (pageForm.ctaUrl?.trim()) {
    const ctaErr = validateNavTarget(pageForm.ctaUrl)
    if (ctaErr) {
      statusMessage.value = { type: 'err', text: `CTA URL: ${ctaErr}` }
      return
    }
  }

  saving.value = true
  try {
    const updatedItem: CustomPage = {
      id: pageForm.id.trim() || `page-${Date.now()}`,
      slug: rawSlugInput,
      badge: pageForm.badge?.trim() || undefined,
      title,
      subtitle: pageForm.subtitle.trim(),
      coverImageUrl: pageForm.coverImageUrl?.trim() || undefined,
      body: pageForm.body.trim(),
      embedUrl: pageForm.embedUrl?.trim() || undefined,
      ctaLabel: pageForm.ctaLabel?.trim() || undefined,
      ctaUrl: pageForm.ctaUrl?.trim() ? sanitizeNavTarget(pageForm.ctaUrl).to : undefined,
      sections: pageForm.sections
        .map((s) => ({
          id: s.id || `sec-${Date.now()}`,
          heading: s.heading.trim(),
          body: s.body.trim(),
          imageUrl: s.imageUrl?.trim() || undefined,
        }))
        .filter((s) => s.heading || s.body || s.imageUrl),
      isPublished: pageForm.isPublished,
      updatedAt: new Date().toISOString(),
    }

    const nextPagesRaw = pageForm.id
      ? pagesList.value.map((p) => (p.id === pageForm.id ? updatedItem : p))
      : [...pagesList.value, updatedItem]

    const normalizedPages = normalizeCustomPages(nextPagesRaw)
    await saveSiteSection('custom_pages', normalizedPages)
    await reloadSpinData()
    showPageForm.value = false
    statusMessage.value = {
      type: 'ok',
      text: `Custom page "/page/${updatedItem.slug}" saved.`,
    }
  } catch (err) {
    statusMessage.value = {
      type: 'err',
      text: err instanceof Error ? err.message : 'Unable to save custom page.',
    }
  } finally {
    saving.value = false
  }
}

async function deleteCustomPage(pageId: string) {
  statusMessage.value = null
  saving.value = true
  try {
    const nextPages = normalizeCustomPages(pagesList.value.filter((p) => p.id !== pageId))
    await saveSiteSection('custom_pages', nextPages)
    await reloadSpinData()
    confirmDeletePageId.value = null
    statusMessage.value = { type: 'ok', text: 'Custom page deleted.' }
  } catch (err) {
    statusMessage.value = {
      type: 'err',
      text: err instanceof Error ? err.message : 'Unable to delete custom page.',
    }
  } finally {
    saving.value = false
  }
}

function addPageToMenu(page: CustomPage) {
  const targetPath = `/page/${page.slug}`
  const alreadyExists = navForm.items.some((item) => item.to.trim() === targetPath)
  if (alreadyExists) {
    activeTab.value = 'menus'
    statusMessage.value = {
      type: 'ok',
      text: `A top-level menu item for "${targetPath}" is already in your menu list.`,
    }
    return
  }

  navForm.items.push({
    id: `menu-page-${page.slug}-${Date.now()}`,
    label: page.title,
    to: targetPath,
    isExternal: false,
    openInNewTab: false,
    isPinnedHome: false,
    isVisible: true,
    showInFooter: true,
    sortOrder: navForm.items.length,
    children: [],
  })
  activeTab.value = 'menus'
  statusMessage.value = {
    type: 'ok',
    text: `Added "${page.title}" (${targetPath}) to draft menus. Click Save Navigation to publish.`,
  }
}
</script>

<template>
  <div class="space-y-6">
    <!-- Header -->
    <div class="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 class="font-display text-2xl font-extrabold tracking-tight">Menus &amp; Custom Pages</h1>
        <p class="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Customize top-level menus and dropdown submenus while keeping Home pinned, or publish
          custom pages at <code class="font-mono text-xs">/page/&lt;slug&gt;</code>.
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <template v-if="activeTab === 'menus'">
          <template v-if="!confirmResetNav">
            <button
              type="button"
              class="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-white/15 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-white/10"
              @click="confirmResetNav = true"
            >
              <RotateCcw class="h-3.5 w-3.5" />
              Reset Defaults
            </button>
          </template>
          <template v-else>
            <button
              type="button"
              class="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-amber-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-amber-700"
              @click="handleResetDefaults"
            >
              Confirm Reset
            </button>
            <button
              type="button"
              class="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold dark:border-white/15 dark:bg-slate-900"
              @click="confirmResetNav = false"
            >
              Cancel
            </button>
          </template>

          <button
            type="button"
            :disabled="saving"
            class="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-crimson px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-crimson-dark disabled:opacity-50"
            @click="handleSaveNavigation"
          >
            <Save class="h-3.5 w-3.5" />
            {{ saving ? 'Saving...' : 'Save Navigation' }}
          </button>
        </template>

        <button
          v-else
          type="button"
          class="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-crimson px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-crimson-dark"
          @click="openNewPage"
        >
          <Plus class="h-3.5 w-3.5" />
          New Custom Page
        </button>
      </div>
    </div>

    <!-- Tab Switcher -->
    <div class="inline-flex rounded-2xl border border-slate-200 bg-white p-1 shadow-xs dark:border-white/10 dark:bg-slate-900">
      <button
        type="button"
        class="inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition"
        :class="
          activeTab === 'menus'
            ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950'
            : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
        "
        @click="activeTab = 'menus'"
      >
        <ListTree class="h-3.5 w-3.5" />
        Navigation Menus ({{ navForm.items.length }})
      </button>
      <button
        type="button"
        class="inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition"
        :class="
          activeTab === 'pages'
            ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950'
            : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
        "
        @click="activeTab = 'pages'"
      >
        <FileText class="h-3.5 w-3.5" />
        Custom Pages ({{ pagesList.length }})
      </button>
    </div>

    <!-- Status Banner -->
    <div
      v-if="statusMessage"
      class="flex items-center justify-between gap-2.5 rounded-2xl border p-3.5 text-xs font-semibold"
      :class="
        statusMessage.type === 'ok'
          ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200'
          : 'border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300'
      "
    >
      <div class="flex items-center gap-2.5">
        <CheckCircle2 v-if="statusMessage.type === 'ok'" class="h-4 w-4 shrink-0" />
        <span>{{ statusMessage.text }}</span>
      </div>
      <button type="button" class="cursor-pointer opacity-70 hover:opacity-100" @click="statusMessage = null">
        <X class="h-4 w-4" />
      </button>
    </div>

    <!-- TAB 1: NAVIGATION MENUS -->
    <template v-if="activeTab === 'menus'">
      <!-- Desktop Limit + Live Preview -->
      <section
        class="space-y-4 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-slate-900"
      >
        <div class="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 class="font-display text-sm font-bold">Live Navbar Preview</h2>
            <p class="text-xs text-slate-500 dark:text-slate-400">
              Top-level items beyond the desktop limit automatically group into a “More ▾” menu.
            </p>
          </div>

          <div class="flex items-center gap-2">
            <label for="desktop-limit" class="text-xs font-bold uppercase text-slate-600 dark:text-slate-300">
              Desktop Visible Limit
            </label>
            <select
              id="desktop-limit"
              v-model.number="navForm.maxDesktopVisible"
              class="rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-bold dark:border-white/15 dark:bg-slate-950"
            >
              <option :value="5">5 items</option>
              <option :value="6">6 items</option>
              <option :value="7">7 items (Default)</option>
              <option :value="8">8 items</option>
            </select>
          </div>
        </div>

        <div
          class="flex flex-wrap items-center gap-1.5 rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-white/10 dark:bg-slate-950"
        >
          <span
            v-for="item in previewPrimaryItems"
            :key="item.id"
            class="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold"
            :class="
              item.isPinnedHome
                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950'
                : 'bg-white text-slate-700 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-200 dark:ring-white/10'
            "
          >
            <Lock v-if="item.isPinnedHome" class="h-3 w-3 opacity-80" />
            <span>{{ item.label || 'Untitled' }}</span>
            <span v-if="item.visibleChildCount > 0" class="text-[10px] opacity-75">
              &#9662; ({{ item.visibleChildCount }})
            </span>
          </span>

          <span
            v-if="previewOverflowCount > 0"
            class="inline-flex items-center gap-1 rounded-full bg-crimson/10 px-3 py-1 text-xs font-bold text-crimson dark:bg-crimson-bright/20 dark:text-crimson-bright"
          >
            More &#9662; (+{{ previewOverflowCount }})
          </span>
        </div>
      </section>

      <!-- Menu Cards -->
      <div class="space-y-4">
        <section
          v-for="(item, idx) in navForm.items"
          :key="item.id"
          class="space-y-4 rounded-3xl border bg-white p-5 shadow-sm dark:bg-slate-900"
          :class="
            item.isPinnedHome
              ? 'border-crimson/35 ring-1 ring-crimson/15 dark:border-crimson-bright/30'
              : 'border-slate-200/80 dark:border-white/10'
          "
        >
          <!-- Item Header -->
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div class="flex items-center gap-2.5">
              <span
                class="inline-flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold tabular-nums"
                :class="
                  item.isPinnedHome
                    ? 'bg-crimson text-white'
                    : 'bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-slate-200'
                "
              >
                {{ idx + 1 }}
              </span>
              <span class="font-display text-sm font-bold">
                {{ item.label || 'Untitled Menu' }}
              </span>
              <span
                v-if="item.isPinnedHome"
                class="inline-flex items-center gap-1 rounded-full bg-crimson/10 px-2.5 py-0.5 text-[11px] font-bold text-crimson dark:bg-crimson-bright/20 dark:text-crimson-bright"
              >
                <Lock class="h-3 w-3" />
                Steady Home &middot; Locked
              </span>
              <span
                v-else-if="!item.isVisible"
                class="rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-600 uppercase dark:bg-white/10 dark:text-slate-400"
              >
                Hidden
              </span>
            </div>

            <div v-if="!item.isPinnedHome" class="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                :disabled="idx <= 1"
                class="inline-flex cursor-pointer items-center justify-center rounded-lg border border-slate-200 p-1.5 text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-35 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/10"
                title="Move Up"
                @click="moveTopLevelMenu(idx, -1)"
              >
                <ArrowUp class="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                :disabled="idx === navForm.items.length - 1"
                class="inline-flex cursor-pointer items-center justify-center rounded-lg border border-slate-200 p-1.5 text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-35 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/10"
                title="Move Down"
                @click="moveTopLevelMenu(idx, 1)"
              >
                <ArrowDown class="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                class="inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-bold transition"
                :class="
                  item.isVisible
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                    : 'border-slate-300 bg-slate-100 text-slate-500 dark:border-white/15 dark:bg-slate-800 dark:text-slate-400'
                "
                @click="item.isVisible = !item.isVisible"
              >
                <Eye v-if="item.isVisible" class="h-3 w-3" />
                <EyeOff v-else class="h-3 w-3" />
                {{ item.isVisible ? 'Visible' : 'Hidden' }}
              </button>

              <label
                class="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:border-white/10 dark:text-slate-300"
              >
                <input
                  type="checkbox"
                  :checked="item.showInFooter !== false"
                  class="rounded accent-crimson"
                  @change="item.showInFooter = ($event.target as HTMLInputElement).checked"
                />
                Footer
              </label>

              <button
                type="button"
                class="inline-flex cursor-pointer items-center justify-center rounded-lg p-1.5 text-slate-400 transition hover:bg-red-500/10 hover:text-red-600"
                title="Delete menu item"
                @click="removeTopLevelMenu(idx)"
              >
                <Trash2 class="h-4 w-4" />
              </button>
            </div>
          </div>

          <!-- Item Fields -->
          <div class="grid gap-3 sm:grid-cols-12">
            <div class="sm:col-span-4">
              <label class="mb-1 block text-[11px] font-bold uppercase">Label</label>
              <input
                v-model="item.label"
                type="text"
                placeholder="Menu label"
                class="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-medium dark:border-white/15 dark:bg-slate-950"
              />
            </div>

            <template v-if="item.isPinnedHome">
              <div class="sm:col-span-8">
                <label class="mb-1 block text-[11px] font-bold uppercase">Destination Path</label>
                <input
                  value="/"
                  type="text"
                  readonly
                  disabled
                  class="w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-100 px-3 py-2 font-mono text-xs text-slate-500 dark:border-white/10 dark:bg-slate-950/60 dark:text-slate-400"
                />
                <p class="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  Home stays pinned at position 1 on `/` so visitors always have a steady Front Page anchor.
                </p>
              </div>
            </template>

            <template v-else>
              <div class="sm:col-span-4">
                <label class="mb-1 block text-[11px] font-bold uppercase">Target Quick-Picker</label>
                <select
                  :value="matchingPresetValue(item.to)"
                  class="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs dark:border-white/15 dark:bg-slate-950"
                  @change="applyTargetPreset(item, ($event.target as HTMLSelectElement).value)"
                >
                  <option value="">Custom / External URL</option>
                  <optgroup label="Built-in Pages">
                    <option
                      v-for="preset in BUILTIN_ROUTE_PRESETS"
                      :key="preset.to"
                      :value="preset.to"
                    >
                      {{ preset.label }} ({{ preset.to }})
                    </option>
                  </optgroup>
                  <optgroup v-if="showRoutePresets.length > 0" label="Weekly Shows">
                    <option
                      v-for="preset in showRoutePresets"
                      :key="preset.to"
                      :value="preset.to"
                    >
                      {{ preset.label }}
                    </option>
                  </optgroup>
                  <optgroup v-if="customPagePresets.length > 0" label="Custom Pages">
                    <option
                      v-for="preset in customPagePresets"
                      :key="preset.to"
                      :value="preset.to"
                    >
                      {{ preset.label }}
                    </option>
                  </optgroup>
                </select>
              </div>

              <div class="sm:col-span-4">
                <label class="mb-1 block text-[11px] font-bold uppercase">Path or External URL</label>
                <input
                  v-model="item.to"
                  type="text"
                  placeholder="/about or https://..."
                  class="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-xs dark:border-white/15 dark:bg-slate-950"
                />
                <label
                  v-if="isExternalNavTarget(item.to, item.isExternal)"
                  class="mt-1.5 inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300"
                >
                  <input
                    type="checkbox"
                    :checked="item.openInNewTab !== false"
                    class="rounded accent-crimson"
                    @change="item.openInNewTab = ($event.target as HTMLInputElement).checked"
                  />
                  Open external link in new tab
                </label>
              </div>
            </template>
          </div>

          <!-- Submenus Section (non-Home items only) -->
          <div
            v-if="!item.isPinnedHome"
            class="space-y-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-white/10 dark:bg-slate-950/60"
          >
            <div class="flex flex-wrap items-center justify-between gap-2">
              <p class="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                Submenu Items ({{ item.children.length }})
              </p>
              <button
                type="button"
                class="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-slate-900 px-3 py-1.5 text-[11px] font-bold text-white transition hover:bg-crimson dark:bg-white dark:text-slate-950 dark:hover:bg-crimson-bright dark:hover:text-white"
                @click="addSubMenu(idx)"
              >
                <Plus class="h-3 w-3" />
                Add Submenu
              </button>
            </div>

            <p v-if="item.children.length === 0" class="text-xs text-slate-500 dark:text-slate-400">
              No dropdown submenus yet. Click “Add Submenu” to attach dropdown links under {{ item.label || 'this menu' }}.
            </p>

            <div v-else class="space-y-2.5">
              <div
                v-for="(sub, subIdx) in item.children"
                :key="sub.id"
                class="space-y-2.5 rounded-xl border border-slate-200 bg-white p-3 dark:border-white/10 dark:bg-slate-900"
              >
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <span class="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                    Submenu #{{ subIdx + 1 }}
                  </span>
                  <div class="flex items-center gap-1">
                    <button
                      type="button"
                      :disabled="subIdx === 0"
                      class="cursor-pointer rounded-md border border-slate-200 p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-35 dark:border-white/10 dark:hover:bg-white/10"
                      title="Move Submenu Up"
                      @click="moveSubMenu(idx, subIdx, -1)"
                    >
                      <ArrowUp class="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      :disabled="subIdx === item.children.length - 1"
                      class="cursor-pointer rounded-md border border-slate-200 p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-35 dark:border-white/10 dark:hover:bg-white/10"
                      title="Move Submenu Down"
                      @click="moveSubMenu(idx, subIdx, 1)"
                    >
                      <ArrowDown class="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      class="inline-flex cursor-pointer items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-bold"
                      :class="
                        sub.isVisible
                          ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                          : 'border-slate-300 bg-slate-100 text-slate-500 dark:border-white/15 dark:bg-slate-800 dark:text-slate-400'
                      "
                      @click="sub.isVisible = !sub.isVisible"
                    >
                      {{ sub.isVisible ? 'Visible' : 'Hidden' }}
                    </button>
                    <button
                      type="button"
                      class="cursor-pointer rounded-md p-1 text-slate-400 hover:bg-red-500/10 hover:text-red-600"
                      title="Delete Submenu"
                      @click="removeSubMenu(idx, subIdx)"
                    >
                      <Trash2 class="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div class="grid gap-2.5 sm:grid-cols-12">
                  <div class="sm:col-span-3">
                    <label class="mb-1 block text-[10px] font-bold uppercase">Label</label>
                    <input
                      v-model="sub.label"
                      type="text"
                      class="w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-white/15 dark:bg-slate-950"
                    />
                  </div>
                  <div class="sm:col-span-3">
                    <label class="mb-1 block text-[10px] font-bold uppercase">Description (Optional)</label>
                    <input
                      v-model="sub.description"
                      type="text"
                      placeholder="Short dropdown subtitle"
                      class="w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-white/15 dark:bg-slate-950"
                    />
                  </div>
                  <div class="sm:col-span-3">
                    <label class="mb-1 block text-[10px] font-bold uppercase">Quick-Picker</label>
                    <select
                      :value="matchingPresetValue(sub.to)"
                      class="w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-white/15 dark:bg-slate-950"
                      @change="applyTargetPreset(sub, ($event.target as HTMLSelectElement).value)"
                    >
                      <option value="">Custom / External URL</option>
                      <optgroup label="Built-in Pages">
                        <option
                          v-for="preset in BUILTIN_ROUTE_PRESETS"
                          :key="preset.to"
                          :value="preset.to"
                        >
                          {{ preset.label }}
                        </option>
                      </optgroup>
                      <optgroup v-if="showRoutePresets.length > 0" label="Weekly Shows">
                        <option
                          v-for="preset in showRoutePresets"
                          :key="preset.to"
                          :value="preset.to"
                        >
                          {{ preset.label }}
                        </option>
                      </optgroup>
                      <optgroup v-if="customPagePresets.length > 0" label="Custom Pages">
                        <option
                          v-for="preset in customPagePresets"
                          :key="preset.to"
                          :value="preset.to"
                        >
                          {{ preset.label }}
                        </option>
                      </optgroup>
                    </select>
                  </div>
                  <div class="sm:col-span-3">
                    <label class="mb-1 block text-[10px] font-bold uppercase">Path / URL</label>
                    <input
                      v-model="sub.to"
                      type="text"
                      class="w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 font-mono text-xs dark:border-white/15 dark:bg-slate-950"
                    />
                    <label
                      v-if="isExternalNavTarget(sub.to, sub.isExternal)"
                      class="mt-1 inline-flex cursor-pointer items-center gap-1 text-[10px] font-semibold text-slate-600 dark:text-slate-300"
                    >
                      <input
                        type="checkbox"
                        :checked="sub.openInNewTab !== false"
                        class="rounded accent-crimson"
                        @change="sub.openInNewTab = ($event.target as HTMLInputElement).checked"
                      />
                      New tab
                    </label>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <div class="flex flex-wrap items-center justify-between gap-3 pt-1">
          <button
            type="button"
            class="inline-flex cursor-pointer items-center gap-2 rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:border-crimson hover:text-crimson dark:border-white/20 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-crimson-bright dark:hover:text-crimson-bright"
            @click="addTopLevelMenu"
          >
            <Plus class="h-4 w-4" />
            Add Top-Level Menu
          </button>

          <button
            type="button"
            :disabled="saving"
            class="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-crimson px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-crimson-dark disabled:opacity-50"
            @click="handleSaveNavigation"
          >
            <Save class="h-3.5 w-3.5" />
            {{ saving ? 'Saving...' : 'Save Navigation' }}
          </button>
        </div>
      </div>
    </template>

    <!-- TAB 2: CUSTOM PAGES -->
    <template v-else>
      <!-- Create / Edit Page Form -->
      <section
        v-if="showPageForm"
        class="space-y-5 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-slate-900"
      >
        <div class="flex items-center justify-between gap-3">
          <h2 class="font-display text-lg font-extrabold">
            {{ pageForm.id ? `Edit Page: ${pageForm.title}` : 'Create Custom Page' }}
          </h2>
          <button
            type="button"
            class="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10"
            @click="showPageForm = false"
          >
            <X class="h-4 w-4" />
          </button>
        </div>

        <div class="grid gap-4 sm:grid-cols-2">
          <div>
            <label class="mb-1 block text-xs font-bold uppercase">Page Title</label>
            <input
              v-model="pageForm.title"
              type="text"
              placeholder="e.g. Chapter Directory"
              class="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-white/15 dark:bg-slate-950"
            />
          </div>

          <div>
            <label class="mb-1 block text-xs font-bold uppercase">
              URL Slug (<span class="font-mono lowercase text-crimson">/page/{{ pageForm.slug || 'slug' }}</span>)
            </label>
            <input
              v-model="pageForm.slug"
              type="text"
              placeholder="chapter-directory"
              class="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-sm dark:border-white/15 dark:bg-slate-950"
              @input="slugManuallyEdited = true"
            />
          </div>

          <div>
            <label class="mb-1 block text-xs font-bold uppercase">Badge / Eyebrow (Optional)</label>
            <input
              v-model="pageForm.badge"
              type="text"
              placeholder="Special Feature"
              class="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-white/15 dark:bg-slate-950"
            />
          </div>

          <div class="flex items-end pb-2">
            <label class="inline-flex cursor-pointer items-center gap-2 text-xs font-bold">
              <input v-model="pageForm.isPublished" type="checkbox" class="rounded accent-crimson" />
              Published (visible to public visitors)
            </label>
          </div>
        </div>

        <div>
          <label class="mb-1 block text-xs font-bold uppercase">Subtitle</label>
          <input
            v-model="pageForm.subtitle"
            type="text"
            placeholder="Brief summary displayed under the page headline"
            class="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-white/15 dark:bg-slate-950"
          />
        </div>

        <div class="flex flex-wrap items-center gap-3">
          <div class="min-w-0 flex-1">
            <label class="mb-1 block text-xs font-bold uppercase">Cover Image URL (Optional)</label>
            <input
              v-model="pageForm.coverImageUrl"
              type="text"
              placeholder="https://..."
              class="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs dark:border-white/15 dark:bg-slate-950"
            />
          </div>
          <label
            class="mt-5 inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold hover:bg-slate-50 dark:border-white/15 dark:bg-slate-800"
          >
            <Upload class="h-3.5 w-3.5" />
            {{ uploading ? 'Uploading...' : 'Upload Image' }}
            <input type="file" accept="image/*" class="hidden" @change="handleCoverUpload" />
          </label>
        </div>

        <div>
          <label class="mb-1 block text-xs font-bold uppercase">
            Main Body Content <span class="font-normal lowercase text-slate-500">(blank line separates paragraphs)</span>
          </label>
          <textarea
            v-model="pageForm.body"
            rows="6"
            placeholder="Write the main body content for this page..."
            class="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-white/15 dark:bg-slate-950"
          />
        </div>

        <div class="grid gap-4 sm:grid-cols-3">
          <div>
            <label class="mb-1 block text-xs font-bold uppercase">Video / Embed URL (Optional)</label>
            <input
              v-model="pageForm.embedUrl"
              type="text"
              placeholder="YouTube, Facebook, or HTTPS URL"
              class="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs dark:border-white/15 dark:bg-slate-950"
            />
          </div>
          <div>
            <label class="mb-1 block text-xs font-bold uppercase">CTA Button Label (Optional)</label>
            <input
              v-model="pageForm.ctaLabel"
              type="text"
              placeholder="Contact News Desk"
              class="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs dark:border-white/15 dark:bg-slate-950"
            />
          </div>
          <div>
            <label class="mb-1 block text-xs font-bold uppercase">CTA Link Path / URL (Optional)</label>
            <input
              v-model="pageForm.ctaUrl"
              type="text"
              placeholder="/contact or https://..."
              class="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs dark:border-white/15 dark:bg-slate-950"
            />
          </div>
        </div>

        <!-- Additional Sections -->
        <div class="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-white/10 dark:bg-slate-950">
          <div class="flex items-center justify-between gap-2">
            <p class="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Page Sections ({{ pageForm.sections.length }})
            </p>
            <button
              type="button"
              class="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-slate-900 px-3 py-1.5 text-[11px] font-bold text-white dark:bg-white dark:text-slate-950"
              @click="addPageSection"
            >
              <Plus class="h-3 w-3" />
              Add Section
            </button>
          </div>

          <div
            v-for="(sec, sIdx) in pageForm.sections"
            :key="sec.id"
            class="space-y-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-slate-900"
          >
            <div class="flex items-center justify-between">
              <span class="text-xs font-bold text-slate-500">Section #{{ sIdx + 1 }}</span>
              <div class="flex items-center gap-1">
                <button
                  type="button"
                  :disabled="sIdx === 0"
                  class="cursor-pointer rounded-md border border-slate-200 p-1 text-slate-500 disabled:opacity-35 dark:border-white/10"
                  @click="movePageSection(sIdx, -1)"
                >
                  <ArrowUp class="h-3 w-3" />
                </button>
                <button
                  type="button"
                  :disabled="sIdx === pageForm.sections.length - 1"
                  class="cursor-pointer rounded-md border border-slate-200 p-1 text-slate-500 disabled:opacity-35 dark:border-white/10"
                  @click="movePageSection(sIdx, 1)"
                >
                  <ArrowDown class="h-3 w-3" />
                </button>
                <button
                  type="button"
                  class="cursor-pointer rounded-md p-1 text-slate-400 hover:bg-red-500/10 hover:text-red-600"
                  @click="removePageSection(sIdx)"
                >
                  <Trash2 class="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div class="grid gap-3 sm:grid-cols-2">
              <div>
                <label class="mb-1 block text-[11px] font-bold uppercase">Section Heading</label>
                <input
                  v-model="sec.heading"
                  type="text"
                  class="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs dark:border-white/15 dark:bg-slate-950"
                />
              </div>
              <div class="flex items-end gap-2">
                <div class="min-w-0 flex-1">
                  <label class="mb-1 block text-[11px] font-bold uppercase">Section Image URL (Optional)</label>
                  <input
                    v-model="sec.imageUrl"
                    type="text"
                    class="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs dark:border-white/15 dark:bg-slate-950"
                  />
                </div>
                <label
                  class="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-semibold dark:border-white/15 dark:bg-slate-800"
                >
                  <Upload class="h-3 w-3" />
                  Upload
                  <input
                    type="file"
                    accept="image/*"
                    class="hidden"
                    @change="handleSectionImageUpload(sIdx, $event)"
                  />
                </label>
              </div>
            </div>

            <div>
              <label class="mb-1 block text-[11px] font-bold uppercase">Section Body</label>
              <textarea
                v-model="sec.body"
                rows="3"
                class="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs dark:border-white/15 dark:bg-slate-950"
              />
            </div>
          </div>
        </div>

        <div class="flex items-center justify-end gap-2.5">
          <button
            type="button"
            class="cursor-pointer rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold dark:border-white/15 dark:bg-slate-800"
            @click="showPageForm = false"
          >
            Cancel
          </button>
          <button
            type="button"
            :disabled="saving"
            class="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-crimson px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-crimson-dark disabled:opacity-50"
            @click="saveCustomPage"
          >
            <Save class="h-3.5 w-3.5" />
            {{ saving ? 'Saving...' : 'Save Page' }}
          </button>
        </div>
      </section>

      <!-- Custom Pages List -->
      <section
        v-if="pagesList.length === 0 && !showPageForm"
        class="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-white/15 dark:bg-slate-900"
      >
        <FileText class="mx-auto h-8 w-8 text-slate-400" />
        <h2 class="font-display mt-3 text-base font-bold">No Custom Pages Yet</h2>
        <p class="mx-auto mt-1 max-w-md text-xs text-slate-500 dark:text-slate-400">
          Create custom pages at <code class="font-mono">/page/&lt;slug&gt;</code> and add them
          directly to any top-level menu or dropdown submenu.
        </p>
        <button
          type="button"
          class="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-crimson px-4 py-2 text-xs font-bold text-white transition hover:bg-crimson-dark"
          @click="openNewPage"
        >
          <Plus class="h-3.5 w-3.5" />
          Create First Page
        </button>
      </section>

      <div v-else class="grid gap-4">
        <article
          v-for="page in pagesList"
          :key="page.id"
          class="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-slate-900"
        >
          <div class="min-w-0 space-y-1">
            <div class="flex flex-wrap items-center gap-2">
              <h3 class="font-display text-base font-bold">{{ page.title }}</h3>
              <span
                class="rounded-full px-2 py-0.5 font-mono text-[11px] font-semibold bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-slate-200"
              >
                /page/{{ page.slug }}
              </span>
              <span
                class="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase"
                :class="
                  page.isPublished
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                "
              >
                {{ page.isPublished ? 'Published' : 'Draft' }}
              </span>
            </div>
            <p v-if="page.subtitle" class="line-clamp-1 text-xs text-slate-600 dark:text-slate-400">
              {{ page.subtitle }}
            </p>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <a
              :href="`/page/${page.slug}`"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/10"
            >
              <span>Preview</span>
              <ExternalLink class="h-3 w-3 opacity-70" />
            </a>

            <button
              type="button"
              class="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-crimson dark:bg-white dark:text-slate-950 dark:hover:bg-crimson-bright dark:hover:text-white"
              @click="addPageToMenu(page)"
            >
              <Plus class="h-3 w-3" />
              Add to Menu
            </button>

            <button
              type="button"
              class="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/10"
              @click="editPage(page)"
            >
              <Pencil class="h-3 w-3" />
              Edit
            </button>

            <template v-if="confirmDeletePageId === page.id">
              <button
                type="button"
                :disabled="saving"
                class="cursor-pointer rounded-xl bg-red-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-700"
                @click="deleteCustomPage(page.id)"
              >
                Confirm Delete
              </button>
              <button
                type="button"
                class="cursor-pointer rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-semibold dark:border-white/10"
                @click="confirmDeletePageId = null"
              >
                Cancel
              </button>
            </template>
            <button
              v-else
              type="button"
              class="inline-flex cursor-pointer items-center justify-center rounded-xl p-2 text-slate-400 transition hover:bg-red-500/10 hover:text-red-600"
              title="Delete page"
              @click="confirmDeletePageId = page.id"
            >
              <Trash2 class="h-4 w-4" />
            </button>
          </div>
        </article>
      </div>
    </template>
  </div>
</template>
