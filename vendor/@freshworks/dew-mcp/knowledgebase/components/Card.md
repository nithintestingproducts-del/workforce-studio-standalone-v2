# Card

## Component name

- **Documentation topic:** `Card`
- **Runtime:** **`Card`** from **`@freshworks/dew-components`**. **`variant`**, **`padding`**, **`interactive`**, and polymorphic **`as`** are documented under **TypeScript Types**; use **`React.ComponentProps<typeof Card>`** when you want one typed props object.

## Description

`Card` is a **bounded surface** for grouping related content and actions: it uses flex column layout with a fixed gap token, border, rounded corners, and one of **four visual variants** (`flat`, `elevated`, `floating`, `outlined`). Optional **`padding`** scales inner spacing; **`interactive`** adds pointer cursor plus hover/focus affordances intended for **whole-card** actions.

Use it for **dashboard tiles**, **product or listing previews**, **feature highlights**, and **collections in grids or lists**—not for undifferentiated body text, full-page sections, or simple list rows. Choose **`Card`** when the UI needs a **contained, elevated/outlined block**; prefer plain layout or list items when separation is unnecessary. For an **entire clickable region**, combine **`interactive`** with **`as="button"`** or **`as="a"`** per guidelines—never a `div` with `role="button"` alone.

## Design & content guidelines

Summarized from `DesignAndContentGuidelines.mdx` and `Docs/spec.md`, aligned with shipped **`Card`** behavior.

### When to use

| Use `Card` for                                                      | Avoid `Card` for                                |
| ------------------------------------------------------------------- | ----------------------------------------------- |
| Grouping related content (listings, stats, highlights)              | Plain text that does not need a boundary        |
| Visual hierarchy and emphasis                                       | Full-page layouts or entire sections            |
| Collections (grids, lists)                                          | Single-line content better as a list item       |
| Interactive **whole-card** surfaces (navigate / one primary action) | Replacing a single `Button` for a simple action |

### Variant (`CardVariant`)

All variants **share** hover/focus behavior: border intensifies and shadow increases on hover; **`focus-visible`** uses a brand-tinted border.

| Variant    | Use for                                             | Resting look (high level)                       |
| ---------- | --------------------------------------------------- | ----------------------------------------------- |
| `flat`     | Low emphasis, secondary groupings                   | Mildest border, no shadow (**default** in code) |
| `elevated` | Standard content cards                              | Light shadow                                    |
| `floating` | Prominent / featured / strong elevation             | Larger shadow                                   |
| `outlined` | Emphasis by border when shadows clash with the page | Stronger border, no resting shadow              |

### Padding (`CardPadding`)

| Value  | Token / mapping in code                    | Use for                                |
| ------ | ------------------------------------------ | -------------------------------------- |
| `none` | No padding utility class                   | Full-bleed media, custom inner spacing |
| `sm`   | `--spacing-150` → `fw-p-150` (**default**) | Typical content cards                  |
| `md`   | `--spacing-200` → `fw-p-200`               | Roomier layouts                        |
| `lg`   | `--spacing-300` → `fw-p-300`               | Prominent blocks, more whitespace      |

### Non-interactive vs interactive

**Non-interactive (default `interactive={false}`):** the surface is a container; put buttons, links, and other controls **inside** the card. Prefer semantic **`div`**, **`section`**, or **`article`** via **`as`**. Do **not** set **`interactive`** when only children are clickable.

**Interactive (`interactive={true}`):** reserved when **the whole card** is the control. **Do:** set **`as="button"`** (e.g. `type="button"`) or **`as="a"`** together with **`interactive`**, provide a clear **accessible name** (visible text or `aria-label`). **Don’t:** use `as="div"` with `onClick` / `role="button"`; don’t nest buttons or links inside an actionable card.

### Grouping related controls (non-actionable)

When the card wraps a set of related inputs or actions, use **`role="group"`** with a descriptive **`aria-label`** (or labelled-by) so assistive tech gets context.

### Accessible names

| Do                                                | Don’t                        |
| ------------------------------------------------- | ---------------------------- |
| `aria-label="View product details"`               | `aria-label="Card"`          |
| `aria-label="Feature: Lightning Fast"`            | `aria-label="Click here"`    |
| Visible title text inside an actionable card      | Actionable card with no name |
| `role="group" aria-label="Notification settings"` | Group cards with no context  |

### Layout / QA notes (from `Docs/spec.md`)

- Leave **≥ `--spacing-100` (8px)** between stacked cards so shadows do not visually collide.
- For actionable cards, **~44×44px** minimum touch target is recommended when the card is the hit target.

## TypeScript Types

### `CardVariant`

`'flat' | 'elevated' | 'floating' | 'outlined'` — visual style; default **`'flat'`**.

### `CardPadding`

`'none' | 'sm' | 'md' | 'lg'` — inner padding; default **`'sm'`**.

### `Card` props (polymorphic)

`Card` is **`forwardRef`**. Implemented as **`CardOwnProps<T>`** merged with **`Omit<ComponentPropsWithRef<T>, keyof CardOwnProps<T>>`** for the element **`T`** chosen by **`as`**. Polymorphic typing uses **`CardProps<T>`**.

| Prop          | Type                                         | Default  | Description                                                                                            |
| ------------- | -------------------------------------------- | -------- | ------------------------------------------------------------------------------------------------------ |
| `variant`     | `CardVariant`                                | `'flat'` | Variant class stack (border + shadow + hover/focus).                                                   |
| `padding`     | `CardPadding`                                | `'sm'`   | Inner padding (`none` omits padding classes).                                                          |
| `interactive` | `boolean`                                    | `false`  | When `true`, adds `fw-cursor-pointer` and is meant for actionable cards with `as="button"` / `as="a"`. |
| `as`          | `T` extends `ElementType`                    | `'div'`  | Polymorphic root (`button`, `a`, `section`, `article`, etc.).                                          |
| `className`   | `string`                                     | —        | Merged after variant/padding utilities.                                                                |
| `children`    | `ReactNode`                                  | —        | Card body.                                                                                             |
| _…rest_       | Inherits from **`ComponentPropsWithRef<T>`** | —        | Forwarded to the root node: `onClick`, `href`, `type`, `disabled`, `aria-*`, `data-*`, etc.            |

**Runtime:** the root always receives **`data-dew`**. Layout classes applied by the component include **`fw-flex fw-flex-col fw-items-start fw-gap-150`**, **`fw-rounded-[var(--spacing-150)]`**, **`fw-outline-none`**, transition utilities, and **`fw-border fw-border-solid`**.

## Setup

**Prerequisite:** Dew token CSS from **`@freshworks/dew-styles`** is loaded once at app entry — see **general** documentation.

```typescript
import '@freshworks/dew-components/assets/dew-cmp-reset.css';
import '@freshworks/dew-components/assets/dew-cmp-lib.css';
```

Component import:

```typescript
import { Card } from '@freshworks/dew-components';
```

## Examples

### Non-interactive card with inner actions

Static container: default semantics, elevated surface, default padding; a nested **button** handles the action (guidelines-compliant).

```tsx
import { Card } from '@freshworks/dew-components';

export function FeatureCard() {
	return (
		<Card variant='elevated' className='fw-w-[320px]'>
			<h3 className='fw-font-semibold fw-text-primary'>Integrations</h3>
			<p className='fw-text-sm fw-text-secondary'>Connect your stack in a few clicks.</p>
			<button type='button' className='fw-mt-100'>
				Configure
			</button>
		</Card>
	);
}
```

### Whole-card button (interactive)

Entire surface activates one action; **no nested interactive elements**.

```tsx
import { Card } from '@freshworks/dew-components';

export function ProductTeaser({ onOpen }: { onOpen: () => void }) {
	return (
		<Card
			as='button'
			type='button'
			variant='floating'
			interactive
			className='fw-w-[320px] fw-text-start'
			onClick={onOpen}
			aria-label='View product details for Example SKU'
		>
			<span className='fw-font-semibold fw-text-primary'>Example SKU</span>
			<span className='fw-text-sm fw-text-secondary'>From $99.00</span>
		</Card>
	);
}
```

### Whole-card link

```tsx
import { Card } from '@freshworks/dew-components';

export function PromoLink() {
	return (
		<Card
			as='a'
			href='/features'
			variant='elevated'
			interactive
			className='fw-w-[320px] fw-no-underline'
		>
			<span className='fw-font-semibold fw-text-primary'>See all features</span>
			<span className='fw-text-sm fw-text-secondary'>Explore what is new this release.</span>
		</Card>
	);
}
```

### Padding `none` for full-bleed media

Use **`padding="none"`** when the top of the card is an image or custom bleed; add inner spacing manually below the media if needed.

```tsx
import { Card } from '@freshworks/dew-components';

export function MediaCard() {
	return (
		<Card variant='outlined' padding='none' className='fw-w-[320px] fw-overflow-hidden'>
			<img src='/preview.png' alt='' className='fw-w-full fw-block' />
			<div className='fw-p-200'>
				<h3 className='fw-font-semibold fw-text-primary'>Gallery item</h3>
				<p className='fw-text-sm fw-text-secondary'>Caption under the image.</p>
			</div>
		</Card>
	);
}
```

### Semantic grouping (`section` / `article`)

```tsx
import { Card } from '@freshworks/dew-components';

export function SettingsGroup() {
	return (
		<Card
			variant='flat'
			padding='md'
			role='group'
			aria-label='Notification settings'
			className='fw-w-full fw-max-w-md'
		>
			<h3 className='fw-font-semibold fw-text-primary'>Notifications</h3>
			<p className='fw-text-sm fw-text-secondary'>Choose how we reach you.</p>
		</Card>
	);
}
```

### All four visual variants

Render **`flat`**, **`elevated`**, **`floating`**, and **`outlined`** with the same inner content so you can compare surfaces and spacing.

```tsx
import { Card } from '@freshworks/dew-components';

export function VariantMatrix() {
	const variants = ['flat', 'elevated', 'floating', 'outlined'] as const;
	return (
		<div className='fw-flex fw-flex-wrap fw-items-start fw-gap-300'>
			{variants.map((variant) => (
				<Card key={variant} variant={variant} className='fw-w-[320px]'>
					<h3 className='fw-font-semibold fw-text-primary'>
						{variant.charAt(0).toUpperCase() + variant.slice(1)}
					</h3>
					<p className='fw-text-sm fw-text-secondary'>Supporting text for the card content.</p>
				</Card>
			))}
		</div>
	);
}
```

### Elevated, non-interactive card

Fixed width, **`variant="elevated"`**, **`interactive={false}`**:

```tsx
import { Card } from '@freshworks/dew-components';

export function PlaygroundSample() {
	return (
		<Card variant='elevated' interactive={false} className='fw-w-[320px]'>
			<h3 className='fw-font-semibold fw-text-primary'>Card title</h3>
			<p className='fw-text-sm fw-text-secondary'>Supporting text for the card content.</p>
		</Card>
	);
}
```

## Usecases

### 1. Dashboard metric tile (non-interactive)

Use **`elevated`** or **`floating`** for primary tiles, **`padding="md"`** or **`lg`** for readability, **`as="article"`** when each tile is a standalone summary. Keep drill-in actions as **links or buttons inside** the card if users can act on _parts_ of the tile, not the whole surface.

### 2. Clickable listing row as a card (interactive)

Use **`as="a"`** when navigation is the only action, or **`as="button"`** when opening a panel. Set **`interactive`**, provide **`aria-label`** if visible text does not already name the destination, and avoid inner links—duplicate focusable controls confuse keyboard and SR users.

### 3. Bordered emphasis without shadow (outlined)

When the page already uses heavy shadows or dark backgrounds, **`variant="outlined"`** avoids competing elevation while still matching hover/focus patterns.

**Additional scenarios (brief):**

- Featured promo block with **`floating`** + **`padding="lg"`**.
- Compact list of settings subgroups with **`flat`** + **`role="group"`** + **`aria-label`**.
- Image-forward catalog cell with **`padding="none"`** and manual inner padding under the image.
- **Ref** access for measurement or focus management (`forwardRef` to root element; tests assert ref on **`div`** and **`button`**).
