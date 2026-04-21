import type { PhotoEditorStore } from '../stores/photoEditor.svelte.js';

export function setupCanvas(store: PhotoEditorStore, drawImage: () => void) {
	return new Promise<void>((resolve) => {
		requestAnimationFrame(() => {
			const canvas = store.canvas;
			const image = store.image;

			if (!canvas || !image) {
				resolve();
				return;
			}

			// Always get fresh context when setting up canvas
			const ctx = canvas.getContext('2d', { willReadFrequently: true });
			if (!ctx) {
				resolve();
				return;
			}

			store.setCtx(ctx);

			const maxWidth = 800;
			const maxHeight = 600;

			let { width, height } = image;

			if (width > maxWidth) {
				height = (height * maxWidth) / width;
				width = maxWidth;
			}
			if (height > maxHeight) {
				width = (width * maxHeight) / height;
				height = maxHeight;
			}

			canvas.width = width;
			canvas.height = height;

			drawImage();
			resolve();
		});
	});
}

export function drawImage(store: PhotoEditorStore, applyFilters: () => void) {
	const ctx = store.ctx;
	const image = store.image;
	const canvas = store.canvas;

	if (!ctx || !image || !canvas) return;

	ctx.clearRect(0, 0, canvas.width, canvas.height);

	const centerX = canvas.width / 2;
	const centerY = canvas.height / 2;

	ctx.save();
	ctx.translate(centerX, centerY);
	ctx.rotate((store.rotation * Math.PI) / 180);
	ctx.translate(-centerX, -centerY);

	ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
	ctx.restore();

	// Apply filters if there are any adjustments
	if (
		store.exposure !== 0 ||
		store.brightness !== 0 ||
		store.contrast !== 0 ||
		store.highlights !== 0 ||
		store.shadows !== 0 ||
		store.whites !== 0 ||
		store.blacks !== 0 ||
		store.saturation !== 0 ||
		store.vibrance !== 0 ||
		store.clarity !== 0 ||
		store.dehaze !== 0 ||
		store.temperature !== 0 ||
		store.tint !== 0 ||
		store.sharpening !== 0 ||
		store.noiseReduction !== 0 ||
		store.activeFilter !== 'none'
	) {
		applyFilters();
	}
}

export function downloadImage(
	canvas: HTMLCanvasElement | null,
	sourceImage: HTMLImageElement | null,
	store: PhotoEditorStore
) {
	if (!canvas) return;

	// If we have the original image, export at full resolution
	if (sourceImage) {
		const exportCanvas = document.createElement('canvas');
		exportCanvas.width = sourceImage.naturalWidth;
		exportCanvas.height = sourceImage.naturalHeight;
		const exportCtx = exportCanvas.getContext('2d', { willReadFrequently: true });
		if (!exportCtx) return;

		// Draw original at full res
		exportCtx.drawImage(sourceImage, 0, 0);

		// Re-apply all adjustments at full resolution
		// We import applyFilters dynamically to avoid circular deps
		import('../utils/imageProcessing.js').then(({ applyFilters }) => {
			// Create a temporary store-like object for the export context
			const tempStore = {
				ctx: exportCtx,
				canvas: exportCanvas,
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
				tint: store.tint,
				sharpening: store.sharpening,
				noiseReduction: store.noiseReduction,
				activeFilter: store.activeFilter,
				rotation: store.rotation,
				maskLayers: store.maskLayers,
				showMaskOverlay: false, // never show overlay in export
			} as unknown as PhotoEditorStore;

			applyFilters(tempStore);

			const dataUrl = exportCanvas.toDataURL('image/jpeg', 0.95);
			const link = document.createElement('a');
			link.download = 'artimus-export.jpg';
			link.href = dataUrl;
			link.click();
		});
		return;
	}

	// Fallback: export the canvas at display resolution
	const link = document.createElement('a');
	link.download = 'artimus-export.jpg';
	link.href = canvas.toDataURL('image/jpeg', 0.95);
	link.click();
}

export function getCanvasCoordinates(event: PointerEvent | MouseEvent, canvas: HTMLCanvasElement) {
	const rect = canvas.getBoundingClientRect();
	const scaleX = canvas.width / rect.width;
	const scaleY = canvas.height / rect.height;

	return {
		x: (event.clientX - rect.left) * scaleX,
		y: (event.clientY - rect.top) * scaleY
	};
}
