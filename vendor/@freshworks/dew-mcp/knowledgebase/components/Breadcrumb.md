# Breadcrumb

## Component name

- **Documentation topic:** `Breadcrumb`
- **Runtime:** **`Breadcrumb`** from **`@freshworks/dew-components`**. **`items`** and handler types: **TypeScript Types**.

Subcomponents **`BreadcrumbItem`**, **`BreadcrumbSeparator`**, and **`BreadcrumbEllipsis`** are not part of the public API—pass **`items`** only.

## Description

`Breadcrumb` is a **secondary navigation** pattern that shows where the user sits in a **page hierarchy**, from root to the current page. It renders semantic **`nav` → `ol` → `li`** markup with chevron separators, supports **`href`** links and **`onClick`** buttons for ancestors, and **automatically collapses** middle segments into an **ellipsis menu** when there are **more than three** items (four or more).

Use it to supplement primary navigation on **multi-level** surfaces (settings, catalogs, nested resources)—not as the only nav, not for **wizards** (use a stepper), and not on flat single-level products. Optional **`tag`** / **`tagProps`** attach a Dew **`Tag`** after the **last crumb only** for status or metadata. With **`enableSEO`**, the component can emit **Schema.org `BreadcrumbList`** JSON-LD for search engines.

## Design & content guidelines

Summarized from `DesignAndContentGuidelines.mdx`, aligned with `Docs/spec.md` and implementation.

### When to use

| Use Breadcrumb for                                            | Avoid Breadcrumb for                              |
| ------------------------------------------------------------- | ------------------------------------------------- |
| Multi-level navigation (settings, catalogs, nested resources) | Top-level or root pages with no meaningful parent |
| Deep hierarchies where users need a path “up”                 | Flat products with only one navigation level      |
| Pages reached by traversing a content tree                    | Wizard steps or linear flows (use a **stepper**)  |
| Supplementing primary nav, not replacing it                   | The **only** navigation element on the page       |

### Depth and collapse

- **1–3 items:** Every segment is visible in the trail; **no** ellipsis.
- **4+ items:** Visible pattern is **first** → **ellipsis** → **second-to-last** → **current**. Intermediate items appear inside the ellipsis dropdown.
- The **current page** (last item) is always **non-interactive text** (not a link or button), reflecting that the user is already there.

### Navigation type (`href` vs `onClick`)

- Prefer **`href`** for normal URL navigation so users get native behavior (open in new tab, copy link, etc.).
- Use **`onClick`** for SPA-style routing when you manage navigation in JS (often paired with **`onItemClick`** and `preventDefault` on links—see Examples).
- Items with **neither** `href` nor `onClick` render as plain text. For interactive ancestors, supply `href` and/or `onClick`; only the **last** item should omit both.

### Tag on last crumb

- Optional **`tag`** (string or node): renders a Dew **`Tag`** with **`variant='gray'`** after the last label when **`tagProps`** is not used alone.
- **`tagProps`:** full **`Tag`** configuration (`IBreadcrumbTagProps` — Tag props with optional **`children`**). If both **`tag`** and **`tagProps`** are set, **`tagProps.children`** wins when provided; otherwise **`tag`** becomes children.
- **Do:** short status/metadata that belongs with the page title; pick **`Tag`** variant semantics (e.g. green published, yellow pending).
- **Don’t:** repeat the page heading, stack multiple tags, or use unrelated decoration.

### Label writing

- Match **destination page titles or nav labels exactly**—do not paraphrase or abbreviate for space.
- Keep **title case** consistent with the product (avoid mixing sentence case and title case across crumbs).

### Accessible name (`ariaLabel`)

- Default **`aria-label`** on the root **`nav`** is **`"Breadcrumb"`**.
- Override with **`ariaLabel`** for localization (e.g. `"Fil d'Ariane"`, `"مسار التنقل"`).
- Avoid overly generic values like `"navigation"` when multiple **`nav`** landmarks exist.

### Accessibility (design + behavior)

- Root **`nav`** has **`aria-label`** (default or custom).
- Last **`li`** uses **`aria-current="page"`**.
- When a **Tag** sits beside the last label, the **`li`** may receive **`aria-label`** equal to the page **`label`** so the landmark names the page distinctly.
- Separators are **`aria-hidden`** decorative list items.
- Ellipsis trigger: **`aria-haspopup`**, **`aria-expanded`**, **`aria-label="Show more breadcrumbs"`** (tests assert these).
- Keyboard: **Tab** / **Shift+Tab** between focusable crumbs and ellipsis; **Home** / **End** / **ArrowLeft** / **ArrowRight** move among **`data-breadcrumb-focusable`** items in the main trail; **ArrowDown** on the ellipsis opens the menu and focuses the first item; **Escape** closes and returns focus to the trigger. Dropdown items use **`role="menu"`** / **`menuitem`**.
- Truncation: labels **max-width ~200px** with ellipsis; when truncated, a **`Tooltip`** shows the full **`label`**.

### RTL

- Separator icon flips in RTL via the component styles; set **`dir="rtl"`** on a wrapper when labels are localized—**`ariaLabel`** on the nav should still describe the full trail.

### Docs note

Older **`Docs/spec.md`** copy suggested **`onItemClick`** runs before per-item **`onClick`**. **Actual behavior:** **`item.onClick`** runs first, then **`onItemClick`**—wire handlers accordingly (automated tests lock in **`['itemOnClick', 'onItemClick']`** order).

## TypeScript Types

Tables document **`IBreadcrumbItem`**, **`IBreadcrumbProps`**, **`IBreadcrumbTagProps`**, **`BreadcrumbItemClickHandler`**, and related **`IBreadcrumb*`** shapes.

### `IBreadcrumbItem`

| Field     | Type                      | Required | Description                                                                                                                |
| --------- | ------------------------- | -------- | -------------------------------------------------------------------------------------------------------------------------- |
| `label`   | `string`                  | Yes      | Visible crumb text.                                                                                                        |
| `href`    | `string`                  | No       | If set on a **non-last** item, renders as **`<a href>`**. Ignored for the **last** item (always current page text).        |
| `onClick` | `(e: MouseEvent) => void` | No       | If **`href`** is absent on a **non-last** item, renders **`button type="button"`**. Last item **`onClick`** is never used. |

### `IBreadcrumbProps`

| Prop           | Type                         | Default          | Description                                                                                                                                                                                                                                                                         |
| -------------- | ---------------------------- | ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `items`        | `IBreadcrumbItem[]`          | — **(required)** | Ordered path from root to current page. Empty array renders an empty list inside **`nav`** (edge case covered by automated tests).                                                                                                                                                  |
| `onItemClick`  | `BreadcrumbItemClickHandler` | —                | Fired after **`item.onClick`** when an interactive crumb or ellipsis dropdown entry is activated. Receives **`(event, item, index)`** with the **original** `items` index. **Not** called for the last item. Use **`event.preventDefault()`** on **`href`** clicks for SPA routing. |
| `tag`          | `string \| ReactNode`        | —                | Shown as **`Tag`** content on the **last** crumb when **`tagProps`** alone doesn’t define children; uses gray variant when only **`tag`** is provided.                                                                                                                              |
| `tagProps`     | `IBreadcrumbTagProps`        | —                | Props forwarded to **`Tag`** on the last crumb (extends **`ITagProps`** minus required **`children`**, with **`children` optional**).                                                                                                                                               |
| `ariaLabel`    | `string`                     | `'Breadcrumb'`   | Accessible name for **`<nav>`**.                                                                                                                                                                                                                                                    |
| `enableSEO`    | `boolean`                    | `false`          | When **`true`**, appends **`<script type="application/ld+json">`** with Schema.org **`BreadcrumbList`**.                                                                                                                                                                            |
| `baseUrl`      | `string`                     | —                | Prepended to **relative** `href` values in JSON-LD. Absolute **`http(s)`** hrefs stay as-is. Items **without** `href` omit **`item`** URL in JSON-LD.                                                                                                                               |
| `className`    | `string`                     | —                | Extra classes on **`<nav>`**.                                                                                                                                                                                                                                                       |
| `portalTarget` | `HTMLElement \| null`        | —                | Custom **portal** root for ellipsis **`Popover.Content`** (dropdown positioning in modals/layout shells).                                                                                                                                                                           |

### `IBreadcrumbTagProps`

`DistributiveOmit<ITagProps, 'children'> & { children?: ReactNode }` — use for **`variant`**, **`onClose`**, **`closeAriaLabel`**, icons, etc., consistent with **`Tag`** documentation.

### `BreadcrumbItemClickHandler`

```ts
(event: MouseEvent, item: IBreadcrumbItem, index: number) => void;
```

## Setup

**Prerequisite:** Dew token CSS from **`@freshworks/dew-styles`** is loaded once at app entry — see **general** documentation.

```typescript
import '@freshworks/dew-components/assets/dew-cmp-reset.css';
import '@freshworks/dew-components/assets/dew-cmp-lib.css';
```

Component import:

```typescript
import { Breadcrumb } from '@freshworks/dew-components';
```

## Examples

### Three-item trail (no collapse)

Typical **Home → Section → Current** pattern.

```tsx
import { Breadcrumb } from '@freshworks/dew-components';

export function ProductHeader() {
	return (
		<Breadcrumb
			items={[
				{ label: 'Home', href: '/' },
				{ label: 'Products', href: '/products' },
				{ label: 'Laptop Pro' },
			]}
		/>
	);
}
```

### Single current page only

Only the current page segment—no parent links.

```tsx
import { Breadcrumb } from '@freshworks/dew-components';

export function RootPageCrumb() {
	return <Breadcrumb items={[{ label: 'Dashboard' }]} />;
}
```

### Deep hierarchy with automatic ellipsis

Middle segments collapse into an ellipsis control; keyboard navigation reaches hidden segments.

```tsx
import { Breadcrumb } from '@freshworks/dew-components';

export function DeepCatalogCrumb() {
	return (
		<Breadcrumb
			items={[
				{ label: 'Home', href: '/' },
				{ label: 'Catalog', href: '/catalog' },
				{ label: 'Electronics', href: '/catalog/electronics' },
				{ label: 'Computers', href: '/catalog/electronics/computers' },
				{ label: 'Laptops', href: '/catalog/electronics/computers/laptops' },
				{ label: 'Premium', href: '/catalog/electronics/computers/laptops/premium' },
				{ label: 'Laptop Pro Series', href: '/catalog/electronics/computers/laptops/premium/pro' },
				{ label: 'Laptop Pro 15"' },
			]}
		/>
	);
}
```

### Long labels (truncation + tooltip)

Overflow ellipsis at **~200px**; tooltip shows full **`label`** when truncated in real layout.

```tsx
import { Breadcrumb } from '@freshworks/dew-components';

export function LongLabelCrumb() {
	return (
		<Breadcrumb
			items={[
				{ label: 'Home', href: '/' },
				{
					label: 'This is a very long breadcrumb label that exceeds the maximum width',
					href: '/section',
				},
				{
					label: 'Another extremely long label that will be truncated with ellipsis overflow',
				},
			]}
		/>
	);
}
```

### Tag on last crumb (`tag` and `tagProps`)

**Tag** on the current segment: a plain string via **`tag`**, or full **Tag** props with **`tagProps`** (variant, dismiss, etc.).

```tsx
import { Breadcrumb } from '@freshworks/dew-components';

export function DraftReportCrumb() {
	return (
		<Breadcrumb
			items={[
				{ label: 'Home', href: '/' },
				{ label: 'Documents', href: '/docs' },
				{ label: 'Report' },
			]}
			tag='Draft'
		/>
	);
}

export function InReviewCrumb() {
	return (
		<Breadcrumb
			items={[
				{ label: 'Home', href: '/' },
				{ label: 'Projects', href: '/projects' },
				{ label: 'Website Redesign' },
			]}
			tagProps={{
				children: 'In Progress',
				variant: 'blue',
				onClose: () => undefined,
				closeAriaLabel: 'Remove status tag',
			}}
		/>
	);
}
```

### SPA routing with `onItemClick` + `href`

Keeps real **`href`** values while intercepting navigation (e.g. client router).

```tsx
import type { ComponentProps } from 'react';
import { useState } from 'react';
import { Breadcrumb } from '@freshworks/dew-components';

type OnItemClick = NonNullable<ComponentProps<typeof Breadcrumb>['onItemClick']>;

export function SpaBreadcrumb() {
	const [currentPath, setCurrentPath] = useState('/products/laptop');

	const handleItemClick: OnItemClick = (event, item) => {
		if (item.href) {
			event.preventDefault();
			setCurrentPath(item.href);
		}
	};

	return (
		<Breadcrumb
			items={[
				{ label: 'Home', href: '/' },
				{ label: 'Products', href: '/products' },
				{ label: 'Laptop' },
			]}
			onItemClick={handleItemClick}
		/>
	);
}
```

### `onClick`-only items (legacy SPA style)

Items use **`onClick`** only (no **`href`**). Prefer **`href` + `onItemClick`** when you need link affordances.

```tsx
import { Breadcrumb } from '@freshworks/dew-components';

export function OnClickOnlyCrumb() {
	return (
		<Breadcrumb
			items={[
				{ label: 'Dashboard', onClick: () => {} },
				{ label: 'Reports', onClick: () => {} },
				{ label: 'Analytics', onClick: () => {} },
				{ label: 'Current Report' },
			]}
		/>
	);
}
```

### Analytics via `onItemClick`

Track **`(event, item, index)`** from **`onItemClick`**; call **`preventDefault`** only when you intentionally block navigation.

```tsx
import type { ComponentProps } from 'react';
import { Breadcrumb } from '@freshworks/dew-components';

type OnItemClick = NonNullable<ComponentProps<typeof Breadcrumb>['onItemClick']>;

export function TrackedBreadcrumb() {
	const handleItemClick: OnItemClick = (event, item, index) => {
		console.log('breadcrumb_click', { label: item.label, href: item.href, index });
	};

	return (
		<Breadcrumb
			items={[
				{ label: 'Home', href: '/' },
				{ label: 'Products', href: '/products' },
				{ label: 'Widget' },
			]}
			onItemClick={handleItemClick}
		/>
	);
}
```

### Localized accessible name

Override the **`nav`** accessible name with **`ariaLabel`**; use alongside translated **`items`**.

```tsx
import { Breadcrumb } from '@freshworks/dew-components';

export function FrenchBreadcrumb() {
	return (
		<Breadcrumb
			ariaLabel="Fil d'Ariane"
			items={[
				{ label: 'Accueil', href: '/' },
				{ label: 'Produits', href: '/produits' },
				{ label: 'Ordinateur Portable' },
			]}
		/>
	);
}
```

### RTL wrapper

Set **`dir="rtl"`** on a parent; pass translated **`items`** and **`ariaLabel`** as needed.

```tsx
import type { ComponentProps } from 'react';
import { Breadcrumb } from '@freshworks/dew-components';

const items: NonNullable<ComponentProps<typeof Breadcrumb>['items']> = [
	{ label: 'الرئيسية', href: '/' },
	{ label: 'المنتجات', href: '/products' },
	{ label: 'الإلكترونيات', href: '/products/electronics' },
	{ label: 'الحواسيب', href: '/products/electronics/computers' },
	{ label: 'المنتج الحالي' },
];

export function RtlBreadcrumb() {
	return (
		<div dir='rtl'>
			<Breadcrumb items={items} ariaLabel='مسار التنقل' />
		</div>
	);
}
```

### SEO JSON-LD

Enable structured data with **`enableSEO`** and **`baseUrl`** so relative **`href`** values resolve for schema.org **BreadcrumbList**.

```tsx
import { Breadcrumb } from '@freshworks/dew-components';

export function SeoBreadcrumb() {
	return (
		<Breadcrumb
			items={[
				{ label: 'Home', href: '/' },
				{ label: 'Products', href: '/products' },
				{ label: 'Laptop Pro' },
			]}
			enableSEO
			baseUrl='https://example.com'
		/>
	);
}
```

### Advanced customization: `portalTarget`

Use when the ellipsis **`Popover.Content`** must portal into a specific container (e.g. modal stacking context). Capture the element after mount—**`ref.current` is `null` on the first render**.

```tsx
import { useState, useCallback } from 'react';
import { Breadcrumb } from '@freshworks/dew-components';

export function BreadcrumbInShell() {
	const [portalTarget, setPortalTarget] = useState<HTMLElement | null>(null);
	const shellRef = useCallback((node: HTMLDivElement | null) => {
		setPortalTarget(node);
	}, []);

	return (
		<div ref={shellRef}>
			<Breadcrumb
				portalTarget={portalTarget}
				items={[
					{ label: 'Home', href: '/' },
					{ label: 'A', href: '/a' },
					{ label: 'B', href: '/b' },
					{ label: 'C', href: '/c' },
					{ label: 'Current' },
				]}
			/>
		</div>
	);
}
```

## Usecases

1. **Multi-level admin or settings** — 3–6 segments with **`href`**; add **`onItemClick`** + **`preventDefault`** if the app is an SPA; localize **`ariaLabel`**.
2. **Deep catalog or CMS hierarchy** — rely on **auto-collapse** for 4+ levels; ensure hidden levels remain reachable via ellipsis (**keyboard**: **ArrowDown** on trigger).
3. **Document or record with workflow status** — last crumb + **`tag`** / **`tagProps`** (“Draft”, “In Review”) without duplicating the H1.

**Additional scenarios (no full examples):** analytics-only **`onItemClick`** without blocking default navigation; mixing **`href`** and **`onClick`** in one trail; passing **`className`** for layout wrappers; **`enableSEO`** on marketing pages with absolute URLs for some crumbs; wrapping in **`dir="rtl"`** for Arabic/Hebrew.

## Test / DOM hooks

- **`data-dew`** and **`data-testid="breadcrumb"`** on **`nav`**.
- **Collapse** strictly when **`items.length > 3`** (exactly **4** items triggers ellipsis).
- **Last item** never link/button; **`href`** / **`onClick`** on last entry ignored.
- **`onItemClick`** receives correct **`index`** including ellipsis selections (**Section** → index **1**, etc.).
- **Execution order:** `item.onClick` **then** `onItemClick`.
- Ellipsis: **`aria-expanded`**, **`aria-haspopup`**, **Escape** closes and restores focus, **click outside** closes, **ArrowDown** opens from trigger, dropdown **`menuitem`** roles.
- **SEO** script presence/absence, absolute vs relative URLs in JSON-LD, omission of **`item`** URL when no **`href`**.
- **RTL:** **`rtl:fw-rotate-180`** class on separator icons; RTL **keyboard** still uses **ArrowRight** for next focusable in DOM order.

## Related

- **`Tag`** — optional metadata on the last crumb (`tag` / `tagProps`).
- **`Popover`**, **`IconButton`**, **`Tooltip`** — internal building blocks for ellipsis and truncation.
