import { asc, eq } from 'drizzle-orm';
import { getDb } from './db';
import { contactLinks, siteSettings } from './db/schema';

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
	orgName: 'Himpunan Mahasiswa Pascasarjana FMIPA UNNES',
	shortName: 'Hima Pasca FMIPA',
	description: 'Himpunan mahasiswa pascasarjana di FMIPA Universitas Negeri Semarang.',
	department: null,
	faculty: 'Fakultas Matematika dan Ilmu Pengetahuan Alam',
	university: 'Universitas Negeri Semarang',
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

export async function loadSiteSettings(d1?: D1Database): Promise<SiteSettings> {
	if (!d1) {
		return getSiteSettings();
	}

	const db = getDb(d1);
	const [settingsRows, linksRows] = await Promise.all([
		db.select().from(siteSettings).where(eq(siteSettings.id, 1)).limit(1),
		db.select().from(contactLinks).orderBy(asc(contactLinks.sortOrder))
	]);

	const row = settingsRows[0];
	if (!row) {
		return getSiteSettings();
	}

	return getSiteSettings({
		orgName: row.orgName,
		shortName: row.shortName,
		description: row.description,
		department: row.department,
		faculty: row.faculty,
		university: row.university,
		foundedYear: row.foundedYear,
		logoMediaId: row.logoMediaId,
		address: row.address,
		mapUrl: row.mapUrl,
		timezone: row.timezone,
		contactLinks: linksRows.map((link) => ({
			id: link.id,
			kind: link.kind,
			label: link.label,
			url: link.url,
			sortOrder: link.sortOrder
		}))
	});
}
