# Chip

## Component name

- **Documentation topic:** `Chip`
- **Runtime:** **`Chip`** from **`@freshworks/dew-components`**. **`IChipProps`**, **`TChipType`**: **TypeScript Types**.

## Description

`Chip` is a compact control for **filter criteria, selections, removable tokens, tags, or assignee rows**. It ships in **`capsule`** (pill, default) or **`rectangle`** types, optional **leading avatar** (`avatarUrl`, `avatarName`, `avatarIconName` — precedence **image → icon → initials**), optional **same-line subtext**, optional **× close** (`onClose` + **`closeAriaLabel`**), and boolean states **`selected`**, **`error`**, and **`disabled`**.

Consumers use **`onClick`** (without `disabled`) to make the root keyboard-focusable (`role="button"`, `tabIndex={0}`); Enter and Space activate `onClick`. String labels longer than **`CHIP_LABEL_TRUNCATE_LENGTH` (25)** characters get **`max-width` truncation with a wrapping `Tooltip`** (full label as tooltip content).

Choose `Chip` for scannable discrete values—not primary navigation (`Button`/link), not numeric count chrome (**`Badge`**), not the smaller semantic **`Tag`** when that API fits better.

## Design & content guidelines

Summarized from `DesignAndContentGuidelines.mdx` and aligned with implementation.

### When to use

| Use for                                                          | Avoid for                                              |
| ---------------------------------------------------------------- | ------------------------------------------------------ |
| Selected filters (e.g. “Priority: High”), categories, attributes | Long sentences; chips stay glanceable                  |
| Multi-select lists, recipient-style tokens                       | Primary navigation/actions — use **`Button`** or links |
| Removable entries the user added                                 | Read-only **status** chrome — prefer **`Badge`**       |
| Single discrete values                                           | Grouping unrelated content                             |

### Type: `TChipType` (`capsule` \| `rectangle`)

- **`capsule` (default):** tags, filter bars, multi-select, recipient fields; pill signals selection.
- **`rectangle`:** dense layouts / grids where rectangles match surrounding UI; avatar becomes **square**.

Do **not** mix capsule and rectangle within one chip group.

### Avatar

- Provide **`avatarName`** whenever an avatar is shown (alt on image, SR context per guidelines).
- Prefer **`avatarUrl` + `avatarName`** so initials can fall back if the image fails.
- Use **`avatarIconName`** for categories/entities; do not pair **`avatarUrl`** with **`avatarIconName`** expecting both — image wins.

### Close button

- **`onClose`** renders a real **`<button type="button">`**; clicks **`stopPropagation`** so they do not fire the chip **`onClick`**.
- When **`onClose`** is set, **`closeAriaLabel` is required** — name the item removed (not bare “Close” / “X”).

### States

- **`selected`:** active in a filter/selection group; pair with **`onClick`** to toggle.
- **`error`:** invalid value (e.g. bad email token).
- **`disabled`:** non-interactive, **50% opacity**; root gets **`aria-disabled="true"`**; close button is disabled.

Avoid combining **`selected`** and **`error`** in real UX (mutually exclusive in practice per MDX).

### Content

- Labels: short noun or phrase, **sentence case**, match the represented value.
- **`subtext`:** shorter than the label; qualifiers only (“Admin”, “3 items”), not instructions or errors.

### Accessibility (design + tests)

- Clickable chip: **`role="button"`**, **`tabIndex={0}`**, Enter/Space trigger **`onClick`** (default prevented for those keys).
- Close control is a separate focus target with **`aria-label={closeAriaLabel}`**.
- Truncation: string children **> 25 chars** → tooltip with full text (long-label behavior is covered by automated tests).
- Avatar wrapper is **`aria-hidden`**; meaningful name comes from **`avatarName`** on inner **`Avatar`**.

## TypeScript Types

Exported from `@freshworks/dew-components`:

- **`TChipType`:** `'capsule' | 'rectangle'`
- **`IChipProps`:** discriminated union — if **`onClose`** is provided, **`closeAriaLabel: string`** is **required**; otherwise neither may be passed.

**`IChipBaseProps`** fields (merged into both branches):

| Prop             | Type            | Required | Notes                                                     |
| ---------------- | --------------- | -------- | --------------------------------------------------------- |
| `children`       | `ReactNode`     | yes      | Primary label                                             |
| `type`           | `TChipType`     | no       | Default **`capsule`**                                     |
| `subtext`        | `ReactNode`     | no       | Secondary text; empty/`undefined` skips render            |
| `avatarUrl`      | `string`        | no       | Shows 24×24 **`Avatar`** wrapper when any avatar prop set |
| `avatarName`     | `string`        | no       | Initials fallback + **`alt`** on image                    |
| `avatarIconName` | `string`        | no       | Valid **`Icon`** name; same whitelist as **`Icon`**       |
| `disabled`       | `boolean`       | no       | Default **`false`**                                       |
| `error`          | `boolean`       | no       | Default **`false`**                                       |
| `selected`       | `boolean`       | no       | Default **`false`**                                       |
| `className`      | `string`        | no       | Merged on root **`div`**                                  |
| `style`          | `CSSProperties` | no       | Root inline style                                         |

Inherits **`HTMLAttributes<HTMLDivElement>`** on the root (e.g. `id`, `data-*`, `aria-*`). **`forwardRef<HTMLDivElement, IChipProps>`** attaches the ref to that root.

**Closeable branch:** **`onClose`**, **`closeAriaLabel`** — see tables below.

## Setup

**Prerequisite:** Dew token CSS from **`@freshworks/dew-styles`** is loaded once at app entry — see **general** documentation.

```typescript
import '@freshworks/dew-components/assets/dew-cmp-reset.css';
import '@freshworks/dew-components/assets/dew-cmp-lib.css';
```

```typescript
import { Chip } from '@freshworks/dew-components';
import type { IChipProps, TChipType } from '@freshworks/dew-components';
```

## Examples

### Basic capsule and rectangle with states

```tsx
import { Chip } from '@freshworks/dew-components';

export function ChipTypesAndStates() {
	return (
		<div className='fw-flex fw-flex-col fw-gap-200'>
			<div className='fw-flex fw-flex-wrap fw-gap-100'>
				<Chip type='capsule'>Default capsule</Chip>
				<Chip type='rectangle'>Rectangle</Chip>
			</div>
			<div className='fw-flex fw-flex-wrap fw-gap-100'>
				<Chip selected onClick={() => {}}>
					Selected
				</Chip>
				<Chip error>Unrecognized email</Chip>
				<Chip disabled>Disabled</Chip>
			</div>
		</div>
	);
}
```

### Avatar variants (image, initials, icon)

```tsx
import { Chip } from '@freshworks/dew-components';

export function ChipsWithAvatars() {
	return (
		<div className='fw-flex fw-flex-wrap fw-gap-100'>
			<Chip avatarUrl='/avatars/jane.jpg' avatarName='Jane Doe'>
				Jane Doe
			</Chip>
			<Chip avatarName='Freshworks'>Freshworks</Chip>
			<Chip avatarIconName='Agent' avatarName='Support queue'>
				Support
			</Chip>
		</div>
	);
}
```

### Removable chip with descriptive close label + subtext

```tsx
import { Chip } from '@freshworks/dew-components';

export function RemovableFilterChip() {
	return (
		<Chip subtext='filter' onClose={() => {}} closeAriaLabel='Remove High priority filter'>
			Priority: High
		</Chip>
	);
}
```

### Selectable chip (keyboard)

```tsx
import { useState } from 'react';
import { Chip } from '@freshworks/dew-components';

export function ToggleChip() {
	const [on, setOn] = useState(false);
	return (
		<Chip selected={on} onClick={() => setOn(!on)}>
			Show archived
		</Chip>
	);
}
```

### Long-label truncation tooltip

Depends on **`children`** being a **string** longer than **25 characters** (see **`CHIP_LABEL_TRUNCATE_LENGTH`**).

```tsx
import { Chip } from '@freshworks/dew-components';

export function LongLabelChip() {
	return (
		<Chip style={{ maxWidth: 200 }}>This is a chip label that exceeds twenty-five characters</Chip>
	);
}
```

## Usecases

1. **Filter bar** — `capsule`, optional **`onClose`** + contextual **`closeAriaLabel`**, **`selected`** when active, **`onClick`** to toggle.
2. **Recipient / assignee chips** — **`avatarUrl` + `avatarName`**, optional remove.
3. **Dense data grid** — `type="rectangle"`, shorter labels; avoid mixing shapes in one group.

**Additional scenarios (bullets):** multi-select **`Select`**/`Combobox` token list (parent orchestrates chips), validation errors on pasted tokens (**`error`**), read-only labeled metadata without **`onClose`**.

## Implementation notes (consumer-relevant)

- **`data-testid`:** root **`chip`**, avatar wrapper **`chip-avatar`**, close **`chip-close-button`**.
- **`data-dew`** on root; **`data-type`** reflects **`type`**.
- Inner **`Avatar`**: **`size="xxs"`**, shape **`round`** or **`square`** from **`type`**.
- Tooltip: **`placement="top"`** when truncation applies (string **`children`** only).

## Related

- **`Avatar`**, **`ButtonBase`**, **`Tooltip`**, **`Tag`**, **`Badge`** — compare with **general** documentation conceptual mapping.
