# Select

## Component name

- **Documentation topic:** `Select`
- **Package export:** **`Select`** (with **`ref`** → **`ISelectHandle`**), **`SELECT_SEARCH_PLACEMENT`**, and the types below

## Description

`Select` is a **single- or multi-value** listbox-style control with a **trigger**, **floating popup**, optional **inline or popup search**, **remote fetch**, **virtualized** long lists, **grouped options**, optional **create-new** flow, **done** button for multi-select, and **`slots`** for custom trigger / chevron.

Use it when the user must **choose value(s)** from options (form field). Prefer **`Menu`** for **commands** without a single bound “selected value” model — see **`general`** disambiguation.

## Design & content guidelines

Summarized from **`DesignAndContentGuidelines.mdx`**.

### When to use

| Use for                                 | Avoid for                                                                                                                |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Choosing from **5+** predefined options | Binary choices (**Toggle** / **Checkbox**); free text (**TextField**); navigation (**Tabs**); dates (**DateTimePicker**) |

### Single vs multi-select

| Mode             | When to use                                                                                       |
| ---------------- | ------------------------------------------------------------------------------------------------- |
| Single (default) | Exactly one value (country, status, assignee)                                                     |
| **`multiple`**   | Several values (tags, categories); use **`showDoneButton`** and often **`closeOnSelect={false}`** |

### Search

- Enable **`searchable`** when the list exceeds ~**10** items.
- **`searchPlacement`**: **`trigger`** (default) for single-select inline search; **`popup`** for multi-select or chip triggers.
- Server-side filtering: **`fetchOptions`** or **`fetchPage`** (not client search alone). Use **`searchHintText`** only with **`popup`** placement.

### Async, groups, virtualization

- **`fetchPage`** for large/paginated lists; **`fetchOptions`** for smaller async sets; **`fetchOnOpen`** / **`fetchPageOnOpen`** to preload.
- **`ISelectGroup`** for natural categories—short group labels, avoid single-option groups.
- **`virtualized`** for **100+** options (auto with **`fetchPage`**).

### Custom trigger and states

- **`slots.trigger`** (single-select only): custom trigger; spread forwarded props and reflect **`state.open`**.
- **`hasError`** + message below; **`disabled`** over hiding the field.

### Content

- **Placeholder:** specific (**Select a country**, **Search teammates**)—not **Select** or **Type here...**
- **Option labels:** short; use **`description`**, **`startIcon`**, **`avatar`** for distinction.
- **`noOptionsMessage`** / **`loadingMessage`** for empty and loading states.
- **`aria-label`** or **`aria-labelledby`**—e.g. **Select country**, not **Dropdown**.

## TypeScript Types

### Shapes & helpers

**`ISelectOption`** (built-in shape):

| Field          | Type                  | Notes |
| -------------- | --------------------- | ----- |
| `value`        | `string \| number`    |       |
| `label`        | `string`              |       |
| `disabled?`    | `boolean`             |       |
| `description?` | `string`              |       |
| `startIcon?`   | `ReactNode`           |       |
| `avatar?`      | `string \| ReactNode` |       |
| `badge?`       | `string \| number`    |       |
| `suffixIcon?`  | `ReactNode`           |       |

**`ISelectGroup<T>`:** `{ label: string; options: T[]; showDivider?: boolean }`.

**`isSelectGroup`:** type guard on **`options`** in **`ISelectGroup`**.

**`IFetchPageResult<T>`:** `{ items: T[]; hasMore: boolean }` for paginated **`fetchPage`**.

**`SelectChangeMeta<T>`:** union of **`select`** / **`deselect`** / **`clear`** / **`create`** actions with **`option`** and optional **`inputValue`**.

### Search placement

```typescript
SELECT_SEARCH_PLACEMENT = { Trigger: 'trigger', Popup: 'popup' } as const;
```

**`SearchConfig` (discriminated):**

- Default / omit: search in trigger → **`searchHintText`** must **not** be used.
- **`searchPlacement: SELECT_SEARCH_PLACEMENT.Popup`:** optional **`searchHintText`** for popup search field.

### Value props (single vs multi)

**Single (`multiple` omitted or false):**

- **`value` / `defaultValue`:** `T | null`
- **`onValueChange`:** `(value: T | null, meta: SelectChangeMeta<T>) => void`
- **`closeOnSelect`:** must **not** be used

**Multiple (`multiple: true`):**

- **`value` / `defaultValue`:** `T[]`
- **`onValueChange`:** `(values: T[], meta: SelectChangeMeta<T>) => void`
- **`closeOnSelect?`:** `boolean` — optional for multi
- **`slots.trigger`:** **not used** — custom triggers apply only for **single**-select; multi-select uses the built-in chip trigger pattern.

### Accessor props

If **`T extends ISelectOption`**, **`getOptionLabel`** / **`getOptionValue`** are optional (defaults use **`label`** / **`value`**). Otherwise **both are required**.

### `ISelectHandle` (`ref`)

- **`focus()` / `blur()`**
- **`readonly element`** — `HTMLDivElement | null`

### Shared props (both modes)

| Area                | Props (high level)                                                                                                                                                                                                                                          |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Options**         | `options?: (T \| ISelectGroup<T>)[]`                                                                                                                                                                                                                        |
| **Open state**      | `open`, `defaultOpen`, `onOpenChange(open, reason, event)`                                                                                                                                                                                                  |
| **Search text**     | `inputValue`, `defaultInputValue`, `onInputChange(searchText, reason, event)`                                                                                                                                                                               |
| **Field**           | `disabled`, `required`, `name`, `id`, `tabIndex`, `onBlur`, **`aria-*`**                                                                                                                                                                                    |
| **Search**          | `searchable`; **`searchPlacement`** + optional **`searchHintText`**                                                                                                                                                                                         |
| **Async**           | **`fetchOptions(query) => Promise<T[]>`**; **`fetchOptionsOnOpen`**; **`debounceDelay`** (default **300**)                                                                                                                                                  |
| **Infinite scroll** | **`fetchPage(query, page) => Promise<IFetchPageResult<T>>`** — forces **`virtualized: true`**; disables client filter; **`fetchPageOnOpen`** (default **`true`**). **Mutually exclusive precedence:** `fetchPage` **wins** over `fetchOptions` if both set. |
| **UX**              | `showCreateNew`, `showDoneButton`, `loading`, `hasError`, `virtualized`, `optionHeight`, `placeholder`, `autoFocus`, `rtl`                                                                                                                                  |
| **Popup**           | `portalTarget`, `positioner` (**`ISelectPositionerConfig`**: side, align, offsets, strategy), `popupWidth`: `'trigger' \| 'auto'`                                                                                                                           |
| **Labels**          | `labels?: ISelectLabels` (create-new, done, chevron aria, chip remove, empty/loading copy, infinite scroll loading)                                                                                                                                         |
| **Styling / slots** | `className`, `classNames?: IClassNameSlots`, `slots?: ISelectSlots<T>` (**`trigger`** slot render, **`chevronIcon`**)                                                                                                                                       |

**`ISelectLabels`** optional keys include: **`createNewButton`**, **`createNewInputPlaceholder`**, **`doneButton`**, **`chevronAriaLabel`**, **`removeChipAriaLabel`**, **`emptyListMessage`**, **`loading`**, **`infiniteScrollLoading`** — each string or function of input where typed.

**`IClassNameSlots`:** `root`, `trigger`, `popup`, `list`, `option`, `placeholder`, `value`, `chip`, `input`.

### `ISelectProps<T>`

Public typing is **`ISelectPropsConvention<T>`** when **`T extends ISelectOption`**, else **`ISelectPropsAccessors<T>`** with required accessors. The component type is **`ISelectComponent`**.

## Setup

**Prerequisite:** Dew token CSS from **`@freshworks/dew-styles`** is loaded once at app entry — see **general** documentation.

```typescript
import '@freshworks/dew-components/assets/dew-cmp-reset.css';
import '@freshworks/dew-components/assets/dew-cmp-lib.css';
```

```typescript
import {
	Select,
	SELECT_SEARCH_PLACEMENT,
	type ISelectOption,
	type ISelectProps,
} from '@freshworks/dew-components';
```

## Examples

### Single select with `ISelectOption` list

```typescript
import { useState } from "react";
import { Select, type ISelectOption } from "@freshworks/dew-components";

const options: ISelectOption[] = [
	{ value: "open", label: "Open" },
	{ value: "pending", label: "Pending", disabled: true },
	{ value: "closed", label: "Closed" },
];

export function StatusSelect() {
	const [value, setValue] = useState<ISelectOption | null>(null);
	return (
		<Select<ISelectOption>
			options={options}
			value={value}
			onValueChange={(next) => setValue(next)}
			placeholder="Choose status"
			aria-label="Ticket status"
		/>
	);
}
```

### Search in popup (`SELECT_SEARCH_PLACEMENT.Popup`)

```typescript
import { Select, SELECT_SEARCH_PLACEMENT, type ISelectOption } from "@freshworks/dew-components";

const options: ISelectOption[] = [];

export function SearchablePopupSelect() {
	return (
		<Select<ISelectOption>
			options={options}
			searchable
			searchPlacement={SELECT_SEARCH_PLACEMENT.Popup}
			searchHintText="Filter options"
			placeholder="Assignee"
			aria-label="Assignee"
		/>
	);
}
```

### Multi-select with done button

```typescript
import { useState } from "react";
import { Select, type ISelectOption } from "@freshworks/dew-components";

const options: ISelectOption[] = [];

export function TagMultiSelect() {
	const [values, setValues] = useState<ISelectOption[]>([]);
	return (
		<Select<ISelectOption>
			multiple
			options={options}
			value={values}
			onValueChange={(next) => setValues(next)}
			showDoneButton
			placeholder="Select tags"
			aria-label="Tags"
		/>
	);
}
```

## Usecases

1. **Bounded enum field:** static **`options`**, single value, optional **`searchable`** for long lists.
2. **Server search:** **`fetchOptions`** + **`debounceDelay`**; or **`fetchPage`** for paginated APIs (virtualized list).
3. **Multi-value tagging:** **`multiple: true`**, chips, optional **`showDoneButton`** and **`closeOnSelect`** tuning.

**Additional:** custom **`getOptionLabel`/`getOptionValue`** for non-**`ISelectOption`** rows; **`slots.trigger`** / **`slots.chevronIcon`**; **`positioner`** for placement; **`ref`** for programmatic **`focus`**.
