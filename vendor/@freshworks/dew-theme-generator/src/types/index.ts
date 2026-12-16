export type ColorScale = {
	[key: string]: string;
};

export interface ITwColorShade {
	number: number;
	hexcode: string;
}

export interface ITwColor {
	name: string;
	id: string;
	shades: ITwColorShade[];
}
