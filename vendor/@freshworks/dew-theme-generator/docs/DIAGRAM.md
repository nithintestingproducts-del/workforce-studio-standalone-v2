# Diagrammatic Overview: Tailwind Palette Generator

Below is a flowchart summarizing the palette generation process. This diagram provides a high-level view of the algorithm and its main decision points.

---

## Palette Generation Flow

<!--
  Note: If you see errors rendering this diagram, ensure your Markdown viewer supports Mermaid 10+ and the 'flowchart TD' syntax. Try using the Mermaid Live Editor for best results.
-->

```mermaid
flowchart TD
    A[Input Hex Color]
    B[Filter Neutral Palettes like Slate, Gray, Zinc, Neutral, Stone]
    C[Compute deltaE for Each Shade]
    D[Find Closest Shade in Each Palette]
    E[Select Closest Palette]
    F[Find Closest Lightness Shade]
    G[Calculate Hue and Saturation Adjustment]
    H[Adjust All Shades]
    I[Lock Closest Lightness Shade]
    J[Output Palette]

    A --> B --> C --> D --> E --> F --> G --> H --> I --> J
```

---

## Key Steps Explained

- **Input Color:** User provides a hex color.
- **Palette Filtering:** Neutral palettes are excluded to focus on vibrant colors.
- **Color Matching:** For each palette, the perceptual difference (deltaE) is computed for all shades.
- **Base Palette Selection:** The palette with the closest shade is chosen.
- **Lightness Anchor:** The shade in the base palette closest in lightness to the input is found.
- **Adjustment:** All shades are adjusted in hue and saturation to match the input color's characteristics.
- **Shade Locking:** The closest lightness shade is set to the exact input color.
- **Output:** The result is an object with 11 shades, ready for use in Tailwind or custom themes.

---

For more details, see the [Algorithm Deep Dive](./ALGORITHM.md) and [API Reference](./API.md).
