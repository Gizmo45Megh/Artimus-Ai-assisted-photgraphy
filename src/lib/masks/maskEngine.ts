/**
 * Mask rendering engine.
 *
 * Generates per-pixel alpha buffers from mask definitions and blends
 * per-layer adjustments on top of the global edit result.
 *
 * This module does NOT import any Svelte or store code — it is pure
 * image-processing logic that can be called from any context.
 */

import type { MaskDefinition, MaskLayer, LayerAdjustments } from './maskTypes.js';
import { hasActiveAdjustments } from './maskTypes.js';

// ─── Alpha buffer generation ─────────────────────────────────────────────────

/**
 * Rasterize a mask definition into a Float32Array alpha buffer.
 * Each value is 0.0 (unmasked) to 1.0 (fully masked).
 */
export function generateMaskAlpha(
	mask: MaskDefinition,
	width: number,
	height: number
): Float32Array {
	const buf = new Float32Array(width * height);

	if (!mask.visible) return buf;

	switch (mask.type) {
		case 'brush':
			rasterizeBrush(buf, mask, width, height);
			break;
		case 'gradient':
			rasterizeGradient(buf, mask, width, height);
			break;
		case 'linear':
			rasterizeLinear(buf, mask, width, height);
			break;
	}

	// Apply overall opacity
	if (mask.opacity < 1.0) {
		for (let i = 0; i < buf.length; i++) {
			buf[i] *= mask.opacity;
		}
	}

	return buf;
}

function rasterizeBrush(
	buf: Float32Array,
	mask: MaskDefinition,
	width: number,
	height: number
): void {
	const diag = Math.sqrt(width * width + height * height);

	for (const stroke of mask.brushStrokes) {
		const rPx = stroke.radius * diag;
		const featherPx = Math.max(1, stroke.feather * rPx);

		for (const pt of stroke.points) {
			const cx = pt.x * width;
			const cy = pt.y * height;

			const x0 = Math.max(0, Math.floor(cx - rPx));
			const x1 = Math.min(width - 1, Math.ceil(cx + rPx));
			const y0 = Math.max(0, Math.floor(cy - rPx));
			const y1 = Math.min(height - 1, Math.ceil(cy + rPx));

			for (let y = y0; y <= y1; y++) {
				for (let x = x0; x <= x1; x++) {
					const dx = x - cx;
					const dy = y - cy;
					const dist = Math.sqrt(dx * dx + dy * dy);

					if (dist > rPx) continue;

					// Smooth feathered edge
					const inner = rPx - featherPx;
					const alpha = dist <= inner ? 1.0 : 1.0 - (dist - inner) / featherPx;

					const idx = y * width + x;
					if (stroke.erase) {
						buf[idx] = Math.max(0, buf[idx] - alpha);
					} else {
						buf[idx] = Math.min(1, Math.max(buf[idx], alpha));
					}
				}
			}
		}
	}
}

function rasterizeGradient(
	buf: Float32Array,
	mask: MaskDefinition,
	width: number,
	height: number
): void {
	const diag = Math.sqrt(width * width + height * height);
	const cx = mask.gradientCenter.x * width;
	const cy = mask.gradientCenter.y * height;
	const radius = mask.gradientRadius * diag;

	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			const dx = x - cx;
			const dy = y - cy;
			const dist = Math.sqrt(dx * dx + dy * dy);

			let alpha = 1.0 - Math.min(1, dist / Math.max(1, radius));
			if (mask.gradientInvert) alpha = 1.0 - alpha;

			buf[y * width + x] = alpha;
		}
	}
}

function rasterizeLinear(
	buf: Float32Array,
	mask: MaskDefinition,
	width: number,
	height: number
): void {
	const sx = mask.linearStart.x * width;
	const sy = mask.linearStart.y * height;
	const ex = mask.linearEnd.x * width;
	const ey = mask.linearEnd.y * height;

	const dx = ex - sx;
	const dy = ey - sy;
	const len = Math.sqrt(dx * dx + dy * dy);
	if (len < 1) {
		// Degenerate line — fill entirely
		buf.fill(1.0);
		return;
	}

	const nx = dx / len;
	const ny = dy / len;
	const featherPx = mask.linearFeather * len;

	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			// Project point onto the start→end vector
			const px = x - sx;
			const py = y - sy;
			const proj = px * nx + py * ny;

			let alpha: number;
			if (featherPx < 1) {
				alpha = proj >= 0 && proj <= len ? 1.0 : 0.0;
			} else {
				// Feathered: ramp from 0 at start to 1 at end, with feather zone
				const halfFeather = featherPx / 2;
				const midPoint = len / 2;
				const d = proj - midPoint;
				alpha = 0.5 + d / (len + 1e-6);
				alpha = Math.max(0, Math.min(1, alpha));
			}

			if (mask.linearInvert) alpha = 1.0 - alpha;
			buf[y * width + x] = alpha;
		}
	}
}

// ─── Per-pixel adjustment application ────────────────────────────────────────

/**
 * Apply a set of adjustments to a single pixel (r, g, b in 0–1 range).
 * Returns the modified [r, g, b].
 *
 * This is a standalone version of the logic in imageProcessing.ts,
 * extracted so mask layers can apply adjustments independently.
 */
function applyAdjustmentsToPixel(
	r: number,
	g: number,
	b: number,
	adj: LayerAdjustments
): [number, number, number] {
	// Exposure
	if (adj.exposure !== 0) {
		const f = Math.pow(2, adj.exposure / 100);
		r *= f;
		g *= f;
		b *= f;
	}

	// Highlights
	if (adj.highlights !== 0) {
		const L = 0.299 * r + 0.587 * g + 0.114 * b;
		if (L > 0.5) {
			const mask = (L - 0.5) * 2;
			const factor = 1 + (adj.highlights / 100) * mask;
			r *= factor;
			g *= factor;
			b *= factor;
		}
	}

	// Shadows
	if (adj.shadows !== 0) {
		const L = 0.299 * r + 0.587 * g + 0.114 * b;
		if (L < 0.5) {
			const mask = (0.5 - L) * 2;
			const factor = 1 + (adj.shadows / 100) * mask;
			r *= factor;
			g *= factor;
			b *= factor;
		}
	}

	// Whites
	if (adj.whites !== 0) {
		const L = 0.299 * r + 0.587 * g + 0.114 * b;
		if (L > 0.8) {
			const mask = (L - 0.8) * 5;
			const factor = 1 + (adj.whites / 100) * mask;
			r *= factor;
			g *= factor;
			b *= factor;
		}
	}

	// Blacks
	if (adj.blacks !== 0) {
		const L = 0.299 * r + 0.587 * g + 0.114 * b;
		if (L < 0.2) {
			const mask = (0.2 - L) * 5;
			const factor = 1 + (adj.blacks / 100) * mask;
			r *= factor;
			g *= factor;
			b *= factor;
		}
	}

	// Contrast
	if (adj.contrast !== 0) {
		const cf = 1 + adj.contrast / 100;
		r = (r - 0.5) * cf + 0.5;
		g = (g - 0.5) * cf + 0.5;
		b = (b - 0.5) * cf + 0.5;
	}

	// Saturation
	if (adj.saturation !== 0) {
		const L = 0.299 * r + 0.587 * g + 0.114 * b;
		const sf = 1 + adj.saturation / 100;
		r = L + (r - L) * sf;
		g = L + (g - L) * sf;
		b = L + (b - L) * sf;
	}

	// Vibrance
	if (adj.vibrance !== 0) {
		const mx = Math.max(r, g, b);
		const mn = Math.min(r, g, b);
		const sat = mx < 1e-6 ? 0 : (mx - mn) / mx;
		const hue =
			mx === r
				? ((g - b) / (mx - mn + 1e-6) + 6) % 6
				: mx === g
					? (b - r) / (mx - mn + 1e-6) + 2
					: (r - g) / (mx - mn + 1e-6) + 4;
		const isSkin = hue >= 0 && hue < 0.7 && sat > 0.1;
		const protection = isSkin ? 0.5 : 1.0;
		const vf = 1 + (adj.vibrance / 100) * (1 - sat) * protection;
		const avg = (r + g + b) / 3;
		r = avg + (r - avg) * vf;
		g = avg + (g - avg) * vf;
		b = avg + (b - avg) * vf;
	}

	// Clarity
	if (adj.clarity !== 0) {
		const L = 0.299 * r + 0.587 * g + 0.114 * b;
		if (L > 0.15 && L < 0.85) {
			const cf = 1 + (adj.clarity / 100) * 0.4;
			r = L + (r - L) * cf;
			g = L + (g - L) * cf;
			b = L + (b - L) * cf;
		}
	}

	// Dehaze
	if (adj.dehaze !== 0) {
		const df = 1 + adj.dehaze / 100;
		const L = 0.299 * r + 0.587 * g + 0.114 * b;
		r = L + (r - L) * df;
		g = L + (g - L) * df;
		b = L + (b - L) * df;
		const veil = (adj.dehaze / 100) * 0.15;
		r -= veil;
		g -= veil;
		b -= veil;
	}

	// Temperature
	if (adj.temperature !== 0) {
		const k = adj.temperature / 100;
		r *= 1 + 0.12 * k;
		b *= 1 - 0.12 * k;
	}

	// Tint
	if (adj.tint !== 0) {
		const k = adj.tint / 100;
		g *= 1 + 0.1 * k;
		r *= 1 - 0.05 * k;
		b *= 1 - 0.05 * k;
	}

	return [Math.min(1, Math.max(0, r)), Math.min(1, Math.max(0, g)), Math.min(1, Math.max(0, b))];
}

// ─── Layer blending ──────────────────────────────────────────────────────────

/**
 * Apply all mask layers on top of the current canvas content.
 * Called after global filters have been applied.
 *
 * For each active layer:
 *   1. Generate the mask alpha buffer
 *   2. For each pixel where alpha > 0:
 *      a. Take the current global pixel
 *      b. Apply this layer's adjustments to it
 *      c. Blend: output = lerp(globalPixel, adjustedPixel, alpha)
 */
export function applyMaskLayers(
	ctx: CanvasRenderingContext2D,
	canvas: HTMLCanvasElement,
	layers: MaskLayer[]
): void {
	const { width, height } = canvas;
	const imageData = ctx.getImageData(0, 0, width, height);
	const data = imageData.data;

	for (const layer of layers) {
		if (layer.locked) continue;
		if (!layer.mask.visible) continue;
		if (!hasActiveAdjustments(layer.adjustments)) continue;

		const alpha = generateMaskAlpha(layer.mask, width, height);

		for (let y = 0; y < height; y++) {
			for (let x = 0; x < width; x++) {
				const ai = y * width + x;
				const a = alpha[ai];
				if (a < 0.005) continue; // skip transparent pixels

				const pi = (y * width + x) * 4;

				// Current pixel in 0–1 range
				const r0 = data[pi] / 255;
				const g0 = data[pi + 1] / 255;
				const b0 = data[pi + 2] / 255;

				// Apply this layer's adjustments
				const [r1, g1, b1] = applyAdjustmentsToPixel(r0, g0, b0, layer.adjustments);

				// Blend with alpha
				data[pi] = Math.round((r0 * (1 - a) + r1 * a) * 255);
				data[pi + 1] = Math.round((g0 * (1 - a) + g1 * a) * 255);
				data[pi + 2] = Math.round((b0 * (1 - a) + b1 * a) * 255);
			}
		}
	}

	ctx.putImageData(imageData, 0, 0);
}

/**
 * Render a red overlay showing the active mask on top of the canvas.
 * Used for previewing mask coverage.
 */
export function renderMaskOverlay(
	ctx: CanvasRenderingContext2D,
	canvas: HTMLCanvasElement,
	mask: MaskDefinition
): void {
	const { width, height } = canvas;
	const alpha = generateMaskAlpha(mask, width, height);
	const imageData = ctx.getImageData(0, 0, width, height);
	const data = imageData.data;

	for (let i = 0; i < alpha.length; i++) {
		const a = alpha[i] * 0.4; // 40% max tint
		if (a < 0.01) continue;
		const pi = i * 4;
		// Tint red
		data[pi] = Math.min(255, Math.round(data[pi] * (1 - a) + 255 * a));
		data[pi + 1] = Math.round(data[pi + 1] * (1 - a));
		data[pi + 2] = Math.round(data[pi + 2] * (1 - a));
	}

	ctx.putImageData(imageData, 0, 0);
}
