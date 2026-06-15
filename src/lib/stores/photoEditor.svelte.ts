import type { ImageAnalysis } from '$lib/utils/imageAnalysis.js';
import type { VisionReport } from '$lib/ai/visionAnalyze.js';
import type { MaskLayer, MaskType } from '$lib/masks/maskTypes.js';
import type { AiEditPlan } from '$lib/ai/aiEditPlan.js';
import type { AppliedAiEditSettings } from '$lib/ai/aiEdit.js';

export function createPhotoEditorStore() {
	// Core canvas references
	let canvas = $state<HTMLCanvasElement | null>(null);
	let ctx = $state<CanvasRenderingContext2D | null>(null);
	let image = $state<HTMLImageElement | null>(null);

	// Editor state
	let brightness = $state(0);
	let contrast = $state(0);
	let rotation = $state(0);
	let saturation = $state(0);
	let vibrance = $state(0);
	let exposure = $state(0);
	let highlights = $state(0);
	let shadows = $state(0);
	let whites = $state(0);
	let blacks = $state(0);
	let clarity = $state(0);
	let dehaze = $state(0);
	let temperature = $state(0);
	let tint = $state(0);
	let sharpening = $state(0);
	let noiseReduction = $state(0);
	let showControls = $state(false);

	// Drawing state
	let isDrawing = $state(false);
	let drawingMode = $state(false);
	let brushSize = $state(5);
	let brushColor = $state('#ff0000');

	// Filter state
	let activeFilter = $state<
		| 'none'
		| 'grayscale'
		| 'sepia'
		| 'invert'
		| 'vintage'
		| 'cool'
		| 'warm'
		| 'dramatic'
		| 'soft'
		| 'vivid'
		| 'noir'
		| 'sunset'
		| 'arctic'
		| 'emerald'
		| 'rose'
		| 'cyberpunk'
	>('none');

	// AI analysis state
	let imageAnalysis = $state<ImageAnalysis | null>(null);
	let aiReasoning = $state('');
	let visionReport = $state<VisionReport | null>(null);
	let visionLoading = $state(false);

	// AI cinematic edit plan state
	let aiEditPlan = $state<AiEditPlan | null>(null);
	let aiAppliedSliders = $state<Partial<AppliedAiEditSettings>>({});
	let aiStatus = $state<'idle' | 'analyzing' | 'generating' | 'applied' | 'error'>('idle');
	let aiProvider = $state('');

	// Mask state (synced from maskStore for cross-module access)
	let maskLayers = $state<MaskLayer[]>([]);
	let maskEditMode = $state<MaskType | null>(null);
	let showMaskOverlay = $state(false);

	// Undo history
	const undoHistory = $state<ImageData[]>([]);
	const maxHistorySize = $state(20);

	// Debouncing
	let updateTimeout: ReturnType<typeof setTimeout> | null = null;

	return {
		// Direct property access (used in templates)
		get canvas() {
			return canvas;
		},
		get ctx() {
			return ctx;
		},
		get image() {
			return image;
		},
		get showControls() {
			return showControls;
		},
		get isDrawing() {
			return isDrawing;
		},
		get drawingMode() {
			return drawingMode;
		},
		get activeFilter() {
			return activeFilter;
		},
		get imageAnalysis() {
			return imageAnalysis;
		},
		get aiReasoning() {
			return aiReasoning;
		},
		get visionReport() {
			return visionReport;
		},
		get visionLoading() {
			return visionLoading;
		},
		get aiEditPlan() {
			return aiEditPlan;
		},
		get aiAppliedSliders() {
			return aiAppliedSliders;
		},
		get aiStatus() {
			return aiStatus;
		},
		get aiProvider() {
			return aiProvider;
		},
		get maskLayers() {
			return maskLayers;
		},
		get maskEditMode() {
			return maskEditMode;
		},
		get showMaskOverlay() {
			return showMaskOverlay;
		},

		// Bindable slider properties
		get brightness() {
			return brightness;
		},
		set brightness(v: number) {
			brightness = v;
		},
		get contrast() {
			return contrast;
		},
		set contrast(v: number) {
			contrast = v;
		},
		get rotation() {
			return rotation;
		},
		set rotation(v: number) {
			rotation = v;
		},
		get saturation() {
			return saturation;
		},
		set saturation(v: number) {
			saturation = v;
		},
		get vibrance() {
			return vibrance;
		},
		set vibrance(v: number) {
			vibrance = v;
		},
		get exposure() {
			return exposure;
		},
		set exposure(v: number) {
			exposure = v;
		},
		get highlights() {
			return highlights;
		},
		set highlights(v: number) {
			highlights = v;
		},
		get shadows() {
			return shadows;
		},
		set shadows(v: number) {
			shadows = v;
		},
		get whites() {
			return whites;
		},
		set whites(v: number) {
			whites = v;
		},
		get blacks() {
			return blacks;
		},
		set blacks(v: number) {
			blacks = v;
		},
		get clarity() {
			return clarity;
		},
		set clarity(v: number) {
			clarity = v;
		},
		get dehaze() {
			return dehaze;
		},
		set dehaze(v: number) {
			dehaze = v;
		},
		get temperature() {
			return temperature;
		},
		set temperature(v: number) {
			temperature = v;
		},
		get tint() {
			return tint;
		},
		set tint(v: number) {
			tint = v;
		},
		get sharpening() {
			return sharpening;
		},
		set sharpening(v: number) {
			sharpening = v;
		},
		get noiseReduction() {
			return noiseReduction;
		},
		set noiseReduction(v: number) {
			noiseReduction = v;
		},
		get brushSize() {
			return brushSize;
		},
		set brushSize(v: number) {
			brushSize = v;
		},
		get brushColor() {
			return brushColor;
		},
		set brushColor(v: string) {
			brushColor = v;
		},

		// Setters
		setCanvas: (c: HTMLCanvasElement) => {
			canvas = c;
		},
		setCtx: (c: CanvasRenderingContext2D) => {
			ctx = c;
		},
		setImage: (img: HTMLImageElement) => {
			image = img;
		},
		setShowControls: (v: boolean) => {
			showControls = v;
		},
		setIsDrawing: (v: boolean) => {
			isDrawing = v;
		},
		setDrawingMode: (v: boolean) => {
			drawingMode = v;
		},
		setImageAnalysis: (a: ImageAnalysis | null) => {
			imageAnalysis = a;
		},
		setAiReasoning: (r: string) => {
			aiReasoning = r;
		},
		setVisionReport: (v: VisionReport | null) => {
			visionReport = v;
		},
		setVisionLoading: (v: boolean) => {
			visionLoading = v;
		},
		setAiEditPlan: (plan: AiEditPlan | null) => {
			aiEditPlan = plan;
		},
		setAiAppliedSliders: (s: Partial<AppliedAiEditSettings>) => {
			aiAppliedSliders = s;
		},
		setAiStatus: (s: 'idle' | 'analyzing' | 'generating' | 'applied' | 'error') => {
			aiStatus = s;
		},
		setAiProvider: (p: string) => {
			aiProvider = p;
		},
		setMaskLayers: (layers: MaskLayer[]) => {
			maskLayers = layers;
		},
		setMaskEditMode: (mode: MaskType | null) => {
			maskEditMode = mode;
		},
		setShowMaskOverlay: (v: boolean) => {
			showMaskOverlay = v;
		},
		setActiveFilter: (
			filter:
				| 'none'
				| 'grayscale'
				| 'sepia'
				| 'invert'
				| 'vintage'
				| 'cool'
				| 'warm'
				| 'dramatic'
				| 'soft'
				| 'vivid'
				| 'noir'
				| 'sunset'
				| 'arctic'
				| 'emerald'
				| 'rose'
				| 'cyberpunk'
		) => {
			activeFilter = filter;
		},

		// Utility methods
		reset: () => {
			brightness = 0;
			contrast = 0;
			rotation = 0;
			saturation = 0;
			vibrance = 0;
			exposure = 0;
			highlights = 0;
			shadows = 0;
			whites = 0;
			blacks = 0;
			clarity = 0;
			dehaze = 0;
			temperature = 0;
			tint = 0;
			sharpening = 0;
			noiseReduction = 0;
			activeFilter = 'none';
			aiReasoning = '';
			visionReport = null;
			aiEditPlan = null;
			aiAppliedSliders = {};
			aiStatus = 'idle';
			aiProvider = '';
			maskLayers = [];
			maskEditMode = null;
			showMaskOverlay = false;
			undoHistory.length = 0;
		},

		newImage: () => {
			showControls = false;
			brightness = 0;
			contrast = 0;
			rotation = 0;
			saturation = 0;
			vibrance = 0;
			exposure = 0;
			highlights = 0;
			shadows = 0;
			whites = 0;
			blacks = 0;
			clarity = 0;
			dehaze = 0;
			temperature = 0;
			tint = 0;
			sharpening = 0;
			noiseReduction = 0;
			activeFilter = 'none';
			drawingMode = false;
			ctx = null;
			image = null;
			imageAnalysis = null;
			aiReasoning = '';
			visionReport = null;
			visionLoading = false;
			aiEditPlan = null;
			aiAppliedSliders = {};
			aiStatus = 'idle';
			aiProvider = '';
			maskLayers = [];
			maskEditMode = null;
			showMaskOverlay = false;
			undoHistory.length = 0;
		},

		// Undo functionality
		saveState: () => {
			if (!ctx || !canvas) return;
			const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
			undoHistory.push(imageData);
			if (undoHistory.length > maxHistorySize) undoHistory.shift();
		},

		undo: () => {
			if (!ctx || !canvas || undoHistory.length === 0) return false;
			const previousState = undoHistory.pop();
			if (previousState) {
				ctx.putImageData(previousState, 0, 0);
				return true;
			}
			return false;
		},

		clearHistory: () => {
			undoHistory.length = 0;
		},

		scheduleUpdate: (callback: () => void) => {
			if (updateTimeout) clearTimeout(updateTimeout);
			updateTimeout = setTimeout(callback, 16);
		}
	};
}

export type PhotoEditorStore = ReturnType<typeof createPhotoEditorStore>;
