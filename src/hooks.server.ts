import type { Handle } from '@sveltejs/kit/hooks';

const DEFAULT_CACHE_CONTROL = 'private, no-store';
const ROBOTS_HEADER = 'noindex, nofollow';

function applyDefaultHeaders(headers: Headers, status: number): void {
	if (status >= 400 || !headers.has('cache-control')) {
		headers.set('cache-control', DEFAULT_CACHE_CONTROL);
	}
	headers.set('x-robots-tag', ROBOTS_HEADER);
}

export const handle: Handle = async ({ event, resolve }) => {
	const response = await resolve(event);

	try {
		applyDefaultHeaders(response.headers, response.status);
		return response;
	} catch {
		const headers = new Headers(response.headers);
		applyDefaultHeaders(headers, response.status);

		return new Response(response.body, {
			status: response.status,
			statusText: response.statusText,
			headers
		});
	}
};
