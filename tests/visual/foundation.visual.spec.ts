import { expect, test } from '@playwright/test';

const PAGES = [
	{ name: 'beranda', path: '/', expectedStatus: 200 },
	{ name: '404', path: '/halaman-tidak-ada', expectedStatus: 404 }
] as const;

const VIEWPORTS = [
	{ width: 320, height: 800 },
	{ width: 1440, height: 900 }
] as const;

for (const target of PAGES) {
	for (const viewport of VIEWPORTS) {
		test(`tangkapan layar ${target.name} pada ${viewport.width}x${viewport.height}`, async ({
			page
		}) => {
			await page.setViewportSize(viewport);
			const response = await page.goto(target.path);

			expect(response).not.toBeNull();
			expect(response!.status()).toBe(target.expectedStatus);

			await page.evaluate(async () => {
				await document.fonts.ready;
			});

			await expect(page).toHaveScreenshot(`${target.name}-${viewport.width}.png`, {
				fullPage: true,
				animations: 'disabled'
			});
		});
	}
}
