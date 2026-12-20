---
name: allergenscan-anti-slop
description: Enforces the AllergenScan design identity, Swiss/clinical minimalism, design token discipline, subtraction over addition, mobile-first ergonomics, accessibility, and the mandatory browser-rendered UI review loop. Apply before creating or modifying any UI component, page, or stylesheet.
---

# AllergenScan Anti-Slop Design Guardrails

AllergenScan is a safety-oriented consumer tool, **not** a generic AI SaaS template or dashboard. Read [`DESIGN.md`](../../../DESIGN.md) before modifying any UI.

## Core Design Rules

1. **Identity & restraint:** Swiss information design, Apple Health clarity, Linear precision, pharmaceutical labelling, and public transport signage. Calm, dense where useful, uncluttered.
2. **Use tokens, never arbitrary values:** Reference semantic CSS custom properties from `app/tokens.css` (and mapped Tailwind theme tokens). Do not scatter raw hex codes, random spacing values, or ad-hoc shadows in JSX.
3. **Zero green on safety results:** Deep green (`#285B45` / `#EAF2EC`) is strictly reserved for non-safety UI feedback (e.g., "Preferences saved", "Copied"). Never use green on allergen, halal, cross-contact, or dietary indicators.
4. **Subtraction over addition:**
   - Prefer hairline-divided lists, tables, key-value rows, and whitespace over cards.
   - No nested cards and no repetitive grids of rounded bordered boxes.
   - No empty hero sections, marketing copy, decorative stat tiles, excess pills/badges, or redundant intro headings.
   - No purple/indigo gradients, neon colours, glassmorphism, rainbow palettes, or heavy drop shadows.
5. **Meaningful iconography & zero colour-only states:** Use `lucide-react` (`1.75px` stroke) strictly for meaning (status differentiation, navigation, controls). Never decorate rows or headings with arbitrary icons. Every safety status combines text + icon + border/fill style.
6. **Restrained motion:** Functional transitions only (`150ms`), honouring `prefers-reduced-motion`. No bouncing, floating, pulsing marketing UI, or fake loading percentages.
7. **No fabricated data:** Mock fixtures in development must be visibly labelled as sample data and never masquerade as live Google Places or restaurant information. Never invent ratings, opening times, certifications, or ingredients.
8. **Typography discipline:** `Inter` for UI, `JetBrains Mono` strictly for timestamps, `place_id`, source IDs, and compact provenance tags. Maintain clear hierarchy without oversized headings or unnecessary uppercase.
9. **Mobile-first ergonomics:**
   - Content max width `480px` on mobile, centred readable measure `640px` on desktop.
   - Sticky bottom navigation with **exactly three items**: **Nearby**, **Scan Menu**, **My Allergies**. Settings is accessed separately from the top header.
   - Minimum `44x44px` touch targets; zero horizontal overflow at `320px`, `375px`, `390px`, `430px`, and desktop widths.
10. **Accessibility:** WCAG 2.1 AA contrast (`>= 4.5:1` for text — do not use `#929292` for essential metadata or `#A66B18` small text on `#F8F0DF`; use `#686868` and `#7D4E0F`), visible `:focus-visible` rings, semantic landmarks, and proper ARIA live regions for scan/save feedback.

## Mandatory UI Review Loop

Never declare a UI task complete from JSX alone:
1. Inspect existing code and reuse existing primitives before adding new components.
2. Run the app and inspect the rendered output in a real browser at narrow mobile (`320px`, `375px`, `390px`, `430px`) and desktop (`>= 1024px`) widths.
3. Ask every review question:
   - Is the visual hierarchy immediately obvious?
   - Does every component earn its place, or is something decorative/redundant?
   - Is a card used where a hairline list or divider would be cleaner?
   - Is any information repeated unnecessarily?
   - Are icons purposeful and text-paired?
   - Is the screen comfortable one-handed?
   - Is safety information and uncertainty immediately visible without scrolling through fluff?
   - Is there any green leaking onto a safety status?
4. Remove generic AI-design patterns, fix overflow/contrast/wrapping defects, and re-inspect before finishing.
