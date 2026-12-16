# Extending & Customizing Tailwind Palette Generator

This guide explains how to extend or customize the palette generation logic for advanced use cases.

## 1. Adding New Base Palettes

- The base palettes are defined in `src/constants/tailwind-color-palette.ts`.
- To add a new color family:
  1. Add a new object to the `TwColorPalette` array with a `name`, `id`, and an array of 11 `shades` (each with `number` and `hexcode`).
  2. Ensure the shades follow the Tailwind convention (50–950).
- Example:

  ```ts
  {
    name: 'MyBrand',
    id: 'mybrand',
    shades: [
      { number: 50, hexcode: '#...' },
      ...
      { number: 950, hexcode: '#...' }
    ]
  }
  ```

## 2. Tweaking the Algorithm

- The main logic is in `src/utils/palette-generator.ts`.
- You can adjust:
  - How the closest palette is selected (e.g., use a different color distance metric).
  - How hue and saturation are adjusted (e.g., add lightness scaling, or use a different color space).
  - How the anchor shade is chosen (e.g., always lock shade 500, or use a weighted average).
- The color matching logic is in `src/utils/process-color.ts`.

## 3. Advanced Usage

- You can expose additional functions for:
  - Generating palettes with a custom number of shades.
  - Supporting other color formats (RGB, HSL, etc.).
  - Exporting palettes in Tailwind config format.
- Consider adding CLI or web UI wrappers for interactive use.

## 4. TypeScript Types

- All core types are defined in the source files. You can import and extend them as needed for your own utilities.

## 5. Testing Customizations

- Add or update tests in `src/tests/` to cover your custom palettes or algorithm changes.
- Run `pnpm test` to verify correctness.

## 6. Contributing

- Please lint and format your code (`pnpm lint`, `pnpm format`) before submitting changes.

---

For questions or suggestions, see the code comments in `src/utils/palette-generator.ts` and `src/constants/tailwind-color-palette.ts`.
