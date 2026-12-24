import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import {
	AccessError,
	addAdminAccess,
	changeAdminRole,
	getActiveAdminByEmail,
	listAdminAccess,
	normalizeEmail,
	setAdminActiveStatus
} from '../../src/lib/server/access';
import { createAuth, validateNewAdminUser } from '../../src/lib/server/auth';

async function resetAuthTables(): Promise<void> {
	await env.DB.batch([
		env.DB.prepare('DELETE FROM session'),
		env.DB.prepare('DELETE FROM account'),
		env.DB.prepare('DELETE FROM verification'),
		env.DB.prepare('DELETE FROM user'),
		env.DB.prepare('DELETE FROM admin_access'),
		env.DB.prepare('DELETE FROM audit_log')
	]);
}

async function countUsers(): Promise<number> {
	const row = await env.DB.prepare('SELECT COUNT(*) AS total FROM user').first<{ total: number }>();
	return Number(row?.total ?? 0);
}

describe('autentikasi whitelist dan pengelolaan akses pengurus di D1', () => {
	beforeEach(async () => {
		await resetAuthTables();
	});

	it('menolak email di luar whitelist, akun nonaktif, dan email belum terverifikasi tanpa membuat baris di tabel user', async () => {
		const rejectedEmails: string[] = [];
		const auth = createAuth(env.DB, 'http://localhost:4173', {
			onRejectedEmail: (email) => rejectedEmails.push(email)
		});
		const ctx = await auth.$context;

		const googleSource = {
			method: 'oauth' as const,
			oauth: { providerId: 'google' }
		};

		// 1. Email tidak ada di admin_access
		await expect(
			ctx.internalAdapter.createUser(
				{
					email: 'orangluar@example.org',
					name: '[Contoh] Orang Luar',
					emailVerified: true
				},
				googleSource
			)
		).rejects.toThrow();
		expect(rejectedEmails).toEqual(['orangluar@example.org']);
		expect(await countUsers()).toBe(0);

		// 2. Email terdaftar di admin_access tetapi is_active = 0
		await env.DB.prepare(
			`INSERT INTO admin_access (email, name, role, is_active, added_by)
			 VALUES (?, ?, ?, 0, ?)`
		)
			.bind('nonaktif@example.org', '[Contoh] Pengurus Nonaktif', 'editor', 'it1@example.org')
			.run();

		await expect(
			ctx.internalAdapter.createUser(
				{
					email: 'nonaktif@example.org',
					name: '[Contoh] Pengurus Nonaktif',
					emailVerified: true
				},
				googleSource
			)
		).rejects.toThrow();
		expect(rejectedEmails).toEqual(['orangluar@example.org', 'nonaktif@example.org']);
		expect(await countUsers()).toBe(0);

		// 3. Email aktif di admin_access tetapi emailVerified = false
		await env.DB.prepare(
			`INSERT INTO admin_access (email, name, role, is_active, added_by)
			 VALUES (?, ?, ?, 1, ?)`
		)
			.bind('belumverif@example.org', '[Contoh] Belum Verifikasi', 'editor', 'it1@example.org')
			.run();

		await expect(
			ctx.internalAdapter.createUser(
				{
					email: 'belumverif@example.org',
					name: '[Contoh] Belum Verifikasi',
					emailVerified: false
				},
				googleSource
			)
		).rejects.toThrow();
		expect(rejectedEmails).toEqual([
			'orangluar@example.org',
			'nonaktif@example.org',
			'belumverif@example.org'
		]);
		expect(await countUsers()).toBe(0);

		// 4. Validasi langsung menolak dan menerima sesuai aturan
		const denied = await validateNewAdminUser(env.DB, {
			email: 'orangluar@example.org',
			emailVerified: true
		});
		expect(denied.allowed).toBe(false);

		const allowed = await validateNewAdminUser(env.DB, {
			email: 'BELUMVERIF@example.org',
			emailVerified: true
		});
		expect(allowed.allowed).toBe(true);
	});

	it('menonaktifkan pengurus mencabut akses aktif, menghapus semua sesinya, dan mencatat audit_log', async () => {
		const now = Date.now();
		const expiresAt = now + 3_600_000;

		await env.DB.batch([
			env.DB.prepare(
				`INSERT INTO admin_access (email, name, role, is_active, added_by)
				 VALUES (?, ?, ?, 1, ?)`
			).bind('it1@example.org', '[Contoh] Admin IT 1', 'it', 'seed'),
			env.DB.prepare(
				`INSERT INTO admin_access (email, name, role, is_active, added_by)
				 VALUES (?, ?, ?, 1, ?)`
			).bind('dicabut@example.org', '[Contoh] Pengurus Dicabut', 'editor', 'it1@example.org'),
			env.DB.prepare(
				`INSERT INTO user (id, name, email, email_verified, created_at, updated_at)
				 VALUES (?, ?, ?, 1, ?, ?)`
			).bind('user-dicabut', '[Contoh] Pengurus Dicabut', 'dicabut@example.org', now, now),
			env.DB.prepare(
				`INSERT INTO session (id, expires_at, token, created_at, updated_at, user_id)
				 VALUES (?, ?, ?, ?, ?, ?)`
			).bind('sess-1', expiresAt, 'token-dicabut-1', now, now, 'user-dicabut'),
			env.DB.prepare(
				`INSERT INTO session (id, expires_at, token, created_at, updated_at, user_id)
				 VALUES (?, ?, ?, ?, ?, ?)`
			).bind('sess-2', expiresAt, 'token-dicabut-2', now, now, 'user-dicabut')
		]);

		expect(await getActiveAdminByEmail(env.DB, 'dicabut@example.org')).not.toBeNull();

		const updated = await setAdminActiveStatus(
			env.DB,
			'it1@example.org',
			'dicabut@example.org',
			false
		);
		expect(updated.isActive).toBe(false);

		const accessRow = await env.DB.prepare('SELECT is_active FROM admin_access WHERE email = ?')
			.bind('dicabut@example.org')
			.first<{ is_active: number }>();
		expect(accessRow?.is_active).toBe(0);

		const remainingSessions = await env.DB.prepare(
			'SELECT COUNT(*) AS total FROM session WHERE user_id = ?'
		)
			.bind('user-dicabut')
			.first<{ total: number }>();
		expect(Number(remainingSessions?.total ?? -1)).toBe(0);

		expect(await getActiveAdminByEmail(env.DB, 'dicabut@example.org')).toBeNull();

		const auditRow = await env.DB.prepare(
			`SELECT actor_email, action, entity_type, entity_id
			 FROM audit_log
			 WHERE entity_id = ?
			 ORDER BY created_at DESC
			 LIMIT 1`
		)
			.bind('dicabut@example.org')
			.first<{
				actor_email: string;
				action: string;
				entity_type: string;
				entity_id: string;
			}>();

		expect(auditRow).toEqual({
			actor_email: 'it1@example.org',
			action: 'access_change',
			entity_type: 'admin_access',
			entity_id: 'dicabut@example.org'
		});
	});

	it('melarang penonaktifan atau penurunan peran admin IT aktif terakhir sampai ada pengganti', async () => {
		await env.DB.prepare(
			`INSERT INTO admin_access (email, name, role, is_active, added_by)
			 VALUES (?, ?, ?, 1, ?)`
		)
			.bind('it1@example.org', '[Contoh] Admin IT Tunggal', 'it', 'seed')
			.run();

		try {
			await setAdminActiveStatus(env.DB, 'it1@example.org', 'it1@example.org', false);
			expect.unreachable('Penonaktifan admin IT terakhir seharusnya melempar AccessError.');
		} catch (error) {
			expect(error).toBeInstanceOf(AccessError);
			expect((error as AccessError).status).toBe(400);
		}

		try {
			await changeAdminRole(env.DB, 'it1@example.org', 'it1@example.org', 'editor');
			expect.unreachable('Penurunan peran admin IT terakhir seharusnya melempar AccessError.');
		} catch (error) {
			expect(error).toBeInstanceOf(AccessError);
			expect((error as AccessError).status).toBe(400);
		}

		const stillActive = await env.DB.prepare(
			'SELECT role, is_active FROM admin_access WHERE email = ?'
		)
			.bind('it1@example.org')
			.first<{ role: string; is_active: number }>();
		expect(stillActive).toEqual({ role: 'it', is_active: 1 });

		await addAdminAccess(env.DB, 'it1@example.org', {
			email: 'it2@example.org',
			name: '[Contoh] Admin IT Kedua',
			role: 'it'
		});

		const demoted = await changeAdminRole(env.DB, 'it2@example.org', 'it1@example.org', 'editor');
		expect(demoted.role).toBe('editor');

		const deactivated = await setAdminActiveStatus(
			env.DB,
			'it2@example.org',
			'it1@example.org',
			false
		);
		expect(deactivated.isActive).toBe(false);

		const afterRow = await env.DB.prepare(
			'SELECT role, is_active FROM admin_access WHERE email = ?'
		)
			.bind('it1@example.org')
			.first<{ role: string; is_active: number }>();
		expect(afterRow).toEqual({ role: 'editor', is_active: 0 });
	});

	it('menormalisasi email menjadi huruf kecil tanpa spasi dan menolak duplikat di addAdminAccess', async () => {
		expect(normalizeEmail('  Pengurus.Test@EXAMPLE.ORG  ')).toBe('pengurus.test@example.org');

		const added = await addAdminAccess(env.DB, '  IT1@EXAMPLE.ORG  ', {
			email: '  Pengurus.Test@EXAMPLE.ORG  ',
			name: '  [Contoh] Pengurus Baru  ',
			role: 'editor'
		});

		expect(added.email).toBe('pengurus.test@example.org');
		expect(added.name).toBe('[Contoh] Pengurus Baru');
		expect(added.role).toBe('editor');
		expect(added.isActive).toBe(true);
		expect(added.addedBy).toBe('it1@example.org');

		const list = await listAdminAccess(env.DB);
		expect(list.map((item) => item.email)).toContain('pengurus.test@example.org');

		try {
			await addAdminAccess(env.DB, 'it1@example.org', {
				email: 'PENGURUS.TEST@example.org',
				name: '[Contoh] Duplikat',
				role: 'editor'
			});
			expect.unreachable('Duplikat email seharusnya melempar AccessError.');
		} catch (error) {
			expect(error).toBeInstanceOf(AccessError);
			expect((error as AccessError).status).toBe(400);
		}

		try {
			await addAdminAccess(env.DB, 'it1@example.org', {
				email: 'tidak valid@example.org',
				name: '[Contoh] Email Spasi',
				role: 'editor'
			});
			expect.unreachable('Email berspasi seharusnya melempar AccessError.');
		} catch (error) {
			expect(error).toBeInstanceOf(AccessError);
			expect((error as AccessError).status).toBe(400);
		}
	});
});
