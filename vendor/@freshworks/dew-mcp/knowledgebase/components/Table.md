# Table

## Component name

- **Documentation topic:** `Table`
- **Runtime imports:** **`Table`**, **`useTableTranslations`**, **`TABLE_HEADER_SORT`**, and TanStack Table types (**`ColumnDef`**, **`Row`**, **`SortingState`**, …) from **`@freshworks/dew-components`**

## Description

**`Table`** wraps **TanStack Table** (`@tanstack/react-table`) with Dew styling: header/body/cell chrome, optional **multi-select** row checkboxes + **bulk actions toolbar**, **pagination** (**`Pagination`** slot or default), **column customizer** popover (**`fields`/`IField`** model), **sorting**, **column resizing**, **column freezing**, **row click** highlighting, loading (**`ProgressLoader`** overlay + **`tableLoaderComponent`** / skeleton), **`rowDensity`** (`default`|`compact`), and **i18n** via **`tableTranslations`** + provider.

Typed as **`ITableProps<T>`** where **`T extends { id: string | number }`** (stable row **`id`** for selection APIs).

## Design & content guidelines

From `DesignAndContentGuidelines.mdx` (distilled):

### When to use

Use for **structured** records you scan, compare, sort, paginate, or bulk-act on. Avoid for simple single-value lists, key-value/description lists, card dashboards, media-first layouts.

### Row density

- **`default`** — comfort, fewer rows.
- **`compact`** — dense data / power users.

### Pagination

Paginate larger sets; **`skipPagination`** only when everything fits.**`paginationMeta`** drives counts/per-page UX. Show meaningful totals when they matter.

### Selection & bulk actions

Pair **`enableMultiSelect`** with a visible **`bulkActionsToolbar`** when **`showBulkActionsToolbar`**. Avoid selection with no actions. Let users clear selection.

### Sorting / resize / freeze

Sort only where order helps. Indicate active sort (not icon-only semantics). Freeze identifier columns sparingly. Resize where variable content length matters.

### Loading & empty states

Prefer skeleton (**`tableLoaderComponent`** default shimmer) before first paint; don’t blank the viewport. **`defaultStateComponent`** for empty/zero rows with helpful next step.

### Accessibility (design)

Associates headers with cells; checkbox selection needs labels; sort state must be perceivable; keyboard for row focus, selection, pagination.

### Content

Headers: short nouns. Cells: scannable; align numbers predictably. Empty state: actionable copy. Bulk labels: specific verbs.

## TypeScript Types

### Core props — `ITableProps<T>`

**`T extends { id: string | number }`**. Extends **`HTMLAttributes<HTMLDivElement>`** on the root wrapper.

| Area               | Key props                                                                                                                                                                             |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Data**           | **`data`**, **`columns: ColumnDef<T>[]`**                                                                                                                                             |
| **Pagination**     | **`skipPagination`**, **`paginationState`**, **`onPaginationChange`**, **`rowCount`**, **`paginationMeta?: IPaginationData`**                                                         |
| **Loading**        | **`isDataLoading`**, **`tableLoaderComponent`**, **`defaultStateComponent`**                                                                                                          |
| **Selection**      | **`enableMultiSelect`**, **`selectedRows`**, **`onSelectedRowsChange`**, **`rowSelectionCallback`**                                                                                   |
| **Bulk UI**        | **`bulkActionsToolbar`**, **`showBulkActionsToolbar`**                                                                                                                                |
| **Row UX**         | **`onRowClick`**, **`clickedRowData?: IClickedRow`**                                                                                                                                  |
| **Sorting**        | **`enableSorting`**, **`sortingState`**, **`onSortChange`**, **`hideDefaultSortIcons`**                                                                                               |
| **Columns**        | **`enableColumnResizing`**, **`enableColumnFreezing`**, **`frozenColumns`**, **`onColumnFreezeChange`**, **`columnCustomizer?: IColumnCustomizerInterface`**, **`hideResizeOverlay`** |
| **Density / a11y** | **`rowDensity`**, **`tableTranslations`**, **`slots`**                                                                                                                                |
| **Slots**          | **`slots.pagination`**, **`slots.columnsPanel`**, **`slots.tableBodyDefaultState`**                                                                                                   |

**`IPaginationData`:** **`total`** required; optional **`page`**, **`per_page`**, **`showPerPageDropdown`**, **`perPageOptions`**, **`showItemCount`**.

**`IColumnCustomizerInterface`:** **`displayHeaderList`**, **`onHeaderViewChange`**, optional **`show`**, **`storageModelName`**, **`rowDensity`**, **`onRowDensityChange`**, **`maxSelectableColumns`**, **`showSelectAllColumns`**, **`disabled`**, **`popoverOptions`**, **`root`**, **`popoverContentClassName`**.

**`IField`:** **`id`**, **`label`**, **`name`**, optional **`checked`**, **`locked`**, **`position`**, **`children`**, index signature.

**`ITableTranslations` / `useTableTranslations`:** optional nested strings for column customizer + common actions (same shapes as **`commonTableTranslations`** defaults in the package).

**`TABLE_HEADER_SORT`:** `{ ASC: 'asc', DESC: 'desc' }` — aligns with TanStack sort direction strings.

## Setup

**Prerequisite:** Dew token CSS from **`@freshworks/dew-styles`** is loaded once at app entry — see **general** documentation.

```typescript
import '@freshworks/dew-components/assets/dew-cmp-reset.css';
import '@freshworks/dew-components/assets/dew-cmp-lib.css';
```

```typescript
import {
	Table,
	type ColumnDef,
	type ITableProps,
	TABLE_HEADER_SORT,
	useTableTranslations,
} from '@freshworks/dew-components';
```

## Examples

### Minimal sortable table

```typescript
import { useMemo, useState } from "react";
import {
	Table,
	TABLE_HEADER_SORT,
	type ColumnDef,
	type SortingState,
} from "@freshworks/dew-components";

type Row = { id: string; name: string; updated: string };

const data: Row[] = [];

export function TicketsTable() {
	const columns = useMemo<ColumnDef<Row>[]>(
		() => [
			{ accessorKey: "name", header: "Name", enableSorting: true },
			{ accessorKey: "updated", header: "Updated", enableSorting: true },
		],
		[],
	);
	const [sorting, setSorting] = useState<SortingState>([]);

	return (
		<Table<Row>
			data={data}
			columns={columns}
			enableSorting
			sortingState={sorting}
			onSortChange={setSorting}
			skipPagination
		/>
	);
}
```

### Selection + bulk toolbar

```typescript
import { useState, useMemo } from "react";
import { Table, TextButton, type ColumnDef } from "@freshworks/dew-components";

type Row = { id: number; title: string };

export function BulkTable({ data }: { data: Row[] }) {
	const columns = useMemo<ColumnDef<Row>[]>(() => [{ accessorKey: "title", header: "Title" }], []);
	const [selected, setSelected] = useState<Set<Row["id"]>>(new Set());

	return (
		<Table<Row>
			data={data}
			columns={columns}
			enableMultiSelect
			selectedRows={selected}
			onSelectedRowsChange={setSelected}
			showBulkActionsToolbar
			bulkActionsToolbar={({ selectedRows, resetSelection }) => (
				<div className="fw-flex fw-gap-200">
					<TextButton variant="primary" onClick={() => resetSelection()}>
						Archive {selectedRows.length}
					</TextButton>
				</div>
			)}
		/>
	);
}
```

## Usecases

1. **Server-driven pages:** control **`paginationState`** / **`sortingState`** and pass **`rowCount`** + **`paginationMeta`** for “real” paging.
2. **Power layouts:** **`rowDensity="compact"`** + **`enableColumnFreezing`** for wide analytic tables.
3. **Operational lists:** **`enableMultiSelect`** + **`bulkActionsToolbar`** with explicit **`resetSelection`** in actions.

**Additional:** **`slots.columnsPanel`** to swap column-customizer UI; **`tableTranslations`** for locale; **`clickedRowData`** for controlled row-highlight sync.
