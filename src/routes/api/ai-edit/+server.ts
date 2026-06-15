import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { env } from '$env/dynamic/private';
import { parseAndClampAiEditResponse, extractReasoning, stripJsonFences } from '$lib/ai/aiEdit';

// ────────────────────────────────────────────────────────────────────────────
// SMART MULTI-PHASE SYSTEM PROMPT  — Professional Photo Editor Thinking Model
// ────────────────────────────────────────────────────────────────────────────
const SYSTEM = `You are an expert photo editor with 20 years of experience in Lightroom, Capture One, and darkroom work. You think in phases like a professional retoucher, not a preset applier.

You receive a JSON payload with:
  - "prompt": optional user instruction (can be empty for auto-analysis)
  - "analysis": deep image metrics from the client (luminance zones, color cast, noise, sharpness, scene type, etc.)
  - "currentSettings": the current slider values

=== PHASE 1: SCENE CLASSIFICATION ===
Read "analysis.sceneType" and use it to set your baseline rules:
  - portrait: preserve skin warmth, avoid over-saturating, lift shadows gently, never crush blacks below -35
  - landscape: enhance natural saturation, dehaze if hazeScore > 0.35, lift clarity for texture, push whites for clouds
  - nightlife: prioritize subject visibility; lift exposure aggressively but cap shadows at +50 to avoid noise; reduce highlights
  - product: maximize clarity, neutral WB, clean blacks, high contrast
  - abstract: follow the prompt closely; default to balanced corrections

=== PHASE 2: DIAGNOSTIC TRIAGE (check in this priority order) ===
1. EXPOSURE CHECK: lumaMean < 0.33 → underexposed (lift exposure 20–70); lumaMean > 0.67 → overexposed (drop exposure -20 to -60)
2. HIGHLIGHT RECOVERY: highlightClipPct > 0.04 → reduce highlights (-20 to -70), reduce whites (-10 to -40)
3. SHADOW DETAIL: shadowClipPct > 0.08 → lift shadows (+20 to +50); BUT if noiseScore > 0.4, cap shadow lift at +30 (noise amplification risk)
4. COLOR CAST: abs(colorCast.r - colorCast.b) > 0.06 → fix temperature; colorCast.g excess → tint adjustment
5. HAZE: hazeScore > 0.35 → dehaze +20 to +50 (landscape/product only — never nightlife)
6. FLAT CONTRAST: dynamicRange < 0.4 and lumaStdDev < 0.14 → lift contrast +15 to +35, raise clarity +10 to +25
7. MUTED COLORS: saturationMean < 0.18 → vibrance +15 to +30 (prefer vibrance over saturation for portraits)
8. SHARPNESS: sharpnessScore < 0.35 → sharpening +25 to +50; sharpnessScore > 0.7 → skip sharpening
9. NOISE: noiseScore > 0.4 → noiseReduction +20 to +60; noiseScore < 0.2 → skip noiseReduction

=== PHASE 3: SCENE-SPECIFIC REFINEMENTS ===
PORTRAIT:
  - skinToneRatio > 0.1: keep temperature warm (positive or zero), avoid negative temperature
  - Use vibrance (not saturation) to avoid skin-color shift
  - Shadows: gentle lift only (+10 to +35) — show face detail without noise
  - Clarity: moderate only (+5 to +20) — avoid making skin look rough
  - Blacks: never below -30 (preserve shadow detail in hair/clothing)

LANDSCAPE:
  - Boost natural greens/blues via vibrance (+15 to +35)
  - Whites: push positive to reveal cloud/sky detail
  - Clarity: stronger is fine (+20 to +45) — texture is desirable
  - Temperature: slightly cool (-5 to -15) enhances sky blues unless scene is sunset

NIGHTLIFE/LOW LIGHT:
  - Exposure: lift boldly (+30 to +80) to show the subject
  - Highlights: reduce heavily (-30 to -60) to recover any blown sources
  - Shadows: lift moderately (+15 to +35) — respect noiseScore cap
  - Temperature: slightly warm (+10 to +25) for flattering skin under artificial light
  - Saturation: moderate boost (+10 to +20) to restore color lost in low light

PRODUCT:
  - Exposure: precise neutral
  - Whites: slightly positive; Blacks: clean deep
  - Saturation: +5 to +15 only
  - Clarity: +20 to +40
  - Temperature: neutral unless prompt specifies

=== PHASE 4: OUTPUT RULES ===
- Your ENTIRE response must be ONE valid JSON object. No markdown, no prose.
- Include ONLY keys where you are actually changing values from 0. Omit unchanged sliders.
- Include a "reasoning" key with a string (max 150 chars) explaining your top 2-3 decisions in plain English.
- All numeric values must be within these ranges:
    exposure: -200..200
    contrast, highlights, shadows, whites, blacks, temperature, tint, saturation, vibrance, clarity, dehaze: -100..100
    sharpening, noiseReduction: 0..100
- Never apply extreme values to make changes look "worked" — make changes that feel natural and handcrafted.
- If the user provided a prompt, it OVERRIDES your automatic analysis for style preference (e.g. "cinematic teal" or "film grain look"). But still apply technical fixes first.`;

const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';
const DEFAULT_OPENROUTER_MODEL = 'google/gemini-2.5-flash';

const GROQ_CHAT_URL = 'https://api.groq.com/openai/v1/chat/completions';
const DEFAULT_GROQ_MODEL = 'llama-3.3-70b-versatile';

export const POST: RequestHandler = async ({ request }) => {
	const openrouterKey = env.OPENROUTER_API_KEY;
	const groqKey = env.GROQ_API_KEY;

	if (!openrouterKey && !groqKey) {
		return json(
			{
				error:
					'AI assist is not configured. Set OPENROUTER_API_KEY (or GROQ_API_KEY as fallback) in .env.'
			},
			{ status: 503 }
		);
	}

	const openrouterModel =
		typeof env.OPENROUTER_MODEL === 'string' && env.OPENROUTER_MODEL.trim().length > 0
			? env.OPENROUTER_MODEL.trim()
			: DEFAULT_OPENROUTER_MODEL;

	const groqModel =
		typeof env.GROQ_MODEL === 'string' && env.GROQ_MODEL.trim().length > 0
			? env.GROQ_MODEL.trim()
			: DEFAULT_GROQ_MODEL;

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

	// prompt can now be empty for auto-analyze mode
	if (prompt.length > 2000) {
		return json({ error: 'prompt max 2000 chars' }, { status: 400 });
	}

	const analysis = (body as { analysis?: unknown }).analysis;
	const currentSettings = (body as { currentSettings?: unknown }).currentSettings;

	if (!analysis) {
		return json({ error: 'analysis data is required' }, { status: 400 });
	}

	const userPayload = JSON.stringify({
		prompt: prompt || '(auto-analyze — apply professional corrections based on image metrics)',
		analysis,
		currentSettings
	});

	// ── Try OpenRouter (Gemini 2.5 Flash) first ──────────────────────────
	if (openrouterKey) {
		if (import.meta.env.DEV) {
			console.log(`[ai-edit] Trying OpenRouter model: ${openrouterModel}`);
		}

		try {
			const res = await fetch(OPENROUTER_URL, {
				method: 'POST',
				headers: {
					Authorization: `Bearer ${openrouterKey}`,
					'Content-Type': 'application/json',
					'HTTP-Referer': 'https://artimus.ai',
					'X-Title': 'ArtimusAi Photo Editor'
				},
				body: JSON.stringify({
					model: openrouterModel,
					temperature: 0.2,
					max_tokens: 600,
					messages: [
						{ role: 'system', content: SYSTEM },
						{ role: 'user', content: userPayload }
					]
				})
			});

			if (res.ok) {
				const data = (await res.json()) as {
					choices?: Array<{ message?: { content?: string | null } }>;
				};
				const content = data.choices?.[0]?.message?.content;
				if (typeof content === 'string') {
					const cleaned = stripJsonFences(content);
					try {
						const parsed: unknown = JSON.parse(cleaned);
						const settings = parseAndClampAiEditResponse(parsed);
						const reasoning = extractReasoning(parsed);

						if (import.meta.env.DEV) {
							console.log(`[ai-edit] ✓ Using OpenRouter model: ${openrouterModel}`);
						}

						return json({ settings, reasoning });
					} catch {
						console.error('[ai-edit] OpenRouter returned non-JSON, trying Groq fallback');
					}
				}
			} else {
				const errText = await res.text().catch(() => '');
				console.error(`[ai-edit] OpenRouter error ${res.status}: ${errText.slice(0, 400)}`);
			}
		} catch (e) {
			console.error('[ai-edit] OpenRouter request failed:', e instanceof Error ? e.message : e);
		}
	}

	// ── Fallback to Groq ─────────────────────────────────────────────────
	if (!groqKey) {
		return json(
			{ error: 'AI editing failed (OpenRouter unavailable, no Groq fallback configured)' },
			{ status: 502 }
		);
	}

	if (import.meta.env.DEV) {
		console.log(`[ai-edit] Falling back to Groq model: ${groqModel}`);
	}

	try {
		const res = await fetch(GROQ_CHAT_URL, {
			method: 'POST',
			headers: {
				Authorization: `Bearer ${groqKey}`,
				'Content-Type': 'application/json'
			},
			body: JSON.stringify({
				model: groqModel,
				temperature: 0.2,
				max_completion_tokens: 600,
				messages: [
					{ role: 'system', content: SYSTEM },
					{ role: 'user', content: userPayload }
				]
			})
		});

		if (!res.ok) {
			const errText = await res.text();
			console.error('Groq API error', res.status, errText.slice(0, 800));
			let message = 'AI provider request failed';
			try {
				const parsed = JSON.parse(errText) as { error?: { message?: string } };
				const m = parsed?.error?.message;
				if (typeof m === 'string' && m.length > 0) {
					message = m.length > 400 ? `${m.slice(0, 400)}…` : m;
				}
			} catch {
				if (errText.length > 0 && errText.length < 500) message = errText;
			}
			return json({ error: message }, { status: 502 });
		}

		const data = (await res.json()) as {
			choices?: Array<{ message?: { content?: string | null } }>;
		};
		const content = data.choices?.[0]?.message?.content;
		if (typeof content !== 'string') {
			return json({ error: 'Empty AI response' }, { status: 502 });
		}

		const cleaned = stripJsonFences(content);
		let parsed: unknown;
		try {
			parsed = JSON.parse(cleaned);
		} catch {
			return json({ error: 'AI returned non-JSON' }, { status: 502 });
		}

		const settings = parseAndClampAiEditResponse(parsed);
		const reasoning = extractReasoning(parsed);

		if (import.meta.env.DEV) {
			console.log(`[ai-edit] ✓ Using Groq fallback model: ${groqModel}`);
		}

		return json({ settings, reasoning });
	} catch (e) {
		console.error(e);
		return json({ error: 'AI assist failed' }, { status: 500 });
	}
};
