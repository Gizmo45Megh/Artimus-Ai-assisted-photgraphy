import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { env } from '$env/dynamic/private';
import { parseAndClampAiEditResponse, stripJsonFences } from '$lib/ai/aiEdit';

const SYSTEM = `You are a professional photo colorist. The user describes a desired look; you output ONLY a single JSON object adjusting develop sliders for an app that mirrors Lightroom-style controls.

Rules:
- Your entire reply must be one JSON object only: no markdown, no code fences, no prose before or after. It must parse with JSON.parse.
- Use numbers only. Omit keys you do not need to change.
- Ranges: exposure -200..200; contrast, highlights, shadows, whites, blacks, temperature, tint, saturation, vibrance, clarity, dehaze each -100..100.
- Optional keys you may include but the client may ignore: toneCurve (array), grain, vignette, colorGrade (object with shadows/midtones/highlights hex strings). Prefer the numeric sliders.
- temperature: positive = warmer, negative = cooler. tint: positive = magenta, negative = green.
- Keep changes tasteful; avoid extreme values unless the prompt clearly demands it.`;

const GROQ_CHAT_URL = 'https://api.groq.com/openai/v1/chat/completions';
/** Override with `GROQ_MODEL` in `.env` — see https://console.groq.com/docs/models */
const DEFAULT_GROQ_MODEL = 'llama-3.3-70b-versatile';

export const POST: RequestHandler = async ({ request }) => {
	const apiKey = env.GROQ_API_KEY;
	if (!apiKey) {
		return json(
			{ error: 'AI assist is not configured. Set GROQ_API_KEY on the server (Groq API key).' },
			{ status: 503 }
		);
	}

	const model =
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

	const prompt = typeof (body as { prompt?: unknown }).prompt === 'string' ? (body as { prompt: string }).prompt.trim() : '';
	if (!prompt || prompt.length > 2000) {
		return json({ error: 'prompt is required (max 2000 chars)' }, { status: 400 });
	}

	const stats = (body as { stats?: unknown }).stats;
	const currentSettings = (body as { currentSettings?: unknown }).currentSettings;

	const userPayload = JSON.stringify({
		prompt,
		stats,
		currentSettings
	});

	try {
		// Note: avoid `response_format` here — several Groq models return 400 with json_object vs OpenAI.
		const res = await fetch(GROQ_CHAT_URL, {
			method: 'POST',
			headers: {
				Authorization: `Bearer ${apiKey}`,
				'Content-Type': 'application/json'
			},
			body: JSON.stringify({
				model,
				temperature: 0.25,
				max_completion_tokens: 512,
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
		return json({ settings });
	} catch (e) {
		console.error(e);
		return json({ error: 'AI assist failed' }, { status: 500 });
	}
};
