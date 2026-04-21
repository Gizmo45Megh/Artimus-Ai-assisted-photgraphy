/**
 * Vision-based image analysis types, validation, and prompts.
 *
 * This module is used ONLY by the new OpenRouter vision pipeline.
 * It does NOT modify or replace any existing Groq logic.
 */

// ─── Types ────────────────────────────────────────────────────────────────────

/** Structured analysis report returned by the vision model */
export type VisionReport = {
	scene_type: string;
	main_subject: string;
	subject_position: string;
	lighting_issues: string[];
	composition_issues: string[];
	quality_issues: string[];
	color_issues: string[];
	style_recommendation: string;
	preserve: string[];
	top_priority_edits: string[];
	confidence: number;
};

// ─── Fallback model list ─────────────────────────────────────────────────────

/**
 * Ordered list of OpenRouter vision models to try.
 * Primary model first, then fallbacks.
 */
export const VISION_MODELS = [
	'google/gemma-4-26b-a4b-it:free',
	'google/gemma-3-27b-it:free',
	'nvidia/nvidia-nemotron-nano-12b-2-v-llama-3.1:free'
] as const;

// ─── Prompts ──────────────────────────────────────────────────────────────────

export const VISION_SYSTEM_PROMPT = `You are an expert photo analyst with 20 years of professional photography and retouching experience. You analyze images to produce a detailed technical report that will guide a separate editing AI.

Your job is ONLY to analyze — never to describe how to fix things. Just diagnose what you see.

You must return ONLY a single valid JSON object. No markdown. No prose. No code fences. It must parse with JSON.parse directly.

The JSON object must have exactly these keys:

{
  "scene_type": "one of: portrait, landscape, nightlife, product, street, architecture, food, macro, wildlife, abstract, event",
  "main_subject": "brief description of the primary subject",
  "subject_position": "where the subject is in the frame: center, left-third, right-third, upper, lower, off-center, fills-frame",
  "lighting_issues": ["list of lighting problems: underexposed-subject, overexposed-background, harsh-shadows, flat-lighting, mixed-lighting, backlit, blown-highlights, crushed-shadows"],
  "composition_issues": ["list: too-much-headroom, subject-too-small, cluttered-background, distracting-elements, tilted-horizon, poor-framing, needs-tighter-crop, empty-space"],
  "quality_issues": ["list: noisy, soft-focus, motion-blur, chromatic-aberration, lens-distortion, compression-artifacts, low-resolution"],
  "color_issues": ["list: warm-color-cast, cool-color-cast, green-tint, magenta-tint, oversaturated, undersaturated, unnatural-skin-tones, white-balance-off"],
  "style_recommendation": "one of: natural-clean, cinematic-warm, cinematic-cool, moody-dark, bright-airy, film-grain, editorial, dramatic-contrast, soft-pastel, vibrant-pop",
  "preserve": ["list of things that should NOT be changed: natural-skin-warmth, intentional-shadows, golden-hour-color, bokeh, existing-mood, high-key-look, dark-atmosphere"],
  "top_priority_edits": ["ordered list of the 3-5 most important fixes needed, most critical first"],
  "confidence": 0.85
}

Rules:
- confidence should be 0.0-1.0 reflecting how sure you are about the analysis
- Each array can have 0 to 8 items maximum
- Be specific and technical, not vague
- If the image looks good, say so — use empty arrays for issues and note in top_priority_edits
- Never hallucinate problems that don't exist
- Prefer under-diagnosing over over-diagnosing`;

export const VISION_USER_PROMPT = 'Analyze this photo and return the JSON diagnosis. Remember: ONLY return the JSON object, nothing else.';

// ─── Validation ───────────────────────────────────────────────────────────────

function isStringArray(v: unknown): v is string[] {
	return Array.isArray(v) && v.every((x) => typeof x === 'string');
}

/**
 * Validate and normalize a raw parsed object into a VisionReport.
 * Returns null if the structure is fundamentally invalid.
 */
export function validateVisionReport(raw: unknown): VisionReport | null {
	if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return null;
	const o = raw as Record<string, unknown>;

	// Required string fields
	const strFields = ['scene_type', 'main_subject', 'subject_position', 'style_recommendation'] as const;
	for (const f of strFields) {
		if (typeof o[f] !== 'string' || (o[f] as string).length === 0) return null;
	}

	// Required array fields
	const arrFields = [
		'lighting_issues', 'composition_issues', 'quality_issues',
		'color_issues', 'preserve', 'top_priority_edits'
	] as const;
	for (const f of arrFields) {
		if (!isStringArray(o[f])) {
			// Tolerate missing arrays — default to empty
			o[f] = [];
		}
	}

	// Confidence
	let confidence = typeof o['confidence'] === 'number' ? o['confidence'] : 0.5;
	confidence = Math.max(0, Math.min(1, confidence));

	return {
		scene_type:          o['scene_type'] as string,
		main_subject:        o['main_subject'] as string,
		subject_position:    o['subject_position'] as string,
		lighting_issues:     o['lighting_issues'] as string[],
		composition_issues:  o['composition_issues'] as string[],
		quality_issues:      o['quality_issues'] as string[],
		color_issues:        o['color_issues'] as string[],
		style_recommendation: o['style_recommendation'] as string,
		preserve:            o['preserve'] as string[],
		top_priority_edits:  o['top_priority_edits'] as string[],
		confidence
	};
}

/** Strip markdown code fences from model output */
export function stripFences(text: string): string {
	let s = text.trim();
	if (s.startsWith('```')) {
		s = s.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '');
	}
	return s.trim();
}
