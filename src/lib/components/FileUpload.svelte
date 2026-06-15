<script lang="ts">
	interface Props {
		accept?: string;
		multiple?: boolean;
		class?: string;
		onUpload?: (files: File[]) => void;
	}

	let {
		accept = 'image/*,.cr2,.nef,.arw,.dng,.orf',
		multiple = false,
		class: className = '',
		onUpload
	}: Props = $props();

	let dragActive = $state(false);
	let fileInput: HTMLInputElement;

	function handleFileSelect(event: Event) {
		const target = event.target as HTMLInputElement;
		if (target.files) {
			handleFiles(Array.from(target.files));
		}
	}

	function handleFiles(files: File[]) {
		const imageFiles = files.filter(
			(file) => file.type.startsWith('image/') || file.name.match(/\.(cr2|nef|arw|dng|orf)$/i)
		);
		if (imageFiles.length > 0) {
			onUpload?.(imageFiles);
		}
	}

	function handleDrop(event: DragEvent) {
		event.preventDefault();
		dragActive = false;

		if (event.dataTransfer?.files) {
			handleFiles(Array.from(event.dataTransfer.files));
		}
	}

	function handleDragOver(event: DragEvent) {
		event.preventDefault();
	}

	function handleDragEnter(event: DragEvent) {
		event.preventDefault();
		dragActive = true;
	}

	function handleDragLeave(event: DragEvent) {
		event.preventDefault();
		if (!(event.currentTarget as Element)?.contains(event.relatedTarget as Node)) {
			dragActive = false;
		}
	}
</script>

<div
	class="relative rounded-lg border-2 border-dashed p-8 text-center transition-colors {dragActive
		? 'border-zinc-500 bg-zinc-900/80'
		: 'border-zinc-700 hover:border-zinc-500'} {className}"
	ondrop={handleDrop}
	ondragover={handleDragOver}
	ondragenter={handleDragEnter}
	ondragleave={handleDragLeave}
	role="button"
	tabindex="0"
	onclick={() => fileInput.click()}
	onkeydown={(e) => e.key === 'Enter' && fileInput.click()}
>
	<input
		bind:this={fileInput}
		type="file"
		{accept}
		{multiple}
		onchange={handleFileSelect}
		class="hidden"
	/>

	<div class="space-y-4">
		<div class="flex justify-center">
			<div
				class="flex h-16 w-16 items-center justify-center rounded-full border border-zinc-800 bg-zinc-900/60 {dragActive
					? 'border-zinc-600'
					: ''}"
			>
				<svg
					class="h-8 w-8 text-zinc-500 {dragActive ? 'text-zinc-300' : ''}"
					fill="none"
					stroke="currentColor"
					viewBox="0 0 24 24"
				>
					<path
						stroke-linecap="round"
						stroke-linejoin="round"
						stroke-width="2"
						d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
					/>
				</svg>
			</div>
		</div>

		<div>
			<p class="text-lg font-medium text-zinc-200">
				{dragActive ? 'Drop images here' : 'Import a photo'}
			</p>
			<p class="mt-1 text-sm text-zinc-500">Drag and drop or click to browse</p>
			<p class="mt-2 text-xs text-zinc-600">JPG, PNG, WebP, RAW (CR2, NEF, ARW, DNG)</p>
		</div>
	</div>
</div>
