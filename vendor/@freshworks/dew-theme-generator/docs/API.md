# API Reference

## `generatePalette(inputColor: string): { [shade: string]: string }`

**Description:**
Generates a Tailwind-like palette (11 shades) for a given input color.

**Parameters:**

- `inputColor` (string): The base color in hex format (e.g., `#3b82f6`). Must be a valid hex color string (3 or 6 digits).

**Returns:**

- An object mapping shade numbers (as strings) to hex color codes. Example:
- ```js
  {
    '50': '#eff5ff',
    '100': '#dbe8fe',
    ...
    '950': '#172e54'
  }
  ```

**Errors:**

- Throws if `inputColor` is not a valid hex color string.

**Example:**

```js
import { generatePalette } from 'tailwind-palette-generator';
const palette = generatePalette('#3b82f6');
console.log(palette['500']); // '#3b82f6'
```

---

## `getPaletteVariant(inputColor: string, variant: string | number): string`

**Description:**
Returns the hex code for a specific shade (variant) from the palette generated for the input color.

**Parameters:**

- `inputColor` (string): The base color in hex format (e.g., `#3b82f6`).
- `variant` (string | number): The shade key (e.g., '50', '100', ..., '950').

**Returns:**

- The hex color code for the requested variant.

**Errors:**

- Throws if `inputColor` is not a valid hex color string.
- Throws if `variant` is not one of the supported shade keys.

**Example:**

```js
import { getPaletteVariant } from 'tailwind-palette-generator';
const hex = getPaletteVariant('#3b82f6', 700);
console.log(hex); // e.g., '#1d64d8'
```

---

## Error Handling

- Both functions validate the input color using `chroma-js`. If the color is invalid, an error is thrown.
- `getPaletteVariant` also checks that the variant is one of the allowed shade keys: '50', '100', ..., '950'.

---

## TypeScript Support

- Both functions are fully typed. You can import types from the source if needed for advanced usage.

---

For more details, see the implementation in `src/index.ts`.
