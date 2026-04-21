import { expect, test } from '@playwright/test';

test.describe('Photo Editor Complete Workflow', () => {
	test.beforeEach(async ({ page }) => {
		await page.goto('/');
	});

	test('complete photo editing workflow', async ({ page }) => {
		// Check initial state
		await expect(page.locator('h1:has-text("Darkroom editing")')).toBeVisible();
		await expect(page.locator('text=Import a photo')).toBeVisible();

		// Create a test image dynamically
		const testImageBuffer = await page.evaluate(() => {
			const canvas = document.createElement('canvas');
			canvas.width = 200;
			canvas.height = 200;
			const ctx = canvas.getContext('2d')!;

			// Create test pattern
			ctx.fillStyle = '#ff0000';
			ctx.fillRect(0, 0, 100, 100);
			ctx.fillStyle = '#00ff00';
			ctx.fillRect(100, 0, 100, 100);
			ctx.fillStyle = '#0000ff';
			ctx.fillRect(0, 100, 100, 100);
			ctx.fillStyle = '#ffff00';
			ctx.fillRect(100, 100, 100, 100);

			return canvas.toDataURL('image/png');
		});

		// Upload the test image
		const fileInput = page.locator('input[type="file"]');
		const buffer = Buffer.from(testImageBuffer.split(',')[1], 'base64');
		await fileInput.setInputFiles({
			name: 'test-image.png',
			mimeType: 'image/png',
			buffer: buffer
		});

		// Wait for image to load and canvas to appear
		await expect(page.locator('canvas')).toBeVisible({ timeout: 10000 });
		await expect(page.locator('h2:has-text("Develop")')).toBeVisible();

		// Test Adjust tab (it's the default active tab) - use more specific selector
		await expect(page.locator('nav button:has-text("Adjust")')).toHaveClass(/text-zinc-100/);

		// First expand the Basic group to access sliders
		await page.locator('button:has-text("Basic")').click();
		await expect(page.locator('#brightness-slider')).toBeVisible();

		// Test brightness slider (use specific ID selector)
		const brightnessSlider = page.locator('#brightness-slider');
		await brightnessSlider.fill('30');

		// Test contrast slider
		const contrastSlider = page.locator('#contrast-slider');
		await contrastSlider.fill('-10');

		// Test Filters tab
		await page.click('nav button:has-text("Filters")');
		await expect(page.locator('nav button:has-text("Filters")')).toHaveClass(/text-zinc-100/);

		// Apply a filter (click on the Vintage filter)
		await page.locator('div:has-text("Vintage")').first().click();

		// Test drawing functionality
		await page.click('nav button:has-text("Draw")');
		await expect(page.locator('nav button:has-text("Draw")')).toHaveClass(/text-zinc-100/);

		// Drawing should be automatically activated
		const canvas = page.locator('canvas');

		// Test brush size adjustment
		const brushSizeSlider = page.locator('input[type="range"]').first();
		await brushSizeSlider.fill('15');

		// Test color picker
		const colorInput = page.locator('input[type="color"]');
		await colorInput.fill('#00ff00');

		// Draw on canvas (simulate drawing)
		await canvas.hover();
		await page.mouse.down();
		await page.mouse.move(100, 100);
		await page.mouse.move(150, 120);
		await page.mouse.up();

		// Test undo functionality
		const undoButton = page.locator('button:has-text("Undo Drawing")');
		await expect(undoButton).toBeVisible();
		await undoButton.click();

		// Test reset functionality
		const resetButton = page.locator('button:has-text("Reset")');
		await resetButton.click();

		// Verify drawing mode remains active when on Draw tab
		await expect(page.locator('nav button:has-text("Draw")')).toHaveClass(/text-zinc-100/);

		// Test download functionality - just check button exists
		const downloadButton = page.locator('button:has-text("Download")');
		await expect(downloadButton).toBeVisible();
	});

	test('filter gallery workflow', async ({ page }) => {
		// Create and upload test image
		const testImageBuffer = await page.evaluate(() => {
			const canvas = document.createElement('canvas');
			canvas.width = 200;
			canvas.height = 200;
			const ctx = canvas.getContext('2d')!;
			ctx.fillStyle = '#ff0000';
			ctx.fillRect(0, 0, 200, 200);
			return canvas.toDataURL('image/png');
		});

		const fileInput = page.locator('input[type="file"]');
		const buffer = Buffer.from(testImageBuffer.split(',')[1], 'base64');
		await fileInput.setInputFiles({
			name: 'test-image.png',
			mimeType: 'image/png',
			buffer: buffer
		});

		// Wait for the editor interface to appear (indicates image was loaded)
		await expect(page.locator('h2:has-text("Develop")')).toBeVisible({ timeout: 10000 });
		await expect(page.locator('canvas')).toBeVisible({ timeout: 10000 });

		// Go to filters tab
		await page.click('nav button:has-text("Filters")');

		// Test some key filters
		const testFilters = ['Original', 'Grayscale', 'Sepia', 'Vintage', 'Cool', 'Warm'];

		for (const filter of testFilters) {
			await page.locator(`div:has-text("${filter}")`).first().click();
			await page.waitForTimeout(100); // Brief wait for filter to apply
		}
	});

	test('drawing tools workflow', async ({ page }) => {
		// Create and upload test image
		const testImageBuffer = await page.evaluate(() => {
			const canvas = document.createElement('canvas');
			canvas.width = 200;
			canvas.height = 200;
			const ctx = canvas.getContext('2d')!;
			ctx.fillStyle = '#ffffff';
			ctx.fillRect(0, 0, 200, 200);
			return canvas.toDataURL('image/png');
		});

		const fileInput = page.locator('input[type="file"]');
		const buffer = Buffer.from(testImageBuffer.split(',')[1], 'base64');
		await fileInput.setInputFiles({
			name: 'test-image.png',
			mimeType: 'image/png',
			buffer: buffer
		});

		// Wait for the editor interface to appear (indicates image was loaded)
		await expect(page.locator('h2:has-text("Develop")')).toBeVisible({ timeout: 10000 });
		await expect(page.locator('canvas')).toBeVisible({ timeout: 10000 });

		// Go to draw tab
		await page.click('nav button:has-text("Draw")');

		const canvas = page.locator('canvas');

		// Test different brush sizes
		const brushSizes = ['5', '15', '25'];
		for (const size of brushSizes) {
			const brushSizeSlider = page.locator('input[type="range"]').first();
			await brushSizeSlider.fill(size);

			// Draw a short stroke
			await canvas.click({ position: { x: 50 + parseInt(size), y: 50 } });
		}

		// Test different colors
		const colors = ['#ff0000', '#00ff00', '#0000ff'];
		for (let i = 0; i < colors.length; i++) {
			const colorInput = page.locator('input[type="color"]');
			await colorInput.fill(colors[i]);

			// Draw with this color
			await canvas.click({ position: { x: 100 + i * 20, y: 100 } });
		}

		// Test undo multiple times
		const undoButton = page.locator('button:has-text("Undo Drawing")');
		for (let i = 0; i < 2; i++) {
			await undoButton.click();
			await page.waitForTimeout(100);
		}
	});

	test('tab switching preserves drawing mode', async ({ page }) => {
		// Create and upload test image
		const testImageBuffer = await page.evaluate(() => {
			const canvas = document.createElement('canvas');
			canvas.width = 200;
			canvas.height = 200;
			const ctx = canvas.getContext('2d')!;
			ctx.fillStyle = '#cccccc';
			ctx.fillRect(0, 0, 200, 200);
			return canvas.toDataURL('image/png');
		});

		const fileInput = page.locator('input[type="file"]');
		const buffer = Buffer.from(testImageBuffer.split(',')[1], 'base64');
		await fileInput.setInputFiles({
			name: 'test-image.png',
			mimeType: 'image/png',
			buffer: buffer
		});

		// Wait for the editor interface to appear (indicates image was loaded)
		await expect(page.locator('h2:has-text("Develop")')).toBeVisible({ timeout: 10000 });
		await expect(page.locator('canvas')).toBeVisible({ timeout: 10000 });

		// Start on adjust tab (default)
		await expect(page.locator('nav button:has-text("Adjust")')).toHaveClass(/text-zinc-100/);

		// Switch to draw tab - should activate drawing
		await page.click('nav button:has-text("Draw")');
		await expect(page.locator('nav button:has-text("Draw")')).toHaveClass(/text-zinc-100/);

		// Switch to filters tab - should deactivate drawing
		await page.click('nav button:has-text("Filters")');
		await expect(page.locator('nav button:has-text("Filters")')).toHaveClass(/text-zinc-100/);

		// Switch back to draw tab - should reactivate drawing
		await page.click('nav button:has-text("Draw")');
		await expect(page.locator('nav button:has-text("Draw")')).toHaveClass(/text-zinc-100/);
	});

	test('reset functionality preserves current tab state', async ({ page }) => {
		// Create and upload test image
		const testImageBuffer = await page.evaluate(() => {
			const canvas = document.createElement('canvas');
			canvas.width = 200;
			canvas.height = 200;
			const ctx = canvas.getContext('2d')!;
			ctx.fillStyle = '#888888';
			ctx.fillRect(0, 0, 200, 200);
			return canvas.toDataURL('image/png');
		});

		const fileInput = page.locator('input[type="file"]');
		const buffer = Buffer.from(testImageBuffer.split(',')[1], 'base64');
		await fileInput.setInputFiles({
			name: 'test-image.png',
			mimeType: 'image/png',
			buffer: buffer
		});

		// Wait for the editor interface to appear (indicates image was loaded)
		await expect(page.locator('h2:has-text("Develop")')).toBeVisible({ timeout: 10000 });
		await expect(page.locator('canvas')).toBeVisible({ timeout: 10000 });

		// Make some adjustments - first expand the Basic group
		await page.locator('button:has-text("Basic")').click();
		await expect(page.locator('#brightness-slider')).toBeVisible();
		const brightnessSlider = page.locator('#brightness-slider');
		await brightnessSlider.fill('50');

		// Apply a filter
		await page.click('nav button:has-text("Filters")');
		await page.locator('div:has-text("Sepia")').first().click();

		// Go to draw tab and draw something
		await page.click('nav button:has-text("Draw")');
		const canvas = page.locator('canvas');
		await canvas.click({ position: { x: 100, y: 100 } });

		// Reset while on draw tab
		const resetButton = page.locator('button:has-text("Reset")');
		await resetButton.click();

		// Should still be on draw tab
		await expect(page.locator('nav button:has-text("Draw")')).toHaveClass(/text-zinc-100/);

		// Should be able to draw after reset
		await canvas.click({ position: { x: 120, y: 120 } });
	});

	test('responsive design and mobile interaction', async ({ page }) => {
		// Test mobile viewport
		await page.setViewportSize({ width: 375, height: 667 });

		// Create and upload test image
		const testImageBuffer = await page.evaluate(() => {
			const canvas = document.createElement('canvas');
			canvas.width = 200;
			canvas.height = 200;
			const ctx = canvas.getContext('2d')!;
			ctx.fillStyle = '#0088ff';
			ctx.fillRect(0, 0, 200, 200);
			return canvas.toDataURL('image/png');
		});

		const fileInput = page.locator('input[type="file"]');
		const buffer = Buffer.from(testImageBuffer.split(',')[1], 'base64');
		await fileInput.setInputFiles({
			name: 'test-image.png',
			mimeType: 'image/png',
			buffer: buffer
		});

		// Wait for the editor interface to appear (indicates image was loaded)
		await expect(page.locator('h2:has-text("Develop")')).toBeVisible({ timeout: 10000 });
		await expect(page.locator('canvas')).toBeVisible({ timeout: 10000 });

		// Test tab switching on mobile
		await expect(page.locator('nav button:has-text("Adjust")')).toHaveClass(/text-zinc-100/);

		await page.click('nav button:has-text("Filters")');
		await expect(page.locator('nav button:has-text("Filters")')).toHaveClass(/text-zinc-100/);

		// Test filter grid on mobile
		await page.locator('div:has-text("Cool")').first().click();

		// Test drawing on mobile with touch
		await page.click('nav button:has-text("Draw")');
		const canvas = page.locator('canvas');

		// Simulate touch drawing
		await canvas.tap({ position: { x: 50, y: 50 } });
		await canvas.tap({ position: { x: 100, y: 100 } });
	});
});
