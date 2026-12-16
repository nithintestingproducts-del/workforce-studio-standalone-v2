# InlineMessage

## Component name

- **Documentation topic:** `InlineMessage`
- **Package:** **`InlineMessage`**, **`InlineMessageVariant`** from **`@freshworks/dew-components`**

## Description

`InlineMessage` shows **short, inline feedback** (error, success, warning, info) next to forms, cards, or sections—without blocking the page. Each variant renders a **leading semantic `Icon`**, **separator**, **message region** (`children`), and an optional **`IconButton`** dismiss control when **`onDismiss`** is passed.

v3 **breaking API** (vs legacy): use **`children`** (not **`message`**), **`variant`** (`error` \| `success` \| `warning` \| `info`, not **`type="danger"`**), **`onDismiss`** (not **`showCloseBtn`** + **`onClose(id)`**), optional **`id`**, and **no** **`className`** / **`style`** on the component root (design-system strictness). See **`Docs/MIGRATION.md`** for full migration notes.

## Design & content guidelines

From `DesignAndContentGuidelines.mdx` (distilled):

### When to use vs avoid

| Use for                                  | Avoid for                             |
| ---------------------------------------- | ------------------------------------- |
| Section-level form feedback after submit | Page-level alerts → **`Banner`**      |
| Inline success after save/submit         | Global toasts → **`ToastMessage`**    |
| Warnings near affected content           | Per-field hints → field validation UI |
| Tips beside related content              | Stacking many messages → consolidate  |

### Variants

| Variant       | Meaning                   | Live region                                     |
| ------------- | ------------------------- | ----------------------------------------------- |
| **`error`**   | Failures, blocking issues | **`role="alert"`**, **`aria-live="assertive"`** |
| **`warning`** | Caution, needs attention  | **`role="alert"`**, **`aria-live="assertive"`** |
| **`success`** | Completed actions         | **`role="status"`**, **`aria-live="polite"`**   |
| **`info`**    | Neutral tips (default)    | **`role="status"`**, **`aria-live="polite"`**   |

### Dismiss

Provide **`onDismiss`** only when dismissal makes sense; parent hides/removes the node—component **only invokes the callback**. Do **not** rely on dismiss for unresolved **errors**.

### Content

Concise, actionable copy; outcome first; inline links for next steps when appropriate. Match tone to variant (direct errors, brief success, explicit warnings).

### Accessibility (design)

Dismiss **`IconButton`** must have a clear name—default **`dismissLabel`** is **`"Dismiss"`**; customize when multiple messages compete for SR context.

## TypeScript Types

### `InlineMessageVariant`

`'error' | 'success' | 'warning' | 'info'`

### `IInlineMessageProps`

| Prop               | Type                   | Default     | Description                                           |
| ------------------ | ---------------------- | ----------- | ----------------------------------------------------- |
| **`children`**     | `ReactNode`            | —           | **Required.** Message body (text, rich nodes, links). |
| **`variant`**      | `InlineMessageVariant` | `'info'`    | Sets colors, icon, **`role`**, **`aria-live`**.       |
| **`onDismiss`**    | `() => void`           | —           | When set, renders close **`IconButton`**.             |
| **`dismissLabel`** | `string`               | `'Dismiss'` | **`aria-label`** on dismiss control.                  |
| **`id`**           | `string`               | —           | Root **`div`** id.                                    |
| **`data-testid`**  | `string`               | —           | Forwarded to root for tests.                          |

**Ref:** forwarded to root **`HTMLDivElement`** (`memo` + **`forwardRef`**).

Each variant maps to icons **`CircleError`**, **`CircleCheck`**, **`Warning`**, **`CircleInfo`** with semantic **`Icon`** colors.

## Setup

**Prerequisite:** Dew token CSS from **`@freshworks/dew-styles`** is loaded once at app entry — see **general** documentation.

```typescript
import '@freshworks/dew-components/assets/dew-cmp-reset.css';
import '@freshworks/dew-components/assets/dew-cmp-lib.css';
```

```typescript
import { InlineMessage } from '@freshworks/dew-components';
```

## Examples

### Default informational message

```tsx
import { InlineMessage } from '@freshworks/dew-components';

export function InlineTip() {
	return (
		<InlineMessage variant='info'>
			You can update these settings anytime from your profile.
		</InlineMessage>
	);
}
```

### All variants (layout pattern)

```tsx
import { InlineMessage } from '@freshworks/dew-components';

export function InlineFeedbackStack() {
	return (
		<div className='fw-flex fw-flex-col fw-gap-150'>
			<InlineMessage variant='info'>Neutral guidance.</InlineMessage>
			<InlineMessage variant='success'>Your changes have been saved.</InlineMessage>
			<InlineMessage variant='warning'>
				Your session will expire in 5 minutes. Save your work.
			</InlineMessage>
			<InlineMessage variant='error'>We could not save changes. Try again.</InlineMessage>
		</div>
	);
}
```

### Dismissible with custom test id and label

```tsx
import { useState } from 'react';
import { InlineMessage } from '@freshworks/dew-components';

export function DismissibleBannerRow() {
	const [visible, setVisible] = useState(true);
	if (!visible) return null;
	return (
		<InlineMessage
			variant='success'
			data-testid='save-toast-inline'
			onDismiss={() => setVisible(false)}
			dismissLabel='Dismiss confirmation'
		>
			Invitation sent.
		</InlineMessage>
	);
}
```

### Rich content with inline link

```tsx
import { InlineMessage } from '@freshworks/dew-components';

export function InlineWithLink() {
	return (
		<InlineMessage variant='warning'>
			Check the <a href='/status'>status page</a> for outages in your region.
		</InlineMessage>
	);
}
```

## Usecases

1. **Form section error** — After server rejection, **`variant="error"`**, **`role="alert"`** announces immediately; keep visible until fixed (**omit `onDismiss`** for blocking errors).
2. **Post-save confirmation** — **`variant="success"`** + **`onDismiss`** so users can clear noise; parent removes row on callback.
3. **Contextual warning** — **`variant="warning"`** beside destructive actions or time-bound sessions.

**Additional:** linking remediation (**`Docs/spec.md`** hierarchy); modal-adjacent warnings with **`Modal`** + **`InlineMessage`** composition (see **`Modal`** documentation); scroll-into-view via **`ref`** after submit.

## Test / DOM hooks

- Root: **`data-dew="inline-message"`**
- Close: **`data-testid="inline-message-close-button"`**
- Variant surfaces use **`fw-bg-*-mildest`** background tokens per variant.

## Related

- **`Banner`** — page-level persistent messaging.
- **`ToastMessage`** — transient stacked notifications.
- **`Modal`** — may embed **`InlineMessage`** for settings flows.
- **`Docs/spec.md`**, **`Docs/comparison.md`**, **`Docs/vqa.md`**, **`Docs/MIGRATION.md`** — deeper spec / QA / migration.
