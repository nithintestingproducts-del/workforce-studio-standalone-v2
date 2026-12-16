import chroma from 'chroma-js';
import type { ColorScale } from '../types';
import { generatePaletteInternal } from '../utils/palette-generator';

/**
 * Generates a complete 11-color Tailwind-like palette for a given input color.
 * @param {string} inputColor - The input color in hexadecimal format (e.g., "#3b82f6").
 * @returns {object} An object where keys are shade numbers ('50', '100', etc.) and values are hex codes.
 */
export function generatePalette(inputColor: string): ColorScale {
	if (!chroma.valid(inputColor)) {
		throw new Error(`Invalid input color: '${inputColor}'. Must be a valid hex color string.`);
	}
	return generatePaletteInternal(inputColor);
}
