<script lang="ts">
	import type { PhotoEditorStore } from '$lib/stores/photoEditor.svelte.js';
	import { analyzeImage } from '$lib/utils/imageAnalysis.js';
	import { parseAndClampAiEditResponse, type AppliedAiEditSettings } from '$lib/ai/aiEdit.js';

	type Props = {
		store: PhotoEditorStore;
		onApplied: () => void;
	};

	let { store, onApplied }: Props = $props();

	let prompt = $state('');
	let loading = $state(false);
	let error = $state('');
	let showPrompt = $state(false);

	async function runAnalysis(customPrompt = '') {
		error = '';

		const ctx = store.ctx;
		const canvas = store.canvas;
		if (!ctx || !canvas) {
			error = 'Load an image first.';
			return;
		}

		const analysis = analyzeImage(ctx, canvas);
		if (!analysis) {
			error = 'Could not analyze image.';
			return;
		}

		store.setImageAnalysis(analysis);

		const currentSettings: Partial<AppliedAiEditSettings> = {
			exposure:        store.exposure,
			contrast:        store.contrast,
			highlights:      store.highlights,
			shadows:         store.shadows,
			whites:          store.whites,
			blacks:          store.blacks,
			temperature:     store.temperature,
			tint:            store.tint,
			saturation:      store.saturation,
			vibrance:        store.vibrance,
			clarity:         store.clarity,
			dehaze:          store.dehaze,
			sharpening:      store.sharpening,
			noiseReduction:  store.noiseReduction
		};

		loading = true;
		try {
			const res = await fetch('/api/ai-edit', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ prompt: customPrompt, analysis, currentSettings })
			});

			const data: unknown = await res.json().catch(() => ({}));
			if (!res.ok) {
				const msg =
					typeof data === 'object' && data !== null && 'error' in data &&
					typeof (data as { error: unknown }).error === 'string'
						? (data as { error: string }).error
						: 'Request failed';
				error = msg;
				return;
			}

			if (
				typeof data !== 'object' || data === null ||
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
				error = 'No changes suggested. Try a different prompt.';
				return;
			}

			// Apply all returned settings
			for (const k of keys) {
				const v = settings[k];
				if (typeof v !== 'number') continue;
				switch (k) {
					case 'exposure':       store.exposure = v; break;
					case 'contrast':       store.contrast = v; break;
					case 'highlights':     store.highlights = v; break;
					case 'shadows':        store.shadows = v; break;
					case 'whites':         store.whites = v; break;
					case 'blacks':         store.blacks = v; break;
					case 'temperature':    store.temperature = v; break;
					case 'tint':           store.tint = v; break;
					case 'saturation':     store.saturation = v; break;
					case 'vibrance':       store.vibrance = v; break;
					case 'clarity':        store.clarity = v; break;
					case 'dehaze':         store.dehaze = v; break;
					case 'sharpening':     store.sharpening = v; break;
					case 'noiseReduction': store.noiseReduction = v; break;
				}
			}

			// Store reasoning
			const r = (data as { reasoning?: unknown }).reasoning;
			store.setAiReasoning(typeof r === 'string' ? r : '');

			onApplied();
		} catch {
			error = 'Network error.';
		} finally {
			loading = false;
		}
	}
</script>

<div class="ai-panel">
	<!-- Header -->
	<div class="ai-header">
		<span class="ai-label">AI EDIT</span>
		<span class="ai-badge">Smart Analyze</span>
	</div>

	<!-- Auto Analyze Button -->
	<button
		class="analyze-btn"
		disabled={loading}
		onclick={() => runAnalysis('')}
		type="button"
		id="ai-auto-analyze-btn"
	>
		{#if loading}
			<span class="spinner"></span> Analyzing…
		{:else}
			<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
				<circle cx="11" cy="11" r="8"/>
				<path d="m21 21-4.35-4.35"/>
			</svg>
			Auto Analyze
		{/if}
	</button>

	<!-- AI Reasoning Display -->
	{#if store.aiReasoning}
		<p class="reasoning-text">{store.aiReasoning}</p>
	{/if}

	<!-- Scene type badge from analysis -->
	{#if store.imageAnalysis}
		<div class="scene-badges">
			<span class="scene-badge scene-{store.imageAnalysis.sceneType}">
				{store.imageAnalysis.sceneType.toUpperCase()}
			</span>
			{#if store.imageAnalysis.noiseScore > 0.35}
				<span class="scene-badge badge-warn">NOISY</span>
			{/if}
			{#if store.imageAnalysis.sharpnessScore < 0.3}
				<span class="scene-badge badge-warn">SOFT</span>
			{/if}
			{#if store.imageAnalysis.hazeScore > 0.35}
				<span class="scene-badge badge-info">HAZE</span>
			{/if}
		</div>
	{/if}

	<!-- Manual Override -->
	<button
		class="prompt-toggle"
		onclick={() => showPrompt = !showPrompt}
		type="button"
	>
		{showPrompt ? '▲' : '▼'} Manual override
	</button>

	{#if showPrompt}
		<textarea
			id="ai-prompt-input"
			rows={2}
			bind:value={prompt}
			disabled={loading}
			placeholder="e.g. cinematic teal, moody shadows, keep skin warm"
			class="prompt-area"
		></textarea>
		<button
			class="apply-btn"
			disabled={loading || !prompt.trim()}
			onclick={() => runAnalysis(prompt.trim())}
			type="button"
		>
			Apply with prompt
		</button>
	{/if}

	{#if error}
		<p class="error-text">{error}</p>
	{/if}
</div>

<style>
	.ai-panel {
		padding: 10px;
		border-bottom: 1px solid var(--lr-border);
	}
	.ai-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-bottom: 8px;
	}
	.ai-label {
		font-size: 10px;
		font-weight: 600;
		letter-spacing: 0.1em;
		color: var(--lr-text-dim);
	}
	.ai-badge {
		font-size: 9px;
		color: var(--lr-accent);
		border: 1px solid var(--lr-accent-dim);
		padding: 1px 5px;
		border-radius: 3px;
	}
	.analyze-btn {
		width: 100%;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 6px;
		background: var(--lr-accent);
		color: #1a1a1a;
		border: none;
		border-radius: 3px;
		padding: 7px 12px;
		font-size: 11px;
		font-weight: 600;
		cursor: pointer;
		transition: opacity 0.15s, background 0.15s;
	}
	.analyze-btn:hover:not(:disabled) { background: #d9b85c; }
	.analyze-btn:disabled { opacity: 0.5; cursor: default; }

	.reasoning-text {
		margin-top: 7px;
		font-size: 10px;
		color: var(--lr-text);
		line-height: 1.5;
		background: rgba(200,168,75,0.08);
		border-left: 2px solid var(--lr-accent-dim);
		padding: 4px 7px;
		border-radius: 0 2px 2px 0;
	}

	.scene-badges {
		display: flex;
		gap: 4px;
		flex-wrap: wrap;
		margin-top: 6px;
	}
	.scene-badge {
		font-size: 9px;
		font-weight: 700;
		padding: 1px 5px;
		border-radius: 2px;
		letter-spacing: 0.06em;
	}
	.scene-portrait  { background: rgba(200,100,80,0.25);  color: #e09080; border: 1px solid rgba(200,100,80,0.4); }
	.scene-landscape { background: rgba(80,160,80,0.2);    color: #80c080; border: 1px solid rgba(80,160,80,0.4); }
	.scene-nightlife { background: rgba(100,80,180,0.25);  color: #a090e0; border: 1px solid rgba(100,80,180,0.4); }
	.scene-product   { background: rgba(160,160,160,0.15); color: #a0a0a0; border: 1px solid rgba(160,160,160,0.3); }
	.scene-abstract  { background: rgba(200,168,75,0.15);  color: #c8a84b; border: 1px solid rgba(200,168,75,0.3); }
	.badge-warn { background: rgba(210,136,58,0.2); color: #d9883a; border: 1px solid rgba(210,136,58,0.4); }
	.badge-info { background: rgba(58,136,210,0.2); color: #6aacdc; border: 1px solid rgba(58,136,210,0.4); }

	.prompt-toggle {
		margin-top: 8px;
		background: none;
		border: none;
		color: var(--lr-text-dim);
		font-size: 10px;
		cursor: pointer;
		padding: 0;
	}
	.prompt-toggle:hover { color: var(--lr-text); }

	.prompt-area {
		width: 100%;
		margin-top: 5px;
		background: #111;
		border: 1px solid var(--lr-border);
		border-radius: 3px;
		color: var(--lr-text-bright);
		font-size: 11px;
		padding: 6px 8px;
		resize: none;
		outline: none;
	}
	.prompt-area:focus { border-color: var(--lr-accent-dim); }

	.apply-btn {
		margin-top: 5px;
		width: 100%;
		background: var(--lr-panel-header);
		border: 1px solid var(--lr-border);
		color: var(--lr-text);
		border-radius: 3px;
		padding: 5px;
		font-size: 11px;
		cursor: pointer;
	}
	.apply-btn:hover:not(:disabled) { border-color: var(--lr-accent-dim); color: var(--lr-text-bright); }
	.apply-btn:disabled { opacity: 0.4; cursor: default; }

	.error-text {
		margin-top: 5px;
		font-size: 10px;
		color: var(--lr-danger);
	}

	.spinner {
		display: inline-block;
		width: 10px;
		height: 10px;
		border: 2px solid rgba(0,0,0,0.3);
		border-top-color: #1a1a1a;
		border-radius: 50%;
		animation: spin 0.6s linear infinite;
	}
	@keyframes spin { to { transform: rotate(360deg); } }
</style>
