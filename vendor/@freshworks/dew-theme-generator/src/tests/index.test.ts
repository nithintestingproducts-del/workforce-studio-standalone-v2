import { describe, it, expect } from 'vitest';
import { TwShadeVariants } from '../constants/tailwind-shade-variants';
import { generatePalette, generatePaletteVariant } from '../index';
import { mockData } from './mockData';

const sixDigitHexRegex = /^#[0-9a-fA-F]{6}$/; // Ex: #12344d

describe('Test generatePalette()', () => {
	it('should generate a palette with 11 shades', () => {
		const testColorInput = Object.keys(mockData)[0];
		const expectedPalette = mockData[testColorInput];
		const actualPalette = generatePalette(testColorInput);
		expect(Object.keys(actualPalette)).toHaveLength(11);
		expect(Object.keys(actualPalette)).toEqual(TwShadeVariants);
		expect(actualPalette).toEqual(expectedPalette);
	});

	it('should return 6-digit hex codes for all shades', () => {
		const testColorInput = Object.keys(mockData)[0];
		const expectedPalette = mockData[testColorInput];
		const actualPalette = generatePalette(testColorInput);

		for (const [key, hex] of Object.entries(actualPalette)) {
			expect(typeof hex).toBe('string');
			expect(hex).toMatch(sixDigitHexRegex);
			expect(hex).toBe(expectedPalette[key]);
		}
	});

	it('should generate different palettes for different input colors', () => {
		const palette1 = generatePalette('#3b82f6');
		const palette2 = generatePalette('#ef4444');
		expect(palette1['500']).not.toBe(palette2['500']);
	});

	it('should handle short hex codes as inputs and output 6-digit hex codes', () => {
		const palette = generatePalette('#fff'); // Input is short hex code
		expect(palette).toHaveProperty('500');
		expect(palette['500']).toMatch(sixDigitHexRegex); // Output should be 6-digit hex code
	});

	it('should throw error for invalid hex input', () => {
		expect(() => generatePalette('not-a-color-code')).toThrow();
	});
});

describe('Test generatePaletteVariant()', () => {
	it('should return the correct hex for a given variant', () => {
		const testColorInput = Object.keys(mockData)[0];
		const expectedPalette = mockData[testColorInput];
		const actualHex = generatePaletteVariant(testColorInput, 500);
		expect(typeof actualHex).toBe('string');
		expect(actualHex).toMatch(sixDigitHexRegex);
		expect(actualHex).toBe(expectedPalette['500']);
	});

	it('should work with string variant keys', () => {
		const testColorInput = Object.keys(mockData)[0];
		const expectedPalette = mockData[testColorInput];
		const actualHex = generatePaletteVariant(testColorInput, '700');
		expect(typeof actualHex).toBe('string');
		expect(actualHex).toMatch(sixDigitHexRegex);
		expect(actualHex).toBe(expectedPalette['700']);
	});

	it('should throw error for an invalid color input', () => {
		expect(() => generatePaletteVariant('bad-color', 500)).toThrow();
	});

	it('should throw error for an invalid variant input', () => {
		const testColorInput = Object.keys(mockData)[0];
		expect(() => generatePaletteVariant(testColorInput, 1234)).toThrow();
	});
});

describe('Run mockData palette comparisons', () => {
	for (const [color, expectedPalette] of Object.entries(mockData)) {
		describe(`Color: ${color}`, () => {
			it('generatePalette matches all expected shades', () => {
				const palette = generatePalette(color);
				for (const [shade, expectedHex] of Object.entries(expectedPalette)) {
					expect(palette[shade]).toBe(expectedHex);
				}
			});

			it('generatePaletteVariant returns correct hex for each shade', () => {
				for (const [shade, expectedHex] of Object.entries(expectedPalette)) {
					const hex = generatePaletteVariant(color, shade);
					expect(hex).toBe(expectedHex);
				}
			});
		});
	}
});
