<script lang="ts">
	import type { PhotoEditorStore } from '../stores/photoEditor.svelte.js';
	import type { MaskStore } from '$lib/masks/maskStore.svelte.js';
	import type { BrushPoint } from '$lib/masks/maskTypes.js';
	import { startDrawing, draw, stopDrawing } from '../utils/drawingUtils.js';
	import { getCanvasCoordinates } from '../utils/canvasUtils.js';

	type Props = {
		store: PhotoEditorStore;
		maskStore: MaskStore;
		onCanvasMount?: (canvas: HTMLCanvasElement) => void;
		onUpdate?: () => void;
	};

	let { store, maskStore, onCanvasMount, onUpdate }: Props = $props();

	let canvas: HTMLCanvasElement;
	let isPointerDown = $state(false);

	// Mask painting state
	let currentBrushPoints: BrushPoint[] = [];
	let linearDragStart: { x: number; y: number } | null = null;

	$effect(() => {
		if (canvas && onCanvasMount) {
			onCanvasMount(canvas);
		}
	});

	function handlePointerDown(event: PointerEvent) {
		// Mask painting takes priority
		if (maskStore.maskEditMode && maskStore.activeLayer && canvas) {
			event.preventDefault();
			event.stopPropagation();
			isPointerDown = true;
			canvas.setPointerCapture(event.pointerId);

			const coords = getCanvasCoordinates(event, canvas);
			const nx = coords.x / canvas.width;
			const ny = coords.y / canvas.height;

			const mode = maskStore.maskEditMode;
			const activeId = maskStore.activeLayerId!;

			if (mode === 'brush') {
				currentBrushPoints = [{ x: nx, y: ny }];
			} else if (mode === 'gradient') {
				maskStore.setGradientCenter(activeId, nx, ny);
				onUpdate?.();
			} else if (mode === 'linear') {
				linearDragStart = { x: nx, y: ny };
			}
			return;
		}

		// Only handle drawing when in drawing mode
		if (!store.drawingMode) return;

		// Prevent default touch behaviors (scrolling, zooming, etc.)
		event.preventDefault();
		event.stopPropagation();

		isPointerDown = true;
		canvas.setPointerCapture(event.pointerId);
		startDrawing(event, store);
	}

	function handlePointerMove(event: PointerEvent) {
		if (!isPointerDown) return;

		// Mask painting
		if (maskStore.maskEditMode && maskStore.activeLayer && canvas) {
			event.preventDefault();
			event.stopPropagation();

			const coords = getCanvasCoordinates(event, canvas);
			const nx = coords.x / canvas.width;
			const ny = coords.y / canvas.height;

			if (maskStore.maskEditMode === 'brush') {
				currentBrushPoints.push({ x: nx, y: ny });
				// Live preview: commit partial stroke
				const activeId = maskStore.activeLayerId!;
				maskStore.addBrushStroke(activeId, {
					points: [{ x: nx, y: ny }],
					radius: maskStore.brushRadius,
					feather: maskStore.brushFeather,
					erase: maskStore.brushEraseMode
				});
				onUpdate?.();
			} else if (maskStore.maskEditMode === 'linear' && linearDragStart) {
				const activeId = maskStore.activeLayerId!;
				maskStore.setLinearPoints(activeId, linearDragStart, { x: nx, y: ny });
				onUpdate?.();
			}
			return;
		}

		// Drawing mode
		if (store.drawingMode) {
			event.preventDefault();
			event.stopPropagation();
			draw(event, store);
		}
	}

	function handlePointerUp(event: PointerEvent) {
		if (isPointerDown) {
			isPointerDown = false;
			try {
				canvas.releasePointerCapture(event.pointerId);
			} catch {
				// Ignore if pointer capture was already released
			}

			// Finalize mask painting
			if (maskStore.maskEditMode) {
				if (maskStore.maskEditMode === 'linear') {
					linearDragStart = null;
				}
				// Brush strokes already committed during move
				currentBrushPoints = [];
				return;
			}

			stopDrawing(store);
		}
	}

	function handlePointerCancel(event: PointerEvent) {
		if (isPointerDown) {
			isPointerDown = false;
			try {
				canvas.releasePointerCapture(event.pointerId);
			} catch {
				// Ignore if pointer capture was already released
			}
			stopDrawing(store);
		}
	}

	// Clean up any stale pointer captures when drawing mode changes
	$effect(() => {
		if (!store.drawingMode && isPointerDown) {
			isPointerDown = false;
			// Release all pointer captures
			if (canvas) {
				try {
					canvas.releasePointerCapture(1); // Common pointer ID
				} catch {
					// Ignore
				}
			}
			stopDrawing(store);
		}
	});
</script>

<div
	class="rounded-lg border border-zinc-800/90 bg-zinc-900/40 p-4 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)] sm:p-5"
>
	<div
		class="flex min-h-[200px] justify-center overflow-auto rounded-md border border-zinc-800 bg-[#050506] p-3 sm:min-h-[240px] sm:p-4"
	>
		<canvas
			bind:this={canvas}
			class="max-h-[50vh] max-w-full rounded-sm border border-zinc-700/80 shadow-[0_0_40px_rgba(0,0,0,0.65)] sm:max-h-[60vh] lg:max-h-[min(72vh,720px)] cursor-{store.drawingMode ||
			maskStore.maskEditMode
				? 'crosshair'
				: 'default'}"
			style="touch-action: {store.drawingMode || maskStore.maskEditMode ? 'none' : 'auto'};"
			onpointerdown={handlePointerDown}
			onpointermove={handlePointerMove}
			onpointerup={handlePointerUp}
			onpointercancel={handlePointerCancel}
			aria-label="Photo editing canvas"
		></canvas>
	</div>
</div>
