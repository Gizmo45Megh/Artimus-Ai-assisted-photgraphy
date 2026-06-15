<script lang="ts">
	import type { PhotoEditorStore } from '$lib/stores/photoEditor.svelte.js';
	import { analyzeImage } from '$lib/utils/imageAnalysis.js';
	import { parseAndClampAiEditResponse, type AppliedAiEditSettings } from '$lib/ai/aiEdit.js';
	import { validateVisionReport } from '$lib/ai/visionAnalyze.js';
	import { mapPlanToSliders, formatReasoning, type AiEditPlan } from '$lib/ai/aiEditPlan.js';

	type Props = {
		store: PhotoEditorStore;
		onApplied: () => void;
	};

	let { store, onApplied }: Props = $props();

	let prompt = $state('');
	let loading = $state(false);
	let error = $state('');
	let statusText = $state('');
	let showChangelog = $state(false);

	/** Compute a changelog of what AI changed */
	function getChangelog(): { key: string; value: number }[] {
		const applied = store.aiAppliedSliders;
		if (!applied) return [];
		return (Object.entries(applied) as [string, number][])
			.filter(([, v]) => typeof v === 'number' && v !== 0)
			.map(([key, value]) => ({ key, value }));
	}

	/** Apply slider values from a partial settings object */
	function applySliders(settings: Partial<AppliedAiEditSettings>) {
		const keys = Object.keys(settings) as (keyof AppliedAiEditSettings)[];
		for (const k of keys) {
			const v = settings[k];
			if (typeof v !== 'number') continue;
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
				case 'sharpening':
					store.sharpening = v;
					break;
				case 'noiseReduction':
					store.noiseReduction = v;
					break;
			}
		}
	}

	/**
	 * Full cinematic edit pipeline:
	 *   1. Client-side pixel analysis
	 *   2. Send image + prompt + analysis to /api/ai-cinematic-edit (Gemini 2.5 Flash)
	 *   3. Parse AiEditPlan, map to sliders, apply
	 *   4. Fallback to legacy /api/ai-edit if cinematic endpoint fails
	 */
	async function runCinematicEdit() {
		error = '';
		statusText = '';
		showChangelog = false;

		const canvas = store.canvas;
		const ctx = store.ctx;
		if (!canvas || !ctx) {
			error = 'Load an image first.';
			return;
		}

		loading = true;
		store.setAiStatus('analyzing');

		try {
			// ── Step 1: Client-side pixel analysis ────────────────────────
			statusText = 'Reading image…';
			const clientAnalysis = analyzeImage(ctx, canvas);
			if (clientAnalysis) {
				store.setImageAnalysis(clientAnalysis);
			}

			// ── Step 2: Get base64 image for vision ──────────────────────
			statusText = 'Preparing image…';
			const base64Image = canvas.toDataURL('image/jpeg', 0.7);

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
				dehaze: store.dehaze,
				sharpening: store.sharpening,
				noiseReduction: store.noiseReduction
			};

			// ── Step 3: Try cinematic endpoint (Gemini vision) ───────────
			statusText = 'AI analyzing & generating edit plan…';
			store.setAiStatus('generating');

			let plan: AiEditPlan | null = null;
			let usedFallback = false;

			try {
				const res = await fetch('/api/ai-cinematic-edit', {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({
						prompt: prompt.trim() || 'make it cinematic',
						image: base64Image,
						analysis: clientAnalysis || {},
						currentSettings
					})
				});

				if (res.ok) {
					const data = (await res.json()) as { plan?: AiEditPlan; provider?: string };
					if (data.plan) {
						plan = data.plan;
						store.setAiProvider(data.provider || 'openrouter');
					}
				}
			} catch {
				// Cinematic endpoint failed — try fallback
			}

			// ── Step 4: Fallback to legacy endpoint ──────────────────────
			if (!plan) {
				statusText = 'Trying fallback…';
				usedFallback = true;

				// Also try vision analysis separately
				try {
					const visionRes = await fetch('/api/vision-analyze', {
						method: 'POST',
						headers: { 'Content-Type': 'application/json' },
						body: JSON.stringify({ image: base64Image })
					});
					if (visionRes.ok) {
						const visionData = (await visionRes.json()) as { report?: unknown };
						const validated = validateVisionReport(visionData.report);
						if (validated) {
							store.setVisionReport(validated);
						}
					}
				} catch {
					// Vision failed silently
				}

				// Build enriched prompt for fallback
				let fallbackPrompt = prompt.trim() || 'make it cinematic';
				const vr = store.visionReport;
				if (vr) {
					const ctx2 = [
						`Scene: ${vr.scene_type}`,
						`Subject: ${vr.main_subject}`,
						vr.top_priority_edits.length > 0
							? `Priority: ${vr.top_priority_edits.join(', ')}`
							: null,
						`Style: ${vr.style_recommendation}`
					]
						.filter(Boolean)
						.join('. ');
					fallbackPrompt = `User wants: "${fallbackPrompt}". Vision: ${ctx2}`;
				}

				try {
					const editRes = await fetch('/api/ai-edit', {
						method: 'POST',
						headers: { 'Content-Type': 'application/json' },
						body: JSON.stringify({
							prompt: fallbackPrompt,
							analysis: {
								...(clientAnalysis || {}),
								...(store.visionReport ? { visionReport: store.visionReport } : {})
							},
							currentSettings
						})
					});

					if (editRes.ok) {
						const editData = (await editRes.json()) as { settings?: unknown; reasoning?: unknown };
						if (editData.settings && typeof editData.settings === 'object') {
							const settings = parseAndClampAiEditResponse(editData.settings);
							const keys = Object.keys(settings) as (keyof AppliedAiEditSettings)[];
							if (keys.length > 0) {
								applySliders(settings);
								store.setAiAppliedSliders(settings);
								store.setAiStatus('applied');
								store.setAiProvider('groq (fallback)');
								const r = editData.reasoning;
								store.setAiReasoning(typeof r === 'string' ? r : '');
								statusText = '';
								onApplied();
								return;
							}
						}
					}
				} catch {
					// Fallback also failed
				}

				if (usedFallback) {
					error = 'AI editing failed. Please try again.';
					store.setAiStatus('error');
					return;
				}
			}

			// ── Step 5: Apply the cinematic plan ─────────────────────────
			if (plan) {
				const sliders = mapPlanToSliders(plan);
				const keys = Object.keys(sliders) as (keyof AppliedAiEditSettings)[];

				if (keys.length === 0) {
					error = 'AI found no changes needed. Try a different prompt.';
					store.setAiStatus('idle');
					return;
				}

				applySliders(sliders);
				store.setAiEditPlan(plan);
				store.setAiAppliedSliders(sliders);
				store.setAiReasoning(formatReasoning(plan));
				store.setAiStatus('applied');
				showChangelog = true;

				statusText = '';
				onApplied();
			}
		} catch {
			error = 'Network error.';
			store.setAiStatus('error');
		} finally {
			loading = false;
			statusText = '';
		}
	}

	/** Re-run AI with current state as baseline */
	function rerunAi() {
		runCinematicEdit();
	}

	/** Reset sliders to the last AI-applied values */
	function resetToAi() {
		const applied = store.aiAppliedSliders;
		if (applied && Object.keys(applied).length > 0) {
			applySliders(applied);
			onApplied();
		}
	}

	function handleKeydown(e: KeyboardEvent) {
		if (e.key === 'Enter' && !e.shiftKey && !loading) {
			e.preventDefault();
			runCinematicEdit();
		}
	}

	function fmtVal(v: number): string {
		return v > 0 ? `+${v}` : `${v}`;
	}

	function fmtKey(k: string): string {
		return k.replace(/([A-Z])/g, ' $1').replace(/^./, (s) => s.toUpperCase());
	}
</script>

<div class="ai-panel">
	<!-- Header -->
	<div class="ai-header">
		<span class="ai-label">AI CINEMATIC EDIT</span>
		<div class="ai-badges">
			{#if store.aiStatus === 'applied'}
				<span class="ai-badge ai-badge-applied">✓ AI Applied</span>
			{/if}
			{#if store.aiProvider}
				<span class="ai-badge">{store.aiProvider}</span>
			{:else}
				<span class="ai-badge">Gemini 2.5 Flash</span>
			{/if}
		</div>
	</div>

	<!-- Prompt input -->
	<div class="prompt-wrap">
		<textarea
			id="ai-prompt-input"
			rows={2}
			bind:value={prompt}
			disabled={loading}
			placeholder="Describe your style, e.g. make it cinematic, warm golden hour, or leave empty for auto-fix"
			class="prompt-area"
			onkeydown={handleKeydown}
		></textarea>
		<div class="btn-row">
			<button
				class="smart-btn"
				disabled={loading}
				onclick={() => runCinematicEdit()}
				type="button"
				id="ai-smart-edit-btn"
			>
				{#if loading}
					<span class="spinner"></span>
					{statusText || 'Processing…'}
				{:else}
					<svg
						width="14"
						height="14"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
					>
						<path d="M13 10V3L4 14h7v7l9-11h-7z" />
					</svg>
					Smart Edit
				{/if}
			</button>
			{#if store.aiStatus === 'applied'}
				<button
					class="action-btn rerun-btn"
					onclick={rerunAi}
					disabled={loading}
					type="button"
					id="ai-rerun-btn"
					title="Re-run AI edit"
				>
					<svg
						width="12"
						height="12"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
						><path d="M1 4v6h6" /><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" /></svg
					>
					Re-run
				</button>
				<button
					class="action-btn reset-ai-btn"
					onclick={resetToAi}
					disabled={loading}
					type="button"
					id="ai-reset-btn"
					title="Reset to AI values"
				>
					<svg
						width="12"
						height="12"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2"><path d="M9 14l-4-4 4-4" /><path d="M5 10h11a4 4 0 0 1 0 8h-1" /></svg
					>
					Reset to AI
				</button>
			{/if}
		</div>
	</div>

	<!-- AI Reasoning Display -->
	{#if store.aiReasoning && store.aiStatus === 'applied'}
		<div class="reasoning-block">
			<div class="reasoning-header">
				<span class="reasoning-label">AI REASONING</span>
				{#if store.aiEditPlan}
					<span class="confidence-badge" title="AI confidence">
						{Math.round(store.aiEditPlan.confidence * 100)}%
					</span>
				{/if}
			</div>
			<p class="reasoning-text">{store.aiReasoning}</p>
		</div>
	{/if}

	<!-- Compact Changelog -->
	{#if showChangelog && store.aiStatus === 'applied'}
		{@const changes = getChangelog()}
		{#if changes.length > 0}
			<div class="changelog">
				<button
					class="changelog-toggle"
					type="button"
					onclick={() => (showChangelog = !showChangelog)}
				>
					<span class="changelog-label">CHANGES ({changes.length})</span>
					<svg
						class="chevron open"
						width="10"
						height="10"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2"><path d="M19 9l-7 7-7-7" /></svg
					>
				</button>
				<div class="changelog-items">
					{#each changes as c (c.key)}
						<div class="changelog-item">
							<span class="cl-key">{fmtKey(c.key)}</span>
							<span class="cl-val {c.value > 0 ? 'pos' : 'neg'}">{fmtVal(c.value)}</span>
						</div>
					{/each}
				</div>
			</div>
		{/if}
	{/if}

	<!-- AI Plan Details (intent + profile) -->
	{#if store.aiEditPlan && store.aiStatus === 'applied'}
		<div class="plan-meta">
			<span class="plan-tag intent-tag">{store.aiEditPlan.intent}</span>
			<span class="plan-tag profile-tag">{store.aiEditPlan.profile}</span>
			{#if store.aiEditPlan.crop.ratio !== 'original'}
				<span class="plan-tag crop-tag">Crop: {store.aiEditPlan.crop.ratio}</span>
			{/if}
		</div>
	{/if}

	<!-- Vision summary (shown after analysis) -->
	{#if store.visionReport}
		<div class="vision-summary">
			<div class="vs-row">
				<span class="vs-scene">{store.visionReport.scene_type}</span>
				<span class="vs-subject">{store.visionReport.main_subject}</span>
				<span class="vs-conf" title="Vision confidence"
					>{Math.round(store.visionReport.confidence * 100)}%</span
				>
			</div>
			{#if store.visionReport.top_priority_edits.length > 0}
				<div class="vs-tags">
					{#each store.visionReport.top_priority_edits.slice(0, 4) as edit, i (i)}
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
	.ai-badges {
		display: flex;
		gap: 4px;
	}
	.ai-badge {
		font-size: 9px;
		color: #6aacdc;
		border: 1px solid rgba(106, 172, 220, 0.3);
		padding: 1px 5px;
		border-radius: 3px;
	}
	.ai-badge-applied {
		color: #7bc87b;
		border-color: rgba(123, 200, 123, 0.4);
		background: rgba(123, 200, 123, 0.08);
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
	.prompt-area:focus {
		border-color: var(--lr-accent-dim);
	}
	.prompt-area::placeholder {
		color: #555;
	}

	.btn-row {
		display: flex;
		gap: 4px;
	}

	.smart-btn {
		flex: 1;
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
		transition:
			opacity 0.15s,
			filter 0.15s;
	}
	.smart-btn:hover:not(:disabled) {
		filter: brightness(1.1);
	}
	.smart-btn:disabled {
		opacity: 0.6;
		cursor: default;
	}

	.action-btn {
		display: flex;
		align-items: center;
		gap: 4px;
		padding: 6px 8px;
		font-size: 10px;
		font-weight: 500;
		border: 1px solid var(--lr-border);
		border-radius: 3px;
		cursor: pointer;
		transition: all 0.15s;
		background: transparent;
	}
	.action-btn:disabled {
		opacity: 0.5;
		cursor: default;
	}

	.rerun-btn {
		color: #6aacdc;
		border-color: rgba(106, 172, 220, 0.3);
	}
	.rerun-btn:hover:not(:disabled) {
		background: rgba(106, 172, 220, 0.1);
		border-color: rgba(106, 172, 220, 0.5);
	}

	.reset-ai-btn {
		color: #c8a84b;
		border-color: rgba(200, 168, 75, 0.3);
	}
	.reset-ai-btn:hover:not(:disabled) {
		background: rgba(200, 168, 75, 0.1);
		border-color: rgba(200, 168, 75, 0.5);
	}

	/* Reasoning block */
	.reasoning-block {
		margin-top: 7px;
		background: rgba(200, 168, 75, 0.08);
		border-left: 2px solid var(--lr-accent-dim);
		border-radius: 0 2px 2px 0;
		padding: 5px 7px;
	}
	.reasoning-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-bottom: 3px;
	}
	.reasoning-label {
		font-size: 9px;
		font-weight: 600;
		letter-spacing: 0.08em;
		color: var(--lr-text-dim);
	}
	.confidence-badge {
		font-size: 9px;
		color: #7bc87b;
		background: rgba(123, 200, 123, 0.1);
		border: 1px solid rgba(123, 200, 123, 0.25);
		padding: 0 4px;
		border-radius: 2px;
	}
	.reasoning-text {
		margin: 0;
		font-size: 10px;
		color: var(--lr-text);
		line-height: 1.5;
	}

	/* Changelog */
	.changelog {
		margin-top: 6px;
		border: 1px solid rgba(200, 168, 75, 0.15);
		border-radius: 3px;
		overflow: hidden;
	}
	.changelog-toggle {
		width: 100%;
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 4px 7px;
		background: rgba(200, 168, 75, 0.06);
		border: none;
		cursor: pointer;
		color: var(--lr-text-dim);
	}
	.changelog-label {
		font-size: 9px;
		font-weight: 600;
		letter-spacing: 0.08em;
	}
	.chevron {
		transition: transform 0.2s;
	}
	.chevron.open {
		transform: rotate(180deg);
	}
	.changelog-items {
		padding: 4px 7px;
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 2px 12px;
	}
	.changelog-item {
		display: flex;
		justify-content: space-between;
		font-size: 10px;
	}
	.cl-key {
		color: var(--lr-text-dim);
	}
	.cl-val {
		font-variant-numeric: tabular-nums;
		font-weight: 600;
	}
	.cl-val.pos {
		color: #7bc87b;
	}
	.cl-val.neg {
		color: #dc6a6a;
	}

	/* Plan meta tags */
	.plan-meta {
		display: flex;
		gap: 4px;
		flex-wrap: wrap;
		margin-top: 6px;
	}
	.plan-tag {
		font-size: 9px;
		padding: 1px 5px;
		border-radius: 2px;
		font-weight: 600;
		text-transform: uppercase;
		letter-spacing: 0.04em;
	}
	.intent-tag {
		background: rgba(200, 168, 75, 0.15);
		color: #c8a84b;
		border: 1px solid rgba(200, 168, 75, 0.3);
	}
	.profile-tag {
		background: rgba(106, 172, 220, 0.1);
		color: #6aacdc;
		border: 1px solid rgba(106, 172, 220, 0.25);
	}
	.crop-tag {
		background: rgba(180, 130, 220, 0.1);
		color: #b482dc;
		border: 1px solid rgba(180, 130, 220, 0.25);
	}

	/* Vision summary */
	.vision-summary {
		margin-top: 6px;
		padding: 5px 7px;
		background: rgba(106, 172, 220, 0.05);
		border: 1px solid rgba(106, 172, 220, 0.12);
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
		background: rgba(210, 136, 58, 0.12);
		color: #d9883a;
		border: 1px solid rgba(210, 136, 58, 0.25);
	}

	/* Pixel-stats badges */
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
	.scene-portrait {
		background: rgba(200, 100, 80, 0.25);
		color: #e09080;
		border: 1px solid rgba(200, 100, 80, 0.4);
	}
	.scene-landscape {
		background: rgba(80, 160, 80, 0.2);
		color: #80c080;
		border: 1px solid rgba(80, 160, 80, 0.4);
	}
	.scene-nightlife {
		background: rgba(100, 80, 180, 0.25);
		color: #a090e0;
		border: 1px solid rgba(100, 80, 180, 0.4);
	}
	.scene-product {
		background: rgba(160, 160, 160, 0.15);
		color: #a0a0a0;
		border: 1px solid rgba(160, 160, 160, 0.3);
	}
	.scene-abstract {
		background: rgba(200, 168, 75, 0.15);
		color: #c8a84b;
		border: 1px solid rgba(200, 168, 75, 0.3);
	}
	.badge-warn {
		background: rgba(210, 136, 58, 0.2);
		color: #d9883a;
		border: 1px solid rgba(210, 136, 58, 0.4);
	}
	.badge-info {
		background: rgba(58, 136, 210, 0.2);
		color: #6aacdc;
		border: 1px solid rgba(58, 136, 210, 0.4);
	}

	.error-text {
		margin-top: 5px;
		font-size: 10px;
		color: var(--lr-danger);
	}

	.spinner {
		display: inline-block;
		width: 10px;
		height: 10px;
		border: 2px solid rgba(0, 0, 0, 0.3);
		border-top-color: #1a1a1a;
		border-radius: 50%;
		animation: spin 0.6s linear infinite;
	}
	@keyframes spin {
		to {
			transform: rotate(360deg);
		}
	}
</style>
