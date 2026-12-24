import { expect, test } from '@playwright/test';
import {
	cleanupTestAdmin,
	runLocalD1Sql,
	seedTestAdminSession,
	sqlLiteral,
	withLocalD1Lock
} from '../helpers/e2e-session';

function expectAdminSecurityHeaders(headers: Record<string, string>) {
	expect(headers['cache-control']).toBe('private, no-store');
	expect(headers['x-robots-tag']).toContain('noindex');
	expect(headers['x-content-type-options']).toBe('nosniff');
	expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
	expect(headers['x-frame-options']).toBe('DENY');
	expect(headers['content-security-policy']).toContain("frame-ancestors 'none'");
}

test.describe('Tahap 2: Akses admin dan autentikasi', () => {
	test.describe.configure({ mode: 'serial', timeout: 90_000 });

	test('pengunjung tanpa login ke /admin dan /admin/akses diarahkan ke /admin/masuk dengan satu tombol login dan header keamanan', async ({
		page,
		request
	}) => {
		for (const protectedPath of ['/admin', '/admin/akses']) {
			const rawResponse = await request.get(protectedPath, { maxRedirects: 0 });
			expect(rawResponse.status()).toBe(303);
			expect(rawResponse.headers()['location']).toBe('/admin/masuk');
			expectAdminSecurityHeaders(rawResponse.headers());

			const pageResponse = await page.goto(protectedPath);
			expect(pageResponse).not.toBeNull();
			expect(pageResponse!.status()).toBe(200);
			expect(new URL(page.url()).pathname).toBe('/admin/masuk');
			expectAdminSecurityHeaders(pageResponse!.headers());

			const loginButtons = page.locator('main button');
			await expect(loginButtons).toHaveCount(1);
			await expect(page.getByRole('button', { name: 'Masuk dengan Google' })).toBeVisible();
		}
	});

	test('halaman /admin/masuk menampilkan pesan penolakan persis saat cookie rejected_admin_email tersedia', async ({
		context,
		page
	}) => {
		await context.addCookies([
			{
				name: 'rejected_admin_email',
				value: 'orangluar@example.org',
				domain: 'localhost',
				path: '/admin/masuk',
				httpOnly: true,
				sameSite: 'Lax'
			}
		]);

		const response = await page.goto('/admin/masuk');
		expect(response).not.toBeNull();
		expect(response!.status()).toBe(200);
		expectAdminSecurityHeaders(response!.headers());

		await expect(page.getByRole('alert')).toHaveText(
			'Email orangluar@example.org belum terdaftar sebagai pengurus. Minta admin IT menambahkannya.'
		);
	});

	test('pengurus berperan editor dapat membuka /admin tetapi mendapat HTTP 403 pada GET dan POST /admin/akses', async ({
		browser,
		baseURL
	}) => {
		await withLocalD1Lock(async () => {
			const editorEmail = 'editor.e2e@example.org';
			const origin = baseURL ?? 'http://localhost:4173';
			const context = await browser.newContext();

			try {
				const seeded = seedTestAdminSession({
					email: editorEmail,
					name: '[Contoh] Editor E2E',
					role: 'editor'
				});
				await context.addCookies([seeded.cookie]);

				const page = await context.newPage();
				const dashboardResponse = await page.goto('/admin');
				expect(dashboardResponse).not.toBeNull();
				expect(dashboardResponse!.status()).toBe(200);
				expectAdminSecurityHeaders(dashboardResponse!.headers());
				await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ringkasan pengurus');

				const getAccessResponse = await context.request.get('/admin/akses');
				expect(getAccessResponse.status()).toBe(403);
				expectAdminSecurityHeaders(getAccessResponse.headers());

				const postAddResponse = await context.request.post('/admin/akses?/tambah', {
					headers: { origin },
					form: {
						email: 'disisipkan.editor@example.org',
						name: '[Contoh] Tidak Sah',
						role: 'editor'
					}
				});
				expect(postAddResponse.status()).toBe(403);
				expectAdminSecurityHeaders(postAddResponse.headers());

				const postRoleResponse = await context.request.post('/admin/akses?/peran', {
					headers: { origin },
					form: {
						email: editorEmail,
						role: 'it'
					}
				});
				expect(postRoleResponse.status()).toBe(403);
				expectAdminSecurityHeaders(postRoleResponse.headers());

				const postStatusResponse = await context.request.post('/admin/akses?/status', {
					headers: { origin },
					form: {
						email: editorEmail,
						is_active: '0'
					}
				});
				expect(postStatusResponse.status()).toBe(403);
				expectAdminSecurityHeaders(postStatusResponse.headers());
			} finally {
				await context.close();
				cleanupTestAdmin(editorEmail);
				cleanupTestAdmin('disisipkan.editor@example.org');
			}
		});
	});

	test('admin IT dapat menambah pengurus baru dan menonaktifkannya hingga sesi browser pengurus tersebut langsung dicabut', async ({
		browser
	}) => {
		await withLocalD1Lock(async () => {
			const itEmail = 'it.e2e@example.org';
			const newMemberEmail = 'pengurus.baru@example.org';
			const itContext = await browser.newContext();
			const memberContext = await browser.newContext();

			try {
				cleanupTestAdmin(newMemberEmail);
				const itSession = seedTestAdminSession({
					email: itEmail,
					name: '[Contoh] Admin IT E2E',
					role: 'it'
				});
				await itContext.addCookies([itSession.cookie]);

				const itPage = await itContext.newPage();
				const accessResponse = await itPage.goto('/admin/akses');
				expect(accessResponse).not.toBeNull();
				expect(accessResponse!.status()).toBe(200);
				expectAdminSecurityHeaders(accessResponse!.headers());

				const addForm = itPage.locator('form[action="?/tambah"]');
				await addForm.locator('input[name="email"]').fill(newMemberEmail);
				await addForm.locator('input[name="name"]').fill('[Contoh] Pengurus Baru E2E');
				await addForm.locator('select[name="role"]').selectOption('editor');
				await addForm.locator('button[type="submit"]').click();

				const memberRow = itPage.locator('li.member-row', { hasText: newMemberEmail });
				await expect(memberRow).toBeVisible();
				await expect(memberRow).toContainText('Aktif');

				const memberSession = seedTestAdminSession({
					email: newMemberEmail,
					name: '[Contoh] Pengurus Baru E2E',
					role: 'editor'
				});
				await memberContext.addCookies([memberSession.cookie]);

				const memberPage = await memberContext.newPage();
				const activeMemberResp = await memberPage.goto('/admin');
				expect(activeMemberResp).not.toBeNull();
				expect(activeMemberResp!.status()).toBe(200);
				expect(new URL(memberPage.url()).pathname).toBe('/admin');
				await expect(memberPage.getByRole('heading', { level: 1 })).toHaveText(
					'Ringkasan pengurus'
				);

				await memberRow.getByRole('button', { name: 'Nonaktifkan' }).click();
				await expect(memberRow).toContainText('Nonaktif');

				const revokedResp = await memberPage.goto('/admin');
				expect(revokedResp).not.toBeNull();
				expect(new URL(memberPage.url()).pathname).toBe('/admin/masuk');
				expectAdminSecurityHeaders(revokedResp!.headers());
				await expect(memberPage.getByRole('button', { name: 'Masuk dengan Google' })).toBeVisible();
			} finally {
				await memberContext.close();
				await itContext.close();
				cleanupTestAdmin(newMemberEmail);
				cleanupTestAdmin(itEmail);
			}
		});
	});

	test('server menolak penonaktifan maupun penurunan peran admin IT aktif terakhir dan mempertahankan status aktif', async ({
		browser,
		baseURL
	}) => {
		await withLocalD1Lock(async () => {
			const soleItEmail = 'it.tunggal.e2e@example.org';
			const origin = baseURL ?? 'http://localhost:4173';
			const context = await browser.newContext();
			let pausedItEmails: string[] = [];

			try {
				const seeded = seedTestAdminSession({
					email: soleItEmail,
					name: '[Contoh] Admin IT Tunggal E2E',
					role: 'it'
				});

				const otherActiveItQuery = runLocalD1Sql(
					`SELECT email FROM admin_access WHERE role = 'it' AND is_active = 1 AND email != ${sqlLiteral(soleItEmail)};`
				);
				pausedItEmails = (otherActiveItQuery[0]?.results?.rows ?? [])
					.map((row) => row[0])
					.filter((value): value is string => typeof value === 'string' && value.length > 0);

				if (pausedItEmails.length > 0) {
					const inClause = pausedItEmails.map((email) => sqlLiteral(email)).join(', ');
					runLocalD1Sql(`UPDATE admin_access SET is_active = 0 WHERE email IN (${inClause});`);
				}

				await context.addCookies([seeded.cookie]);

				const page = await context.newPage();
				const accessResponse = await page.goto('/admin/akses');
				expect(accessResponse).not.toBeNull();
				expect(accessResponse!.status()).toBe(200);
				expectAdminSecurityHeaders(accessResponse!.headers());

				const soleRow = page.locator('li.member-row', { hasText: soleItEmail });
				await expect(soleRow).toBeVisible();
				await expect(soleRow).toContainText(
					'Admin IT aktif terakhir tidak bisa diturunkan perannya atau dinonaktifkan.'
				);
				await expect(soleRow.getByRole('button', { name: 'Nonaktifkan' })).toBeDisabled();

				const deactivateResponse = await context.request.post('/admin/akses?/status', {
					headers: { origin },
					form: {
						email: soleItEmail,
						is_active: '0'
					}
				});
				expect(deactivateResponse.status()).toBe(400);
				expectAdminSecurityHeaders(deactivateResponse.headers());
				expect(await deactivateResponse.text()).toContain(
					'Admin IT aktif terakhir tidak bisa dinonaktifkan.'
				);

				const demoteResponse = await context.request.post('/admin/akses?/peran', {
					headers: { origin },
					form: {
						email: soleItEmail,
						role: 'editor'
					}
				});
				expect(demoteResponse.status()).toBe(400);
				expectAdminSecurityHeaders(demoteResponse.headers());
				expect(await demoteResponse.text()).toContain(
					'Admin IT aktif terakhir tidak bisa diturunkan perannya.'
				);

				const dbCheck = runLocalD1Sql(
					`SELECT role, is_active FROM admin_access WHERE email = ${sqlLiteral(soleItEmail)};`
				);
				expect(dbCheck[0]?.results?.rows?.[0]).toEqual(['it', 1]);
			} finally {
				if (pausedItEmails.length > 0) {
					const inClause = pausedItEmails.map((email) => sqlLiteral(email)).join(', ');
					runLocalD1Sql(`UPDATE admin_access SET is_active = 1 WHERE email IN (${inClause});`);
				}
				await context.close();
				cleanupTestAdmin(soleItEmail);
			}
		});
	});
});
