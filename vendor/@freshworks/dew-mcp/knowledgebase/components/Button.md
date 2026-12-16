# Button

> **DropdownButton, SplitButton, TextButton, IconButton, or HyperlinkButton?** Dew documents the whole button family **here**, under the single topic **Button**. There is no separate documentation page named `DropdownButton`—search or open **Button** and jump to the section for your variant.

## Component name

- **Documentation topic:** `Button` (covers **`TextButton`**, **`IconButton`**, **`DropdownButton`**, **`SplitButton`**, **`HyperlinkButton`**—there is no separate topic per variant.)
- **Package:** **`TextButton`**, **`IconButton`**, **`DropdownButton`**, **`SplitButton`**, **`HyperlinkButton`** from **`@freshworks/dew-components`**. No default export named **`Button`**.

## Description

The **Button** family in Dew covers five public building blocks: **TextButton**, **IconButton**, **DropdownButton**, **SplitButton**, and **HyperlinkButton**. Together they handle primary UI actions—submitting forms, opening menus, compact toolbar actions, combined “default + alternatives” patterns, and real navigation via URLs.

Use **TextButton** for labeled actions; **IconButton** when the icon alone is universally understood; **DropdownButton** when one control opens a menu of related options; **SplitButton** when the main click runs the default action and the chevron exposes variants; **HyperlinkButton** when the interaction must be **navigation** (`<a>`), not a script-driven action. All button-style controls share **`default` / `mini`** sizing; text and menu triggers also support **`primary`**, **`secondary`**, **`link`**, **`destructive`**, and **`custom`** variants where applicable.

## Design & content guidelines

Guidelines below are distilled from each button variant’s `DesignAndContentGuidelines.mdx` in the component library. Use **sentence case**, short verb-first labels for actions, and noun-style labels for menus when appropriate. Prefer **disabling** over hiding controls when an action exists but is unavailable.

### TextButton

- **When to use:** Explicit user-triggered actions (save, submit, confirm, delete, open dialog, load more). Not for passive URL navigation (**HyperlinkButton**), icon-only affordances (**IconButton**), or choosing among several promoted actions (**DropdownButton** / **SplitButton**).
- **Variants:** `primary` (at most one per section—main focal action), `secondary` (supporting), `link` (low-emphasis inline actions), `destructive` (irreversible / high risk), `custom` (surface-defined styling, no default brand fill).
- **Sizes:** `default` (~32 px height) for standard UI; `mini` (~24 px) for dense tables, cards, repeated secondary actions.
- **States:** **`disabled`** when the action is invalid in context—keep visible; **`loading`** during async work—clear as soon as finished; **`active`** while associated UI (e.g. modal) is open—clear when it closes.
- **Icons:** Optional **`prefixIcon`** / **`suffixIcon`** (Dew icon name or `{ custom: true, iconSrc }`). Reinforce the label; do not rely on icon alone. Avoid both prefix and suffix unless layout demands it.
- **Accessibility:** **`children`** must provide the visible and primary accessible name. With **`disabled`** or **`loading`**, the control is non-interactive; provide page context for why the action is unavailable.

**Content:** Labels are concise verb phrases (“Save”, “Delete report”, “Add team member”). No title case, all caps, or `&` instead of “and”.

### IconButton

- **When to use:** Compact actions recognizable from the icon (edit, delete, close, search); toolbars; per-row table actions. Avoid ambiguous icons, primary CTAs, navigation (**HyperlinkButton**), or destructive actions without confirmation when risk isn’t clear.
- **Sizes:** Same **`default`** / **`mini`** density rules as TextButton.
- **Background:** **`withBackground`** for stronger affordance on busy surfaces or isolated controls; avoid background on every icon in a row.
- **Icon color:** Optional **`iconColor`** (CSS color or design token). Prefer tokens for theme/dark mode; defaults follow disabled/active state.
- **States:** **`active`** for sustained “on” visuals (e.g. panel open); ignored when disabled or loading. **`loading`** shows spinner instead of icon; don’t leave loading on indefinitely.
- **Accessibility:** **`aria-label` is required**—short verb phrase, unique when repeated (e.g. include row entity). Do not substitute `title` for **`aria-label`**.

### SplitButton

- **When to use:** One clear default action plus a small set of closely related alternatives (e.g. Save + Save as draft). Not for unrelated actions, a single action only (**TextButton**), or equally weighted options (**DropdownButton** or separate buttons).
- **Variants:** **`primary`**, **`secondary`**, **`destructive`**, **`custom`** only—**`link` is not supported** (`TSplitButtonVariant`).
- **Sizes:** Main segment and chevron scale together (`default` / `mini`).
- **States:** Menu **open** state should match real popup visibility (use **`open`** / default **`defaultOpen`** and **`onOpenChange`**). **`disabled`** disables **both** segments. **`loading`** spins the main button and blocks both parts. **`active`** for sustained pressed UI tied to the control.
- **Accessibility:** Main button **`children`** name the primary action. Chevron trigger exposes menu semantics (`aria-haspopup`, `aria-expanded`). Default **`triggerAriaLabel`** is **`"More options"`**; override with **`triggerAriaLabel`** when multiple split buttons make that ambiguous. Menu popup **`aria-label`** defaults from **`menuAriaLabel`** or derived from **string** `children`.

**Content:** Primary label = default action (“Save”, “Export”). Menu options = specific alternates (“Save as draft”, “Export as CSV”). Sentence case; no “&” for “and”. Option labels must not merely repeat the primary label.

### DropdownButton

- **When to use:** One control opens a **menu** of related actions (export formats, overflow actions). Not for a single action (**TextButton**), always-visible choices (**RadioGroup** / multiple buttons), or URL navigation (**HyperlinkButton**).
- **Variants / sizes / states:** Same variant set as TextButton (`primary` … `custom`). Open state: use **`open`**, **`defaultOpen`**, **`onOpenChange`** (implementation uses these props—not a separate `isOpen` prop). **`loading`** disables opening until ready. **`disabled`** keeps the control visible. While the menu is open, visuals treat the trigger as active (`active || open`).
- **Accessibility:** Trigger has **`aria-haspopup="menu"`** and **`aria-expanded`**. Prefer visible **`children`** describing the menu category (“Export”, “Actions”); add **`aria-label`** when a short label is repeated. **`menuAriaLabel`** overrides the popup’s **`aria-label`**; if **`children`** is not a plain string and you need a name, set **`menuAriaLabel`**.

**Content:** Label = category of menu items (noun / noun phrase); avoid “Click to…”, “Select…”. Sentence case for labels and options.

### HyperlinkButton

- **When to use:** Navigate to a URL (internal route or external). Not for mutations or side effects—use **TextButton** / **IconButton**.
- **Sizes:** `default` / `mini`; match surrounding text size.
- **Icons:** Optional **`prefixIcon`**. When **`target="_blank"`**, a **new-tab** icon shows by default (**`newTabIcon`**, default `true`); set **`newTabIcon={false}`** only if context already explains new-tab behavior.
- **States:** Disabled: **`aria-disabled`**, **`href`** removed, clicks prevented—keep visible.** Normal:** hover/focus use weight + underline so state isn’t color-only.
- **Accessibility:** Native **`<a>`**. For **`target="_blank"`**, **`rel`** defaults to **`noopener noreferrer`** unless **`rel`** is set. If the new-tab icon is hidden, ensure copy explains new-tab behavior. Use **`aria-label`** when the visible text is vague or duplicated (“Learn more” with weak context).

**Content:** Label describes the **destination** (“View invoice #1042”, “Privacy policy”), not “click here”. Prefer 2–5 words; “Learn more” only with preceding context; no period after “Learn more” as the sentence end. Sentence case; no “&” for “and”.

## TypeScript Types

The tables document **`ITextButtonProps`**, **`IMenuTriggerProps`**, menu types, and each variant’s props. **Fenced examples:** use **`import type { IMenuOption, IMenuGroup, IMenuPositioner } from '@freshworks/dew-components'`** for shared menu types; use **`React.ComponentProps<typeof TextButton>`** (or **`IconButton`**, **`DropdownButton`**, **`SplitButton`**, **`HyperlinkButton`**) when you need a typed props variable for button-specific **`I*`** shapes.

### Shared types

| Name                      | Role                                                                                                                                                                                                                                                                                                                |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`TButtonVariant`**      | `'primary' \| 'secondary' \| 'link' \| 'destructive' \| 'custom'`                                                                                                                                                                                                                                                   |
| **`TSplitButtonVariant`** | **`TButtonVariant` without `'link'`**                                                                                                                                                                                                                                                                               |
| **`TButtonSize`**         | `'default' \| 'mini'`                                                                                                                                                                                                                                                                                               |
| **`TButtonIconSlot`**     | Dew **`IconName`** or `{ custom: true; iconSrc: string }`                                                                                                                                                                                                                                                           |
| **`IMenuTriggerProps`**   | Shared menu wiring: **`options`**, **`onOptionSelect`**, **`open`**, **`defaultOpen`**, **`onOpenChange`**, **`positioner`**, **`closeOnClick`** (default `true`), **`closeOnPointerLeave`** (default `false`), **`portalTarget`**, **`popupWidth`** (`'trigger' \| 'auto'`, default `'auto'`), **`menuAriaLabel`** |

**`IMenuOption`** (from Menu): **`value`**, **`label`**, optional **`disabled`**, **`description`**, **`prefixIcon`**, **`suffixIcon`**.

**`IMenuPositioner`**: **`side`**, **`sideOffset`**, **`align`**, **`alignOffset`**, **`strategy`**.

**`IDropdownOption`** is a **deprecated** alias of **`IMenuOption`**.

### TextButton — `ITextButtonProps`

Extends **`Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'type'>`** with:

| Prop                               | Required | Default     | Notes                                            |
| ---------------------------------- | -------- | ----------- | ------------------------------------------------ |
| **`children`**                     | yes      | —           | Label (**`ReactNode`**); primary accessible name |
| **`variant`**                      | no       | `'primary'` | **`TButtonVariant`**                             |
| **`size`**                         | no       | `'default'` | **`TButtonSize`**                                |
| **`type`**                         | no       | `'button'`  | `'button' \| 'reset' \| 'submit'`                |
| **`disabled`**                     | no       | `false`     |                                                  |
| **`loading`**                      | no       | `false`     | Spinner; also disables interaction               |
| **`active`**                       | no       | `false`     | Sustained pressed/selected visuals               |
| **`prefixIcon`**, **`suffixIcon`** | no       | —           | **`TButtonIconSlot`**                            |

Forwarded: standard **`button`** attributes and event handlers (e.g. **`onClick`**, **`className`**, **`aria-*`**). Ref: **`HTMLButtonElement`**.

### IconButton — `IIconButtonProps`

Discriminated union:

1. **`IIconButtonWithName`:** **`iconName: IconName`**, **`iconSrc`** must not be set.
2. **`IIconButtonWithCustomIcon`:** **`iconName: 'custom'`** and **`iconSrc: string`** (required).

Common fields (both branches):

| Prop                 | Required | Default     | Notes              |
| -------------------- | -------- | ----------- | ------------------ |
| **`aria-label`**     | yes      | —           | Accessible name    |
| **`size`**           | no       | `'default'` |                    |
| **`type`**           | no       | `'button'`  |                    |
| **`disabled`**       | no       | `false`     |                    |
| **`loading`**        | no       | `false`     |                    |
| **`active`**         | no       | `false`     |                    |
| **`withBackground`** | no       | `false`     |                    |
| **`iconColor`**      | no       | —           | CSS color override |

Ref: **`HTMLButtonElement`**.

### DropdownButton — `IDropdownButtonProps`

**`Omit<ITextButtonProps, 'suffixIcon'> & IMenuTriggerProps`** — no **`suffixIcon`** (chevron occupies the trailing slot). Same **`variant` / `size` / `loading` / `active` / `prefixIcon`** as TextButton plus menu props above. Ref: **`HTMLButtonElement`**.

### SplitButton — `ISplitButtonProps`

**`Omit<ITextButtonProps, 'onClick' | 'suffixIcon' | 'variant'> & IMenuTriggerProps`** reintroduces:

| Prop                   | Required | Default          | Notes                                                       |
| ---------------------- | -------- | ---------------- | ----------------------------------------------------------- |
| **`variant`**          | no       | `'primary'`      | **`TSplitButtonVariant`** (no **`link`**)                   |
| **`onClick`**          | no       | —                | **`MouseEvent<HTMLButtonElement>`** — **main segment only** |
| **`triggerAriaLabel`** | no       | `'More options'` | Chevron trigger accessible name                             |

Ref **forwarding** attaches to the **main** button only (not the chevron). **`className`** applies to the **outer** split container.

### HyperlinkButton — `IHyperlinkButtonProps`

Extends **`Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href'>`**:

| Prop             | Required | Default     | Notes                                  |
| ---------------- | -------- | ----------- | -------------------------------------- |
| **`href`**       | yes\*    | —           | \*Omitted from DOM when **`disabled`** |
| **`children`**   | yes      | —           | Link text                              |
| **`size`**       | no       | `'default'` |                                        |
| **`disabled`**   | no       | `false`     |                                        |
| **`prefixIcon`** | no       | —           | **`TButtonIconSlot`**                  |
| **`newTabIcon`** | no       | `true`      | Shown when **`target === '_blank'`**   |

**`target`**, **`rel`**, **`onClick`**, etc. pass through to **`<a>`**; **`rel`** defaults to **`noopener noreferrer`** for **`target="_blank"`** when **`rel`** is unset. No **`loading`** or **`variant`**. Ref: **`HTMLAnchorElement`**.

### `IButtonBaseProps`

Internal base for TextButton / ButtonBase; consumer-facing props are described on **`ITextButtonProps`** above.

## Setup

**Prerequisite:** Dew token CSS from **`@freshworks/dew-styles`** is loaded once at app entry — see **general** documentation.

```typescript
import '@freshworks/dew-components/assets/dew-cmp-reset.css';
import '@freshworks/dew-components/assets/dew-cmp-lib.css';
```

```typescript
import {
	TextButton,
	IconButton,
	DropdownButton,
	SplitButton,
	HyperlinkButton,
	type IMenuOption,
} from '@freshworks/dew-components';
```

## Examples

### TextButton — variants, loading, and icons

```tsx
import { TextButton } from '@freshworks/dew-components';

export function TextButtonExamples() {
	return (
		<div className='fw-flex fw-flex-col fw-gap-200'>
			<TextButton type='submit' variant='primary'>
				Save and close
			</TextButton>
			<TextButton variant='secondary' prefixIcon='CirclePlus'>
				Add team member
			</TextButton>
			<TextButton variant='destructive' suffixIcon='Delete'>
				Delete report
			</TextButton>
			<TextButton variant='link' loading>
				Saving…
			</TextButton>
			<TextButton variant='custom' active>
				Filters
			</TextButton>
		</div>
	);
}
```

### IconButton — sizes, background, custom icon

```tsx
import { IconButton } from '@freshworks/dew-components';

export function IconButtonExamples() {
	return (
		<div className='fw-flex fw-gap-200 fw-items-center'>
			<IconButton iconName='Tickets' aria-label='Open tickets' size='default' />
			<IconButton iconName='Delete' aria-label='Delete row 4' size='mini' withBackground />
			<IconButton
				iconName='custom'
				iconSrc='https://example.com/asset.svg'
				aria-label='Open partner app'
				iconColor='var(--color-icon-inverse)'
			/>
		</div>
	);
}
```

### DropdownButton — options, controlled open, positioning

```tsx
import { useState } from 'react';
import { DropdownButton, TextButton, type IMenuOption } from '@freshworks/dew-components';

const exportOptions: IMenuOption[] = [
	{ label: 'Export as PDF', value: 'pdf' },
	{ label: 'Export as CSV', value: 'csv' },
	{ label: 'Export as XLSX', value: 'xlsx', disabled: true },
];

export function DropdownExample() {
	const [open, setOpen] = useState(false);

	return (
		<div className='fw-flex fw-flex-col fw-gap-200 fw-items-start'>
			<DropdownButton
				variant='primary'
				prefixIcon='Plus'
				options={exportOptions}
				onOptionSelect={(opt) => console.log(opt.value)}
				positioner={{ side: 'bottom', align: 'start', sideOffset: 4 }}
			>
				Export
			</DropdownButton>

			<div className='fw-flex fw-items-center fw-gap-100'>
				<TextButton size='mini' variant='secondary' onClick={() => setOpen((o) => !o)}>
					Toggle menu
				</TextButton>
				<DropdownButton
					variant='secondary'
					options={exportOptions}
					open={open}
					onOpenChange={(next) => setOpen(next)}
					menuAriaLabel='Export formats'
				>
					Controlled
				</DropdownButton>
			</div>
		</div>
	);
}
```

### SplitButton — primary click vs menu, rich options

```tsx
import { SplitButton, type IMenuOption } from '@freshworks/dew-components';

const saveAlternatives: IMenuOption[] = [
	{ label: 'Save as draft', value: 'draft' },
	{ label: 'Save and close', value: 'close' },
	{ label: 'Save as template', value: 'template', disabled: true },
];

const exportAlternatives: IMenuOption[] = [
	{ label: 'Export as PDF', value: 'pdf', prefixIcon: 'Download' },
	{ label: 'Export as CSV', value: 'csv', prefixIcon: 'Download' },
];

export function SplitExamples() {
	return (
		<div className='fw-flex fw-flex-col fw-gap-200'>
			<SplitButton
				variant='primary'
				prefixIcon='Check'
				options={saveAlternatives}
				onClick={() => console.log('default save')}
				onOptionSelect={(opt) => console.log('menu:', opt.value)}
				triggerAriaLabel='More save options'
			>
				Save
			</SplitButton>

			<SplitButton
				variant='secondary'
				size='mini'
				options={exportAlternatives}
				onClick={() => console.log('export default')}
				positioner={{ side: 'top', align: 'end' }}
			>
				Export
			</SplitButton>
		</div>
	);
}
```

### HyperlinkButton — new tab, prefix icon, disabled

```tsx
import { HyperlinkButton } from '@freshworks/dew-components';

export function HyperlinkExamples() {
	return (
		<div className='fw-flex fw-flex-col fw-gap-200'>
			<HyperlinkButton href='/settings/profile'>View profile</HyperlinkButton>

			<HyperlinkButton
				href='https://developer.freshworks.com'
				target='_blank'
				prefixIcon='CirclePlus'
				aria-label='Open Freshworks developer documentation in a new tab'
			>
				Developer docs
			</HyperlinkButton>

			<HyperlinkButton href='https://example.com/unavailable' disabled>
				Unavailable destination
			</HyperlinkButton>

			<HyperlinkButton href='#' target='_blank' newTabIcon={false} size='mini'>
				Opens in new tab (icon suppressed)
			</HyperlinkButton>
		</div>
	);
}
```

### Advanced customization — menu and portal

Use **`portalTarget`** to render the menu into a specific element, and **`popupWidth: 'trigger'`** to match trigger width. **`closeOnPointerLeave`** (default `false`) aligns with Menu behavior; SplitButton additionally suppresses closing from **trigger-hover** when **`closeOnPointerLeave`** is false (implementation detail—prefer the provided defaults unless product requires hover dismissal).

```tsx
import { useState } from 'react';
import { DropdownButton, type IMenuOption } from '@freshworks/dew-components';

const opts: IMenuOption[] = [{ label: 'One', value: '1' }];

export function PortalExample() {
	const [portalRoot, setPortalRoot] = useState<HTMLDivElement | null>(null);

	return (
		<div ref={setPortalRoot}>
			<DropdownButton
				options={opts}
				portalTarget={portalRoot}
				popupWidth='trigger'
				closeOnPointerLeave
			>
				Anchored menu
			</DropdownButton>
		</div>
	);
}
```

## Usecases

### 1. Form primary and secondary actions

Use **`TextButton`** with **`type="submit"`** for submit, **`variant="secondary"`** for cancel or back, **`loading`** during **`fetch`**, and **`disabled`** when validation fails. Keeps one **`primary`** per form section.

### 2. Table row overflow

Pair **`IconButton`** (**`aria-label`** includes row id) for **edit/delete**, and **`DropdownButton`** **`size="mini"`** **`variant="secondary"`** for **row actions** when multiple operations exist.

### 3. Save / export with alternatives

**`SplitButton`** runs the happy-path **`onClick`** on the main segment; **`onOptionSelect`** handles “Save as…” or format variants. Set **`menuAriaLabel`** when **`children`** is not a plain string.

**Additional scenarios (no full snippets):** OAuth / SSO sign-in rows (**`prefixIcon`** with **`External/*`** icons), destructive confirmation dialogs (**`variant="destructive"`**), inline “Learn more” after descriptive copy (**HyperlinkButton**), controlled **`open`** for coordinated UX with other UI, **`HyperlinkButton`** with **`prefixIcon`** only (no new-tab icon) for same-document anchors.
