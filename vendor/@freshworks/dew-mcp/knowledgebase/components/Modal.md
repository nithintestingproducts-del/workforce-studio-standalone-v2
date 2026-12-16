# Modal

## Component name

- **Documentation topic:** `Modal`
- **Package:** **`Modal`**, **`useModalState`** from **`@freshworks/dew-components`**

## Description

`Modal` is a **compound component** (`Modal`, `Modal.Trigger`, `Modal.Content`, `Modal.Header`, `Modal.Body`, `Modal.Footer`) that renders an **accessible dialog** over the page: focus trap, `aria-modal`, overlay, and dismiss via Escape / outside click (configurable). Use it for **blocking decisions**, **destructive confirmations**, or **focused sub-tasks**—not for casual toasts or full-page content.

`useModalState` exposes the modal context **inside** the `Modal` tree (throws if used outside).

## Design & content guidelines

From `DesignAndContentGuidelines.mdx` (distilled):

### When to use

- **Use:** irreversible or critical confirmations, required input before proceed, focused sub-tasks, explicit consent.
- **Avoid:** low-priority notifications, long-form or page-like content, patterns better served by inline UI or `SliderPanel`.

### Size (`Modal.Content` `size`)

| Value | Use                                              |
| ----- | ------------------------------------------------ |
| `sm`  | Short confirmations, minimal content             |
| `md`  | Forms and moderate content (**default in code**) |
| `lg`  | Complex / wide content                           |

### Placement (`Modal.Content` `placement`)

**`ModalPlacement`** (nine-string union):  
`'top' | 'center' | 'top-start' | 'top-end' | 'left' | 'right' | 'bottom' | 'bottom-start' | 'bottom-end'`.

Guidelines: prefer **`center`** for general dialogs; edge values for contextual / sheet-like flows. **Default** is **`top`**; set **`placement="center"`** when that matches product UX. **`placement`** accepts **nine** positions—set explicitly when you are not using the default.

### Structure

Include **`Modal.Header`** with a visible **`title`** when using the default header layout. Use **`Modal.Footer`** when actions are required; omit only for purely informational dialogs where close is enough.

### Dismiss

Default **`dismissOptions`**: `{ dismissOnClickOutside: true }`. **`useDismiss`** is configured so **outside press only counts when** `event.target` has **`data-testid="overlay-container"`** (overlay), not clicks on arbitrary nodes. **Escape** still dismisses per Floating UI `useDismiss` (subject to the same hook options you pass through **`dismissOptions`**).

Set **`dismissOnClickOutside: false`** when the user must make an explicit choice; then provide a visible dismiss path (footer and/or header close). Per **`DesignAndContentGuidelines.mdx`**: use **`hideCloseBtn`** only when footer actions (or other UI) cover **all** exit paths; never trap users with **no** close, **no** overlay dismiss, and **no** footer actions.

### Accessibility (design)

- Root dialog: **`aria-modal="true"`**, **`aria-labelledby`** / **`aria-describedby`** wired from **`Modal.Header`** title (`<h2>`) and description (`<p>`) ids generated in **`Modal.Content`**.
- Focus is managed by **`FloatingFocusManager`** with **`modal`**; default **`initialFocus={0}`** in **`Modal.Content`**—override via **`focusManagerProps`** (e.g. **`initialFocus`** to focus the first input on open, per **`DesignAndContentGuidelines.mdx`**).
- Close control is **`IconButton`** `CrossLarge` **`mini`**; default **`aria-label`** is **`Close`** from `closeBtnProps?.['aria-label'] ?? 'Close'`.
- **Escape** and outside-click behavior use Floating UI **`useDismiss`** with the options described under **Dismiss** above.

### Content

- **Title:** task/decision-oriented (“Delete contact”), not vague system copy—see guideline table in **`DesignAndContentGuidelines.mdx`**.
- **Description:** optional; at most one or two short sentences when the title alone is insufficient.
- **Footer:** primary on the **right**, secondary/cancel on the **left**; use specific verbs (“Delete”, “Save changes”), not generic “Yes/No” (per guidelines).

## TypeScript Types

Exported types include `ModalPlacement`, `IModalProps`, `IModalContentProps`, `IModalContentHeadingProps`, `IModalContentBodyProps`, `IModalContentFooterProps`, `IModalCloseBtnProps`, `IUseDismissProps`.

### `Modal` root (`IModalProps`)

| Prop             | Type                      | Default                           | Description                                                                                  |
| ---------------- | ------------------------- | --------------------------------- | -------------------------------------------------------------------------------------------- |
| `children`       | `ReactNode`               | —                                 | Must include `Modal.Trigger` and `Modal.Content` (typical pattern).                          |
| `open`           | `boolean`                 | —                                 | Controlled open state.                                                                       |
| `onOpenChange`   | `(open: boolean) => void` | —                                 | Controlled state callback.                                                                   |
| `initialState`   | `boolean`                 | `false`                           | Initial open for uncontrolled mode.                                                          |
| `dismissOptions` | `IUseDismissProps`        | `{ dismissOnClickOutside: true }` | Passed to Floating UI `useDismiss`; extends base dismiss props with `dismissOnClickOutside`. |

### `Modal.Content` (`IModalContentProps`)

| Prop                  | Type                                 | Default         | Description                                         |
| --------------------- | ------------------------------------ | --------------- | --------------------------------------------------- |
| `children`            | `ReactNode`                          | —               | Panel contents.                                     |
| `size`                | `'sm' \| 'md' \| 'lg'`               | `'md'`          | Panel width token class.                            |
| `placement`           | `ModalPlacement`                     | `'top'`         | Viewport alignment (see above).                     |
| `overlayClassNames`   | `string`                             | —               | Extra overlay classes.                              |
| `containerClassNames` | `string`                             | —               | Extra panel (`dialog`) classes.                     |
| `lockScroll`          | `boolean`                            | `true`          | `FloatingOverlay` scroll lock.                      |
| `containerHTMLProps`  | `HTMLAttributes<HTMLElement>`        | —               | Spread onto `<dialog>`.                             |
| `portalTarget`        | `HTMLElement \| null`                | `document.body` | Portal mount node.                                  |
| `focusManagerProps`   | `Partial<FloatingFocusManagerProps>` | —               | Override focus manager; default `initialFocus={0}`. |

Renders **`null`** when `modal.open` is false. Uses **`<dialog open aria-modal="true">`** with `aria-labelledby` / `aria-describedby` wired from `Modal.Header` title and description ids.

### `Modal.Header` (`IModalContentHeadingProps`)

| Prop            | Type                      | Description                                                                                                                                                                                                                                          |
| --------------- | ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `title`         | `ReactNode`               | With **no `children`**: rendered in **`<h2 id={titleId}>`** when `title` is not null; if `title` is null, a spacer span with **`aria-hidden`** occupies the title row.                                                                               |
| `description`   | `ReactNode`               | With **no `children`**: optional **`<p id={descriptionId}>`** below the title row.                                                                                                                                                                   |
| `children`      | `ReactNode`               | **Custom header:** when provided, the default title/description **`<h2>` / `<p>` block is skipped**; your `children` render first, and the close button (unless `hideCloseBtn`) renders in a **separate** bottom-aligned slot (`closeButtonStyles`). |
| `hideCloseBtn`  | `boolean`                 | Default `false`.                                                                                                                                                                                                                                     |
| `onClose`       | `(e: MouseEvent) => void` | Runs after **`modal.setOpen(false)`** when the close button is used.                                                                                                                                                                                 |
| `closeBtnProps` | `IModalCloseBtnProps`     | Spread onto **`IconButton`**; default computed label **`closeBtnProps?.['aria-label'] ?? 'Close'`**. Index signature allows extra props.                                                                                                             |
| `className`     | `string`                  | Wrapper **`div`** classes.                                                                                                                                                                                                                           |

Close control: **`IconButton`**, **`iconName="CrossLarge"`**, **`size="mini"`**, **`data-testid="modal-close-btn"`**.

### `Modal.Trigger` (`IModalTriggerProps`)

| Prop       | Type        | Description                                                  |
| ---------- | ----------- | ------------------------------------------------------------ |
| `children` | `ReactNode` | Must be a **single valid React element** (`isValidElement`). |

**`Modal.Trigger` behavior:** reads **`useModalState()`**, merges **`modal.refs.setReference`** and **`modal.getReferenceProps()`** onto the child via **`cloneElement`**, adds **`data-dew`**, and merges the trigger **`ref`** with **`useMergeRefs`**. If **`children` is not a valid element**, it is **returned unchanged** (no reference wiring)—avoid passing raw text or fragments as the only child.

### `Modal.Body` / `Modal.Footer`

**`IModalContentBodyProps` / `IModalContentFooterProps`:** `children`, optional `className`, plus **`HTMLAttributes<HTMLDivElement>`** spread onto the wrapper **`div`** (`data-dew` on the element).

### `useModalState()`

Returns **`UseModalReturn`**: Floating UI interaction return merged with `{ open, setOpen }`. **Must** be used under `<Modal>` (throws otherwise). Use it when **child content** needs to read or toggle open state without prop drilling—for page-level control, prefer **`open` / `onOpenChange`** on `<Modal>`.

## Setup

**Prerequisite:** Dew token CSS from **`@freshworks/dew-styles`** is loaded once at app entry — see **general** documentation.

```typescript
import '@freshworks/dew-components/assets/dew-cmp-reset.css';
import '@freshworks/dew-components/assets/dew-cmp-lib.css';
```

```typescript
import { Modal, useModalState } from '@freshworks/dew-components';
```

## Examples

### Controlled modal with header, body, footer

```tsx
import { useState } from 'react';
import { Modal, TextButton } from '@freshworks/dew-components';

export function ConfirmModal() {
	const [open, setOpen] = useState(false);
	return (
		<Modal open={open} onOpenChange={setOpen}>
			<Modal.Trigger>
				<TextButton variant='secondary'>Open modal</TextButton>
			</Modal.Trigger>
			<Modal.Content placement='center'>
				<Modal.Header title='Modal title' description='Optional description text.' />
				<Modal.Body>Main content goes here.</Modal.Body>
				<Modal.Footer>
					<TextButton variant='secondary' onClick={() => setOpen(false)}>
						Cancel
					</TextButton>
					<TextButton variant='primary'>Confirm</TextButton>
				</Modal.Footer>
			</Modal.Content>
		</Modal>
	);
}
```

### Sizes

```tsx
import { useState } from 'react';
import { Modal, TextButton } from '@freshworks/dew-components';

export function SizeModal({ size }: { size: 'sm' | 'md' | 'lg' }) {
	const [open, setOpen] = useState(false);
	return (
		<Modal open={open} onOpenChange={setOpen}>
			<Modal.Trigger>
				<TextButton variant='secondary'>{size}</TextButton>
			</Modal.Trigger>
			<Modal.Content size={size} placement='center'>
				<Modal.Header title={`Size: ${size}`} />
				<Modal.Body>Panel size: {size}</Modal.Body>
			</Modal.Content>
		</Modal>
	);
}
```

### Inner content using `useModalState`

```tsx
import { Modal, TextButton, useModalState } from '@freshworks/dew-components';

function ModalBodyWithClose() {
	const modal = useModalState();
	return (
		<Modal.Body>
			<p>Content can close the dialog programmatically.</p>
			<TextButton variant='secondary' onClick={() => modal.setOpen(false)}>
				Close from body
			</TextButton>
		</Modal.Body>
	);
}

export function ModalWithInnerClose() {
	return (
		<Modal>
			<Modal.Trigger>
				<TextButton variant='secondary'>Open</TextButton>
			</Modal.Trigger>
			<Modal.Content placement='center'>
				<Modal.Header title='Example' />
				<ModalBodyWithClose />
			</Modal.Content>
		</Modal>
	);
}
```

### Uncontrolled open state

`Modal` can manage its own open state with **`initialState`** when **`open` / `onOpenChange`** are omitted.

```tsx
import { Modal, TextButton } from '@freshworks/dew-components';

export function UncontrolledModal() {
	return (
		<Modal initialState={false}>
			<Modal.Trigger>
				<TextButton variant='secondary'>Open</TextButton>
			</Modal.Trigger>
			<Modal.Content placement='center' size='sm'>
				<Modal.Header title='Uncontrolled' />
				<Modal.Body>Opened via trigger; dismiss via overlay, Escape, or close.</Modal.Body>
			</Modal.Content>
		</Modal>
	);
}
```

### Header + body only (no footer)

Use for **informational** content with **no footer actions**; default **`placement`** is **`top`** unless you set otherwise.

```tsx
import { useState } from 'react';
import { Modal, TextButton } from '@freshworks/dew-components';

export function ModalWithoutFooter() {
	const [open, setOpen] = useState(false);
	return (
		<Modal open={open} onOpenChange={setOpen}>
			<Modal.Trigger>
				<TextButton variant='secondary'>Open modal without footer</TextButton>
			</Modal.Trigger>
			<Modal.Content size='md'>
				<Modal.Header
					title='No footer'
					description='Omit the footer when inline body content or the close control is enough.'
				/>
				<Modal.Body>Read-only or inline actions live here.</Modal.Body>
			</Modal.Content>
		</Modal>
	);
}
```

### Rich header + `InlineMessage`, `InputField`, `Checkbox`

For **settings / warnings**: use **`Modal.Header`** with **`title`** as **`ReactNode`** when you need icons or rich text, **`InlineMessage`** and form controls in **`Modal.Body`**, and actions in **`Modal.Footer`**. Import **`InputField`** subcomponents from **`@freshworks/dew-components`** (same pattern as other examples on this page).

### Non-dismissible overlay click

```tsx
import { useState } from 'react';
import { Modal, TextButton } from '@freshworks/dew-components';

export function RequiredDecisionModal() {
	const [open, setOpen] = useState(false);
	return (
		<Modal open={open} onOpenChange={setOpen} dismissOptions={{ dismissOnClickOutside: false }}>
			<Modal.Trigger>
				<TextButton variant='secondary'>Open</TextButton>
			</Modal.Trigger>
			<Modal.Content placement='center'>
				<Modal.Header title='Action required' />
				<Modal.Body>Choose an option below. Overlay click will not dismiss.</Modal.Body>
				<Modal.Footer>
					<TextButton variant='primary' onClick={() => setOpen(false)}>
						Done
					</TextButton>
				</Modal.Footer>
			</Modal.Content>
		</Modal>
	);
}
```

## Usecases

1. **Destructive confirm** — `dismissOnClickOutside: false`, explicit footer actions, strong title copy.
2. **Form in modal** — `size="md" | "lg"`, `Modal.Body` with `InputField` / other controls; use **`focusManagerProps`** to focus first field if required.
3. **Simple alert** — `size="sm"`, header + body, single footer action.
4. **Informational (no footer)** — header + body only; dismiss via close control, Escape, or overlay (unless disabled).
5. **Settings / warnings** — **`InlineMessage`** + inputs + agreement **`Checkbox`** (see **Rich header + `InlineMessage`, `InputField`, `Checkbox`** above).

**Additional:** multi-step flows inside one modal (swap body content with state), custom header via `Modal.Header` `children`, portaling with **`portalTarget`**, uncontrolled **`initialState`** for local demos.

## Advanced customization

- **`focusManagerProps`** — forwarded to **`FloatingFocusManager`** (e.g. **`initialFocus`** for first input).
- **`containerHTMLProps`** — extra attributes on **`<dialog>`** (merged after internal props).
- **`portalTarget`** — portal root (default **`document.body`** when nullish).
- **`Modal.Header` `children`** — full custom header row; when **`hideCloseBtn`** is false, the default header layout still renders the close control below this row.

## Test / DOM hooks

- Overlay: `data-testid="overlay-container"`
- Panel: `data-testid="modal-panel"`
- Title / description: `data-testid` **`modal-title`**, **`modal-description`**
- Close: `data-testid="modal-close-btn"`
- Trigger child receives **`data-dew`** from **`Modal.Trigger`**.

## Related

- **Slider / `SliderPanel`** — non-modal slide-over; different interaction model.
