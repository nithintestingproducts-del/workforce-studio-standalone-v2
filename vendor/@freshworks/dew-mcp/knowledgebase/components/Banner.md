# Banner

## Component name

- **Documentation topic:** `Banner`
- **Runtime:** **`Banner`** from **`@freshworks/dew-components`**. **`IBannerProps`** and message shapes: **TypeScript Types**.

## Description

`Banner` shows a **full-width, persistent** strip for **system- or page-level** notices: announcements, cautionary warnings, or critical errors. Content is supplied only through **`message`** (a single object or a non-empty tuple of multi-message items); semantics and chrome (**info** / **warning** / **error**) drive icon, color tokens, and live-region behavior.

Use it when users must **stay aware** of a condition while continuing work—not for transient success feedback (**`ToastMessage`**), field validation (**`InlineMessage`** near inputs), or stacking many unrelated banners (prefer **one** banner with a **multi-message** array and **View more** when applicable). Optional **`onClose`** adds a dismiss control; **`moreMessagesLabel`** plus an array of **two or more** messages enables a **View more** link-style control that opens a **`Modal`** listing the remaining rows as **`InlineMessage`** items.

## Design & content guidelines

Distilled from **`DesignAndContentGuidelines.mdx`** (same rules as the design system; no Storybook-only imports here).

### When to use

Use **`Banner`** for **page-level** or **section-level** status that changes how the user can continue (session or auth, maintenance, outages, validation that blocks the view, feature availability). Prefer **`ToastMessage`** for one-off success, **`InlineMessage`** next to fields for field errors, and normal body copy for content that is not an alert.

| Prefer Banner for                                 | Avoid Banner for                           |
| ------------------------------------------------- | ------------------------------------------ |
| Session or auth status (e.g. session expired)     | Inline validation or field-level errors    |
| Product-wide or feature status (e.g. maintenance) | One-time success or confirmation (toast)   |
| Blocking or important notices before continuing   | Decorative or non-urgent tips              |
| Persistent alerts until acknowledged or resolved  | Content that belongs in the main page body |

### Variant

| Situation                                                                     | Variant       |
| ----------------------------------------------------------------------------- | ------------- |
| Neutral, non-urgent information (feature tip, FYI)                            | **`info`**    |
| Important notice that does not block usage (deprecation, upcoming change)     | **`warning`** |
| Critical issue affecting functionality or data (save failed, session expired) | **`error`**   |

### Message and layout

- Prefer **one** banner per screen or section; do **not** stack unrelated banners—use a **multi-message** **`message`** array with **`moreMessagesLabel`** when several related alerts share context.
- Let the banner span the **full width** of its container; avoid nesting inside narrow cards when the notice applies to the whole view.
- Keep **`content`** short (about one to two sentences). Use rich nodes (links, a single control) only when the user needs a **clear** next step.

### Multiple messages

When several **related** system-level alerts apply at once, pass a **non-empty array** of **`IBannerMessageMulti`** rows (each needs **`id`**). The **first** row drives the main strip; with **`moreMessagesLabel`** set, a **View more** control opens a dialog for the rest. Without **`moreMessagesLabel`**, no View more or dialog is shown.

- Order rows by **severity** (most critical first).
- Write **`moreMessagesLabel(count)`** with **count and context** (e.g. “View 3 more alerts”), not vague “View more”.
- Set **`moreMessagesTitle`** when the default **“Alerts”** is too generic (e.g. “System notifications”).
- Use **`onMessageDismiss`** only when individual rows in the dialog may be dismissed; **you** must update **`message`** state to remove that **`id`**. Do not make every row dismissible if some require resolution first.

### Placement

Place the banner at the **top of the viewport** or the **top of the content area** it applies to so it is seen before the user continues. Keep it visually and semantically tied to that region.

### Dismissible (`onClose`)

Provide **`onClose`** when the user may dismiss after reading (informational or acknowledged warnings). **Omit** **`onClose`** when the issue is **blocking** or must remain visible until fixed (critical errors, forced re-auth).

### Accessibility (design)

| Variant       | `role`   | `aria-live` | Behavior                                           |
| ------------- | -------- | ----------- | -------------------------------------------------- |
| **`info`**    | `status` | `polite`    | Announced after current speech; does not interrupt |
| **`warning`** | `alert`  | `assertive` | Interrupts immediately                             |
| **`error`**   | `alert`  | `assertive` | Interrupts immediately                             |

Message copy must remain understandable **without** relying only on color or icon.

### Content

- **Message writing:** Lead with outcome or required action; use plain language; phrase around the system (“We couldn’t save…”) rather than blaming the user; include a next step when action is required.
- **Rich content:** At most **one** primary link or button when needed; avoid multiple competing CTAs; every control needs a clear accessible name (not “Click here”).
- **Multi-message copy:** Pluralize **`moreMessagesLabel`** correctly; align **`moreMessagesTitle`** with what appears in the dialog.
- **Tone:** **`info`** — neutral; **`warning`** — direct, cautionary; **`error`** — clear, serious.

### Layout and strict surface (implementation-aligned)

Height grows with wrapped text; icon stays aligned to the start when content wraps. There is **no** `className`, `style`, or arbitrary HTML passthrough on the banner root—wrap in a layout container for margins or width. Main close control uses **`IconButton`** + **`Tooltip`** when **`onClose`** is set (**`closeButtonAriaLabel`**). Multi-message dialog rows use **`InlineMessage`** dismiss patterns when **`onMessageDismiss`** is wired.

## TypeScript Types

**`IBannerProps`** combines **`message`** (**`IBannerMessageSingle`** or a non-empty **`IBannerMessageMulti`** tuple) with layout props. **`BannerModal`** is used inside the implementation for multi-message rows—apps render **`Banner`** only.

### `IBannerMessageSingle`

Use when **`message`** is a **single object**.

| Field     | Type                             | Required | Notes                                                                    |
| --------- | -------------------------------- | -------- | ------------------------------------------------------------------------ |
| `variant` | `'info' \| 'warning' \| 'error'` | Yes      | Drives colors, icon, **`role`**, and **`aria-live`** on the banner root. |
| `content` | `ReactNode`                      | Yes      | Plain text, JSX (e.g. links, `<strong>`), or components.                 |
| `id`      | `string`                         | No       | Optional; not needed for single-message mode.                            |

### `IBannerMessageMulti`

Use for **each** item when **`message`** is an **array** (non-empty tuple type enforces at least one row).

| Field     | Type                             | Required | Notes                                                                                   |
| --------- | -------------------------------- | -------- | --------------------------------------------------------------------------------------- |
| `variant` | `'info' \| 'warning' \| 'error'` | Yes      | Per-row variant in the modal; the **first** row sets the **main banner** variant.       |
| `content` | `ReactNode`                      | Yes      | Same richness as single mode.                                                           |
| `id`      | `string`                         | Yes      | **Required** for arrays—passed to **`onMessageDismiss`** when a modal row is dismissed. |

### `IBannerProps`

| Prop                   | Type                                                                      | Required | Default                | Notes                                                                                                                                                                                                                                        |
| ---------------------- | ------------------------------------------------------------------------- | -------- | ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `message`              | `IBannerMessageSingle \| [IBannerMessageMulti, ...IBannerMessageMulti[]]` | Yes      | —                      | Single object **or** non-empty array. Array length **1**: behaves like a single visible row—**no** View more. Array length **≥ 2**: first row in banner; **`moreMessagesLabel`** enables **View more** and modal for **`message.slice(1)`**. |
| `onClose`              | `() => void`                                                              | No       | —                      | If set, renders the **close** control (keyboard: Enter / Space). Not fired when the component unmounts or when modal rows dismiss.                                                                                                           |
| `onMessageDismiss`     | `(messageId: string) => void`                                             | No       | —                      | When users dismiss a row inside the modal, **`messageId`** identifies the row; **you must update** `message` state (remove that id).                                                                                                         |
| `moreMessagesLabel`    | `(count: number) => string`                                               | No       | —                      | **`count`** is **`message.length - 1`**. Required **conceptually** to show View more when there are 2+ rows; if omitted with a multi-row array, **no** View more button or modal is shown (implementation guards).                           |
| `moreMessagesTitle`    | `string`                                                                  | No       | `'Alerts'`             | Heading inside the modal (`BannerModal` title region).                                                                                                                                                                                       |
| `closeButtonAriaLabel` | `string`                                                                  | No       | `'Close notification'` | **`aria-label`** on the main close **`IconButton`** and **`Tooltip`** content when `onClose` is set. Localize for language and context (e.g. “Dismiss all”).                                                                                 |
| `id`                   | `string`                                                                  | No       | —                      | Applied to the root banner **`div`**.                                                                                                                                                                                                        |
| `data-testid`          | `string`                                                                  | No       | `'banner-root'`        | Root test id. Inner regions use **`banner-message-content`**, **`banner-view-more`**, **`banner-close-button`** (tests).                                                                                                                     |

### Ref and live region behavior

- **`ref`** is forwarded to the **root banner `div`** only—not to the modal or the outer fragment used when the modal mounts.
- **`info`:** `role="status"`, `aria-live="polite"`.
- **`warning`** / **`error`:** `role="alert"`, `aria-live="assertive"`.
- Variant icons are **decorative** (`aria-hidden` on SVGs in tests).

## Setup

**Prerequisite:** Dew token CSS from **`@freshworks/dew-styles`** is loaded once at app entry — see **general** documentation.

```typescript
import '@freshworks/dew-components/assets/dew-cmp-reset.css';
import '@freshworks/dew-components/assets/dew-cmp-lib.css';
```

Component import:

```typescript
import { Banner } from '@freshworks/dew-components';
```

## Examples

### Default — single informational message

```tsx
import { Banner } from '@freshworks/dew-components';

export function MaintenanceBanner() {
	return (
		<Banner
			message={{
				variant: 'info',
				content: 'This is an informational message providing helpful context.',
			}}
		/>
	);
}
```

### Variants — info, warning, and error

Each variant changes tokens, icon, and live-region urgency (`status` + polite vs `alert` + assertive).

```tsx
import { Banner } from '@freshworks/dew-components';

export function BannerVariantStrip() {
	return (
		<div className='fw-flex fw-flex-col fw-gap-0'>
			<Banner
				message={{
					variant: 'info',
					content: 'Informational message — product announcements, tips.',
				}}
			/>
			<Banner
				message={{
					variant: 'warning',
					content: 'Warning — your trial expires in 3 days. Please upgrade.',
				}}
			/>
			<Banner
				message={{
					variant: 'error',
					content: 'Error — system maintenance in progress. Some features may be unavailable.',
				}}
			/>
		</div>
	);
}
```

### Dismissible banner with accessible close name

```tsx
import { Banner } from '@freshworks/dew-components';

export function DismissibleNotice() {
	const handleClose = () => {};

	return (
		<Banner
			message={{
				variant: 'info',
				content: 'This banner can be dismissed. Use the close button.',
			}}
			onClose={handleClose}
			closeButtonAriaLabel='Dismiss all'
		/>
	);
}
```

### Rich content — emphasis and links

Links participate in tab order; message container applies focus-visible ring styles to anchors.

```tsx
import { Banner } from '@freshworks/dew-components';

export function RichBanner() {
	return (
		<Banner
			message={{
				variant: 'info',
				content: (
					<>
						New update available! <strong>Version 2.0</strong> includes important security fixes.{' '}
						<a href='#learn-more' className='fw-underline'>
							Learn more
						</a>
					</>
				),
			}}
		/>
	);
}
```

### Multiple messages — View more, modal dismiss, and banner close

Parent state must remove dismissed ids from **`message`** and handle **`onClose`** (e.g. clear all). **`moreMessagesLabel`** receives **`message.length - 1`**.

```tsx
import type { ComponentProps } from 'react';
import { useState } from 'react';
import { Banner } from '@freshworks/dew-components';

type BannerMessage = ComponentProps<typeof Banner>['message'];

const initialMessages: BannerMessage = [
	{
		id: '1',
		variant: 'error',
		content: 'Payment processing failed. Please update your payment method.',
	},
	{ id: '2', variant: 'warning', content: 'Your subscription will renew in 7 days.' },
	{ id: '3', variant: 'info', content: 'New billing dashboard is now available.' },
];

export function AccountAlertsBanner() {
	const [messages, setMessages] = useState<BannerMessage | null>(initialMessages);

	const handleMessageDismiss = (messageId: string) => {
		if (!messages || !Array.isArray(messages)) return;
		const filtered = messages.filter((msg) => msg.id !== messageId);
		if (filtered.length > 0) {
			setMessages(filtered as BannerMessage);
		} else {
			setMessages(null);
		}
	};

	if (!messages) {
		return <div className='fw-p-150 fw-text-center fw-text-primary'>All messages dismissed</div>;
	}

	return (
		<Banner
			message={messages}
			onClose={() => setMessages(null)}
			onMessageDismiss={handleMessageDismiss}
			moreMessagesLabel={(count) => `View ${count} more notification${count === 1 ? '' : 's'}`}
			moreMessagesTitle='Account Notifications'
		/>
	);
}
```

## Usecases

### 1. Org-wide or environment notice (single row)

Show **one** durable message (upgrade windows, region outages, policy reminders). Use **`variant`** to match severity. Omit **`onClose`** if users must not hide the notice; provide **`onClose`** when the condition can be acknowledged without violating policy.

### 2. Billing or account alert queue (multiple rows)

Backend returns several concurrent notices: map them to **`IBannerMessageMulti`** with stable **`id`** values. Pass **`moreMessagesLabel`** for discoverability of additional rows. Implement **`onMessageDismiss`** to PATCH dismiss state per id and **`onClose`** to collapse the whole banner when appropriate.

### 3. Critical error with recovery link

Use **`error`** variant with **`content`** that includes a **single primary** action link (e.g. “Update payment method”). Keep copy short; tests confirm long strings and special characters still render.

**Additional scenarios (no full snippets):**

- **Feature announcement** with **`info`** and optional dismiss after read.
- **Degraded service** **`warning`** until metrics recover.
- **Hard dependency failure** **`error`** until resolved.
- **Integration tests:** rely on **`data-testid`** defaults (`banner-root`, `banner-message-content`, `banner-view-more`, `banner-close-button`) or override root **`data-testid`**.

## Related

- **`InlineMessage`** — rows inside the multi-message modal.
- **`Modal`** — dialog shell for “remaining” messages (**`Banner`**’s **`Modal`** sub-surface).
- **`ToastMessage`** — transient feedback; prefer over `Banner` for short confirmations.
- **`Docs/spec.md`** — full visual, interaction, and accessibility specification.
- **`Docs/vqa.md`** — visual QA checklist vs Figma.
