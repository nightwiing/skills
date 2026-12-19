---
name: general-frontend
description: "General coding conventions: kebab-case file names, when to extract components, props/emits/slots, data fetching boundaries and self-explanatory variable names. Use when writing or reviewing any frontend code."
---

## General preferences

-- All file names should be kebab-case.

-- Extract a component when UI is reused with the same behaviour, owns its own state, or has one clearly nameable job.

-- Props down, emits up, slots over boolean flags, local `ref`s for a component's own state are fine. Generic UI components never call APIs, feature components may fetch data they own, but never inside `for-loop` items or when the parent/siblings need the same data.

-- All variable names should be self-explanatory even if long, every word must add meaning (eg. ``isLoading`` is wrong, ``isProcessingPayment`` is correct )
