/**
 * Full AI Edit Plan — type system, parser, validator, and slider mapper.
 *
 * This module defines the comprehensive edit plan schema returned by the
 * cinematic edit AI. It parses/validates the raw JSON, clamps all values,
 * and maps the plan to existing UI sliders.
 */

import type { AppliedAiEditSettings } from './aiEdit.js';

// ─── Types ────────────────────────────────────────────────────────────────────

export type EditIntent =
	| 'cinematic'
	| 'natural'
	| 'moody'
	| 'bright_airy'
	| 'editorial'
	| 'dramatic'
	| 'filmic'
	| 'other';

export type ProfileName =
	| 'Adobe Neutral'
	| 'Adobe Color'
	| 'Adobe Portrait'
	| 'Adobe Landscape'
	| 'custom';

export type CropRatio = '4:5' | '1:1' | '3:2' | '16:9' | 'original';

export type SubjectPlacement =
	| 'left-third'
	| 'right-third'
	| 'center'
	| 'upper-third'
	| 'lower-third'
	| 'off-center';

export type HslChannel = {
	h: number;
	s: number;
	l: number;
};

export type AiEditPlan = {
	version: string;
	intent: EditIntent;
	profile: ProfileName;
	crop: {
		ratio: CropRatio;
		trimTopPct: number;
		trimBottomPct: number;
		trimLeftPct: number;
		trimRightPct: number;
		subjectPlacement: SubjectPlacement;
	};
	light: {
		exposure: number;
		contrast: number;
		highlights: number;
		shadows: number;
		whites: number;
		blacks: number;
	};
	toneCurve: {
		highlights: number;
		lights: number;
		darks: number;
		shadows: number;
	};
	color: {
		temperature: number;
		tint: number;
		vibrance: number;
		saturation: number;
	};
	hsl: {
		red: HslChannel;
		orange: HslChannel;
		yellow: HslChannel;
		green: HslChannel;
		aqua: HslChannel;
		blue: HslChannel;
		purple: HslChannel;
		magenta: HslChannel;
	};
	effects: {
		texture: number;
		clarity: number;
		dehaze: number;
		vignette: number;
		grain: number;
	};
	detail: {
		sharpening: number;
		noiseReduction: number;
	};
	optics: {
		removeChromaticAberration: boolean;
		enableLensCorrections: boolean;
	};
	masks: {
		subject: {
			exposure: number;
			shadows: number;
			texture: number;
			clarity: number;
			noiseReduction: number;
		};
		background: {
			exposure: number;
			saturation: number;
			dehaze: number;
		};
	};
	reasoning: string[];
	confidence: number;
};

// ─── Clamping Ranges ──────────────────────────────────────────────────────────

/** Clamp a number to [lo, hi], defaulting to fallback if not a finite number */
function clamp(v: unknown, lo: number, hi: number, fallback: number = 0): number {
	if (typeof v !== 'number' || !Number.isFinite(v)) return fallback;
	return Math.min(hi, Math.max(lo, v));
}

function isObj(v: unknown): v is Record<string, unknown> {
	return typeof v === 'object' && v !== null && !Array.isArray(v);
}

// ─── Default Plan ─────────────────────────────────────────────────────────────

function defaultHslChannel(): HslChannel {
	return { h: 0, s: 0, l: 0 };
}

export function defaultEditPlan(): AiEditPlan {
	return {
		version: '1.0',
		intent: 'cinematic',
		profile: 'Adobe Color',
		crop: {
			ratio: 'original',
			trimTopPct: 0,
			trimBottomPct: 0,
			trimLeftPct: 0,
			trimRightPct: 0,
			subjectPlacement: 'center'
		},
		light: { exposure: 0, contrast: 0, highlights: 0, shadows: 0, whites: 0, blacks: 0 },
		toneCurve: { highlights: 0, lights: 0, darks: 0, shadows: 0 },
		color: { temperature: 0, tint: 0, vibrance: 0, saturation: 0 },
		hsl: {
			red: defaultHslChannel(),
			orange: defaultHslChannel(),
			yellow: defaultHslChannel(),
			green: defaultHslChannel(),
			aqua: defaultHslChannel(),
			blue: defaultHslChannel(),
			purple: defaultHslChannel(),
			magenta: defaultHslChannel()
		},
		effects: { texture: 0, clarity: 0, dehaze: 0, vignette: 0, grain: 0 },
		detail: { sharpening: 0, noiseReduction: 0 },
		optics: { removeChromaticAberration: true, enableLensCorrections: true },
		masks: {
			subject: { exposure: 0, shadows: 0, texture: 0, clarity: 0, noiseReduction: 0 },
			background: { exposure: 0, saturation: 0, dehaze: 0 }
		},
		reasoning: [],
		confidence: 0
	};
}

// ─── Parser / Validator ───────────────────────────────────────────────────────

const VALID_INTENTS: EditIntent[] = [
	'cinematic',
	'natural',
	'moody',
	'bright_airy',
	'editorial',
	'dramatic',
	'filmic',
	'other'
];

const VALID_PROFILES: ProfileName[] = [
	'Adobe Neutral',
	'Adobe Color',
	'Adobe Portrait',
	'Adobe Landscape',
	'custom'
];

const VALID_CROP_RATIOS: CropRatio[] = ['4:5', '1:1', '3:2', '16:9', 'original'];

const VALID_PLACEMENTS: SubjectPlacement[] = [
	'left-third',
	'right-third',
	'center',
	'upper-third',
	'lower-third',
	'off-center'
];

function parseHslChannel(raw: unknown): HslChannel {
	if (!isObj(raw)) return defaultHslChannel();
	return {
		h: clamp(raw.h, -100, 100),
		s: clamp(raw.s, -100, 100),
		l: clamp(raw.l, -100, 100)
	};
}

/**
 * Parse and validate a raw JSON object into a fully clamped AiEditPlan.
 * Returns null only if the input is fundamentally not an object.
 * Missing/invalid fields get safe defaults — never crashes.
 */
export function parseAndClampEditPlan(raw: unknown): AiEditPlan | null {
	if (!isObj(raw)) return null;

	const defaults = defaultEditPlan();

	// ── Metadata ──
	const version = typeof raw.version === 'string' ? raw.version : '1.0';

	const rawIntent = typeof raw.intent === 'string' ? raw.intent : '';
	const intent: EditIntent = VALID_INTENTS.includes(rawIntent as EditIntent)
		? (rawIntent as EditIntent)
		: defaults.intent;

	const rawProfile = typeof raw.profile === 'string' ? raw.profile : '';
	const profile: ProfileName = VALID_PROFILES.includes(rawProfile as ProfileName)
		? (rawProfile as ProfileName)
		: defaults.profile;

	// ── Crop ──
	const rawCrop = isObj(raw.crop) ? raw.crop : {};
	const rawRatio = typeof rawCrop.ratio === 'string' ? rawCrop.ratio : 'original';
	const cropRatio: CropRatio = VALID_CROP_RATIOS.includes(rawRatio as CropRatio)
		? (rawRatio as CropRatio)
		: 'original';
	const rawPlacement =
		typeof rawCrop.subjectPlacement === 'string' ? rawCrop.subjectPlacement : 'center';
	const subjectPlacement: SubjectPlacement = VALID_PLACEMENTS.includes(
		rawPlacement as SubjectPlacement
	)
		? (rawPlacement as SubjectPlacement)
		: 'center';

	const crop = {
		ratio: cropRatio,
		trimTopPct: clamp(rawCrop.trimTopPct, 0, 50),
		trimBottomPct: clamp(rawCrop.trimBottomPct, 0, 50),
		trimLeftPct: clamp(rawCrop.trimLeftPct, 0, 50),
		trimRightPct: clamp(rawCrop.trimRightPct, 0, 50),
		subjectPlacement
	};

	// ── Light ──
	const rawLight = isObj(raw.light) ? raw.light : {};
	const light = {
		exposure: clamp(rawLight.exposure, -200, 200),
		contrast: clamp(rawLight.contrast, -100, 100),
		highlights: clamp(rawLight.highlights, -100, 100),
		shadows: clamp(rawLight.shadows, -100, 100),
		whites: clamp(rawLight.whites, -100, 100),
		blacks: clamp(rawLight.blacks, -100, 100)
	};

	// ── Tone Curve ──
	const rawTC = isObj(raw.toneCurve) ? raw.toneCurve : {};
	const toneCurve = {
		highlights: clamp(rawTC.highlights, -100, 100),
		lights: clamp(rawTC.lights, -100, 100),
		darks: clamp(rawTC.darks, -100, 100),
		shadows: clamp(rawTC.shadows, -100, 100)
	};

	// ── Color ──
	const rawColor = isObj(raw.color) ? raw.color : {};
	const color = {
		temperature: clamp(rawColor.temperature, -100, 100),
		tint: clamp(rawColor.tint, -100, 100),
		vibrance: clamp(rawColor.vibrance, -100, 100),
		saturation: clamp(rawColor.saturation, -100, 100)
	};

	// ── HSL ──
	const rawHsl = isObj(raw.hsl) ? raw.hsl : {};
	const hsl = {
		red: parseHslChannel(rawHsl.red),
		orange: parseHslChannel(rawHsl.orange),
		yellow: parseHslChannel(rawHsl.yellow),
		green: parseHslChannel(rawHsl.green),
		aqua: parseHslChannel(rawHsl.aqua),
		blue: parseHslChannel(rawHsl.blue),
		purple: parseHslChannel(rawHsl.purple),
		magenta: parseHslChannel(rawHsl.magenta)
	};

	// ── Effects ──
	const rawFx = isObj(raw.effects) ? raw.effects : {};
	const effects = {
		texture: clamp(rawFx.texture, -100, 100),
		clarity: clamp(rawFx.clarity, -100, 100),
		dehaze: clamp(rawFx.dehaze, -100, 100),
		vignette: clamp(rawFx.vignette, -100, 100),
		grain: clamp(rawFx.grain, 0, 100)
	};

	// ── Detail ──
	const rawDetail = isObj(raw.detail) ? raw.detail : {};
	const detail = {
		sharpening: clamp(rawDetail.sharpening, 0, 100),
		noiseReduction: clamp(rawDetail.noiseReduction, 0, 100)
	};

	// ── Optics ──
	const rawOptics = isObj(raw.optics) ? raw.optics : {};
	const optics = {
		removeChromaticAberration:
			typeof rawOptics.removeChromaticAberration === 'boolean'
				? rawOptics.removeChromaticAberration
				: true,
		enableLensCorrections:
			typeof rawOptics.enableLensCorrections === 'boolean' ? rawOptics.enableLensCorrections : true
	};

	// ── Masks ──
	const rawMasks = isObj(raw.masks) ? raw.masks : {};
	const rawSubject = isObj(rawMasks.subject) ? rawMasks.subject : {};
	const rawBg = isObj(rawMasks.background) ? rawMasks.background : {};
	const masks = {
		subject: {
			exposure: clamp(rawSubject.exposure, -200, 200),
			shadows: clamp(rawSubject.shadows, -100, 100),
			texture: clamp(rawSubject.texture, -100, 100),
			clarity: clamp(rawSubject.clarity, -100, 100),
			noiseReduction: clamp(rawSubject.noiseReduction, 0, 100)
		},
		background: {
			exposure: clamp(rawBg.exposure, -200, 200),
			saturation: clamp(rawBg.saturation, -100, 100),
			dehaze: clamp(rawBg.dehaze, -100, 100)
		}
	};

	// ── Reasoning ──
	let reasoning: string[] = [];
	if (Array.isArray(raw.reasoning)) {
		reasoning = raw.reasoning
			.filter((r): r is string => typeof r === 'string')
			.slice(0, 10)
			.map((r) => r.slice(0, 300));
	}

	// ── Confidence ──
	const confidence = clamp(raw.confidence, 0, 1, 0.5);

	return {
		version,
		intent,
		profile,
		crop,
		light,
		toneCurve,
		color,
		hsl,
		effects,
		detail,
		optics,
		masks,
		reasoning,
		confidence
	};
}

// ─── Slider Mapper ────────────────────────────────────────────────────────────

/**
 * Map a full AiEditPlan into the existing 14-slider UI model.
 * Only includes fields where the AI actually suggested a non-zero change.
 */
export function mapPlanToSliders(plan: AiEditPlan): Partial<AppliedAiEditSettings> {
	const out: Partial<AppliedAiEditSettings> = {};

	// Light section
	if (plan.light.exposure !== 0) out.exposure = plan.light.exposure;
	if (plan.light.contrast !== 0) out.contrast = plan.light.contrast;
	if (plan.light.highlights !== 0) out.highlights = plan.light.highlights;
	if (plan.light.shadows !== 0) out.shadows = plan.light.shadows;
	if (plan.light.whites !== 0) out.whites = plan.light.whites;
	if (plan.light.blacks !== 0) out.blacks = plan.light.blacks;

	// Color section
	if (plan.color.temperature !== 0) out.temperature = plan.color.temperature;
	if (plan.color.tint !== 0) out.tint = plan.color.tint;
	if (plan.color.vibrance !== 0) out.vibrance = plan.color.vibrance;
	if (plan.color.saturation !== 0) out.saturation = plan.color.saturation;

	// Effects → mapped to existing sliders
	if (plan.effects.clarity !== 0) out.clarity = plan.effects.clarity;
	if (plan.effects.dehaze !== 0) out.dehaze = plan.effects.dehaze;

	// Detail section
	if (plan.detail.sharpening !== 0) out.sharpening = plan.detail.sharpening;
	if (plan.detail.noiseReduction !== 0) out.noiseReduction = plan.detail.noiseReduction;

	return out;
}

/**
 * Format the reasoning array into a single display string.
 */
export function formatReasoning(plan: AiEditPlan): string {
	if (plan.reasoning.length === 0) return '';
	return plan.reasoning.join(' · ');
}
