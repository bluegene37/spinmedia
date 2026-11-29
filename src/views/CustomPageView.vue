<!-- Gene - Nov, 29, 2026: Public custom CMS page renderer for /page/:slug routes -->
<script setup lang="ts">
import { computed, watchEffect } from 'vue'
import { useRoute } from 'vue-router'
import { ArrowLeft, ArrowUpRight, ExternalLink, FileQuestion } from 'lucide-vue-next'
import AntigravityCard from '@/components/ui/AntigravityCard.vue'
import { useSpinData } from '@/composables/useSpinData'
import { isExternalNavTarget, sanitizeNavTarget } from '@/utils/navigation'
import {
  extractYoutubeVideoId,
  resolveLiveEmbedUrl,
  sanitizeExternalUrl,
} from '@/utils/streamUrl'

const route = useRoute()
const { customPages, loading, loaded } = useSpinData()

const currentSlug = computed(() => {
  const raw = route.params.slug
  return typeof raw === 'string' ? raw.trim().toLowerCase() : ''
})

const page = computed(() =>
  customPages.value.find((item) => item.isPublished && item.slug === currentSlug.value) ?? null,
)

watchEffect(() => {
  if (page.value) {
    document.title = `${page.value.title} | SPIN Media TV Philippines`
  } else if (loaded.value) {
    document.title = 'Page Not Found | SPIN Media TV Philippines'
  }
})

function splitParagraphs(text: string): string[] {
  return text
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .filter(Boolean)
}

const bodyParagraphs = computed(() => (page.value?.body ? splitParagraphs(page.value.body) : []))

function resolvePageEmbedUrl(raw?: string): string {
  const trimmed = (raw ?? '').trim()
  if (!trimmed) return ''
  const ytId = extractYoutubeVideoId(trimmed)
  if (ytId) {
    return resolveLiveEmbedUrl('youtube', trimmed)
  }
  if (/facebook\.com|fb\.watch/i.test(trimmed)) {
    return resolveLiveEmbedUrl('facebook', trimmed)
  }
  return sanitizeExternalUrl(trimmed)
}

const safeEmbedUrl = computed(() => resolvePageEmbedUrl(page.value?.embedUrl))

const safeCta = computed(() => {
  if (!page.value?.ctaLabel || !page.value?.ctaUrl) return null
  const target = sanitizeNavTarget(page.value.ctaUrl, isExternalNavTarget(page.value.ctaUrl))
  return {
    label: page.value.ctaLabel,
    to: target.to,
    isExternal: target.isExternal,
  }
})
</script>

<template>
  <div class="mx-auto w-full max-w-5xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
    <div
      v-if="loading && !loaded"
      class="flex items-center justify-center py-20 text-xs font-semibold text-slate-500 dark:text-slate-400"
    >
      Loading page...
    </div>

    <template v-else-if="page">
      <AntigravityCard depth="hero" :max-tilt="1.1" as="section">
        <div class="overflow-hidden">
          <div
            v-if="page.coverImageUrl"
            class="aspect-[21/9] w-full overflow-hidden bg-slate-900/5 dark:bg-white/5"
          >
            <img
              :src="page.coverImageUrl"
              :alt="page.title"
              class="h-full w-full object-cover"
            />
          </div>

          <div class="space-y-4 p-7 sm:p-10">
            <p
              v-if="page.badge"
              class="text-[11px] font-bold tracking-[0.16em] text-crimson uppercase dark:text-crimson-bright"
            >
              {{ page.badge }}
            </p>

            <h1
              class="font-display text-3xl font-extrabold tracking-tight text-slate-ink sm:text-4xl dark:text-white"
            >
              {{ page.title }}
            </h1>

            <p
              v-if="page.subtitle"
              class="max-w-3xl text-base leading-relaxed text-slate-body dark:text-slate-300"
            >
              {{ page.subtitle }}
            </p>

            <div v-if="bodyParagraphs.length > 0" class="space-y-4 pt-2">
              <p
                v-for="(paragraph, idx) in bodyParagraphs"
                :key="idx"
                class="whitespace-pre-line text-sm leading-relaxed text-slate-body sm:text-base dark:text-slate-300"
              >
                {{ paragraph }}
              </p>
            </div>

            <div v-if="safeCta" class="pt-3">
              <a
                v-if="safeCta.isExternal"
                :href="safeCta.to"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex items-center gap-2 rounded-full bg-crimson px-5 py-2.5 text-xs font-bold tracking-wide text-white shadow-sm transition hover:bg-crimson-dark dark:bg-crimson-bright dark:hover:bg-crimson"
              >
                <span>{{ safeCta.label }}</span>
                <ExternalLink class="h-3.5 w-3.5" />
              </a>
              <RouterLink
                v-else
                :to="safeCta.to"
                class="inline-flex items-center gap-2 rounded-full bg-crimson px-5 py-2.5 text-xs font-bold tracking-wide text-white shadow-sm transition hover:bg-crimson-dark dark:bg-crimson-bright dark:hover:bg-crimson"
              >
                <span>{{ safeCta.label }}</span>
                <ArrowUpRight class="h-3.5 w-3.5" />
              </RouterLink>
            </div>
          </div>
        </div>
      </AntigravityCard>

      <AntigravityCard v-if="safeEmbedUrl" depth="elevated" :max-tilt="1.1" as="section">
        <div class="p-4 sm:p-6">
          <div class="aspect-video w-full overflow-hidden rounded-2xl bg-slate-950">
            <iframe
              :src="safeEmbedUrl"
              :title="page.title"
              class="h-full w-full border-0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowfullscreen
            />
          </div>
        </div>
      </AntigravityCard>

      <div v-if="page.sections.length > 0" class="grid gap-6">
        <AntigravityCard
          v-for="section in page.sections"
          :key="section.id"
          depth="elevated"
          :max-tilt="1.2"
          as="section"
        >
          <div class="grid gap-6 p-6 sm:p-8" :class="section.imageUrl ? 'md:grid-cols-12 md:items-center' : ''">
            <div
              v-if="section.imageUrl"
              class="overflow-hidden rounded-2xl bg-slate-900/5 md:col-span-5 dark:bg-white/5"
            >
              <img
                :src="section.imageUrl"
                :alt="section.heading || page.title"
                class="h-full w-full object-cover"
              />
            </div>

            <div class="space-y-3" :class="section.imageUrl ? 'md:col-span-7' : ''">
              <h2
                v-if="section.heading"
                class="font-display text-xl font-extrabold tracking-tight text-slate-ink sm:text-2xl dark:text-white"
              >
                {{ section.heading }}
              </h2>
              <div v-if="section.body" class="space-y-3">
                <p
                  v-for="(paragraph, pIdx) in splitParagraphs(section.body)"
                  :key="pIdx"
                  class="whitespace-pre-line text-sm leading-relaxed text-slate-body dark:text-slate-300"
                >
                  {{ paragraph }}
                </p>
              </div>
            </div>
          </div>
        </AntigravityCard>
      </div>
    </template>

    <AntigravityCard v-else depth="elevated" :max-tilt="1.1" as="section">
      <div class="mx-auto flex max-w-xl flex-col items-center px-6 py-14 text-center sm:px-10">
        <span
          class="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-crimson shadow-sm dark:bg-white/10 dark:text-crimson-bright"
        >
          <FileQuestion class="h-6 w-6" />
        </span>

        <p
          class="mt-5 text-[11px] font-bold tracking-[0.16em] text-crimson uppercase dark:text-crimson-bright"
        >
          Page Not Found
        </p>

        <h1
          class="font-display mt-2 text-2xl font-extrabold tracking-tight text-slate-ink sm:text-3xl dark:text-white"
        >
          This page is unavailable
        </h1>

        <p class="mt-3 text-sm leading-relaxed text-slate-body dark:text-slate-300">
          The page you requested may have been unpublished, moved, or not yet created.
        </p>

        <RouterLink
          to="/"
          class="mt-7 inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-5 py-2.5 text-xs font-bold tracking-wide text-white shadow-sm transition hover:bg-crimson dark:bg-white dark:text-slate-950 dark:hover:bg-crimson-bright dark:hover:text-white"
        >
          <ArrowLeft class="h-3.5 w-3.5" />
          Back to Front Page
        </RouterLink>
      </div>
    </AntigravityCard>
  </div>
</template>
