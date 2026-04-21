/**
 * Masking system types and data structures.
 *
 * All coordinates are normalized 0–1 so masks are resolution-independent.
 * At render time they are rasterized into pixel alpha buffers.
 */

// ─── Mask types ──────────────────────────────────────────────────────────────

export type MaskType = 'brush' | 'gradient' | 'linear';

/** A single brush stroke segment */
export interface BrushPoint {
	x: number;  // normalized 0–1
	y: number;  // normalized 0–1
}

export interface BrushStroke {
	points: BrushPoint[];
	radius: number;   // normalized 0–1 relative to image diagonal
	feather: number;  // 0–1
	erase: boolean;   // true = eraser mode
}

/** The mask geometry definition */
export interface MaskDefinition {
	id: string;
	type: MaskType;
	visible: boolean;
	opacity: number;  // 0–1 overall strength

	// Brush-specific
	brushStrokes: BrushStroke[];

	// Gradient (radial) — center + radius
	gradientCenter: { x: number; y: number };
	gradientRadius: number;   // normalized 0–1 (fraction of image diagonal)
	gradientInvert: boolean;

	// Linear — start→end direction with feather
	linearStart: { x: number; y: number };
	linearEnd: { x: number; y: number };
	linearFeather: number;  // 0–1
	linearInvert: boolean;
}

// ─── Layer adjustments ───────────────────────────────────────────────────────

/** Per-layer adjustment sliders (same set as global) */
export interface LayerAdjustments {
	exposure: number;
	contrast: number;
	highlights: number;
	shadows: number;
	whites: number;
	blacks: number;
	temperature: number;
	tint: number;
	saturation: number;
	vibrance: number;
	clarity: number;
	dehaze: number;
	sharpening: number;
	noiseReduction: number;
}

/** All-zero defaults */
export function defaultAdjustments(): LayerAdjustments {
	return {
		exposure: 0, contrast: 0, highlights: 0, shadows: 0,
		whites: 0, blacks: 0, temperature: 0, tint: 0,
		saturation: 0, vibrance: 0, clarity: 0, dehaze: 0,
		sharpening: 0, noiseReduction: 0
	};
}

/** Check if any adjustment is non-zero */
export function hasActiveAdjustments(adj: LayerAdjustments): boolean {
	return Object.values(adj).some((v) => v !== 0);
}

// ─── Mask layer ──────────────────────────────────────────────────────────────

/** A mask layer = mask geometry + its own adjustments */
export interface MaskLayer {
	id: string;
	name: string;
	mask: MaskDefinition;
	adjustments: LayerAdjustments;
	locked: boolean;
}

// ─── Factory helpers ─────────────────────────────────────────────────────────

let _nextId = 1;
function uid(): string {
	return `mask-${_nextId++}-${Date.now().toString(36)}`;
}

export function createMaskDefinition(type: MaskType): MaskDefinition {
	const id = uid();
	return {
		id,
		type,
		visible: true,
		opacity: 1.0,
		brushStrokes: [],
		gradientCenter: { x: 0.5, y: 0.5 },
		gradientRadius: 0.4,
		gradientInvert: false,
		linearStart: { x: 0.5, y: 0.0 },
		linearEnd: { x: 0.5, y: 1.0 },
		linearFeather: 0.3,
		linearInvert: false
	};
}

export function createMaskLayer(name: string, type: MaskType): MaskLayer {
	const id = uid();
	return {
		id,
		name,
		mask: createMaskDefinition(type),
		adjustments: defaultAdjustments(),
		locked: false
	};
}

/** Slider metadata for the layer adjustments panel */
export const LAYER_SLIDER_META: {
	key: keyof LayerAdjustments;
	label: string;
	min: number;
	max: number;
	group: string;
}[] = [
	{ key: 'exposure',       label: 'Exposure',    min: -200, max: 200, group: 'Light' },
	{ key: 'contrast',       label: 'Contrast',    min: -100, max: 100, group: 'Light' },
	{ key: 'highlights',     label: 'Highlights',  min: -100, max: 100, group: 'Light' },
	{ key: 'shadows',        label: 'Shadows',     min: -100, max: 100, group: 'Light' },
	{ key: 'whites',         label: 'Whites',      min: -100, max: 100, group: 'Light' },
	{ key: 'blacks',         label: 'Blacks',      min: -100, max: 100, group: 'Light' },
	{ key: 'temperature',    label: 'Temp',        min: -100, max: 100, group: 'Color' },
	{ key: 'tint',           label: 'Tint',        min: -100, max: 100, group: 'Color' },
	{ key: 'saturation',     label: 'Saturation',  min: -100, max: 100, group: 'Color' },
	{ key: 'vibrance',       label: 'Vibrance',    min: -100, max: 100, group: 'Color' },
	{ key: 'clarity',        label: 'Clarity',     min: -100, max: 100, group: 'Detail' },
	{ key: 'dehaze',         label: 'Dehaze',      min: -100, max: 100, group: 'Detail' },
	{ key: 'sharpening',     label: 'Sharpening',  min: 0,    max: 100, group: 'Detail' },
	{ key: 'noiseReduction', label: 'Noise Red.',  min: 0,    max: 100, group: 'Detail' },
];
