# Pagination

## Component name

- **Documentation topic:** `Pagination`
- **Runtime:** **`Pagination`**, **`PageNavigation`** from **`@freshworks/dew-components`**. Props for both components and translation overrides: **TypeScript Types**.

## Description

This topic documents two complementary building blocks: **`Pagination`** (numbered page controls with optional total count and per-page **Select**) and **`PageNavigation`** (compact prev/next with “X–Y of Z” range text and optional **more** slot). Both render **`nav`** landmarks, support RTL chevron flips, disabled states, and localized strings.

Use **`Pagination`** when users jump to arbitrary pages in large sets (tables, search results). Use **`PageNavigation`** when sequential stepping and a slim toolbar fit better than page numbers.

## Design & content guidelines

Merged from **`PaginationDesignAndContentGuidelines.mdx`** and **`PageNavigationDesignAndContentGuidelines.mdx`**.

### Pagination (`Pagination`)

- **When to use:** Paginated grids/lists where page index matters; avoid for infinite scroll or single-page data.
- **vs PageNavigation:** Numbered pages and optional per-page + total count **vs** prev/next + range only.
- **Per-page:** Enable **`showPerPageSelector`** with sensible **`perPageOptions`** (defaults include 10–100); avoid exposing sizes that harm performance.
- **Total count:** **`showTotalCount`** + **`totalItems`** + lowercase plural **`totalCountLabel`** (“devices”, “tickets”).
- **Labels:** **`showButtonLabels`** adds “Previous” / “Next” beside icons for clarity.
- **`isDisabled`:** Use while fetching; hide the control altogether if pagination is permanently unavailable.
- **a11y:** Root **`nav`** **`aria-label`** defaults to “Pagination” (override via **`translations.ariaLabel`**). Page buttons expose “Go to page _n_” style strings from translations.

### PageNavigation

- **When to use:** Toolbars, card headers, detail drawers—**range** mental model, not arbitrary page index.
- **More slot:** **`showMoreButton`** as **`true`** (default icon), custom **`ReactNode`**, plus **`onMoreClick`** when using the default icon.
- **Range text:** Default **`pageInfo`** is en-dash “X–Y of Z”; hide with **`showPageInfo={false}`** when redundant.
- **Disabled:** **`isDisabled`** wins over per-direction flags; use **`isPreviousDisabled`** / **`isNextDisabled`** for ends of range.
- **a11y:** Default **`aria-label`** “Page navigation”; live region announces range after interaction.

## TypeScript Types

**`Pagination`** uses **`IPaginationProps`**; **`PageNavigation`** uses **`IPageNavigationProps`**. Default translation strings ship inside the Pagination implementation—override them via the **`translations`** prop.

### `IPaginationTranslations` / `IPageNavigationTranslations`

Optional overrides: **`ariaLabel`**, **`goToPreviousPage`**, **`goToNextPage`**, **`page`**, **`goToPage`**, **`pageOfTotal`**, **`previousLabel`**, **`nextLabel`**, **`showingPerPage`** (pagination), **`totalCount`** (pagination), **`moreOptions`**, **`pageInfo`** (page nav), etc.

### `IPaginationProps`

Extends **`React.HTMLAttributes<HTMLElement>`** (root is **`nav`**):

| Prop                                                                             | Default (behavior)   | Notes                           |
| -------------------------------------------------------------------------------- | -------------------- | ------------------------------- |
| **`totalPages`**                                                                 | —                    | Required; ≥ 1                   |
| **`currentPage`**                                                                | —                    | Controlled active page          |
| **`defaultPage`**                                                                | `1`                  | Uncontrolled initial            |
| **`onPageChange`**                                                               | —                    | **`(page: number) => void`**    |
| **`siblingCount`**                                                               | `1`                  | Neighbors around active         |
| **`boundaryCount`**                                                              | `1`                  | Ends of range                   |
| **`showTotalCount`**                                                             | `false`              | Needs **`totalItems`**          |
| **`totalItems`**                                                                 | —                    |                                 |
| **`totalCountLabel`**                                                            | `'items'`            |                                 |
| **`totalCountFormatter`**                                                        | —                    | Overrides translation formatter |
| **`showPerPageSelector`**                                                        | `false`              |                                 |
| **`perPage`**, **`defaultPerPage`**, **`perPageOptions`**, **`onPerPageChange`** | `30`, `[10,…,100]`   | Per-page dropdown               |
| **`showButtonLabels`**                                                           | `false`              |                                 |
| **`previousLabel`**, **`nextLabel`**, **`perPageLabel`**                         | —                    | Shortcut overrides              |
| **`translations`**                                                               | merged with defaults |                                 |
| **`isDisabled`**                                                                 | `false`              |                                 |
| **`className`**                                                                  | —                    | Root **`<nav>`**                |

Ref merging: pass **`ref`** on **`Pagination`** to attach to the **`nav`**.

### `IPageNavigationProps`

Extends **`React.HTMLAttributes<HTMLElement>`**:

| Prop                                                     | Default | Notes                               |
| -------------------------------------------------------- | ------- | ----------------------------------- |
| **`rangeStart`**, **`rangeEnd`**, **`totalItems`**       | —       | Required for range copy             |
| **`onPrevious`**, **`onNext`**                           | —       |                                     |
| **`isPreviousDisabled`**, **`isNextDisabled`**           | `false` |                                     |
| **`showMoreButton`**                                     | `false` | **`boolean \| ReactNode`**          |
| **`onMoreClick`**                                        | —       |                                     |
| **`showPageInfo`**                                       | `true`  |                                     |
| **`pageInfoLabel`**                                      | —       | **`(start, end, total) => string`** |
| **`showButtonLabels`**                                   | `false` |                                     |
| **`translations`**, **`previousLabel`**, **`nextLabel`** | —       |                                     |
| **`isDisabled`**                                         | `false` |                                     |
| **`className`**, **`ref`**                               | —       |                                     |

## Setup

**Prerequisite:** Dew token CSS from **`@freshworks/dew-styles`** is loaded once at app entry — see **general** documentation.

```typescript
import '@freshworks/dew-components/assets/dew-cmp-reset.css';
import '@freshworks/dew-components/assets/dew-cmp-lib.css';
```

```typescript
import { Pagination, PageNavigation } from '@freshworks/dew-components';
import type { IPaginationProps, IPageNavigationProps } from '@freshworks/dew-components';
```

## Examples

### Pagination — default, controlled, rich footer

```tsx
import { useState } from 'react';
import { Pagination } from '@freshworks/dew-components';

export function PaginationExamples() {
	const [page, setPage] = useState(1);

	return (
		<div className='fw-flex fw-flex-col fw-gap-400'>
			<Pagination totalPages={10} defaultPage={1} />
			<Pagination totalPages={20} currentPage={page} onPageChange={setPage} showPerPageSelector />
			<Pagination
				totalPages={100}
				currentPage={1}
				showTotalCount
				totalItems={1000}
				totalCountLabel='devices'
				showPerPageSelector
			/>
			<Pagination
				totalPages={10}
				currentPage={3}
				showButtonLabels
				previousLabel='Précédent'
				nextLabel='Suivant'
			/>
		</div>
	);
}
```

### PageNavigation — interactive range, labels, more button, custom format

```tsx
import { useState } from 'react';
import { PageNavigation } from '@freshworks/dew-components';

const PAGE_SIZE = 30;
const TOTAL_ITEMS = 185;

function rangeForPage(pageIndex: number) {
	const rangeStart = pageIndex * PAGE_SIZE + 1;
	const rangeEnd = Math.min((pageIndex + 1) * PAGE_SIZE, TOTAL_ITEMS);
	return { rangeStart, rangeEnd };
}

export function PageNavigationExample() {
	const [pageIndex, setPageIndex] = useState(0);
	const lastPageIndex = Math.max(0, Math.ceil(TOTAL_ITEMS / PAGE_SIZE) - 1);
	const clampedPage = Math.min(lastPageIndex, Math.max(0, pageIndex));
	const { rangeStart, rangeEnd } = rangeForPage(clampedPage);

	return (
		<div className='fw-flex fw-flex-col fw-gap-400 fw-items-end'>
			<PageNavigation
				rangeStart={rangeStart}
				rangeEnd={rangeEnd}
				totalItems={TOTAL_ITEMS}
				isPreviousDisabled={pageIndex === 0}
				isNextDisabled={pageIndex >= lastPageIndex}
				onPrevious={() => setPageIndex((p) => Math.max(0, p - 1))}
				onNext={() => setPageIndex((p) => Math.min(lastPageIndex, p + 1))}
				showMoreButton
				onMoreClick={() => console.log('more')}
			/>
			<PageNavigation rangeStart={1} rangeEnd={30} totalItems={TOTAL_ITEMS} showButtonLabels />
			<PageNavigation
				rangeStart={1}
				rangeEnd={30}
				totalItems={TOTAL_ITEMS}
				pageInfoLabel={(s, e, t) => `${s} à ${e} sur ${t}`}
			/>
		</div>
	);
}
```

## Usecases

### Server-driven table with total count

Wire **`currentPage`** / **`onPageChange`** to query params; enable **`showTotalCount`** and optionally **`showPerPageSelector`** so analysts can change density.

### Infinite-style list with only “next chunk”

Prefer **`PageNavigation`** with computed **`rangeStart`** / **`rangeEnd`** from cursor or offset; disable **`isNextDisabled`** when no further chunks exist.

**Additional cases (no full examples):** **`isDisabled`** while **`Table`** is refetching; **`translations.ariaLabel`** for context (“Invoice list pagination”).
