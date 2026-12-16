# DewTheme

## Component name

- **Documentation topic:** `DewTheme`
- **Runtime:** **`DewTheme`** from **`@freshworks/dew-components`** — add to **`tailwind.config`** as **`presets: [DewTheme]`** (see **Setup** below).

## Description

`DewTheme` is the **Tailwind CSS v3 preset** that ships with Dew: it defines **font tokens**, **spacing scale** mapped to CSS variables, **semantic colors** (icon, text, fill/background, borders, strokes, rings, divide, shadows), **radii**, **opacity**, **keyframes**, and **animations** used across Dew components. Consumer apps add it under **`presets`** so utility classes like `fw-bg-*`, `fw-text-*`, and animation utilities resolve to design-token-backed values.

Use it when integrating Dew components with **Tailwind** (same **`fw-`** prefix pattern as the library). Load **`@freshworks/dew-styles`** token CSS (**`colors.css`**, **`numbers.css`**, **`fonts.css`**) plus Dew **`dew-cmp-reset.css`** / **`dew-cmp-lib.css`** as described in **general** documentation so CSS variables exist at runtime.

## Design & content guidelines

_No `DesignAndContentGuidelines.mdx` found for this module; guidelines section omitted._

Notes:

- **Dark mode:** Tailwind `darkMode` is **`['selector', 'html.dew-dark-theme']`** — dark variants apply when the root uses **`dew-dark-theme`** (theme classes are documented in **general** documentation: `dew-light-theme`, `dew-dark-theme`, `dew-system-theme`).
- **Semantic naming:** Color keys mirror **`base-dew.json`** (icon, text, fill, boundary, overlay, shadow). Prefer **CSS variables** from Dew styles in application code rather than hard-coded hex when extending.

## TypeScript Types

The preset is **`export default { theme, plugins, darkMode }`** shaped for Tailwind:

| Surface                                         | Role                                                                        |
| ----------------------------------------------- | --------------------------------------------------------------------------- |
| **`theme.fontFamily`**                          | `Inter` uses `--base-font-family`; `sans` system stack                      |
| **`theme.fontSize`**                            | `xs` … `4xl` rem steps (some upper slots empty strings in preset)           |
| **`theme.extend.spacing`**                      | Numeric keys (`0`, `25`, `50`, … `1e3`) → `var(--spacing-*)`                |
| **`theme.extend.colors.icon`**                  | From `colorTokens.icon`                                                     |
| **`theme.extend.textColor`**                    | Text + `on` / `off` fills                                                   |
| **`theme.extend.backgroundColor`**              | Fill palette + `overlay`, `boundary`                                        |
| **`theme.extend.borderColor` / `outlineColor`** | Boundary tokens                                                             |
| **`theme.extend.stroke`**                       | Boundary + icon strokes for SVG utilities                                   |
| **`theme.extend.ringColor`**                    | Boundary + semantic rings                                                   |
| **`theme.extend.divideColor`**                  | Divider token                                                               |
| **`theme.extend.boxShadowColor`**               | Shadow tokens                                                               |
| **`theme.extend.boxShadow`**                    | Named shadows (`xs` … `dropdown-list`, RTL-aware loader/shimmer keys, etc.) |
| **`theme.extend.borderRadius`**                 | DS radius tokens                                                            |
| **`theme.extend.opacity`**                      | Token-backed opacity                                                        |
| **`theme.extend.keyframes` / `animation`**      | Modal entry, loaders, shimmer (LTR/RTL), toast entry/exit, pulse            |
| **`plugins`**                                   | `[]` (consumers add their own)                                              |

Consumers typically **do not** import types from the Dew preset module directly; they rely on **`import type { Config } from 'tailwindcss'`** when typing **`tailwind.config`**.

## Setup

**Prerequisite:** Dew token CSS from **`@freshworks/dew-styles`** is loaded once at app entry — see **general** documentation.

```typescript
import '@freshworks/dew-components/assets/dew-cmp-reset.css';
import '@freshworks/dew-components/assets/dew-cmp-lib.css';
```

Tailwind — install Tailwind v3 in your app and merge the preset (adjust **`content`** globs to your app):

```typescript
import type { Config } from 'tailwindcss';
import { DewTheme } from '@freshworks/dew-components';

const config: Config = {
	presets: [DewTheme],
	prefix: 'fw-',
	content: ['./src/**/*.{js,ts,jsx,tsx}'],
	theme: { extend: {} },
	plugins: [],
	corePlugins: { preflight: false },
};

export default config;
```

The library’s own **`tailwind.config.js`** uses the same **`presets: [DewTheme]`** pattern and **`fw-`** prefix with **`preflight: false`** (useful to compare when yours behaves differently).

## Examples

### Minimal preset-only Tailwind config

```typescript
import type { Config } from 'tailwindcss';
import { DewTheme } from '@freshworks/dew-components';

export default {
	presets: [DewTheme],
	prefix: 'fw-',
	content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
} satisfies Config;
```

### Theme class on the document root

Apply **one** theme class on an ancestor (often `<html>`) so components and Tailwind dark variants align with Dew tokens:

```tsx
// e.g. root layout
<html className='dew-light-theme' lang='en'>
	<body>{children}</body>
</html>
```

Switch to **`dew-dark-theme`** or **`dew-system-theme`** as needed; see **general** documentation for theme classes.

## Usecases

1. **Greenfield app using Dew + Tailwind** — Add `DewTheme` as the sole preset; keep **`fw-`** prefix consistent with component class names; disable Tailwind preflight if you rely on Dew resets.
2. **Extending spacing or shadows locally** — Put app-specific extensions under **`theme.extend`** in your config; preset keys remain the source for DS spacing/color scales.
3. **Internal packages / tooling** — Mirror the library’s **`tailwind.config`**: **`presets`** first, then RTL **`variants.extend`** if you need Dew’s margin/padding RTL parity.

**Additional (bullets):** aligning **Icon** `color="var(--color-icon-*)"` with preset stroke/fill tokens; using **animation** utilities referenced by loaders and toast patterns; verifying **darkMode selector** matches deployed theme class.

## Related

- **general** documentation — token CSS (**`colors.css`**, **`numbers.css`**, **`fonts.css`**) and **`dew-*-theme`** classes.
- **`Icon`** documentation — `color` / `strokeColor` map to CSS vars wired through the same token JSON as this preset.
- Public Dew design system site: [dew.freshworkscorp.com/dew-3.0/](http://dew.freshworkscorp.com/dew-3.0/).
