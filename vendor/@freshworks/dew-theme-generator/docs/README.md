# Tailwind Palette Generator

## Overview

**Tailwind Palette Generator** is a TypeScript library for generating Tailwind CSS-like color palettes from a single input color. It produces an 11-shade palette (from 50 to 950) that mimics the structure and feel of official Tailwind color palettes, making it easy to create custom themes or extend Tailwind's color system.
**Documentation Site**: [https://wondrous-selkie-e1b5f1.netlify.app/](https://wondrous-selkie-e1b5f1.netlify.app/)

## Features

- **Single Color Input:** Generate a full palette from any valid hex color.
- **Tailwind-Like Shades:** Produces 11 shades: 50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950.
- **Perceptual Matching:** Uses perceptual color difference (deltaE) and lightness to match and adjust palettes.
- **API Simplicity:** Exposes two main functions: `generatePalette` and `getPaletteVariant`.
- **TypeScript Support:** Fully typed for safe integration.

## How It Works: Algorithm Details

1. **Palette Filtering:**
   - Neutral palettes (Gray, Slate, Zinc, Neutral, Stone) are excluded to focus on vibrant color families.
2. **Closest Palette Selection:**
   - For each palette, the perceptual color difference (deltaE) is computed between the input color and every shade.
   - The palette whose closest shade is the best match is selected as the base.
3. **Lightness Matching:**
   - Within the base palette, the shade closest in lightness (HSL.l) to the input color is identified.
4. **Hue & Saturation Adjustment:**
   - The hue and saturation differences between the input color and the closest base shade are calculated.
   - All shades in the base palette are adjusted by these differences.
5. **Shade Locking:**
   - The shade closest in lightness is set to exactly the input color, ensuring a perfect match for the main shade.
6. **Palette Output:**
   - The result is an object mapping shade numbers to hex codes, e.g. `{ '50': '#...', '100': '#...', ..., '950': '#...' }`.

## Public API

### `generatePalette(inputColor: string): { [shade: string]: string }`

- **Description:** Generates an 11-shade palette for the given hex color.
- **Example:**

  ```js
  import { generatePalette } from 'tailwind-palette-generator';
  const palette = generatePalette('#3b82f6');
  // palette['500'] === '#3b82f6'
  ```

### `getPaletteVariant(inputColor: string, variant: string | number): string`

- **Description:** Gets a single shade (e.g., '500') from the generated palette.

- **Example:**
  ```js
  import { getPaletteVariant } from 'tailwind-palette-generator';
  const hex = getPaletteVariant('#3b82f6', 700);
  // hex === '#1d64d8'
  ```

## Usage

### As a Library

Install dependencies:

```sh
pnpm install
```

Build the library:

```sh
pnpm build
```

Import and use in your project (ESM or UMD supported):

```js
import { generatePalette } from 'tailwind-palette-generator';
```

### Testing

Run the test suite:

```sh
pnpm test
```

### Linting & Formatting

- Lint: `pnpm lint`
- Format: `pnpm format`
- Type check: `pnpm check`

## Extending & Customization

- **Custom Palettes:** You can extend the base palettes in `src/constants/tailwind-color-palette.ts` to add new color families.
- **Algorithm Tweaks:** The palette generation logic is in `src/utils/palette-generator.ts` and can be modified for different matching or adjustment strategies.

## Dependencies

- [chroma-js](https://gka.github.io/chroma.js/) (color manipulation)
- [esbuild](https://esbuild.github.io/) (build)
- [vitest](https://vitest.dev/) (testing)
- [biome](https://biomejs.dev/) (lint/format/typecheck)

## File Structure

- `src/index.ts` – Public API
- `src/utils/palette-generator.ts` – Palette generation algorithm
- `src/utils/process-color.ts` – Color matching logic
- `src/constants/tailwind-color-palette.ts` – Base Tailwind palettes
- `src/constants/tailwind-shade-variants.ts` – Supported shade keys
- `src/tests/` – Test suite
- `docs/` – Documentation files
- `docs/site/` - Static site for documentation
- `package.json` – Project metadata and scripts

## Documentation

- [Algorithm Details](./ALGORITHM.md) – In-depth explanation of the palette generation algorithm.
- [API Reference](./API.md) – Full API documentation.
- [Extending the Library](./EXTENDING.md) – How to add new palettes or customize behavior.
- [Architecture Diagram](./DIAGRAM.md) – Visual overview of the system.
