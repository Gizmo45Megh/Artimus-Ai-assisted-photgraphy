<script lang="ts">
	import type { PhotoEditorStore } from '$lib/stores/photoEditor.svelte.js';
	import type { MaskStore } from '$lib/masks/maskStore.svelte.js';
	import type { MaskType, LayerAdjustments } from '$lib/masks/maskTypes.js';
	import { LAYER_SLIDER_META } from '$lib/masks/maskTypes.js';

	type Props = {
		store: PhotoEditorStore;
		maskStore: MaskStore;
		onUpdate: () => void;
	};

	let { store, maskStore, onUpdate }: Props = $props();

	let showAddMenu = $state(false);

	function addMask(type: MaskType) {
		const nameMap: Record<MaskType, string> = {
			brush: `Brush ${maskStore.layers.length + 1}`,
			gradient: `Gradient ${maskStore.layers.length + 1}`,
			linear: `Linear ${maskStore.layers.length + 1}`
		};
		maskStore.addLayer(nameMap[type], type);
		showAddMenu = false;
		onUpdate();
	}

	function removeMask(id: string) {
		maskStore.removeLayer(id);
		onUpdate();
	}

	function handleAdjChange(id: string, key: keyof LayerAdjustments, e: Event) {
		const target = e.currentTarget as HTMLInputElement;
		maskStore.updateLayerAdjustment(id, key, Number(target.value));
		onUpdate();
	}

	function resetAdj(id: string) {
		maskStore.resetLayerAdjustments(id);
		onUpdate();
	}

	function toggleVis(id: string) {
		maskStore.toggleLayerVisibility(id);
		onUpdate();
	}

	function toggleOverlay() {
		maskStore.setShowMaskOverlay(!maskStore.showMaskOverlay);
		onUpdate();
	}

	function fmt(v: number) {
		return v > 0 ? `+${v}` : `${v}`;
	}

	const typeIcons: Record<MaskType, string> = {
		brush: '🖌',
		gradient: '◎',
		linear: '▤'
	};

	// Group sliders for active layer
	function groupedSliders() {
		const groups: Record<string, typeof LAYER_SLIDER_META> = {};
		for (const s of LAYER_SLIDER_META) {
			if (!groups[s.group]) groups[s.group] = [];
			groups[s.group].push(s);
		}
		return groups;
	}
</script>

<div class="mp">
	<!-- Header -->
	<div class="mp-header">
		<span class="mp-label">MASK LAYERS</span>
		<div class="mp-actions">
			<button
				class="mp-btn mp-btn-overlay {maskStore.showMaskOverlay ? 'active' : ''}"
				onclick={toggleOverlay}
				title="Preview mask overlay"
				type="button">👁</button
			>
			<div class="mp-add-wrap">
				<button class="mp-btn mp-btn-add" onclick={() => (showAddMenu = !showAddMenu)} type="button"
					>+ Add Mask</button
				>
				{#if showAddMenu}
					<div class="mp-dropdown">
						<button class="mp-dd-item" onclick={() => addMask('brush')} type="button">
							🖌 Brush Mask
						</button>
						<button class="mp-dd-item" onclick={() => addMask('gradient')} type="button">
							◎ Gradient Mask
						</button>
						<button class="mp-dd-item" onclick={() => addMask('linear')} type="button">
							▤ Linear Mask
						</button>
					</div>
				{/if}
			</div>
		</div>
	</div>

	<!-- Layer list -->
	{#if maskStore.layers.length === 0}
		<div class="mp-empty">
			<p>No mask layers yet.</p>
			<p class="mp-hint">Add a mask to apply selective edits.</p>
		</div>
	{:else}
		<div class="mp-layers">
			{#each maskStore.layers as layer (layer.id)}
				<div
					class="mp-layer {maskStore.activeLayerId === layer.id ? 'active' : ''}"
					onclick={() => maskStore.setActiveLayer(layer.id)}
					onkeydown={(e) => {
						if (e.key === 'Enter') maskStore.setActiveLayer(layer.id);
					}}
					role="button"
					tabindex="0"
				>
					<span class="mp-layer-icon">{typeIcons[layer.mask.type]}</span>
					<span class="mp-layer-name">{layer.name}</span>
					<button
						class="mp-layer-vis {layer.mask.visible ? '' : 'off'}"
						onclick={(e) => {
							e.stopPropagation();
							toggleVis(layer.id);
						}}
						title="Toggle visibility"
						type="button">{layer.mask.visible ? '👁' : '🚫'}</button
					>
					<button
						class="mp-layer-del"
						onclick={(e) => {
							e.stopPropagation();
							removeMask(layer.id);
						}}
						title="Delete mask"
						type="button">✕</button
					>
				</div>
			{/each}
		</div>
	{/if}

	<!-- Active layer controls -->
	{#if maskStore.activeLayer}
		{@const layer = maskStore.activeLayer}
		<div class="mp-controls">
			<!-- Mask-specific controls -->
			{#if layer.mask.type === 'brush'}
				<div class="mp-tool-section">
					<span class="mp-tool-label">BRUSH TOOL</span>
					<div class="mp-tool-row">
						<label for="mask-brush-radius">Size</label>
						<input
							id="mask-brush-radius"
							type="range"
							min="0.005"
							max="0.1"
							step="0.001"
							bind:value={maskStore.brushRadius}
							class="lr-slider"
						/>
					</div>
					<div class="mp-tool-row">
						<label for="mask-brush-feather">Feather</label>
						<input
							id="mask-brush-feather"
							type="range"
							min="0"
							max="1"
							step="0.01"
							bind:value={maskStore.brushFeather}
							class="lr-slider"
						/>
					</div>
					<label class="mp-toggle">
						<input type="checkbox" bind:checked={maskStore.brushEraseMode} />
						<span>Erase mode</span>
					</label>
					<p class="mp-hint">Paint on the image to add mask coverage.</p>
				</div>
			{:else if layer.mask.type === 'gradient'}
				<div class="mp-tool-section">
					<span class="mp-tool-label">GRADIENT MASK</span>
					<div class="mp-tool-row">
						<label for="mask-grad-radius">Radius</label>
						<input
							id="mask-grad-radius"
							type="range"
							min="0.05"
							max="1.0"
							step="0.01"
							value={layer.mask.gradientRadius}
							oninput={(e) => {
								maskStore.setGradientRadius(
									layer.id,
									Number((e.currentTarget as HTMLInputElement).value)
								);
								onUpdate();
							}}
							class="lr-slider"
						/>
					</div>
					<label class="mp-toggle">
						<input
							type="checkbox"
							checked={layer.mask.gradientInvert}
							onchange={() => {
								maskStore.toggleGradientInvert(layer.id);
								onUpdate();
							}}
						/>
						<span>Invert</span>
					</label>
					<p class="mp-hint">Click on the image to set the center point.</p>
				</div>
			{:else if layer.mask.type === 'linear'}
				<div class="mp-tool-section">
					<span class="mp-tool-label">LINEAR MASK</span>
					<div class="mp-tool-row">
						<label for="mask-lin-feather">Feather</label>
						<input
							id="mask-lin-feather"
							type="range"
							min="0.01"
							max="1.0"
							step="0.01"
							value={layer.mask.linearFeather}
							oninput={(e) => {
								maskStore.setLinearFeather(
									layer.id,
									Number((e.currentTarget as HTMLInputElement).value)
								);
								onUpdate();
							}}
							class="lr-slider"
						/>
					</div>
					<label class="mp-toggle">
						<input
							type="checkbox"
							checked={layer.mask.linearInvert}
							onchange={() => {
								maskStore.toggleLinearInvert(layer.id);
								onUpdate();
							}}
						/>
						<span>Invert</span>
					</label>
					<p class="mp-hint">Click and drag on the image to set direction.</p>
				</div>
			{/if}

			<div class="mp-mask-opacity">
				<div class="mp-tool-row">
					<label for="mask-opacity">Opacity</label>
					<input
						id="mask-opacity"
						type="range"
						min="0"
						max="1"
						step="0.01"
						value={layer.mask.opacity}
						oninput={(e) => {
							maskStore.setMaskOpacity(
								layer.id,
								Number((e.currentTarget as HTMLInputElement).value)
							);
							onUpdate();
						}}
						class="lr-slider"
					/>
					<span class="mp-val">{Math.round(layer.mask.opacity * 100)}%</span>
				</div>
			</div>

			<!-- Per-layer adjustment sliders -->
			<div class="mp-adj-header">
				<span>LAYER ADJUSTMENTS</span>
				<button class="mp-adj-reset" onclick={() => resetAdj(layer.id)} type="button">Reset</button>
			</div>
			{#each Object.entries(groupedSliders()) as [group, sliders] (group)}
				<div class="mp-adj-group">
					<span class="mp-adj-group-label">{group}</span>
					{#each sliders as s (s.key)}
						<div class="mp-adj-row">
							<label for="ml-{s.key}">{s.label}</label>
							<input
								id="ml-{s.key}"
								type="range"
								min={s.min}
								max={s.max}
								value={layer.adjustments[s.key]}
								oninput={(e) => handleAdjChange(layer.id, s.key, e)}
								class="lr-slider"
							/>
							<span class="mp-val"
								>{s.min >= 0 ? layer.adjustments[s.key] : fmt(layer.adjustments[s.key])}</span
							>
						</div>
					{/each}
				</div>
			{/each}
		</div>
	{/if}
</div>

<style>
	.mp {
		display: flex;
		flex-direction: column;
		height: 100%;
		overflow-y: auto;
		scrollbar-width: thin;
		scrollbar-color: #444 transparent;
	}

	.mp-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 8px 10px;
		border-bottom: 1px solid var(--lr-border);
	}
	.mp-label {
		font-size: 10px;
		font-weight: 700;
		letter-spacing: 0.1em;
		color: var(--lr-text-dim);
	}
	.mp-actions {
		display: flex;
		align-items: center;
		gap: 4px;
	}

	.mp-btn {
		background: none;
		border: 1px solid var(--lr-border);
		color: var(--lr-text-dim);
		border-radius: 3px;
		font-size: 10px;
		padding: 2px 7px;
		cursor: pointer;
		transition:
			color 0.1s,
			border-color 0.1s;
	}
	.mp-btn:hover {
		color: var(--lr-text-bright);
		border-color: var(--lr-text-dim);
	}
	.mp-btn-overlay.active {
		border-color: var(--lr-accent-dim);
		color: var(--lr-accent);
	}
	.mp-btn-add {
		background: var(--lr-accent);
		color: #1a1a1a;
		border-color: var(--lr-accent);
		font-weight: 600;
	}
	.mp-btn-add:hover {
		background: #d9b85c;
		border-color: #d9b85c;
	}

	.mp-add-wrap {
		position: relative;
	}
	.mp-dropdown {
		position: absolute;
		top: 100%;
		right: 0;
		z-index: 20;
		background: #2a2a2a;
		border: 1px solid #444;
		border-radius: 4px;
		margin-top: 4px;
		min-width: 140px;
		box-shadow: 0 4px 12px rgba(0, 0, 0, 0.5);
	}
	.mp-dd-item {
		display: block;
		width: 100%;
		text-align: left;
		padding: 7px 10px;
		background: none;
		border: none;
		color: var(--lr-text);
		font-size: 11px;
		cursor: pointer;
	}
	.mp-dd-item:hover {
		background: #333;
		color: var(--lr-text-bright);
	}

	.mp-empty {
		padding: 20px 10px;
		text-align: center;
		color: var(--lr-text-dim);
		font-size: 11px;
	}
	.mp-hint {
		font-size: 10px;
		color: var(--lr-text-dim);
		margin-top: 4px;
	}

	/* Layer list */
	.mp-layers {
		display: flex;
		flex-direction: column;
		border-bottom: 1px solid var(--lr-border);
	}
	.mp-layer {
		display: flex;
		align-items: center;
		gap: 6px;
		padding: 6px 10px;
		background: none;
		border: none;
		border-bottom: 1px solid rgba(60, 60, 60, 0.4);
		cursor: pointer;
		text-align: left;
		transition: background 0.1s;
		color: var(--lr-text);
		font-size: 11px;
	}
	.mp-layer:hover {
		background: #2a2a2a;
	}
	.mp-layer.active {
		background: #2d2d2d;
		border-left: 2px solid var(--lr-accent);
	}

	.mp-layer-icon {
		font-size: 12px;
		flex-shrink: 0;
	}
	.mp-layer-name {
		flex: 1;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.mp-layer-vis,
	.mp-layer-del {
		background: none;
		border: none;
		cursor: pointer;
		font-size: 10px;
		padding: 2px;
		color: var(--lr-text-dim);
	}
	.mp-layer-vis:hover,
	.mp-layer-del:hover {
		color: var(--lr-text-bright);
	}
	.mp-layer-vis.off {
		opacity: 0.4;
	}

	/* Controls section */
	.mp-controls {
		padding: 0;
		border-bottom: 1px solid var(--lr-border);
	}

	.mp-tool-section {
		padding: 8px 10px;
		border-bottom: 1px solid rgba(60, 60, 60, 0.4);
	}
	.mp-tool-label {
		font-size: 9px;
		font-weight: 700;
		letter-spacing: 0.08em;
		color: var(--lr-text-dim);
		display: block;
		margin-bottom: 6px;
	}

	.mp-tool-row,
	.mp-adj-row {
		display: grid;
		grid-template-columns: 60px 1fr 32px;
		align-items: center;
		gap: 8px;
		margin-bottom: 4px;
	}
	.mp-tool-row label,
	.mp-adj-row label {
		font-size: 11px;
		color: var(--lr-text);
		text-align: right;
		white-space: nowrap;
	}
	.mp-val {
		font-size: 10px;
		color: var(--lr-text-bright);
		text-align: right;
		font-variant-numeric: tabular-nums;
	}

	.mp-toggle {
		display: flex;
		align-items: center;
		gap: 6px;
		font-size: 10px;
		color: var(--lr-text);
		margin-top: 6px;
		cursor: pointer;
	}
	.mp-toggle input {
		cursor: pointer;
		accent-color: var(--lr-accent);
	}

	.mp-mask-opacity {
		padding: 6px 10px;
		border-bottom: 1px solid rgba(60, 60, 60, 0.4);
	}

	.mp-adj-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 7px 10px;
		background: var(--lr-panel-header);
		font-size: 9px;
		font-weight: 700;
		letter-spacing: 0.08em;
		color: var(--lr-text-dim);
	}
	.mp-adj-reset {
		background: none;
		border: none;
		color: var(--lr-text-dim);
		font-size: 9px;
		cursor: pointer;
		padding: 2px 6px;
	}
	.mp-adj-reset:hover {
		color: var(--lr-text-bright);
	}

	.mp-adj-group {
		padding: 6px 10px 8px;
		border-bottom: 1px solid rgba(60, 60, 60, 0.3);
	}
	.mp-adj-group-label {
		font-size: 9px;
		font-weight: 600;
		color: var(--lr-text-dim);
		letter-spacing: 0.06em;
		display: block;
		margin-bottom: 4px;
	}
</style>
