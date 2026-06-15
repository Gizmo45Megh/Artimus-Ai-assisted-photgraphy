<script lang="ts">
	import FileUpload from '$lib/components/FileUpload.svelte';
	import Header from '$lib/components/Header.svelte';
	import PhotoCanvas from '$lib/components/PhotoCanvas.svelte';
	import ToolsPanel from '$lib/components/ToolsPanel.svelte';
	import { createPhotoEditorStore } from '$lib/stores/photoEditor.svelte.js';
	import { createMaskStore } from '$lib/masks/maskStore.svelte.js';
	import { setupCanvas, drawImage, downloadImage } from '$lib/utils/canvasUtils.js';
	import { applyFilters, loadImage } from '$lib/utils/imageProcessing.js';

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

	const store = createPhotoEditorStore();
	const maskStore = createMaskStore();

	// Sync mask store layers → photo editor store (so imageProcessing.ts can read them)
	$effect(() => {
		store.setMaskLayers(maskStore.layers);
		store.setMaskEditMode(maskStore.maskEditMode);
		store.setShowMaskOverlay(maskStore.showMaskOverlay);
	});

	async function handleFileUpload(files: File[]) {
		const file = files[0];
		if (file) await handleImageLoad(file);
	}

	async function handleImageLoad(file: File) {
		try {
			const image = await loadImage(file);
			store.setImage(image);
			store.setShowControls(true);
			setTimeout(async () => {
				await setupCanvas(store, () => drawImageWrapper());
			}, 0);
		} catch (error) {
			console.error('Error loading image:', error);
		}
	}

	function drawImageWrapper() {
		drawImage(store, () => applyFilters(store));
	}

	function updateImage() {
		store.scheduleUpdate(() => drawImageWrapper());
	}

	function updateImageImmediate() {
		drawImageWrapper();
	}

	function handleReset() {
		if (store.drawingMode) store.setDrawingMode(false);
		store.reset();
		drawImageWrapper();
	}

	function handleDownload() {
		downloadImage(store.canvas, store.image, store);
	}

	function handleNewImage() {
		store.newImage();
	}

	function handleUndo() {
		store.undo();
	}

	function handleFilterChange(filter: FilterType) {
		store.setActiveFilter(filter);
		updateImageImmediate();
	}

	function handleDrawingModeToggle() {
		store.setDrawingMode(!store.drawingMode);
	}
</script>

<svelte:head>
	<title>ArtimusAi — AI-Powered Photo Editor</title>
	<meta
		name="description"
		content="ArtimusAi: Professional dark-mode photo editor with smart AI analysis. Auto-detects lighting issues, noise, sharpness, and scene type to apply intelligent handcrafted corrections."
	/>
	<link rel="preconnect" href="https://fonts.googleapis.com" />
	<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="anonymous" />
	<link
		href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap"
		rel="stylesheet"
	/>
	{#if store.drawingMode}
		<meta
			name="viewport"
			content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no"
		/>
	{/if}
</svelte:head>

<div class="app-shell">
	<Header />

	{#if !store.showControls}
		<!-- ── Landing / Upload ─────────────────────────────── -->
		<div class="landing">
			<div class="landing-inner">
				<p class="landing-sup">ArtimusAi</p>
				<h1 class="landing-title">Professional photo editing,<br />powered by smart AI analysis</h1>
				<p class="landing-sub">
					Upload a photo. Our AI will deeply analyze lighting, noise, sharpness,<br />
					skin tones, and scene type — then apply handcrafted corrections.
				</p>

				<div class="upload-area">
					<FileUpload onUpload={handleFileUpload} />
				</div>

				<div class="feature-pills">
					<span class="pill">🔍 Deep Image Analysis</span>
					<span class="pill">🎨 Scene-Aware AI</span>
					<span class="pill">📊 Live Histogram</span>
					<span class="pill">🔇 Noise Reduction</span>
					<span class="pill">✨ Smart Sharpening</span>
					<span class="pill">🔒 Local Processing</span>
				</div>
			</div>
		</div>
	{:else}
		<!-- ── Editor Layout ─────────────────────────────────── -->
		<div class="editor-layout">
			<!-- Toolbar -->
			<div class="editor-toolbar">
				<div class="toolbar-left">
					<button class="tb-btn" onclick={handleNewImage} type="button" id="btn-new-image">
						<svg
							width="12"
							height="12"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							stroke-width="2"><path d="M12 5v14M5 12h14" /></svg
						>
						New Image
					</button>
					<button class="tb-btn" onclick={handleReset} type="button" id="btn-reset"> Reset </button>
				</div>
				<div class="toolbar-right">
					<button
						class="tb-btn tb-primary"
						onclick={handleDownload}
						type="button"
						id="btn-download"
					>
						<svg
							width="12"
							height="12"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							stroke-width="2"
							><path
								stroke-linecap="round"
								stroke-linejoin="round"
								d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
							/></svg
						>
						Export
					</button>
				</div>
			</div>

			<!-- Main 2-column: canvas + right panel -->
			<div class="editor-main">
				<!-- Canvas area -->
				<div class="canvas-area">
					<PhotoCanvas
						{store}
						{maskStore}
						onCanvasMount={(canvas) => store.setCanvas(canvas)}
						onUpdate={updateImageImmediate}
					/>
				</div>

				<!-- Right Panel -->
				<aside class="right-panel">
					<ToolsPanel
						bind:brightness={store.brightness}
						bind:contrast={store.contrast}
						bind:rotation={store.rotation}
						bind:saturation={store.saturation}
						bind:vibrance={store.vibrance}
						bind:exposure={store.exposure}
						bind:highlights={store.highlights}
						bind:shadows={store.shadows}
						bind:whites={store.whites}
						bind:blacks={store.blacks}
						bind:clarity={store.clarity}
						bind:dehaze={store.dehaze}
						bind:temperature={store.temperature}
						bind:tint={store.tint}
						bind:sharpening={store.sharpening}
						bind:noiseReduction={store.noiseReduction}
						editorStore={store}
						{maskStore}
						onImageUpdateImmediate={updateImageImmediate}
						activeFilter={store.activeFilter}
						drawingMode={store.drawingMode}
						bind:brushSize={store.brushSize}
						bind:brushColor={store.brushColor}
						onUndo={handleUndo}
						onBrightnessChange={updateImage}
						onContrastChange={updateImage}
						onRotationChange={updateImage}
						onSaturationChange={updateImage}
						onVibranceChange={updateImage}
						onExposureChange={updateImage}
						onHighlightsChange={updateImage}
						onShadowsChange={updateImage}
						onWhitesChange={updateImage}
						onBlacksChange={updateImage}
						onClarityChange={updateImage}
						onDehazeChange={updateImage}
						onSharpeningChange={updateImage}
						onNoiseReductionChange={updateImage}
						onFilterChange={handleFilterChange}
						onDrawingModeToggle={handleDrawingModeToggle}
					/>
				</aside>
			</div>
		</div>
	{/if}
</div>

<style>
	:global(html, body) {
		height: 100%;
		overflow: hidden;
	}

	.app-shell {
		display: flex;
		flex-direction: column;
		height: 100vh;
		background: var(--lr-bg);
		overflow: hidden;
	}

	/* ── Landing ─────────────────────────────────────────── */
	.landing {
		flex: 1;
		overflow-y: auto;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 32px 16px;
	}
	.landing-inner {
		max-width: 560px;
		width: 100%;
		text-align: center;
	}
	.landing-sup {
		font-size: 11px;
		font-weight: 600;
		letter-spacing: 0.2em;
		color: var(--lr-accent);
		text-transform: uppercase;
		margin-bottom: 14px;
	}
	.landing-title {
		font-size: 28px;
		font-weight: 600;
		color: #e0e0e0;
		line-height: 1.3;
		margin-bottom: 14px;
		letter-spacing: -0.02em;
	}
	.landing-sub {
		font-size: 13px;
		color: #666;
		line-height: 1.6;
		margin-bottom: 32px;
	}
	.upload-area {
		margin-bottom: 24px;
	}
	.feature-pills {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		justify-content: center;
	}
	.pill {
		font-size: 11px;
		color: #888;
		background: #222;
		border: 1px solid #333;
		border-radius: 20px;
		padding: 4px 12px;
	}

	/* ── Editor ──────────────────────────────────────────── */
	.editor-layout {
		flex: 1;
		display: flex;
		flex-direction: column;
		min-height: 0;
		overflow: hidden;
	}

	.editor-toolbar {
		height: 34px;
		background: #161616;
		border-bottom: 1px solid #2a2a2a;
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 0 10px;
		flex-shrink: 0;
	}

	.toolbar-left,
	.toolbar-right {
		display: flex;
		gap: 4px;
	}

	.tb-btn {
		display: flex;
		align-items: center;
		gap: 5px;
		background: #222;
		border: 1px solid #333;
		color: #aaa;
		border-radius: 3px;
		padding: 3px 10px;
		font-size: 11px;
		cursor: pointer;
		transition:
			color 0.1s,
			border-color 0.1s;
	}
	.tb-btn:hover {
		color: #d0d0d0;
		border-color: #555;
	}
	.tb-primary {
		background: var(--lr-accent);
		border-color: var(--lr-accent);
		color: #1a1a1a;
		font-weight: 600;
	}
	.tb-primary:hover {
		background: #d9b85c;
		border-color: #d9b85c;
		color: #111;
	}

	.editor-main {
		flex: 1;
		display: flex;
		min-height: 0;
		overflow: hidden;
	}

	.canvas-area {
		flex: 1;
		min-width: 0;
		background: #111;
		display: flex;
		align-items: center;
		justify-content: center;
		overflow: hidden;
		position: relative;
	}

	.right-panel {
		width: 280px;
		flex-shrink: 0;
		display: flex;
		flex-direction: column;
		overflow: hidden;
		border-left: 1px solid #2a2a2a;
		background: var(--lr-panel);
	}

	/* Responsive: stack on mobile */
	@media (max-width: 768px) {
		.editor-main {
			flex-direction: column;
		}
		.right-panel {
			width: 100%;
			height: 50vh;
			border-left: none;
			border-top: 1px solid #2a2a2a;
		}
	}
</style>
