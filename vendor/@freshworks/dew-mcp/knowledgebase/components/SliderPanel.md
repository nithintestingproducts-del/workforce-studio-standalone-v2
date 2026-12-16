# SliderPanel

## Component name

- **Documentation topic:** `SliderPanel`
- **Runtime:** **`SliderPanel`** (compound), **`Slider`** (alias), **`useSliderPanelContext`** from **`@freshworks/dew-components`**

## Description

**`SliderPanel`** is a **side drawer** built with Floating UI: **`SliderPanel`** root (state + context), **`SliderPanel.Trigger`**, and **`SliderPanel.Content`** with **`Heading`**, **`Body`**, **`Footer`**. It renders a **`dialog`** with **`aria-modal="true"`**, overlay with **`data-testid="overlay-container"`**, focus trap, and optional **dismiss on backdrop** (only when the event target’s **`dataset.testid`** is **`overlay-container`**, same pattern as **`Modal`** overlay).

Use for **secondary flows** (detail/edit, settings, filters) while keeping page context visible. Prefer **`Modal`** for **destructive / blocking** confirmations.

## Design & content guidelines

From `DesignAndContentGuidelines.mdx` (distilled):

### When to use

**Use:** detail panels, settings/forms, previews, contextual tasks (filter, add item).  
**Avoid:** full multi-step page flows, destructive irreversible actions (**`Modal`**), full-width content, stacked/nested slider panels.

### Placement

- **`right`** (default): most cases; list/nav stays on the left.
- **`left`:** when primary context is on the right.

### Size (`SliderPanelSize`)

| Token        | Width | Use                         |
| ------------ | ----- | --------------------------- |
| **`narrow`** | 328px | Simple forms, quick actions |
| **`lg`**     | 600px | Default; most forms/detail  |
| **`wider`**  | 900px | Complex / multi-column      |
| **`xlarge`** | 80vw  | Rich editors, wide grids    |

Pick the **smallest** usable width.

### Structure

- **`SliderPanel.Content.Heading`:** strongly recommended — either **`title`** (+ optional **`description`**) **or** **`customHeader`** (mutually exclusive shapes in types).
- **`Body`:** required for scrollable content.
- **`Footer`:** optional persistent actions.

### Accessibility (design)

Focus trap; focus returns to trigger on close. Ensure an **accessible name**: with **`title`**, the **`h5`** receives **`id`** from context for **`aria-labelledby`**. For **`customHeader`**, ensure the panel is still named for assistive tech (e.g. visible heading with **`id`** wired to the dialog — consumers may need to align with **`useSliderPanelContext().headingId`** if extending beyond default **`Heading`** behavior).

### Content

- **Title:** noun phrase (“Account settings”), not commands.
- **Description:** one short sentence of context, optional if title suffices.
- **Footer:** specific verbs (“Save changes” / “Cancel”); limit actions (~two).

## TypeScript Types

### `SliderPanelPlacement` / `SliderPanelSize`

- **`'left' | 'right'`**
- **`'narrow' | 'lg' | 'wider' | 'xlarge'`**

Constants **`SLIDER_PANEL_SIZE_MAP`**, **`SLIDER_PANEL_ANIMATE_CLASSES`**, **`SLIDER_PANEL_CLOSE_BTN_OFFSETS`** — layout/animation tokens (see package typings / tables below for values).

### `SliderPanel` root — `ISliderPanelProps`

| Prop                    | Type                      | Default | Description                                                  |
| ----------------------- | ------------------------- | ------- | ------------------------------------------------------------ |
| `open`                  | `boolean`                 | —       | Controlled.                                                  |
| `defaultOpen`           | `boolean`                 | `false` | Uncontrolled initial.                                        |
| `onOpenChange`          | `(open: boolean) => void` | —       | State callback.                                              |
| `dismissOnClickOutside` | `boolean`                 | `true`  | Backdrop mousedown dismiss when target is overlay container. |
| `children`              | `ReactNode`               | —       | Typically **Trigger** + **Content**.                         |

Extends **`Omit<HTMLAttributes<HTMLDivElement>, 'children'>`**.

### `SliderPanel.Content` — `ISliderPanelContentProps`

Extends **`Omit<DialogHTMLAttributes<HTMLDialogElement>, 'children'>`**.

| Prop                  | Type                                 | Default   | Description                                                                                                 |
| --------------------- | ------------------------------------ | --------- | ----------------------------------------------------------------------------------------------------------- |
| `size`                | `SliderPanelSize`                    | `'lg'`    | Panel width.                                                                                                |
| `placement`           | `SliderPanelPlacement`               | `'right'` | **`getAlignment`** adjusts for RTL.                                                                         |
| `onClose`             | `() => void`                         | —         | After **`setOpen(false)`** from internal close.                                                             |
| `overlayClassNames`   | `string`                             | —         | Overlay grid/backdrop.                                                                                      |
| `containerClassNames` | `string`                             | —         | **`<dialog>`** surface.                                                                                     |
| `focusManagerProps`   | `Partial<FloatingFocusManagerProps>` | —         | Default **`initialFocus={0}`** in content.                                                                  |
| `portalTarget`        | `HTMLElement \| null`                | —         | **`null`**/`undefined`:** inline portal behavior per implementation; else **`createPortal`\*\* into target. |
| `children`            | `ReactNode`                          | —         | Heading, Body, Footer.                                                                                      |

### `SliderPanel.Content.Heading` — `ISliderPanelHeadingProps`

**Either:**

- **`title`**, optional **`description`**, no **`customHeader`**, or
- **`customHeader`**, no **`title`** / **`description`**

Optional **`id`** on heading: defaults to context **`headingId`** for **`aria-labelledby`**.

### Body / Footer — `ISliderPanelSectionProps`

**`HTMLAttributes<HTMLDivElement>`** + **`children`**.

### `useSliderPanelContext()`

Exposes floating state: **`open`**, **`setOpen`**, **`refs`**, **`context`**, **`getReferenceProps`**, **`getFloatingProps`**, **`headingId`**.

## Setup

**Prerequisite:** Dew token CSS from **`@freshworks/dew-styles`** is loaded once at app entry — see **general** documentation.

```typescript
import '@freshworks/dew-components/assets/dew-cmp-reset.css';
import '@freshworks/dew-components/assets/dew-cmp-lib.css';
```

```typescript
import { SliderPanel, useSliderPanelContext } from '@freshworks/dew-components';
// equivalent: import { Slider } from "@freshworks/dew-components";
```

## Examples

### Standard panel with heading, body, footer

```typescript
import { useState } from "react";
import { SliderPanel } from "@freshworks/dew-components";
import { TextButton } from "@freshworks/dew-components";

export function AccountSlider() {
	const [open, setOpen] = useState(false);
	return (
		<SliderPanel open={open} onOpenChange={setOpen}>
			<SliderPanel.Trigger>
				<TextButton variant="secondary" onClick={() => setOpen(true)}>
					Open settings
				</TextButton>
			</SliderPanel.Trigger>
			<SliderPanel.Content>
				<SliderPanel.Content.Heading
					title="Account settings"
					description="Manage your preferences and security options."
				/>
				<SliderPanel.Content.Body>
					<p>Form fields go here.</p>
				</SliderPanel.Content.Body>
				<SliderPanel.Content.Footer>
					<TextButton variant="secondary" onClick={() => setOpen(false)}>
						Cancel
					</TextButton>
					<TextButton variant="primary" onClick={() => setOpen(false)}>
						Save changes
					</TextButton>
				</SliderPanel.Content.Footer>
			</SliderPanel.Content>
		</SliderPanel>
	);
}
```

### Left placement, narrow width

```typescript
import { SliderPanel } from "@freshworks/dew-components";
import { TextButton } from "@freshworks/dew-components";

export function LeftNavSlider({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
	return (
		<SliderPanel open={open} onOpenChange={onOpenChange}>
			<SliderPanel.Trigger>
				<TextButton variant="secondary">Menu</TextButton>
			</SliderPanel.Trigger>
			<SliderPanel.Content placement="left" size="narrow">
				<SliderPanel.Content.Heading title="Navigation" />
				<SliderPanel.Content.Body>…</SliderPanel.Content.Body>
			</SliderPanel.Content>
		</SliderPanel>
	);
}
```

### Custom header

```typescript
import { SliderPanel } from "@freshworks/dew-components";
import { TextButton } from "@freshworks/dew-components";

export function CustomHeaderPanel() {
	return (
		<SliderPanel defaultOpen={false}>
			<SliderPanel.Trigger>
				<TextButton variant="secondary">Open</TextButton>
			</SliderPanel.Trigger>
			<SliderPanel.Content>
				<SliderPanel.Content.Heading
					customHeader={
						<span className="fw-flex fw-items-center fw-gap-200">
							<strong>Deployment</strong>
							<span>v3.2.0</span>
						</span>
					}
				/>
				<SliderPanel.Content.Body>…</SliderPanel.Content.Body>
			</SliderPanel.Content>
		</SliderPanel>
	);
}
```

## Usecases

1. **Record detail/edit:** **`lg`** or **`wider`**, **`placement="right"`**, footer Save/Cancel.
2. **Transient info / release notes:** no footer; dismiss via close control + backdrop.
3. **Long scroll content:** body scrolls; heading/footer stay pinned per layout.

**Additional:** **`dismissOnClickOutside={false}`** when explicit dismissal is required; **`portalTarget`** for stacking contexts; **`focusManagerProps`** to tune initial focus.
