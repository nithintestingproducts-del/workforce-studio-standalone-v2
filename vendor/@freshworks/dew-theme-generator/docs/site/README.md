# 🎨 Dew Theme Generator Documentation

This directory contains comprehensive documentation for the Dew Theme Generator library, including a beautiful interactive documentation website.

## 📁 Contents

- **[Interactive Documentation Site](site/)** - Beautiful static website with playground
- **[Algorithm Details](ALGORITHM.md)** - Deep dive into how the color generation works
- **[API Reference](API.md)** - Complete API documentation
- **[Extension Guide](EXTENDING.md)** - How to extend the library
- **[Project Diagram](DIAGRAM.md)** - Visual architecture overview

## 🌐 Documentation Website

The main documentation is available as an interactive website in the `site/` directory. It features:

### ✨ Features

- **Interactive Playground** - Pick any color and generate complete Tailwind palettes instantly
- **Live Code Examples** - Copy-ready code snippets for ESM, UMD, and Node.js usage
- **Export Options** - Generate Tailwind config and CSS variables formats
- **Modern Design** - Responsive, accessible design with smooth animations
- **Keyboard Shortcuts** - Quick access with Ctrl+R (random), Ctrl+G (generate)
- **Copy to Clipboard** - One-click copying for colors and code snippets

## 🚀 Quick Start

### Option 1: Using npm scripts (Recommended)

```bash
# Build and serve the documentation
pnpm run docs:serve

# Or build only
pnpm run docs:build
```

### Option 2: Manual setup

```bash
# 1. Build the theme generator package
pnpm run build

# 2. Build the documentation
./docs/build-docs.sh

# 3. Serve the site
cd docs/site
python3 -m http.server 8080
# or
npx serve . -p 8080
```

Then open: [http://localhost:8080](http://localhost:8080)

## 📁 Structure

```plaintext
docs/
├── site/                   # Interactive documentation website
│   └── README.md           # This file
│   ├── index.html          # Main documentation page
│   ├── css/
│   │   └── styles.css      # Custom styles
│   └── js/
│       ├── main.js         # Interactive functionality
│       └── vendor/         # Built UMD file (generated)
scripts/
│   └── build-docs.sh       # Build script for documentation
│   └── serve-docs.sh       # Serve script for documentation
```

## 🎯 What's Included

### Interactive Playground

- Color picker with hex input
- Real-time palette generation
- Click-to-copy color swatches
- Random color generator
- Export to Tailwind config and CSS variables

### Comprehensive Documentation

- API reference with examples
- Usage guides for different environments
- Keyboard shortcuts

### Modern Design

- Responsive design that works on all devices
- Smooth animations and transitions
- Glass morphism effects

## 🛠️ Development

The documentation site is a self-contained static website that:

1. Loads the built UMD file from the theme generator package
2. Provides an interactive playground using vanilla JavaScript
3. Includes comprehensive examples and API documentation
4. Uses Tailwind CSS for styling with custom enhancements

### Building

The build process:

1. Builds the theme generator package (`pnpm run build`)
2. Copies the UMD file to `docs/site/js/vendor/`
3. The site is ready to serve

## 🌐 Deployment

The documentation site can be deployed to any static hosting service:

- **GitHub Pages** - Point to the `docs/site` directory
- **Netlify** - Deploy the `docs/site` folder
- **Vercel** - Static deployment from `docs/site`
- **AWS S3** - Upload the `docs/site` contents

### Build Command

```bash
pnpm run docs:build
```

### Output Directory

```bash
docs/site/
```

## 📱 Browser Support

- ✅ Modern Chrome, Firefox, Safari, Edge
- ✅ Mobile browsers (iOS Safari, Chrome Mobile)
- ✅ Progressive enhancement for older browsers
- ✅ Keyboard navigation support
- ✅ Screen reader compatibility

## 🤝 Contributing

To improve the documentation:

1. Edit files in `docs/site/` for the website
2. Edit markdown files for written documentation
3. Test with `pnpm run docs:serve`
4. Ensure accessibility and responsive design

## Original Documentation

The technical documentation below covers the algorithm and implementation details:

The palette whose closest shade is the best match is selected as the base.

1. **Lightness Matching:**
   - Within the base palette, the shade closest in lightness (HSL.l) to the input color is identified.
2. **Hue & Saturation Adjustment:**
   - The hue and saturation differences between the input color and the closest base shade are calculated.
   - All shades in the base palette are adjusted by these differences.
3. **Shade Locking:**
   - The shade closest in lightness is set to exactly the input color, ensuring a perfect match for the main shade.
4. **Palette Output:**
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
- `package.json` – Project metadata and scripts

## Documentation

- [Algorithm Details](./ALGORITHM.md) – In-depth explanation of the palette generation algorithm.
- [API Reference](./API.md) – Full API documentation.
- [Extending the Library](./EXTENDING.md) – How to add new palettes or customize behavior.
- [Architecture Diagram](./DIAGRAM.md) – Visual overview of the system.
