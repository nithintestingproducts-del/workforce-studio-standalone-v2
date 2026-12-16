# Toggle

## Component name

- **Documentation topic:** `Toggle`
- **Runtime import:** **`Toggle`** from **`@freshworks/dew-components`**. **`IToggleProps`** is documented under **TypeScript Types**.

## Description

**Toggle** is a binary **`role="switch"`** control for settings that flip **on or off** immediately (no separate “Apply”). It supports **small** and **large** sizes, optional **label** and **subtext**, disabled state, and correct labeling for screen readers (**`aria-labelledby`**, **`aria-describedby`**, or **`aria-label`**).

Use for persistent preferences (notifications, dark mode, feature flags). Use **Checkbox** for multi-select lists or unclear “select vs commit” patterns; use **TextButton** for one-off actions.

## Design & content guidelines

Distilled from `Toggle/DesignAndContentGuidelines.mdx`.

### When to use

- **Use:** preferences, feature enable/disable, persistent on/off state.
- **Avoid:** one-time actions, destructive confirmations, form submit affordances.

### Size

- **Large:** primary settings, standalone controls, comfortable touch targets.
- **Small:** dense tables, lists, cards, repeated secondary toggles.

### Label and layout

- Prefer a **visible `label`**; use **`subtext`** only when “on” needs clarification.
- Keep the control **next to** what it affects; group related toggles.
- **Label-free** toggles are allowed only when context is obvious; you **must** supply **`aria-label`** (see Content).

### Disabled

Use when the option does not apply or cannot be changed; keep visible rather than hiding.

### Content

- **Labels** describe the **on** state as a short statement: “Enable notifications”, “Dark mode”, “Auto-save” — not “Turn on…”.
- **`subtext`:** clarifies scope or meaning without repeating the label.
- **`aria-label` (no visible label):** same wording principles as labels — e.g. **`"Enable notifications"`**, not **`"Notifications toggle"`**.

### Accessibility (design)

Every switch needs a clear name (visible or announced). Optional **`aria-describedby`** can reference external help when there is no **`subtext`**.

## TypeScript Types

Use **`React.ComponentProps<typeof Toggle>`** when you need an explicit props variable type.

### `IToggleProps`

| Prop                   | Required | Default   | Notes                                                                                                                                      |
| ---------------------- | -------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| **`checked`**          | yes      | —         | Controlled on/off state.                                                                                                                   |
| **`onChange`**         | yes      | —         | `(checked: boolean) => void`.                                                                                                              |
| **`size`**             | no       | `'large'` | `'small' \| 'large'`.                                                                                                                      |
| **`disabled`**         | no       | `false`   | Sets **`disabled`** and **`aria-disabled`** on the switch.                                                                                 |
| **`label`**            | no       | —         | Visible label; switch uses **`aria-labelledby`**.                                                                                          |
| **`subtext`**          | no       | —         | Shown under the label; wires **`aria-describedby`** to subtext id when both label and subtext exist.                                       |
| **`aria-label`**       | no       | —         | Required naming when **`label`** is omitted. Ignored when **`label`** is set.                                                              |
| **`aria-describedby`** | no       | —         | Extra description id when **`subtext`** is not used alone with label (see implementation merge rules).                                     |
| **`className`**        | no       | —         | Applies to **root** **`div`** when **`label`** is set; applies to **`button`** wrapper when label-free (implementation detail for layout). |
| **`id`**               | no       | —         | **`useId`** fallback when omitted.                                                                                                         |

Keyboard: **Space** and **Enter** toggle when not disabled.

## Setup

**Prerequisite:** Dew token CSS from **`@freshworks/dew-styles`** is loaded once at app entry — see **general** documentation.

```typescript
import '@freshworks/dew-components/assets/dew-cmp-reset.css';
import '@freshworks/dew-components/assets/dew-cmp-lib.css';
```

```typescript
import { Toggle } from '@freshworks/dew-components';
```

## Examples

### Controlled default (label-free)

```tsx
import { useState } from 'react';
import { Toggle } from '@freshworks/dew-components';

export function NotifySwitch() {
	const [on, setOn] = useState(false);
	return <Toggle checked={on} onChange={setOn} aria-label='Enable notifications' size='large' />;
}
```

### Label and subtext (large)

```tsx
import { useState } from 'react';
import { Toggle } from '@freshworks/dew-components';

export function ProductUpdates() {
	const [on, setOn] = useState(true);
	return (
		<Toggle
			checked={on}
			onChange={setOn}
			label='Product updates'
			subtext='Get notified when new features are released.'
		/>
	);
}
```

### Small dense row

```tsx
import { useState } from 'react';
import { Toggle } from '@freshworks/dew-components';

export function CompactRow() {
	const [on, setOn] = useState(false);
	return (
		<Toggle
			checked={on}
			onChange={setOn}
			size='small'
			label='Product updates'
			subtext='Get notified when new features are released.'
		/>
	);
}
```

### Disabled on state

```tsx
import { Toggle } from '@freshworks/dew-components';

export function LockedToggle() {
	return <Toggle checked disabled label='Enable notifications' onChange={() => undefined} />;
}
```

### Long label + subtext in a max-width column

```tsx
import { useState } from 'react';
import { Toggle } from '@freshworks/dew-components';

export function AnalyticsSetting() {
	const [on, setOn] = useState(false);
	return (
		<div className='fw-max-w-[360px]'>
			<Toggle
				checked={on}
				onChange={setOn}
				label='Collect anonymous usage analytics to help improve product quality'
				subtext='This does not include personal content and can be turned off anytime.'
			/>
		</div>
	);
}
```

## Usecases

### 1. Settings page section

Use **large** toggles with **`label`** + optional **`subtext`**; group related items and keep copy outcome-focused.

### 2. Table or list row

Use **small** size; keep **`label`** short or use adjacent column text plus **`aria-label`** if the table supplies the name.

### 3. Permission or plan-gated feature

**`disabled={true}`** when unavailable; surface **why** elsewhere (helper text, **InlineMessage**, upgrade prompt), not only on hover.

### Additional ideas

- Pair with external validation messages via **`aria-describedby`**.
- Mirror checked state from server-loaded preferences (controlled pattern).
