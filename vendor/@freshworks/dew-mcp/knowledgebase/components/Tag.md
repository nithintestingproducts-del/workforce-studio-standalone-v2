# Tag

## Component name

- **Documentation topic:** `Tag`
- **Runtime:** **`Tag`** from **`@freshworks/dew-components`**. **`ITagProps`**, **`TTagVariant`**: **TypeScript Types**.

## Description

`Tag` renders a compact labeled chip for **categorization, filters, metadata, or status**. It supports six **visual variants** (semantic coloring), an optional **leading icon** (whitelist **`IconName`**; **14×14px** frame with a **12px** glyph target via **`Icon`** **`size="xs"`**), optional **removal** via a close button, and **automatic ellipsis + tooltip** when the label overflows.

Use it for short labels users scan in groups—not for primary actions, navigation, or long copy. Prefer **`Tag`** over **`Button`** when the UI is **labeling or removing filters**, **read-only categorization**, or **status metadata**—not for committing an action.

## Design & content guidelines

Summarized from `DesignAndContentGuidelines.mdx` and aligned with implementation.

### When to use

- **Use:** categorization, metadata, status, filter chips, removable selections.
- **Avoid:** primary actions (use `Button`), navigation, form controls, long descriptive text.

### Variants (`TTagVariant`)

| Variant  | Meaning / use              | Visual (per guidelines)          |
| -------- | -------------------------- | -------------------------------- |
| `blue`   | Info                       | Blue filled, light text          |
| `green`  | Success                    | Green/teal filled, light text    |
| `yellow` | Warning                    | Yellow/orange filled, dark text  |
| `red`    | Error / critical           | Red/coral filled, dark text      |
| `gray`   | Neutral / archived         | Gray filled, dark text           |
| `normal` | General metadata (default) | Outlined, transparent background |

Default variant is **`normal`**.

### Icon

- Optional **leading** icon via `iconName` (must be a valid `IconName` from the **`ICON_NAMES`** whitelist exported by `@freshworks/dew-components`; unknown or empty strings are ignored and no icon renders).
- Layout: **14×14px** flex cell for the leading icon; **`Icon`** uses **`size="xs"`** with colors from variant tokens (**14×14** frame, **12** glyph target).
- If the icon is meaningful (not purely decorative), pass **`iconAriaLabel`** so the `Icon` receives an accessible name.

### Close button

- Passing **`onClose`** renders a **`type="button"`** control with `CrossSmall` icon.
- **TypeScript:** when `onClose` is provided, **`closeAriaLabel` is required** on `ITagProps`.
- **Content:** labels should describe what is removed (e.g. `Remove filter: High priority`), not bare `"Close"` or `"×"` (see guidelines).
- **Behavior:** click **`stopPropagation()`** so parent click handlers do not fire when dismissing.

### Truncation & tooltip

- When the label’s text overflows its box, the component wraps the tag in **`Tooltip`** with **`content={children}`** (full text).
- **`tooltipPlacement`** (default `'top'`) and **`tooltipShiftEnabled`** (default `true`) are forwarded to `Tooltip` for placement and flip/shift near viewport edges.

### Content

- Labels: **short**, noun or short phrase; prefer **sentence case**; proper nouns and brands capitalized per rules in MDX.
- Avoid long sentences; truncation is a fallback, not the primary UX.

### Accessibility (design + tests)

- Root is a **`span`**; standard HTML/ARIA attributes on the root are forwarded (`aria-*`, `id`, `data-*`, etc.).
- Close control must have a clear **`aria-label`** via `closeAriaLabel`.
- Close button is focusable; keyboard interaction is via native button behavior (tests exercise focus and activation).
- Truncation: full string exposed through tooltip when truncated.

### Tag vs Badge (migration context)

`Docs/comparison.md` compares legacy **EX/CX Badge** to Dew **`Tag`**. That doc sometimes says **`icon`**; the **only supported leading-icon prop in code is `iconName`** (`IconName` / `ICON_NAMES`). Dew **`Badge`** is a separate component—use **general** documentation and the **`Badge`** documentation when the UI is numeric/count chrome, not filter chips.

### Spec / docs note

`Docs/spec.md` and `Docs/comparison.md` may say **`icon`**; the **public API is `iconName`** (`IconName` / **`ICON_NAMES`**).

### Typography and tokens

- Label typography: **`fw-text-xs`**, **`fw-font-medium`** on the outer shell.
- Colors: label text uses **semantic text tokens**; **leading** icon uses variant **`--color-icon-semantic-*`** / **`--color-icon-primary`**; **close** icon uses **`--color-icon-primary`**.
- **Single fixed height:** **20px**—there are **no size props**; do not infer multiple sizes from design files unless a future release adds them.

### Close button accessible name (content)

Per `DesignAndContentGuidelines.mdx`, prefer labels that name what is removed, e.g. `Remove filter: [name]`, `Deselect [option]`, not bare `Close` or `×`. TypeScript still requires **`closeAriaLabel`** whenever **`onClose`** is set.

## TypeScript Types

Exported from `@freshworks/dew-components`:

- **`TTagVariant`:** `'blue' | 'green' | 'yellow' | 'red' | 'gray' | 'normal'`
- **`ITagProps`:** discriminated union:
  - **Closeable:** `onClose: (e: MouseEvent<HTMLButtonElement>) => void` and **`closeAriaLabel: string`** (required).
  - **Non-closeable:** `onClose` and `closeAriaLabel` must not be passed.

Base fields (from `ITagBaseProps`, merged into both branches):

| Prop                  | Type            | Required | Description                                                                 |
| --------------------- | --------------- | -------- | --------------------------------------------------------------------------- |
| `children`            | `ReactNode`     | yes      | Visible label.                                                              |
| `variant`             | `TTagVariant`   | no       | Default `'normal'`.                                                         |
| `iconName`            | `IconName`      | no       | Leading icon; must be whitelisted.                                          |
| `iconAriaLabel`       | `string`        | no       | Passed to `Icon` as `ariaLabel` when icon is shown.                         |
| `tooltipPlacement`    | `TPlacement`    | no       | Truncation tooltip placement; default `'top'`.                              |
| `tooltipShiftEnabled` | `boolean`       | no       | Default `true`.                                                             |
| `className`           | `string`        | no       | Merged onto root `span`.                                                    |
| `style`               | `CSSProperties` | no       | For `variant === 'normal'`, merged with boundary border token inline style. |

Also inherits appropriate **`HTMLAttributes<HTMLSpanElement>`** except native **`variant`** (omitted to avoid DOM collision).

**Ref:** `forwardRef<HTMLSpanElement, ITagProps>` — ref attaches to the root `span`.

## Setup

**Prerequisite:** Dew token CSS from **`@freshworks/dew-styles`** is loaded once at app entry — see **general** documentation.

```typescript
import '@freshworks/dew-components/assets/dew-cmp-reset.css';
import '@freshworks/dew-components/assets/dew-cmp-lib.css';
```

```typescript
import { Tag, ICON_NAMES } from '@freshworks/dew-components';
import type { ITagProps, TTagVariant, IconName } from '@freshworks/dew-components';
```

Valid `iconName` values are the `IconName` union; at runtime the component checks membership in **`ICON_NAMES`**.

## Examples

### Variants and default

```tsx
import { Tag } from '@freshworks/dew-components';

export function TagVariantShowcase() {
	return (
		<div className='fw-flex fw-flex-wrap fw-gap-200'>
			<Tag variant='blue'>Info</Tag>
			<Tag variant='green'>Success</Tag>
			<Tag variant='yellow'>Warning</Tag>
			<Tag variant='red'>Error</Tag>
			<Tag variant='gray'>Archived</Tag>
			<Tag variant='normal'>Normal</Tag>
		</div>
	);
}
```

### Leading icon and closable tag

```tsx
import { Tag } from '@freshworks/dew-components';

export function TagWithIconAndClose() {
	return (
		<Tag
			variant='green'
			iconName='Tick'
			iconAriaLabel='Success'
			onClose={() => {}}
			closeAriaLabel='Remove tag: Completed'
		>
			Completed
		</Tag>
	);
}
```

### Truncation, tooltip placement, and width constraint

Long `children`, `maxWidth` via `style`, and close affordance—truncation + tooltip when text overflows.

```tsx
import { Tag } from '@freshworks/dew-components';

export function TruncatedTag() {
	return (
		<Tag
			variant='blue'
			style={{ maxWidth: 150 }}
			tooltipPlacement='top'
			tooltipShiftEnabled
			onClose={() => {}}
			closeAriaLabel='Remove tag'
		>
			This is a very long label that will be truncated
		</Tag>
	);
}
```

### Root attributes (a11y / test hooks)

```tsx
import { Tag } from '@freshworks/dew-components';
import { useRef } from 'react';

export function TagWithRefAndAria() {
	const ref = useRef<HTMLSpanElement>(null);
	return (
		<Tag ref={ref} id='status-tag' aria-describedby='tag-help' className='custom-class'>
			Active
		</Tag>
	);
}
```

## Usecases

1. **Filter chips** — `normal` or semantic variant, `onClose` + specific `closeAriaLabel` including filter name; optional `iconName` for category.
2. **Status row** — filled variants (`blue`/`green`/…) without close when read-only.
3. **Dense tables or lists** — short labels; rely on truncation + tooltip only when width constrained.

**Additional scenarios (no full examples):** multi-select tag list inside a `Select`-like control (composition in parent), “archived” / “draft” metadata on records, inline remediation tags next to `InlineMessage`.

## Implementation notes (consumer-relevant)

- **`data-testid`:** root `'tag'`, icon wrapper `'tag-icon'`, close `'tag-close-button'`.
- **`data-variant`:** reflects `variant`.
- **`data-dew`:** present on root for Dew styling hooks.
- **`normal` variant:** inline style includes `var(--color-boundary-border-mildest)` for border (see tests).
- **Icon guard:** empty or non-whitelist `iconName` → no leading icon.

## Related

- **`Tooltip`** — used internally when truncated.
- **`Icon`** — leading and close icons.
- Form compound fields: use **`InputField`** / **`TextField`** family, not `Tag`, for editable values.
