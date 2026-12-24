import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { REJECTED_EMAIL_COOKIE } from '../../../lib/server/auth';

export const load: PageServerLoad = async ({ locals, cookies, url }) => {
	if (locals.admin) {
		throw redirect(303, '/admin');
	}

	const rawRejectedEmail = cookies.get(REJECTED_EMAIL_COOKIE);
	const rejectedEmail = rawRejectedEmail ? rawRejectedEmail.trim().toLowerCase() : null;

	if (rawRejectedEmail !== undefined) {
		cookies.delete(REJECTED_EMAIL_COOKIE, {
			path: '/admin/masuk',
			secure: url.protocol === 'https:'
		});
	}

	const authError = url.searchParams.get('error');

	return {
		rejectedEmail,
		authError
	};
};
