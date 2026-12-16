import chroma from 'chroma-js';
import { TwColorPalette } from '../constants/tailwind-color-palette';
import { processColor } from './process-color';
import type { ColorScale } from '../types';
/**
 * Generates a custom color palette based on an input color by adjusting the closest matching Tailwind palette.
 *
 * - Filters out neutral palettes (e.g., Gray, Slate, etc.) from the base Tailwind palettes.
 * - Finds the closest palette and shade to the input color using perceptual color difference and lightness.
 * - Computes hue and saturation adjustments needed to match the input color.
 * - Applies these adjustments to all shades in the closest palette to generate a new palette.
 * - Locks the shade closest in lightness to the input color to be exactly the input color.
 *
 * @param {string} inputHexcode - The input color in hex format (e.g., '#ff0000').
 * @returns {Object} An object mapping shade numbers (as strings) to their generated hex codes.
 */
const generatePaletteInternal = (inputHexcode: string): ColorScale => {
	// Filter out neutral palettes to focus on more vibrant color families.
	const filteredPalettes = TwColorPalette.filter(
		(p) =>
			p.name !== 'Slate' &&
			p.name !== 'Gray' &&
			p.name !== 'Zinc' &&
			p.name !== 'Neutral' &&
			p.name !== 'Stone',
	);

	// Find the closest palette and shade to the input color.
	const basePaletteInfo = processColor(inputHexcode, filteredPalettes);

	// Extract the hue of the input color and the closest shade in the base palette.
	const inputHue = chroma(inputHexcode).get('hsl.h');
	const baseHue = basePaletteInfo.closestShadeLightness
		? chroma(basePaletteInfo.closestShadeLightness.hexcode).get('hsl.h')
		: 0;
	// Calculate the difference in hue between the input and the base shade.
	const hueDifference = inputHue - (baseHue || 0); // Handle NaN for baseHue

	// Extract the saturation of the input color and the closest shade in the base palette.
	const inputSaturation = chroma(inputHexcode).get('hsl.s');
	const baseSaturation = basePaletteInfo.closestShadeLightness
		? chroma(basePaletteInfo.closestShadeLightness.hexcode).get('hsl.s')
		: 1;
	// Calculate the ratio to adjust saturation for all shades.
	const saturationRatio = inputSaturation / baseSaturation;

	// Prepare the hue adjustment string for chroma.set (supports relative adjustments).
	let finalHueAdjustment: string;
	if (hueDifference === 0) {
		finalHueAdjustment = `${baseHue}`;
	} else if (hueDifference > 0) {
		finalHueAdjustment = `+${hueDifference}`;
	} else {
		finalHueAdjustment = `${hueDifference}`;
	}

	// Generate new shades by adjusting hue and saturation of each base shade.
	const generatedShades = basePaletteInfo.shades.map((shade) => {
		let currentHex = shade.hexcode;
		// Adjust the saturation by the calculated ratio.
		const currentSaturation = chroma(currentHex).get('hsl.s') * saturationRatio;

		// Apply the new saturation to the color.
		currentHex = chroma(currentHex).set('hsl.s', currentSaturation).hex();

		// Apply the hue adjustment (absolute or relative, as needed).
		currentHex = chroma(currentHex).set('hsl.h', finalHueAdjustment).hex();

		// If this shade is the closest in lightness to the input, lock it to the input color exactly.
		if (
			basePaletteInfo.closestShadeLightness &&
			+basePaletteInfo.closestShadeLightness.number === +shade.number
		) {
			currentHex = chroma(inputHexcode).hex();
		}

		return {
			number: shade.number.toString(),
			hexcode: currentHex,
		};
	});

	// Transform the array of generated shades into an object keyed by shade number.
	const paletteObject: ColorScale = {};
	for (const shade of generatedShades) {
		paletteObject[shade.number] = shade.hexcode;
	}

	// Return the generated palette object.
	return paletteObject;
};

export { generatePaletteInternal };
