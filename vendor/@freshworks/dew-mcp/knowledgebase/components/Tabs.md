# Tabs

## Component name

- **Documentation topic:** `Tabs`
- **Runtime imports:** **`SegmentedTabs`**, **`ButtonTabs`**, **`HorizontalTabs`**, **`VerticalTabs`**, plus related **`I*Tabs*`** types from **`@freshworks/dew-components`** (see **TypeScript Types**). Layout helpers such as **`useSegmentedTabsSize`**, **`useButtonTabsSize`**, **`useInset`** are internal—consumers compose the four **`Tabs`** components only.

## Description

Dew provides **four tab families**, each a **compound component** with the same mental model: **Root** (state) → **List** (tablist) → **Trigger** (tab) + **Content** (panel). All share **`TabsProvider`** tab context with either **`orientation="horizontal"`** or **`orientation="vertical"`**.

| Variant              | Visual / UX role                                        | Root extras                                        |
| -------------------- | ------------------------------------------------------- | -------------------------------------------------- |
| **`SegmentedTabs`**  | Segmented control / compact toggles                     | **`size`:** `'default' \| 'mini'`                  |
| **`ButtonTabs`**     | Distinct button-like tabs                               | **`size`:** **`TButtonSize`** (button scale)       |
| **`HorizontalTabs`** | Underline / nav-style row; optional **overflow “More”** | **`inset`** padding on list; list **`moreLabel`**  |
| **`VerticalTabs`**   | Sidebar tabs + optional **section titles**              | **`VerticalTabs.Title`** with collapsible sections |

**`value` / `defaultValue` / `onValueChange`** control the **selected tab string id** (must match each **`Trigger`**/**`Content`** **`value`**).

_No `DesignAndContentGuidelines.mdx` for **Tabs**; use this documentation, **TypeScript Types**, and **Examples** / **Usecases** below._

## Design & content guidelines

_No `DesignAndContentGuidelines.mdx` found under `Tabs/`; guidelines section omitted._

## TypeScript Types

### Shared base types

**`ITabsBaseRootProps`:** `children`, optional `value`, `defaultValue`, `onValueChange`, `className`, `style`, `id`, `ref`.

**`ITabsBaseListProps`:** `children`, optional **`aria-label`** / **`aria-labelledby`** (tablist), `className`, `style`, `id`, `ref`.

**`ITabsBaseTriggerProps`:** extends **`Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type'>`** with required **`value: string`**, optional **`disabled`**, `ref`.

**`ITabsBaseContentProps`:** **`value: string`**, **`children`**, optional **`forceMount`**, **`unmountOnHide`** (ignored if **`forceMount`**), `className`, `style`, `ref`. **Do not** pass custom **`id`** — panel **`id`** is generated to pair with **`aria-controls`** on triggers.

**`TabsOrientation`:** `'horizontal' | 'vertical'` (internal to provider).

### Icon config — `ITabsTriggerIconConfig`

**`name: IconName`**, optional **`color`** — fixed **16px / `sm`** in tab triggers (**`HorizontalTabs`**, **`VerticalTabs`**).

### `SegmentedTabs`

- **`ISegmentedTabsProps`:** **`size?: SegmentedTabsSize`** (`'default' | 'mini'`) + base root.
- **`List` / `Trigger` / `Content`:** **`ISegmentedTabsListProps`**, **`ISegmentedTabsTriggerProps`**, **`ISegmentedTabsContentProps`** (aliases of the base tab types where **`SegmentedTabs`** wires them).

### `ButtonTabs`

- **`IButtonTabsProps`:** **`size?: TButtonSize`** + base root.
- **`IButtonTabsTriggerProps`:** extends **`Omit<ITextButtonProps, 'variant' | 'size' | 'active'>`** with **`value`**, optional **`badge?: number | string`** — variant/size/active come from tab state, not consumer.
- **`Content`:** **`IButtonTabsContentProps`**.

### `HorizontalTabs`

- **`IHorizontalTabsProps`:** **`inset?: boolean`** (default **`false`**) — when **`true`**, list gets horizontal padding (**spacing-400** per types).
- **`IHorizontalTabsListProps`:** **`moreLabel?: string`** (default **`"More"`**) for overflow affordance.
- **`IHorizontalTabsTriggerProps`:** optional **`prefixIcon`**, **`suffixIcon`** (**`ITabsTriggerIconConfig`**), **`badge`**.
- **`Content`:** **`IHorizontalTabsContentProps`**.

### `VerticalTabs`

- **`IVerticalTabsProps`:** base root only.
- **`IVerticalTabsListProps`:** optional **`width?: string | number`**.
- **`IVerticalTabsTriggerProps`:** optional **`prefixIcon`**, **`badge`**.
- **`IVerticalTabsTitleProps`:** section header — **`children`**, optional **`collapsible`**, **`defaultExpanded`**, **`expanded`**, **`onExpandedChange`**, layout props; **`_expanded` / `_onToggle`** are **@internal** (injected by **`VerticalTabsList`**).

### Keyboard interaction (behavior)

**`handleTabsKeyDown`** (Base): on the tablist, **ArrowLeft/ArrowRight** (horizontal) or **ArrowUp/ArrowDown** (vertical) move focus and selection; **Home** / **End** jump to first/last **non-disabled** / non-hidden trigger. Triggers register with context for ordering.

## Setup

**Prerequisite:** Dew token CSS from **`@freshworks/dew-styles`** is loaded once at app entry — see **general** documentation.

```typescript
import '@freshworks/dew-components/assets/dew-cmp-reset.css';
import '@freshworks/dew-components/assets/dew-cmp-lib.css';
```

```typescript
import {
	SegmentedTabs,
	ButtonTabs,
	HorizontalTabs,
	VerticalTabs,
} from '@freshworks/dew-components';
```

## Examples

### SegmentedTabs

```typescript
import { SegmentedTabs } from "@freshworks/dew-components";

export function ViewToggle() {
	return (
		<SegmentedTabs defaultValue="list" size="default">
			<SegmentedTabs.List aria-label="View mode">
				<SegmentedTabs.Trigger value="list">List</SegmentedTabs.Trigger>
				<SegmentedTabs.Trigger value="board">Board</SegmentedTabs.Trigger>
			</SegmentedTabs.List>
			<SegmentedTabs.Content value="list">List panel</SegmentedTabs.Content>
			<SegmentedTabs.Content value="board">Board panel</SegmentedTabs.Content>
		</SegmentedTabs>
	);
}
```

### ButtonTabs (with loading prop from text button surface)

```typescript
import { ButtonTabs } from "@freshworks/dew-components";

export function FiltersTabs() {
	return (
		<ButtonTabs defaultValue="open" size="mini">
			<ButtonTabs.List aria-label="Ticket filters">
				<ButtonTabs.Trigger value="open">Open</ButtonTabs.Trigger>
				<ButtonTabs.Trigger value="mine" badge={3}>
					Mine
				</ButtonTabs.Trigger>
			</ButtonTabs.List>
			<ButtonTabs.Content value="open">Open tickets</ButtonTabs.Content>
			<ButtonTabs.Content value="mine">Assigned to me</ButtonTabs.Content>
		</ButtonTabs>
	);
}
```

### HorizontalTabs (inset + icons)

```typescript
import { HorizontalTabs } from "@freshworks/dew-components";

export function SettingsNav() {
	return (
		<HorizontalTabs defaultValue="general" inset>
			<HorizontalTabs.List aria-label="Settings">
				<HorizontalTabs.Trigger value="general" prefixIcon={{ name: "Settings" }}>
					General
				</HorizontalTabs.Trigger>
				<HorizontalTabs.Trigger value="security" badge="New">
					Security
				</HorizontalTabs.Trigger>
			</HorizontalTabs.List>
			<HorizontalTabs.Content value="general">…</HorizontalTabs.Content>
			<HorizontalTabs.Content value="security">…</HorizontalTabs.Content>
		</HorizontalTabs>
	);
}
```

### VerticalTabs (sections)

```typescript
import { VerticalTabs } from "@freshworks/dew-components";

export function AdminSidebar() {
	return (
		<VerticalTabs defaultValue="users">
			<VerticalTabs.List aria-label="Admin" width={240}>
				<VerticalTabs.Title>Workspace</VerticalTabs.Title>
				<VerticalTabs.Trigger value="users" prefixIcon={{ name: "User" }}>
					Users
				</VerticalTabs.Trigger>
				<VerticalTabs.Trigger value="billing">Billing</VerticalTabs.Trigger>
			</VerticalTabs.List>
			<VerticalTabs.Content value="users">…</VerticalTabs.Content>
			<VerticalTabs.Content value="billing">…</VerticalTabs.Content>
		</VerticalTabs>
	);
}
```

## Usecases

1. **Mode switcher (2–5 options):** **`SegmentedTabs`** or **`ButtonTabs`** depending on visual weight.
2. **Top-of-page settings / record sections:** **`HorizontalTabs`** with **`inset`** when aligning to padded page chrome; when there are many tabs, plan for overflow and scrolling (see **`HorizontalTabs`** props and **Design & content guidelines** above for density).
3. **Settings sidebar / admin IA:** **`VerticalTabs`** with **`VerticalTabs.Title`** groupings and optional **`collapsible`** sections.

**Additional:** supply meaningful **`aria-label`** on each **`List`**; use **`badge`** for counts; **`forceMount`** to keep heavy panels mounted; **`unmountOnHide`** to defer expensive trees.
