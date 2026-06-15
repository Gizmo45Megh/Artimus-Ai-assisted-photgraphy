<script lang="ts">
	import Button from './Button.svelte';
	type Props = {
		brushSize: number;
		brushColor: string;
		onUndo: () => void;
	};

	let { brushSize = $bindable(), brushColor = $bindable(), onUndo }: Props = $props();

	const presetColors = [
		'#000000',
		'#ffffff',
		'#ff0000',
		'#00ff00',
		'#0000ff',
		'#ffff00',
		'#ff00ff',
		'#00ffff',
		'#ff8000',
		'#8000ff',
		'#ff0080',
		'#80ff00',
		'#0080ff',
		'#ff8080',
		'#80ff80',
		'#8080ff'
	];
</script>

<div class="space-y-6">
	<!-- Drawing Tools Header -->
	<div class="flex items-center justify-between">
		<div>
			<h3 class="text-lg font-medium text-zinc-100">Brush</h3>
			<p class="mt-1 text-sm text-zinc-500">Draw mode activates while this tab is selected.</p>
		</div>
		<Button variant="secondary" size="sm" onclick={onUndo}>
			<svg class="mr-1 h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
				<path
					stroke-linecap="round"
					stroke-linejoin="round"
					stroke-width="2"
					d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6"
				/>
			</svg>
			Undo Drawing
		</Button>
	</div>

	<!-- Drawing Controls (always visible in draw tab) -->
	<div class="grid grid-cols-1 gap-6 md:grid-cols-2">
		<!-- Brush Size -->
		<div>
			<label for="brush-size-slider" class="mb-3 block text-sm font-medium text-zinc-400">
				Size
			</label>
			<div class="space-y-3">
				<input
					id="brush-size-slider"
					type="range"
					min="1"
					max="50"
					bind:value={brushSize}
					class="slider h-2 w-full cursor-pointer appearance-none rounded-lg bg-zinc-800"
				/>
				<div class="flex items-center justify-between">
					<span class="text-xs text-zinc-500">1px</span>
					<div class="flex items-center space-x-2">
						<div
							class="rounded-full border border-zinc-600"
							style="width: {Math.min(brushSize, 20)}px; height: {Math.min(
								brushSize,
								20
							)}px; background-color: {brushColor};"
						></div>
						<span class="text-sm font-medium text-zinc-200">{brushSize}px</span>
					</div>
					<span class="text-xs text-zinc-500">50px</span>
				</div>
			</div>
		</div>

		<!-- Color Picker -->
		<div>
			<label for="brush-color-picker" class="mb-3 block text-sm font-medium text-zinc-400">
				Color
			</label>
			<div class="space-y-3">
				<!-- Custom Color Picker -->
				<input
					id="brush-color-picker"
					type="color"
					bind:value={brushColor}
					class="h-12 w-full cursor-pointer rounded-lg border border-zinc-700 bg-zinc-900"
				/>

				<!-- Preset Colors -->
				<div class="grid grid-cols-8 gap-2">
					{#each presetColors as color (color)}
						<button
							class="h-8 w-8 rounded-lg border-2 transition-all hover:scale-110 {brushColor ===
							color
								? 'border-zinc-200 ring-2 ring-zinc-500/50'
								: 'border-zinc-700 hover:border-zinc-500'}"
							style="background-color: {color};"
							onclick={() => (brushColor = color)}
							aria-label="Select {color} color"
						></button>
					{/each}
				</div>
			</div>
		</div>
	</div>

	<!-- Drawing Instructions -->
	<div class="rounded-lg border border-zinc-800 bg-zinc-900/50 p-4">
		<div class="flex">
			<svg
				class="h-5 w-5 shrink-0 text-zinc-500"
				fill="none"
				stroke="currentColor"
				viewBox="0 0 24 24"
			>
				<path
					stroke-linecap="round"
					stroke-linejoin="round"
					stroke-width="2"
					d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
				/>
			</svg>
			<div class="ml-3">
				<p class="text-sm text-zinc-400">
					<strong class="text-zinc-200">Drawing on.</strong> Drag on the canvas. Switch tabs to exit
					draw mode.
				</p>
			</div>
		</div>
	</div>
</div>

<style>
	.slider::-webkit-slider-thumb {
		appearance: none;
		height: 18px;
		width: 18px;
		border-radius: 50%;
		background: #d4d4d8;
		cursor: pointer;
		border: 2px solid #18181b;
		box-shadow:
			0 0 0 1px rgba(255, 255, 255, 0.06),
			0 2px 8px rgba(0, 0, 0, 0.35);
	}

	.slider::-moz-range-thumb {
		height: 18px;
		width: 18px;
		border-radius: 50%;
		background: #d4d4d8;
		cursor: pointer;
		border: 2px solid #18181b;
		box-shadow:
			0 0 0 1px rgba(255, 255, 255, 0.06),
			0 2px 8px rgba(0, 0, 0, 0.35);
	}
</style>
