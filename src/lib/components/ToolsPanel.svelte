<script lang="ts">
	import AdjustTab from './AdjustTab.svelte';
	import FiltersTab from './FiltersTab.svelte';
	import DrawTab from './DrawTab.svelte';
	import MaskPanel from './MaskPanel.svelte';
	import type { PhotoEditorStore } from '$lib/stores/photoEditor.svelte.js';
	import type { MaskStore } from '$lib/masks/maskStore.svelte.js';

	type FilterType =
		| 'none'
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
		| 'cyberpunk';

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
		maskStore: MaskStore;
		onImageUpdateImmediate: () => void;
		activeFilter: FilterType;
		drawingMode: boolean;
		brushSize: number;
		brushColor: string;
		onUndo: () => void;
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
		onFilterChange: (filter: FilterType) => void;
		onDrawingModeToggle: () => void;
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
		maskStore,
		onImageUpdateImmediate,
		activeFilter,
		drawingMode,
		brushSize = $bindable(),
		brushColor = $bindable(),
		onUndo,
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
		onNoiseReductionChange,
		onFilterChange,
		onDrawingModeToggle
	}: Props = $props();

	let activeTab = $state('adjust');

	function handleTabClick(tabId: string) {
		activeTab = tabId;
		if (tabId === 'draw' && !drawingMode) {
			onDrawingModeToggle();
		} else if (tabId !== 'draw' && drawingMode) {
			onDrawingModeToggle();
		}
	}

	const tabs = [
		{ id: 'adjust', label: 'Develop' },
		{ id: 'filters', label: 'Presets' },
		{ id: 'masks', label: 'Masks' },
		{ id: 'draw', label: 'Draw' }
	];
</script>

<div class="panel-shell">
	<!-- Tab bar -->
	<div class="tab-bar">
		{#each tabs as tab (tab.id)}
			<button
				class="tab-btn {activeTab === tab.id ? 'active' : ''}"
				onclick={() => handleTabClick(tab.id)}
				type="button"
			>
				{tab.label}
			</button>
		{/each}
	</div>

	<!-- Tab content -->
	<div class="tab-content">
		{#if activeTab === 'adjust'}
			<AdjustTab
				bind:brightness
				bind:contrast
				bind:rotation
				bind:saturation
				bind:vibrance
				bind:exposure
				bind:highlights
				bind:shadows
				bind:whites
				bind:blacks
				bind:clarity
				bind:dehaze
				bind:temperature
				bind:tint
				bind:sharpening
				bind:noiseReduction
				{editorStore}
				{onImageUpdateImmediate}
				{onBrightnessChange}
				{onContrastChange}
				{onRotationChange}
				{onSaturationChange}
				{onVibranceChange}
				{onExposureChange}
				{onHighlightsChange}
				{onShadowsChange}
				{onWhitesChange}
				{onBlacksChange}
				{onClarityChange}
				{onDehazeChange}
				{onSharpeningChange}
				{onNoiseReductionChange}
			/>
		{:else if activeTab === 'filters'}
			<div class="filters-wrap">
				<FiltersTab {activeFilter} {onFilterChange} />
			</div>
		{:else if activeTab === 'masks'}
			<div class="masks-wrap">
				<MaskPanel store={editorStore} {maskStore} onUpdate={onImageUpdateImmediate} />
			</div>
		{:else if activeTab === 'draw'}
			<div class="draw-wrap">
				<DrawTab bind:brushSize bind:brushColor {onUndo} />
			</div>
		{/if}
	</div>
</div>

<style>
	.panel-shell {
		display: flex;
		flex-direction: column;
		height: 100%;
		background: var(--lr-panel);
		border-left: 1px solid var(--lr-border);
	}

	.tab-bar {
		display: flex;
		border-bottom: 1px solid var(--lr-border);
		flex-shrink: 0;
		background: #111;
	}

	.tab-btn {
		flex: 1;
		padding: 7px 4px;
		font-size: 11px;
		font-weight: 500;
		letter-spacing: 0.04em;
		color: var(--lr-text-dim);
		background: none;
		border: none;
		border-bottom: 2px solid transparent;
		cursor: pointer;
		transition:
			color 0.1s,
			border-color 0.1s;
	}
	.tab-btn:hover {
		color: var(--lr-text);
	}
	.tab-btn.active {
		color: var(--lr-accent);
		border-bottom-color: var(--lr-accent);
	}

	.tab-content {
		flex: 1;
		overflow-y: auto;
		min-height: 0;
	}

	.filters-wrap,
	.draw-wrap {
		padding: 12px;
	}
</style>
