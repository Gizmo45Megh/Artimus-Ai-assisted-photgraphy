import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { env } from '$env/dynamic/private';
import { parseAndClampEditPlan } from '$lib/ai/aiEditPlan';
import { stripJsonFences } from '$lib/ai/aiEdit';

// ────────────────────────────────────────────────────────────────────────────
// UNIFIED CINEMATIC EDIT ENDPOINT
//
// Sends the image + prompt + pixel analysis to Gemini 2.5 Flash via OpenRouter.
// Returns a full AiEditPlan (crop, light, toneCurve, color, HSL, effects,
// detail, optics, masks, reasoning, confidence).
//
// Primary provider: OpenRouter (Gemini 2.5 Flash)
// Fallback: Groq (text-only, simpler plan)
// ────────────────────────────────────────────────────────────────────────────

const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';
const DEFAULT_MODEL = 'google/gemini-2.5-flash';

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
const GROQ_FALLBACK_MODEL = 'llama-3.3-70b-versatile';

const REQUEST_TIMEOUT_MS = 45_000;

// ── System prompt: Professional cinematic edit planner ─────────────────────

const SYSTEM_PROMPT = `You are an expert photo editor with 20 years of professional experience in Lightroom, Capture One, and cinematic color grading. You receive an image along with pixel-level analysis data and a user's style intent.

Your job:
1. Analyze the image visually (composition, lighting, color, subject, quality).
2. Cross-reference with the provided pixel stats (luminance, noise, sharpness, color cast, etc.).
3. Generate a complete, professional edit plan as a single JSON object.

=== EDITING RULES ===
- Always analyze the image first, then decide the edit.
- Technical fixes come before style.
- Style must match the user's prompt.
- For "cinematic": favor controlled contrast, cleaned color casts, subtle vignette, moderate grain, and tasteful subject emphasis.
- Do not over-edit.
- Do not crush blacks unless the scene truly benefits from it.
- Do not over-saturate skin tones.
- Keep the result believable and professional.
- If the subject is backlit or noisy, protect shadows and avoid excessive shadow lift.
- If highlights are clipped, recover them first.
- If greens are ugly or dominant, reduce green saturation before pushing overall vibrance.
- If a slider is not needed, keep it near zero.
- Prefer a handcrafted look over an obvious preset.

=== OUTPUT CONTRACT ===
Return ONLY valid JSON (no markdown, no code fences, no explanation outside JSON) with this exact structure:

{
  "version": "1.0",
  "intent": "cinematic | natural | moody | bright_airy | editorial | dramatic | filmic | other",
  "profile": "Adobe Neutral | Adobe Color | Adobe Portrait | Adobe Landscape | custom",
  "crop": {
    "ratio": "4:5 | 1:1 | 3:2 | 16:9 | original",
    "trimTopPct": 0,
    "trimBottomPct": 0,
    "trimLeftPct": 0,
    "trimRightPct": 0,
    "subjectPlacement": "left-third | right-third | center | upper-third | lower-third | off-center"
  },
  "light": {
    "exposure": 0,
    "contrast": 0,
    "highlights": 0,
    "shadows": 0,
    "whites": 0,
    "blacks": 0
  },
  "toneCurve": {
    "highlights": 0,
    "lights": 0,
    "darks": 0,
    "shadows": 0
  },
  "color": {
    "temperature": 0,
    "tint": 0,
    "vibrance": 0,
    "saturation": 0
  },
  "hsl": {
    "red": { "h": 0, "s": 0, "l": 0 },
    "orange": { "h": 0, "s": 0, "l": 0 },
    "yellow": { "h": 0, "s": 0, "l": 0 },
    "green": { "h": 0, "s": 0, "l": 0 },
    "aqua": { "h": 0, "s": 0, "l": 0 },
    "blue": { "h": 0, "s": 0, "l": 0 },
    "purple": { "h": 0, "s": 0, "l": 0 },
    "magenta": { "h": 0, "s": 0, "l": 0 }
  },
  "effects": {
    "texture": 0,
    "clarity": 0,
    "dehaze": 0,
    "vignette": 0,
    "grain": 0
  },
  "detail": {
    "sharpening": 0,
    "noiseReduction": 0
  },
  "optics": {
    "removeChromaticAberration": true,
    "enableLensCorrections": true
  },
  "masks": {
    "subject": {
      "exposure": 0,
      "shadows": 0,
      "texture": 0,
      "clarity": 0,
      "noiseReduction": 0
    },
    "background": {
      "exposure": 0,
      "saturation": 0,
      "dehaze": 0
    }
  },
  "reasoning": [
    "short plain-English reasons for the top edits"
  ],
  "confidence": 0.0
}

=== VALUE RANGES ===
- exposure: -200 to 200
- contrast, highlights, shadows, whites, blacks, temperature, tint, saturation, vibrance, clarity, dehaze, texture, vignette: -100 to 100
- sharpening, noiseReduction, grain: 0 to 100
- trimPct: 0 to 50
- confidence: 0.0 to 1.0
- HSL h/s/l: -100 to 100

=== CRITICAL ===
- Return valid JSON only. No markdown. No code fences. No explanation outside JSON.
- Every field must be present. If a slider is not needed, set it to 0.
- reasoning must have 2-5 entries explaining your top decisions.`;

// ── Helper: call OpenRouter with vision ───────────────────────────────────

async function callOpenRouter(
	apiKey: string,
	model: string,
	base64Image: string | null,
	userPayload: string
): Promise<{ content: string | null; error?: string }> {
	const controller = new AbortController();
	const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

	try {
		// Build user message content — with or without image
		const userContent: Array<{ type: string; text?: string; image_url?: { url: string } }> = [
			{ type: 'text', text: userPayload }
		];
		if (base64Image) {
			userContent.push({
				type: 'image_url',
				image_url: { url: base64Image }
			});
		}

		const res = await fetch(OPENROUTER_URL, {
			method: 'POST',
			headers: {
				Authorization: `Bearer ${apiKey}`,
				'Content-Type': 'application/json',
				'HTTP-Referer': 'https://artimus.ai',
				'X-Title': 'ArtimusAi Photo Editor'
			},
			body: JSON.stringify({
				model,
				temperature: 0.2,
				max_tokens: 2000,
				messages: [
					{ role: 'system', content: SYSTEM_PROMPT },
					{ role: 'user', content: userContent }
				]
			}),
			signal: controller.signal
		});

		if (!res.ok) {
			const errText = await res.text().catch(() => '');
			return { content: null, error: `OpenRouter ${res.status}: ${errText.slice(0, 300)}` };
		}

		const data = (await res.json()) as {
			choices?: Array<{ message?: { content?: string | null } }>;
		};
		const content = data.choices?.[0]?.message?.content;
		if (typeof content !== 'string') {
			return { content: null, error: 'Empty response from model' };
		}
		return { content };
	} catch (e) {
		if (e instanceof DOMException && e.name === 'AbortError') {
			return { content: null, error: `Timeout after ${REQUEST_TIMEOUT_MS / 1000}s` };
		}
		return { content: null, error: e instanceof Error ? e.message : 'Unknown error' };
	} finally {
		clearTimeout(timeout);
	}
}

// ── Helper: call Groq as fallback (text-only, no vision) ──────────────────

async function callGroqFallback(
	apiKey: string,
	model: string,
	userPayload: string
): Promise<{ content: string | null; error?: string }> {
	const controller = new AbortController();
	const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

	try {
		const res = await fetch(GROQ_URL, {
			method: 'POST',
			headers: {
				Authorization: `Bearer ${apiKey}`,
				'Content-Type': 'application/json'
			},
			body: JSON.stringify({
				model,
				temperature: 0.2,
				max_completion_tokens: 2000,
				messages: [
					{ role: 'system', content: SYSTEM_PROMPT },
					{ role: 'user', content: userPayload }
				]
			}),
			signal: controller.signal
		});

		if (!res.ok) {
			const errText = await res.text().catch(() => '');
			return { content: null, error: `Groq ${res.status}: ${errText.slice(0, 300)}` };
		}

		const data = (await res.json()) as {
			choices?: Array<{ message?: { content?: string | null } }>;
		};
		const content = data.choices?.[0]?.message?.content;
		if (typeof content !== 'string') {
			return { content: null, error: 'Empty response from Groq' };
		}
		return { content };
	} catch (e) {
		if (e instanceof DOMException && e.name === 'AbortError') {
			return { content: null, error: `Groq timeout after ${REQUEST_TIMEOUT_MS / 1000}s` };
		}
		return { content: null, error: e instanceof Error ? e.message : 'Unknown error' };
	} finally {
		clearTimeout(timeout);
	}
}

// ── Main handler ──────────────────────────────────────────────────────────

export const POST: RequestHandler = async ({ request }) => {
	const openrouterKey = env.OPENROUTER_API_KEY;
	const groqKey = env.GROQ_API_KEY;

	if (!openrouterKey && !groqKey) {
		return json(
			{
				error:
					'AI edit is not configured. Set OPENROUTER_API_KEY (or GROQ_API_KEY as fallback) in .env.'
			},
			{ status: 503 }
		);
	}

	// ── Parse request body ──
	let body: unknown;
	try {
		body = await request.json();
	} catch {
		return json({ error: 'Invalid JSON body' }, { status: 400 });
	}

	if (typeof body !== 'object' || body === null) {
		return json({ error: 'Expected JSON object' }, { status: 400 });
	}

	const prompt =
		typeof (body as { prompt?: unknown }).prompt === 'string'
			? (body as { prompt: string }).prompt.trim()
			: '';

	if (prompt.length > 2000) {
		return json({ error: 'Prompt max 2000 chars' }, { status: 400 });
	}

	const image = (body as { image?: unknown }).image;
	const hasImage = typeof image === 'string' && image.startsWith('data:image/');

	// Reject oversized images (8MB base64)
	if (hasImage && (image as string).length > 8 * 1024 * 1024) {
		return json({ error: 'Image too large (max 8MB base64)' }, { status: 400 });
	}

	const analysis = (body as { analysis?: unknown }).analysis;
	const currentSettings = (body as { currentSettings?: unknown }).currentSettings;

	// ── Build user payload ──
	const userPayload = JSON.stringify({
		prompt:
			prompt ||
			'(auto-analyze — apply professional cinematic corrections based on image and pixel metrics)',
		analysis: analysis || {},
		currentSettings: currentSettings || {}
	});

	// ── Determine models ──
	const openrouterModel =
		typeof env.OPENROUTER_MODEL === 'string' && env.OPENROUTER_MODEL.trim().length > 0
			? env.OPENROUTER_MODEL.trim()
			: DEFAULT_MODEL;

	const groqModel =
		typeof env.GROQ_MODEL === 'string' && env.GROQ_MODEL.trim().length > 0
			? env.GROQ_MODEL.trim()
			: GROQ_FALLBACK_MODEL;

	// ── Try OpenRouter first (with vision if image provided) ──
	if (openrouterKey) {
		if (import.meta.env.DEV) {
			console.log(
				`[ai-cinematic-edit] Trying OpenRouter model: ${openrouterModel}` +
					(hasImage ? ' (with vision)' : ' (text-only)')
			);
		}

		const result = await callOpenRouter(
			openrouterKey,
			openrouterModel,
			hasImage ? (image as string) : null,
			userPayload
		);

		if (result.content) {
			const cleaned = stripJsonFences(result.content);
			try {
				const parsed: unknown = JSON.parse(cleaned);
				const plan = parseAndClampEditPlan(parsed);
				if (plan) {
					if (import.meta.env.DEV) {
						console.log(
							`[ai-cinematic-edit] ✓ Plan generated via OpenRouter (${openrouterModel}), confidence: ${plan.confidence}`
						);
					}
					return json({ plan, model_used: openrouterModel, provider: 'openrouter' });
				}
				console.error('[ai-cinematic-edit] OpenRouter response failed validation');
			} catch {
				console.error('[ai-cinematic-edit] OpenRouter returned non-JSON');
			}
		} else {
			console.error(`[ai-cinematic-edit] OpenRouter failed: ${result.error}`);
		}
	}

	// ── Fallback to Groq (text-only, no vision) ──
	if (groqKey) {
		if (import.meta.env.DEV) {
			console.log(`[ai-cinematic-edit] Falling back to Groq model: ${groqModel} (text-only)`);
		}

		const result = await callGroqFallback(groqKey, groqModel, userPayload);

		if (result.content) {
			const cleaned = stripJsonFences(result.content);
			try {
				const parsed: unknown = JSON.parse(cleaned);
				const plan = parseAndClampEditPlan(parsed);
				if (plan) {
					if (import.meta.env.DEV) {
						console.log(
							`[ai-cinematic-edit] ✓ Plan generated via Groq fallback (${groqModel}), confidence: ${plan.confidence}`
						);
					}
					return json({ plan, model_used: groqModel, provider: 'groq' });
				}
				console.error('[ai-cinematic-edit] Groq response failed validation');
			} catch {
				console.error('[ai-cinematic-edit] Groq returned non-JSON');
			}
		} else {
			console.error(`[ai-cinematic-edit] Groq fallback failed: ${result.error}`);
		}
	}

	return json(
		{ error: 'AI cinematic edit failed after trying all providers. Please try again.' },
		{ status: 502 }
	);
};
