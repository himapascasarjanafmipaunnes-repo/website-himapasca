import { and, asc, desc, eq, inArray, sql } from 'drizzle-orm';
import { getDb, type AppDatabase } from './db';
import { adminAccess, auditLog, session, user } from './db/schema';

export type AdminRole = 'editor' | 'it';

export interface AdminAccessRecord {
	email: string;
	name: string;
	role: AdminRole;
	isActive: boolean;
	addedBy: string | null;
	createdAt: Date;
}

export class AccessError extends Error {
	readonly status: number;
	readonly field?: string;

	constructor(status: number, message: string, field?: string) {
		super(message);
		this.name = 'AccessError';
		this.status = status;
		this.field = field;
	}
}

export function normalizeEmail(raw: string): string {
	return raw.trim().toLowerCase();
}

function isValidEmail(email: string): boolean {
	if (!email || /\s/.test(email)) {
		return false;
	}

	const parts = email.split('@');
	if (parts.length !== 2) {
		return false;
	}

	const [localPart, domainPart] = parts;
	if (!localPart || !domainPart) {
		return false;
	}

	if (
		!domainPart.includes('.') ||
		domainPart.startsWith('.') ||
		domainPart.endsWith('.') ||
		domainPart.includes('..')
	) {
		return false;
	}

	return true;
}

function isValidRole(value: unknown): value is AdminRole {
	return value === 'editor' || value === 'it';
}

function mapAdminRow(row: typeof adminAccess.$inferSelect): AdminAccessRecord {
	return {
		email: row.email,
		name: row.name,
		role: row.role,
		isActive: row.isActive === 1,
		addedBy: row.addedBy,
		createdAt: row.createdAt
	};
}

async function findAdminByEmail(db: AppDatabase, email: string): Promise<AdminAccessRecord | null> {
	const normalized = normalizeEmail(email);
	if (!normalized) {
		return null;
	}

	const rows = await db
		.select()
		.from(adminAccess)
		.where(eq(sql`lower(${adminAccess.email})`, normalized))
		.limit(1);

	const row = rows[0];
	return row ? mapAdminRow(row) : null;
}

async function countActiveItAdmins(db: AppDatabase): Promise<number> {
	const rows = await db
		.select({ total: sql<number>`count(*)` })
		.from(adminAccess)
		.where(and(eq(adminAccess.role, 'it'), eq(adminAccess.isActive, 1)));

	return Number(rows[0]?.total ?? 0);
}

export async function getActiveAdminByEmail(
	d1: D1Database,
	email: string
): Promise<AdminAccessRecord | null> {
	const normalized = normalizeEmail(email);
	if (!normalized) {
		return null;
	}

	const db = getDb(d1);
	const rows = await db
		.select()
		.from(adminAccess)
		.where(and(eq(sql`lower(${adminAccess.email})`, normalized), eq(adminAccess.isActive, 1)))
		.limit(1);

	const row = rows[0];
	return row ? mapAdminRow(row) : null;
}

export async function listAdminAccess(d1: D1Database): Promise<AdminAccessRecord[]> {
	const db = getDb(d1);
	const rows = await db
		.select()
		.from(adminAccess)
		.orderBy(
			desc(adminAccess.isActive),
			sql`case when ${adminAccess.role} = 'it' then 0 else 1 end asc`,
			asc(adminAccess.email)
		);

	return rows.map(mapAdminRow);
}

export async function deleteSessionsForEmail(d1: D1Database, email: string): Promise<void> {
	const normalized = normalizeEmail(email);
	if (!normalized) {
		return;
	}

	const db = getDb(d1);
	const matchingUsers = await db
		.select({ id: user.id })
		.from(user)
		.where(eq(sql`lower(${user.email})`, normalized));

	if (matchingUsers.length === 0) {
		return;
	}

	const userIds = matchingUsers.map((row) => row.id);
	await db.delete(session).where(inArray(session.userId, userIds));
}

export async function addAdminAccess(
	d1: D1Database,
	actorEmail: string,
	input: { email: string; name: string; role: AdminRole }
): Promise<AdminAccessRecord> {
	const normalizedEmail = normalizeEmail(input.email ?? '');
	if (!isValidEmail(normalizedEmail)) {
		throw new AccessError(400, 'Masukkan alamat email yang valid tanpa spasi.', 'email');
	}

	const trimmedName = (input.name ?? '').trim();
	if (!trimmedName) {
		throw new AccessError(400, 'Nama pengurus wajib diisi.', 'name');
	}

	if (!isValidRole(input.role)) {
		throw new AccessError(400, 'Peran harus berupa editor atau admin IT.', 'role');
	}

	const db = getDb(d1);
	const existing = await findAdminByEmail(db, normalizedEmail);
	if (existing) {
		throw new AccessError(400, 'Email ini sudah terdaftar di daftar akses.', 'email');
	}

	const normalizedActor = normalizeEmail(actorEmail);
	const now = new Date();

	try {
		await db.batch([
			db.insert(adminAccess).values({
				email: normalizedEmail,
				name: trimmedName,
				role: input.role,
				isActive: 1,
				addedBy: normalizedActor || null,
				createdAt: now
			}),
			db.insert(auditLog).values({
				id: crypto.randomUUID(),
				actorEmail: normalizedActor,
				action: 'access_change',
				entityType: 'admin_access',
				entityId: normalizedEmail,
				createdAt: now
			})
		]);
	} catch (err) {
		if (err instanceof Error && /unique|constraint/i.test(err.message)) {
			throw new AccessError(400, 'Email ini sudah terdaftar di daftar akses.', 'email');
		}
		throw err;
	}

	return {
		email: normalizedEmail,
		name: trimmedName,
		role: input.role,
		isActive: true,
		addedBy: normalizedActor || null,
		createdAt: now
	};
}

export async function changeAdminRole(
	d1: D1Database,
	actorEmail: string,
	targetEmail: string,
	newRole: AdminRole
): Promise<AdminAccessRecord> {
	if (!isValidRole(newRole)) {
		throw new AccessError(400, 'Peran harus berupa editor atau admin IT.', 'role');
	}

	const db = getDb(d1);
	const target = await findAdminByEmail(db, targetEmail);
	if (!target) {
		throw new AccessError(404, 'Pengurus tidak ditemukan di daftar akses.');
	}

	if (target.role === 'it' && target.isActive && newRole === 'editor') {
		const activeItCount = await countActiveItAdmins(db);
		if (activeItCount <= 1) {
			throw new AccessError(400, 'Admin IT aktif terakhir tidak bisa diturunkan perannya.');
		}
	}

	const normalizedActor = normalizeEmail(actorEmail);
	await db.batch([
		db.update(adminAccess).set({ role: newRole }).where(eq(adminAccess.email, target.email)),
		db.insert(auditLog).values({
			id: crypto.randomUUID(),
			actorEmail: normalizedActor,
			action: 'access_change',
			entityType: 'admin_access',
			entityId: target.email,
			createdAt: new Date()
		})
	]);

	return {
		...target,
		role: newRole
	};
}

export async function setAdminActiveStatus(
	d1: D1Database,
	actorEmail: string,
	targetEmail: string,
	isActive: boolean
): Promise<AdminAccessRecord> {
	const db = getDb(d1);
	const target = await findAdminByEmail(db, targetEmail);
	if (!target) {
		throw new AccessError(404, 'Pengurus tidak ditemukan di daftar akses.');
	}

	if (!isActive && target.role === 'it' && target.isActive) {
		const activeItCount = await countActiveItAdmins(db);
		if (activeItCount <= 1) {
			throw new AccessError(400, 'Admin IT aktif terakhir tidak bisa dinonaktifkan.');
		}
	}

	const normalizedActor = normalizeEmail(actorEmail);
	const auditEntry = db.insert(auditLog).values({
		id: crypto.randomUUID(),
		actorEmail: normalizedActor,
		action: 'access_change',
		entityType: 'admin_access',
		entityId: target.email,
		createdAt: new Date()
	});

	if (!isActive) {
		const normalizedTarget = normalizeEmail(target.email);
		const matchingUsers = await db
			.select({ id: user.id })
			.from(user)
			.where(eq(sql`lower(${user.email})`, normalizedTarget));

		const updateStatusQuery = db
			.update(adminAccess)
			.set({ isActive: 0 })
			.where(eq(adminAccess.email, target.email));

		if (matchingUsers.length > 0) {
			const userIds = matchingUsers.map((row) => row.id);
			await db.batch([
				updateStatusQuery,
				db.delete(session).where(inArray(session.userId, userIds)),
				auditEntry
			]);
		} else {
			await db.batch([updateStatusQuery, auditEntry]);
		}
	} else {
		await db.batch([
			db.update(adminAccess).set({ isActive: 1 }).where(eq(adminAccess.email, target.email)),
			auditEntry
		]);
	}

	return {
		...target,
		isActive
	};
}
