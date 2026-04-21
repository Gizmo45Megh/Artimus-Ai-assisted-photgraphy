<script lang="ts">
	import type { PhotoEditorStore } from '$lib/stores/photoEditor.svelte.js';

	type Props = { store: PhotoEditorStore };
	let { store }: Props = $props();

	// Build per-channel histograms from canvas data
	function buildHistograms(store: PhotoEditorStore) {
		const ctx = store.ctx;
		const canvas = store.canvas;
		if (!ctx || !canvas) return null;

		const { width, height } = canvas;
		const stride = Math.max(2, Math.round(Math.sqrt((width * height) / 8000)));
		const imageData = ctx.getImageData(0, 0, width, height);
		const d = imageData.data;

		const bins = 64;
		const r = new Float32Array(bins);
		const g = new Float32Array(bins);
		const b = new Float32Array(bins);
		const luma = new Float32Array(bins);
		let n = 0;

		for (let y = 0; y < height; y += stride) {
			for (let x = 0; x < width; x += stride) {
				const i = (y * width + x) * 4;
				const rv = d[i] / 255;
				const gv = d[i + 1] / 255;
				const bv = d[i + 2] / 255;
				const lv = 0.299 * rv + 0.587 * gv + 0.114 * bv;

				const rb = Math.min(bins - 1, Math.floor(rv * bins));
				const gb = Math.min(bins - 1, Math.floor(gv * bins));
				const bb = Math.min(bins - 1, Math.floor(bv * bins));
				const lb = Math.min(bins - 1, Math.floor(lv * bins));

				r[rb]++; g[gb]++; b[bb]++; luma[lb]++;
				n++;
			}
		}

		if (n === 0) return null;

		// Normalize and find peak for scaling
		const peak = Math.max(
			...Array.from(r), ...Array.from(g), ...Array.from(b)
		) || 1;

		return {
			r: Array.from(r).map(v => v / peak),
			g: Array.from(g).map(v => v / peak),
			b: Array.from(b).map(v => v / peak),
			luma: Array.from(luma).map(v => v / peak),
			bins
		};
	}

	// Build SVG path from histogram array
	function histPath(values: number[], w: number, h: number): string {
		const step = w / values.length;
		let d = `M 0 ${h}`;
		values.forEach((v, i) => {
			const x = i * step;
			const y = h - v * h;
			d += ` L ${x} ${y}`;
		});
		d += ` L ${w} ${h} Z`;
		return d;
	}

	const W = 262;
	const H = 52;

	let histData = $derived(buildHistograms(store));
</script>

<div class="hist-wrap">
	{#if histData}
		<svg
			width={W}
			height={H}
			viewBox="0 0 {W} {H}"
			class="hist-svg"
			aria-label="Image histogram"
		>
			<!-- Luma underlay -->
			<path d={histPath(histData.luma, W, H)} fill="rgba(200,200,200,0.12)" />
			<!-- R channel -->
			<path d={histPath(histData.r, W, H)} fill="rgba(220,70,50,0.45)" />
			<!-- G channel -->
			<path d={histPath(histData.g, W, H)} fill="rgba(70,180,70,0.35)" />
			<!-- B channel -->
			<path d={histPath(histData.b, W, H)} fill="rgba(50,110,220,0.45)" />
			<!-- Left (shadow) clipping indicator -->
			{#if store.imageAnalysis && store.imageAnalysis.shadowClipPct > 0.04}
				<rect x="0" y="0" width="3" height={H} fill="rgba(80,160,255,0.7)" />
			{/if}
			<!-- Right (highlight) clipping indicator -->
			{#if store.imageAnalysis && store.imageAnalysis.highlightClipPct > 0.04}
				<rect x={W - 3} y="0" width="3" height={H} fill="rgba(255,80,80,0.7)" />
			{/if}
		</svg>
	{:else}
		<div class="hist-empty">Load an image to see histogram</div>
	{/if}
</div>

<style>
	.hist-wrap {
		background: #111;
		border: 1px solid #333;
		border-radius: 3px;
		overflow: hidden;
		width: 100%;
	}
	.hist-svg {
		width: 100%;
		height: 52px;
		display: block;
	}
	.hist-empty {
		height: 52px;
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 10px;
		color: #555;
	}
</style>
