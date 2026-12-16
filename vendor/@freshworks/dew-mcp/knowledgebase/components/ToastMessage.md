# ToastMessage

## Component name

- **Documentation topic:** `ToastMessage`
- **Runtime imports:** **`ToastMessage`**, **`useToast`**, **`ToastMessagesProvider`** from **`@freshworks/dew-components`**.

## Description

**ToastMessage** is a single toast surface (semantic type, icon, message or title/description, optional link, close control, and auto-dismiss). In applications, toasts are stacked and rendered through **`ToastMessagesProvider`**, and **`useToast`** exposes helpers to add, update, and remove toasts from descendant components.

Use toasts for brief, non-blocking feedback (save confirmations, background job status, soft errors). Prefer **Modal**, **InlineMessage**, or dedicated empty states when the user must read detail, fix a form, or choose an action before continuing.

## Design & content guidelines

Distilled from `ToastMessage/DesignAndContentGuidelines.mdx`.

### When to use

- **Good fit:** action confirmations, progress updates, informational nudges, success confirmations.
- **Avoid:** critical errors that need immediate remediation, complex multi-step flows, anything that must stay on screen until dismissed by policy, or situations that need user input inside the notification.

### Types (`ToastMessageType`)

| Type      | Typical use                        | Role / live region            |
| --------- | ---------------------------------- | ----------------------------- |
| `success` | Completed actions                  | `status` / `polite`           |
| `error`   | Failed operations, critical issues | `alert` / `assertive`         |
| `warning` | Caution, important notices         | `alert` / `assertive`         |
| `info`    | Neutral updates                    | `status` / `polite`           |
| `loading` | In-progress work                   | `status` / `polite` (spinner) |

### Content modes

1. **Text only:** `message`.
2. **Title + description:** `title` (+ optional `description`) — when present, **`message` is not rendered** for the main block.
3. **Text + link:** `message` + `linkText` + **`onLinkClick`** — without `onLinkClick`, the runtime warns and the control is not actionable.

### Auto-close and dismissal

- **Default:** non-`loading` types default to **`autoClose`**; **`loading`** defaults to no auto-close until you change it.
- **Close control:** `showCloseBtn` (default `true`); loading examples often hide it.
- **Keyboard:** **Escape** dismisses the toast (capture listener on the toast root).
- **Hover:** auto-close **pauses on hover** and **resumes on leave** using remaining time.
- **Provider cap:** at most **five** toasts are kept; new toasts push older ones out of the visible stack.

### Copy

- Short, outcome-first (“Changes saved”, “Upload complete”).
- Title summarizes; description adds context — avoid repeating the title in the description.
- Link verbs: “Download report”, “View details”, “Retry” — not “Click here”.
- With **`hasHtml`**, `message` is passed through **DOMPurify** before `dangerouslySetInnerHTML`.

### Accessibility

- Error and warning: **`role="alert"`** and **`aria-live="assertive"`**.
- Other types: **`role="status"`** and **`aria-live="polite"`**.
- **`aria-atomic="true"`** on the root.
- Close button exposes **`aria-label="Dismiss notification"`**.
- Link is a **`<button type="button">`** with Enter/Space support.

## TypeScript Types

Root runtime imports: **`ToastMessage`**, **`useToast`**, **`ToastMessagesProvider`**. Below: **`IToastMessageProps`**, **`ToastMessageType`**, provider and hook shapes—the props contract for toast UI and the provider stack.

### `ToastMessageType`

`'info' | 'success' | 'warning' | 'error' | 'loading'`.

### `IToastMessageProps`

| Prop               | Required | Default              | Notes                                                                               |
| ------------------ | -------- | -------------------- | ----------------------------------------------------------------------------------- |
| **`id`**           | yes      | —                    | Stable id for updates, link handler, and `onClose`.                                 |
| **`type`**         | yes      | —                    | **`ToastMessageType`** — drives icon, strip color, and urgency / live region.       |
| **`message`**      | no       | —                    | Plain or HTML body when **`title`** is not used.                                    |
| **`title`**        | no       | —                    | Heading; enables title + description layout (**`message` omitted** in that layout). |
| **`description`**  | no       | —                    | Supporting text under **`title`**.                                                  |
| **`linkText`**     | no       | —                    | Requires **`onLinkClick`** to function.                                             |
| **`onLinkClick`**  | no       | —                    | `(id: string) => void`.                                                             |
| **`hasHtml`**      | no       | `false`              | Sanitized HTML for **`message`**.                                                   |
| **`showCloseBtn`** | no       | `true`               |                                                                                     |
| **`autoClose`**    | no       | `type !== 'loading'` | Override per toast.                                                                 |
| **`timeout`**      | no       | `5000`               | Ms when **`autoClose`** is true.                                                    |
| **`onClose`**      | no       | —                    | Called with **`id`** after exit animation when dismissed.                           |
| **`className`**    | no       | —                    | Root **Tailwind** / class string.                                                   |

### `ToastOptions`

`Omit<IToastMessageProps, 'id' | 'type'>` — passed into **`add*Toast`** helpers.

### `useToast`

Returns:

- **`addInfoToast` / `addSuccessToast` / `addWarningToast` / `addErrorToast` / `addLoadingToast`:** `(options: ToastOptions) => string` — returns the generated **`id`**.
- **`updateToast`:** `(id: string, updates: Partial<IToastMessageProps>) => void` — e.g. switch **`loading`** → **`success`** when a job completes.
- **`removeToast`:** `(id: string) => void`.

**Context:** must run under **`ToastMessagesProvider`**. If dispatch is missing, calls are no-ops.

**Timing:** when **`autoClose`** is true and **`timeout` > 0**, the hook also schedules a **`remove`** after **`timeout`**. Each mounted **`ToastMessage`** still receives **`autoClose`** / **`timeout`** and runs its own dismiss UI. Use **`autoClose: false`** on loading toasts, then **`updateToast`** when the result is known.

### `IToastMessagesProviderProps`

| Prop               | Notes                                                                                                                             |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------- |
| **`children`**     | App tree that may call **`useToast`**.                                                                                            |
| **`portalTarget`** | Optional **`HTMLElement`** — toast **`<section>`** is portaled there; otherwise it renders in-place (still fixed-position stack). |

Exported context types (**`ToastMessagesContext`**, **`ToastMessagesDispatchContext`**, **`ToastAction`**) exist for advanced use; most apps only need the provider + hook.

## Setup

**Prerequisite:** Dew token CSS from **`@freshworks/dew-styles`** is loaded once at app entry — see **general** documentation.

```typescript
import '@freshworks/dew-components/assets/dew-cmp-reset.css';
import '@freshworks/dew-components/assets/dew-cmp-lib.css';
```

```typescript
import { ToastMessagesProvider, useToast, ToastMessage } from '@freshworks/dew-components';
```

## Examples

### App shell with provider and hook

```tsx
import { ToastMessagesProvider, useToast, TextButton } from '@freshworks/dew-components';

function ToasterDemo() {
	const { addSuccessToast, addErrorToast, addLoadingToast, updateToast } = useToast();

	const runAsync = () => {
		const id = addLoadingToast({
			message: 'Saving…',
			autoClose: false,
			showCloseBtn: false,
		});
		window.setTimeout(() => {
			updateToast(id, {
				type: 'success',
				message: 'Saved.',
				autoClose: true,
				timeout: 3000,
				showCloseBtn: true,
			});
		}, 1500);
	};

	return (
		<div className='fw-flex fw-flex-wrap fw-gap-100'>
			<TextButton variant='secondary' onClick={() => addSuccessToast({ message: 'Done.' })}>
				Success
			</TextButton>
			<TextButton
				variant='secondary'
				onClick={() => addErrorToast({ message: 'Could not save.', autoClose: false })}
			>
				Error (stays)
			</TextButton>
			<TextButton variant='secondary' onClick={runAsync}>
				Loading → success
			</TextButton>
		</div>
	);
}

export function App() {
	return (
		<ToastMessagesProvider>
			<ToasterDemo />
		</ToastMessagesProvider>
	);
}
```

### Single `ToastMessage` (isolated)

For demos or tests only; in apps, render toasts through **`ToastMessagesProvider`** / **`useToast`** so stacking and lifecycle match production.

```tsx
import { ToastMessage } from '@freshworks/dew-components';

export function SingleToast() {
	return (
		<ToastMessage
			id='preview-1'
			type='warning'
			message='Your trial ends in 2 days.'
			linkText='Upgrade plan'
			onLinkClick={(id) => console.log('link', id)}
			autoClose={false}
		/>
	);
}
```

### Title + description and HTML body

```tsx
import { ToastMessage } from '@freshworks/dew-components';

export function RichToasts() {
	return (
		<div className='fw-flex fw-flex-col fw-gap-150'>
			<ToastMessage
				id='td-1'
				type='success'
				title='Export complete'
				description='Your report is ready to download.'
				autoClose={false}
			/>
			<ToastMessage
				id='html-1'
				type='info'
				message='Sent to <strong>you@example.com</strong>.'
				hasHtml
				autoClose={false}
			/>
		</div>
	);
}
```

### Custom portal target

Mount **`ToastMessagesProvider`** with **`portalTarget={element}`** so the stack renders inside a positioned region (modals, sidebars).

```tsx
import { useRef, useEffect, useState } from 'react';
import { ToastMessagesProvider, useToast, TextButton } from '@freshworks/dew-components';

function Inner() {
	const { addInfoToast } = useToast();
	return (
		<TextButton variant='secondary' onClick={() => addInfoToast({ message: 'In panel' })}>
			Toast
		</TextButton>
	);
}

export function PortalExample() {
	const ref = useRef<HTMLDivElement>(null);
	const [ready, setReady] = useState(false);
	useEffect(() => {
		setReady(!!ref.current);
	}, []);

	return (
		<div ref={ref} className='fw-relative fw-min-h-[200px] fw-border fw-rounded-md fw-p-200'>
			{ready && ref.current ? (
				<ToastMessagesProvider portalTarget={ref.current}>
					<Inner />
				</ToastMessagesProvider>
			) : null}
		</div>
	);
}
```

## Usecases

### 1. Standard feedback after mutations

Combine **`addSuccessToast`** / **`addErrorToast`** with short copy; use **`autoClose: false`** for errors users should read.

### 2. Loading → completion

**`addLoadingToast`** with **`autoClose: false`**, then **`updateToast`** with new **`type`**, **`message`**, and optional **`timeout`** when async work finishes.

### 3. Types and urgency

Match severity to **`type`** so **`alert` / assertive** is reserved for **`error`** and **`warning`** per guidelines.

### Additional ideas (no full examples)

- Deep-link action toasts using **`linkText`** + **`onLinkClick`**.
- Bounded HTML snippets for transactional copy with **`hasHtml`**.
- Stacking behavior when several events fire quickly (remember **max 5** visible).
