import type { PhotoEditorStore } from '$lib/stores/photoEditor.svelte.js';

/** Lightweight numeric summary of the current canvas for AI assist (no raw pixels). */
export type ImageStatsSnapshot = {
	width: number;
	height: number;
	sampleStride: number;
	rgbMean: { r: number; g: number; b: number };
	lumaMean: number;
	lumaHistogram16: number[];
	highlightClipPct: number;
	shadowClipPct: number;
	saturationMean: number;
};

function clamp01(n: number): number {
	return Math.min(1, Math.max(0, n));
}

/**
 * Downsampled read of current canvas pixels. Call after the canvas reflects the image you want analyzed.
 */
export function collectImageStats(
	store: PhotoEditorStore,
	sampleStride = 6
): ImageStatsSnapshot | null {
	const ctx = store.ctx;
	const canvas = store.canvas;
	if (!ctx || !canvas || canvas.width < 1 || canvas.height < 1) return null;

	const { width, height } = canvas;
	const imageData = ctx.getImageData(0, 0, width, height);
	const d = imageData.data;

	let n = 0;
	let rs = 0,
		gs = 0,
		bs = 0;
	let lumaSum = 0;
	let satSum = 0;
	let hiClip = 0;
	let shClip = 0;
	const hist = new Array(16).fill(0) as number[];

	for (let y = 0; y < height; y += sampleStride) {
		const row = y * width * 4;
		for (let x = 0; x < width; x += sampleStride) {
			const i = row + x * 4;
			const r = d[i] / 255;
			const g = d[i + 1] / 255;
			const b = d[i + 2] / 255;
			const L = 0.299 * r + 0.587 * g + 0.114 * b;
			const mx = Math.max(r, g, b);
			const mn = Math.min(r, g, b);
			const sat = mx < 1e-6 ? 0 : (mx - mn) / mx;

			rs += r;
			gs += g;
			bs += b;
			lumaSum += L;
			satSum += sat;
			if (L >= 250 / 255) hiClip++;
			if (L <= 5 / 255) shClip++;
			const bin = Math.min(15, Math.floor(L * 16));
			hist[bin]++;
			n++;
		}
	}

	if (n === 0) return null;

	const histNorm = hist.map((v) => v / n);
	const invN = 1 / n;

	return {
		width,
		height,
		sampleStride,
		rgbMean: { r: rs * invN, g: gs * invN, b: bs * invN },
		lumaMean: lumaSum * invN,
		lumaHistogram16: histNorm,
		highlightClipPct: clamp01(hiClip * invN),
		shadowClipPct: clamp01(shClip * invN),
		saturationMean: satSum * invN
	};
}
