import chroma from 'chroma-js';
import { TwShadeVariants } from '../constants/tailwind-shade-variants';
import { generatePaletteInternal } from '../utils/palette-generator';

/**
 * Retrieves a single hex color value for a specific variant from a dynamically generated palette.
 * @param {string} inputColor - The base color in hexadecimal format (e.g., "#3b82f6").
 * @param {number|string} variant - The desired shade number (e.g., '50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950').
 * @returns {string|undefined} The hexadecimal color code for the requested variant, or undefined if not found.
 */
export function generatePaletteVariant(inputColor: string, variant: string | number): string {
	if (!chroma.valid(inputColor)) {
		throw new Error(`Invalid input color: '${inputColor}'. Must be a valid hex color string.`);
	}
	const variantKey = String(variant); // Ensure variant is a string key
	if (!TwShadeVariants.includes(variantKey)) {
		throw new Error(`Invalid variant: '${variant}'. Must be one of: ${TwShadeVariants.join(', ')}`);
	}
	const palette = generatePaletteInternal(inputColor);
	return palette[variantKey];
}
