import { env } from 'cloudflare:workers';
import { error, fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import {
	AccessError,
	addAdminAccess,
	changeAdminRole,
	getActiveAdminByEmail,
	listAdminAccess,
	setAdminActiveStatus,
	type AdminRole
} from '../../../lib/server/access';

async function requireItAdmin(locals: App.Locals) {
	if (!locals.admin) {
		throw error(401, 'Silakan masuk terlebih dahulu.');
	}

	const fresh = await getActiveAdminByEmail(env.DB, locals.admin.email);
	if (!fresh || fresh.role !== 'it') {
		throw error(403, 'Halaman ini hanya dapat diakses oleh admin IT.');
	}

	return fresh;
}

export const load: PageServerLoad = async ({ locals }) => {
	const actor = await requireItAdmin(locals);
	const members = await listAdminAccess(env.DB);
	const activeItCount = members.filter((member) => member.isActive && member.role === 'it').length;

	return {
		actorEmail: actor.email,
		members,
		activeItCount
	};
};

export const actions: Actions = {
	tambah: async ({ request, locals }) => {
		const actor = await requireItAdmin(locals);
		const formData = await request.formData();
		const email = String(formData.get('email') ?? '');
		const name = String(formData.get('name') ?? '');
		const rawRole = String(formData.get('role') ?? 'editor');

		try {
			const created = await addAdminAccess(env.DB, actor.email, {
				email,
				name,
				role: rawRole as AdminRole
			});

			return {
				action: 'tambah' as const,
				success: `Akses untuk ${created.email} berhasil ditambahkan.`
			};
		} catch (err) {
			if (err instanceof AccessError) {
				return fail(err.status, {
					action: 'tambah' as const,
					error: err.message,
					field: err.field,
					values: {
						email,
						name,
						role: rawRole
					}
				});
			}
			throw err;
		}
	},

	peran: async ({ request, locals }) => {
		const actor = await requireItAdmin(locals);
		const formData = await request.formData();
		const email = String(formData.get('email') ?? '');
		const rawRole = String(formData.get('role') ?? '');

		try {
			const updated = await changeAdminRole(env.DB, actor.email, email, rawRole as AdminRole);
			const roleLabel = updated.role === 'it' ? 'Admin IT' : 'Editor';

			return {
				action: 'peran' as const,
				targetEmail: updated.email,
				success: `Peran ${updated.email} diubah menjadi ${roleLabel}.`
			};
		} catch (err) {
			if (err instanceof AccessError) {
				return fail(err.status, {
					action: 'peran' as const,
					targetEmail: email.trim().toLowerCase(),
					error: err.message
				});
			}
			throw err;
		}
	},

	status: async ({ request, locals }) => {
		const actor = await requireItAdmin(locals);
		const formData = await request.formData();
		const email = String(formData.get('email') ?? '');
		const rawActive = String(formData.get('is_active') ?? '');

		if (rawActive !== '1' && rawActive !== '0') {
			return fail(400, {
				action: 'status' as const,
				targetEmail: email.trim().toLowerCase(),
				error: 'Nilai status tidak valid.'
			});
		}

		try {
			const updated = await setAdminActiveStatus(env.DB, actor.email, email, rawActive === '1');

			return {
				action: 'status' as const,
				targetEmail: updated.email,
				success: updated.isActive
					? `Akses ${updated.email} diaktifkan kembali.`
					: `Akses ${updated.email} dinonaktifkan dan sesinya telah dihapus.`
			};
		} catch (err) {
			if (err instanceof AccessError) {
				return fail(err.status, {
					action: 'status' as const,
					targetEmail: email.trim().toLowerCase(),
					error: err.message
				});
			}
			throw err;
		}
	}
};
