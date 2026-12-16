# Accordion

## Component name

**Accordion** (documentation topic: `Accordion`)

Public compound API: **`Accordion`**, **`AccordionItem`**, **`AccordionHeader`**, **`AccordionContent`** — import from `@freshworks/dew-components`.

---

## Description

The Dew **Accordion** presents a vertical stack of collapsible sections. Each section has a header control that expands or collapses its associated content, supporting **progressive disclosure** on long or dense pages.

Use it for settings groups, FAQs, categorized help, and side panels where users should focus on one section at a time or compare a few open sections. The root supports **`single`** (one open item) or **`multiple`** (several open), optional **non-collapsible** behavior in single mode, **default** vs **floating** visual variants, and root- or item-level **disabled** states. Headers are native **buttons** with full keyboard list navigation (arrows, Home, End) and correct ARIA wiring for assistive technologies.

---

## Design & content guidelines

Distilled from `DesignAndContentGuidelines.mdx`.

### When to use

| Use for                                               | Avoid for                                                                 |
| ----------------------------------------------------- | ------------------------------------------------------------------------- |
| Progressive disclosure on long pages or dense layouts | Short content that fits in one view                                       |
| Settings, FAQs, categorized information               | Content users must compare across _all_ sections at once without toggling |
| Hiding secondary detail to reduce cognitive load      | Critical information that must always be visible                          |
| Side panels / drawers with limited vertical space     | Primary **navigation** (use a nav component)                              |

### Type: `single` vs `multiple`

- **`single`**: Only one section open at a time. Prefer when sections are mutually exclusive or space is tight (e.g. settings drawer).
- **`multiple`**: Any number of sections may be open. Prefer when users cross-reference content across sections.

In **`single`** mode, **`isCollapsible`** controls whether the open item can be closed so that **no** item is open. Set **`isCollapsible={false}`** when at least one section must always stay open (e.g. a required step). **`isCollapsible`** does not apply to **`multiple`** (typed as `never`).

### Variants

- **`default`**: Card-style surface, border, spacing between items — general page use.
- **`floating`**: Transparent item background, bottom dividers, more padding — use **inside** cards, panels, or other containers.

### Chevron position

- **`after`** (default): Standard settings / FAQ layout.
- **`before`**: Tree-like or left-anchored disclosure patterns.

Do not mix chevron sides across accordions on the same page arbitrarily. Do not remove the chevron affordance.

### Leading icon

`AccordionHeader` supports **`icon`** (custom node) and defaults to a check-circle-style icon. Use a meaningful icon for status or category; use **`hideIcon`** when icons add noise without meaning. Avoid leaving the default check icon when it wrongly implies “completed.”

### Disabled state

Use **`disabled`** on **`Accordion`** to lock the whole pattern, or on **`AccordionItem`** for one section. Keep disabled sections **visible**; pair with **Tooltip** or **InlineMessage** to explain why. Do not silently hide unavailable sections.

### Accessibility (design)

- Each header is a **`<button>`** with **`aria-expanded`**, **`aria-controls`**, and (when disabled) **`aria-disabled`**.
- Arrow keys move focus between headers; **Home** / **End** jump to first / last enabled header.
- Pass stable **`id`** on **`AccordionItem`** when header/content IDs must be stable (e.g. SSR). IDs drive **`aria-controls`** / **`aria-labelledby`**.
- Do not rely on the chevron alone; the **entire header button** is the interactive target.

### Header writing

- Short, descriptive **noun phrases** (sentence case), parallel structure across items.
- FAQs: full questions (e.g. “How do I reset my password?”).
- Avoid vague labels (“More”, “Details”) and duplicated headers.

### Panel content writing

- Lead with the important information; one topic per section.
- Prefer lists, short paragraphs, or tables over long dense prose.

### Accessible name

Header **children** provide the accessible name. If ambiguous, pass **`aria-label`** on **`AccordionHeader`**. Never use **`aria-label="Accordion"`** or the raw component name as the label.

---

## TypeScript Types

Public props for **`Accordion`**, **`AccordionItem`**, **`AccordionHeader`**, and **`AccordionContent`**—**`I*`** / **`T*`** names match **`@freshworks/dew-components`** (tables below).

### `EAccordionType`

Source enum (**`EAccordionType.SINGLE`**, **`EAccordionType.MULTIPLE`**). The **`type`** prop on **`Accordion`** accepts the string literals **`'single' | 'multiple'`** (see **`IAccordionProps`**).

### `TAccordionType`, `TAccordionVariant`, `TChevronPosition`

- **`TAccordionType`**: `'single' | 'multiple'`
- **`TAccordionVariant`**: `'default' | 'floating'`
- **`TChevronPosition`**: `'before' | 'after'`

### `IAccordionValueChangeMeta`

- **`currentItem`**: `string` — item `value` that was toggled.
- **`isOpen`**: `boolean` — whether that item is open **after** the interaction.

### `IAccordionListNavigationProps`

Subset of Floating UI **`UseListNavigationProps`**: optional **`loop`**, **`orientation`**, **`focusItemOnOpen`**, **`focusItemOnHover`**. Passed as **`Accordion`**’s **`listNavigationProps`** to tweak keyboard navigation (defaults: vertical list, looping on).

### `IAccordionProps` (discriminated union)

**Shared (both branches)**

| Prop                                                     | Type                            | Default                            | Purpose                                         |
| -------------------------------------------------------- | ------------------------------- | ---------------------------------- | ----------------------------------------------- |
| **`children`**                                           | `ReactNode`                     | —                                  | **Required.** `AccordionItem` nodes.            |
| **`variant`**                                            | `TAccordionVariant`             | `'default'`                        | Visual style.                                   |
| **`disabled`**                                           | `boolean`                       | `false`                            | Disables interaction for **all** items.         |
| **`listNavigationProps`**                                | `IAccordionListNavigationProps` | —                                  | Optional Floating UI list-navigation overrides. |
| **`className`**, **`...HTMLAttributes<HTMLDivElement>`** | —                               | Forwarded to the root **`<div>`**. |

**`type: 'single'`**

| Prop                | Type                                         | Default | Purpose                                                                                             |
| ------------------- | -------------------------------------------- | ------- | --------------------------------------------------------------------------------------------------- |
| **`type`**          | `'single'`                                   | —       | **Required** discriminator.                                                                         |
| **`value`**         | `string`                                     | —       | Controlled open item **`value`**.                                                                   |
| **`defaultValue`**  | `string`                                     | —       | Uncontrolled initial open item.                                                                     |
| **`onValueChange`** | `(value: string \| undefined, meta) => void` | —       | Fires on toggle; `value` **`undefined`** when all collapsed (**if** `isCollapsible` allows it).     |
| **`isCollapsible`** | `boolean`                                    | `true`  | When **`false`**, the open item cannot be fully closed (always one stays open when one was opened). |

**`type: 'multiple'`**

| Prop                | Type                              | Default | Purpose                                        |
| ------------------- | --------------------------------- | ------- | ---------------------------------------------- |
| **`type`**          | `'multiple'`                      | —       | **Required** discriminator.                    |
| **`value`**         | `string[]`                        | —       | Controlled set of open item values.            |
| **`defaultValue`**  | `string[]`                        | —       | Uncontrolled initial open set.                 |
| **`onValueChange`** | `(value: string[], meta) => void` | —       | Fires on toggle.                               |
| **`isCollapsible`** | `never`                           | —       | **Do not pass** — not meaningful for multiple. |

**Controlled vs uncontrolled:** When **`value !== undefined`**, the accordion is controlled; **`defaultValue`** is ignored.

### `IAccordionItemProps`

| Prop              | Type        | Required | Purpose                                                                                  |
| ----------------- | ----------- | -------- | ---------------------------------------------------------------------------------------- |
| **`value`**       | `string`    | Yes      | Stable id for selection state (must be unique among siblings).                           |
| **`children`**    | `ReactNode` | Yes      | Typically one `AccordionHeader` + one `AccordionContent`.                                |
| **`id`**          | `string`    | No       | Overrides generated id base for **`head-…`** / **`content-…`** element ids used in ARIA. |
| **`disabled`**    | `boolean`   | No       | Disables **this** item (merged with root `disabled`).                                    |
| **`data-testid`** | `string`    | No       | Overrides default **`accordion-item`**.                                                  |

### `IAccordionHeaderProps`

Extends **`ButtonHTMLAttributes<HTMLButtonElement>`** (e.g. **`aria-label`**, **`onClick`**, **`onKeyDown`**). **`onClick`/`onKeyDown`**: handlers run first; call **`preventDefault()`** on the **synthetic event** where you need to block the built-in toggle.

| Prop                  | Type               | Default                     | Purpose                                                                    |
| --------------------- | ------------------ | --------------------------- | -------------------------------------------------------------------------- |
| **`children`**        | `ReactNode`        | —                           | **Required.** Visible title.                                               |
| **`icon`**            | `ReactNode`        | Default check-circle `Icon` | Leading icon slot.                                                         |
| **`hideIcon`**        | `boolean`          | `false`                     | Hides leading icon (chevron remains unless you customize via composition). |
| **`chevronPosition`** | `TChevronPosition` | `'after'`                   | Chevron before or after title/icon block.                                  |
| **`data-testid`**     | `string`           | No                          | Default **`accordion-header`**.                                            |

### `IAccordionContentProps`

Extends **`HTMLAttributes<HTMLElement>`**. Rendered as a **`<section>`** with **`ref`** forwarded to it.

| Prop              | Type        | Required | Purpose                          |
| ----------------- | ----------- | -------- | -------------------------------- |
| **`children`**    | `ReactNode` | Yes      | Panel body.                      |
| **`data-testid`** | `string`    | No       | Default **`accordion-content`**. |

---

## Setup

**Documentation topic:** **`Accordion`** — informal names and global install/CSS guidance live under topic **`general`**.

**Prerequisite:** Dew token CSS from **`@freshworks/dew-styles`** is loaded once at app entry — see **general** documentation.

```tsx
import '@freshworks/dew-components/assets/dew-cmp-reset.css';
import '@freshworks/dew-components/assets/dew-cmp-lib.css';
```

Apply one Dew theme class on an ancestor (for example **`dew-light-theme`**).

```tsx
import {
	Accordion,
	AccordionItem,
	AccordionHeader,
	AccordionContent,
} from '@freshworks/dew-components';
```

---

## Examples

Imports are assumed as in **Setup** unless shown.

### Default single expand

Typical **single-expansion** setup: **`type="single"`**, **`variant="default"`**, first section open initially (set **`defaultValue`** intentionally).

```tsx
import {
	Accordion,
	AccordionItem,
	AccordionHeader,
	AccordionContent,
} from '@freshworks/dew-components';

export function ExampleDefaultSingle() {
	return (
		<div className='fw-max-w-[720px]'>
			<Accordion type='single' defaultValue='section-1' variant='default' isCollapsible>
				<AccordionItem id='section-1' value='section-1'>
					<AccordionHeader chevronPosition='after'>Heading 1</AccordionHeader>
					<AccordionContent>
						The accordion component organizes content into expandable sections for progressive
						disclosure.
					</AccordionContent>
				</AccordionItem>
				<AccordionItem id='section-2' value='section-2'>
					<AccordionHeader>Heading 2</AccordionHeader>
					<AccordionContent>
						Use single mode when only one section should be open at a time, such as compact side
						panels.
					</AccordionContent>
				</AccordionItem>
				<AccordionItem id='section-3' value='section-3'>
					<AccordionHeader>Heading 3</AccordionHeader>
					<AccordionContent>
						Use multiple mode when users may need to compare information across sections without
						repeated toggling.
					</AccordionContent>
				</AccordionItem>
			</Accordion>
		</div>
	);
}
```

### Single mode, always one open (non-collapsible)

Uses the same three items as **Default single expand**; root uses **`isCollapsible={false}`** so the active section cannot be fully dismissed to an all-collapsed state while another section is selected (see types and tests).

```tsx
<Accordion type='single' variant='default' defaultValue='section-1' isCollapsible={false}>
	<AccordionItem id='section-1' value='section-1'>
		<AccordionHeader>Heading 1</AccordionHeader>
		<AccordionContent>...</AccordionContent>
	</AccordionItem>
	<AccordionItem id='section-2' value='section-2'>
		<AccordionHeader>Heading 2</AccordionHeader>
		<AccordionContent>...</AccordionContent>
	</AccordionItem>
	<AccordionItem id='section-3' value='section-3'>
		<AccordionHeader>Heading 3</AccordionHeader>
		<AccordionContent>...</AccordionContent>
	</AccordionItem>
</Accordion>
```

### Multiple sections open

With **`type="multiple"`**, you can open **more than one** section at a time—initialize with **`defaultValue`** holding multiple item ids when needed.

```tsx
<Accordion type='multiple' variant='default' defaultValue={['section-1', 'section-2']}>
	<AccordionItem id='section-1' value='section-1'>
		<AccordionHeader>Heading 1</AccordionHeader>
		<AccordionContent>...</AccordionContent>
	</AccordionItem>
	<AccordionItem id='section-2' value='section-2'>
		<AccordionHeader>Heading 2</AccordionHeader>
		<AccordionContent>...</AccordionContent>
	</AccordionItem>
	<AccordionItem id='section-3' value='section-3'>
		<AccordionHeader>Heading 3</AccordionHeader>
		<AccordionContent>...</AccordionContent>
	</AccordionItem>
</Accordion>
```

### Floating variant

```tsx
<Accordion type='single' defaultValue='section-1' variant='floating'>
	<AccordionItem id='section-1' value='section-1'>
		<AccordionHeader>Heading 1</AccordionHeader>
		<AccordionContent>Panel body</AccordionContent>
	</AccordionItem>
</Accordion>
```

### Chevron before title

```tsx
<AccordionHeader chevronPosition='before'>Heading 1</AccordionHeader>
```

### No leading icon

```tsx
<AccordionHeader hideIcon>Heading 1</AccordionHeader>
```

### Disabled root

```tsx
<Accordion type='single' variant='default' defaultValue='section-1' disabled>
	<AccordionItem value='section-1'>
		<AccordionHeader>Heading 1</AccordionHeader>
		<AccordionContent>Content is not interactive while disabled.</AccordionContent>
	</AccordionItem>
</Accordion>
```

### Disabled one item

```tsx
<AccordionItem id='section-2' value='section-2' disabled>
	<AccordionHeader>Heading 2</AccordionHeader>
	<AccordionContent>...</AccordionContent>
</AccordionItem>
```

### Long header and body

Demonstrates wrapping: use concise real copy in production; structural pattern is unchanged.

```tsx
<Accordion type='single' defaultValue='long-section'>
	<AccordionItem id='long-section' value='long-section'>
		<AccordionHeader>
			Heading 1 with a very long title that demonstrates wrapping behavior in constrained containers
		</AccordionHeader>
		<AccordionContent>
			This content intentionally contains long text to exercise wrapping behavior and readability
			without clipping. The component should maintain clear hierarchy and spacing while preserving
			keyboard and screen-reader accessibility.
		</AccordionContent>
	</AccordionItem>
</Accordion>
```

### Advanced customization: custom header icon and controlled state

Uses **`icon`** and a controlled **`value`** / **`onValueChange`** (see tests for callback shape).

```tsx
import { useState } from 'react';
import { Icon } from '@freshworks/dew-components';

function ControlledAccordionExample() {
	const [open, setOpen] = useState<string | undefined>('billing');

	return (
		<Accordion
			type='single'
			value={open}
			onValueChange={(next, meta) => {
				setOpen(next);
			}}
		>
			<AccordionItem value='billing'>
				<AccordionHeader icon={<Icon name='SettingsGear' size='md' title='Billing settings' />}>
					Billing
				</AccordionHeader>
				<AccordionContent>Payment methods and invoices.</AccordionContent>
			</AccordionItem>
		</Accordion>
	);
}
```

---

## Usecases

### Progressive settings in a drawer

Combine **`type="single"`**, **`variant="floating"`**, and **`defaultValue`** so users expand one category at a time inside a **`SliderPanel`**. Prefer **`floating`** inside elevated surfaces. Use **`AccordionItem`** **`id`**s that match server-driven anchors if sections are linked.

### FAQ or help hub

Use **`multiple`** when answers are frequently compared. Keep headers as full questions (**Design & content guidelines**). Optionally **`chevronPosition="before"`** if the IA matches a tree mental model.

### Required “always expanded” onboarding step

Use **`type="single"`** with **`isCollapsible={false}`** when an open section must not collapse to “all closed” via its own header tap (e.g. mandatory step visible once opened); combine with **`defaultValue`** so the first-open state is intentional.

### Additional bullets (no full snippets)

- **Controlled deep-linking**: Drive **`value`** from routing or query params; keep **`AccordionItem`** **`value`** strings stable.
- **Permissions**: **`disabled`** **`AccordionItem`** + **Tooltip** on a wrapper explaining restriction.
- **Dense tables in panels**: Put table **`Table`** rows or filters inside **`AccordionContent`**; ensure focus order remains logical when opening a section.

## Implementation notes / test hooks

**Composition rules:** `AccordionItem` must nest inside `Accordion`; `AccordionHeader` and `AccordionContent` must nest inside `AccordionItem` — runtime errors thrown if violated.

**State:** **`toggleItem`** closes other items in **`single`** mode; **`multiple`** toggles membership in the open-value array. **`Accordion`** merges Floating UI **`getFloatingProps`** on the root; **`aria-orientation`** is explicitly cleared (`undefined`) on that node.

**DOM / ARIA:** Headers are **`type="button"`** with **`id`** of the form `head-{itemId}`; content is a **`section`** with **`id`** `content-{itemId}`. These wire **`aria-controls`** and **`aria-labelledby`**. Collapsed panels use **`aria-hidden={true}`**; animation uses CSS **grid-template-rows** and opacity transitions.

**Attributes for styling/testing:**

- Root **`<div>`**: **`data-dew`**
- **`AccordionItem`**: **`data-testid`** default **`accordion-item`**, **`data-state`** `open`|`closed`, **`data-disabled`** when disabled
- **`AccordionHeader`**: default **`accordion-header`**, **`data-state`**, **`data-disabled`**
- **`AccordionContent`**: default **`accordion-content`**, **`data-state`**, **`data-disabled`**

**Refs:** **`Accordion`** **`forwardRef`** throws if accessed before mount (imperative handle guard). **`AccordionHeader`** forwards to the **`<button>`** merged with Floating UI list-item **`ref`**.

**Automated tests additionally cover:**

- Default closed vs **`defaultValue`** open (single/multiple grid row classes **`fw-grid-rows-[0fr]`** / **`[1fr]`**).
- Controlled **`onValueChange`** payload **`(value, { currentItem, isOpen })`**, parent state updates.
- **`isCollapsible={false}`** keeps item expanded on header click when already open.
- **Enter**, **Space**, **ArrowDown/ArrowUp**, **Home**, **End**, looping, skipping **disabled** items.
- **Root / item disabled** clears expansion interaction; **`aria-disabled`** on disabled headers.
- **Variant classes** (`fw-rounded-medium`/`fw-border`/`fw-shadow-xs` vs `fw-border-b` divider).
- **Custom `icon`**, **`hideIcon`**, **`chevronPosition="before"`**.
- **Accessibility:** **`aria-expanded`**, **`aria-controls`** resolves **`getElementById`**, **`aria-labelledby`**, **`aria-hidden`** when collapsed, **`section`** tag for content region.

---

## Related

| Topic                               | Relationship                                                                                   |
| ----------------------------------- | ---------------------------------------------------------------------------------------------- |
| **`general`**                       | Synonyms, CSS order, theme classes                                                             |
| **`Icon`**                          | Custom **`AccordionHeader`** **`icon`**; chevron uses **`ChevronDown`/`ChevronUp`** internally |
| **`InlineMessage`** / **`Tooltip`** | Explain **disabled** sections (guidelines)                                                     |
| **`Tabs`**                          | Alternative for parallel “same-level” category switching vs progressive disclosure             |
| **`SliderPanel`**                   | Common sink for accordion-style settings                                                       |
| **`Modal`**                         | For full-screen workflows; accordion reduces in-page clutter instead of stacking modals        |
