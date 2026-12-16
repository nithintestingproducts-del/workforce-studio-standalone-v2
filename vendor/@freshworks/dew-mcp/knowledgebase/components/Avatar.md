# Avatar

## Component name

- **Documentation topic:** `Avatar` (this document also covers **`AvatarGroup`**)
- **Package:** **`Avatar`**, **`AvatarGroup`**, and types **`IAvatarProps`**, **`IAvatarGroupProps`**, **`TAvatarSize`**, **`TAvatarShape`**, **`TAvatarColorVariant`** from **`@freshworks/dew-components`**

## Description

**`Avatar`** represents a **user or entity** with a profile **image**, or—when no usable image is shown—with a **whitelist icon** (`iconName`) or **initials**. Display precedence is **image** (`imageUrl`, then `fallbackImageUrl` on primary load error) → **icon** (only if `iconName` matches the design-system icon whitelist) → **initials** (from `name` or explicit `initials`). Invalid `iconName` values are **ignored** (falls through to initials; does not throw).

**`AvatarGroup`** lays out **multiple** `Avatar` children in a **horizontal stack** with **size-based overlap**, forces **`shape="round"`**, applies a shared **`size`**, cycles **`colorVariant`** for letter avatars when unset, preserves each child’s **`iconName`**, and optionally shows **`max`** visible faces plus a **`+N`** overflow pill with an accessible label.

Use **`Avatar`** anywhere a single identity marker is needed (lists, headers, comments, profile snippets). Use **`AvatarGroup`** for collaborators, assignees, or participants—not for a single user (use **`Avatar`** alone), non-overlapping rows, or **square** stacks (**AvatarGroup** is round-only).

## Design & content guidelines

Summarized from **`AvatarDesignAndContentGuidelines.mdx`** and **`AvatarGroupDesignAndContentGuidelines.mdx`**, aligned with implementation.

### Avatar — when to use

| Use for                                         | Avoid for                                                   |
| ----------------------------------------------- | ----------------------------------------------------------- |
| User identification in headers, comments, lists | Generic icons or decorative graphics                        |
| Collaborators, assignees, team members          | Company logos unless clearly representing an entity         |
| Profile views and account sections              | Buttons or interactive controls without surrounding context |

### Avatar — size and shape

- **Default size:** **`sm`** (40×40px box). Use **`xxs`–`xs`–`sm`** in dense UI; **`lg`–`xxl`** for profile or hero contexts.
- **Round** (`shape="round"`) is default and preferred for people; **square** is available when the design system calls for it.
- Letter / icon glyph scales with **`size`** (see **`Docs/spec.md`** for the matrix).

### Avatar — image, icon, letter

| Do                                                                            | Don’t                                              |
| ----------------------------------------------------------------------------- | -------------------------------------------------- |
| Provide **`imageUrl`** and **`alt`** when you have a photo                    | Omit **`alt`** when an image is shown              |
| Use **`iconName`** only for names that exist in the **`Icon`** whitelist      | Assume arbitrary strings resolve to icons          |
| Provide **`name`** or **`initials`** for fallback when image/icon aren’t used | Rely on broken images without fallback or initials |
| Use **`fallbackImageUrl`** for a secondary image on error                     | Leave users with a permanently broken image        |

**Precedence (behavior):** image → icon → initials. **`iconName`** is trimmed; if it is not in **`ICON_NAMES`**, the icon branch is skipped.

### Avatar — letter color variants

Six variants: **`default`**, **`success`**, **`info`**, **`error`**, **`warning`**, **`highlight`**. If **`colorVariant`** is omitted, a **random** variant is chosen **once per mount** (stable across re-renders). Set **`colorVariant`** explicitly when colors must be stable (e.g. branding or predictable grouping).

### Avatar — accessibility (design & content)

- **Images:** meaningful **`alt`** (e.g. person’s name or “Profile photo of …”). Avoid vague **`alt`** like `"Image"` or `"Avatar"`.
- **Initials:** letter span uses **`role="img"`** and **`aria-label`**—typically **`Avatar for [name]`** when **`name`** is set; otherwise a generic **`User avatar`** when only **`initials`** is provided (see tests).
- **Icons:** **`Icon`** receives an **`ariaLabel`** derived from **`name`** / **`alt`** / **`User avatar`** when no image is shown.
- Ensure **WCAG AA** contrast for letter avatars (design tokens; check each theme).

### AvatarGroup — when to use

| Use for                                  | Avoid for                                        |
| ---------------------------------------- | ------------------------------------------------ |
| Assignees, collaborators, participants   | **Single** avatar—use **`Avatar`**               |
| Stacked avatars in headers, cards, lists | Non-overlapping rows where overlap would confuse |
| “Who else” with **`max`** + **`+N`**     | **Mixed shapes**—group is **round only**         |

### AvatarGroup — size and overlap

- Shared **`size`** (default **`sm`**). Overlap is **negative margin-inline-start**, scaled per size (**`xxs`** 8px … **`xxl`** 32px)—logical direction supports RTL.
- **Stacking:** leftmost **visible** avatar has the **highest `z-index`** so earlier items paint above later ones (see tests).

### AvatarGroup — overflow (`max`)

- **`max`** limits visible children; remainder becomes **`+N`**. **`aria-label`** on the pill is **`"${overflowCount} more"`** (e.g. **`3 more`**).
- Pair overflow with **tooltip, popover, or expandable list** if users must discover hidden people.
- **`max`** only triggers overflow when **`max > 0`**. **`max={0}`** shows **all** children with **no** **`+N`** pill (implementation / tests).

### AvatarGroup — naming and accessibility

- **`role="group"`** on the root; each **`Avatar`** keeps its own accessible name (**`alt`** / initials **`aria-label`**).
- Name **every** avatar meaningfully—even **`max`**-hidden ones—since assistive tech still traverses meaningful labels where exposed by your surrounding UI patterns.

## TypeScript Types

Types below describe **`Avatar`** and **`AvatarGroup`** props.

### `TAvatarSize`

`'xxs' | 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'xxl'` — controls box dimensions (defaults **`sm`**).

### `TAvatarShape`

`'round' | 'square'` — **`Avatar`** only; **`AvatarGroup`** forces **`round`** on **`Avatar`** children.

### `TAvatarColorVariant`

`'default' | 'success' | 'info' | 'error' | 'warning' | 'highlight'` — letter (**initials**) and **icon slot** backgrounds/borders follow variant tokens when **`colorVariant`** is resolved (standalone: random per mount if omitted; group: cycles by index when omitted on a child).

### `IAvatarProps`

Extends **`Omit<HTMLAttributes<HTMLDivElement>, 'children'>`** — standard **`div`** attributes are forwarded to the root; there are **no `children`**.

| Prop               | Type                  | Default   | Description                                                                                                                                                                                                                                                |
| ------------------ | --------------------- | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `imageUrl`         | `string`              | —         | Primary image URL. Uses **`loading="lazy"`** and **`decoding="async"`** on **`<img>`**.                                                                                                                                                                    |
| `alt`              | `string`              | —         | **`img` `alt`**. Falls back to **`name`** then **`User avatar`** when image is shown.                                                                                                                                                                      |
| `name`             | `string`              | —         | Used to derive initials (and for accessible names). Whitespace-only yields no visible initials/icon/image-only fallbacks per rules.                                                                                                                        |
| `initials`         | `string`              | —         | Explicit initials; overrides derivation from **`name`**. Sliced to **`initialsLength`**.                                                                                                                                                                   |
| `initialsLength`   | `1 \| 2`              | `2`       | One or two characters from **`name`** or **`initials`**.                                                                                                                                                                                                   |
| `fallbackImageUrl` | `string`              | —         | If primary **`imageUrl`** errors, swaps to this URL once; then on error clears to fall through to icon/initials. Also used as **initial** image when **`imageUrl`** is unset and **`name`** and **`initials`** are not used (see **`useEffect`** + tests). |
| `iconName`         | `string`              | —         | **`Icon`** basename must exist in **`ICON_NAMES`**. Shown only when no image; **before** initials.                                                                                                                                                         |
| `size`             | `TAvatarSize`         | `'sm'`    | Box size / typography / icon glyph frame.                                                                                                                                                                                                                  |
| `shape`            | `TAvatarShape`        | `'round'` | Circle vs size-based rounded square.                                                                                                                                                                                                                       |
| `colorVariant`     | `TAvatarColorVariant` | —         | Explicit variant; if omitted, **random** once per mount for standalone **`Avatar`**.                                                                                                                                                                       |
| `className`        | `string`              | —         | Merged onto root **`div`**.                                                                                                                                                                                                                                |
| `style`            | `CSSProperties`       | —         | Merged; when image or icon shows, mild boundary border style may merge on root.                                                                                                                                                                            |
| `id`               | `string`              | —         | Root element id.                                                                                                                                                                                                                                           |

**`ref`:** forwarded to the root **`HTMLDivElement`**.

### `IAvatarGroupProps`

| Prop        | Type          | Default | Description                                                                                                                                     |
| ----------- | ------------- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `children`  | `ReactNode`   | —       | Typically **`Avatar`** elements. **`Fragment`** children are **flattened**. Non-**`Avatar`** nodes are wrapped but not cloned with group props. |
| `max`       | `number`      | —       | If **`> 0`**, only first **`max`** children render; **`+N`** for the rest.                                                                      |
| `size`      | `TAvatarSize` | `'sm'`  | Applied to each cloned **`Avatar`** and the **`+N`** pill.                                                                                      |
| `className` | `string`      | —       | Root **`div`** classes.                                                                                                                         |

**Returns **`null`** when there are no children** (empty array / nothing resolves to empty).

## Setup

**Prerequisite:** Dew token CSS from **`@freshworks/dew-styles`** is loaded once at app entry — see **general** documentation.

```tsx
import '@freshworks/dew-components/assets/dew-cmp-reset.css';
import '@freshworks/dew-components/assets/dew-cmp-lib.css';
```

Components and types:

```tsx
import {
	Avatar,
	AvatarGroup,
	type IAvatarProps,
	type IAvatarGroupProps,
	type TAvatarSize,
	type TAvatarShape,
	type TAvatarColorVariant,
} from '@freshworks/dew-components';
```

Apply one Dew theme class on an ancestor: **`dew-light-theme`**, **`dew-dark-theme`**, or **`dew-system-theme`**.

## Examples

### Default photo avatar

Single user with **`imageUrl`** + **`alt`** + **`name`**.

```tsx
import { Avatar } from '@freshworks/dew-components';

export function ProfileAvatar() {
	return (
		<Avatar
			imageUrl='https://example.com/profile.jpg'
			alt='Jane Doe'
			name='Jane Doe'
			size='sm'
			shape='round'
		/>
	);
}
```

### Letter avatar with explicit variant

Initials from **`name`**; **`colorVariant`** pinned.

```tsx
import { Avatar } from '@freshworks/dew-components';

export function AssigneeChipAvatar() {
	return <Avatar name='Jane Doe' colorVariant='info' size='sm' shape='round' />;
}
```

### All sizes — image, letter, and icon

Maps every **`TAvatarSize`** with a consistent row pattern (image, initials, icon by column).

```tsx
import { Avatar } from '@freshworks/dew-components';

const sizes = ['xxs', 'xs', 'sm', 'md', 'lg', 'xl', 'xxl'] as const;

export function AvatarSizeMatrix() {
	return (
		<div className='fw-flex fw-flex-wrap fw-items-end fw-gap-400 fw-p-400'>
			{sizes.map((size) => (
				<div key={size} className='fw-flex fw-flex-col fw-items-center fw-gap-200'>
					<Avatar imageUrl='https://example.com/u.jpg' alt='User' name='User' size={size} />
					<Avatar name='Jane Doe' size={size} colorVariant='info' />
					<Avatar iconName='Edit' alt='Icon avatar' size={size} />
					<span className='fw-text-sm fw-text-secondary'>{size}</span>
				</div>
			))}
		</div>
	);
}
```

### Round vs square

```tsx
import { Avatar } from '@freshworks/dew-components';

export function SquareAndRound() {
	return (
		<div className='fw-flex fw-gap-400 fw-p-400'>
			<Avatar imageUrl='https://example.com/u.jpg' alt='User' name='User' size='lg' shape='round' />
			<Avatar
				imageUrl='https://example.com/u.jpg'
				alt='User'
				name='User'
				size='lg'
				shape='square'
			/>
		</div>
	);
}
```

### Six letter color variants

Explicit **`colorVariant`** per tile; shared **`args`** from controls (e.g. **`name`**, **`size`**, **`shape`**) apply to each.

```tsx
import { Avatar } from '@freshworks/dew-components';

const variants = ['default', 'success', 'info', 'error', 'warning', 'highlight'] as const;

export function LetterColorShowcase() {
	return (
		<div className='fw-flex fw-flex-wrap fw-gap-400 fw-p-400'>
			{variants.map((colorVariant) => (
				<Avatar
					key={colorVariant}
					name='Jane Doe'
					size='lg'
					shape='round'
					colorVariant={colorVariant}
				/>
			))}
		</div>
	);
}
```

### AvatarGroup — letter avatars only

```tsx
import { Avatar, AvatarGroup } from '@freshworks/dew-components';

export function CollaboratorsRow() {
	return (
		<AvatarGroup size='sm'>
			<Avatar key='alice' name='Alice' />
			<Avatar key='bob' name='Bob' />
			<Avatar key='carol' name='Carol' />
			<Avatar key='dave' name='Dave' />
		</AvatarGroup>
	);
}
```

### AvatarGroup — `max` and `+N`

```tsx
import { Avatar, AvatarGroup } from '@freshworks/dew-components';

export function TruncatedGroup() {
	return (
		<AvatarGroup max={3} size='sm'>
			<Avatar key='alice' name='Alice' />
			<Avatar key='bob' name='Bob' />
			<Avatar key='carol' name='Carol' />
			<Avatar key='dave' name='Dave' />
			<Avatar key='eve' name='Eve' />
		</AvatarGroup>
	);
}
```

### AvatarGroup — sizes with letter + icon children

```tsx
import { Avatar, AvatarGroup } from '@freshworks/dew-components';

const sizes = ['xxs', 'xs', 'sm', 'md', 'lg', 'xl', 'xxl'] as const;

export function GroupSizeStack() {
	return (
		<div className='fw-flex fw-flex-col fw-gap-400 fw-p-400'>
			{sizes.map((size) => (
				<div key={size} className='fw-flex fw-flex-col fw-gap-200'>
					<span className='fw-text-sm fw-text-secondary'>{size}</span>
					<AvatarGroup size={size}>
						<Avatar name='Alice' />
						<Avatar iconName='Edit' alt='Editor' />
						<Avatar name='Carol' />
					</AvatarGroup>
				</div>
			))}
		</div>
	);
}
```

### AvatarGroup — mixed images and letters with `max`

```tsx
import { Avatar, AvatarGroup } from '@freshworks/dew-components';

export function MixedMediaGroup() {
	return (
		<AvatarGroup size='sm' max={4}>
			<Avatar key='1' imageUrl='https://example.com/remy.jpg' alt='Remy Sharp' name='Remy Sharp' />
			<Avatar key='2' name='Alice' />
			<Avatar
				key='3'
				imageUrl='https://example.com/travis.jpg'
				alt='Travis Howard'
				name='Travis Howard'
			/>
			<Avatar key='4' name='Carol' />
			<Avatar key='5' name='Dave' />
		</AvatarGroup>
	);
}
```

### Image error + `fallbackImageUrl` + initials (from tests / spec)

```tsx
import { Avatar } from '@freshworks/dew-components';

export function ResilientAvatar() {
	return (
		<Avatar
			imageUrl='https://invalid.example/avatar.png'
			fallbackImageUrl='https://example.com/fallback.png'
			name='Jane Doe'
			alt='Jane Doe'
		/>
	);
}
```

## Usecases

### 1. Comment thread attribution

Use **`Avatar`** at **`xs`** or **`sm`** beside author text. Pass **`imageUrl`** when available; otherwise **`name`** for initials and **`aria-label`** quality. Provide **`alt`** for every photo.

### 2. Stacked assignees on a work item

Use **`AvatarGroup`** with **`max={3}`** (or product-specific cap) so **`+N`** communicates hidden contributors. Offer a tooltip or drawer listing **all** names for clarity. Keep **`size`** aligned with density (**`sm`** default).

### 3. Profile header (hero)

Use **`Avatar`** at **`lg`–`xxl`** with **`imageUrl`** + strong **`alt`**, or initials with explicit **`colorVariant`** for brand-stable color. Use **`shape`** per layout (often **`round`**).

**Additional scenarios (brief):**  
**`iconName`** for “agent” or system actors without photos; **`initials`** + **`initialsLength={1}`** for single-letter compact rows; **`fallbackImageUrl`** for CDN failover; **`className`** / **`style`** for layout-only tweaks; **`ref`** for measurement or scroll targets; **`Fragment`** batching inside **`AvatarGroup`**; preserving **`colorVariant`** on specific group members while others cycle.

## Behavior & edge cases (from implementation + tests)

- **Whitespace-only `name`:** no visible **`span`**/image if nothing else applies (empty decorative box avoided for initials branch).
- **Invalid `iconName`:** initials show if **`name`**/ **`initials`** support them.
- **`iconName` vs `name`:** icon wins when valid and no image.
- **`AvatarGroup`:** flattens **`Fragment`**; **`max` > 0** required for overflow pill; **`max={0}`** shows all.
- **Child **`colorVariant`:** if set on an **`Avatar`**, it is **not\*\* overwritten by the group’s cycled variant.
- **Stacking:** **`+N`** pill **`z-index`** is **below** visible avatars but participates in overlap margin.

## Migration (EX / CX)

**`Docs/comparison.md`** summarizes renaming and API differences (**`altText` → `alt`**, **`imgSrc` → `imageUrl`**, sizes, **`AvatarGroup`** only in Dew, optional image/fallback). Use that doc when porting legacy apps.

## Test / DOM hooks

- **`Avatar` root:** **`data-dew="avatar"`**
- **`AvatarGroup` root:** **`data-dew="avatar-group"`**, **`role="group"`**
- **Overflow pill:** text **`+N`**, **`aria-label="${count} more"`**

## Related

- **`Docs/spec.md`** — detailed token tables, overlap, accessibility, Figma references.
- **`Docs/comparison.md`** — EX / CX / Dew differences.
