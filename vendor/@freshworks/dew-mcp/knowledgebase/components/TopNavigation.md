# TopNavigation

## Component name

- **Documentation topic:** `TopNavigation`
- **Package:** **`TopNavigation`**, **`TopNavigation.Left`**, **`TopNavigation.Right`** from **`@freshworks/dew-components`**

## Description

**TopNavigation** is a compound **`<nav>`** shell for application headers: **`TopNavigation.Left`** for wayfinding/branding (**menu**, **breadcrumb**, workspace marks, etc.) and **`TopNavigation.Right`** for **`search`**, **`buttons`**, **`icons`**, and **`avatar`** slots with fixed layout semantics (search + actions grouped, icons grouped, profile last).

Use when you need a full-width Dew-styled header bar. Compose with **IconButton**, **TextButton**, **Search**, **Breadcrumb**, **Avatar**, **Badge**, **Icon**, etc.—the navigation component only provides regions and spacing, not product-specific chrome.

## Design & content guidelines

Summarized from **`DesignAndContentGuidelines.mdx`**.

### When to use

| Use for                                                                | Avoid for                                                    |
| ---------------------------------------------------------------------- | ------------------------------------------------------------ |
| Primary app header bar (global search, create, notifications, profile) | In-page section nav (**Tabs**, sidebar) or page-only actions |

### Left region (`TopNavigation.Left`)

- Menu/hamburger first for sidebar layouts; breadcrumb or product marks for context.
- Do not put primary CTAs or search here—those belong on the right.

### Right region slots (fixed order)

| Slot          | Purpose                                                                     |
| ------------- | --------------------------------------------------------------------------- |
| **`search`**  | One **`Search`**; can grow (constrain width with **`className`** if needed) |
| **`buttons`** | 1–3 **`TextButton`** CTAs (**Create**, …)                                   |
| **`icons`**   | **`IconButton`** utilities; **`Badge`** for counts                          |
| **`avatar`**  | Signed-in user—always last; omit unused slots (do not pass empty fragments) |

### Layout and RTL

- Component owns spacing—pass slot content directly, not extra flex wrappers.
- **`dir="rtl"`** swaps left/right automatically.
- Test narrow widths; hide non-essential **`icons`** at breakpoints if needed.

### Content and accessibility

- **`aria-label`:** distinguish this landmark from other **`nav`** regions (**Top navigation**, **Main navigation**)—describe role, not slot contents.
- **Search placeholder:** concise (**Search tickets**).
- **Buttons / icons:** sentence case; every **`IconButton`** needs **`aria-label`** (**Help**, **Notifications**).
- **`avatar`:** use the user’s display name when available.
- Do not suppress focus styles inside the bar.

## TypeScript Types

**`TopNavigation`** is a compound component: the root **`children`** must be **`TopNavigation.Left`** and **`TopNavigation.Right`** (in either order). **`ITopNavigationProps`**, **`ITopNavigationLeftProps`**, and **`ITopNavigationRightProps`** describe the **`nav`** shell and slot props (see **`@freshworks/dew-components`**).

### `TopNavigation` (root)

| Field            | Notes                                                                                                                                                   |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`children`**   | **Exactly two** elements: **`TopNavigation.Left`** and **`TopNavigation.Right`**, in **either order** (**`TTopNavigationChildren`** enforces the pair). |
| **`aria-label`** | Optional; default **`"Top navigation"`** on **`<nav>`**.                                                                                                |

**`ITopNavigationProps`:** `Omit<React.HTMLAttributes<HTMLElement>, 'className' | 'style'>` plus optional **`aria-label`**. Other HTML attributes (`id`, `data-*`, etc.) forward to **`<nav>`**.

### `TopNavigation.Left`

**`ITopNavigationLeftProps`:** `Omit<HTMLAttributes<HTMLDivElement>, 'className' | 'style'>` + required **`children`**.

### `TopNavigation.Right`

**`ITopNavigationRightProps`:** `Omit<HTMLAttributes<HTMLDivElement>, 'className' | 'style' | 'children'>` plus optional slots:

| Slot          | Notes                                                                                                                                            |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| **`search`**  | Renders **first** inside a **`search + buttons`** cluster; **`Search`** grows to available width (**`topNavigationRightSearchStyles`** wrapper). |
| **`buttons`** | Primary / secondary **`TextButton`** actions (Create, promo CTAs).                                                                               |
| **`icons`**   | Icon-button cluster (Help, Notifications with **Badge**, Marketplace, …).                                                                        |
| **`avatar`**  | **`Avatar`** or profile control — **last** in the row.                                                                                           |

If **`search`** nor **`buttons`** is set, that cluster is omitted altogether.

### `ITopNavigationComponent`

`TopNavigation` is a **`ForwardRefExoticComponent`** with static **`Left`** and **`Right`** subcomponents on the same callable (compound API).

## Setup

**Prerequisite:** Dew token CSS from **`@freshworks/dew-styles`** is loaded once at app entry — see **general** documentation.

```typescript
import '@freshworks/dew-components/assets/dew-cmp-reset.css';
import '@freshworks/dew-components/assets/dew-cmp-lib.css';
```

```typescript
import {
	TopNavigation,
	IconButton,
	TextButton,
	Breadcrumb,
	Search,
	Avatar,
	Badge,
} from '@freshworks/dew-components';
```

## Examples

### Full header (breadcrumb, search, CTAs, icons, avatar)

Typical product header: menu, breadcrumb, search, actions, notifications, avatar.

```tsx
import {
	TopNavigation,
	IconButton,
	TextButton,
	Breadcrumb,
	Search,
	Avatar,
	Badge,
} from '@freshworks/dew-components';

export function FullTopNav() {
	return (
		<TopNavigation aria-label='Product top navigation'>
			<TopNavigation.Left>
				<IconButton iconName='Menu' aria-label='Toggle menu' />
				<div className='fw-flex fw-items-center fw-gap-150'>
					<Breadcrumb
						ariaLabel='Breadcrumb'
						tag='Draft'
						items={[
							{ label: 'Home', href: '#' },
							{ label: 'Page 1', href: '#' },
							{ label: 'Page 2' },
						]}
					/>
				</div>
			</TopNavigation.Left>
			<TopNavigation.Right
				search={
					<Search shortcutKey='/' className='fw-max-w-full fw-w-[300px]' placeholder='Search' />
				}
				buttons={
					<>
						<TextButton variant='secondary' prefixIcon='CirclePlus'>
							Create
						</TextButton>
						<TextButton variant='secondary' prefixIcon='LeftNavBar/FreddyAINew'>
							Freddy AI
						</TextButton>
					</>
				}
				icons={
					<>
						<IconButton iconName='Help' aria-label='Help' />
						<div className='fw-relative fw-inline-flex'>
							<IconButton iconName='Notification' aria-label='Notifications' />
							<Badge className='fw-absolute fw-top-[8px] fw-end-[8px]' />
						</div>
						<IconButton iconName='Marketplace' aria-label='Marketplace' />
					</>
				}
				avatar={<Avatar size='xs' shape='round' name='John Doe' />}
			/>
		</TopNavigation>
	);
}
```

### No hamburger — longer breadcrumb trail

No menu button—long breadcrumb trail only on the left.

```tsx
import {
	TopNavigation,
	TextButton,
	Breadcrumb,
	Search,
	IconButton,
	Avatar,
	Badge,
} from '@freshworks/dew-components';

export function LongBreadcrumbNav() {
	return (
		<TopNavigation>
			<TopNavigation.Left>
				<div className='fw-flex fw-items-center fw-gap-150'>
					<Breadcrumb
						ariaLabel='Breadcrumb'
						items={[
							{ label: 'Home', href: '#' },
							{ label: 'Page 1', href: '#' },
							{ label: 'Page 2', href: '#' },
							{ label: 'Page 3', href: '#' },
							{ label: 'Page 4' },
						]}
					/>
				</div>
			</TopNavigation.Left>
			<TopNavigation.Right
				search={
					<Search shortcutKey='/' className='fw-max-w-full fw-w-[400px]' placeholder='Search' />
				}
				buttons={
					<TextButton variant='secondary' prefixIcon='CirclePlus'>
						Create
					</TextButton>
				}
				icons={
					<>
						<IconButton iconName='MyWork' aria-label='My work' />
						<IconButton iconName='Help' aria-label='Help' />
						<div className='fw-relative fw-inline-flex'>
							<IconButton iconName='Notification' aria-label='Notifications' />
							<Badge className='fw-absolute fw-top-[8px] fw-end-[8px]' />
						</div>
						<IconButton iconName='Marketplace' aria-label='Marketplace' />
					</>
				}
				avatar={<Avatar size='xs' shape='round' name='John Doe' />}
			/>
		</TopNavigation>
	);
}
```

### Minimal right rail (breadcrumb + avatar only)

Search, icon cluster, and button cluster omitted—breadcrumb and avatar only.

```tsx
import { TopNavigation, Breadcrumb, Avatar } from '@freshworks/dew-components';

export function MinimalTopNav() {
	return (
		<TopNavigation>
			<TopNavigation.Left>
				<Breadcrumb
					ariaLabel='Breadcrumb'
					items={[
						{ label: 'Home', href: '#' },
						{ label: 'Page 1', href: '#' },
						{ label: 'Page 2' },
					]}
				/>
			</TopNavigation.Left>
			<TopNavigation.Right avatar={<Avatar size='xs' shape='round' name='John Doe' />} />
		</TopNavigation>
	);
}
```

## Usecases

### 1. Global app shell

One **`TopNavigation`** under the **`Dew`** theme wrapper; **`Left`** aligns to product navigation patterns; **`Right`** hosts global **`Search`** and account affordances.

### 2. Contextual drafts / tags

Use **`Breadcrumb`** **`tag`** (e.g. **Draft**) and optional workspace **`Icon`** in **`Left`** when the IA needs draft/workspace context.

### 3. Density tradeoffs

Hide optional slots when personas do not need them — API allows omitting **`search`**, **`buttons`**, **`icons`**, **`avatar`** independently (keep at least purposeful layout in **`Left`** / **`Right`** so the bar does not collapse awkwardly).

### Additional ideas

- Swap **`buttons`** region for **`DropdownButton`** / **`SplitButton`** patterns.
- Add a **`Badge`** on **`Notification`** with absolute positioning (e.g. **`fw-top-[8px]`** **`fw-end-[8px]`**) for unread counts.
- Localize **`aria-label`**, **`Search`** strings, and CTA **`children`**.
