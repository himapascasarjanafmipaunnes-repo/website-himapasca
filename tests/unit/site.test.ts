import { describe, expect, it } from 'vitest';
import { DEFAULT_SITE_SETTINGS, getSiteSettings } from '../../src/lib/server/site';

describe('getSiteSettings', () => {
	it('mengembalikan nilai bawaan identitas himpunan', () => {
		const settings = getSiteSettings();

		expect(settings.orgName).toBe('Himpunan Mahasiswa [Jurusan]');
		expect(settings.shortName).toBe('HM [Jurusan]');
		expect(settings.description).toBe('Himpunan mahasiswa [jurusan] di FMIPA [kampus].');
		expect(settings.timezone).toBe('Asia/Jakarta');
		expect(settings.logoMediaId).toBeNull();
		expect(settings.address).toBeNull();
		expect(settings.mapUrl).toBeNull();
		expect(settings.contactLinks).toEqual([]);
	});

	it('menerapkan override tanpa memutasi DEFAULT_SITE_SETTINGS', () => {
		const longOrgName = 'Himpunan Mahasiswa Matematika dan Ilmu Pengetahuan Alam';
		const overridden = getSiteSettings({ orgName: longOrgName });

		expect(overridden.orgName).toBe(longOrgName);
		expect(overridden.shortName).toBe(DEFAULT_SITE_SETTINGS.shortName);
		expect(overridden.description).toBe(DEFAULT_SITE_SETTINGS.description);
		expect(overridden.timezone).toBe('Asia/Jakarta');
		expect(DEFAULT_SITE_SETTINGS.orgName).toBe('Himpunan Mahasiswa [Jurusan]');
		expect(overridden).not.toBe(DEFAULT_SITE_SETTINGS);
	});
});
