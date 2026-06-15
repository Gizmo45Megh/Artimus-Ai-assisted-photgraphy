/**
 * Deep image analysis engine — computes rich scene-aware metrics
 * from the canvas pixel data, without sending raw pixels anywhere.
 */

export type SceneType = 'portrait' | 'landscape' | 'nightlife' | 'product' | 'abstract';

export type ImageAnalysis = {
	/** Overall luminance (0-1) */
	lumaMean: number;
	/** Standard deviation of luminance — low = flat, high = contrasty */
	lumaStdDev: number;
	/** Perceived dynamic range: p95 luma - p5 luma */
	dynamicRange: number;
	/** Fraction of pixels with blown highlights (luma > 0.97) */
	highlightClipPct: number;
	/** Fraction of pixels with crushed shadows (luma < 0.03) */
	shadowClipPct: number;
	/** 8-zone luminance distribution [deepShadow, shadow, lowMid, mid, highMid, highlight, white, clipped] */
	lumaZones: number[];
	/** Per-channel means 0-1 */
	rgbMean: { r: number; g: number; b: number };
	/** Per-channel deviation from neutral grey (0 = neutral, + means channel is dominant) */
	colorCast: { r: number; g: number; b: number };
	/** Circular mean hue of saturated pixels (0-360) */
	dominantHue: number;
	/** Mean HSV saturation of all pixels */
	saturationMean: number;
	/** Fraction of pixels in warm reddish skin-tone HSL range */
	skinToneRatio: number;
	/** Noise estimate: variance in dark pixel deltas (0-1) */
	noiseScore: number;
	/** Sharpness estimate: Laplacian variance of center crop (0-1) */
	sharpnessScore: number;
	/** Haze score: ratio of low-saturation bright pixels (0-1) */
	hazeScore: number;
	/** Heuristic scene classification */
	sceneType: SceneType;
	width: number;
	height: number;
	aspectRatio: number;
};

/** Convert RGB (0-1) to HSL — returns [h(0-360), s(0-1), l(0-1)] */
function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
	const max = Math.max(r, g, b);
	const min = Math.min(r, g, b);
	const l = (max + min) / 2;
	if (max === min) return [0, 0, l];
	const d = max - min;
	const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
	let h = 0;
	if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
	else if (max === g) h = ((b - r) / d + 2) / 6;
	else h = ((r - g) / d + 4) / 6;
	return [h * 360, s, l];
}

/** Estimate Laplacian variance of a downsampled center-crop (proxy for sharpness) */
function estimateSharpness(data: Uint8ClampedArray, w: number, h: number): number {
	// Use a center 1/3 crop
	const x0 = Math.floor(w / 3);
	const x1 = Math.floor((2 * w) / 3);
	const y0 = Math.floor(h / 3);
	const y1 = Math.floor((2 * h) / 3);
	const stride = 4;
	const rowBytes = w * stride;

	let sum = 0;
	let sumSq = 0;
	let n = 0;

	// Laplacian: center - mean(neighbors)
	for (let y = y0 + 1; y < y1 - 1; y += 3) {
		for (let x = x0 + 1; x < x1 - 1; x += 3) {
			const i = y * rowBytes + x * stride;
			// luma of center
			const c = (data[i] * 299 + data[i + 1] * 587 + data[i + 2] * 114) / 1000;
			const t =
				(data[(y - 1) * rowBytes + x * stride] * 299 +
					data[(y - 1) * rowBytes + x * stride + 1] * 587 +
					data[(y - 1) * rowBytes + x * stride + 2] * 114) /
				1000;
			const bt =
				(data[(y + 1) * rowBytes + x * stride] * 299 +
					data[(y + 1) * rowBytes + x * stride + 1] * 587 +
					data[(y + 1) * rowBytes + x * stride + 2] * 114) /
				1000;
			const lt =
				(data[y * rowBytes + (x - 1) * stride] * 299 +
					data[y * rowBytes + (x - 1) * stride + 1] * 587 +
					data[y * rowBytes + (x - 1) * stride + 2] * 114) /
				1000;
			const rt =
				(data[y * rowBytes + (x + 1) * stride] * 299 +
					data[y * rowBytes + (x + 1) * stride + 1] * 587 +
					data[y * rowBytes + (x + 1) * stride + 2] * 114) /
				1000;
			const lap = c - (t + bt + lt + rt) / 4;
			sum += lap;
			sumSq += lap * lap;
			n++;
		}
	}
	if (n === 0) return 0.5;
	const variance = sumSq / n - (sum / n) ** 2;
	// Typical sharp image: variance > 800, blurry: < 200 (in 0-255 scaled)
	return Math.min(1, variance / 600);
}

/**
 * Compute full image analysis from canvas pixel data.
 * Automatically samples for performance — runs in < 50ms on typical photos.
 */
export function analyzeImage(
	ctx: CanvasRenderingContext2D,
	canvas: HTMLCanvasElement
): ImageAnalysis | null {
	if (!ctx || !canvas || canvas.width < 1 || canvas.height < 1) return null;

	const { width, height } = canvas;
	const imageData = ctx.getImageData(0, 0, width, height);
	const d = imageData.data;

	// Adapt stride based on image size for consistent performance
	const totalPixels = width * height;
	const sampleStride = Math.max(3, Math.round(Math.sqrt(totalPixels / 5000)));

	// Accumulation variables
	let n = 0;
	let rSum = 0,
		gSum = 0,
		bSum = 0;
	let lumaSum = 0,
		lumaSqSum = 0;
	let satSum = 0;
	let skinCount = 0;
	let hiClip = 0,
		shClip = 0;
	let hazeCount = 0;
	let darkVarianceSum = 0,
		darkN = 0;

	const lumaZones = new Array(8).fill(0) as number[];
	const lumaValues: number[] = [];

	// Hue accumulation for circular mean
	let sinHueSum = 0,
		cosHueSum = 0,
		hueN = 0;

	for (let y = 0; y < height; y += sampleStride) {
		for (let x = 0; x < width; x += sampleStride) {
			const i = (y * width + x) * 4;
			const r = d[i] / 255;
			const g = d[i + 1] / 255;
			const b = d[i + 2] / 255;

			const L = 0.299 * r + 0.587 * g + 0.114 * b;
			const mx = Math.max(r, g, b);
			const mn = Math.min(r, g, b);
			const sat = mx < 1e-6 ? 0 : (mx - mn) / mx;

			rSum += r;
			gSum += g;
			bSum += b;
			lumaSum += L;
			lumaSqSum += L * L;
			satSum += sat;
			lumaValues.push(L);

			if (L >= 0.97) hiClip++;
			if (L <= 0.03) shClip++;

			// 8-zone histogram
			const zone = Math.min(7, Math.floor(L * 8));
			lumaZones[zone]++;

			// Haze: bright + desaturated pixels
			if (L > 0.6 && sat < 0.15) hazeCount++;

			// Skin-tone detection: hue 10–40°, sat 20–80%, lightness 30–75%
			const [h, s, l] = rgbToHsl(r, g, b);
			if (h >= 5 && h <= 45 && s >= 0.2 && s <= 0.85 && l >= 0.25 && l <= 0.78) {
				skinCount++;
			}

			// Dominant hue from saturated pixels only
			if (sat > 0.2) {
				const hRad = (h * Math.PI) / 180;
				sinHueSum += Math.sin(hRad);
				cosHueSum += Math.cos(hRad);
				hueN++;
			}

			// Dark-region noise estimation (compare adjacent dark pixels)
			if (L < 0.3 && x + sampleStride < width) {
				const j = (y * width + x + sampleStride) * 4;
				const r2 = d[j] / 255,
					g2 = d[j + 1] / 255,
					b2 = d[j + 2] / 255;
				const L2 = 0.299 * r2 + 0.587 * g2 + 0.114 * b2;
				const diff = Math.abs(L - L2);
				darkVarianceSum += diff * diff;
				darkN++;
			}

			n++;
		}
	}

	if (n === 0) return null;

	const invN = 1 / n;
	const lumaMean = lumaSum * invN;
	const lumaVariance = lumaSqSum * invN - lumaMean * lumaMean;
	const lumaStdDev = Math.sqrt(Math.max(0, lumaVariance));

	// Percentile for dynamic range
	lumaValues.sort((a, b) => a - b);
	const p5 = lumaValues[Math.floor(lumaValues.length * 0.05)] ?? 0;
	const p95 = lumaValues[Math.floor(lumaValues.length * 0.95)] ?? 1;
	const dynamicRange = p95 - p5;

	const rgbMean = { r: rSum * invN, g: gSum * invN, b: bSum * invN };
	const grey = (rgbMean.r + rgbMean.g + rgbMean.b) / 3;
	const colorCast = {
		r: rgbMean.r - grey,
		g: rgbMean.g - grey,
		b: rgbMean.b - grey
	};

	// Circular mean hue
	const dominantHue =
		hueN > 0 ? ((Math.atan2(sinHueSum / hueN, cosHueSum / hueN) * 180) / Math.PI + 360) % 360 : 0;

	// Noise from dark-region variance (scale to 0-1)
	const noiseScore = darkN > 0 ? Math.min(1, (darkVarianceSum / darkN) * 200) : 0;

	// Sharpness
	const sharpnessScore = estimateSharpness(d, width, height);

	// Haze
	const hazeScore = Math.min(1, hazeCount / n / 0.4);

	// Skin tone ratio
	const skinToneRatio = skinCount / n;

	// Normalize zones
	const lumaZonesNorm = lumaZones.map((v) => v * invN);

	// Scene type heuristic
	let sceneType: SceneType;
	if (lumaMean < 0.3 && lumaStdDev > 0.12) {
		sceneType = 'nightlife';
	} else if (skinToneRatio > 0.12) {
		sceneType = 'portrait';
	} else if (dominantHue >= 80 && dominantHue <= 180 && satSum * invN > 0.2) {
		sceneType = 'landscape';
	} else if (lumaStdDev < 0.1 && satSum * invN < 0.2) {
		sceneType = 'product';
	} else {
		sceneType = 'abstract';
	}

	return {
		lumaMean,
		lumaStdDev,
		dynamicRange,
		highlightClipPct: hiClip * invN,
		shadowClipPct: shClip * invN,
		lumaZones: lumaZonesNorm,
		rgbMean,
		colorCast,
		dominantHue,
		saturationMean: satSum * invN,
		skinToneRatio,
		noiseScore,
		sharpnessScore,
		hazeScore,
		sceneType,
		width,
		height,
		aspectRatio: width / height
	};
}
