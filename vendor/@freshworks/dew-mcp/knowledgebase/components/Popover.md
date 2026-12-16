# Popover

## Component name

- **Documentation topic:** `Popover`
- **Runtime import:** **`Popover`** (**`Popover`**, **`Popover.Trigger`**, **`Popover.Content`**) from **`@freshworks/dew-components`**. Props and options are listed under **TypeScript Types**.

## Description

**Popover** is a compound component (**`Popover`**, **`Popover.Trigger`**, **`Popover.Content`**) built on Floating UI. It anchors a floating surface to a trigger for rich content, optional arrows, click vs hover modes, modal focus trapping, and same-width / fixed-width layouts.

Use it for lightweight panels (filters, explanations, compact forms). Prefer **Modal** for blocking workflows; prefer **Menu** / **Select** for action lists or field values; use **Tooltip** for short non-interactive hints.

## Design & content guidelines

No `DesignAndContentGuidelines.mdx` exists under **`Popover/`**. Guidance below follows the **Popover** implementation and shared overlay patterns:

- **Structure:** Always wrap with **`Popover`**, place **`Popover.Trigger`** first, **`Popover.Content`** as sibling. Use **`asChild`** on **`Popover.Trigger`** to adopt a custom element (e.g. **TextButton**) while preserving anchor props.
- **Interaction:** Default **`mode`** is **`'click'`**; set **`mode="hover"`** with optional **`hoverModeProps`** (delay, safe polygon close). **`disabled`** on **Popover** prevents interactions.
- **Focus:** **`modal`** toggles focus management behavior inside **`FloatingFocusManager`**. Content uses **`initialFocus={-1}`** by default.
- **Placement:** **`placement`** follows Floating UI (`top`, `bottom`, `left`, `right`, with `-start` / `-end`). **`showArrow`** adds **`FloatingArrow`** styled to surface tokens.
- **Width:** **`sameWidth`** matches floating width to reference width; **`Popover.Content`** accepts **`contentWidth`** for explicit pixel width.
- **a11y:** Provide meaningful content and headings inside **`Popover.Content`**; links should be real **`<a>`** elements. Avoid trapping users without a clear dismiss affordance.

## TypeScript Types

**`IPopoverOptions`**, **`IPopoverTriggerProps`**, and related shapes below describe **`Popover`**, **`Popover.Trigger`**, and **`Popover.Content`**. Use **`React.ComponentProps<typeof Popover>`** (and child components) in examples when you want typed props variables.

### Root **`Popover`** props

**`children`** plus optional **`className`**, merged with **`IPopoverOptions`**:

| Prop                                            | Default      | Notes                       |
| ----------------------------------------------- | ------------ | --------------------------- |
| **`modal`**                                     | `false`      |                             |
| **`initialOpen`**                               | `false`      | Uncontrolled seed           |
| **`open`**, **`onOpenChange`**                  | —            | Controlled                  |
| **`placement`**                                 | `'bottom'`   | Floating UI placement       |
| **`sameWidth`**                                 | `false`      |                             |
| **`showArrow`**                                 | `false`      |                             |
| **`crossAxisDistance`**, **`mainAxisDistance`** | —            | Offset tuning               |
| **`disabled`**                                  | `false`      |                             |
| **`strategy`**                                  | `'absolute'` | **`'absolute' \| 'fixed'`** |
| **`mode`**                                      | `'click'`    | **`'hover' \| 'click'`**    |
| **`hoverModeProps`**                            | `{}`         | Passed to **`useHover`**    |
| **`arrowRef`**                                  | —            | External arrow ref hook-up  |

### **`Popover.Trigger`**

**`React.HTMLProps<HTMLElement> & { asChild?: boolean; children: React.ReactNode }`**. Without **`asChild`**, renders a **`button type="button"`**; with **`asChild`**, merges props into the child element.

### **`Popover.Content`**

Implemented as **`forwardRef<HTMLDivElement, ICustomContentProps>`** where **`ICustomContentProps`** extends **`React.HTMLProps<HTMLDivElement>`** with:

| Prop                                                                                                    | Notes                                                         |
| ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| **`portalTarget`**                                                                                      | Root element for **`FloatingPortal`**                         |
| **`onHeightChange`**                                                                                    | Called when vertical overflow shifts                          |
| **`contentWidth`**                                                                                      | Pixel width override                                          |
| **`arrowProps`**, **`arrowRef`**, **`showArrow`**, **`arrowWidth`**, **`arrowHeight`**, **`arrowFill`** | Arrow tuning (**`showArrow`** mainly comes from root context) |
| **`focusManagerProps`**                                                                                 | Partial **`FloatingFocusManagerProps`**                       |

## Setup

**Prerequisite:** Dew token CSS from **`@freshworks/dew-styles`** is loaded once at app entry — see **general** documentation.

```typescript
import '@freshworks/dew-components/assets/dew-cmp-reset.css';
import '@freshworks/dew-components/assets/dew-cmp-lib.css';
```

```typescript
import { Popover, TextButton } from '@freshworks/dew-components';
```

## Examples

### Click popover, arrow, same width, fixed content width

```tsx
import { Popover, TextButton } from '@freshworks/dew-components';

export function PopoverBasics() {
	return (
		<div className='fw-flex fw-flex-col fw-gap-400 fw-items-center'>
			<Popover>
				<Popover.Trigger>
					<TextButton variant='secondary'>Open popover</TextButton>
				</Popover.Trigger>
				<Popover.Content className='fw-p-100'>Supporting details for this control.</Popover.Content>
			</Popover>
			<Popover showArrow placement='bottom'>
				<Popover.Trigger>
					<TextButton variant='secondary'>With arrow</TextButton>
				</Popover.Trigger>
				<Popover.Content className='fw-p-100'>Arrow alignment follows placement.</Popover.Content>
			</Popover>
			<Popover sameWidth>
				<Popover.Trigger>
					<TextButton variant='secondary' className='fw-w-[200px]'>
						Same width as trigger
					</TextButton>
				</Popover.Trigger>
				<Popover.Content className='fw-p-100'>Narrow content stretches to match.</Popover.Content>
			</Popover>
			<Popover placement='bottom-start'>
				<Popover.Trigger>
					<TextButton variant='secondary'>Fixed content width</TextButton>
				</Popover.Trigger>
				<Popover.Content className='fw-p-100' contentWidth={250}>
					Longer supporting copy can use a fixed width while the trigger stays compact.
				</Popover.Content>
			</Popover>
		</div>
	);
}
```

### Hover mode, `asChild` trigger, disabled shell

```tsx
import { Popover, TextButton } from '@freshworks/dew-components';

export function PopoverInteraction() {
	return (
		<div className='fw-flex fw-flex-col fw-gap-400 fw-items-center'>
			<Popover mode='hover' hoverModeProps={{ delay: { open: 500, close: 0 } }}>
				<Popover.Trigger>
					<TextButton variant='secondary'>Hover me</TextButton>
				</Popover.Trigger>
				<Popover.Content className='fw-p-100'>
					Hover surfaces useful for supplementary info.
				</Popover.Content>
			</Popover>
			<Popover placement='right-start'>
				<Popover.Trigger asChild>
					<TextButton
						variant='link'
						className='fw-w-full fw-justify-between fw-font-normal'
						prefixIcon='FilterApplied'
						suffixIcon='ChevronRight'
					>
						Filters
					</TextButton>
				</Popover.Trigger>
				<Popover.Content className='fw-p-100'>Filter summary content.</Popover.Content>
			</Popover>
			<Popover disabled>
				<Popover.Trigger>
					<TextButton variant='secondary' disabled>
						Disabled trigger
					</TextButton>
				</Popover.Trigger>
				<Popover.Content className='fw-p-100'>Not reachable while disabled.</Popover.Content>
			</Popover>
		</div>
	);
}
```

### Controlled open (click)

```tsx
import { useState } from 'react';
import { Popover, TextButton } from '@freshworks/dew-components';

export function PopoverControlled() {
	const [open, setOpen] = useState(false);

	return (
		<div className='fw-flex fw-flex-col fw-items-center fw-gap-200'>
			<span className='fw-text-sm'>{open ? 'Popover is open' : 'Popover is closed'}</span>
			<Popover open={open} onOpenChange={setOpen}>
				<Popover.Trigger>
					<TextButton variant='secondary' onClick={() => setOpen((v) => !v)}>
						Toggle
					</TextButton>
				</Popover.Trigger>
				<Popover.Content className='fw-p-100'>Controlled surface body</Popover.Content>
			</Popover>
		</div>
	);
}
```

## Usecases

### “More” panel with nested hover rows

Nested **Popover** instances can model cascading choices—preserve list semantics and keep hover delays humane.

### Form helper copy

Pair **`placement="right-start"`** with **`contentWidth`** so in-form explanations stay readable without covering inputs.

**Additional cases (no full examples):** **`initialOpen`** for onboarding tours; **`strategy="fixed"`** when ancestors apply transforms (set when clipping occurs); **`portalTarget`** for embedding in modals.
