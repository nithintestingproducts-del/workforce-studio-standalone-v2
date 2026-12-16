# Menu

## Component name

- **Documentation topic:** `Menu`
- **Runtime:** **`Menu`**, **`isMenuGroup`** from **`@freshworks/dew-components`**. **`IMenu*`** props and option shapes: **TypeScript Types**.

## Description

**Menu** is a Base UI–backed action menu: a trigger you supply opens a portalled popup list of **`IMenuOption`** rows (flat items or grouped sections). Choosing a row fires its **`onClick`** handler (**action chosen**—this is **not** the bound “selected value” model of **Select**). It is the same menu primitive reused by **DropdownButton** / **SplitButton** patterns, but **`Menu`** exposes full control over the trigger and popup styling (`classNames`, **`positioner`**, **`popupWidth`**).

Use it for overflow actions, “More” patterns, and categorized command lists. Prefer **Select** when the goal is choosing a _value_ for a field; prefer **Menu** when items _perform actions_.

## Design & content guidelines

No standalone `DesignAndContentGuidelines.mdx` exists for **Menu**. The guidance below is inferred from the **Menu** product spec, implementation, and alignment with **Button** menu patterns (labels, **`aria-label`** on the popup, icon slots).

- **Trigger slot:** **`slots.trigger`** is required—either a **`ReactElement`** or **`(props, state) => ReactElement`**. Spread trigger props onto your **TextButton** / **IconButton** and reflect **`state.open`** (e.g. chevron rotation, **`active`**).
- **Options:** Each row needs **`value`** (string) and **`label`**; optional **`description`**, **`prefixIcon`**, **`suffixIcon`**, **`disabled`**. Icons use **`TButtonIconSlot`** (Dew **`IconName`** or `{ custom: true, iconSrc }`).
- **Groups:** Pass **`IMenuGroup`** objects (`label`, **`options`**, optional **`showDivider`**) in the same **`options`** array. Use **`isMenuGroup`** when you need a type guard.
- **Open state:** Support controlled (**`open`**, **`onOpenChange`**) and uncontrolled (**`defaultOpen`**). **`onOpenChange`** receives **`(open, reason, event)`**—the implementation may **`cancel`** hover-dismiss when **`closeOnPointerLeave`** is false.
- **Positioning:** **`positioner`** supports **`side`** (`top` | `bottom` | `left` | `right` | `inline-start` | `inline-end`), **`align`**, offsets, and **`strategy`** (`absolute` | `fixed`). Use **`fixed`** if a transformed ancestor would clip the popup.
- **a11y:** Set **`aria-label`**, **`aria-labelledby`**, or **`aria-describedby`** on the root **`IMenuProps`** so the popup has a name; ensure the trigger has a visible or **`aria-label`** name when using **IconButton**.

## TypeScript Types

**`@freshworks/dew-components`** exports **`Menu`**, **`isMenuGroup`**, and the **`IMenu*`** types summarized below.

### `IMenuOption`

| Field                              | Required | Notes                 |
| ---------------------------------- | -------- | --------------------- |
| **`value`**                        | yes      | String id for the row |
| **`label`**                        | yes      | Primary text          |
| **`disabled`**                     | no       |                       |
| **`description`**                  | no       | Secondary line        |
| **`prefixIcon`**, **`suffixIcon`** | no       | **`TButtonIconSlot`** |

### `IMenuGroup`

| Field             | Required | Notes               |
| ----------------- | -------- | ------------------- |
| **`label`**       | yes      | Section heading     |
| **`options`**     | yes      | **`IMenuOption[]`** |
| **`showDivider`** | no       | Divider after group |

### `IMenuSlots`

| Field         | Required | Notes                                                                                    |
| ------------- | -------- | ---------------------------------------------------------------------------------------- |
| **`trigger`** | yes      | **`ReactElement`** or render function receiving **`props`** and **`{ open, disabled }`** |

### `IMenuPositioner`

| Field                                                                        | Notes                           |
| ---------------------------------------------------------------------------- | ------------------------------- |
| **`side`**, **`sideOffset`**, **`align`**, **`alignOffset`**, **`strategy`** | Match Base UI positioning knobs |

### `IMenuClassNameSlots`

Optional **`root`**, **`trigger`**, **`popup`**, **`list`**, **`option`**.

### `IMenuHandle` (ref)

**`focus()`**, **`blur()`**, **`readonly element`**.

### `IMenuProps`

| Prop                              | Default      | Notes                                                                                  |
| --------------------------------- | ------------ | -------------------------------------------------------------------------------------- | --------- |
| **`options`**                     | —            | **`(IMenuOption \| IMenuGroup)[]`**                                                    |
| **`slots`**                       | —            | **`IMenuSlots`**                                                                       |
| **`onClick`**                     | **required** | **`(option: IMenuOption, event: MouseEvent) => void`** — fired when a row is activated |
| **`open`**, **`defaultOpen`**     | —            | Controlled vs uncontrolled                                                             |
| **`onOpenChange`**                | —            | **`(open: boolean, reason: string, event: Event) => void`**                            |
| **`closeOnClick`**                | `true`       |                                                                                        |
| **`closeOnPointerLeave`**         | `false`      | When `false`, hover-close may be cancelled internally                                  |
| **`disabled`**                    | `false`      |                                                                                        |
| **`positioner`**                  | —            | **`IMenuPositioner`**                                                                  |
| **`popupWidth`**                  | `'auto'`     | **`'trigger'` \| `'auto'`**                                                            |
| **`portalTarget`**                | —            | \*\*`HTMLElement                                                                       | null`\*\* |
| **`rtl`**                         | —            | Sets `dir` on root when boolean                                                        |
| **`className`**, **`classNames`** | —            |                                                                                        |
| **`aria-*`**, **`id`**            | —            |                                                                                        |

## Setup

**Prerequisite:** Dew token CSS from **`@freshworks/dew-styles`** is loaded once at app entry — see **general** documentation.

```typescript
import '@freshworks/dew-components/assets/dew-cmp-reset.css';
import '@freshworks/dew-components/assets/dew-cmp-lib.css';
```

```typescript
import { Menu, isMenuGroup, type IMenuOption, type IMenuGroup } from '@freshworks/dew-components';
import { TextButton, IconButton } from '@freshworks/dew-components';
```

## Examples

### Text trigger with icons, descriptions, and sections

```tsx
import { Menu, type IMenuOption, type IMenuGroup } from '@freshworks/dew-components';
import { TextButton, IconButton } from '@freshworks/dew-components';

const basicOptions: IMenuOption[] = [
	{ value: 'edit', label: 'Edit' },
	{ value: 'duplicate', label: 'Duplicate' },
	{ value: 'archive', label: 'Archive' },
	{ value: 'delete', label: 'Delete', disabled: true },
];

const iconOptions: IMenuOption[] = [
	{ value: 'edit', label: 'Edit', prefixIcon: 'Edit' },
	{ value: 'copy', label: 'Copy Link', prefixIcon: 'Copy' },
	{ value: 'share', label: 'Share', prefixIcon: 'Share' },
	{ value: 'delete', label: 'Delete', prefixIcon: 'Delete', disabled: true },
];

const descriptionOptions: IMenuOption[] = [
	{
		value: 'edit',
		label: 'Edit',
		description: 'Modify this item',
		prefixIcon: 'Edit',
	},
	{
		value: 'duplicate',
		label: 'Duplicate',
		description: 'Create a copy of this item',
		prefixIcon: 'Copy',
	},
	{
		value: 'archive',
		label: 'Archive',
		description: 'Move to archive',
		prefixIcon: 'Archive',
	},
];

const groupedOptions: (IMenuOption | IMenuGroup)[] = [
	{
		label: 'File',
		options: [
			{ value: 'new', label: 'New File' },
			{ value: 'open', label: 'Open File' },
			{ value: 'save', label: 'Save' },
		],
	},
	{
		label: 'Edit',
		options: [
			{ value: 'undo', label: 'Undo' },
			{ value: 'redo', label: 'Redo' },
			{ value: 'cut', label: 'Cut' },
		],
		showDivider: true,
	},
];

export function MenuPatterns() {
	return (
		<div className='fw-flex fw-flex-col fw-gap-400'>
			<Menu
				options={basicOptions}
				slots={{
					trigger: (props, state) => (
						<TextButton
							{...props}
							variant='primary'
							active={state.open}
							suffixIcon={state.open ? 'ChevronUp' : 'ChevronDown'}
						>
							Actions
						</TextButton>
					),
				}}
				onClick={(option) => console.log(option.value)}
				aria-label='Document actions'
			/>
			<Menu
				options={iconOptions}
				slots={{
					trigger: <IconButton iconName='MoreVertical' aria-label='More actions' withBackground />,
				}}
				onClick={(option) => console.log(option.value)}
				positioner={{ side: 'bottom', sideOffset: 8 }}
				aria-label='More actions'
			/>
			<Menu
				options={descriptionOptions}
				slots={{
					trigger: (props, state) => (
						<TextButton
							{...props}
							variant='secondary'
							active={state.open}
							suffixIcon={state.open ? 'ChevronUp' : 'ChevronDown'}
						>
							Actions
						</TextButton>
					),
				}}
				onClick={(option) => console.log(option.value)}
				aria-label='Item actions'
			/>
			<Menu
				options={groupedOptions}
				slots={{
					trigger: (props, state) => (
						<TextButton
							{...props}
							variant='secondary'
							active={state.open}
							suffixIcon={state.open ? 'ChevronUp' : 'ChevronDown'}
						>
							Grouped Menu
						</TextButton>
					),
				}}
				onClick={(option) => console.log(option.value)}
				aria-label='Grouped menu'
			/>
		</div>
	);
}
```

### Controlled open state, keep-open on click, trigger-matched width, sides

```tsx
import { useState } from 'react';
import { Menu, type IMenuOption } from '@freshworks/dew-components';
import { TextButton } from '@freshworks/dew-components';

const basicOptions: IMenuOption[] = [
	{ value: 'edit', label: 'Edit' },
	{ value: 'duplicate', label: 'Duplicate' },
	{ value: 'archive', label: 'Archive' },
	{ value: 'delete', label: 'Delete', disabled: true },
];

export function MenuAdvanced() {
	const [isOpen, setIsOpen] = useState(false);

	return (
		<div className='fw-flex fw-flex-col fw-gap-400'>
			<div className='fw-flex fw-items-center fw-gap-200'>
				<Menu
					options={basicOptions}
					slots={{
						trigger: (props, state) => (
							<TextButton
								{...props}
								variant='secondary'
								active={state.open}
								suffixIcon={state.open ? 'ChevronUp' : 'ChevronDown'}
							>
								Controlled Menu
							</TextButton>
						),
					}}
					onClick={(option) => console.log(option.value)}
					open={isOpen}
					onOpenChange={(open) => setIsOpen(open)}
					aria-label='Controlled menu'
				/>
				<span className='fw-text-sm fw-text-secondary'>Menu is {isOpen ? 'open' : 'closed'}</span>
			</div>
			<Menu
				options={basicOptions}
				slots={{
					trigger: (props, state) => (
						<TextButton
							{...props}
							variant='secondary'
							active={state.open}
							suffixIcon={state.open ? 'ChevronUp' : 'ChevronDown'}
						>
							Stay Open
						</TextButton>
					),
				}}
				onClick={(option) => console.log(option.value)}
				closeOnClick={false}
				aria-label='Persistent menu'
			/>
			<Menu
				options={basicOptions}
				slots={{
					trigger: (props, state) => (
						<TextButton
							{...props}
							variant='secondary'
							active={state.open}
							className='fw-w-[220px] fw-justify-between'
							suffixIcon={state.open ? 'ChevronUp' : 'ChevronDown'}
						>
							Trigger Width Menu
						</TextButton>
					),
				}}
				onClick={(option) => console.log(option.value)}
				popupWidth='trigger'
				aria-label='Trigger-width menu'
			/>
			<div className='fw-flex fw-flex-wrap fw-gap-200'>
				{(['bottom', 'top', 'left', 'right'] as const).map((side) => (
					<Menu
						key={side}
						options={basicOptions}
						slots={{
							trigger: (props, state) => (
								<TextButton
									{...props}
									variant='secondary'
									active={state.open}
									suffixIcon={state.open ? 'ChevronUp' : 'ChevronDown'}
								>
									{side}
								</TextButton>
							),
						}}
						onClick={(option) => console.log(option.value)}
						positioner={{ side, sideOffset: 8 }}
						aria-label={`Menu on ${side}`}
					/>
				))}
			</div>
		</div>
	);
}
```

## Usecases

### Toolbar overflow on a data table

Use **IconButton** + **Menu** with **`prefixIcon`** options and an **`aria-label`** on both trigger and menu.

### Controlled menu tied to route or drawer state

Hold **`open`** in parent state and close on **`onClick`** after handling the action, or temporarily set **`closeOnClick={false}`** if selection should not dismiss the surface.

**Additional cases (no full examples):** **`rtl={true}`** for RTL pages; **`portalTarget`** to render into a specific element; **`classNames.popup`** for product-specific density.
