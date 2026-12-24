import { env } from 'cloudflare:workers';
import type { RequestHandler } from './$types';
import { deleteSessionsForEmail } from '../../../lib/server/access';
import { createAuth } from '../../../lib/server/auth';

export const POST: RequestHandler = async ({ request, locals, cookies, url }) => {
	if (!locals.admin) {
		return new Response('Silakan masuk terlebih dahulu.', {
			status: 401,
			headers: {
				'content-type': 'text/plain; charset=utf-8',
				'cache-control': 'private, no-store'
			}
		});
	}

	const auth = createAuth(env.DB, url.origin);
	let signedOut = false;

	try {
		const result = await auth.api.signOut({ headers: request.headers });
		signedOut = Boolean(result?.success);
	} catch {
		signedOut = false;
	}

	if (!signedOut) {
		await deleteSessionsForEmail(env.DB, locals.admin.email);
	}

	const headers = new Headers({
		location: '/admin/masuk',
		'cache-control': 'private, no-store'
	});

	headers.append(
		'set-cookie',
		cookies.serialize('better-auth.session_token', '', {
			path: '/',
			maxAge: 0,
			httpOnly: true,
			sameSite: 'lax'
		})
	);
	headers.append(
		'set-cookie',
		cookies.serialize('__Secure-better-auth.session_token', '', {
			path: '/',
			maxAge: 0,
			httpOnly: true,
			sameSite: 'lax',
			secure: true
		})
	);

	return new Response(null, {
		status: 303,
		headers
	});
};
