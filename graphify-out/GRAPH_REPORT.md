# Graph Report - .  (2026-04-21)

## Corpus Check
- Corpus is ~20,031 words - fits in a single context window. You may not need a graph.

## Summary
- 100 nodes · 74 edges · 45 communities detected
- Extraction: 80% EXTRACTED · 19% INFERRED · 1% AMBIGUOUS · INFERRED: 14 edges (avg confidence: 0.79)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- [[_COMMUNITY_getCanvasCoordinates|getCanvasCoordinates]]
- [[_COMMUNITY_parseAndClampAiEditResponse|parseAndClampAiEditResponse]]
- [[_COMMUNITY_removeEventListener|removeEventListener]]
- [[_COMMUNITY_Require explicit user approval|Require explicit user approval]]
- [[_COMMUNITY_applyAllAdjustments|applyAllAdjustments]]
- [[_COMMUNITY_Four Quadrant Red Green|Four Quadrant Red Green]]
- [[_COMMUNITY_SvelteKit Body Placeholder|SvelteKit Body Placeholder]]
- [[_COMMUNITY_collectImageStats|collectImageStats]]
- [[_COMMUNITY_Underlying Favicon Visual Design|Underlying Favicon Visual Design]]
- [[_COMMUNITY_imageProcessing test ts|imageProcessing test ts]]
- [[_COMMUNITY_photoEditor store test ts|photoEditor store test ts]]
- [[_COMMUNITY_AiEditAssist svelte|AiEditAssist svelte]]
- [[_COMMUNITY_business dominic frei gmail|business dominic frei gmail]]
- [[_COMMUNITY_svelte config js|svelte config js]]
- [[_COMMUNITY_playwright config ts|playwright config ts]]
- [[_COMMUNITY_eslint config js|eslint config js]]
- [[_COMMUNITY_vite config ts|vite config ts]]
- [[_COMMUNITY_canvasUtils test ts|canvasUtils test ts]]
- [[_COMMUNITY_drawingUtils test ts|drawingUtils test ts]]
- [[_COMMUNITY_aiEdit test ts|aiEdit test ts]]
- [[_COMMUNITY_firebase test ts|firebase test ts]]
- [[_COMMUNITY_photo editing workflow test|photo editing workflow test]]
- [[_COMMUNITY_index ts|index ts]]
- [[_COMMUNITY_app d ts|app d ts]]
- [[_COMMUNITY_FeaturesSection svelte|FeaturesSection svelte]]
- [[_COMMUNITY_SupportedFormatsSection svelte|SupportedFormatsSection svelte]]
- [[_COMMUNITY_FAQSection svelte|FAQSection svelte]]
- [[_COMMUNITY_HowItWorksSection svelte|HowItWorksSection svelte]]
- [[_COMMUNITY_PhotoEditingUseCasesSection svelte|PhotoEditingUseCasesSection svelte]]
- [[_COMMUNITY_PhotoEditingTipsSection svelte|PhotoEditingTipsSection svelte]]
- [[_COMMUNITY_DrawTab svelte|DrawTab svelte]]
- [[_COMMUNITY_Header svelte|Header svelte]]
- [[_COMMUNITY_ControlsPanel svelte|ControlsPanel svelte]]
- [[_COMMUNITY_Features svelte|Features svelte]]
- [[_COMMUNITY_TabPanel svelte|TabPanel svelte]]
- [[_COMMUNITY_Button svelte|Button svelte]]
- [[_COMMUNITY_FileUpload svelte|FileUpload svelte]]
- [[_COMMUNITY_Footer svelte|Footer svelte]]
- [[_COMMUNITY_AdjustTab svelte|AdjustTab svelte]]
- [[_COMMUNITY_ToolsPanel svelte|ToolsPanel svelte]]
- [[_COMMUNITY_FiltersTab svelte|FiltersTab svelte]]
- [[_COMMUNITY_config ts|config ts]]
- [[_COMMUNITY_page svelte|page svelte]]
- [[_COMMUNITY_layout svelte|layout svelte]]
- [[_COMMUNITY_Project README Placeholder|Project README Placeholder]]

## God Nodes (most connected - your core abstractions)
1. `parseAndClampAiEditResponse()` - 5 edges
2. `applyFilters()` - 4 edges
3. `Complete Development Workflow` - 4 edges
4. `SvelteKit App HTML Shell` - 4 edges
5. `startDrawing()` - 3 edges
6. `draw()` - 3 edges
7. `stopDrawing()` - 3 edges
8. `getCanvasCoordinates()` - 3 edges
9. `stripJsonFences()` - 3 edges
10. `parseAiEditJsonString()` - 3 edges

## Surprising Connections (you probably didn't know these)
- `Four-Quadrant Color Test Pattern` --semantically_similar_to--> `Four-Quadrant Red Green Blue Yellow Layout`  [INFERRED] [semantically similar]
  tests/fixtures/generate-test-image.html → tests/fixtures/test-image.svg
- `Quality Phase` --conceptually_related_to--> `Canvas Test Image Generator`  [INFERRED]
  CLAUDE.md → tests/fixtures/generate-test-image.html
- `Auto Download Generated PNG` --conceptually_related_to--> `SVG Test Pattern Image`  [INFERRED]
  tests/fixtures/generate-test-image.html → tests/fixtures/test-image.svg
- `Allow All Crawlers Policy` --conceptually_related_to--> `SvelteKit App HTML Shell`  [INFERRED]
  static/robots.txt → src/app.html
- `drawImage()` --calls--> `applyFilters()`  [INFERRED]
  src/lib/utils/canvasUtils.ts → src/lib/utils/imageProcessing.ts

## Hyperedges (group relationships)
- **Development Workflow Phases** — claude_task_phase, claude_quality_phase, claude_documentation_phase, claude_completion_phase, claude_development_workflow [EXTRACTED 1.00]
- **Equivalent Test Pattern Representations** — generate_test_image_canvas_pattern_quadrants, test_image_quadrant_layout, test_image_test_label_overlay, generate_test_image_auto_download_flow [INFERRED 0.89]
- **SvelteKit Shell Composition** — app_sveltekit_shell_template, app_sveltekit_head_slot, app_sveltekit_body_slot, app_dark_theme_meta [EXTRACTED 1.00]

## Communities

### Community 0 - "getCanvasCoordinates"
Cohesion: 0.19
Nodes (8): getCanvasCoordinates(), draw(), startDrawing(), stopDrawing(), handlePointerCancel(), handlePointerDown(), handlePointerMove(), handlePointerUp()

### Community 1 - "parseAndClampAiEditResponse"
Cohesion: 0.43
Nodes (6): clampToRange(), isPlainObject(), parseAiEditJsonString(), parseAndClampAiEditResponse(), stripJsonFences(), POST()

### Community 2 - "removeEventListener"
Cohesion: 0.29
Nodes (0): 

### Community 3 - "Require explicit user approval"
Cohesion: 0.29
Nodes (7): Require explicit user approval before commit to preserve user control, Completion Phase, Complete Development Workflow, Documentation Phase, Run all four quality checks in sequence to prevent regressions, Quality Phase, Task Phase

### Community 4 - "applyAllAdjustments"
Cohesion: 0.47
Nodes (4): drawImage(), applyAllAdjustments(), applyFilters(), applyPresetFilter()

### Community 5 - "Four Quadrant Red Green"
Cohesion: 0.47
Nodes (6): Auto Download Generated PNG, Four-Quadrant Color Test Pattern, Canvas Test Image Generator, Four-Quadrant Red Green Blue Yellow Layout, Centered White TEST Label, SVG Test Pattern Image

### Community 6 - "SvelteKit Body Placeholder"
Cohesion: 0.4
Nodes (5): Dark Theme Color Meta, SvelteKit Body Placeholder, SvelteKit Head Placeholder, SvelteKit App HTML Shell, Allow All Crawlers Policy

### Community 7 - "collectImageStats"
Cohesion: 1.0
Nodes (2): clamp01(), collectImageStats()

### Community 8 - "Underlying Favicon Visual Design"
Cohesion: 0.67
Nodes (3): Embedded PNG Favicon Asset, SVG Pattern Wrapper Around Raster Image, Underlying Favicon Visual Design (Ambiguous)

### Community 9 - "imageProcessing test ts"
Cohesion: 1.0
Nodes (0): 

### Community 10 - "photoEditor store test ts"
Cohesion: 1.0
Nodes (0): 

### Community 11 - "AiEditAssist svelte"
Cohesion: 1.0
Nodes (0): 

### Community 12 - "business dominic frei gmail"
Cohesion: 1.0
Nodes (2): business.dominic.frei@gmail.com, Vulnerability Reporting Policy

### Community 13 - "svelte config js"
Cohesion: 1.0
Nodes (0): 

### Community 14 - "playwright config ts"
Cohesion: 1.0
Nodes (0): 

### Community 15 - "eslint config js"
Cohesion: 1.0
Nodes (0): 

### Community 16 - "vite config ts"
Cohesion: 1.0
Nodes (0): 

### Community 17 - "canvasUtils test ts"
Cohesion: 1.0
Nodes (0): 

### Community 18 - "drawingUtils test ts"
Cohesion: 1.0
Nodes (0): 

### Community 19 - "aiEdit test ts"
Cohesion: 1.0
Nodes (0): 

### Community 20 - "firebase test ts"
Cohesion: 1.0
Nodes (0): 

### Community 21 - "photo editing workflow test"
Cohesion: 1.0
Nodes (0): 

### Community 22 - "index ts"
Cohesion: 1.0
Nodes (0): 

### Community 23 - "app d ts"
Cohesion: 1.0
Nodes (0): 

### Community 24 - "FeaturesSection svelte"
Cohesion: 1.0
Nodes (0): 

### Community 25 - "SupportedFormatsSection svelte"
Cohesion: 1.0
Nodes (0): 

### Community 26 - "FAQSection svelte"
Cohesion: 1.0
Nodes (0): 

### Community 27 - "HowItWorksSection svelte"
Cohesion: 1.0
Nodes (0): 

### Community 28 - "PhotoEditingUseCasesSection svelte"
Cohesion: 1.0
Nodes (0): 

### Community 29 - "PhotoEditingTipsSection svelte"
Cohesion: 1.0
Nodes (0): 

### Community 30 - "DrawTab svelte"
Cohesion: 1.0
Nodes (0): 

### Community 31 - "Header svelte"
Cohesion: 1.0
Nodes (0): 

### Community 32 - "ControlsPanel svelte"
Cohesion: 1.0
Nodes (0): 

### Community 33 - "Features svelte"
Cohesion: 1.0
Nodes (0): 

### Community 34 - "TabPanel svelte"
Cohesion: 1.0
Nodes (0): 

### Community 35 - "Button svelte"
Cohesion: 1.0
Nodes (0): 

### Community 36 - "FileUpload svelte"
Cohesion: 1.0
Nodes (0): 

### Community 37 - "Footer svelte"
Cohesion: 1.0
Nodes (0): 

### Community 38 - "AdjustTab svelte"
Cohesion: 1.0
Nodes (0): 

### Community 39 - "ToolsPanel svelte"
Cohesion: 1.0
Nodes (0): 

### Community 40 - "FiltersTab svelte"
Cohesion: 1.0
Nodes (0): 

### Community 41 - "config ts"
Cohesion: 1.0
Nodes (0): 

### Community 42 - "page svelte"
Cohesion: 1.0
Nodes (0): 

### Community 43 - "layout svelte"
Cohesion: 1.0
Nodes (0): 

### Community 44 - "Project README Placeholder"
Cohesion: 1.0
Nodes (1): Project README Placeholder

## Ambiguous Edges - Review These
- `Embedded PNG Favicon Asset` → `Underlying Favicon Visual Design (Ambiguous)`  [AMBIGUOUS]
  src/lib/assets/favicon.svg · relation: conceptually_related_to

## Knowledge Gaps
- **14 isolated node(s):** `Project README Placeholder`, `Task Phase`, `Documentation Phase`, `Run all four quality checks in sequence to prevent regressions`, `Require explicit user approval before commit to preserve user control` (+9 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **Thin community `imageProcessing test ts`** (2 nodes): `constructor()`, `imageProcessing.test.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `photoEditor store test ts`** (2 nodes): `callback()`, `photoEditor.store.test.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `AiEditAssist svelte`** (2 nodes): `switch()`, `AiEditAssist.svelte`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `business dominic frei gmail`** (2 nodes): `business.dominic.frei@gmail.com`, `Vulnerability Reporting Policy`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `svelte config js`** (1 nodes): `svelte.config.js`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `playwright config ts`** (1 nodes): `playwright.config.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `eslint config js`** (1 nodes): `eslint.config.js`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `vite config ts`** (1 nodes): `vite.config.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `canvasUtils test ts`** (1 nodes): `canvasUtils.test.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `drawingUtils test ts`** (1 nodes): `drawingUtils.test.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `aiEdit test ts`** (1 nodes): `aiEdit.test.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `firebase test ts`** (1 nodes): `firebase.test.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `photo editing workflow test`** (1 nodes): `photo-editing-workflow.test.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `index ts`** (1 nodes): `index.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `app d ts`** (1 nodes): `app.d.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `FeaturesSection svelte`** (1 nodes): `FeaturesSection.svelte`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `SupportedFormatsSection svelte`** (1 nodes): `SupportedFormatsSection.svelte`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `FAQSection svelte`** (1 nodes): `FAQSection.svelte`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `HowItWorksSection svelte`** (1 nodes): `HowItWorksSection.svelte`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `PhotoEditingUseCasesSection svelte`** (1 nodes): `PhotoEditingUseCasesSection.svelte`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `PhotoEditingTipsSection svelte`** (1 nodes): `PhotoEditingTipsSection.svelte`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `DrawTab svelte`** (1 nodes): `DrawTab.svelte`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Header svelte`** (1 nodes): `Header.svelte`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `ControlsPanel svelte`** (1 nodes): `ControlsPanel.svelte`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Features svelte`** (1 nodes): `Features.svelte`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `TabPanel svelte`** (1 nodes): `TabPanel.svelte`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Button svelte`** (1 nodes): `Button.svelte`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `FileUpload svelte`** (1 nodes): `FileUpload.svelte`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Footer svelte`** (1 nodes): `Footer.svelte`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `AdjustTab svelte`** (1 nodes): `AdjustTab.svelte`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `ToolsPanel svelte`** (1 nodes): `ToolsPanel.svelte`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `FiltersTab svelte`** (1 nodes): `FiltersTab.svelte`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `config ts`** (1 nodes): `config.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `page svelte`** (1 nodes): `+page.svelte`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `layout svelte`** (1 nodes): `+layout.svelte`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Project README Placeholder`** (1 nodes): `Project README Placeholder`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **What is the exact relationship between `Embedded PNG Favicon Asset` and `Underlying Favicon Visual Design (Ambiguous)`?**
  _Edge tagged AMBIGUOUS (relation: conceptually_related_to) - confidence is low._
- **Why does `Quality Phase` connect `Require explicit user approval` to `Four Quadrant Red Green`?**
  _High betweenness centrality (0.008) - this node is a cross-community bridge._
- **Why does `Canvas Test Image Generator` connect `Four Quadrant Red Green` to `Require explicit user approval`?**
  _High betweenness centrality (0.007) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `startDrawing()` (e.g. with `getCanvasCoordinates()` and `handlePointerDown()`) actually correct?**
  _`startDrawing()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `Project README Placeholder`, `Task Phase`, `Documentation Phase` to the rest of the system?**
  _14 weakly-connected nodes found - possible documentation gaps or missing edges._