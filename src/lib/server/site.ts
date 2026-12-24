export interface ContactLink {
	id: string;
	kind: 'whatsapp' | 'email' | 'instagram' | 'youtube' | 'tiktok' | 'other';
	label: string;
	url: string;
	sortOrder: number;
}

export interface SiteSettings {
	orgName: string;
	shortName: string;
	description: string;
	department: string | null;
	faculty: string | null;
	university: string | null;
	foundedYear: number | null;
	logoMediaId: string | null;
	address: string | null;
	mapUrl: string | null;
	timezone: string;
	contactLinks: ContactLink[];
}

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
	orgName: 'Himpunan Mahasiswa [Jurusan]',
	shortName: 'HM [Jurusan]',
	description: 'Himpunan mahasiswa [jurusan] di FMIPA [kampus].',
	department: null,
	faculty: null,
	university: null,
	foundedYear: null,
	logoMediaId: null,
	address: null,
	mapUrl: null,
	timezone: 'Asia/Jakarta',
	contactLinks: []
};

export function getSiteSettings(overrides?: Partial<SiteSettings>): SiteSettings {
	return {
		...DEFAULT_SITE_SETTINGS,
		...overrides,
		contactLinks: overrides?.contactLinks
			? [...overrides.contactLinks].sort((a, b) => a.sortOrder - b.sortOrder)
			: [...DEFAULT_SITE_SETTINGS.contactLinks]
	};
}
