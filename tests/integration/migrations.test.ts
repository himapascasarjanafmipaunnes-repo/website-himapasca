/// <reference types="@cloudflare/vitest-plugin/types" />
import { applyD1Migrations, type D1Migration } from 'cloudflare:test';
import { env } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';

const testEnv = env as typeof env & { TEST_MIGRATIONS: D1Migration[] };

const EXPECTED_TABLES = [
	'account',
	'admin_access',
	'audit_log',
	'board_members',
	'contact_links',
	'divisions',
	'documents',
	'event_media',
	'events',
	'media',
	'pages',
	'periods',
	'posts',
	'session',
	'site_settings',
	'user',
	'verification'
] as const;

describe('migrasi D1 dan aturan skema', () => {
	it('membentuk seluruh 17 tabel aplikasi dan Better Auth di D1', async () => {
		const { results } = await env.DB.prepare(
			"SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name != 'd1_migrations' ORDER BY name"
		).all<{ name: string }>();

		const tableNames = results.map((row) => row.name);
		expect(tableNames).toEqual([...EXPECTED_TABLES]);
	});

	it('menegakkan indeks unik parsial periods_single_current_idx', async () => {
		const indexRow = await env.DB.prepare(
			"SELECT name FROM sqlite_master WHERE type = 'index' AND name = 'periods_single_current_idx'"
		).first<{ name: string }>();
		expect(indexRow?.name).toBe('periods_single_current_idx');

		await env.DB.prepare(
			`INSERT INTO periods (id, name, slug, starts_on, ends_on, is_current)
			 VALUES (?, ?, ?, ?, ?, ?)`
		)
			.bind(
				'mig-period-cur-1',
				'[Contoh] 2026/2027',
				'mig-2026-2027',
				'2026-01-01',
				'2026-12-31',
				1
			)
			.run();

		await expect(
			env.DB.prepare(
				`INSERT INTO periods (id, name, slug, starts_on, ends_on, is_current)
				 VALUES (?, ?, ?, ?, ?, ?)`
			)
				.bind(
					'mig-period-cur-2',
					'[Contoh] 2027/2028',
					'mig-2027-2028',
					'2027-01-01',
					'2027-12-31',
					1
				)
				.run()
		).rejects.toThrow(/UNIQUE constraint failed/i);

		await env.DB.prepare(
			`INSERT INTO periods (id, name, slug, starts_on, ends_on, is_current)
			 VALUES (?, ?, ?, ?, ?, ?)`
		)
			.bind(
				'mig-period-old-1',
				'[Contoh] 2024/2025',
				'mig-2024-2025',
				'2024-01-01',
				'2024-12-31',
				0
			)
			.run();

		await env.DB.prepare(
			`INSERT INTO periods (id, name, slug, starts_on, ends_on, is_current)
			 VALUES (?, ?, ?, ?, ?, ?)`
		)
			.bind(
				'mig-period-old-2',
				'[Contoh] 2025/2026',
				'mig-2025-2026',
				'2025-01-01',
				'2025-12-31',
				0
			)
			.run();

		const counts = await env.DB.prepare(
			`SELECT
				SUM(CASE WHEN is_current = 1 THEN 1 ELSE 0 END) AS current_count,
				SUM(CASE WHEN is_current = 0 THEN 1 ELSE 0 END) AS past_count
			 FROM periods
			 WHERE id LIKE 'mig-period-%'`
		).first<{ current_count: number; past_count: number }>();

		expect(counts).toEqual({
			current_count: 1,
			past_count: 2
		});
	});

	it('tetap idempoten saat applyD1Migrations dijalankan ulang di database yang sudah berisi data', async () => {
		await env.DB.prepare(
			`INSERT INTO site_settings (id, org_name, short_name, description, timezone)
			 VALUES (1, ?, ?, ?, ?)
			 ON CONFLICT(id) DO UPDATE SET org_name = excluded.org_name`
		)
			.bind(
				'Himpunan Mahasiswa Pascasarjana FMIPA UNNES',
				'Hima Pasca FMIPA',
				'Himpunan mahasiswa pascasarjana di FMIPA Universitas Negeri Semarang.',
				'Asia/Jakarta'
			)
			.run();

		await env.DB.prepare(
			`INSERT INTO admin_access (email, name, role, is_active, added_by)
			 VALUES (?, ?, ?, ?, ?)
			 ON CONFLICT(email) DO UPDATE SET name = excluded.name`
		)
			.bind('mig.it@example.org', '[Contoh] Admin Migrasi', 'it', 1, 'test')
			.run();

		await env.DB.prepare(
			`INSERT INTO periods (id, name, slug, starts_on, ends_on, is_current)
			 VALUES (?, ?, ?, ?, ?, ?)
			 ON CONFLICT(id) DO UPDATE SET name = excluded.name`
		)
			.bind('mig-idem-period', '[Contoh] 2023/2024', 'mig-2023-2024', '2023-01-01', '2023-12-31', 0)
			.run();

		const countRows = async () => {
			const counts: Record<string, number> = {};
			for (const table of EXPECTED_TABLES) {
				const row = await env.DB.prepare(`SELECT COUNT(*) AS total FROM "${table}"`).first<{
					total: number;
				}>();
				counts[table] = row?.total ?? 0;
			}
			return counts;
		};

		const beforeCounts = await countRows();
		expect(beforeCounts.site_settings).toBeGreaterThanOrEqual(1);
		expect(beforeCounts.admin_access).toBeGreaterThanOrEqual(1);
		expect(beforeCounts.periods).toBeGreaterThanOrEqual(1);

		await applyD1Migrations(testEnv.DB, testEnv.TEST_MIGRATIONS);

		const afterCounts = await countRows();
		expect(afterCounts).toEqual(beforeCounts);
	});
});
