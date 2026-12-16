# Tooltip

## Component name

- **Documentation topic:** `Tooltip`
- **Runtime import:** **`Tooltip`** from **`@freshworks/dew-components`**. Placement, mode, and props are documented under **TypeScript Types**.

## Description

**Tooltip** shows **short contextual content** when the user **hovers**, **focuses**, or (with **`mode="click"`**) **activates** a single trigger child. Built on **`@floating-ui/react`**, it supports **twelve placements**, flipping/shifting inside the viewport, optional **arrow**, **portal** rendering, **`fixed`** / **`absolute`** positioning strategies, and disabled / controlled open states.

Use for supplementary explanations (icon-only buttons, abbreviations, truncated text). Use **Popover** for rich or interactive panels.

## Design & content guidelines

Distilled from `Tooltip/DesignAndContentGuidelines.mdx`.

### When to use

- **Good:** icon labels, short clarifications, truncated string expansion, abbreviations.
- **Avoid:** must-read critical info, long instructions, interactive content (use **Popover**), tooltips on **disabled** triggers (set **`disabled`** on **Tooltip**; explain blocking reasons in primary UI).

### Placement

Twelve values: **`top`**, **`top-start`**, **`top-end`**, **`bottom`**, **`bottom-start`**, **`bottom-end`**, **`left`**, **`left-start`**, **`left-end`**, **`right`**, **`right-start`**, **`right-end`**. Prefer top/bottom; component **flips** when space is tight. Implementation maps logical placement for **RTL** via **`getAlignment`**.

### Arrow and offset

Default **`showArrow`:** `true`. Design spec: arrow **12×6** px, **2** px gap, **8** px offset with arrow / **12** px without (see styles module). Turn arrow off when the association is obvious.

### Triggers

Pass **one** focusable / interactive React element child. For **icon-only** buttons, add **`aria-label`** on the trigger; tooltip copy supplements it.

### Accessibility

- Opens on **focus** and hover (hover mode); **Escape** dismisses (Floating UI dismiss).
- **`role="tooltip"`** on the floating panel; **`aria-describedby`** on the trigger points at **`{id}-tooltip`** when open.
- **Controlled “always open”:** when **`open={true}`** and **`onOpenChange`** is omitted, the implementation treats the tooltip as always visible and adjusts portal behavior — use for docs or rare static callouts only.

### Content

One short phrase or sentence; plain, outcome-oriented (“Save draft”, “Eastern Standard Time”). Do not duplicate the visible label or use meta copy (“Tooltip: …”).

## TypeScript Types

The tables below list **`Tooltip`** props. Use **`React.ComponentProps<typeof Tooltip>`** when you need an explicit props variable (and **`Parameters`** / **`ReturnType`** on the trigger child if needed).

### `TPlacement`

Union of the twelve placement strings listed above.

### `TTooltipMode`

`'hover' | 'click'`.

### `TPositionStrategy`

`'absolute' | 'fixed'` (default **`fixed`**).

### `ITooltipProps`

Extends **`Omit<React.HTMLAttributes<HTMLDivElement>, 'content'>`** plus:

| Prop                            | Default   | Notes                                                                           |
| ------------------------------- | --------- | ------------------------------------------------------------------------------- |
| **`children`**                  | —         | **Single** trigger **`ReactNode`** (cloned with ref + props).                   |
| **`content`**                   | —         | **`ReactNode`** shown in the floating surface.                                  |
| **`contentClassName`**          | —         | Extra classes on the tooltip panel (Tailwind **`fw-`** utilities).              |
| **`width`**                     | —         | Number (**px**) or CSS length string.                                           |
| **`placement`**                 | `'top'`   | **`TPlacement`**.                                                               |
| **`isShiftEnabled`**            | `true`    | Viewport **shift** middleware.                                                  |
| **`strategy`**                  | `'fixed'` | **`TPositionStrategy`**.                                                        |
| **`mode`**                      | `'hover'` | **`TTooltipMode`**.                                                             |
| **`open`** / **`onOpenChange`** | —         | Controlled open state.                                                          |
| **`defaultOpen`**               | `false`   | Uncontrolled initial open.                                                      |
| **`disabled`**                  | `false`   | When true, renders static wrapper **without** interactions or floating content. |
| **`showArrow`**                 | `true`    |                                                                                 |
| **`renderInPortal`**            | `true`    |                                                                                 |
| **`portalTarget`**              | —         | **`HTMLElement`** root for **`FloatingPortal`**.                                |

Forwarded on the **wrapper** **`div`:** standard div props except **`content`** (e.g. **`className`**, **`id`**, **`data-*`**). Wrapper **`id`** prefixes tooltip id: **`${id}-tooltip`** for the floating element when **`id`** is set.

## Setup

**Prerequisite:** Dew token CSS from **`@freshworks/dew-styles`** is loaded once at app entry — see **general** documentation.

```typescript
import '@freshworks/dew-components/assets/dew-cmp-reset.css';
import '@freshworks/dew-components/assets/dew-cmp-lib.css';
```

```typescript
import { Tooltip, TextButton, Icon } from '@freshworks/dew-components';
```

## Examples

### Default hover tooltip on a button

```tsx
import { Tooltip, TextButton } from '@freshworks/dew-components';

export function HoverExample() {
	return (
		<Tooltip content='This is a tooltip' placement='top' width='160px'>
			<TextButton variant='secondary'>Hover me</TextButton>
		</Tooltip>
	);
}
```

### Click mode (mobile-friendly)

```tsx
import { Tooltip, TextButton } from '@freshworks/dew-components';

export function ClickExample() {
	return (
		<Tooltip content='Click again or press Escape to close' mode='click'>
			<TextButton variant='secondary'>Click me</TextButton>
		</Tooltip>
	);
}
```

### Without arrow and fixed width

```tsx
import { Tooltip, TextButton } from '@freshworks/dew-components';

export function NoArrowExample() {
	return (
		<Tooltip
			showArrow={false}
			placement='bottom'
			width='160px'
			defaultOpen
			content="Tooltips should usually be one line, but sometimes it can't be helped."
		>
			<TextButton variant='secondary'>Fixed width</TextButton>
		</Tooltip>
	);
}
```

### Rich JSX content + icon trigger

Rich JSX tooltip body; icon trigger keeps **`aria-label`**.

```tsx
import { Tooltip, Icon } from '@freshworks/dew-components';

export function RichTooltip() {
	return (
		<Tooltip
			content={
				<div className='fw-flex fw-flex-col fw-gap-50'>
					<strong>Rich content</strong>
					<span>Tooltips support JSX.</span>
				</div>
			}
		>
			<button type='button' className='fw-p-100 fw-rounded-md' aria-label='Information'>
				<Icon name='CircleInfo' size='md' color='currentColor' />
			</button>
		</Tooltip>
	);
}
```

### Exploring placements

Twelve placement labels in a grid; programmatic pattern:

```tsx
import { Tooltip, TextButton } from '@freshworks/dew-components';

export function PlacementGrid() {
	return (
		<div className='fw-flex fw-flex-wrap fw-gap-400 fw-p-400'>
			{(['top-start', 'top', 'top-end', 'bottom-start', 'bottom', 'bottom-end'] as const).map(
				(p) => (
					<Tooltip key={p} placement={p} content={p}>
						<TextButton variant='secondary'>{p}</TextButton>
					</Tooltip>
				),
			)}
		</div>
	);
}
```

## Usecases

### 1. Icon-only toolbar

Wrap **IconButton** or **`button` + Icon**; **`content`** names the action; trigger still needs **`aria-label`**.

### 2. Truncated table cell

Show full value in **`content`**; only enable tooltip when overflow exists (see **Wizard** stepper’s internal **`TruncatedText`** pattern, or replicate with **`disabled={!isOverflowing}`**).

### 3. Abbreviation expansion

**`content`** spells out the term; keep trigger text as the short form.

### Additional ideas

- **`strategy="absolute"`** inside scrollable modals when **`fixed`** misaligns.
- **`portalTarget`** for constrained stacking contexts.
- **`contentClassName`** for brand-tinted callouts (still keep copy short).
