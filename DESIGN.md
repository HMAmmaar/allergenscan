# AllergenScan Design System (`DESIGN.md`)

**Core principle:** *AllergenScan communicates evidence, not assumptions.*

Trust through clarity. Every pixel, label, colour, and layout decision serves one goal: helping people with food allergies and halal dietary requirements read restaurant evidence accurately, honestly, and calmly on a phone screen before they order.

---

## 1. Philosophy & Brand Identity

### Design Direction
AllergenScan draws from **Swiss information design**, **Apple Health clarity**, **Linear precision**, **pharmaceutical patient-information leaflets**, and **public transport signage**.

- **Calm:** Eating out with allergies is already stressful. Visual urgency is reserved exclusively for genuine risk signals (`contains`, `not_halal`, source conflicts).
- **Precise:** Clear taxonomy, consistent wording, explicit provenance, visible timestamps, and zero vague summaries.
- **Trustworthy:** Uncertainty is styled intentionally, never hidden. Missing data looks visibly missing.
- **Uncluttered:** Subtraction over addition. If an element does not improve clarity, usability, trust, or identity, remove it.

### Explicit Anti-Patterns
Never build AllergenScan to look like:
- A generic AI SaaS dashboard or chatbot
- A startup marketing/landing page with hero banners or slogans
- A crypto/fintech app or gaming UI
- A grid of rounded cards decorated with arbitrary icons, gradients, or vanity stats
- Glassmorphism, frosted blurs, neon glows, purple/indigo gradients, rainbow palettes, or heavy drop shadows

---

## 2. Colour Palette & Strict Safety Rules

All colours live as semantic CSS custom properties in [`app/tokens.css`](app/tokens.css). **Never hard-code raw hex values in React components.**

### Base Neutrals & Surfaces

| Token | Value | Role | Contrast Notes |
|---|---|---|---|
| `--color-canvas` | `#FAFAF8` | App background (warm off-white) | Canvas surface |
| `--color-surface` | `#FFFFFF` | Primary panel / row background | Elevated cleanly by hairline border, not shadow |
| `--color-surface-subtle` | `#F4F4F1` | Neutral badge fill, table header, input fill | Soft neutral contrast against `#FFFFFF` |
| `--color-ink-primary` | `#171717` | Primary headings, dish names, body text | ~17.6:1 on `#FFFFFF` (AAA) |
| `--color-ink-secondary` | `#686868` | Secondary copy, addresses, descriptions | ~5.6:1 on `#FFFFFF`, ~5.4:1 on `#FAFAF8` (AA) |
| `--color-ink-muted` | `#929292` | Placeholders, disabled icons, decorative dividers | **Never** use for required metadata or safety text (~3.1:1) |
| `--color-border` | `#E5E5E2` | Standard hairline `1px` divider | Structural separation |
| `--color-border-strong` | `#C8C8C4` | Input borders, outlined controls, panel frames | Interactive affordance |

### Safety Status Accents (WCAG AA >= 4.5:1 for Text)

| Family | Token | Value | Usage | Contrast Check |
|---|---|---|---|---|
| **Red** (`contains`, `not_halal`, hard risk) | `--color-risk-accent` | `#B43D3D` | Icons, left-accent rules, border emphasis | Graphic/UI accent |
| | `--color-risk-text` | `#962D2D` | Badge & warning label text | ~6.5:1 on `#F8EAEA` (AA+) |
| | `--color-risk-surface` | `#F8EAEA` | Tinted background for risk badges/callouts | Paired with `#962D2D` |
| | `--color-risk-border` | `#E7BDBD` | `1px` border around risk badges/callouts | Subtle containment |
| **Amber** (`may_contain`, `potential_concern`, conflict warning) | `--color-caution-accent` | `#A66B18` | Icons, left-accent rules, border emphasis | Graphic/UI accent |
| | `--color-caution-text` | `#7D4E0F` | Small badge & warning label text | ~6.1:1 on `#F8F0DF` (AA+; `#A66B18` alone is ~3.9:1 on `#F8F0DF` so `#7D4E0F` is used for text) |
| | `--color-caution-surface` | `#F8F0DF` | Tinted background for caution badges/callouts | Paired with `#7D4E0F` |
| | `--color-caution-border` | `#E6CE9E` | `1px` border around caution badges/callouts | Subtle containment |
| **Neutral Declared** (`not_declared`, positive-evidence halal) | `--color-neutral-status-text` | `#2F2F2C` | Label text and icon | ~12.1:1 on `#F4F4F1` (AAA) |
| | `--color-neutral-status-surface` | `#F4F4F1` | Neutral tint (never reads as "safe") | Flat non-alarming fill |
| | `--color-neutral-status-border` | `#D8D8D3` | `1px` solid border | Clear edge definition |
| **Unknown** (`unknown`, insufficient data) | `--color-unknown-text` | `#525250` | Label text and icon | ~7.7:1 on `#FFFFFF` (AAA) |
| | `--color-unknown-surface` | `#FFFFFF` + subtle diagonal hatch (`rgba(23,23,23,0.035)`) | Visually incomplete / unverified fill | Distinct texture from declared statuses |
| | `--color-unknown-border` | `#B8B8B2` | `1px` **dashed** border | Structural cue for missing evidence |

### Strict No-Green-on-Safety Rule

> **Hard rule:** Deep green (`#285B45` / `#EAF2EC`) is **strictly forbidden** on any allergen status, halal status, dish indicator, restaurant dietary indicator, or source badge. Green implies "safe" or "approved", which AllergenScan must never claim.

| Token | Value | **Allowed** Uses | **Forbidden** Uses |
|---|---|---|---|
| `--ui-success-accent` | `#285B45` | "Preferences saved", "Link copied", "Data cleared" transient UI feedback | Any allergen status, halal status, cross-contact state, dish or venue badge, checkmark beside food |
| `--ui-success-surface` | `#EAF2EC` | Background of transient non-safety toast/confirmation | Result cards, status pills, dietary summaries |

---

## 3. Typography

- **UI Sans:** `Inter` (`--font-inter`) via `next/font/google`
- **Metadata Mono:** `JetBrains Mono` (`--font-jetbrains-mono`) via `next/font/google` — used strictly for timestamps, `place_id` / source IDs, provenance tags, and version numbers.

| Role | Family | Size | Line Height | Weight | Tracking | Notes |
|---|---|---|---|---|---|---|
| Page title | Inter | `20px` (`1.25rem`) | `26px` | `600` | `-0.02em` | Calm, scannable; no oversized hero titles |
| Section heading | Inter | `15px` (`0.9375rem`) | `22px` | `600` | `-0.01em` | Sentence case; avoid unnecessary uppercase |
| Dish / venue title | Inter | `15px` (`0.9375rem`) | `21px` | `500` | `-0.005em` | Primary scannable list anchor |
| Body copy | Inter | `14px` (`0.875rem`) | `20px` | `400` | `0` | Descriptions, plain-language explanations |
| Supporting / qualifier | Inter | `13px` (`0.8125rem`) | `18px` | `400` | `0` | Source completeness qualifiers, notes |
| Status label | Inter | `12px` (`0.75rem`) | `16px` | `500` | `0` | Always sentence case + paired icon |
| Metadata / source ID | JetBrains Mono | `11px` (`0.6875rem`) | `16px` | `400` | `0` | Timestamps (`2026-12-20`), `place_id`, scope tags |

- Use `tabular-nums` for distances, timestamps, and item counts.
- Minimum readable font size for body/safety explanations is `13px`; `11px`–`12px` is strictly for compact labels and metadata.

---

## 4. Spacing Scale

4px base grid (stick strictly to these steps):

| Token | Value | Common Usage |
|---|---|---|
| `--space-1` | `4px` | Icon-to-label tight gap, inline badge offset |
| `--space-2` | `8px` | Tight vertical grouping inside a row, control gap |
| `--space-3` | `12px` | List row internal padding (compact), horizontal gutter between elements |
| `--space-4` | `16px` | Mobile horizontal page padding, standard row padding, section stack gap |
| `--space-5` | `20px` | Desktop horizontal page padding, panel internal padding |
| `--space-6` | `24px` | Vertical separation between distinct sections |
| `--space-8` | `32px` | Major layout breaks |
| `--space-12` | `48px` | Empty-state breathing room |

---

## 5. Grid & Layout

- **Mobile-first single column:** Never stretch text-heavy dietary evidence across a wide desktop monitor.
- **Content measure:**
  - Mobile max width: `480px` (`--layout-mobile-max`)
  - Desktop centred reading column: `640px` (`--layout-desktop-max`) with warm white `#FAFAF8` surrounding canvas
- **Top header (`52px`):** Minimal bar with app wordmark (`AllergenScan`) on the left (or contextual back arrow on sub-routes) and **Settings** icon/button on the right (`44x44px` tap target).
- **Sticky bottom navigation (`56px` + `env(safe-area-inset-bottom)`):** **Exactly three items**, never more without explicit product reason:
  1. **Nearby** (`MapPin` / `Search`)
  2. **Scan Menu** (`ScanLine` / `Camera`)
  3. **My Allergies** (`ShieldAlert` / `ListChecks`)
- Settings is accessed separately via the top bar — **not** a 4th bottom nav tab.
- **Horizontal scroll is forbidden** at every target width (`320px`, `375px`, `390px`, `430px`, and desktop).

---

## 6. Borders & Radii

Hairline geometry creates precision without visual clutter:

- **Dividers:** `1px solid var(--color-border)` (`#E5E5E2`) between list rows and header/footer edges.
- **Radii:**
  - `--radius-badge`: `4px` (status labels, provenance tags)
  - `--radius-control`: `6px` (buttons, inputs, segmented controls)
  - `--radius-panel`: `8px` (grouped summary panel, conflict callout, upload dropzone)
- **No pill spam:** Avoid `rounded-full` for dense status labels; restrained `4px` rectangles read like pharmaceutical labels and transit signage.
- **Shadows:** Effectively none. Elevation comes from hairline borders and subtle canvas-vs-surface shift (`#FAFAF8` vs `#FFFFFF`). At most a subtle top hairline on the sticky bottom nav.

---

## 7. Iconography

- Library: `lucide-react` exclusively.
- Stroke width: `1.75px` (crisp at `14px`–`20px`).
- **Functional only:** Icons reinforce meaning (status distinction, navigation, input mode, external link, expand/collapse). Never decorate headings, empty rows, or restaurant names with arbitrary icons.
- **Never rely on colour alone:** Every safety status pairs a distinct icon shape + explicit text label + border/surface treatment.

---

## 8. Component Rules (Subtraction Over Addition)

- **Prefer lists, dividers, tables, and whitespace over cards.** A restaurant directory or menu item list is a hairline-divided vertical list on `#FFFFFF` (or `#FAFAF8`), **not** a stack of shadowed rounded boxes.
- **No nested cards.** Never put a bordered card inside a bordered card inside a bordered panel.
- **Maximum one grouped panel per logical unit** (e.g. a single Restaurant Halal Summary panel or a single Source Conflict callout).
- **Avoid repeating identical metadata on every line.** Place shared menu-level provenance (source, `source_completeness`, date checked) in a concise strip at the top of the restaurant/result view, and show per-dish deltas only when they differ or require warning.
- **Every visible label must earn its space.** No redundant section intros ("Here you can view your nearby restaurants!").

---

## 9. Status System

### 9.1 Allergen Statuses (Exact 4)

Never add a 5th status (no `"safe"`, `"free_from"`, `"likely_safe"`, or `"clear"`). Always pair `not_declared` with its separate `source_completeness` qualifier.

| Status | Visual Treatment | Icon (`lucide-react`) | Label Pattern |
|---|---|---|---|
| `contains` | Surface `#F8EAEA`, border `#E7BDBD` (solid), text `#962D2D`, icon `#B43D3D` | `AlertCircle` | `Contains` |
| `may_contain` | Surface `#F8F0DF`, border `#E6CE9E` (solid), text `#7D4E0F`, icon `#A66B18` | `AlertTriangle` | `May contain` |
| `not_declared` | Surface `#F4F4F1`, border `#D8D8D3` (solid), text `#2F2F2C`, icon `#2F2F2C` | `Minus` | `Not declared` + required qualifier (e.g. `Not declared — full official allergen chart` vs `Not declared — menu description only`) |
| `unknown` | Hatched neutral white surface (`.status-unknown-pattern`), border `#B8B8B2` (**dashed**), text `#525250`, icon `#525250` | `HelpCircle` | `Unknown` |

**Qualifier mapping (`source_completeness`):**
- `full_allergen_matrix` → `"full official allergen chart"`
- `ingredient_list` → `"ingredient list"`
- `description_only` → `"menu description only"`
- `none` → `"no usable menu source"`

**Inferred evidence note:** Whenever `evidence_type === "inferred"`, append a visible muted marker `· Inferred` (or plain-language explanation in the evidence row). Inferred evidence can **never** claim an allergen is absent or safe.

### 9.2 Cross-Contact (Separate Row)

Cross-contact is **never** folded into the ingredient allergen status. Render it as its own key-value row:
- `explicit_risk` → Amber caution styling: explicit quoted source statement about shared fryers, utensils, or prep areas.
- `explicit_precaution` → Neutral styling with quote + source date: explicit stated kitchen precaution (still advising staff confirmation).
- `unavailable` → Neutral muted text: **`Cross-contact information unavailable.`**

### 9.3 Halal Statuses (Strictly Separate from Allergens — Zero Green)

Never merge halal and allergen assessments into a single "suitability score" or combined badge.

**Restaurant-level:**

| Status | Visual Treatment | Icon | Label |
|---|---|---|---|
| `fully_halal_verified` | Neutral `#F4F4F1`, solid border `#2F2F2C` (high-clarity ink), text `#171717` | `BadgeCheck` (monochrome, **not green**) | `Fully halal (verified)` + source/date |
| `partially_halal` | Neutral `#F4F4F1`, solid border `#D8D8D3`, text `#2F2F2C` | `Split` | `Partially halal` + scope note |
| `halal_meat_confirmed` | Neutral `#F4F4F1`, solid border `#D8D8D3`, text `#2F2F2C` | `FileCheck` | `Halal meat confirmed` + verification note |
| `not_halal` | Red `#F8EAEA`, solid border `#E7BDBD`, text `#962D2D`, icon `#B43D3D` | `Ban` | `Not halal` |
| `unknown` | Hatched white, **dashed** border `#B8B8B2`, text `#525250` | `HelpCircle` | `Halal status unknown` |

**Dish-level:**

| Status | Visual Treatment | Icon | Label |
|---|---|---|---|
| `halal_verified` | Neutral `#F4F4F1`, solid border `#2F2F2C`, text `#171717` | `BadgeCheck` (monochrome) | `Halal verified` + certifying body/source |
| `halal_ingredients_confirmed` | Neutral `#F4F4F1`, solid border `#D8D8D3`, text `#2F2F2C` | `FileText` | `Halal ingredients confirmed` + source |
| `potential_concern` | Amber `#F8F0DF`, solid border `#E6CE9E`, text `#7D4E0F`, icon `#A66B18` | `AlertTriangle` | `Potential halal concern` + reason |
| `not_halal` | Red `#F8EAEA`, solid border `#E7BDBD`, text `#962D2D`, icon `#B43D3D` | `Ban` | `Not halal` |
| `unknown` | Hatched white, **dashed** border `#B8B8B2`, text `#525250` | `HelpCircle` | `Unknown` |

Every halal status shows or expands to: what was verified, source, branch vs chain scope, date checked, verification level (`formal_certification` vs `restaurant_statement` vs `ingredient_only`), and remaining uncertainty.

### 9.4 Source Conflict Callout

When two sources disagree (e.g. chain website vs branch statement, or third-party listing vs official chart), render a dedicated Amber-bordered callout (`#F8F0DF` / `#E6CE9E`, left accent `#A66B18`) showing **both claims side by side** with their source tier, scope, and date. **Never resolve a contradiction silently.**

### 9.5 Persistent Safety Banner (Mandatory on All Results)

Displayed as a calm, always-visible one-line banner (not a tooltip, not dismissible, not hidden in an accordion) on every Restaurant and Scan Menu result view:

> *"AI-assisted analysis can miss ingredients. Confirm allergens and halal status with restaurant staff."*

### 9.6 Image Rules (Images Are Never Evidence)

- **Restaurant-level photos:** Google Places Photos only, requested via field mask on the Restaurant screen only, never stored long-term, always displayed with required `authorAttributions`.
- **Dish photos:** Only from the restaurant's official menu source or the user's own upload/scan. Must display a visible source label (e.g. `Source: Official menu · Illustrative only`).
- **Visual separation:** Photos must never sit inside or adjacent to a status badge in a way that implies the photo verifies allergens or halal compliance.
- **Equal status prominence:** A dish with a photo and `unknown` status must render with the exact same status size, contrast, border, and vertical prominence as a dish without a photo.
- **No licensed photo:** Show nothing (or a plain neutral label/placeholder). Never fabricate or scrape stock/social photos.

---

## 10. Interaction Patterns

- **Progressive disclosure:** Menu item rows show dish name, concise allergen & halal statuses (separate lines/columns), and key risk flags. Tapping expands quoted source text, ingredient breakdown, cross-contact row, provenance metadata, and remaining uncertainty.
- **Honest states:**
  - *Loading:* Calm inline skeleton rows or subtle progress text describing the step (e.g. `"Reading uploaded menu image…"`). Never show fake percentages.
  - *Empty:* Direct statement + single relevant next action (e.g. `"No menu available for this branch. Scan or upload a menu instead."`).
  - *Error:* Plain explanation of what failed (blocked URL, JS-only site, unreadable photo, timeout, missing API credentials) with clear fallback action. Never pretend analysis succeeded.
- **Motion:** Functional state transitions only (`150ms ease-out` for expand/collapse, active tab, toast). Zero bouncing, floating, or looping decorative animations. Respect `@media (prefers-reduced-motion: reduce)`.

---

## 11. Mobile & PWA Ergonomics

- **Touch targets:** Minimum `44x44px` interactive hit area for every nav tab, back button, toggle, allergen checkbox, and expandable row trigger.
- **One-handed reach:** Primary navigation and primary scan/filter triggers live within thumb reach at the bottom or lower-middle; destructive actions (Clear local data) require explicit confirmation.
- **Responsive test matrix:** `320px`, `375px`, `390px`, `430px` mobile widths, plus desktop (`>= 1024px`).
- **Keyboard & safe areas:** Inputs use appropriate `inputMode`/`autoComplete`; bottom nav respects `env(safe-area-inset-bottom)` and avoids covering focused inputs.
- **Offline honesty:** Cached app shell may explain the device is offline, while clearly stating live restaurant search and menu analysis require an internet connection.

---

## 12. Accessibility (WCAG 2.1 AA)

- All body text, secondary labels, and status labels meet **>= 4.5:1** contrast (`>= 3:1` for large text and UI borders/icons).
- Visible `:focus-visible` ring (`2px solid #171717`, `2px` offset) on every interactive element.
- Semantic HTML landmarks: `<header>`, `<nav aria-label="Primary">`, `<main>`, `<section>`.
- Toggle states use native `<input type="checkbox">`, `<button aria-expanded="...">`, or `role="switch"` with `aria-checked`.
- Scan processing, error messages, and transient "Saved" feedback announce via `aria-live="polite"` / `role="alert"`.
- Zero colour-only communication: icon + text + border style always distinguish every safety state.

---

## 13. Correct vs Incorrect Usage Examples

| # | Incorrect (Do Not Ship) | Correct (AllergenScan Standard) |
|---|---|---|
| 1 | Green pill badge saying `Gluten-Free ✓` or `Safe to eat` on a dish | Neutral `#F4F4F1` badge `Not declared — full official allergen chart` (with `Minus` icon) + separate cross-contact row + staff confirmation reminder |
| 2 | Green checkmark badge saying `Halal Approved` inferred from a dish name like "Chicken Curry" | Dashed-border neutral `Unknown` status (`HelpCircle` icon) explaining no branch-level meat source or certification evidence exists |
| 3 | One merged badge reading `85% Suitable` combining allergens and halal | Two separate rows: **Allergens** (`Contains: Milk`, `Not declared: Peanuts — menu description only`) and **Halal** (`Potential halal concern: unverified chicken source`) |
| 4 | A grid of 20 shadowed rounded cards with stock food photos beside badges | Hairline-divided vertical list; no dish photo unless licensed and explicitly labelled `Illustrative only`, detached from status badges |
| 5 | Silently picking the chain's UK policy over a contradicting branch notice | Amber Source Conflict callout listing both the chain-wide official claim and the branch-specific statement with dates |
| 6 | Wrapping the "AI analysis can miss ingredients" disclaimer inside an info tooltip | Always-visible one-line persistent safety banner on every result screen |
| 7 | Using `#929292` (muted) for source completeness or warning dates | Using `#686868` (`--color-ink-secondary`, 5.6:1 contrast) or `#2F2F2C` for all readable metadata; `#929292` is placeholders/disabled only |
| 8 | Adding a 4th/5th bottom nav tab ("Explore", "Saved", "Profile", "Settings") | Exactly 3 sticky bottom tabs: **Nearby**, **Scan Menu**, **My Allergies**; **Settings** lives in the top header |
