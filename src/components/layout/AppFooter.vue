<script setup lang="ts">
// Gene - Nov, 28, 2026: Track logo load fallback in footer
// Gene - Nov, 29, 2026: Make footer Sections column data-driven from navigation store while keeping Home steady
import { computed, ref } from 'vue'
import { ExternalLink, Tv } from 'lucide-vue-next'
import { useSpinData } from '@/composables/useSpinData'
import { isExternalNavTarget } from '@/utils/navigation'

// const { site, shows } = useSpinData()
const { site, shows, navigation } = useSpinData()
const currentYear = new Date().getFullYear()
const logoFailed = ref(false)

const footerNavItems = computed(() =>
  navigation.value.items
    .filter((item) => item.isPinnedHome || (item.isVisible && item.showInFooter !== false))
    .map((item) => ({
      ...item,
      footerChildren: item.isPinnedHome
        ? []
        : item.children
            .filter((sub) => sub.isVisible && sub.to !== item.to)
            .slice(0, 5),
    })),
)
</script>

<template>
  <!--
  <footer
    class="border-t border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-800/90 dark:bg-[#050A18] dark:text-slate-400"
  >
    <div class="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div class="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
  -->
        <!-- Brand Column -->
  <!--
        <div class="space-y-3 lg:col-span-1">
          <div class="flex items-center gap-2.5">
            <span
              class="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-red-600 text-white"
            >
              <Tv class="h-4 w-4" />
            </span>
            <div>
              <p class="font-display text-sm font-extrabold tracking-tight text-slate-900 dark:text-white">
                {{ site?.name ?? 'SPIN Media TV Philippines' }}
              </p>
              <p class="text-[11px] font-medium text-amber-600 dark:text-amber-400">
                {{ site?.tagline ?? 'Adding Value, Creating Significance.' }}
              </p>
            </div>
          </div>
          <p class="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            {{
              site?.description ??
              'Official digital broadcast and social media network of the Secure the Philippines Information Network (SPIN).'
            }}
          </p>
        </div>
  -->
        <!-- Navigation -->
  <!--
        <div>
          <h3 class="font-display text-xs font-bold tracking-wider text-slate-900 uppercase dark:text-white">
            Explore
          </h3>
          <ul class="mt-3 space-y-2 text-sm">
            <li>
              <RouterLink to="/" class="transition hover:text-red-600 dark:hover:text-white">
                Home
              </RouterLink>
            </li>
            <li>
              <RouterLink to="/media" class="transition hover:text-red-600 dark:hover:text-white">
                Media Hub (YouTube &amp; Facebook)
              </RouterLink>
            </li>
            <li>
              <RouterLink to="/about" class="transition hover:text-red-600 dark:hover:text-white">
                About Us &amp; Network Profile
              </RouterLink>
            </li>
            <li>
              <RouterLink to="/contact" class="transition hover:text-red-600 dark:hover:text-white">
                Contact Us &amp; News Desk
              </RouterLink>
            </li>
          </ul>
        </div>
  -->
        <!-- Program Lineup -->
  <!--
        <div>
          <h3 class="font-display text-xs font-bold tracking-wider text-slate-900 uppercase dark:text-white">
            Weekly Programs (PHT)
          </h3>
          <ul class="mt-3 space-y-2 text-xs">
            <li
              v-for="show in shows.filter((s) => s.slug !== 'breaking-news')"
              :key="show.id"
              class="flex items-start justify-between gap-2"
            >
              <RouterLink
                :to="{ path: '/media', query: { show: show.slug } }"
                class="font-medium text-slate-700 transition hover:text-red-600 dark:text-slate-300 dark:hover:text-amber-400"
              >
                {{ show.title }}
              </RouterLink>
              <span class="shrink-0 text-slate-500">{{ show.dayLabel.replace('Every ', '') }}</span>
            </li>
          </ul>
        </div>
  -->
        <!-- Official Social Channels -->
  <!--
        <div>
          <h3 class="font-display text-xs font-bold tracking-wider text-slate-900 uppercase dark:text-white">
            Official Channels
          </h3>
          <div class="mt-3 flex flex-wrap gap-2">
            <a
              v-for="channel in site?.socials ?? []"
              :key="channel.id"
              :href="channel.url"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:border-red-500/40 hover:text-red-600 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-300 dark:hover:border-amber-400/50 dark:hover:text-amber-300"
            >
              <span>{{ channel.label }}</span>
              <ExternalLink class="h-3 w-3 opacity-70" />
            </a>
          </div>
        </div>
      </div>

      <div
        class="mt-10 flex flex-col items-start justify-between gap-3 border-t border-slate-200 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center dark:border-slate-800/80"
      >
        <p>
          &copy; {{ currentYear }} {{ site?.name ?? 'SPIN Media TV Philippines' }} &mdash;
          {{ site?.parentOrg ?? 'Secure the Philippines Information Network' }}.
        </p>
        <p>Powered by static JSON feeds &bull; Ready for database expansion</p>
      </div>
    </div>
  </footer>
  -->

  <!-- Gene - Nov, 19, 2026: Broadsheet network colophon footer in obsidian ink with crimson rule -->
  <!--
  <footer class="border-t-4 border-crimson bg-[#141413] text-[#C4C1B8] dark:bg-[#0A0A0B]">
    <div class="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div class="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
        <div class="space-y-3 lg:col-span-1">
          <div class="flex items-center gap-2.5">
            <span
              class="inline-flex h-8 w-8 items-center justify-center rounded-sm bg-crimson text-white"
            >
              <Tv class="h-4 w-4" />
            </span>
            <div>
              <p class="font-display text-base font-extrabold tracking-tight text-[#F5F4F0]">
                {{ site?.name ?? 'SPIN Media TV Philippines' }}
              </p>
              <p class="font-display text-xs italic text-ochre-bright">
                {{ site?.tagline ?? 'Adding Value, Creating Significance.' }}
              </p>
            </div>
          </div>
          <p class="text-xs leading-relaxed text-[#9A968D]">
            {{
              site?.description ??
              'Official digital broadcast and social media network of the Secure the Philippines Information Network (SPIN).'
            }}
          </p>
        </div>

        <div>
          <h3 class="font-mono text-[11px] font-semibold tracking-widest text-[#F5F4F0] uppercase">
            Sections
          </h3>
          <ul class="mt-3 space-y-2 text-sm">
            <li>
              <RouterLink to="/" class="transition hover:text-white">
                Front Page
              </RouterLink>
            </li>
            <li>
              <RouterLink to="/media" class="transition hover:text-white">
                Media Hub (YouTube &amp; Facebook)
              </RouterLink>
            </li>
            <li>
              <RouterLink to="/about" class="transition hover:text-white">
                About Us &amp; Network Profile
              </RouterLink>
            </li>
            <li>
              <RouterLink to="/contact" class="transition hover:text-white">
                News Desk &amp; Inquiries
              </RouterLink>
            </li>
          </ul>
        </div>

        <div>
          <h3 class="font-mono text-[11px] font-semibold tracking-widest text-[#F5F4F0] uppercase">
            Weekly Programs (PHT)
          </h3>
          <ul class="mt-3 space-y-2 text-xs">
            <li
              v-for="show in shows.filter((s) => s.slug !== 'breaking-news')"
              :key="show.id"
              class="flex items-start justify-between gap-2"
            >
              <RouterLink
                :to="{ path: '/media', query: { show: show.slug } }"
                class="font-medium text-[#E5E3DC] transition hover:text-ochre-bright"
              >
                {{ show.title }}
              </RouterLink>
              <span class="shrink-0 font-mono text-[11px] text-[#9A968D]">
                {{ show.dayLabel.replace('Every ', '') }}
              </span>
            </li>
          </ul>
        </div>

        <div>
          <h3 class="font-mono text-[11px] font-semibold tracking-widest text-[#F5F4F0] uppercase">
            Network Channels
          </h3>
          <div class="mt-3 flex flex-wrap gap-2">
            <a
              v-for="channel in site?.socials ?? []"
              :key="channel.id"
              :href="channel.url"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex items-center gap-1.5 rounded-sm border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-[#F5F4F0] transition hover:border-crimson-bright hover:bg-crimson/20"
            >
              <span>{{ channel.label }}</span>
              <ExternalLink class="h-3 w-3 opacity-70" />
            </a>
          </div>
        </div>
      </div>

      <div
        class="mt-10 flex flex-col items-start justify-between gap-3 border-t border-white/10 pt-6 text-xs text-[#9A968D] sm:flex-row sm:items-center"
      >
        <p>
          &copy; {{ currentYear }} {{ site?.name ?? 'SPIN Media TV Philippines' }} &mdash;
          {{ site?.parentOrg ?? 'Secure the Philippines Information Network' }}.
        </p>
        <p class="font-mono text-[11px]">
          Powered by static JSON feeds &bull; Editorial Broadcast Edition
        </p>
      </div>
    </div>
  </footer>
  -->

  <!-- Gene - Nov, 19, 2026: Serene slate editorial colophon with bottom clearance for floating audio bar -->
  <!--
  <footer class="bg-slate-900 pt-14 pb-28 text-slate-300 sm:pb-24 dark:bg-[#05080F]">
    <div class="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
      <div class="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
        <div class="space-y-3 lg:col-span-1">
          <div class="flex items-center gap-2.5">
            <span
              class="inline-flex h-9 w-9 items-center justify-center rounded-2xl bg-crimson text-white shadow-sm"
            >
              <Tv class="h-4 w-4" />
            </span>
            <div>
              <p class="font-display text-base font-extrabold tracking-tight text-white">
                {{ site?.name ?? 'SPIN Media TV Philippines' }}
              </p>
              <p class="font-display text-xs italic text-ochre-bright">
                {{ site?.tagline ?? 'Adding Value, Creating Significance.' }}
              </p>
            </div>
          </div>
          <p class="text-xs leading-relaxed text-slate-400">
            {{
              site?.description ??
              'Official digital broadcast and social media network of the Secure the Philippines Information Network (SPIN).'
            }}
          </p>
        </div>

        <div>
          <h3 class="text-[11px] font-bold tracking-widest text-white uppercase">
            Sections
          </h3>
          <ul class="mt-3 space-y-2 text-sm">
            <li>
              <RouterLink to="/" class="transition hover:text-white">
                Front Page
              </RouterLink>
            </li>
            <li>
              <RouterLink to="/media" class="transition hover:text-white">
                Media Hub (YouTube &amp; Facebook)
              </RouterLink>
            </li>
            <li>
              <RouterLink to="/about" class="transition hover:text-white">
                About Us &amp; Network Profile
              </RouterLink>
            </li>
            <li>
              <RouterLink to="/contact" class="transition hover:text-white">
                News Desk &amp; Inquiries
              </RouterLink>
            </li>
          </ul>
        </div>

        <div>
          <h3 class="text-[11px] font-bold tracking-widest text-white uppercase">
            Weekly Programs (PHT)
          </h3>
          <ul class="mt-3 space-y-2 text-xs">
            <li
              v-for="show in shows.filter((s) => s.slug !== 'breaking-news')"
              :key="show.id"
              class="flex items-start justify-between gap-2"
            >
              <RouterLink
                :to="{ path: '/media', query: { show: show.slug } }"
                class="font-medium text-slate-200 transition hover:text-ochre-bright"
              >
                {{ show.title }}
              </RouterLink>
              <span class="shrink-0 tabular-nums text-slate-400">
                {{ show.dayLabel.replace('Every ', '') }}
              </span>
            </li>
          </ul>
        </div>

        <div>
          <h3 class="text-[11px] font-bold tracking-widest text-white uppercase">
            Network Channels
          </h3>
          <div class="mt-3 flex flex-wrap gap-2">
            <a
              v-for="channel in site?.socials ?? []"
              :key="channel.id"
              :href="channel.url"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex items-center gap-1.5 rounded-full bg-white/8 px-3 py-1.5 text-xs font-medium text-slate-100 transition hover:bg-crimson hover:text-white"
            >
              <span>{{ channel.label }}</span>
              <ExternalLink class="h-3 w-3 opacity-70" />
            </a>
          </div>
        </div>
      </div>

      <div
        class="mt-10 flex flex-col items-start justify-between gap-3 pt-6 text-xs text-slate-400 sm:flex-row sm:items-center"
      >
        <p>
          &copy; {{ currentYear }} {{ site?.name ?? 'SPIN Media TV Philippines' }} &mdash;
          {{ site?.parentOrg ?? 'Secure the Philippines Information Network' }}.
        </p>
        <p class="font-medium text-slate-400">
          Antigravity Editorial Edition &bull; Static JSON Broadcast Feeds
        </p>
      </div>
    </div>
  </footer>
  -->

  <!-- Gene - Nov, 19, 2026: Full-width serene slate editorial colophon with standard bottom padding -->
  <!--
  <footer class="bg-slate-900 py-14 text-slate-300 dark:bg-[#05080F]">
    <div class="w-full px-4 sm:px-6 lg:px-8 xl:px-10">
      <div class="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
        <div class="space-y-3 lg:col-span-1">
          <div class="flex items-center gap-2.5">
            <span
              class="inline-flex h-9 w-9 items-center justify-center rounded-2xl bg-crimson text-white shadow-sm"
            >
              <Tv class="h-4 w-4" />
            </span>
            <div>
              <p class="font-display text-base font-extrabold tracking-tight text-white">
                {{ site?.name ?? 'SPIN Media TV Philippines' }}
              </p>
              <p class="font-display text-xs italic text-ochre-bright">
                {{ site?.tagline ?? 'Adding Value, Creating Significance.' }}
              </p>
            </div>
          </div>
          <p class="text-xs leading-relaxed text-slate-400">
            {{
              site?.description ??
              'Official digital broadcast and social media network of the Secure the Philippines Information Network (SPIN).'
            }}
          </p>
        </div>

        <div>
          <h3 class="text-[11px] font-bold tracking-widest text-white uppercase">
            Sections
          </h3>
          <ul class="mt-3 space-y-2 text-sm">
            <li>
              <RouterLink to="/" class="transition hover:text-white">
                Front Page
              </RouterLink>
            </li>
            <li>
              <RouterLink to="/media" class="transition hover:text-white">
                Media Hub (YouTube &amp; Facebook)
              </RouterLink>
            </li>
            <li>
              <RouterLink to="/about" class="transition hover:text-white">
                About Us &amp; Network Profile
              </RouterLink>
            </li>
            <li>
              <RouterLink to="/contact" class="transition hover:text-white">
                News Desk &amp; Inquiries
              </RouterLink>
            </li>
          </ul>
        </div>

        <div>
          <h3 class="text-[11px] font-bold tracking-widest text-white uppercase">
            Weekly Programs (PHT)
          </h3>
          <ul class="mt-3 space-y-2 text-xs">
            <li
              v-for="show in shows.filter((s) => s.slug !== 'breaking-news')"
              :key="show.id"
              class="flex items-start justify-between gap-2"
            >
              <RouterLink
                :to="{ path: '/media', query: { show: show.slug } }"
                class="font-medium text-slate-200 transition hover:text-ochre-bright"
              >
                {{ show.title }}
              </RouterLink>
              <span class="shrink-0 tabular-nums text-slate-400">
                {{ show.dayLabel.replace('Every ', '') }}
              </span>
            </li>
          </ul>
        </div>

        <div>
          <h3 class="text-[11px] font-bold tracking-widest text-white uppercase">
            Network Channels
          </h3>
          <div class="mt-3 flex flex-wrap gap-2">
            <a
              v-for="channel in site?.socials ?? []"
              :key="channel.id"
              :href="channel.url"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex items-center gap-1.5 rounded-full bg-white/8 px-3 py-1.5 text-xs font-medium text-slate-100 transition hover:bg-crimson hover:text-white"
            >
              <span>{{ channel.label }}</span>
              <ExternalLink class="h-3 w-3 opacity-70" />
            </a>
          </div>
        </div>
      </div>

      <div
        class="mt-10 flex flex-col items-start justify-between gap-3 pt-6 text-xs text-slate-400 sm:flex-row sm:items-center"
      >
        <p>
          &copy; {{ currentYear }} {{ site?.name ?? 'SPIN Media TV Philippines' }} &mdash;
          {{ site?.parentOrg ?? 'Secure the Philippines Information Network' }}.
        </p>
        <p class="font-medium text-slate-400">
          Antigravity Editorial Edition &bull; Static JSON Broadcast Feeds
        </p>
      </div>
    </div>
  </footer>
  -->

  <!-- Gene - Nov, 19, 2026: Capped max-w-[1600px] serene slate editorial colophon including SPIN Jobs link -->
  <footer class="bg-slate-900 py-14 text-slate-300 dark:bg-[#05080F]">
    <div class="mx-auto w-full max-w-[1600px] px-4 sm:px-6 lg:px-8 xl:px-10">
      <div class="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
        <div class="space-y-3 lg:col-span-1">
          <div class="flex items-center gap-2.5">
            <!--
            <span
              class="inline-flex h-9 w-9 items-center justify-center rounded-2xl bg-crimson text-white shadow-sm"
            >
              <Tv class="h-4 w-4" />
            </span>
            -->
            <!-- Gene - Nov, 28, 2026: Display official SPIN Media TV logo in footer with Tv icon fallback -->
            <span
              class="relative inline-flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-crimson text-white shadow-sm ring-2 ring-white/15"
            >
              <img
                v-if="site?.logoUrl && !logoFailed"
                :src="site.logoUrl"
                alt="SPIN Media TV Philippines"
                class="h-full w-full object-cover"
                @error="logoFailed = true"
              />
              <Tv v-else class="h-4 w-4" />
            </span>
            <div>
              <p class="font-display text-base font-extrabold tracking-tight text-white">
                {{ site?.name ?? 'SPIN Media TV Philippines' }}
              </p>
              <p class="font-display text-xs italic text-ochre-bright">
                {{ site?.tagline ?? 'Adding Value, Creating Significance.' }}
              </p>
            </div>
          </div>
          <p class="text-xs leading-relaxed text-slate-400">
            {{
              site?.description ??
              'Official digital broadcast and social media network of the Secure the Philippines Information Network (SPIN).'
            }}
          </p>
        </div>

        <div>
          <h3 class="text-[11px] font-bold tracking-widest text-white uppercase">
            Sections
          </h3>
          <!--
          <ul class="mt-3 space-y-2 text-sm">
            <li>
              <RouterLink to="/" class="transition hover:text-white">
                Front Page
              </RouterLink>
            </li>
            <li>
              <RouterLink to="/media" class="transition hover:text-white">
                Media Hub (YouTube &amp; Facebook)
              </RouterLink>
            </li>
            <li>
              <RouterLink to="/jobs" class="transition hover:text-white">
                SPIN Jobs
              </RouterLink>
            </li>
            <li>
              <RouterLink to="/about" class="transition hover:text-white">
                About Us &amp; Network Profile
              </RouterLink>
            </li>
            <li>
              <RouterLink to="/contact" class="transition hover:text-white">
                News Desk &amp; Inquiries
              </RouterLink>
            </li>
          </ul>
          -->
          <!--
          // Gene - Nov, 19, 2026: Add Gallery and Key Leaders Directory links to footer navigation
          <ul class="mt-3 space-y-2 text-sm">
            <li>
              <RouterLink to="/" class="transition hover:text-white">
                Front Page
              </RouterLink>
            </li>
            <li>
              <RouterLink to="/media" class="transition hover:text-white">
                Media Hub (YouTube &amp; Facebook)
              </RouterLink>
            </li>
            <li>
              <RouterLink to="/gallery" class="transition hover:text-white">
                Gallery
              </RouterLink>
            </li>
            <li>
              <RouterLink to="/leaders" class="transition hover:text-white">
                Key Leaders Directory
              </RouterLink>
            </li>
            <li>
              <RouterLink to="/jobs" class="transition hover:text-white">
                SPIN Jobs
              </RouterLink>
            </li>
            <li>
              <RouterLink to="/about" class="transition hover:text-white">
                About Us &amp; Network Profile
              </RouterLink>
            </li>
            <li>
              <RouterLink to="/contact" class="transition hover:text-white">
                News Desk &amp; Inquiries
              </RouterLink>
            </li>
          </ul>
          -->
          <!-- Gene - Nov, 23, 2026: Replace SPIN Jobs footer link with Initiatives & Programs, PSEPRI Partnership, and SPIN Jobs -->
          <!--
          <ul class="mt-3 space-y-2 text-sm">
            <li>
              <RouterLink to="/" class="transition hover:text-white">
                Front Page
              </RouterLink>
            </li>
            <li>
              <RouterLink to="/media" class="transition hover:text-white">
                Media Hub (YouTube &amp; Facebook)
              </RouterLink>
            </li>
            <li>
              <RouterLink to="/gallery" class="transition hover:text-white">
                Gallery
              </RouterLink>
            </li>
            <li>
              <RouterLink to="/leaders" class="transition hover:text-white">
                Key Leaders Directory
              </RouterLink>
            </li>
            <li>
              <RouterLink to="/initiatives" class="transition hover:text-white">
                Initiatives &amp; Programs
              </RouterLink>
            </li>
            <li class="pl-3 text-xs text-slate-400">
              <RouterLink to="/initiatives#psepri" class="transition hover:text-white">
                &bull; PSEPRI Partnership
              </RouterLink>
            </li>
            <li class="pl-3 text-xs text-slate-400">
              <RouterLink to="/initiatives#spin-jobs" class="transition hover:text-white">
                &bull; SPIN Jobs
              </RouterLink>
            </li>
            <li>
              <RouterLink to="/about" class="transition hover:text-white">
                About Us &amp; Network Profile
              </RouterLink>
            </li>
            <li>
              <RouterLink to="/contact" class="transition hover:text-white">
                News Desk &amp; Inquiries
              </RouterLink>
            </li>
          </ul>
          -->
          <!-- Gene - Nov, 29, 2026: Render footer navigation sections dynamically from navigation store -->
          <ul class="mt-3 space-y-2 text-sm">
            <template v-for="item in footerNavItems" :key="item.id">
              <li>
                <a
                  v-if="isExternalNavTarget(item.to, item.isExternal)"
                  :href="item.to"
                  :target="item.openInNewTab !== false ? '_blank' : undefined"
                  :rel="item.openInNewTab !== false ? 'noopener noreferrer' : undefined"
                  class="inline-flex items-center gap-1 transition hover:text-white"
                >
                  <span>{{ item.label }}</span>
                  <ExternalLink class="h-3 w-3 opacity-70" />
                </a>
                <RouterLink v-else :to="item.to" class="transition hover:text-white">
                  {{ item.label }}
                </RouterLink>
              </li>

              <li
                v-for="sub in item.footerChildren"
                :key="sub.id"
                class="pl-3 text-xs text-slate-400"
              >
                <a
                  v-if="isExternalNavTarget(sub.to, sub.isExternal)"
                  :href="sub.to"
                  :target="sub.openInNewTab !== false ? '_blank' : undefined"
                  :rel="sub.openInNewTab !== false ? 'noopener noreferrer' : undefined"
                  class="inline-flex items-center gap-1 transition hover:text-white"
                >
                  <span>&bull; {{ sub.label }}</span>
                  <ExternalLink class="h-2.5 w-2.5 opacity-70" />
                </a>
                <RouterLink v-else :to="sub.to" class="transition hover:text-white">
                  &bull; {{ sub.label }}
                </RouterLink>
              </li>
            </template>
          </ul>
        </div>

        <div>
          <h3 class="text-[11px] font-bold tracking-widest text-white uppercase">
            Weekly Programs (PHT)
          </h3>
          <ul class="mt-3 space-y-2 text-xs">
            <li
              v-for="show in shows.filter((s) => s.slug !== 'breaking-news')"
              :key="show.id"
              class="flex items-start justify-between gap-2"
            >
              <RouterLink
                :to="{ path: '/media', query: { show: show.slug } }"
                class="font-medium text-slate-200 transition hover:text-ochre-bright"
              >
                {{ show.title }}
              </RouterLink>
              <span class="shrink-0 tabular-nums text-slate-400">
                {{ show.dayLabel.replace('Every ', '') }}
              </span>
            </li>
          </ul>
        </div>

        <div>
          <h3 class="text-[11px] font-bold tracking-widest text-white uppercase">
            Network Channels
          </h3>
          <div class="mt-3 flex flex-wrap gap-2">
            <a
              v-for="channel in site?.socials ?? []"
              :key="channel.id"
              :href="channel.url"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex items-center gap-1.5 rounded-full bg-white/8 px-3 py-1.5 text-xs font-medium text-slate-100 transition hover:bg-crimson hover:text-white"
            >
              <span>{{ channel.label }}</span>
              <ExternalLink class="h-3 w-3 opacity-70" />
            </a>
          </div>
        </div>
      </div>

      <div
        class="mt-10 flex flex-col items-start justify-between gap-3 pt-6 text-xs text-slate-400 sm:flex-row sm:items-center"
      >
        <p>
          &copy; {{ currentYear }} {{ site?.name ?? 'SPIN Media TV Philippines' }} &mdash;
          {{ site?.parentOrg ?? 'Secure the Philippines Information Network' }}.
        </p>
        <!--
        <p class="font-medium text-slate-400">
          Antigravity Editorial Edition &bull; Static JSON Broadcast Feeds
        </p>
        -->
        <!-- Gene - Nov, 19, 2026: Replace AI/static JSON footer copy with genexis.dev developer credit -->
        <p class="font-medium text-slate-400">
          Developed by
          <a
            href="https://genexis.dev"
            target="_blank"
            rel="noopener noreferrer"
            class="font-semibold text-white transition hover:text-ochre-bright hover:underline"
          >
            genexis.dev
          </a>
        </p>
      </div>
    </div>
  </footer>
</template>
