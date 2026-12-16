# Search

## Component name

- **Documentation topic:** `Search`
- **Package export:** **`Search`**, **`ISearchProps`** (alias of **`ISearchFieldProps`**)

## Description

`Search` is a **single search field** built on **`InputField`**: leading search icon, text input, optional **keyboard-shortcut badge**, and a **clear** control when there is text. **`onSearch`** fires on **Enter**; **`onValueChange`** fires on typing, paste, or clear.

Use it for **keyword filter / find-in-view** workflows (lists, tables, pages). Prefer **`Select`** or dedicated filter controls when the task is picking from enumerated values or complex multi-criteria filtering—not free text.

## Design & content guidelines

From `DesignAndContentGuidelines.mdx` (distilled):

### When to use

- **Use:** filtering a list or table by keyword, finding items in a dataset, quick lookup in a bounded collection.
- **Avoid:** primary navigation between routes, complex multi-criteria filtering (use filter controls), full global search with advanced operators.

### Suffix behavior

- Empty, no shortcut: no clear button.
- Has value, not disabled: clear button visible.
- Empty + `shortcutKey` + unfocused: shortcut badge (UI currently renders a fixed **`/`** glyph; the **`shortcutKey`** prop still controls which key **focuses** the field via the document listener).
- Disabled: clear hidden.

### Shortcut key (`shortcutKey`)

- Registers a **document** `keydown` listener; focuses the input when the key matches **outside** `INPUT`, `TEXTAREA`, `SELECT`, and contenteditable.
- Prefer a single memorable character (e.g. `/`); avoid letters that collide with typing.
- Do not add shortcuts to every search field on one page.

### Accessibility & content

- No visible label: **`aria-label` is mandatory** with a specific purpose (e.g. `"Search tickets"`), not generic `"Search"`.
- Root uses **`role="search"`**. Clear uses **`clearLabel`** (default **`Clear search`**).
- Placeholders: short and dataset-specific (e.g. `"Search by name or email"`).

## TypeScript Types

Exported as **`ISearchProps`** (= **`ISearchFieldProps`**). Extends **`Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value' | 'defaultValue' | 'type'>**.

| Prop            | Type                      | Default          | Description                                                                                 |
| --------------- | ------------------------- | ---------------- | ------------------------------------------------------------------------------------------- |
| `value`         | `string`                  | —                | Controlled value. Pair with **`onValueChange`** (dev warning if missing in non-production). |
| `defaultValue`  | `string`                  | `''`             | Uncontrolled initial value.                                                                 |
| `onValueChange` | `(value: string) => void` | —                | Typing / paste / clear.                                                                     |
| `onSearch`      | `(value: string) => void` | —                | **Enter** key.                                                                              |
| `onClear`       | `() => void`              | —                | After internal clear + refocus.                                                             |
| `placeholder`   | `string`                  | `'Search'`       |                                                                                             |
| `disabled`      | `boolean`                 | `false`          |                                                                                             |
| `autoFocus`     | `boolean`                 | `false`          | Focus on mount.                                                                             |
| `shortcutKey`   | `string`                  | —                | Global focus shortcut + badge when empty/unfocused.                                         |
| `className`     | `string`                  | —                | Root **`div`** (with **`role="search"`**).                                                  |
| `id`            | `string`                  | auto             | **`InputField`** / input wiring.                                                            |
| `aria-label`    | `string`                  | `'Search'`       | Prefer overriding with contextual copy per guidelines.                                      |
| `clearLabel`    | `string`                  | `'Clear search'` | Passed to **`IconButton`** **`aria-label`**.                                                |
| `helpText`      | `string`                  | —                | **`InputField.HelpText`** below; disabled styling when **`disabled`**.                      |
| `data-testid`   | `string`                  | `'search'`       | Root wrapper.                                                                               |

Other valid **`InputHTMLAttributes`** are spread onto the inner **`InputField.Input`** (except **`onChange`/`value`/`defaultValue`/`type`** overridden by **`Search`**). **`onFocus`/`onBlur`/`onKeyDown`** are composed with internal handlers.

## Setup

**Prerequisite:** Dew token CSS from **`@freshworks/dew-styles`** is loaded once at app entry — see **general** documentation.

```typescript
import '@freshworks/dew-components/assets/dew-cmp-reset.css';
import '@freshworks/dew-components/assets/dew-cmp-lib.css';
```

```typescript
import { Search } from '@freshworks/dew-components';
```

## Examples

### Controlled search with Enter submit

```typescript
import { useState } from "react";
import { Search } from "@freshworks/dew-components";

export function TicketSearch() {
	const [query, setQuery] = useState("");
	return (
		<Search
			value={query}
			onValueChange={setQuery}
			onSearch={(q) => {
				void fetch(`/api/tickets?q=${encodeURIComponent(q)}`);
			}}
			placeholder="Search tickets"
			aria-label="Search tickets"
			helpText="Press Enter to run the search"
		/>
	);
}
```

### Primary field with `/` shortcut and clear

```typescript
import { Search } from "@freshworks/dew-components";

export function GlobalFind() {
	return (
		<Search
			shortcutKey="/"
			defaultValue=""
			placeholder="Search by name or email"
			aria-label="Find contacts by name or email"
			clearLabel="Clear contact search"
		/>
	);
}
```

### Disabled with explanation

```typescript
import { Search } from "@freshworks/dew-components";

export function DisabledSearch() {
	return (
		<Search
			disabled
			defaultValue=""
			aria-label="Search orders"
			helpText="Search is unavailable until data finishes loading"
		/>
	);
}
```

## Usecases

1. **List/table filtering:** controlled **`value`** + **`onValueChange`** to filter client-side, or **`onSearch`** to trigger server fetch on Enter.
2. **Discoverability:** **`shortcutKey`** on the **primary** page search only; pair with **`helpText`** if you mention the shortcut in copy.
3. **Read-only controlled display:** if you pass **`value`** without **`onValueChange`**, the field is read-only (non-production warning).

**Additional (no full examples):** uncontrolled with **`defaultValue`** only; custom **`className`** on root; **`data-testid`** for E2E; compose **`onKeyDown`** for extra keys (internal handler still runs for Enter).
