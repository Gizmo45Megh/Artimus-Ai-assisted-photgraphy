<script lang="ts">
	import type { PhotoEditorStore } from '$lib/stores/photoEditor.svelte.js';
	import { analyzeImage } from '$lib/utils/imageAnalysis.js';
	import { parseAndClampAiEditResponse, type AppliedAiEditSettings } from '$lib/ai/aiEdit.js';
	import { validateVisionReport } from '$lib/ai/visionAnalyze.js';

	type Props = {
		store: PhotoEditorStore;
		onApplied: () => void;
	};

	let { store, onApplied }: Props = $props();

	let prompt = $state('');
	let loading = $state(false);
	let error = $state('');
	let statusText = $state('');

	/**
	 * Single unified pipeline:
	 *   1. Compute client-side pixel stats
	 *   2. Send image to OpenRouter vision (silent, automatic)
	 *   3. Merge vision report + pixel stats into enriched analysis
	 *   4. Call existing Groq endpoint with the enriched context + user prompt
	 *   5. Apply slider values
	 *
	 * If vision fails, gracefully falls back to pixel-stats-only (existing behavior).
	 */
	async function runSmartEdit() {
		error = '';
		statusText = '';

		const canvas = store.canvas;
		const ctx = store.ctx;
		if (!canvas || !ctx) {
			error = 'Load an image first.';
			return;
		}

		loading = true;

		try {
			// ── Step 1: Client-side pixel analysis (instant, always works) ────
			statusText = 'Reading image…';
			const clientAnalysis = analyzeImage(ctx, canvas);
			if (clientAnalysis) {
				store.setImageAnalysis(clientAnalysis);
			}

			// ── Step 2: Vision analysis via OpenRouter (silent, best-effort) ──
			let visionReport = null;
			statusText = 'Understanding image…';

			try {
				const base64Image = canvas.toDataURL('image/jpeg', 0.7);
				const visionRes = await fetch('/api/vision-analyze', {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ image: base64Image })
				});

				if (visionRes.ok) {
					const visionData: unknown = await visionRes.json().catch(() => ({}));
					const rawReport = (visionData as { report?: unknown }).report;
					const validated = validateVisionReport(rawReport);
					if (validated) {
						visionReport = validated;
						store.setVisionReport(validated);
					}
				}
				// If vision fails (429, 503, timeout) — we silently continue without it.
				// The user never sees the failure, they just get stats-only analysis.
			} catch {
				// Vision network error — silently fall back
			}

			// ── Step 3: Build enriched analysis + smart prompt ────────────────
			statusText = 'Generating edits…';

			const enrichedAnalysis = {
				...(clientAnalysis || {}),
				...(visionReport ? { visionReport } : {})
			};

			// Build a composite prompt: user intent + vision context
			let finalPrompt = prompt.trim();
			if (visionReport) {
				const visionContext = [
					`Scene: ${visionReport.scene_type}`,
					`Subject: ${visionReport.main_subject}`,
					visionReport.top_priority_edits.length > 0
						? `Priority fixes: ${visionReport.top_priority_edits.join(', ')}`
						: null,
					`Style: ${visionReport.style_recommendation}`,
					visionReport.preserve.length > 0
						? `Preserve: ${visionReport.preserve.join(', ')}`
						: null,
					[...visionReport.lighting_issues, ...visionReport.quality_issues, ...visionReport.color_issues].length > 0
						? `Issues: ${[...visionReport.lighting_issues, ...visionReport.quality_issues, ...visionReport.color_issues].join(', ')}`
						: null
				].filter(Boolean).join('. ');

				if (finalPrompt) {
					finalPrompt = `User wants: "${finalPrompt}". Vision analysis: ${visionContext}`;
				} else {
					finalPrompt = `Apply professional corrections. Vision analysis: ${visionContext}`;
				}
			} else if (!finalPrompt) {
				finalPrompt = '';  // empty = auto-analyze mode in existing Groq route
			}

			const currentSettings: Partial<AppliedAiEditSettings> = {
				exposure: store.exposure, contrast: store.contrast,
				highlights: store.highlights, shadows: store.shadows,
				whites: store.whites, blacks: store.blacks,
				temperature: store.temperature, tint: store.tint,
				saturation: store.saturation, vibrance: store.vibrance,
				clarity: store.clarity, dehaze: store.dehaze,
				sharpening: store.sharpening, noiseReduction: store.noiseReduction
			};

			// ── Step 4: Call existing Groq endpoint ──────────────────────────
			const editRes = await fetch('/api/ai-edit', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					prompt: finalPrompt,
					analysis: enrichedAnalysis,
					currentSettings
				})
			});

			const editData: unknown = await editRes.json().catch(() => ({}));
			if (!editRes.ok) {
				const msg =
					typeof editData === 'object' && editData !== null && 'error' in editData &&
					typeof (editData as { error: unknown }).error === 'string'
						? (editData as { error: string }).error
						: 'AI editing failed';
				error = msg;
				return;
			}

			if (
				typeof editData !== 'object' || editData === null ||
				!('settings' in editData) ||
				typeof (editData as { settings: unknown }).settings !== 'object' ||
				(editData as { settings: unknown }).settings === null
			) {
				error = 'Unexpected response from AI.';
				return;
			}

			// ── Step 5: Apply slider values ──────────────────────────────────
			const settings = parseAndClampAiEditResponse((editData as { settings: unknown }).settings);
			const keys = Object.keys(settings) as (keyof AppliedAiEditSettings)[];
			if (keys.length === 0) {
				error = 'No changes suggested. Try a different prompt.';
				return;
			}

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

			const r = (editData as { reasoning?: unknown }).reasoning;
			store.setAiReasoning(typeof r === 'string' ? r : '');

			statusText = '';
			onApplied();
		} catch {
			error = 'Network error.';
		} finally {
			loading = false;
			statusText = '';
		}
	}

	function handleKeydown(e: KeyboardEvent) {
		if (e.key === 'Enter' && !e.shiftKey && !loading) {
			e.preventDefault();
			runSmartEdit();
		}
	}
</script>

<div class="ai-panel">
	<!-- Header -->
	<div class="ai-header">
		<span class="ai-label">AI EDIT</span>
		<span class="ai-badge">Vision + AI</span>
	</div>

	<!-- Single prompt input -->
	<div class="prompt-wrap">
		<textarea
			id="ai-prompt-input"
			rows={2}
			bind:value={prompt}
			disabled={loading}
			placeholder="Describe what you want — e.g. &quot;make it cinematic&quot;, &quot;warm golden hour&quot;, or leave empty for auto-fix"
			class="prompt-area"
			onkeydown={handleKeydown}
		></textarea>
		<button
			class="smart-btn"
			disabled={loading}
			onclick={() => runSmartEdit()}
			type="button"
			id="ai-smart-edit-btn"
		>
			{#if loading}
				<span class="spinner"></span>
				{statusText || 'Processing…'}
			{:else}
				<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
					<path d="M13 10V3L4 14h7v7l9-11h-7z"/>
				</svg>
				Smart Edit
			{/if}
		</button>
	</div>

	<!-- AI Reasoning Display -->
	{#if store.aiReasoning}
		<p class="reasoning-text">{store.aiReasoning}</p>
	{/if}

	<!-- Scene info (shown after analysis, informational only) -->
	{#if store.visionReport}
		<div class="vision-summary">
			<div class="vs-row">
				<span class="vs-scene">{store.visionReport.scene_type}</span>
				<span class="vs-subject">{store.visionReport.main_subject}</span>
				<span class="vs-conf" title="Vision confidence">{Math.round(store.visionReport.confidence * 100)}%</span>
			</div>
			{#if store.visionReport.top_priority_edits.length > 0}
				<div class="vs-tags">
					{#each store.visionReport.top_priority_edits.slice(0, 4) as edit}
						<span class="vs-tag">{edit}</span>
					{/each}
				</div>
			{/if}
		</div>
	{:else if store.imageAnalysis}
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
		color: #6aacdc;
		border: 1px solid rgba(106,172,220,0.3);
		padding: 1px 5px;
		border-radius: 3px;
	}

	.prompt-wrap {
		display: flex;
		flex-direction: column;
		gap: 5px;
	}

	.prompt-area {
		width: 100%;
		background: #111;
		border: 1px solid var(--lr-border);
		border-radius: 3px;
		color: var(--lr-text-bright);
		font-size: 11px;
		padding: 7px 8px;
		resize: none;
		outline: none;
		line-height: 1.4;
		font-family: inherit;
	}
	.prompt-area:focus { border-color: var(--lr-accent-dim); }
	.prompt-area::placeholder { color: #555; }

	.smart-btn {
		width: 100%;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 6px;
		background: linear-gradient(135deg, #c8a84b 0%, #a88030 100%);
		color: #1a1a1a;
		border: none;
		border-radius: 3px;
		padding: 8px 12px;
		font-size: 11px;
		font-weight: 600;
		cursor: pointer;
		transition: opacity 0.15s, filter 0.15s;
	}
	.smart-btn:hover:not(:disabled) { filter: brightness(1.1); }
	.smart-btn:disabled { opacity: 0.6; cursor: default; }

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

	/* Vision summary — compact post-analysis info */
	.vision-summary {
		margin-top: 6px;
		padding: 5px 7px;
		background: rgba(106,172,220,0.05);
		border: 1px solid rgba(106,172,220,0.12);
		border-radius: 3px;
	}
	.vs-row {
		display: flex;
		align-items: center;
		gap: 6px;
		font-size: 10px;
	}
	.vs-scene {
		font-weight: 600;
		color: #6aacdc;
		text-transform: uppercase;
		font-size: 9px;
		letter-spacing: 0.05em;
	}
	.vs-subject {
		color: var(--lr-text);
		flex: 1;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.vs-conf {
		font-size: 9px;
		color: var(--lr-text-dim);
	}
	.vs-tags {
		display: flex;
		flex-wrap: wrap;
		gap: 3px;
		margin-top: 4px;
	}
	.vs-tag {
		font-size: 9px;
		padding: 1px 5px;
		border-radius: 2px;
		background: rgba(210,136,58,0.12);
		color: #d9883a;
		border: 1px solid rgba(210,136,58,0.25);
	}

	/* Pixel-stats badges (fallback when vision isn't available) */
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
