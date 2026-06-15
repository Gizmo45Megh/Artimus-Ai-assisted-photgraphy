<script lang="ts">
	import type { PhotoEditorStore } from '$lib/stores/photoEditor.svelte.js';
	import AiEditAssist from './AiEditAssist.svelte';
	import Histogram from './Histogram.svelte';
	import { WB_PRESETS, type WbPreset } from '$lib/ai/aiEdit.js';

	type Props = {
		brightness: number;
		contrast: number;
		rotation: number;
		saturation: number;
		vibrance: number;
		exposure: number;
		highlights: number;
		shadows: number;
		whites: number;
		blacks: number;
		clarity: number;
		dehaze: number;
		temperature: number;
		tint: number;
		sharpening: number;
		noiseReduction: number;
		editorStore: PhotoEditorStore;
		onImageUpdateImmediate: () => void;
		onBrightnessChange: () => void;
		onContrastChange: () => void;
		onRotationChange: () => void;
		onSaturationChange: () => void;
		onVibranceChange: () => void;
		onExposureChange: () => void;
		onHighlightsChange: () => void;
		onShadowsChange: () => void;
		onWhitesChange: () => void;
		onBlacksChange: () => void;
		onClarityChange: () => void;
		onDehazeChange: () => void;
		onSharpeningChange: () => void;
		onNoiseReductionChange: () => void;
	};

	let {
		brightness = $bindable(),
		contrast = $bindable(),
		rotation = $bindable(),
		saturation = $bindable(),
		vibrance = $bindable(),
		exposure = $bindable(),
		highlights = $bindable(),
		shadows = $bindable(),
		whites = $bindable(),
		blacks = $bindable(),
		clarity = $bindable(),
		dehaze = $bindable(),
		temperature = $bindable(),
		tint = $bindable(),
		sharpening = $bindable(),
		noiseReduction = $bindable(),
		editorStore,
		onImageUpdateImmediate,
		onBrightnessChange,
		onContrastChange,
		onRotationChange,
		onSaturationChange,
		onVibranceChange,
		onExposureChange,
		onHighlightsChange,
		onShadowsChange,
		onWhitesChange,
		onBlacksChange,
		onClarityChange,
		onDehazeChange,
		onSharpeningChange,
		onNoiseReductionChange
	}: Props = $props();

	// Section collapsed state
	let sections = $state({
		light: true,
		color: true,
		detail: true,
		effects: false,
		transform: false
	});

	function applyWbPreset(preset: WbPreset) {
		const p = WB_PRESETS[preset];
		temperature = p.temperature;
		tint = p.tint;
		onImageUpdateImmediate();
	}

	const wbPresets: WbPreset[] = [
		'asShot',
		'daylight',
		'cloudy',
		'tungsten',
		'fluorescent',
		'flash'
	];
	const wbLabels: Record<WbPreset, string> = {
		asShot: 'As Shot',
		daylight: 'Daylight',
		cloudy: 'Cloudy',
		tungsten: 'Tungsten',
		fluorescent: 'Fluorescent',
		flash: 'Flash'
	};

	function fmt(v: number) {
		return v > 0 ? `+${v}` : `${v}`;
	}
</script>

<div class="panel">
	<!-- Histogram -->
	<div class="hist-section">
		<Histogram store={editorStore} />
	</div>

	<!-- AI Smart Analyze -->
	<AiEditAssist store={editorStore} onApplied={onImageUpdateImmediate} />

	<!-- ── LIGHT ─────────────────────────────────────────── -->
	<section class="lr-section">
		<button class="section-header" onclick={() => (sections.light = !sections.light)} type="button">
			<span>LIGHT</span>
			<svg
				class="chevron {sections.light ? 'open' : ''}"
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="2"
				><path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" /></svg
			>
		</button>
		{#if sections.light}
			<div class="sliders">
				<div class="slider-row">
					<label for="s-exposure">Exposure</label>
					<input
						id="s-exposure"
						type="range"
						min="-200"
						max="200"
						bind:value={exposure}
						oninput={onExposureChange}
						class="lr-slider"
					/>
					<span class="val">{fmt(exposure)}</span>
				</div>
				<div class="slider-row">
					<label for="s-contrast">Contrast</label>
					<input
						id="s-contrast"
						type="range"
						min="-100"
						max="100"
						bind:value={contrast}
						oninput={onContrastChange}
						class="lr-slider"
					/>
					<span class="val">{fmt(contrast)}</span>
				</div>
				<div class="slider-row">
					<label for="s-highlights">Highlights</label>
					<input
						id="s-highlights"
						type="range"
						min="-100"
						max="100"
						bind:value={highlights}
						oninput={onHighlightsChange}
						class="lr-slider"
					/>
					<span class="val">{fmt(highlights)}</span>
				</div>
				<div class="slider-row">
					<label for="s-shadows">Shadows</label>
					<input
						id="s-shadows"
						type="range"
						min="-100"
						max="100"
						bind:value={shadows}
						oninput={onShadowsChange}
						class="lr-slider"
					/>
					<span class="val">{fmt(shadows)}</span>
				</div>
				<div class="slider-row">
					<label for="s-whites">Whites</label>
					<input
						id="s-whites"
						type="range"
						min="-100"
						max="100"
						bind:value={whites}
						oninput={onWhitesChange}
						class="lr-slider"
					/>
					<span class="val">{fmt(whites)}</span>
				</div>
				<div class="slider-row">
					<label for="s-blacks">Blacks</label>
					<input
						id="s-blacks"
						type="range"
						min="-100"
						max="100"
						bind:value={blacks}
						oninput={onBlacksChange}
						class="lr-slider"
					/>
					<span class="val">{fmt(blacks)}</span>
				</div>
				<div class="slider-row">
					<label for="s-brightness">Brightness</label>
					<input
						id="s-brightness"
						type="range"
						min="-100"
						max="100"
						bind:value={brightness}
						oninput={onBrightnessChange}
						class="lr-slider"
					/>
					<span class="val">{fmt(brightness)}</span>
				</div>
			</div>
		{/if}
	</section>

	<!-- ── COLOR ─────────────────────────────────────────── -->
	<section class="lr-section">
		<button class="section-header" onclick={() => (sections.color = !sections.color)} type="button">
			<span>COLOR</span>
			<svg
				class="chevron {sections.color ? 'open' : ''}"
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="2"
				><path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" /></svg
			>
		</button>
		{#if sections.color}
			<div class="sliders">
				<!-- White balance preset dropdown -->
				<div class="wb-row">
					<label for="wb-preset" class="wb-label">White Balance</label>
					<select
						id="wb-preset"
						class="wb-select"
						onchange={(e) =>
							applyWbPreset((e.currentTarget as HTMLSelectElement).value as WbPreset)}
					>
						{#each wbPresets as p}
							<option value={p}>{wbLabels[p]}</option>
						{/each}
					</select>
				</div>
				<div class="slider-row">
					<label for="s-temp">Temp</label>
					<input
						id="s-temp"
						type="range"
						min="-100"
						max="100"
						bind:value={temperature}
						oninput={onImageUpdateImmediate}
						class="lr-slider lr-slider-temp"
					/>
					<span class="val">{fmt(temperature)}</span>
				</div>
				<div class="slider-row">
					<label for="s-tint">Tint</label>
					<input
						id="s-tint"
						type="range"
						min="-100"
						max="100"
						bind:value={tint}
						oninput={onImageUpdateImmediate}
						class="lr-slider lr-slider-tint"
					/>
					<span class="val">{fmt(tint)}</span>
				</div>
				<div class="slider-row">
					<label for="s-vibrance">Vibrance</label>
					<input
						id="s-vibrance"
						type="range"
						min="-100"
						max="100"
						bind:value={vibrance}
						oninput={onVibranceChange}
						class="lr-slider"
					/>
					<span class="val">{fmt(vibrance)}</span>
				</div>
				<div class="slider-row">
					<label for="s-saturation">Saturation</label>
					<input
						id="s-saturation"
						type="range"
						min="-100"
						max="100"
						bind:value={saturation}
						oninput={onSaturationChange}
						class="lr-slider"
					/>
					<span class="val">{fmt(saturation)}</span>
				</div>
			</div>
		{/if}
	</section>

	<!-- ── DETAIL ─────────────────────────────────────────── -->
	<section class="lr-section">
		<button
			class="section-header"
			onclick={() => (sections.detail = !sections.detail)}
			type="button"
		>
			<span>DETAIL</span>
			{#if editorStore.imageAnalysis}
				<span class="section-badge">
					{editorStore.imageAnalysis.noiseScore > 0.35
						? 'NOISY'
						: editorStore.imageAnalysis.sharpnessScore < 0.3
							? 'SOFT'
							: ''}
				</span>
			{/if}
			<svg
				class="chevron {sections.detail ? 'open' : ''}"
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="2"
				><path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" /></svg
			>
		</button>
		{#if sections.detail}
			<div class="sliders">
				<div class="slider-row">
					<label for="s-sharpening">Sharpening</label>
					<input
						id="s-sharpening"
						type="range"
						min="0"
						max="100"
						bind:value={sharpening}
						oninput={onSharpeningChange}
						class="lr-slider"
					/>
					<span class="val">{sharpening}</span>
				</div>
				<div class="slider-row">
					<label for="s-noise-red">Noise Red.</label>
					<input
						id="s-noise-red"
						type="range"
						min="0"
						max="100"
						bind:value={noiseReduction}
						oninput={onNoiseReductionChange}
						class="lr-slider"
					/>
					<span class="val">{noiseReduction}</span>
				</div>
				<div class="slider-row">
					<label for="s-clarity">Clarity</label>
					<input
						id="s-clarity"
						type="range"
						min="-100"
						max="100"
						bind:value={clarity}
						oninput={onClarityChange}
						class="lr-slider"
					/>
					<span class="val">{fmt(clarity)}</span>
				</div>
				<div class="slider-row">
					<label for="s-dehaze">Dehaze</label>
					<input
						id="s-dehaze"
						type="range"
						min="-100"
						max="100"
						bind:value={dehaze}
						oninput={onDehazeChange}
						class="lr-slider"
					/>
					<span class="val">{fmt(dehaze)}</span>
				</div>
			</div>
		{/if}
	</section>

	<!-- ── TRANSFORM ─────────────────────────────────────── -->
	<section class="lr-section">
		<button
			class="section-header"
			onclick={() => (sections.transform = !sections.transform)}
			type="button"
		>
			<span>TRANSFORM</span>
			<svg
				class="chevron {sections.transform ? 'open' : ''}"
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="2"
				><path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" /></svg
			>
		</button>
		{#if sections.transform}
			<div class="sliders">
				<div class="slider-row">
					<label for="s-rotation">Rotation</label>
					<input
						id="s-rotation"
						type="range"
						min="0"
						max="360"
						bind:value={rotation}
						oninput={onRotationChange}
						class="lr-slider"
					/>
					<span class="val">{rotation}°</span>
				</div>
			</div>
		{/if}
	</section>

	<!-- Reset -->
	<div class="reset-row">
		<button
			class="reset-btn"
			type="button"
			onclick={() => {
				exposure = 0;
				brightness = 0;
				contrast = 0;
				highlights = 0;
				shadows = 0;
				whites = 0;
				blacks = 0;
				saturation = 0;
				vibrance = 0;
				clarity = 0;
				dehaze = 0;
				temperature = 0;
				tint = 0;
				rotation = 0;
				sharpening = 0;
				noiseReduction = 0;
				onImageUpdateImmediate();
			}}>Reset All</button
		>
	</div>
</div>

<style>
	.panel {
		height: 100%;
		overflow-y: auto;
		scrollbar-width: thin;
		scrollbar-color: #444 transparent;
	}

	.hist-section {
		padding: 8px 10px 6px;
		border-bottom: 1px solid var(--lr-border);
	}

	.lr-section {
		border-bottom: 1px solid var(--lr-border);
	}

	.section-header {
		width: 100%;
		display: flex;
		align-items: center;
		gap: 6px;
		padding: 8px 10px;
		background: var(--lr-panel-header);
		border: none;
		cursor: pointer;
		text-align: left;
		color: var(--lr-text-bright);
		font-size: 10px;
		font-weight: 700;
		letter-spacing: 0.1em;
		transition: background 0.1s;
	}
	.section-header:hover {
		background: #333;
	}

	.section-badge {
		margin-left: auto;
		font-size: 9px;
		color: var(--lr-warning);
		font-weight: 600;
		margin-right: 4px;
	}

	.chevron {
		width: 12px;
		height: 12px;
		margin-left: auto;
		color: var(--lr-text-dim);
		transition: transform 0.2s;
		flex-shrink: 0;
	}
	.chevron.open {
		transform: rotate(180deg);
	}

	.sliders {
		padding: 8px 10px 10px;
		display: flex;
		flex-direction: column;
		gap: 8px;
		background: var(--lr-section);
	}

	.slider-row {
		display: grid;
		grid-template-columns: 72px 1fr 36px;
		align-items: center;
		gap: 8px;
	}

	.slider-row label {
		font-size: 11px;
		color: var(--lr-text);
		white-space: nowrap;
		text-align: right;
	}

	.val {
		font-size: 10px;
		color: var(--lr-text-bright);
		text-align: right;
		font-variant-numeric: tabular-nums;
		min-width: 30px;
	}

	.wb-row {
		display: grid;
		grid-template-columns: 72px 1fr;
		align-items: center;
		gap: 8px;
		margin-bottom: 2px;
	}
	.wb-label {
		font-size: 11px;
		color: var(--lr-text);
		text-align: right;
	}
	.wb-select {
		background: #111;
		border: 1px solid var(--lr-border);
		border-radius: 3px;
		color: var(--lr-text-bright);
		font-size: 11px;
		padding: 3px 5px;
		outline: none;
		cursor: pointer;
	}
	.wb-select:focus {
		border-color: var(--lr-accent-dim);
	}

	.reset-row {
		padding: 10px;
		display: flex;
		justify-content: center;
	}
	.reset-btn {
		background: none;
		border: 1px solid var(--lr-border-light);
		color: var(--lr-text-dim);
		border-radius: 3px;
		padding: 5px 16px;
		font-size: 11px;
		cursor: pointer;
		transition:
			color 0.1s,
			border-color 0.1s;
	}
	.reset-btn:hover {
		color: var(--lr-text-bright);
		border-color: var(--lr-text-dim);
	}
</style>
