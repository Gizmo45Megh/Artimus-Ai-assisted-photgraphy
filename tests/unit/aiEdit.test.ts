import { describe, it, expect } from 'vitest';
import {
	parseAndClampAiEditResponse,
	parseAiEditJsonString,
	stripJsonFences
} from '$lib/ai/aiEdit';

describe('AI edit JSON helpers', () => {
	it('strips markdown fences', () => {
		expect(stripJsonFences('```json\n{"exposure": 5}\n```')).toBe('{"exposure": 5}');
	});

	it('parses and clamps numeric fields', () => {
		const out = parseAndClampAiEditResponse({
			exposure: 999,
			contrast: -30,
			grain: 50,
			colorGrade: { shadows: '#000' }
		});
		expect(out.exposure).toBe(200);
		expect(out.contrast).toBe(-30);
		expect('grain' in out).toBe(false);
	});

	it('returns empty for invalid JSON string', () => {
		expect(parseAiEditJsonString('not json')).toEqual({});
	});

	it('parses valid JSON string', () => {
		const out = parseAiEditJsonString('{"highlights": -12, "saturation": "x"}');
		expect(out.highlights).toBe(-12);
		expect(out.saturation).toBeUndefined();
	});
});
