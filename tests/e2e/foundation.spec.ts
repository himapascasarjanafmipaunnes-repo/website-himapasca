import process from 'node:process';
import { expect, test } from '@playwright/test';

function expectSecurityHeaders(headers: Record<string, string>) {
	expect(headers['x-content-type-options']).toBe('nosniff');
	expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
	expect(headers['x-frame-options']).toBe('DENY');
	expect(headers['content-security-policy']).toContain("frame-ancestors 'none'");
}

test.describe('Tahap 1: Fondasi', () => {
	test('beranda mengirim header keamanan cache/robots, konten utama utuh, dan tautan admin di footer', async ({
		page
	}) => {
		const response = await page.goto('/');

		expect(response).not.toBeNull();
		expect(response!.status()).toBe(200);
		const headers = response!.headers();
		expect(headers['cache-control']).toBe('private, no-store');
		expect(headers['x-robots-tag']).toContain('noindex');
		expectSecurityHeaders(headers);

		const robotsMeta = page.locator('meta[name="robots"]');
		await expect(robotsMeta).toHaveAttribute('content', /noindex/i);

		await expect(page.getByRole('heading', { level: 1 })).toHaveText(
			'Himpunan Mahasiswa Pascasarjana FMIPA UNNES'
		);
		await expect(page.locator('body')).not.toContainText(/belum ada data/i);

		const brokenImages = await page.evaluate(() =>
			Array.from(document.querySelectorAll('img'))
				.filter((img) => !img.complete || img.naturalWidth === 0)
				.map((img) => img.getAttribute('src') ?? '(tanpa src)')
		);
		expect(brokenImages).toEqual([]);

		const adminLink = page.locator('footer').getByRole('link', { name: 'Masuk pengurus' });
		await expect(adminLink).toBeVisible();
		await expect(adminLink).toHaveAttribute('href', '/admin/masuk');
	});

	test('robots.txt menolak semua crawler dan memakai private, no-store', async ({ request }) => {
		const response = await request.get('/robots.txt');

		expect(response.status()).toBe(200);
		const headers = response.headers();
		expect(headers['cache-control']).toBe('private, no-store');
		expect(headers['x-robots-tag']).toContain('noindex');
		expectSecurityHeaders(headers);

		const body = await response.text();
		expect(body).toContain('User-agent: *');
		expect(body).toContain('Disallow: /');
	});

	test('rute tidak dikenal mengembalikan 404 dengan pesan dan tautan navigasi bantuan', async ({
		page
	}) => {
		const response = await page.goto('/halaman-tidak-ada');

		expect(response).not.toBeNull();
		expect(response!.status()).toBe(404);
		const headers = response!.headers();
		expect(headers['cache-control']).toBe('private, no-store');
		expect(headers['x-robots-tag']).toContain('noindex');
		expectSecurityHeaders(headers);

		await expect(page.getByText('Halaman ini tidak ada.')).toBeVisible();

		const main = page.locator('main');
		await expect(main.locator('a[href="/kegiatan"]')).toBeVisible();
		await expect(main.locator('a[href="/berita"]')).toBeVisible();
		await expect(main.locator('a[href="/kontak"]')).toBeVisible();
	});

	test('tata letak bebas overflow pada 320, 768, dan 1440 px termasuk judul panjang dan target sentuh Menu', async ({
		page
	}) => {
		for (const width of [320, 768, 1440]) {
			await page.setViewportSize({ width, height: 800 });
			await page.goto('/');

			const metrics = await page.evaluate(() => ({
				scrollWidth: document.documentElement.scrollWidth,
				innerWidth: window.innerWidth
			}));
			expect(metrics.scrollWidth, `overflow horizontal pada lebar ${width}px`).toBeLessThanOrEqual(
				metrics.innerWidth
			);
		}

		await page.setViewportSize({ width: 320, height: 800 });
		await page.goto('/');

		await page.locator('h1').evaluate((heading) => {
			heading.textContent = 'Himpunan Mahasiswa Matematika dan Ilmu Pengetahuan Alam';
		});

		const longTitleMetrics = await page.evaluate(() => ({
			scrollWidth: document.documentElement.scrollWidth,
			innerWidth: window.innerWidth
		}));
		expect(longTitleMetrics.scrollWidth).toBeLessThanOrEqual(longTitleMetrics.innerWidth);

		const menuSummary = page.locator('header summary', { hasText: 'Menu' });
		await expect(menuSummary).toBeVisible();

		const box = await menuSummary.boundingBox();
		expect(box).not.toBeNull();
		expect(box!.height).toBeGreaterThanOrEqual(44);
	});

	test('konten publik dan menu ponsel tetap bekerja tanpa JavaScript', async ({ browser }) => {
		const context = await browser.newContext({
			javaScriptEnabled: false,
			viewport: { width: 320, height: 800 }
		});

		try {
			const page = await context.newPage();
			await page.goto('/');

			await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

			const mobileMenu = page.locator('header details');
			await mobileMenu.locator('summary', { hasText: 'Menu' }).click();

			await expect(mobileMenu.getByRole('link', { name: 'Profil' })).toBeVisible();
			await expect(mobileMenu.getByRole('link', { name: 'Kegiatan' })).toBeVisible();
		} finally {
			await context.close();
		}
	});

	test('navigasi keyboard Tab memindahkan fokus ke elemen interaktif', async ({
		page,
		browserName
	}) => {
		await page.goto('/');
		// Di Safari/WebKit macOS, Tab standar melewati tautan <a> kecuali memakai Option+Tab (Alt+Tab).
		const focusKey = browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab';
		await page.keyboard.press(focusKey);

		const desktopFocusedTag = await page.evaluate(() =>
			document.activeElement?.tagName.toLowerCase()
		);
		expect(['a', 'button', 'summary']).toContain(desktopFocusedTag);

		await page.setViewportSize({ width: 320, height: 800 });
		await page.goto('/');
		await page.keyboard.press('Tab');

		const mobileFocusedTag = await page.evaluate(() =>
			document.activeElement?.tagName.toLowerCase()
		);
		expect(['a', 'button', 'summary']).toContain(mobileFocusedTag);
	});
});
