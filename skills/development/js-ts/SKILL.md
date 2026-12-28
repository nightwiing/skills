---
name: js-ts
description: "JavaScript and TypeScript conventions: null checks with ?. and ??, early-return guards, async/await error handling, Promise.all, and strict TypeScript (no any, no non-null assertions). Use when writing or reviewing JS/TS code."
---

## JS/TS (Common)

-- Null checks (JS/TS): use `?.` to read values that may be missing and `??` for defaults; use `||` for defaults only when `0`, `""` and `false` should also trigger the fallback.

-- Use an early-return guard (`if (!user || !user.isActive) return;`) when the object is used several times; don't add `?.` to values that should always exist.

-- Async: prefer `async/await` with `try/catch` over `.then` chains; use `.catch()` only for fire-and-forget calls or a single-call fallback.

-- Run independent calls in one flat `Promise.all` (don't nest them); use `Promise.allSettled` when the other results are still useful if one fails. Never use `await` inside `forEach`; use `return await` inside `try` blocks.

-- Separate logical steps with one blank line (reading input, validation, each database query, error checks, transforming data, `return`); keep a statement and the guard that checks its result together, and never put blank lines inside a single chained call or object.

## TypeScript only

-- Avoid `any`; use `unknown` and narrow it.
-- Don't use the non-null assertion (`!`) to silence errors.
