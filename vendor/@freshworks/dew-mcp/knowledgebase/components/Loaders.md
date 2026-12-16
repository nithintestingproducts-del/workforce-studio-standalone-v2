# Loaders

## Component name

- **Documentation topic:** `Loaders`
- **Package:** **`Spinner`**, **`ProgressLoader`**, **`Shimmer`** from **`@freshworks/dew-components`**.

## Description

Dew **Loaders** are three separate exports that address different loading UX: **Spinner** (circular, indeterminate or determinate percentage arc), **ProgressLoader** (thin horizontal bar, determinate or indeterminate), and **Shimmer** (non-semantic skeleton blocks that mirror layout).

Use **Spinner** for unknown-duration work or tight inline affordances (including inside buttons). Use **ProgressLoader** when you can expose real progress—or a single bar with unknown completion. Use **Shimmer** when the rough shape of upcoming content is known so placeholders can match layout and ease the transition.

## Design & content guidelines

Guidelines below combine **`Spinner`**, **`ProgressLoader`**, and **`Shimmer`** design-and-content MDX from the library.

### Spinner

- **When to use:** Indeterminate waits; optional **`value`** (0–100) switches to a determinate arc. Prefer **ProgressLoader** for linear measured tasks; prefer **Shimmer** for skeleton layouts; skip loaders for sub-200ms work.
- **Size:** **`2xs`–`xl`** map to 12–32px diameters; scale to the region (inline **`sm`**, cards **`md`**, full page **`xl`**).
- **Color:** Default brand boundary + info-mildest track; override **`iconColor`** / **`trackColor`** only for contrast on non-standard surfaces.
- **Label:** Use **`label`** when context is weak; omit when the parent already explains the action (e.g. “Saving…” on a button).
- **Placement:** One spinner per region, centered in that region; avoid many simultaneous spinners.
- **Content & a11y:** Visible **`label`** or **`aria-label`** must say _what_ is loading (“Loading your inbox”), not only “Loading”. Determinate mode uses a visually hidden `<progress>` with **`aria-label`** on it.

### ProgressLoader

- **When to use:** Measurable progress (uploads, installs, batch work). Omit **`value`** for indeterminate animation. Use **Spinner** for non-linear unknown waits; use **Shimmer** for layout placeholders.
- **Height:** Default is thin; use **`className`** (e.g. **`fw-h-1`**) for prominent bars—keep consistent within a product area.
- **Placement:** Full width of the container; align with the operation label (often top of card/modal/page).
- **a11y:** **`aria-label` is required.** For determinate states, include percentage in the label and update it as **`value`** changes.

### Shimmer

- **When to use:** Lists, cards, tables, feeds where placeholders can mirror real layout. Not for controls/actions (use **Spinner**) or totally unknown structure.
- **Shape:** Match **`width`**, **`height`**, and **`radius`** (`sm` | `md` | `lg` | `full`) to the real element; vary line widths (100%, 80%, 40%) for natural text rhythm.
- **Animation:** **`animate`** defaults to true; disable only for static previews or when motion is handled upstream.
- **Composition:** Build skeletons from multiple **Shimmer** nodes; wrap the region in **`aria-busy="true"`** and a descriptive **`aria-label`**—individual shimmers stay **`aria-hidden`** (decorative).

## TypeScript Types

Import **`Spinner`**, **`ProgressLoader`**, and **`Shimmer`** by name from **`@freshworks/dew-components`**. The tables below define props; use **`React.ComponentProps<typeof Spinner>`** (same pattern for the others) when you need a typed props variable.

### `SpinnerSize`

Same as **`IconSizeGeneral`**: **`'2xs' | 'xs' | 'sm' | 'md' | 'lg' | 'xl'`** (12–32px diameters).

### `ISpinnerProps`

Extends **`Omit<React.OutputHTMLAttributes<HTMLOutputElement>, 'value'>`**:

| Prop             | Required | Default                                   | Notes                                                                                    |
| ---------------- | -------- | ----------------------------------------- | ---------------------------------------------------------------------------------------- |
| **`size`**       | no       | `'sm'`                                    | **`SpinnerSize`**                                                                        |
| **`label`**      | no       | —                                         | Text below the icon                                                                      |
| **`iconColor`**  | no       | `var(--color-boundary-brand)`             |                                                                                          |
| **`trackColor`** | no       | `var(--color-fill-semantic-info-mildest)` |                                                                                          |
| **`aria-label`** | no       | `'Loading'`                               | Used when no determinate **`value`**; determinate arc uses it on the hidden `<progress>` |
| **`value`**      | no       | —                                         | **0–100** enables determinate arc                                                        |

### `IProgressLoaderProps`

Extends **`React.HTMLAttributes<HTMLDivElement>`**:

| Prop             | Required | Default | Notes                                               |
| ---------------- | -------- | ------- | --------------------------------------------------- |
| **`value`**      | no       | —       | Omit for indeterminate                              |
| **`max`**        | no       | `100`   | Must be **> 0** and finite                          |
| **`aria-label`** | **yes**  | —       | Describe the operation (include % when determinate) |

### `ShimmerRadius`

**`'sm' | 'md' | 'lg' | 'full'`**

### `IShimmerProps`

Extends **`React.HTMLAttributes<HTMLDivElement>`**:

| Prop          | Required | Default  | Notes                     |
| ------------- | -------- | -------- | ------------------------- |
| **`width`**   | no       | `'100%'` | CSS length or number (px) |
| **`height`**  | no       | `12`     |                           |
| **`radius`**  | no       | `'md'`   | **`ShimmerRadius`**       |
| **`animate`** | no       | `true`   |                           |

## Setup

**Prerequisite:** Dew token CSS from **`@freshworks/dew-styles`** is loaded once at app entry — see **general** documentation.

```typescript
import '@freshworks/dew-components/assets/dew-cmp-reset.css';
import '@freshworks/dew-components/assets/dew-cmp-lib.css';
```

```typescript
import { Spinner, ProgressLoader, Shimmer } from '@freshworks/dew-components';
```

## Examples

### Spinner — sizes, colors, label, and determinate arc

```tsx
import { Spinner } from '@freshworks/dew-components';

export function SpinnerShowcase() {
	return (
		<div className='fw-flex fw-flex-col fw-gap-400'>
			<div className='fw-flex fw-items-center fw-gap-200'>
				<Spinner size='2xs' aria-label='Loading extra small region' />
				<Spinner size='sm' aria-label='Loading small region' />
				<Spinner size='lg' aria-label='Loading large region' />
			</div>
			<Spinner
				iconColor='var(--color-icon-semantic-error)'
				trackColor='var(--color-fill-semantic-error-mildest)'
				aria-label='Loading with error-themed spinner'
			/>
			<Spinner label='Loading content…' aria-label='Loading content' />
			<Spinner
				value={65}
				aria-label='Sync progress at 65 percent'
				label='Sync progress at 65 percent'
			/>
		</div>
	);
}
```

### ProgressLoader — determinate, indeterminate, and taller bar

```tsx
import { ProgressLoader } from '@freshworks/dew-components';

export function ProgressLoaderShowcase() {
	return (
		<div className='fw-flex fw-flex-col fw-gap-200 fw-w-[360px]'>
			<ProgressLoader value={45} max={100} aria-label='Upload progress: 45 percent complete' />
			<ProgressLoader aria-label='Loading page content' />
			<ProgressLoader
				value={30}
				max={100}
				aria-label='Thirty percent complete'
				className='fw-h-1'
			/>
		</div>
	);
}
```

### Shimmer — single block and card-style composition

```tsx
import { Shimmer } from '@freshworks/dew-components';

export function ShimmerShowcase() {
	return (
		<div className='fw-flex fw-flex-col fw-gap-400'>
			<div className='fw-w-[360px]'>
				<Shimmer width='100%' height={12} radius='md' animate />
			</div>
			<div
				className='fw-flex fw-max-w-[420px] fw-gap-200 fw-p-200'
				aria-busy
				aria-label='Loading content'
			>
				<Shimmer width={67} height={60} radius='md' />
				<div className='fw-flex fw-flex-1 fw-flex-col fw-gap-100'>
					<Shimmer width={67} height={12} />
					<Shimmer width='100%' height={8} radius='sm' />
					<Shimmer width='80%' height={8} radius='sm' />
					<Shimmer width='40%' height={8} radius='sm' />
				</div>
			</div>
		</div>
	);
}
```

## Usecases

### Inline save action on a form

Pair **Spinner** at **`size="sm"`** with button copy (“Saving…”) or a clear **`aria-label`** on the spinner when it stands alone. Avoid showing both redundant text and a vague label.

### Upload or sync with percentComplete from XHR

Drive **ProgressLoader** with **`value`** / **`max`** and keep **`aria-label`** in sync with the numeric progress so screen readers get meaningful updates.

### Feed or table first paint

Compose several **Shimmer** rows that mirror row height and columns; set **`aria-busy`** on the list container until data arrives.

**Additional scenarios (no full examples):** full-page gate with **Spinner** **`xl`**; top-of-viewport **ProgressLoader** with **`className="fw-h-1"`**; static **Shimmer** preview with **`animate={false}`**.
