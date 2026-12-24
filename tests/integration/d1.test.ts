import { env } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';

describe('binding D1 lokal di workerd', () => {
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
});
