# Badge

## Component name

- **Documentation topic:** `Badge`
- **Runtime:** **`Badge`** from **`@freshworks/dew-components`**. **`IBadgeProps`**, colors, variants: **TypeScript Types**.

## Description

`Badge` is a **small, non-interactive** indicator for **numeric counts** or a **presence dot**. In **count mode** (`count` is defined), it shows a rounded integer (with optional **max truncation** via `{max}+` and **`showZero`** for zero). Without `count`, it renders **dot mode**: a compact red indicator whose **size** is `sm` (default) or `md`.

Use it beside **labels, icons, navigation items**, or similar anchors so users see unread/pending/new cues **without blocking workflow**. Prefer **`Badge`** when the chrome is **numeric or “something new”**. Prefer **`Tag`** for **readable text labels** (filters, statuses, taxonomy) — see **`Tag`** documentation and **general** documentation (Badge vs Tag).

## Design & content guidelines

Summarized from `DesignAndContentGuidelines.mdx`, `Docs/spec.md`, and implementation.

### Badge vs Tag (canonical distinction)

Aligned with **general** documentation and Tag/Badge docs:

| Choose **Badge**                                          | Choose **Tag**                                                           |
| --------------------------------------------------------- | ------------------------------------------------------------------------ |
| Unread counts, queue depths, numeric notification chrome  | Words or short phrases: categories, filters, metadata, status **labels** |
| Dot = “something here / new” without a number             | Removable chips, semantic color as **label** affordance                  |
| Always **paired** with another element for context        | Grouped readable tags; optional **close** (`onClose` + `closeAriaLabel`) |
| **No arbitrary text children** — only count string or dot | **Children** carry the visible text; truncation + tooltip for overflow   |

Neither `Badge` nor `Tag` should replace **primary actions** (use **`Button`**) or **form controls**.

### When to use

- **Use:** unread counts on icons or nav, pending approvals, numerical indicators on tabs or list rows, subtle “updated” cues (often dot).
- **Avoid:** free-form status copy (→ **`Tag`**), clickable targets by themselves (**parent** stays interactive), standalone badges without a host element, decorative counts already announced elsewhere (then **`aria-hidden`**).

### Mode selection

- **Dot mode** — `count` **omitted**: small bordered red dot (`size`: `sm` default, `md` larger). Good when exact quantity does not matter.
- **Count mode** — **`count`** set: renders digits; **`max`** caps display as **`"${max}+"`** (library default **`max`** = **99**). **`showZero`** shows **`0`**; otherwise **`0`** and **negative** rounded values **do not render** (nothing returned).

### Color and emphasis (count mode only)

| `color`             | Role                                    |
| ------------------- | --------------------------------------- |
| `primary` (default) | Standard / general notifications        |
| `critical`          | Urgent, errors                          |
| `success`           | Positive / completed queues             |
| `neutral`           | Low-emphasis informational              |
| `outlined`          | Minimal emphasis — **bordered surface** |

- **`inverse`:** pastel fill + contrasting text on **non-outlined** colors (use on tinted bars and panels). **`outlined`** + **`inverse`:** implementation **does not apply** inverse palettes (stays outlined surface styling per tests).

### Variant (count mode)

- **`default`:** ~20px-tall capsule; typography and padding per spec/CSS classes.
- **`superscript`:** compact ~18px-tall **pill/circle** with **white ring** (`border-inverse`). If **`color="outlined"`** is combined with **`superscript`**, implementation **forces** solid **`primary`** fill styling (no outlined superscript).

### Dot size

- **`sm`** (default): ~6×6px footprint in tests (**`fw-size-[6px]`**).
- **`md`:** ~8×8px (**`fw-size-[8px]`**). Ignored whenever **`count`** is set.

### Interaction and presentation

Badges **do not** take focus or handle clicks; parent controls handle keyboard and activation. Compose with **`relative`** / **`absolute`** Tailwind utilities (`fw-relative`, `fw-absolute`, `fw-top-0`, `fw-end-0`) for overlays on icons — **RTL:** prefer **`start`/`end`**-relative positioning in consuming layouts.

### Accessibility

- Root is **`span`**; **`HTMLAttributes<HTMLSpanElement>`** spread on the badge (e.g. **`aria-label`**, **`aria-hidden`**, **`data-testid`**, **`title`**).
- For **meaningful counts**, expose a descriptive name (**`aria-label="12 pending approvals"`**), not raw **`"12"`**.
- Decorative duplication: wrap with **`aria-hidden="true"`** when the adjacent control already exposes the same information.
- Optional **`role="status"`** for live regions is a **composition** decision in the host (guidelines/spec mention), not enforced by **`Badge`** itself.

### Content and typography (count mode)

Numerals only (strings come from **`Math.round(count)`** and truncation). Prefer short mental models: users see **`99+`**, not unbounded widths. Dot mode carries **no** text — meaning must live on the paired element.

## TypeScript Types

- **`BadgeColor`:** `'primary' | 'critical' | 'success' | 'neutral' | 'outlined'`
- **`BadgeDotSize`:** `'sm' | 'md'`
- **`BadgeVariant`:** `'default' | 'superscript'`

**`IBadgeProps`** extends **`HTMLAttributes<HTMLSpanElement>`** with:

| Prop        | Type                | Default     | Description                                                                                           |
| ----------- | ------------------- | ----------- | ----------------------------------------------------------------------------------------------------- |
| `count`     | `number` \| omitted | dot mode    | When **defined**, enables count mode. Value is **`Math.round`ed**.                                    |
| `max`       | `number`            | `99`        | Truncation threshold; exceeded values show **`"${max}+"`**.                                           |
| `showZero`  | `boolean`           | `false`     | If true, **`0`** renders; still no render for negatives.                                              |
| `color`     | `BadgeColor`        | `'primary'` | Count mode colors; dot mode ignores.                                                                  |
| `inverse`   | `boolean`           | `false`     | Softer semantic fills — **ignored** for **`outlined`** and when **superscript overrides `outlined`**. |
| `variant`   | `BadgeVariant`      | `'default'` | **`superscript`** compact ring style (count mode).                                                    |
| `size`      | `BadgeDotSize`      | `'sm'`      | Dot dimensions only; ignored when `count` is set.                                                     |
| `className` | `string`            | —           | Merged onto root `span`.                                                                              |
| `style`     | `CSSProperties`     | —           | Applied to root.                                                                                      |
| `id`        | `string`            | —           | Explicit `id` passthrough alongside `...rest`.                                                        |

All **standard span attributes** (e.g. `aria-*`, `data-*`, `role`) pass through **`...rest`** on the rendered root(s).

No **`ref`** forward in implementation — **`ref`** is **not** a supported prop unless the package API changes.

## Setup

**Prerequisite:** Dew token CSS from **`@freshworks/dew-styles`** is loaded once at app entry — see **general** documentation.

```typescript
import '@freshworks/dew-components/assets/dew-cmp-reset.css';
import '@freshworks/dew-components/assets/dew-cmp-lib.css';
```

Component:

```typescript
import { Badge } from '@freshworks/dew-components';
import type { ComponentProps } from 'react';

type BadgeProps = ComponentProps<typeof Badge>;
```

Apply a **single** Dew theme class on an ancestor: **`dew-light-theme`**, **`dew-dark-theme`**, or **`dew-system-theme`**. Tests cover **dark-theme** inverse **primary** count classes.

## Examples

### Dot badges (default and medium size)

```tsx
import { Badge } from '@freshworks/dew-components';

export function DotBadges() {
	return (
		<div className='fw-flex fw-items-center fw-gap-200'>
			<Badge />
			<Badge size='md' />
		</div>
	);
}
```

### Count colors — default and inverse surfaces

```tsx
import { Badge } from '@freshworks/dew-components';

export function BadgeColorMatrix() {
	return (
		<div className='fw-flex fw-flex-col fw-gap-150'>
			<div className='fw-flex fw-flex-wrap fw-gap-150'>
				<Badge count={5} color='primary' />
				<Badge count={12} color='critical' />
				<Badge count={8} color='success' />
				<Badge count={3} color='neutral' />
				<Badge count={2} color='outlined' />
			</div>
			<div className='fw-flex fw-flex-wrap fw-gap-150 fw-rounded-medium fw-bg-info-mildest fw-p-200'>
				<Badge count={5} color='primary' inverse />
				<Badge count={12} color='critical' inverse />
				<Badge count={8} color='success' inverse />
				<Badge count={3} color='neutral' inverse />
				<Badge count={99} color='outlined' inverse />
			</div>
		</div>
	);
}
```

### Max truncation and custom ceiling

```tsx
import { Badge } from '@freshworks/dew-components';

export function BadgeTruncation() {
	return (
		<div className='fw-flex fw-flex-wrap fw-gap-150'>
			<Badge count={150} />
			<Badge count={150} max={50} />
		</div>
	);
}
```

### Zero visibility (`showZero`)

```tsx
import { Badge } from '@freshworks/dew-components';

export function BadgeZeroExamples() {
	return (
		<div className='fw-flex fw-flex-wrap fw-gap-150 fw-items-center'>
			<Badge count={0} />
			<Badge count={0} showZero />
		</div>
	);
}
```

### Superscript counts (icon corners)

Compact variant for icon corners — position with **`className`** on a **`relative`** parent.

```tsx
import { Badge } from '@freshworks/dew-components';

export function IconSuperscriptBadges() {
	return (
		<div className='fw-flex fw-flex-wrap fw-gap-300 fw-items-start'>
			<span className='fw-relative fw-inline-flex'>
				<span
					className='fw-inline-flex fw-size-[24px] fw-items-center fw-justify-center fw-rounded-medium fw-bg-neutral-mild'
					aria-hidden
				>
					·
				</span>
				<Badge
					count={12}
					color='critical'
					variant='superscript'
					className='fw-absolute fw-top-[-4px] fw-end-[-4px]'
					aria-label='12 unread messages'
				/>
			</span>
			<span className='fw-relative fw-inline-flex'>
				<span
					className='fw-inline-flex fw-size-[24px] fw-items-center fw-justify-center fw-rounded-medium fw-bg-neutral-mild'
					aria-hidden
				>
					·
				</span>
				<Badge
					count={100}
					color='critical'
					variant='superscript'
					className='fw-absolute fw-top-[-4px] fw-end-[-4px]'
					aria-label='99 or more notifications'
				/>
			</span>
		</div>
	);
}
```

### Outlined count plus superscript dot

**Outlined** count with a dot anchored at **`top/end`** (absolute **`Badge`** over an **`IconButton`** or icon shell).

```tsx
import { Badge } from '@freshworks/dew-components';

export function OutlinedCountWithDot() {
	return (
		<div className='fw-relative fw-inline-flex'>
			<Badge count={2} color='outlined' aria-label='2 items' />
			<Badge className='fw-absolute fw-top-0 fw-end-0' aria-hidden />
		</div>
	);
}
```

### Native HTML attributes

```tsx
import { Badge } from '@freshworks/dew-components';

export function LabeledBadge() {
	return (
		<Badge
			count={8}
			data-testid='notifications-badge'
			aria-label='8 notifications'
			title='Unread count'
		/>
	);
}
```

## Usecases

1. **Bell / inbox icons** — `variant="superscript"` + **`critical`** or **`primary`**, **`className`** for corner offset, **`aria-label`** describing unread semantics; parent **`button`** provides name if not redundant.
2. **Nav or tab rails** — `count` **`default`** variant, **`neutral`**/**`outlined`** for low noise; **`inverse`** when the shelf uses brand-tint fills.
3. **Tables or filter bars** — inline **`Badge count={n}`** beside a textual label (**`gap`** ~`4px`/token spacing per guidelines); use **`aria-hidden`** on badge if the column header already announces the count.

**Additional scenarios (bullets):** workspace switcher unread totals, “pending approvals” queue on a **`TopNavigation`** item, SLA breach counts with **`critical`**, **dot-only** cue on avatar stacks (combine with **`Avatar`** in parent layouts).

## Implementation notes (consumer-relevant)

- **`data-dew`** on rendered roots for design-system styling hooks.
- **Decimal counts:** **`Math.round`** before display/rules (tests: `4.6` → **`5`**).
- **Multi-digit pills:** outer span uses **`fw-px-100`** horizontal padding (`default` variant) per tests; **`superscript`** uses **`fw-px-50`**.
- **`inverse`:** implementation sets inverse token classes only when **not outlined** (`useInverse = inverse && !isOutlined`).
- Spec **Section 14** references legacy export names **`badgeVariants` / `BadgeProps`**. The supported public API is **`{ Badge }`** from **`@freshworks/dew-components`**; do not depend on spec-only helper names that are not part of the published package.

## Related

- **`Tag`** — text-first chips/metadata; **`Badge`** — numeric/dot chrome.
- **Parent **`Button`** / **`IconButton`** / nav links** — provide interaction and programmatic name when wrapping dot/count badges.
