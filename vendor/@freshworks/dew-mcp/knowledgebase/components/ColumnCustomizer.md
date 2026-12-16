# ColumnCustomizer

## Component name

- **Documentation topic:** `ColumnCustomizer`
- **Runtime:** **`ColumnCustomizer`** from **`@freshworks/dew-components`**. Types **`IColumnCustomizerProps`**, **`IColumnField`**, **`IColumnCustomizerResult`**, **`IColumnCustomizerTranslations`**: **TypeScript Types**.

## Description

**`ColumnCustomizer`** is a **full panel** for table or list **column settings**: **row density** (default vs compact), **search and toggle** visibility, **drag-and-drop reorder** of selected columns, **freeze / unfreeze**, and **Cancel / Update**. The catalog is a single **`fields`** array: each entry carries **`id`**, **`label`**, optional metadata, and optional flags **`selected`**, **`frozen`**, **`nonRemovable`**, **`disabled`**.

The panel is **uncontrolled after mount**: internal order and freeze state initialize once from **`fields`**’ **`selected`** / **`frozen`** flags. **`onSelectionChange`** fires with the **full updated `IColumnField[]`** (selected first in reorder order, then unselected) whenever selection, order, or freeze-driven updates occur. **`onApply`** receives **`{ fields, rowDensity }`**—the same **`fields`** shape with **`selected`** / **`frozen`** reflecting the user’s final choices. To **reset** the panel from new server data, remount (e.g. change **`key`**) so mount-time initialization runs again.

## Design & content guidelines

Summarized from **`DesignAndContentGuidelines.mdx`**.

### When to use

| Use for                                                     | Avoid for                                     |
| ----------------------------------------------------------- | --------------------------------------------- |
| Visible columns, order, freeze, row density for a **table** | Filtering/sorting data or editing cell values |

Open from a settings control beside the table it configures.

### Layout

Two panes (equal width, independent scroll): **left**—searchable checkbox list; **right**—drag reorder of selected columns. **Footer:** **Cancel** / **Update**.

### Row density

**Default View** for readability; **Compact View** for more rows. Selection is in **`onApply`**; **`onRowDensityChange`** fires immediately.

### Columns

- Unique, meaningful **`label`**; optional short **`description`**.
- **`disabled`**: visible but not toggleable; prefer over hiding when the user lacks permission.
- **Reorder:** drag handle, lock/unlock, remove (unless **`nonRemovable`**).
- **`frozen`** / **`nonRemovable`**: pin or require columns—see **TypeScript Types** for flag interaction.
- **`group`**: one level of collapsible group headers—shared short group names; avoid single-column groups.

### Content (defaults via **`translations`**)

| Label           | Default                     | Guidance                                     |
| --------------- | --------------------------- | -------------------------------------------- |
| Row density     | Row density                 | Section heading                              |
| Density options | Default View / Compact View | Name the outcome                             |
| Column section  | Customize columns           | Action-oriented                              |
| Reorder         | Reorder (N)                 | Include selected count                       |
| Search          | Search column               | Override **`searchPlaceholder`** when needed |
| Apply / dismiss | Update / Cancel             | **Update** applies changes                   |

### Accessibility

- Root **`aria-label`**: default **Column customizer**—override when multiple panels exist (**Tickets table column customizer**).
- Reorder list: **Reorder columns**.
- Lock/unlock and remove controls need clear names (**Freeze column**, **Remove column**); keyboard focus with visible rings.

## TypeScript Types

### `IColumnField`

| Prop           | Type      | Required | Notes                                                                              |
| -------------- | --------- | -------- | ---------------------------------------------------------------------------------- |
| `id`           | `string`  | yes      | Stable identifier.                                                                 |
| `label`        | `string`  | yes      | Left pane and reorder row title.                                                   |
| `description`  | `string`  | no       | Supporting text in field metadata.                                                 |
| `group`        | `string`  | no       | Buckets fields; groups expand/collapse independently.                              |
| `disabled`     | `boolean` | no       | Checkbox non-interactive (e.g. system-required field).                             |
| `selected`     | `boolean` | no       | **Initial** visibility: shown in reorder pane when `true` at **first mount**.      |
| `frozen`       | `boolean` | no       | **Initial** freeze state at **first mount**; toggles update internal state.        |
| `nonRemovable` | `boolean` | no       | Row cannot be removed from reorder list (with **`frozen`** also blocking removal). |

### `IColumnCustomizerResult` (passed to **`onApply`**)

| Prop         | Type                     | Description                                                                                                                                              |
| ------------ | ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `fields`     | `IColumnField[]`         | Full list: **selected** columns first in user order, then unselected in original catalog order; each row includes updated **`selected`** / **`frozen`**. |
| `rowDensity` | `'default' \| 'compact'` | Density at apply time.                                                                                                                                   |

### `IColumnCustomizerTranslations`

| Prop                          | Purpose                                             | Notes                                                                      |
| ----------------------------- | --------------------------------------------------- | -------------------------------------------------------------------------- |
| `rowDensityLabel`             | Row density section heading                         |                                                                            |
| `defaultViewLabel`            | Default density radio                               |                                                                            |
| `compactViewLabel`            | Compact density radio                               |                                                                            |
| `customizeColumnsLabel`       | Two-pane section title                              |                                                                            |
| `reorderLabel`                | Heading prefix before **`(count)`** in reorder pane | Used as **`reorderPrefix`** in code; fallback **`"Reorder"`** when omitted |
| `searchPlaceholder`           | Search input placeholder                            | Falls back unless **`props.searchPlaceholder`** overrides                  |
| `cancelLabel` / `updateLabel` | Footer buttons                                      |                                                                            |

### `IColumnCustomizerProps`

| Prop                 | Type                                         | Required | Behavior                                                                                                                          |
| -------------------- | -------------------------------------------- | -------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `fields`             | `IColumnField[]`                             | yes      | Single source of truth for catalog; **`selected`** / **`frozen`** / **`nonRemovable`** on each row drive **initial** mount state. |
| `rowDensity`         | `'default' \| 'compact'`                     | no       | When set, density is **controlled** from props.                                                                                   |
| `defaultRowDensity`  | `'default' \| 'compact'`                     | no       | Initial internal density when **`rowDensity`** is unset (defaults to **`default`**).                                              |
| `onRowDensityChange` | `(density) => void`                          | no       | Fired when density changes.                                                                                                       |
| `onSelectionChange`  | `(fields: IColumnField[]) => void`           | no       | Fired on selection/order/freeze-driven updates with the **full** updated **`fields`** array.                                      |
| `onFreezeChange`     | `(fieldId: string, frozen: boolean) => void` | no       | Fired when user toggles freeze; parent may mirror for analytics—internal freeze state still updates.                              |
| `onApply`            | `(result: IColumnCustomizerResult) => void`  | no       | **Update** button.                                                                                                                |
| `onCancel`           | `() => void`                                 | no       | **Cancel** button.                                                                                                                |
| `searchPlaceholder`  | `string`                                     | no       | Overrides placeholder before translation fallback.                                                                                |
| `translations`       | `IColumnCustomizerTranslations`              | no       | Partial overrides.                                                                                                                |
| `className`          | `string`                                     | no       | Root **`section`**.                                                                                                               |
| `data-testid`        | `string`                                     | no       | Default **`column-customizer`**.                                                                                                  |

**Interaction contract:** **`handleRemove`** / **`handleToggleField`** ignore operations that would drop **frozen** or **nonRemovable** rows. **`onApply`** snapshots **`buildUpdatedFields(order, frozenFields)`**—persist **`result.fields`** and **`result.rowDensity`** in your store or API.

## Setup

**Prerequisite:** Dew token CSS from **`@freshworks/dew-styles`** is loaded once at app entry — see **general** documentation.

```typescript
import '@freshworks/dew-components/assets/dew-cmp-reset.css';
import '@freshworks/dew-components/assets/dew-cmp-lib.css';
```

```typescript
import { ColumnCustomizer } from '@freshworks/dew-components';
import type {
	IColumnCustomizerProps,
	IColumnField,
	IColumnCustomizerResult,
} from '@freshworks/dew-components';
```

## Examples

### Initial selection, freeze, and density on `fields`

```tsx
import { ColumnCustomizer } from '@freshworks/dew-components';
import type { IColumnField, IColumnCustomizerResult } from '@freshworks/dew-components';

const fields: IColumnField[] = [
	{ id: 'title', label: 'Title', selected: true, frozen: true },
	{ id: 'assigned', label: 'Assigned to', selected: true },
	{ id: 'status', label: 'Status', selected: true },
	{ id: 'due', label: 'Due Date', selected: true },
];

export function TableColumnSettings() {
	return (
		<ColumnCustomizer
			fields={fields}
			defaultRowDensity='default'
			onSelectionChange={(next) => {
				// Optional: track draft state; next includes full field list with selected/frozen
				void next;
			}}
			onApply={(config: IColumnCustomizerResult) => {
				void config.fields;
				void config.rowDensity;
			}}
			onCancel={() => {}}
		/>
	);
}
```

### Grouped fields and non-removable column

```tsx
import { ColumnCustomizer } from '@freshworks/dew-components';
import type { IColumnField } from '@freshworks/dew-components';

const grouped: IColumnField[] = [
	{ id: 'title', label: 'Title', selected: true, frozen: true, nonRemovable: true },
	{ id: 'f1', label: 'Custom field', group: 'Ticket', selected: true },
	{ id: 'f2', label: 'SLA', group: 'Ticket', selected: false },
];

export function GroupedColumnCustomizer() {
	return <ColumnCustomizer fields={grouped} onApply={() => {}} onCancel={() => {}} />;
}
```

### Disabled catalog row and custom labels

```tsx
import { ColumnCustomizer } from '@freshworks/dew-components';
import type { IColumnField } from '@freshworks/dew-components';

const fields: IColumnField[] = [
	{ id: 'a', label: 'Column A', selected: true },
	{ id: 'b', label: 'Deprecated', disabled: true, selected: false },
];

export function EdgeCaseColumnCustomizer() {
	return (
		<ColumnCustomizer
			fields={fields}
			translations={{ customizeColumnsLabel: 'Choose visible columns' }}
			onApply={() => {}}
			onCancel={() => {}}
		/>
	);
}
```

## Usecases

1. **Settings modal for a data table** — Wrap in **`Modal`**; pass **`fields`** with **`selected`** / **`frozen`** matching current view; on **`onApply`**, persist **`result.fields`** and **`result.rowDensity`** to preferences API. Use **`key={version}`** when reopening after save so the panel re-reads fresh flags.
2. **Grouped enterprise columns** — Use **`group`** on **`IColumnField`**; search filters the left pane while preserving group headers.
3. **Guardrails** — Set **`frozen`** and **`nonRemovable`** on identifier columns so they stay visible and cannot be removed from the reorder list.

**Additional scenarios (bullets):** controlled density via **`rowDensity`** + **`onRowDensityChange`**, i18n via **`translations`**, analytics on **`onSelectionChange`**, empty catalog UX is the parent’s responsibility when **`fields`** is empty.

## Implementation notes (consumer-relevant)

- Uses **`react-dnd`** + **`HTML5Backend`** scoped to the reorder list.
- **`data-testid`:** root (default **`column-customizer`**), **`column-customizer-cancel-btn`**, **`column-customizer-update-btn`**.
- **`reorderCount`** equals the number of **selected** columns in the reorder pane (internal **`order.length`**).

## Related

- **`Table`** embeds a different column-picker model (**`columnCustomizer`** / **`IField`**) — see **`Table`** documentation for that integration. **`ColumnCustomizer`** is the standalone panel API described here.
- **`Modal`**, **`TextButton`** — see **general** documentation for “Column visibility / column settings” conceptual mapping.
