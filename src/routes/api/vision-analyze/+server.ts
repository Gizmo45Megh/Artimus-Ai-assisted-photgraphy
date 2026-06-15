import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { env } from '$env/dynamic/private';
import {
	VISION_MODELS,
	VISION_SYSTEM_PROMPT,
	VISION_USER_PROMPT,
	validateVisionReport,
	stripFences
} from '$lib/ai/visionAnalyze';

const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';
const REQUEST_TIMEOUT_MS = 25_000;

/**
 * Try a single OpenRouter model. Returns validated VisionReport or null.
 */
async function tryModel(
	apiKey: string,
	model: string,
	base64Image: string
): Promise<{ report: ReturnType<typeof validateVisionReport>; raw?: string; error?: string }> {
	const controller = new AbortController();
	const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

	try {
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
				max_tokens: 800,
				messages: [
					{ role: 'system', content: VISION_SYSTEM_PROMPT },
					{
						role: 'user',
						content: [
							{ type: 'text', text: VISION_USER_PROMPT },
							{
								type: 'image_url',
								image_url: { url: base64Image }
							}
						]
					}
				]
			}),
			signal: controller.signal
		});

		if (!res.ok) {
			const errText = await res.text().catch(() => '');
			return { report: null, error: `${model}: HTTP ${res.status} — ${errText.slice(0, 200)}` };
		}

		const data = (await res.json()) as {
			choices?: Array<{ message?: { content?: string | null } }>;
		};
		const content = data.choices?.[0]?.message?.content;
		if (typeof content !== 'string' || content.trim().length === 0) {
			return { report: null, error: `${model}: empty response` };
		}

		const cleaned = stripFences(content);
		let parsed: unknown;
		try {
			parsed = JSON.parse(cleaned);
		} catch {
			return { report: null, raw: cleaned, error: `${model}: invalid JSON` };
		}

		const report = validateVisionReport(parsed);
		if (!report) {
			return { report: null, raw: cleaned, error: `${model}: validation failed` };
		}

		return { report };
	} catch (e) {
		if (e instanceof DOMException && e.name === 'AbortError') {
			return { report: null, error: `${model}: timeout after ${REQUEST_TIMEOUT_MS / 1000}s` };
		}
		return { report: null, error: `${model}: ${e instanceof Error ? e.message : 'unknown error'}` };
	} finally {
		clearTimeout(timeout);
	}
}

export const POST: RequestHandler = async ({ request }) => {
	const apiKey = env.OPENROUTER_API_KEY;
	if (!apiKey) {
		return json(
			{
				error:
					'Vision analysis is not configured. Set OPENROUTER_API_KEY in .env (get one at openrouter.ai).'
			},
			{ status: 503 }
		);
	}

	let body: unknown;
	try {
		body = await request.json();
	} catch {
		return json({ error: 'Invalid JSON body' }, { status: 400 });
	}

	if (typeof body !== 'object' || body === null) {
		return json({ error: 'Expected JSON object' }, { status: 400 });
	}

	const image = (body as { image?: unknown }).image;
	if (typeof image !== 'string' || !image.startsWith('data:image/')) {
		return json(
			{ error: 'Missing or invalid base64 image (must start with data:image/)' },
			{ status: 400 }
		);
	}

	// Reject images larger than 4MB base64
	if (image.length > 4 * 1024 * 1024) {
		return json({ error: 'Image too large (max 4MB base64)' }, { status: 400 });
	}

	// Try models in order with fallback
	const errors: string[] = [];

	for (const model of VISION_MODELS) {
		if (import.meta.env.DEV) {
			console.log(`[vision-analyze] Trying model: ${model}`);
		}
		const result = await tryModel(apiKey, model, image);
		if (result.report) {
			if (import.meta.env.DEV) {
				console.log(`[vision-analyze] ✓ Using model: ${model}`);
			}
			return json({
				report: result.report,
				model_used: model
			});
		}
		if (result.error) {
			errors.push(result.error);
			// Log server-side only — never expose raw details to client
			console.error(`[vision-analyze] ${result.error}`);
		}
	}

	// All models failed
	return json(
		{
			error: `Vision analysis failed after trying ${VISION_MODELS.length} models. Please try again.`,
			models_tried: VISION_MODELS.length
		},
		{ status: 502 }
	);
};
