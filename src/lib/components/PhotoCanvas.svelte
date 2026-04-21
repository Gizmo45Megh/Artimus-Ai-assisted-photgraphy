<script lang="ts">
	import type { PhotoEditorStore } from '../stores/photoEditor.svelte.js';
	import { startDrawing, draw, stopDrawing } from '../utils/drawingUtils.js';

	type Props = {
		store: PhotoEditorStore;
		onCanvasMount?: (canvas: HTMLCanvasElement) => void;
	};

	let { store, onCanvasMount }: Props = $props();

	let canvas: HTMLCanvasElement;
	let isPointerDown = $state(false);

	$effect(() => {
		if (canvas && onCanvasMount) {
			onCanvasMount(canvas);
		}
	});

	function handlePointerDown(event: PointerEvent) {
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
		if (isPointerDown && store.drawingMode) {
			// Prevent default behaviors during drawing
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
			class="max-h-[50vh] max-w-full rounded-sm border border-zinc-700/80 shadow-[0_0_40px_rgba(0,0,0,0.65)] sm:max-h-[60vh] lg:max-h-[min(72vh,720px)] cursor-{store.drawingMode
				? 'crosshair'
				: 'default'}"
			style="touch-action: {store.drawingMode ? 'none' : 'auto'};"
			onpointerdown={handlePointerDown}
			onpointermove={handlePointerMove}
			onpointerup={handlePointerUp}
			onpointercancel={handlePointerCancel}
			aria-label="Photo editing canvas"
		></canvas>
	</div>
</div>
