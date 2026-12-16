---
name: tailwind
description: "Tailwind CSS conventions: standard spacing sizes over arbitrary values, cursor-pointer on interactive elements, built-in animation classes, and theme color variables. Use when writing or reviewing Tailwind classes."
---

# Tailwind css

-- Always use standardised Tailwind sizes (eg. p-4 is correct, p-[16px] or [p-17px]). If there's 1-2px of difference then always prefer nearest standard size.

-- Use ternary operators only if asked otherwise always prefer standard available tailwind classes.

-- Always use "cursor-pointer" class (if doesn't exists) for all the interactive html components like buttons, clickable cards, links etc.

-- For simpler UI animations always prefer standard tailwind animation classes instead of using custom css. Use custom css only if asked or intended animation is not possible with help of standard tailwind classes.

-- Never use color codes directly with ternary operator ([]), always prefer setting-up colors as variables as per existing UI library's standard. 


