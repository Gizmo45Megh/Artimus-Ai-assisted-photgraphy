<script lang="ts">
	import FileUpload from '$lib/components/FileUpload.svelte';
	import Button from '$lib/components/Button.svelte';
	import Header from '$lib/components/Header.svelte';
	import Footer from '$lib/components/Footer.svelte';
	import PhotoCanvas from '$lib/components/PhotoCanvas.svelte';
	import ToolsPanel from '$lib/components/ToolsPanel.svelte';
	import FeaturesSection from '$lib/sections/FeaturesSection.svelte';
	import HowItWorksSection from '$lib/sections/HowItWorksSection.svelte';
	import PhotoEditingUseCasesSection from '$lib/sections/PhotoEditingUseCasesSection.svelte';
	import SupportedFormatsSection from '$lib/sections/SupportedFormatsSection.svelte';
	import PhotoEditingTipsSection from '$lib/sections/PhotoEditingTipsSection.svelte';
	import FAQSection from '$lib/sections/FAQSection.svelte';
	import { createPhotoEditorStore } from '$lib/stores/photoEditor.svelte.js';
	import { setupCanvas, drawImage, downloadImage } from '$lib/utils/canvasUtils.js';
	import { applyFilters, loadImage } from '$lib/utils/imageProcessing.js';

	// Create the photo editor store
	const store = createPhotoEditorStore();

	// Main image handling functions
	async function handleFileUpload(files: File[]) {
		const file = files[0];
		if (file) {
			await handleImageLoad(file);
		}
	}

	async function handleImageLoad(file: File) {
		try {
			const image = await loadImage(file);
			store.setImage(image);
			store.setShowControls(true);

			// Use setTimeout to ensure DOM has updated with the new canvas element
			setTimeout(async () => {
				await setupCanvas(store, () => drawImageWrapper());
			}, 0);
		} catch (error) {
			console.error('Error loading image:', error);
		}
	}

	// Wrapper functions for store integration
	function drawImageWrapper() {
		drawImage(store, () => applyFilters(store));
	}

	function updateImage() {
		store.scheduleUpdate(() => drawImageWrapper());
	}

	function updateImageImmediate() {
		drawImageWrapper();
	}

	// Drawing functionality is now handled directly in PhotoCanvas component

	// Control handlers
	function handleReset() {
		// Ensure drawing mode is disabled to prevent event conflicts
		if (store.drawingMode) {
			store.setDrawingMode(false);
		}
		store.reset();
		drawImageWrapper();
	}

	function handleDownload() {
		downloadImage(store.canvas);
	}

	function handleNewImage() {
		store.newImage();
	}

	function handleUndo() {
		if (store.undo()) {
			// No need to redraw since undo restores canvas directly
		}
	}

	function handleFilterChange(
		filter:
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
			| 'cyberpunk'
	) {
		store.setActiveFilter(filter);
		updateImageImmediate();
	}

	function handleDrawingModeToggle() {
		store.setDrawingMode(!store.drawingMode);
	}
</script>

<svelte:head>
	<title>ArtimusAi — Darkroom-style photo editor with AI-assisted sliders</title>
	<meta
		name="description"
		content="ArtimusAi: a premium dark-mode photo editor in your browser. Adjust tone and color like a darkroom, optional AI assist suggests slider values from your prompt plus image stats. JPG, PNG, WebP, GIF."
	/>
	<meta
		name="keywords"
		content="ArtimusAi, photo editor, AI photo edit, sliders, exposure, contrast, browser editor, local processing"
	/>
	{#if store.drawingMode}
		<!-- Prevent zooming when drawing on mobile -->
		<meta
			name="viewport"
			content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no"
		/>
	{/if}
</svelte:head>

<div class="min-h-screen bg-[#070708] text-zinc-200">
	<Header />

	<!-- Main Content -->
	<main class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
		{#if !store.showControls}
			<!-- Hero Section -->
			<div class="py-12">
				<div class="mb-12 text-center">
					<p class="mb-3 text-xs font-medium tracking-[0.2em] text-zinc-500 uppercase">ArtimusAi</p>
					<h1 class="mb-4 text-2xl font-semibold tracking-tight text-zinc-100 sm:text-4xl md:text-5xl">
						Darkroom editing, in the browser
					</h1>
					<p class="mx-auto max-w-2xl text-base text-zinc-400 sm:text-lg">
						Tone, color, and filters with a focused layout. Optional AI assist reads compact image
						stats and returns slider JSON—no pixel upload for the assist path.
					</p>
				</div>

				<div class="mx-auto max-w-2xl">
					<FileUpload onUpload={handleFileUpload} class="mb-8" />
				</div>

				<!-- New comprehensive content sections -->
				<FeaturesSection />
				<HowItWorksSection />
				<PhotoEditingUseCasesSection />
				<SupportedFormatsSection />
				<PhotoEditingTipsSection />
				<FAQSection />
			</div>
		{:else}
			<!-- Editor Interface -->
			<div
				class="mb-4 flex flex-col gap-3 border-b border-zinc-800/80 pb-4 sm:flex-row sm:items-center sm:justify-between"
			>
				<h2 class="text-lg font-medium tracking-tight text-zinc-100 sm:text-xl">Develop</h2>
				<div class="flex flex-wrap gap-2">
					<Button variant="secondary" size="sm" onclick={handleReset} type="button">Reset</Button>
					<Button variant="primary" size="sm" onclick={handleDownload} type="button">
						<svg class="mr-1 h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
							<path
								stroke-linecap="round"
								stroke-linejoin="round"
								stroke-width="2"
								d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
							/>
						</svg>
						Download
					</Button>
					<Button variant="outline" size="sm" onclick={handleNewImage} type="button"
						>Upload New Photo</Button
					>
				</div>
			</div>

			<div class="flex flex-col gap-4 lg:flex-row lg:items-stretch lg:gap-0">
				<!-- Canvas -->
				<div class="min-w-0 flex-1 lg:border-r lg:border-zinc-800/80 lg:pr-4">
					<PhotoCanvas {store} onCanvasMount={(canvas) => store.setCanvas(canvas)} />
				</div>

				<!-- Tools panel -->
				<aside class="w-full shrink-0 lg:w-[min(100%,28rem)] lg:pl-4">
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
						editorStore={store}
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
						onFilterChange={handleFilterChange}
						onDrawingModeToggle={handleDrawingModeToggle}
					/>
				</aside>
			</div>
		{/if}
	</main>

	<Footer />
</div>
