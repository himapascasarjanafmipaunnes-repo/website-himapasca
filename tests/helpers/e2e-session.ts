import { execFileSync } from 'node:child_process';
import { createHash, createHmac, randomBytes, randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, rmdirSync, statSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import type { Cookie } from '@playwright/test';

export const LOCAL_D1_DATABASE_ID = 'ce858338-617f-49bc-a5f9-f208f84a3e38';
export const SESSION_COOKIE_NAME = 'better-auth.session_token';

const REPO_ROOT = path.resolve(import.meta.dirname, '../..');
const DEV_VARS_PATH = path.join(REPO_ROOT, '.dev.vars');
const LOCK_DIR = path.join(os.tmpdir(), 'website-himapasca-e2e-d1.lock');

export interface D1RawResult {
	success: boolean;
	results?: {
		columns: string[];
		rows: unknown[][];
	};
}

export interface SeedTestAdminSessionOptions {
	email: string;
	name: string;
	role: 'editor' | 'it';
	isActive?: boolean;
}

export interface SeededAdminSession {
	userId: string;
	token: string;
	cookie: Pick<Cookie, 'name' | 'value' | 'domain' | 'path' | 'httpOnly' | 'sameSite'>;
}

function normalizeEmail(email: string): string {
	return email.trim().toLowerCase();
}

export function sqlLiteral(value: string | number | null | undefined): string {
	if (value === null || value === undefined) {
		return 'NULL';
	}
	if (typeof value === 'number') {
		if (!Number.isFinite(value)) {
			throw new Error(`Nilai numerik SQL tidak valid: ${String(value)}`);
		}
		return String(value);
	}
	if (value.includes('\0')) {
		throw new Error('String SQL tidak boleh mengandung karakter NUL.');
	}
	return `'${value.replaceAll("'", "''")}'`;
}

function readBetterAuthSecret(): string {
	const envSecret = process.env.BETTER_AUTH_SECRET?.trim();
	if (envSecret) {
		return envSecret;
	}

	let raw: string;
	try {
		raw = readFileSync(DEV_VARS_PATH, 'utf8');
	} catch {
		throw new Error('BETTER_AUTH_SECRET tidak ditemukan di environment maupun .dev.vars.');
	}

	for (const line of raw.split(/\r?\n/)) {
		const trimmed = line.trim();
		if (!trimmed || trimmed.startsWith('#')) {
			continue;
		}
		const eqIndex = trimmed.indexOf('=');
		if (eqIndex <= 0) {
			continue;
		}
		const key = trimmed.slice(0, eqIndex).trim();
		if (key !== 'BETTER_AUTH_SECRET') {
			continue;
		}
		let value = trimmed.slice(eqIndex + 1).trim();
		if (
			(value.startsWith('"') && value.endsWith('"')) ||
			(value.startsWith("'") && value.endsWith("'"))
		) {
			value = value.slice(1, -1);
		}
		if (value) {
			return value;
		}
	}

	throw new Error('BETTER_AUTH_SECRET kosong di .dev.vars.');
}

/**
 * Menghasilkan nilai cookie sesi bertanda tangan HMAC-SHA256 yang identik dengan
 * `signCookieValue` milik `better-call` / Better Auth 1.7.32.
 */
export function signBetterAuthCookieValue(token: string, secret?: string): string {
	const resolvedSecret = secret ?? readBetterAuthSecret();
	const signature = createHmac('sha256', resolvedSecret).update(token).digest('base64');
	return encodeURIComponent(`${token}.${signature}`);
}

function sleepSync(ms: number): void {
	Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

export function runLocalD1Sql(sql: string): D1RawResult[] {
	const npxBin = process.platform === 'win32' ? 'npx.cmd' : 'npx';
	const maxAttempts = 5;

	for (let attempt = 1; attempt <= maxAttempts; attempt++) {
		try {
			const stdout = execFileSync(
				npxBin,
				['cf', 'd1', 'raw', LOCAL_D1_DATABASE_ID, '--local', '--quiet', '--sql', sql],
				{
					cwd: REPO_ROOT,
					encoding: 'utf8',
					stdio: ['ignore', 'pipe', 'pipe']
				}
			);

			const trimmed = stdout.trim();
			if (!trimmed) {
				return [];
			}

			const parsed = JSON.parse(trimmed) as D1RawResult[];
			if (!Array.isArray(parsed) || parsed.some((item) => item?.success !== true)) {
				throw new Error('Perintah SQL D1 lokal mengembalikan status gagal.');
			}

			return parsed;
		} catch (error) {
			const message = error instanceof Error ? error.message : String(error);
			const isBusy = /SQLITE_BUSY|database is locked/i.test(message);
			if (isBusy && attempt < maxAttempts) {
				sleepSync(150 * attempt);
				continue;
			}
			throw error;
		}
	}

	return [];
}

/**
 * Mengunci akses mutasi D1 lokal antar-proses worker Playwright (Chromium & WebKit)
 * agar tes yang memodifikasi `admin_access` tidak saling menimpa.
 */
export async function withLocalD1Lock<T>(fn: () => Promise<T>): Promise<T> {
	const timeoutMs = 45_000;
	const staleLockMs = 60_000;
	const startedAt = Date.now();

	while (true) {
		try {
			mkdirSync(LOCK_DIR);
			break;
		} catch (error) {
			const code = (error as NodeJS.ErrnoException)?.code;
			if (code !== 'EEXIST') {
				throw error;
			}

			try {
				const stats = statSync(LOCK_DIR);
				if (Date.now() - stats.mtimeMs > staleLockMs) {
					rmdirSync(LOCK_DIR);
					continue;
				}
			} catch {
				// Lock baru saja dilepas proses lain.
			}

			if (Date.now() - startedAt > timeoutMs) {
				throw new Error('Timeout menunggu kunci D1 lokal untuk tes E2E.');
			}

			await new Promise((resolve) => setTimeout(resolve, 100));
		}
	}

	try {
		return await fn();
	} finally {
		try {
			rmdirSync(LOCK_DIR);
		} catch {
			// Abaikan jika sudah dihapus.
		}
	}
}

export function seedTestAdminSession({
	email,
	name,
	role,
	isActive = true
}: SeedTestAdminSessionOptions): SeededAdminSession {
	const normalizedEmail = normalizeEmail(email);
	const now = Date.now();
	const defaultUserId = `e2e-user-${createHash('sha256').update(normalizedEmail).digest('hex').slice(0, 16)}`;

	const sessionId = `e2e-sess-${randomUUID()}`;
	const token = randomBytes(24).toString('hex');
	const expiresAt = now + 7 * 24 * 60 * 60 * 1000;

	const results = runLocalD1Sql(`
		INSERT INTO admin_access (email, name, role, is_active, added_by, created_at)
		VALUES (
			${sqlLiteral(normalizedEmail)},
			${sqlLiteral(name)},
			${sqlLiteral(role)},
			${isActive ? 1 : 0},
			'e2e-test',
			${now}
		)
		ON CONFLICT(email) DO UPDATE SET
			name = excluded.name,
			role = excluded.role,
			is_active = excluded.is_active;

		INSERT INTO user (id, name, email, email_verified, created_at, updated_at)
		VALUES (
			${sqlLiteral(defaultUserId)},
			${sqlLiteral(name)},
			${sqlLiteral(normalizedEmail)},
			1,
			${now},
			${now}
		)
		ON CONFLICT(email) DO UPDATE SET
			name = excluded.name,
			email_verified = 1,
			updated_at = excluded.updated_at;

		INSERT INTO session (id, expires_at, token, created_at, updated_at, user_id)
		VALUES (
			${sqlLiteral(sessionId)},
			${expiresAt},
			${sqlLiteral(token)},
			${now},
			${now},
			(SELECT id FROM user WHERE email = ${sqlLiteral(normalizedEmail)} LIMIT 1)
		);

		SELECT id FROM user WHERE email = ${sqlLiteral(normalizedEmail)} LIMIT 1;
	`);

	const selectResult = results[results.length - 1];
	const existingId = selectResult?.results?.rows?.[0]?.[0];
	const userId = typeof existingId === 'string' && existingId ? existingId : defaultUserId;

	const signedValue = signBetterAuthCookieValue(token);

	return {
		userId,
		token,
		cookie: {
			name: SESSION_COOKIE_NAME,
			value: signedValue,
			domain: 'localhost',
			path: '/',
			httpOnly: true,
			sameSite: 'Lax'
		}
	};
}

export function cleanupTestAdmin(email: string): void {
	const normalizedEmail = normalizeEmail(email);
	const literal = sqlLiteral(normalizedEmail);

	runLocalD1Sql(`
		DELETE FROM session WHERE user_id IN (SELECT id FROM user WHERE email = ${literal});
		DELETE FROM account WHERE user_id IN (SELECT id FROM user WHERE email = ${literal});
		DELETE FROM user WHERE email = ${literal};
		DELETE FROM admin_access WHERE email = ${literal};
		DELETE FROM audit_log WHERE actor_email = ${literal} OR entity_id = ${literal};
	`);
}
