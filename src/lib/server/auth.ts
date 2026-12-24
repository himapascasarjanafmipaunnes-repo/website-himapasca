import { env } from 'cloudflare:workers';
import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { APIError } from 'better-auth/api';
import { eq } from 'drizzle-orm';
import { getActiveAdminByEmail, normalizeEmail, type AdminAccessRecord } from './access';
import { getDb } from './db';
import * as schema from './db/schema';

export const REJECTED_EMAIL_COOKIE = 'rejected_admin_email';

export type AdminUserValidationResult =
	| {
			allowed: true;
			normalizedEmail: string;
			admin: AdminAccessRecord;
	  }
	| {
			allowed: false;
			normalizedEmail: string;
			reason: string;
	  };

export interface CreateAuthOptions {
	secret?: string;
	googleClientId?: string;
	googleClientSecret?: string;
	onRejectedEmail?: (email: string) => void;
}

function readEnvSecret(
	key: 'BETTER_AUTH_SECRET' | 'GOOGLE_CLIENT_ID' | 'GOOGLE_CLIENT_SECRET'
): string | undefined {
	const value = (env as Record<string, unknown>)[key];
	if (typeof value === 'string' && value.trim().length > 0) {
		return value.trim();
	}
	return undefined;
}

export async function validateNewAdminUser(
	d1: D1Database,
	candidate: { email: string; emailVerified?: boolean | null }
): Promise<AdminUserValidationResult> {
	const normalizedEmail = normalizeEmail(candidate.email ?? '');

	if (!candidate.emailVerified) {
		return {
			allowed: false,
			normalizedEmail,
			reason: 'Email akun Google belum terverifikasi.'
		};
	}

	if (!normalizedEmail) {
		return {
			allowed: false,
			normalizedEmail,
			reason: 'Alamat email tidak ditemukan.'
		};
	}

	const admin = await getActiveAdminByEmail(d1, normalizedEmail);
	if (!admin) {
		return {
			allowed: false,
			normalizedEmail,
			reason: `Email ${normalizedEmail} belum terdaftar sebagai pengurus. Minta admin IT menambahkannya.`
		};
	}

	return {
		allowed: true,
		normalizedEmail,
		admin
	};
}

export function createAuth(d1: D1Database, requestOrigin: string, options?: CreateAuthOptions) {
	const secret = options?.secret ?? readEnvSecret('BETTER_AUTH_SECRET');
	const googleClientId = options?.googleClientId ?? readEnvSecret('GOOGLE_CLIENT_ID') ?? '';
	const googleClientSecret =
		options?.googleClientSecret ?? readEnvSecret('GOOGLE_CLIENT_SECRET') ?? '';

	return betterAuth({
		...(secret ? { secret } : {}),
		database: drizzleAdapter(getDb(d1), {
			provider: 'sqlite',
			schema
		}),
		baseURL: requestOrigin,
		trustedOrigins: [requestOrigin],
		emailAndPassword: {
			enabled: false
		},
		socialProviders: {
			google: {
				clientId: googleClientId,
				clientSecret: googleClientSecret,
				scope: ['openid', 'email', 'profile']
			}
		},
		onAPIError: {
			errorURL: '/admin/masuk'
		},
		databaseHooks: {
			user: {
				create: {
					before: async (candidate) => {
						const result = await validateNewAdminUser(d1, {
							email: candidate.email,
							emailVerified: candidate.emailVerified
						});

						if (!result.allowed) {
							if (result.normalizedEmail) {
								options?.onRejectedEmail?.(result.normalizedEmail);
							}
							throw new APIError('FORBIDDEN', {
								code: 'ADMIN_EMAIL_NOT_ALLOWED',
								message: result.reason
							});
						}

						return {
							data: {
								...candidate,
								email: result.normalizedEmail
							}
						};
					}
				}
			},
			session: {
				create: {
					before: async (sessionData) => {
						const db = getDb(d1);
						const rows = await db
							.select({ email: schema.user.email })
							.from(schema.user)
							.where(eq(schema.user.id, sessionData.userId))
							.limit(1);

						const userRow = rows[0];
						if (!userRow) {
							throw new APIError('FORBIDDEN', {
								code: 'ADMIN_ACCESS_INACTIVE',
								message: 'Akses pengurus sudah dinonaktifkan.'
							});
						}

						const normalized = normalizeEmail(userRow.email);
						const active = await getActiveAdminByEmail(d1, normalized);
						if (!active) {
							options?.onRejectedEmail?.(normalized);
							throw new APIError('FORBIDDEN', {
								code: 'ADMIN_ACCESS_INACTIVE',
								message: 'Akses pengurus sudah dinonaktifkan.'
							});
						}
					}
				}
			}
		}
	});
}
