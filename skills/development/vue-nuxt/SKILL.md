---
name: vue-nuxt
description: "Vue and Nuxt conventions: template-first SFC order, ref vs reactive, pure computed, Nuxt auto-imports and component naming. Use when writing or reviewing Vue or Nuxt code."
---

## VueJs

-- Always put `<template>` at top and `<script>` below template.

-- Keep variables, computed and functions (methods) separate with proper space in-between with proper code comment title.

-- For state: use `ref` by default; use `reactive` only for grouped fields that are never reassigned, and destructure it only with `toRefs`.

-- `computed` must be pure: never call APIs, mutate state or run async code inside it; use it only to derive values (including URLs and query params).

## NuxtJs

-- Nuxt auto-imports: never manually import Vue APIs (`ref`, `computed`, `watch`), Nuxt composables, components from `components/`, or top-level exports from `composables/` and `utils/`; macros (`defineProps`, `defineEmits`) never need importing. Still import third-party packages and types explicitly.

-- Component names include the folder path: `components/user/Avatar.vue` is used as `<UserAvatar />`.

-- Initial/render data: `useFetch` for one URL; `useAsyncData` with a unique key for combined calls or SDK/GraphQL clients. Check `error`.

-- Use `useAsyncData` for combined calls only when the results depend on each other or are useless separately; otherwise use one `useFetch` per URL in a single `Promise.all`.

-- User actions, Pinia actions and server routes: `$fetch` with `try/catch`, then `refresh()` affected data.

-- Never use bare `$fetch` in `setup` for initial data (double fetch), or `useFetch`/`useAsyncData` in event handlers.

-- Inside `useAsyncData`, use `useRequestFetch()` for internal APIs that need the user's cookies.

## Vue-Nuxt general

-- Always use VueUse library for any kind of essential composition utility instead of creating logic on your own if utility exists.

-- Use watchers only for side effects outside Vue state (storage, DOM/third-party libs, sockets); never to derive state (`computed`), sync props, handle user events, or fetch data in Nuxt (`useFetch`/`useAsyncData`).

--- Prefer `watch` with an explicit source over `watchEffect`; never mutate the watched source, avoid `deep: true` on large objects, clean up side effects, and keep browser-only APIs out of watchers that run during SSR.
