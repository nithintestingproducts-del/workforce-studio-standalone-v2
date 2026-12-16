# Palette Generation Algorithm Deep Dive

This document explains the technical details of how Tailwind Palette Generator creates a Tailwind-like color palette from a single input color.

## 1. Palette Filtering

- The algorithm starts by filtering out neutral palettes (Gray, Slate, Zinc, Neutral, Stone) from the base Tailwind palettes (`src/constants/tailwind-color-palette.ts`).
- This ensures the generated palette is based on vibrant color families.

## 2. Closest Palette and Shade Selection

- For each remaining palette, the algorithm computes the perceptual color difference (deltaE) between the input color and every shade in the palette.
- The shade with the smallest deltaE in each palette is identified as that palette's closest shade.
- The palette whose closest shade has the smallest deltaE overall is selected as the base palette.
- **Reference:** `processColor` in `src/utils/process-color.ts`.

## 3. Lightness Matching

- Within the selected base palette, the algorithm finds the shade whose lightness (HSL.l) is closest to the input color's lightness.
- This shade is used as the anchor for further adjustments.
- **Reference:** `closestShadeLightness` in `processColor`.

## 4. Hue and Saturation Adjustment

- The algorithm calculates the difference in hue (HSL.h) and the ratio of saturation (HSL.s) between the input color and the anchor shade.
- All shades in the base palette are adjusted:
  - **Hue:** Each shade's hue is shifted by the calculated difference.
  - **Saturation:** Each shade's saturation is scaled by the calculated ratio.
- **Reference:** `generatePaletteInternal` in `src/utils/palette-generator.ts`.

## 5. Shade Locking

- The shade in the generated palette whose lightness is closest to the input color is set to exactly the input color (hex value).
- This ensures the main shade (usually 500) is a perfect match for the input.

## 6. Output

- The final palette is an object mapping shade numbers (as strings) to hex codes, e.g. `{ '50': '#...', ..., '950': '#...' }`.

## 7. Code References

- **Palette Generation:** `src/utils/palette-generator.ts`
- **Color Matching:** `src/utils/process-color.ts`
- **Base Palettes:** `src/constants/tailwind-color-palette.ts`

## 8. Example

Given input `#3b82f6` (Tailwind blue-500):

- The closest palette is Blue.
- The closest shade in lightness is 500.
- The output palette will have 500 as `#3b82f6`, and other shades adjusted accordingly.

## 9. Color Science Notes

- **deltaE:** A perceptual metric for color difference. Lower values mean colors are more similar to the human eye.
- **HSL:** Hue, Saturation, Lightness color model is used for intuitive color adjustments.
- **chroma-js:** The library used for all color math and conversions.

---

For further customization, see the code in `src/utils/palette-generator.ts` and `src/utils/process-color.ts`.
