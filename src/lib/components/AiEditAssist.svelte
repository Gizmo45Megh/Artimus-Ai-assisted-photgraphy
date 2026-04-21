<script lang="ts">
	import type { PhotoEditorStore } from '$lib/stores/photoEditor.svelte.js';
	import { collectImageStats } from '$lib/utils/imageStats.js';
	import { parseAndClampAiEditResponse, type AppliedAiEditSettings } from '$lib/ai/aiEdit.js';
	import Button from './Button.svelte';

	type Props = {
		store: PhotoEditorStore;
		onApplied: () => void;
	};

	let { store, onApplied }: Props = $props();

	let prompt = $state('');
	let loading = $state(false);
	let error = $state('');

	async function runAiEdit() {
		error = '';
		const stats = collectImageStats(store);
		if (!stats) {
			error = 'Load an image before using AI assist.';
			return;
		}
		const q = prompt.trim();
		if (!q) {
			error = 'Describe the look you want.';
			return;
		}

		loading = true;
		try {
			const currentSettings: Partial<AppliedAiEditSettings> = {
				exposure: store.exposure,
				contrast: store.contrast,
				highlights: store.highlights,
				shadows: store.shadows,
				whites: store.whites,
				blacks: store.blacks,
				temperature: store.temperature,
				tint: store.tint,
				saturation: store.saturation,
				vibrance: store.vibrance,
				clarity: store.clarity,
				dehaze: store.dehaze
			};

			const res = await fetch('/api/ai-edit', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ prompt: q, stats, currentSettings })
			});

			const data: unknown = await res.json().catch(() => ({}));
			if (!res.ok) {
				const msg =
					typeof data === 'object' &&
					data !== null &&
					'error' in data &&
					typeof (data as { error: unknown }).error === 'string'
						? (data as { error: string }).error
						: 'Request failed';
				error = msg;
				return;
			}

			if (
				typeof data !== 'object' ||
				data === null ||
				!('settings' in data) ||
				typeof (data as { settings: unknown }).settings !== 'object' ||
				(data as { settings: unknown }).settings === null
			) {
				error = 'Unexpected response from AI.';
				return;
			}

			const settings = parseAndClampAiEditResponse((data as { settings: unknown }).settings);
			const keys = Object.keys(settings) as (keyof AppliedAiEditSettings)[];
			if (keys.length === 0) {
				error = 'No usable slider values returned. Try a different prompt.';
				return;
			}

			for (const k of keys) {
				const v = settings[k];
				if (typeof v === 'number') {
					switch (k) {
						case 'exposure':
							store.exposure = v;
							break;
						case 'contrast':
							store.contrast = v;
							break;
						case 'highlights':
							store.highlights = v;
							break;
						case 'shadows':
							store.shadows = v;
							break;
						case 'whites':
							store.whites = v;
							break;
						case 'blacks':
							store.blacks = v;
							break;
						case 'temperature':
							store.temperature = v;
							break;
						case 'tint':
							store.tint = v;
							break;
						case 'saturation':
							store.saturation = v;
							break;
						case 'vibrance':
							store.vibrance = v;
							break;
						case 'clarity':
							store.clarity = v;
							break;
						case 'dehaze':
							store.dehaze = v;
							break;
					}
				}
			}

			onApplied();
		} catch {
			error = 'Network error.';
		} finally {
			loading = false;
		}
	}
</script>

<div
	class="mb-6 rounded-lg border border-zinc-700/80 bg-zinc-900/60 p-4 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)]"
>
	<div class="mb-2 flex items-center justify-between gap-2">
		<h3 class="text-xs font-semibold tracking-[0.12em] text-zinc-400 uppercase">AI edit</h3>
		<span class="text-[10px] text-zinc-500">Stats only · JSON sliders</span>
	</div>
	<label for="ai-edit-prompt" class="mb-1.5 block text-xs text-zinc-400">Describe the look</label>
	<textarea
		id="ai-edit-prompt"
		rows="2"
		bind:value={prompt}
		disabled={loading}
		placeholder="e.g. lift shadows, cool cinematic grade, gentle contrast"
		class="mb-3 w-full resize-none rounded-md border border-zinc-700/90 bg-zinc-950/80 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-zinc-500 focus:ring-1 focus:ring-zinc-500/40 focus:outline-none"
	></textarea>
	<div class="flex flex-wrap items-center gap-2">
		<Button variant="primary" size="sm" disabled={loading} onclick={runAiEdit} type="button">
			{loading ? 'Working…' : 'Apply AI edit'}
		</Button>
		{#if error}
			<p class="text-xs text-red-400/90">{error}</p>
		{/if}
	</div>
	<p class="mt-2 text-[10px] leading-relaxed text-zinc-600">
		Sends your text plus compact image metrics (histogram, RGB means, clipping estimates) to the server
		API. Set <code class="rounded bg-zinc-800 px-1 text-zinc-400">GROQ_API_KEY</code> in
		<code class="rounded bg-zinc-800 px-1 text-zinc-400">.env</code> (optional:
		<code class="rounded bg-zinc-800 px-1 text-zinc-400">GROQ_MODEL</code>) for live results.
	</p>
</div>
