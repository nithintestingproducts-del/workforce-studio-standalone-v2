import chroma from 'chroma-js';
import type { TwColor, TwColorShade } from '../types';

type PaletteWithClosest = TwColor & {
	closestShade?: TwColorShade & { delta: number };
	closestShadeLightness?: TwColorShade & { lightnessDiff: number };
	shades: (TwColorShade & { delta?: number; lightnessDiff?: number })[];
};

/**
 * Processes an input color and a set of palettes to find the closest matching palette and shade.
 *
 * - Computes the perceptual color difference (deltaE) between the input color and each shade in every palette.
 * - Identifies the closest shade in each palette to the input color.
 * - Determines which palette overall has the closest shade to the input color.
 * - For the closest palette, also finds the shade with the closest lightness (HSL.l) to the input color.
 *
 * @param {string} inputHexcode - The input color in hex format (e.g., '#ff0000').
 * @param {Array} palettes - Array of palette objects, each with a 'shades' array of color objects.
 * @returns {Object} The closest palette, with extra properties for closest shade and closest lightness shade.
 */

const processColor = (inputHexcode: string, palettes: TwColor[]): PaletteWithClosest => {
	// For each palette, calculate the deltaE (perceptual color difference)
	// between the input color and each shade in the palette.
	const palettesWithDelta: PaletteWithClosest[] = palettes.map((palette) => ({
		...palette,
		shades: palette.shades.map((shade) => ({
			...shade,
			delta: chroma.deltaE(inputHexcode, shade.hexcode),
		})),
	}));

	// For each palette, find the shade with the smallest deltaE (closest match to input color).
	palettesWithDelta.forEach((palette) => {
		palette.closestShade = palette.shades.reduce((o, a) => {
			const oDelta = 'delta' in o && typeof o.delta === 'number' ? o.delta : Infinity;
			const aDelta = 'delta' in a && typeof a.delta === 'number' ? a.delta : Infinity;
			return oDelta < aDelta ? o : a;
		}) as TwColorShade & { delta: number };
	});

	// Find the palette whose closest shade is the closest overall to the input color.
	const closestPalette = palettesWithDelta.reduce((r, o) =>
		(r.closestShade?.delta ?? Infinity) < (o.closestShade?.delta ?? Infinity) ? r : o,
	);

	// For the closest palette, calculate the lightness difference (HSL.l)
	// between the input color and each shade in the palette.
	closestPalette.shades = closestPalette.shades.map((shade) => ({
		...shade,
		// Compute the absolute difference in lightness between the input and the shade.
		lightnessDiff: Math.abs(chroma(shade.hexcode).get('hsl.l') - chroma(inputHexcode).get('hsl.l')),
	}));

	// Find the shade in the closest palette with the smallest lightness difference.
	closestPalette.closestShadeLightness = closestPalette.shades.reduce((r, o) => {
		const rDiff =
			'lightnessDiff' in r && typeof r.lightnessDiff === 'number' ? r.lightnessDiff : Infinity;
		const oDiff =
			'lightnessDiff' in o && typeof o.lightnessDiff === 'number' ? o.lightnessDiff : Infinity;
		return rDiff < oDiff ? r : o;
	}) as TwColorShade & { lightnessDiff: number };

	// Return the closest palette, now decorated with closest shade and lightness info.
	return closestPalette;
};

export { processColor };
