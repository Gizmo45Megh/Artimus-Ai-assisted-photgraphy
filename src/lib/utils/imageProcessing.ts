import type { PhotoEditorStore } from '../stores/photoEditor.svelte.js';
import { applyMaskLayers, renderMaskOverlay } from '$lib/masks/maskEngine.js';

export function applyFilters(store: PhotoEditorStore) {
	const ctx = store.ctx;
	const canvas = store.canvas;

	if (!ctx || !canvas) return;

	const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
	const data = imageData.data;

	// Apply all adjustments
	applyAllAdjustments(data, {
		exposure: store.exposure,
		brightness: store.brightness,
		contrast: store.contrast,
		highlights: store.highlights,
		shadows: store.shadows,
		whites: store.whites,
		blacks: store.blacks,
		saturation: store.saturation,
		vibrance: store.vibrance,
		clarity: store.clarity,
		dehaze: store.dehaze,
		temperature: store.temperature,
		tint: store.tint
	});

	// Apply preset filters
	if (store.activeFilter !== 'none') {
		applyPresetFilter(data, store.activeFilter);
	}

	// Apply noise reduction (luminance smoothing in dark areas)
	if (store.noiseReduction > 0) {
		applyNoiseReduction(data, canvas.width, canvas.height, store.noiseReduction);
	}

	ctx.putImageData(imageData, 0, 0);

	// Apply sharpening (high-pass, post putImageData to avoid feedback)
	if (store.sharpening > 0) {
		applySharpening(ctx, canvas, store.sharpening);
	}

	// Apply mask layers (no-op if no layers exist)
	if (store.maskLayers && store.maskLayers.length > 0) {
		applyMaskLayers(ctx, canvas, store.maskLayers);
	}

	// Render mask overlay preview (red tint) if enabled
	if (store.showMaskOverlay && store.maskLayers.length > 0) {
		const activeMask = store.maskLayers.find(
			(l) => l.id === (store as unknown as { activeLayerId?: string }).activeLayerId
		);
		if (activeMask) {
			renderMaskOverlay(ctx, canvas, activeMask.mask);
		}
	}
}

function applyAllAdjustments(
	data: Uint8ClampedArray,
	adjustments: {
		exposure: number;
		brightness: number;
		contrast: number;
		highlights: number;
		shadows: number;
		whites: number;
		blacks: number;
		saturation: number;
		vibrance: number;
		clarity: number;
		dehaze: number;
		temperature: number;
		tint: number;
	}
) {
	for (let i = 0; i < data.length; i += 4) {
		let r = data[i];
		let g = data[i + 1];
		let b = data[i + 2];

		r /= 255;
		g /= 255;
		b /= 255;

		// Exposure
		if (adjustments.exposure !== 0) {
			const f = Math.pow(2, adjustments.exposure / 100);
			r *= f;
			g *= f;
			b *= f;
		}

		// Highlights (affects bright areas with smooth rolloff)
		if (adjustments.highlights !== 0) {
			const L = 0.299 * r + 0.587 * g + 0.114 * b;
			if (L > 0.5) {
				const mask = (L - 0.5) * 2; // 0..1 as we go from mid to white
				const factor = 1 + (adjustments.highlights / 100) * mask;
				r *= factor;
				g *= factor;
				b *= factor;
			}
		}

		// Shadows (affects dark areas with smooth rolloff)
		if (adjustments.shadows !== 0) {
			const L = 0.299 * r + 0.587 * g + 0.114 * b;
			if (L < 0.5) {
				const mask = (0.5 - L) * 2; // 0..1 as we go from mid to black
				const factor = 1 + (adjustments.shadows / 100) * mask;
				r *= factor;
				g *= factor;
				b *= factor;
			}
		}

		// Whites (very bright areas)
		if (adjustments.whites !== 0) {
			const L = 0.299 * r + 0.587 * g + 0.114 * b;
			if (L > 0.8) {
				const mask = (L - 0.8) * 5;
				const factor = 1 + (adjustments.whites / 100) * mask;
				r *= factor;
				g *= factor;
				b *= factor;
			}
		}

		// Blacks (very dark areas)
		if (adjustments.blacks !== 0) {
			const L = 0.299 * r + 0.587 * g + 0.114 * b;
			if (L < 0.2) {
				const mask = (0.2 - L) * 5;
				const factor = 1 + (adjustments.blacks / 100) * mask;
				r *= factor;
				g *= factor;
				b *= factor;
			}
		}

		// Brightness
		if (adjustments.brightness !== 0) {
			const bf = adjustments.brightness / 100;
			r += bf;
			g += bf;
			b += bf;
		}

		// Contrast (S-curve style)
		if (adjustments.contrast !== 0) {
			const cf = 1 + adjustments.contrast / 100;
			r = (r - 0.5) * cf + 0.5;
			g = (g - 0.5) * cf + 0.5;
			b = (b - 0.5) * cf + 0.5;
		}

		// Saturation
		if (adjustments.saturation !== 0) {
			const L = 0.299 * r + 0.587 * g + 0.114 * b;
			const sf = 1 + adjustments.saturation / 100;
			r = L + (r - L) * sf;
			g = L + (g - L) * sf;
			b = L + (b - L) * sf;
		}

		// Vibrance (smart saturation that protects already-saturated & skin tones)
		if (adjustments.vibrance !== 0) {
			const mx = Math.max(r, g, b);
			const mn = Math.min(r, g, b);
			const sat = mx < 1e-6 ? 0 : (mx - mn) / mx;
			// Skin-tone hue protection: reduce vibrance strength for warm reds
			const hue =
				mx === r
					? ((g - b) / (mx - mn + 1e-6) + 6) % 6
					: mx === g
						? (b - r) / (mx - mn + 1e-6) + 2
						: (r - g) / (mx - mn + 1e-6) + 4;
			const isSkin = hue >= 0 && hue < 0.7 && sat > 0.1; // hue in red/orange range
			const protection = isSkin ? 0.5 : 1.0;
			const vf = 1 + (adjustments.vibrance / 100) * (1 - sat) * protection;
			const avg = (r + g + b) / 3;
			r = avg + (r - avg) * vf;
			g = avg + (g - avg) * vf;
			b = avg + (b - avg) * vf;
		}

		// Clarity (midtone contrast — unsharp-mask style)
		if (adjustments.clarity !== 0) {
			const L = 0.299 * r + 0.587 * g + 0.114 * b;
			if (L > 0.15 && L < 0.85) {
				const cf = 1 + (adjustments.clarity / 100) * 0.4;
				r = L + (r - L) * cf;
				g = L + (g - L) * cf;
				b = L + (b - L) * cf;
			}
		}

		// Dehaze (local contrast + saturation boost in hazy bright areas)
		if (adjustments.dehaze !== 0) {
			const df = 1 + adjustments.dehaze / 100;
			const L = 0.299 * r + 0.587 * g + 0.114 * b;
			r = L + (r - L) * df;
			g = L + (g - L) * df;
			b = L + (b - L) * df;
			// Also pull down the veil (reduce ambient light)
			const veil = (adjustments.dehaze / 100) * 0.15;
			r -= veil;
			g -= veil;
			b -= veil;
		}

		// White balance: temperature
		if (adjustments.temperature !== 0) {
			const k = adjustments.temperature / 100;
			r *= 1 + 0.12 * k;
			b *= 1 - 0.12 * k;
		}
		// Tint (magenta/green)
		if (adjustments.tint !== 0) {
			const k = adjustments.tint / 100;
			g *= 1 + 0.1 * k;
			r *= 1 - 0.05 * k;
			b *= 1 - 0.05 * k;
		}

		data[i] = Math.min(255, Math.max(0, r * 255));
		data[i + 1] = Math.min(255, Math.max(0, g * 255));
		data[i + 2] = Math.min(255, Math.max(0, b * 255));
	}
}

/**
 * Luminance-based noise reduction — box blur applied only to low-luminance regions.
 * Operates in-place on the pixel array.
 */
function applyNoiseReduction(
	data: Uint8ClampedArray,
	width: number,
	height: number,
	strength: number
): void {
	const radius = Math.max(1, Math.round(strength / 35)); // 1–2px radius
	const blendFactor = strength / 100; // 0–1
	const original = new Uint8ClampedArray(data);

	const rowBytes = width * 4;

	for (let y = radius; y < height - radius; y++) {
		for (let x = radius; x < width - radius; x++) {
			const ci = y * rowBytes + x * 4;
			const r0 = original[ci],
				g0 = original[ci + 1],
				b0 = original[ci + 2];
			const L = (r0 * 299 + g0 * 587 + b0 * 114) / 1000 / 255;

			// Only apply NR to shadowy regions (luminance-driven mask)
			const nrMask = L < 0.5 ? 1 - L * 2 : 0;
			if (nrMask < 0.05) continue;

			// Box blur
			let rSum = 0,
				gSum = 0,
				bSum = 0,
				n2 = 0;
			for (let dy = -radius; dy <= radius; dy++) {
				for (let dx = -radius; dx <= radius; dx++) {
					const ni = (y + dy) * rowBytes + (x + dx) * 4;
					rSum += original[ni];
					gSum += original[ni + 1];
					bSum += original[ni + 2];
					n2++;
				}
			}
			const blend = blendFactor * nrMask;
			data[ci] = Math.round(r0 + (rSum / n2 - r0) * blend);
			data[ci + 1] = Math.round(g0 + (gSum / n2 - g0) * blend);
			data[ci + 2] = Math.round(b0 + (bSum / n2 - b0) * blend);
		}
	}
}

/**
 * High-pass luminance sharpening (unsharp mask).
 * Applied after putImageData to avoid blurring with NR.
 */
function applySharpening(
	ctx: CanvasRenderingContext2D,
	canvas: HTMLCanvasElement,
	strength: number
): void {
	const amount = strength / 100; // 0–1
	const radius = 1;
	const { width, height } = canvas;

	const orig = ctx.getImageData(0, 0, width, height);
	const d = orig.data;

	// Create a blurred version
	const blurred = ctx.createImageData(width, height);
	const bd = blurred.data;

	const rowBytes = width * 4;
	const blurRadius = radius;

	// Simple box blur for the "low-pass" component
	for (let y = blurRadius; y < height - blurRadius; y++) {
		for (let x = blurRadius; x < width - blurRadius; x++) {
			const ci = y * rowBytes + x * 4;
			let rS = 0,
				gS = 0,
				bS = 0,
				n = 0;
			for (let dy = -blurRadius; dy <= blurRadius; dy++) {
				for (let dx = -blurRadius; dx <= blurRadius; dx++) {
					const ni = (y + dy) * rowBytes + (x + dx) * 4;
					rS += d[ni];
					gS += d[ni + 1];
					bS += d[ni + 2];
					n++;
				}
			}
			bd[ci] = rS / n;
			bd[ci + 1] = gS / n;
			bd[ci + 2] = bS / n;
			bd[ci + 3] = 255;
		}
	}

	// Unsharp mask: output = original + amount * (original - blurred)
	const out = ctx.createImageData(width, height);
	const od = out.data;
	for (let i = 0; i < d.length; i += 4) {
		od[i] = Math.min(255, Math.max(0, d[i] + amount * (d[i] - bd[i])));
		od[i + 1] = Math.min(255, Math.max(0, d[i + 1] + amount * (d[i + 1] - bd[i + 1])));
		od[i + 2] = Math.min(255, Math.max(0, d[i + 2] + amount * (d[i + 2] - bd[i + 2])));
		od[i + 3] = d[i + 3];
	}
	ctx.putImageData(out, 0, 0);
}

export function applyPresetFilter(
	data: Uint8ClampedArray,
	filter:
		| 'grayscale'
		| 'sepia'
		| 'invert'
		| 'vintage'
		| 'cool'
		| 'warm'
		| 'dramatic'
		| 'soft'
		| 'vivid'
		| 'noir'
		| 'sunset'
		| 'arctic'
		| 'emerald'
		| 'rose'
		| 'cyberpunk'
) {
	for (let i = 0; i < data.length; i += 4) {
		let r = data[i];
		let g = data[i + 1];
		let b = data[i + 2];

		switch (filter) {
			case 'grayscale': {
				const gray = 0.299 * r + 0.587 * g + 0.114 * b;
				data[i] = data[i + 1] = data[i + 2] = gray;
				break;
			}
			case 'sepia': {
				data[i] = Math.min(255, r * 0.393 + g * 0.769 + b * 0.189);
				data[i + 1] = Math.min(255, r * 0.349 + g * 0.686 + b * 0.168);
				data[i + 2] = Math.min(255, r * 0.272 + g * 0.534 + b * 0.131);
				break;
			}
			case 'invert':
				data[i] = 255 - r;
				data[i + 1] = 255 - g;
				data[i + 2] = 255 - b;
				break;
			case 'vintage': {
				const sr = Math.min(255, r * 0.393 + g * 0.769 + b * 0.189);
				const sg = Math.min(255, r * 0.349 + g * 0.686 + b * 0.168);
				const sb = Math.min(255, r * 0.272 + g * 0.534 + b * 0.131);
				data[i] = Math.min(255, sr * 1.1);
				data[i + 1] = Math.min(255, sg * 0.9);
				data[i + 2] = Math.min(255, sb * 0.7);
				break;
			}
			case 'cool':
				data[i] = Math.min(255, r * 0.8);
				data[i + 1] = Math.min(255, g * 1.1);
				data[i + 2] = Math.min(255, b * 1.3);
				break;
			case 'warm':
				data[i] = Math.min(255, r * 1.3);
				data[i + 1] = Math.min(255, g * 1.1);
				data[i + 2] = Math.min(255, b * 0.8);
				break;
			case 'dramatic': {
				const gray = 0.299 * r + 0.587 * g + 0.114 * b;
				r = gray + (r - gray) * 0.8;
				g = gray + (g - gray) * 0.8;
				b = gray + (b - gray) * 0.8;
				r = Math.min(255, Math.max(0, (r - 128) * 1.5 + 128));
				g = Math.min(255, Math.max(0, (g - 128) * 1.5 + 128));
				b = Math.min(255, Math.max(0, (b - 128) * 1.5 + 128));
				data[i] = r;
				data[i + 1] = g;
				data[i + 2] = b;
				break;
			}
			case 'soft':
				data[i] = Math.min(255, r * 0.9 + 30);
				data[i + 1] = Math.min(255, g * 0.9 + 25);
				data[i + 2] = Math.min(255, b * 0.95 + 35);
				break;
			case 'vivid': {
				const gray = 0.299 * r + 0.587 * g + 0.114 * b;
				data[i] = Math.min(255, gray + (r - gray) * 1.4);
				data[i + 1] = Math.min(255, gray + (g - gray) * 1.4);
				data[i + 2] = Math.min(255, gray + (b - gray) * 1.4);
				break;
			}
			case 'noir': {
				const gray = 0.299 * r + 0.587 * g + 0.114 * b;
				const e = Math.min(255, Math.max(0, (gray - 128) * 1.8 + 128));
				data[i] = data[i + 1] = data[i + 2] = e;
				break;
			}
			case 'sunset':
				data[i] = Math.min(255, r * 1.4);
				data[i + 1] = Math.min(255, g * 1.2);
				data[i + 2] = Math.min(255, b * 0.6);
				break;
			case 'arctic':
				data[i] = Math.min(255, r * 0.9 + 20);
				data[i + 1] = Math.min(255, g + 15);
				data[i + 2] = Math.min(255, b * 1.2 + 10);
				break;
			case 'emerald':
				data[i] = Math.min(255, r * 0.7);
				data[i + 1] = Math.min(255, g * 1.3);
				data[i + 2] = Math.min(255, b * 0.9);
				break;
			case 'rose':
				data[i] = Math.min(255, r * 1.2);
				data[i + 1] = Math.min(255, g * 0.9);
				data[i + 2] = Math.min(255, b * 1.1);
				break;
			case 'cyberpunk': {
				const gray = 0.299 * r + 0.587 * g + 0.114 * b;
				if (gray < 128) {
					data[i] = Math.min(255, r * 1.3);
					data[i + 1] = Math.min(255, g * 0.8);
					data[i + 2] = Math.min(255, b * 1.5);
				} else {
					data[i] = Math.min(255, r * 0.8);
					data[i + 1] = Math.min(255, g * 1.2);
					data[i + 2] = Math.min(255, b * 1.4);
				}
				break;
			}
		}
	}
}

// @ts-expect-error
import dcraw from 'dcraw';

export async function loadImage(file: File): Promise<HTMLImageElement> {
	if (file.name.match(/\.(cr2|nef|arw|dng|orf)$/i)) {
		try {
			const arrayBuffer = await file.arrayBuffer();
			const buffer = new Uint8Array(arrayBuffer);
			// Process RAW file to extract thumbnail (fast) using dcraw.js
			const jpegData = dcraw(buffer, { extractThumbnail: true });
			if (jpegData) {
				const blob = new Blob([jpegData], { type: 'image/jpeg' });
				return new Promise((resolve, reject) => {
					const image = new Image();
					image.onload = () => resolve(image);
					image.onerror = reject;
					image.src = URL.createObjectURL(blob);
				});
			} else {
				throw new Error('Failed to extract RAW preview');
			}
		} catch (err) {
			console.error('RAW decode error:', err);
			// Fallback to normal loading if extraction fails
		}
	}

	return new Promise((resolve, reject) => {
		const reader = new FileReader();
		reader.onload = (e) => {
			const image = new Image();
			image.onload = () => resolve(image);
			image.onerror = reject;
			image.src = e.target?.result as string;
		};
		reader.onerror = reject;
		reader.readAsDataURL(file);
	});
}
