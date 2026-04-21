/**
 * Reactive mask layer store (Svelte 5 runes).
 *
 * Manages the ordered list of mask layers, the active layer selection,
 * and the current mask editing mode. This store is independent of the
 * main photo editor store — it only holds masking state.
 */

import type { MaskType, MaskLayer, BrushStroke, LayerAdjustments } from './maskTypes.js';
import { createMaskLayer, defaultAdjustments } from './maskTypes.js';

export function createMaskStore() {
	let layers = $state<MaskLayer[]>([]);
	let activeLayerId = $state<string | null>(null);
	let maskEditMode = $state<MaskType | null>(null);
	let showMaskOverlay = $state(false);

	// Brush tool settings
	let brushRadius = $state(0.02);    // normalized
	let brushFeather = $state(0.5);    // 0–1
	let brushEraseMode = $state(false);

	return {
		// ── Getters ──────────────────────────────────────────────────────
		get layers() { return layers; },
		get activeLayerId() { return activeLayerId; },
		get activeLayer(): MaskLayer | null {
			return layers.find((l) => l.id === activeLayerId) ?? null;
		},
		get maskEditMode() { return maskEditMode; },
		get showMaskOverlay() { return showMaskOverlay; },
		get brushRadius() { return brushRadius; },
		get brushFeather() { return brushFeather; },
		get brushEraseMode() { return brushEraseMode; },

		// ── Setters ──────────────────────────────────────────────────────
		set brushRadius(v: number) { brushRadius = v; },
		set brushFeather(v: number) { brushFeather = v; },
		set brushEraseMode(v: boolean) { brushEraseMode = v; },

		setMaskEditMode(mode: MaskType | null) { maskEditMode = mode; },
		setShowMaskOverlay(v: boolean) { showMaskOverlay = v; },

		// ── Layer CRUD ───────────────────────────────────────────────────
		addLayer(name: string, type: MaskType): MaskLayer {
			const layer = createMaskLayer(name, type);
			layers = [...layers, layer];
			activeLayerId = layer.id;
			maskEditMode = type;
			return layer;
		},

		removeLayer(id: string) {
			layers = layers.filter((l) => l.id !== id);
			if (activeLayerId === id) {
				activeLayerId = layers.length > 0 ? layers[layers.length - 1].id : null;
				if (!activeLayerId) maskEditMode = null;
			}
		},

		setActiveLayer(id: string | null) {
			activeLayerId = id;
			const layer = layers.find((l) => l.id === id);
			if (layer) {
				maskEditMode = layer.mask.type;
			} else {
				maskEditMode = null;
			}
		},

		toggleLayerVisibility(id: string) {
			layers = layers.map((l) =>
				l.id === id ? { ...l, mask: { ...l.mask, visible: !l.mask.visible } } : l
			);
		},

		toggleLayerLock(id: string) {
			layers = layers.map((l) =>
				l.id === id ? { ...l, locked: !l.locked } : l
			);
		},

		moveLayer(id: string, direction: 'up' | 'down') {
			const idx = layers.findIndex((l) => l.id === id);
			if (idx < 0) return;
			const newIdx = direction === 'up' ? idx - 1 : idx + 1;
			if (newIdx < 0 || newIdx >= layers.length) return;
			const copy = [...layers];
			[copy[idx], copy[newIdx]] = [copy[newIdx], copy[idx]];
			layers = copy;
		},

		// ── Layer adjustments ────────────────────────────────────────────
		updateLayerAdjustment(id: string, key: keyof LayerAdjustments, value: number) {
			layers = layers.map((l) =>
				l.id === id
					? { ...l, adjustments: { ...l.adjustments, [key]: value } }
					: l
			);
		},

		resetLayerAdjustments(id: string) {
			layers = layers.map((l) =>
				l.id === id ? { ...l, adjustments: defaultAdjustments() } : l
			);
		},

		// ── Brush strokes ────────────────────────────────────────────────
		addBrushStroke(id: string, stroke: BrushStroke) {
			layers = layers.map((l) =>
				l.id === id
					? { ...l, mask: { ...l.mask, brushStrokes: [...l.mask.brushStrokes, stroke] } }
					: l
			);
		},

		// ── Gradient controls ────────────────────────────────────────────
		setGradientCenter(id: string, x: number, y: number) {
			layers = layers.map((l) =>
				l.id === id
					? { ...l, mask: { ...l.mask, gradientCenter: { x, y } } }
					: l
			);
		},

		setGradientRadius(id: string, radius: number) {
			layers = layers.map((l) =>
				l.id === id ? { ...l, mask: { ...l.mask, gradientRadius: radius } } : l
			);
		},

		toggleGradientInvert(id: string) {
			layers = layers.map((l) =>
				l.id === id
					? { ...l, mask: { ...l.mask, gradientInvert: !l.mask.gradientInvert } } : l
			);
		},

		// ── Linear controls ──────────────────────────────────────────────
		setLinearPoints(id: string, start: { x: number; y: number }, end: { x: number; y: number }) {
			layers = layers.map((l) =>
				l.id === id
					? { ...l, mask: { ...l.mask, linearStart: start, linearEnd: end } }
					: l
			);
		},

		setLinearFeather(id: string, feather: number) {
			layers = layers.map((l) =>
				l.id === id ? { ...l, mask: { ...l.mask, linearFeather: feather } } : l
			);
		},

		toggleLinearInvert(id: string) {
			layers = layers.map((l) =>
				l.id === id
					? { ...l, mask: { ...l.mask, linearInvert: !l.mask.linearInvert } } : l
			);
		},

		// ── Mask opacity ─────────────────────────────────────────────────
		setMaskOpacity(id: string, opacity: number) {
			layers = layers.map((l) =>
				l.id === id ? { ...l, mask: { ...l.mask, opacity } } : l
			);
		},

		// ── Global ───────────────────────────────────────────────────────
		resetAll() {
			layers = [];
			activeLayerId = null;
			maskEditMode = null;
			showMaskOverlay = false;
		}
	};
}

export type MaskStore = ReturnType<typeof createMaskStore>;
