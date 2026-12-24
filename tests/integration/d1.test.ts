import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_SITE_SETTINGS, loadSiteSettings } from '../../src/lib/server/site';

describe('binding D1 lokal di workerd', () => {
	beforeEach(async () => {
		await env.DB.batch([
			env.DB.prepare('DELETE FROM contact_links'),
			env.DB.prepare('DELETE FROM site_settings')
		]);
	});

	it('dapat membuat tabel sementara, menulis baris, dan membacanya kembali', async () => {
		expect(env.DB).toBeDefined();

		await env.DB.prepare(
			'CREATE TABLE IF NOT EXISTS _healthcheck (id TEXT PRIMARY KEY, label TEXT NOT NULL)'
		).run();

		await env.DB.prepare('INSERT OR REPLACE INTO _healthcheck (id, label) VALUES (?, ?)')
			.bind('cek-1', '[Contoh] cek d1')
			.run();

		const row = await env.DB.prepare('SELECT id, label FROM _healthcheck WHERE id = ?')
			.bind('cek-1')
			.first<{ id: string; label: string }>();

		expect(row).toEqual({
			id: 'cek-1',
			label: '[Contoh] cek d1'
		});
	});

	it('loadSiteSettings mengembalikan bawaan saat database belum berisi site_settings', async () => {
		const fallbackFromDb = await loadSiteSettings(env.DB);
		const fallbackWithoutDb = await loadSiteSettings();

		expect(fallbackFromDb).toEqual(DEFAULT_SITE_SETTINGS);
		expect(fallbackWithoutDb).toEqual(DEFAULT_SITE_SETTINGS);
	});

	it('loadSiteSettings membaca site_settings dan contact_links terurut dari D1', async () => {
		await env.DB.batch([
			env.DB.prepare(
				`INSERT INTO site_settings (
					id, org_name, short_name, description, faculty, university, timezone
				) VALUES (1, ?, ?, ?, ?, ?, ?)`
			).bind(
				'[Contoh] Himpunan Pascasarjana FMIPA UNNES',
				'[Contoh] Hima Pasca',
				'[Contoh] Deskripsi himpunan dari D1.',
				'Fakultas Matematika dan Ilmu Pengetahuan Alam',
				'Universitas Negeri Semarang',
				'Asia/Jakarta'
			),
			env.DB.prepare(
				`INSERT INTO contact_links (id, kind, label, url, sort_order)
				 VALUES (?, ?, ?, ?, ?)`
			).bind('d1-link-2', 'instagram', '[Contoh] Instagram', 'https://instagram.com/example', 20),
			env.DB.prepare(
				`INSERT INTO contact_links (id, kind, label, url, sort_order)
				 VALUES (?, ?, ?, ?, ?)`
			).bind(
				'd1-link-1',
				'email',
				'[Contoh] Email Sekretariat',
				'mailto:sekretariat@example.org',
				10
			)
		]);

		const loaded = await loadSiteSettings(env.DB);

		expect(loaded.orgName).toBe('[Contoh] Himpunan Pascasarjana FMIPA UNNES');
		expect(loaded.shortName).toBe('[Contoh] Hima Pasca');
		expect(loaded.description).toBe('[Contoh] Deskripsi himpunan dari D1.');
		expect(loaded.faculty).toBe('Fakultas Matematika dan Ilmu Pengetahuan Alam');
		expect(loaded.university).toBe('Universitas Negeri Semarang');
		expect(loaded.timezone).toBe('Asia/Jakarta');
		expect(loaded.contactLinks).toEqual([
			{
				id: 'd1-link-1',
				kind: 'email',
				label: '[Contoh] Email Sekretariat',
				url: 'mailto:sekretariat@example.org',
				sortOrder: 10
			},
			{
				id: 'd1-link-2',
				kind: 'instagram',
				label: '[Contoh] Instagram',
				url: 'https://instagram.com/example',
				sortOrder: 20
			}
		]);
	});
});
