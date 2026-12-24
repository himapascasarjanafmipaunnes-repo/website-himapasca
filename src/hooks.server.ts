import { env } from 'cloudflare:workers';
import { building } from '$app/env';
import type { Handle } from '@sveltejs/kit/hooks';
import { svelteKitHandler } from 'better-auth/svelte-kit';
import { deleteSessionsForEmail, getActiveAdminByEmail } from './lib/server/access';
import { createAuth, REJECTED_EMAIL_COOKIE } from './lib/server/auth';

const DEFAULT_CACHE_CONTROL = 'private, no-store';
const ROBOTS_HEADER = 'noindex, nofollow';

export const PUBLIC_CACHEABLE_ROUTE_IDS = new Set<string>([
	'/',
	'/profil',
	'/pengurus',
	'/pengurus/[periode]',
	'/kegiatan',
	'/kegiatan/[slug]',
	'/berita',
	'/berita/[slug]',
	'/kontak',
	'/media/[...key]',
	'/sitemap.xml'
]);

export function enforceResponseHeaders(
	headers: Headers,
	opts: { status: number; pathname: string; routeId: string | null }
): void {
	if (
		opts.status >= 400 ||
		opts.pathname.startsWith('/admin') ||
		opts.pathname.startsWith('/api') ||
		!opts.routeId ||
		!PUBLIC_CACHEABLE_ROUTE_IDS.has(opts.routeId) ||
		headers.has('set-cookie') ||
		!headers.has('cache-control')
	) {
		headers.set('cache-control', DEFAULT_CACHE_CONTROL);
	}

	headers.set('x-robots-tag', ROBOTS_HEADER);
	headers.set('x-content-type-options', 'nosniff');
	headers.set('referrer-policy', 'strict-origin-when-cross-origin');
	headers.set('x-frame-options', 'DENY');
	headers.set('content-security-policy', "frame-ancestors 'none'");
}

function finalizeResponse(
	response: Response,
	opts: { pathname: string; routeId: string | null },
	extraSetCookies: string[] = []
): Response {
	try {
		for (const cookieHeader of extraSetCookies) {
			response.headers.append('set-cookie', cookieHeader);
		}
		enforceResponseHeaders(response.headers, {
			status: response.status,
			pathname: opts.pathname,
			routeId: opts.routeId
		});
		return response;
	} catch {
		const headers = new Headers(response.headers);
		for (const cookieHeader of extraSetCookies) {
			headers.append('set-cookie', cookieHeader);
		}
		enforceResponseHeaders(headers, {
			status: response.status,
			pathname: opts.pathname,
			routeId: opts.routeId
		});

		return new Response(response.body, {
			status: response.status,
			statusText: response.statusText,
			headers
		});
	}
}

function hasSessionCookie(cookieHeader: string | null): boolean {
	if (!cookieHeader) {
		return false;
	}
	return (
		cookieHeader.includes('better-auth.session_token=') ||
		cookieHeader.includes('__Secure-better-auth.session_token=')
	);
}

function isAuthApiPath(pathname: string): boolean {
	return pathname === '/api/auth' || pathname.startsWith('/api/auth/');
}

function isAdminPath(pathname: string): boolean {
	return pathname === '/admin' || pathname.startsWith('/admin/');
}

function isAdminAccessPath(pathname: string): boolean {
	return pathname === '/admin/akses' || pathname.startsWith('/admin/akses/');
}

export const handle: Handle = async ({ event, resolve }) => {
	event.locals.admin = null;

	const pathname = event.url.pathname;
	const routeId = event.route.id;

	if (isAuthApiPath(pathname)) {
		let rejectedEmail: string | null = null;
		const auth = createAuth(env.DB, event.url.origin, {
			onRejectedEmail: (email) => {
				rejectedEmail = email;
			}
		});

		const response = await svelteKitHandler({ event, resolve, auth, building });
		const extraCookies: string[] = [];

		if (rejectedEmail) {
			extraCookies.push(
				event.cookies.serialize(REJECTED_EMAIL_COOKIE, rejectedEmail, {
					path: '/admin/masuk',
					httpOnly: true,
					sameSite: 'lax',
					secure: event.url.protocol === 'https:',
					maxAge: 120
				})
			);
		}

		return finalizeResponse(response, { pathname, routeId }, extraCookies);
	}

	if (isAdminPath(pathname)) {
		const extraCookies: string[] = [];

		if (hasSessionCookie(event.request.headers.get('cookie'))) {
			let rejectedEmail: string | null = null;
			const auth = createAuth(env.DB, event.url.origin, {
				onRejectedEmail: (email) => {
					rejectedEmail = email;
				}
			});

			const sessionResult = await auth.api.getSession({
				headers: event.request.headers
			});

			if (sessionResult?.user?.email) {
				const active = await getActiveAdminByEmail(env.DB, sessionResult.user.email);
				if (active) {
					event.locals.admin = {
						userId: sessionResult.user.id,
						email: active.email,
						name: active.name,
						role: active.role
					};
				} else {
					await deleteSessionsForEmail(env.DB, sessionResult.user.email);
					extraCookies.push(
						event.cookies.serialize('better-auth.session_token', '', {
							path: '/',
							maxAge: 0,
							httpOnly: true,
							sameSite: 'lax'
						}),
						event.cookies.serialize('__Secure-better-auth.session_token', '', {
							path: '/',
							maxAge: 0,
							httpOnly: true,
							sameSite: 'lax',
							secure: true
						})
					);
					event.locals.admin = null;
				}
			}

			if (rejectedEmail) {
				extraCookies.push(
					event.cookies.serialize(REJECTED_EMAIL_COOKIE, rejectedEmail, {
						path: '/admin/masuk',
						httpOnly: true,
						sameSite: 'lax',
						secure: event.url.protocol === 'https:',
						maxAge: 120
					})
				);
			}
		}

		if (pathname === '/admin/masuk' || routeId === '/admin/masuk') {
			if (event.locals.admin && event.request.method === 'GET') {
				return finalizeResponse(
					new Response(null, {
						status: 303,
						headers: { location: '/admin' }
					}),
					{ pathname, routeId },
					extraCookies
				);
			}

			const response = await resolve(event);
			return finalizeResponse(response, { pathname, routeId }, extraCookies);
		}

		if (!event.locals.admin) {
			const method = event.request.method.toUpperCase();
			if (method === 'GET' || method === 'HEAD') {
				return finalizeResponse(
					new Response(null, {
						status: 303,
						headers: { location: '/admin/masuk' }
					}),
					{ pathname, routeId },
					extraCookies
				);
			}

			return finalizeResponse(
				new Response('Silakan masuk terlebih dahulu.', {
					status: 401,
					headers: { 'content-type': 'text/plain; charset=utf-8' }
				}),
				{ pathname, routeId },
				extraCookies
			);
		}

		if (isAdminAccessPath(pathname) && event.locals.admin.role !== 'it') {
			return finalizeResponse(
				new Response('Halaman ini hanya dapat diakses oleh admin IT.', {
					status: 403,
					headers: { 'content-type': 'text/plain; charset=utf-8' }
				}),
				{ pathname, routeId },
				extraCookies
			);
		}

		const response = await resolve(event);
		return finalizeResponse(response, { pathname, routeId }, extraCookies);
	}

	const response = await resolve(event);
	return finalizeResponse(response, { pathname, routeId });
};
