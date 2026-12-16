# Icon

## Component name

- **Documentation topic:** `Icon`
- **Package:** **`Icon`**, **`ICON_NAMES`**, **`ICON_SIZE_MAP`**, **`DEFAULT_ICON_SIZE`**, and related types from **`@freshworks/dew-components`**

## Description

`Icon` renders SVG artwork in two modes: **whitelist** (lazy-loaded React SVG modules resolved by **`name`**) and **custom** (`custom` + **`src`** as an `<img>`). Whitelist icons use **`Suspense`** with a dimension-matched fallback (default invisible placeholder). Dimensions come from **`ICON_SIZE_MAP`** and **`category`** rules (`leftNavBar` / **`admin`** fix **20px** / **24px** and ignore **`size`**).

Use `Icon` wherever Dew visuals need **consistent sizing**, **token-driven color** (`color`, `strokeColor`, plural arrays), and **accessible naming** (`title`, **`ariaLabel`**, or **`alt`** in custom mode). Prefer whitelist names for system UI; use **`custom`** only for assets outside **`ICON_NAMES`**.

## Design & content guidelines

From `DesignAndContentGuidelines.mdx` (distilled), with **sizes corrected to match the shipped component** (**`ICON_SIZE_MAP`** / runtime sizing—the MDX size/pixel table may be outdated):

### When to use

| Use for                                               | Avoid for                                                         |
| ----------------------------------------------------- | ----------------------------------------------------------------- |
| Reinforcing labels/actions; status beside text        | Decorative icons with no meaning (omit or hide)                   |
| Icon-only controls **with** tooltip + **`ariaLabel`** | Meaning conveyed only by glyph with no text alternative           |
| Runtime-driven whitelist **`name`** from data/CMS     | Animation/transform-heavy illustrations (use a dedicated pattern) |

### Modes

- **Whitelist:** pass **`name: IconName`** (must exist in **`ICON_NAMES`**). Lazy load + cache per name.
- **Custom:** **`custom`** + **`src`** string (URL or bundled asset). Renders `<img>` — **`color` / `strokeColor`** do not apply; use asset styling or filters.

### Size tokens → pixels (authoritative)

| Token | px                                                           |
| ----- | ------------------------------------------------------------ |
| `2xs` | 12                                                           |
| `xs`  | 14                                                           |
| `sm`  | 16 (**default** when omitted for general / inferred general) |
| `md`  | 20                                                           |
| `lg`  | 24                                                           |
| `xl`  | 32                                                           |
| `2xl` | 40                                                           |
| `3xl` | 48                                                           |

**Category rules:** **`LeftNavBar/…`** → **`leftNavBar`** sizing (**always `md` / 20px**, **`size` ignored**). **`Admin/…`** → **`admin`** (**always `lg` / 24px**). **`Workspace/…`** → **`sm`–`3xl`** only (no **`2xs`**/**`xs`** in types). **`Docutype/…`** → **`sm` \| `md` \| `lg`**. Paths **`Actions/`**, **`Chart/`**, **`External/`**, and root icons infer **`general`** unless **`category`** overrides.

### Color

Prefer **`var(--color-icon-*)`** and semantic fills from **`base-dew.json`** (wired through **`DewTheme`**). **`color`** sets **`--fill-0`**; **`colors[i]`** sets **`--fill-i`** for multi-stop SVGs. **`strokeColor`** / **`strokeColors`** mirror stroke vars. **`custom`** mode ignores paint props.

### Accessibility

- Meaningful alone: pass **`title` or `ariaLabel`** → whitelist SVG gets **`role="img"`** when labeled; otherwise **`aria-hidden`**.
- Decorative beside visible text: omit **`title`** / **`ariaLabel`**.
- **Custom:** **`alt`** wins over **`ariaLabel`** over **`title`** for `<img alt>`; use **`alt=""`** when decorative.

## TypeScript Types

Exported symbols (consumer-facing):

| Export                  | Kind                                                                | Notes                                     |
| ----------------------- | ------------------------------------------------------------------- | ----------------------------------------- |
| **`Icon`**              | Component                                                           | `IconProps` discriminated union           |
| **`ICON_NAMES`**        | readonly array                                                      | Runtime whitelist                         |
| **`ICON_SIZE_MAP`**     | const map                                                           | Token → px                                |
| **`DEFAULT_ICON_SIZE`** | `'sm'`                                                              | Default token                             |
| **`IconName`**          | type                                                                | From generated union                      |
| **`IconProps`**         | type                                                                | `IIconWhitelistProps \| IIconCustomProps` |
| **`IconSize`**          | keyof **`ICON_SIZE_MAP`**                                           |
| **`IconSizeGeneral`**   | `'2xs'`–`'xl'`                                                      | Typical inline UI                         |
| **`IconSizeWorkspace`** | excludes **`2xs`**, **`xs`**                                        | Workspace tiles                           |
| **`IconSizeDocutype`**  | `'sm' \| 'md' \| 'lg'`                                              | File-type glyphs                          |
| **`IconCategory`**      | `'general' \| 'leftNavBar' \| 'admin' \| 'workspace' \| 'docutype'` | Narrows **`size`**                        |

### Shared props (both modes)

| Prop                                                             | Purpose                                                                         |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| **`fallback`**                                                   | Suspense fallback for whitelist load                                            |
| **`title`**                                                      | Accessible name fallback (whitelist **`aria-label`**; custom alt fallback)      |
| **`ariaLabel`**                                                  | Overrides **`title`** for SR label (whitelist); contributes to custom **`alt`** |
| **`color`**, **`colors`**, **`strokeColor`**, **`strokeColors`** | CSS-var-friendly paint (whitelist only)                                         |
| **`className`**, **`style`**                                     | Wrapper; **`style`** merged before paint vars                                   |

### Whitelist-only

| Prop           | Purpose                                                       |
| -------------- | ------------------------------------------------------------- |
| **`name`**     | **`IconName`** — required                                     |
| **`category`** | Optional; inferred from **`LeftNavBar/`**, **`Admin/`**, etc. |
| **`size`**     | Token per category rules                                      |

### Custom-only

| Prop         | Purpose                          |
| ------------ | -------------------------------- |
| **`custom`** | Must be **`true`**               |
| **`src`**    | Required URL/path                |
| **`alt`**    | `<img>` alt; **`""`** decorative |

## Setup

**Prerequisite:** Dew token CSS from **`@freshworks/dew-styles`** is loaded once at app entry — see **general** documentation.

```typescript
import '@freshworks/dew-components/assets/dew-cmp-reset.css';
import '@freshworks/dew-components/assets/dew-cmp-lib.css';
```

```typescript
import { Icon, ICON_NAMES, type IconName } from '@freshworks/dew-components';
```

## Examples

### Whitelist — general icon with semantic color

```tsx
import { Icon } from '@freshworks/dew-components';

export function SaveHint() {
	return (
		<Icon
			name='CircleCheck'
			size='md'
			color='var(--color-icon-semantic-success)'
			title='Changes saved'
		/>
	);
}
```

### Folder-prefixed sizing (left nav vs workspace)

```tsx
import { Icon } from '@freshworks/dew-components';

export function NavAndTile() {
	return (
		<div className='fw-flex fw-items-center fw-gap-200'>
			<Icon name='LeftNavBar/Dashboard' title='Dashboard' />
			<Icon category='workspace' name='Workspace/Finance' size='3xl' title='Finance workspace' />
		</div>
	);
}
```

### Custom asset row with explicit alt

```tsx
import { Icon } from '@freshworks/dew-components';

export function BrandMark(props: { logoUrl: string }) {
	return <Icon custom src={props.logoUrl} size='lg' alt='Acme Corp logo' />;
}
```

### Advanced customization — multi-stop fills / strokes

Pass **`colors`** / **`strokeColors`** arrays when the SVG uses **`var(--fill-i, …)`** / **`var(--stroke-i, …)`** stops—the **`Icon`** wrapper applies matching CSS variables. **`color`** still wins for **`--fill-0`** when both are provided.

```tsx
import { Icon } from '@freshworks/dew-components';

export function MultiStopExample() {
	return (
		<Icon
			name='Actions/Folder'
			size='xl'
			colors={['var(--color-fill-semantic-info-default)', 'var(--color-fill-brand)']}
			title=''
		/>
	);
}
```

## Usecases

1. **Toolbar / list rows** — **`size="sm"`** or **`md`**, **`color="var(--color-icon-primary)"`**, decorative (**no** label) when adjacent text names the action.
2. **Semantic status** — Pair **`CircleError`**, **`CircleCheck`**, **`Warning`**, **`CircleInfo`** with **`var(--color-icon-semantic-*)`** tokens (same pattern as **`InlineMessage`** internals).
3. **CMS-driven glyph** — Validate **`name`** against **`ICON_NAMES`** before render; handle missing names at data layer (runtime throws if lazy path missing).

**Additional:** docutype file-type lists; brand / external marks available as **`External/…`** **`name`** values in **`ICON_NAMES`**; verifying icon colors against design tokens; mixing whitelist + **`custom`** in one row.

## Test / DOM hooks

Whitelist: lazy SVG inside **`span.fw-inline-flex`**; labeled icons expose **`role="img"`**. Custom: single `<img>` inside centered wrapper. Expect correct **`alt`** / **`ariaLabel`** handling, decorative **`alt=""`**, Suspense **`fallback`**, paint CSS vars on wrapper, and invalid **`name`** error-boundary behavior under automated tests.

## Related

- **`DewTheme`** documentation — token JSON ↔ Tailwind preset (**`var(--color-*)`** strings).
- **`Tag`**, **`Button`** / **`IconButton`** — typical parents that embed **`Icon`** or **`iconName`**.
