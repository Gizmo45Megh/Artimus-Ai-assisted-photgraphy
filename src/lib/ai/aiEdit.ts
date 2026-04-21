/** Fields the editor can consume; extra schema fields are ignored safely. */
export type AppliedAiEditSettings = {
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
};

const RANGES: Record<keyof AppliedAiEditSettings, [number, number]> = {
	exposure: [-200, 200],
	contrast: [-100, 100],
	highlights: [-100, 100],
	shadows: [-100, 100],
	whites: [-100, 100],
	blacks: [-100, 100],
	temperature: [-100, 100],
	tint: [-100, 100],
	saturation: [-100, 100],
	vibrance: [-100, 100],
	clarity: [-100, 100],
	dehaze: [-100, 100]
};

export function stripJsonFences(text: string): string {
	let s = text.trim();
	if (s.startsWith('```')) {
		s = s.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '');
	}
	return s.trim();
}

function clampToRange(key: keyof AppliedAiEditSettings, v: number): number {
	const [lo, hi] = RANGES[key];
	if (!Number.isFinite(v)) return 0;
	return Math.min(hi, Math.max(lo, v));
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
	return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/**
 * Parse model output into partial slider updates. Unknown keys and invalid types are dropped.
 */
export function parseAndClampAiEditResponse(raw: unknown): Partial<AppliedAiEditSettings> {
	if (!isPlainObject(raw)) return {};

	const keys = Object.keys(RANGES) as (keyof AppliedAiEditSettings)[];
	const out: Partial<AppliedAiEditSettings> = {};

	for (const key of keys) {
		const val = raw[key as string];
		if (typeof val === 'number') {
			out[key] = clampToRange(key, val);
		}
	}

	return out;
}

export function parseAiEditJsonString(text: string): Partial<AppliedAiEditSettings> {
	const cleaned = stripJsonFences(text);
	try {
		const parsed: unknown = JSON.parse(cleaned);
		return parseAndClampAiEditResponse(parsed);
	} catch {
		return {};
	}
}
