import { redirect } from '@sveltejs/kit';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ locals, url }) => {
	if (url.pathname !== '/admin/masuk' && !locals.admin) {
		throw redirect(303, '/admin/masuk');
	}

	return {
		admin: locals.admin
	};
};
