import { describe, expect, it } from 'vitest';
import { enforceResponseHeaders, PUBLIC_CACHEABLE_ROUTE_IDS } from '../../src/hooks.server';
import { DEFAULT_SITE_SETTINGS, getSiteSettings } from '../../src/lib/server/site';

describe('getSiteSettings', () => {
	it('mengembalikan nilai bawaan identitas himpunan pascasarjana FMIPA UNNES', () => {
		const settings = getSiteSettings();

		expect(settings.orgName).toBe('Himpunan Mahasiswa Pascasarjana FMIPA UNNES');
		expect(settings.shortName).toBe('Hima Pasca FMIPA');
		expect(settings.description).toBe(
			'Himpunan mahasiswa pascasarjana di FMIPA Universitas Negeri Semarang.'
		);
		expect(settings.department).toBeNull();
		expect(settings.faculty).toBe('Fakultas Matematika dan Ilmu Pengetahuan Alam');
		expect(settings.university).toBe('Universitas Negeri Semarang');
		expect(settings.foundedYear).toBeNull();
		expect(settings.timezone).toBe('Asia/Jakarta');
		expect(settings.logoMediaId).toBeNull();
		expect(settings.address).toBeNull();
		expect(settings.mapUrl).toBeNull();
		expect(settings.contactLinks).toEqual([]);
	});

	it('menerapkan override tanpa memutasi DEFAULT_SITE_SETTINGS dan mengurutkan contactLinks', () => {
		const longOrgName = 'Himpunan Mahasiswa Matematika dan Ilmu Pengetahuan Alam';
		const overridden = getSiteSettings({
			orgName: longOrgName,
			contactLinks: [
				{
					id: 'link-2',
					kind: 'instagram',
					label: '[Contoh] Instagram',
					url: 'https://instagram.com/example',
					sortOrder: 2
				},
				{
					id: 'link-1',
					kind: 'email',
					label: '[Contoh] Email',
					url: 'mailto:sekretariat@example.org',
					sortOrder: 1
				}
			]
		});

		expect(overridden.orgName).toBe(longOrgName);
		expect(overridden.shortName).toBe(DEFAULT_SITE_SETTINGS.shortName);
		expect(overridden.description).toBe(DEFAULT_SITE_SETTINGS.description);
		expect(overridden.timezone).toBe('Asia/Jakarta');
		expect(overridden.contactLinks.map((item) => item.id)).toEqual(['link-1', 'link-2']);
		expect(DEFAULT_SITE_SETTINGS.orgName).toBe('Himpunan Mahasiswa Pascasarjana FMIPA UNNES');
		expect(DEFAULT_SITE_SETTINGS.contactLinks).toEqual([]);
		expect(overridden).not.toBe(DEFAULT_SITE_SETTINGS);
	});
});

describe('enforceResponseHeaders', () => {
	function expectSecurityHeaders(headers: Headers) {
		expect(headers.get('x-content-type-options')).toBe('nosniff');
		expect(headers.get('referrer-policy')).toBe('strict-origin-when-cross-origin');
		expect(headers.get('x-frame-options')).toBe('DENY');
		expect(headers.get('content-security-policy')).toContain("frame-ancestors 'none'");
		expect(headers.get('x-robots-tag')).toBe('noindex, nofollow');
	}

	it('memaksa private, no-store pada /admin, /admin/akses, dan /api/auth/session meski header sebelumnya public', () => {
		const targets = [
			{ pathname: '/admin', routeId: '/admin' },
			{ pathname: '/admin/akses', routeId: '/admin/akses' },
			{ pathname: '/api/auth/session', routeId: null }
		];

		for (const target of targets) {
			const headers = new Headers({
				'cache-control': 'public, max-age=3600'
			});

			enforceResponseHeaders(headers, {
				status: 200,
				pathname: target.pathname,
				routeId: target.routeId
			});

			expect(headers.get('cache-control'), `pathname ${target.pathname}`).toBe('private, no-store');
			expectSecurityHeaders(headers);
		}
	});

	it('memaksa private, no-store pada rute di luar daftar publik dan status galat >= 400', () => {
		const unlistedHeaders = new Headers({
			'cache-control': 'public, max-age=3600'
		});
		enforceResponseHeaders(unlistedHeaders, {
			status: 200,
			pathname: '/rute-tidak-terdaftar',
			routeId: '/rute-tidak-terdaftar'
		});
		expect(unlistedHeaders.get('cache-control')).toBe('private, no-store');
		expectSecurityHeaders(unlistedHeaders);

		const errorHeaders = new Headers({
			'cache-control': 'public, max-age=3600'
		});
		enforceResponseHeaders(errorHeaders, {
			status: 404,
			pathname: '/',
			routeId: '/'
		});
		expect(errorHeaders.get('cache-control')).toBe('private, no-store');
		expectSecurityHeaders(errorHeaders);
	});

	it('memaksa private, no-store bila respons publik mengandung Set-Cookie', () => {
		const publicRouteId = Array.from(PUBLIC_CACHEABLE_ROUTE_IDS)[0] ?? '/';
		const headers = new Headers({
			'cache-control': 'public, max-age=60, s-maxage=3600',
			'set-cookie': 'session=contoh; Path=/; HttpOnly'
		});

		enforceResponseHeaders(headers, {
			status: 200,
			pathname: '/',
			routeId: publicRouteId
		});

		expect(headers.get('cache-control')).toBe('private, no-store');
		expectSecurityHeaders(headers);
	});

	it('mengizinkan cache-control public hanya pada rute publik terdaftar tanpa Set-Cookie dan tetap memasang header keamanan', () => {
		const publicRouteId = Array.from(PUBLIC_CACHEABLE_ROUTE_IDS)[0] ?? '/';
		const headers = new Headers({
			'cache-control': 'public, max-age=60, s-maxage=3600'
		});

		enforceResponseHeaders(headers, {
			status: 200,
			pathname: '/',
			routeId: publicRouteId
		});

		expect(headers.get('cache-control')).toBe('public, max-age=60, s-maxage=3600');
		expectSecurityHeaders(headers);
	});
});
