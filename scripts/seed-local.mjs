import { execFileSync } from 'node:child_process';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const DATABASE_ID = 'ce858338-617f-49bc-a5f9-f208f84a3e38';
const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(SCRIPT_DIR, '..');
const SEED_TIMESTAMP_MS = Date.UTC(2026, 11, 24, 0, 0, 0);
const SEED_ACTOR = 'admin.it@example.org';

function sqlLiteral(value) {
	if (value === null || value === undefined) {
		return 'NULL';
	}
	if (typeof value === 'number') {
		if (!Number.isFinite(value)) {
			throw new Error(`Nilai numerik SQL tidak valid: ${String(value)}`);
		}
		return String(value);
	}
	if (typeof value === 'string') {
		if (value.includes('\0')) {
			throw new Error('String SQL tidak boleh mengandung karakter NUL.');
		}
		return `'${value.replaceAll("'", "''")}'`;
	}
	throw new Error(`Tipe nilai SQL tidak didukung: ${typeof value}`);
}

function makeParagraphDoc(text) {
	return {
		json: JSON.stringify({
			type: 'doc',
			content: [
				{
					type: 'paragraph',
					content: [{ type: 'text', text }]
				}
			]
		}),
		html: `<p>${text}</p>`
	};
}

function buildSeedStatements() {
	const profileDoc = makeParagraphDoc(
		'[Contoh] Himpunan Mahasiswa Pascasarjana FMIPA UNNES merupakan wadah komunikasi dan pengembangan akademik mahasiswa Magister dan Doktor di lingkungan FMIPA UNNES.'
	);
	const upcomingEventDoc = makeParagraphDoc(
		'[Contoh] Forum presentasi proposal tesis dan disertasi lintas sembilan program studi pascasarjana FMIPA UNNES.'
	);
	const pastEventDoc = makeParagraphDoc(
		'[Contoh] Pendampingan penyusunan manuskrip artikel ilmiah bereputasi bersama dosen pembimbing dan alumni.'
	);
	const draftEventDoc = makeParagraphDoc(
		'[Contoh] Draf agenda diskusi berkala mengenai kebutuhan riset dan kolaborasi lintas program studi.'
	);
	const publishedPostDoc = makeParagraphDoc(
		'[Contoh] Rangkuman hasil lokakarya penulisan artikel jurnal yang diikuti mahasiswa Magister dan Doktor FMIPA UNNES.'
	);
	const draftPostDoc = makeParagraphDoc(
		'[Contoh] Draf catatan persiapan kolokium riset pascasarjana semester mendatang.'
	);

	const studyPrograms = [
		{ id: 'seed-prodi-s2-biologi', name: '[Contoh] Magister Biologi', sortOrder: 10 },
		{ id: 'seed-prodi-s2-fisika', name: '[Contoh] Magister Fisika', sortOrder: 11 },
		{ id: 'seed-prodi-s2-informatika', name: '[Contoh] Magister Informatika', sortOrder: 12 },
		{
			id: 'seed-prodi-s2-pend-fisika',
			name: '[Contoh] Magister Pendidikan Fisika',
			sortOrder: 13
		},
		{
			id: 'seed-prodi-s2-pend-ipa',
			name: '[Contoh] Magister Pendidikan Ilmu Pengetahuan Alam',
			sortOrder: 14
		},
		{
			id: 'seed-prodi-s2-pend-kimia',
			name: '[Contoh] Magister Pendidikan Kimia',
			sortOrder: 15
		},
		{
			id: 'seed-prodi-s2-pend-matematika',
			name: '[Contoh] Magister Pendidikan Matematika',
			sortOrder: 16
		},
		{
			id: 'seed-prodi-s3-pend-ipa',
			name: '[Contoh] Doktor Pendidikan Ilmu Pengetahuan Alam',
			sortOrder: 17
		},
		{
			id: 'seed-prodi-s3-pend-matematika',
			name: '[Contoh] Doktor Pendidikan Matematika',
			sortOrder: 18
		}
	];

	const divisions = [
		{
			id: 'seed-division-akademik',
			kind: 'division',
			name: '[Contoh] Bidang Akademik dan Riset',
			description:
				'[Contoh] Mengoordinasikan kegiatan ilmiah, kolokium, dan kolaborasi riset lintas program studi.',
			sortOrder: 1
		},
		...studyPrograms.map((program) => ({
			id: program.id,
			kind: 'study_program',
			name: program.name,
			description: `[Contoh] Perwakilan mahasiswa ${program.name.replace('[Contoh] ', '')} di lingkungan FMIPA UNNES.`,
			sortOrder: program.sortOrder
		}))
	];

	const boardMembers = [
		{
			id: 'seed-member-ketua-umum',
			divisionId: null,
			fullName: '[Contoh] Ketua Umum',
			position: 'Ketua Umum',
			studyProgram: 'Magister Pendidikan Matematika',
			classYear: 2025,
			sortOrder: 1
		},
		{
			id: 'seed-member-prodi-ketua',
			divisionId: 'seed-prodi-s2-pend-matematika',
			fullName: '[Contoh] Ketua Program Studi',
			position: 'Ketua',
			studyProgram: 'Magister Pendidikan Matematika',
			classYear: 2025,
			sortOrder: 1
		},
		{
			id: 'seed-member-prodi-anggota',
			divisionId: 'seed-prodi-s2-pend-matematika',
			fullName: '[Contoh] Anggota Program Studi',
			position: 'Anggota',
			studyProgram: 'Magister Pendidikan Matematika',
			classYear: 2026,
			sortOrder: 2
		}
	];

	const events = [
		{
			id: 'seed-event-upcoming',
			slug: 'contoh-kolokium-riset-pascasarjana-2027',
			title: '[Contoh] Kolokium Riset Pascasarjana FMIPA',
			summary:
				'[Contoh] Forum presentasi proposal tesis dan disertasi lintas program studi pascasarjana FMIPA UNNES.',
			startsAt: Date.UTC(2027, 1, 15, 2, 0, 0),
			endsAt: Date.UTC(2027, 1, 15, 6, 0, 0),
			hasTime: 1,
			location: '[Contoh] Ruang Seminar Gedung D FMIPA UNNES',
			audience: 'Mahasiswa pascasarjana FMIPA UNNES',
			registrationUrl: 'https://example.org/daftar-kolokium',
			bodyJson: upcomingEventDoc.json,
			bodyHtml: upcomingEventDoc.html,
			status: 'published',
			isCancelled: 0,
			publishedAt: Date.UTC(2026, 11, 20, 3, 0, 0)
		},
		{
			id: 'seed-event-past',
			slug: 'contoh-lokakarya-penulisan-jurnal-2026',
			title: '[Contoh] Lokakarya Penulisan Artikel Jurnal',
			summary:
				'[Contoh] Pendampingan penyusunan manuskrip ilmiah bagi mahasiswa Magister dan Doktor FMIPA.',
			startsAt: Date.UTC(2026, 8, 14, 2, 0, 0),
			endsAt: Date.UTC(2026, 8, 14, 5, 0, 0),
			hasTime: 1,
			location: '[Contoh] Aula FMIPA UNNES',
			audience: 'Terbuka untuk sivitas pascasarjana FMIPA',
			registrationUrl: null,
			bodyJson: pastEventDoc.json,
			bodyHtml: pastEventDoc.html,
			status: 'published',
			isCancelled: 0,
			publishedAt: Date.UTC(2026, 8, 1, 3, 0, 0)
		},
		{
			id: 'seed-event-draft',
			slug: 'contoh-diskusi-kurikulum-lintas-prodi-draf',
			title: '[Contoh] Diskusi Kurikulum Lintas Prodi',
			summary:
				'[Contoh] Draf rencana diskusi berkala mengenai kebutuhan riset dan perkuliahan pascasarjana.',
			startsAt: Date.UTC(2027, 2, 20, 2, 0, 0),
			endsAt: null,
			hasTime: 0,
			location: '[Contoh] Ruang Rapat FMIPA UNNES',
			audience: 'Pengurus dan perwakilan program studi',
			registrationUrl: null,
			bodyJson: draftEventDoc.json,
			bodyHtml: draftEventDoc.html,
			status: 'draft',
			isCancelled: 0,
			publishedAt: null
		}
	];

	const posts = [
		{
			id: 'seed-post-published',
			slug: 'contoh-rangkuman-lokakarya-penulisan-jurnal',
			title: '[Contoh] Rangkuman Lokakarya Penulisan Artikel Jurnal',
			excerpt:
				'[Contoh] Catatan kegiatan lokakarya penulisan manuskrip ilmiah bagi mahasiswa pascasarjana FMIPA UNNES.',
			bodyJson: publishedPostDoc.json,
			bodyHtml: publishedPostDoc.html,
			eventId: 'seed-event-past',
			authorName: '[Contoh] Bidang Akademik',
			status: 'published',
			publishedAt: Date.UTC(2026, 8, 16, 4, 0, 0)
		},
		{
			id: 'seed-post-draft',
			slug: 'contoh-persiapan-kolokium-riset-draf',
			title: '[Contoh] Persiapan Kolokium Riset Pascasarjana',
			excerpt:
				'[Contoh] Draf berita persiapan agenda kolokium lintas program studi di lingkungan FMIPA UNNES.',
			bodyJson: draftPostDoc.json,
			bodyHtml: draftPostDoc.html,
			eventId: 'seed-event-upcoming',
			authorName: '[Contoh] Sekretariat Himpunan',
			status: 'draft',
			publishedAt: null
		}
	];

	const contactLinks = [
		{
			id: 'seed-contact-email',
			kind: 'email',
			label: '[Contoh] Email Sekretariat',
			url: 'mailto:sekretariat@example.org',
			sortOrder: 1
		},
		{
			id: 'seed-contact-instagram',
			kind: 'instagram',
			label: '[Contoh] Instagram',
			url: 'https://instagram.com/example',
			sortOrder: 2
		},
		{
			id: 'seed-contact-youtube',
			kind: 'youtube',
			label: '[Contoh] YouTube Hima Pasca FMIPA',
			url: 'https://www.youtube.com/@example',
			sortOrder: 3
		}
	];

	const adminAccounts = [
		{
			email: 'admin.it@example.org',
			name: '[Contoh] Admin IT',
			role: 'it',
			isActive: 1,
			addedBy: 'seed-local'
		},
		{
			email: 'editor@example.org',
			name: '[Contoh] Pengurus Editor',
			role: 'editor',
			isActive: 1,
			addedBy: 'admin.it@example.org'
		}
	];

	const statements = [
		`INSERT INTO site_settings (
			id, org_name, short_name, description, department, faculty, university,
			founded_year, logo_media_id, address, map_url, timezone, created_at, updated_at, updated_by
		) VALUES (
			1,
			${sqlLiteral('Himpunan Mahasiswa Pascasarjana FMIPA UNNES')},
			${sqlLiteral('Hima Pasca FMIPA')},
			${sqlLiteral('Himpunan mahasiswa pascasarjana di FMIPA Universitas Negeri Semarang.')},
			NULL,
			${sqlLiteral('Fakultas Matematika dan Ilmu Pengetahuan Alam')},
			${sqlLiteral('Universitas Negeri Semarang')},
			NULL,
			NULL,
			NULL,
			NULL,
			${sqlLiteral('Asia/Jakarta')},
			${SEED_TIMESTAMP_MS},
			${SEED_TIMESTAMP_MS},
			${sqlLiteral(SEED_ACTOR)}
		) ON CONFLICT(id) DO UPDATE SET
			org_name = excluded.org_name,
			short_name = excluded.short_name,
			description = excluded.description,
			department = excluded.department,
			faculty = excluded.faculty,
			university = excluded.university,
			founded_year = excluded.founded_year,
			logo_media_id = excluded.logo_media_id,
			address = excluded.address,
			map_url = excluded.map_url,
			timezone = excluded.timezone,
			updated_at = excluded.updated_at,
			updated_by = excluded.updated_by;`,

		...contactLinks.map(
			(link) => `INSERT INTO contact_links (
				id, kind, label, url, sort_order, created_at, updated_at, updated_by
			) VALUES (
				${sqlLiteral(link.id)},
				${sqlLiteral(link.kind)},
				${sqlLiteral(link.label)},
				${sqlLiteral(link.url)},
				${sqlLiteral(link.sortOrder)},
				${SEED_TIMESTAMP_MS},
				${SEED_TIMESTAMP_MS},
				${sqlLiteral(SEED_ACTOR)}
			) ON CONFLICT(id) DO UPDATE SET
				kind = excluded.kind,
				label = excluded.label,
				url = excluded.url,
				sort_order = excluded.sort_order,
				updated_at = excluded.updated_at,
				updated_by = excluded.updated_by;`
		),

		`INSERT INTO pages (
			key, title, body_json, body_html, created_at, updated_at, updated_by
		) VALUES (
			${sqlLiteral('profil')},
			${sqlLiteral('[Contoh] Profil Himpunan')},
			${sqlLiteral(profileDoc.json)},
			${sqlLiteral(profileDoc.html)},
			${SEED_TIMESTAMP_MS},
			${SEED_TIMESTAMP_MS},
			${sqlLiteral(SEED_ACTOR)}
		) ON CONFLICT(key) DO UPDATE SET
			title = excluded.title,
			body_json = excluded.body_json,
			body_html = excluded.body_html,
			updated_at = excluded.updated_at,
			updated_by = excluded.updated_by;`,

		`INSERT INTO periods (
			id, name, slug, starts_on, ends_on, is_current, created_at, updated_at, updated_by
		) VALUES (
			${sqlLiteral('seed-period-2026')},
			${sqlLiteral('[Contoh] 2026/2027')},
			${sqlLiteral('contoh-2026-2027')},
			${sqlLiteral('2026-01-01')},
			${sqlLiteral('2026-12-31')},
			1,
			${SEED_TIMESTAMP_MS},
			${SEED_TIMESTAMP_MS},
			${sqlLiteral(SEED_ACTOR)}
		) ON CONFLICT(id) DO UPDATE SET
			name = excluded.name,
			slug = excluded.slug,
			starts_on = excluded.starts_on,
			ends_on = excluded.ends_on,
			is_current = excluded.is_current,
			updated_at = excluded.updated_at,
			updated_by = excluded.updated_by;`,

		...divisions.map(
			(division) => `INSERT INTO divisions (
				id, period_id, kind, name, description, sort_order, created_at, updated_at, updated_by
			) VALUES (
				${sqlLiteral(division.id)},
				${sqlLiteral('seed-period-2026')},
				${sqlLiteral(division.kind)},
				${sqlLiteral(division.name)},
				${sqlLiteral(division.description)},
				${sqlLiteral(division.sortOrder)},
				${SEED_TIMESTAMP_MS},
				${SEED_TIMESTAMP_MS},
				${sqlLiteral(SEED_ACTOR)}
			) ON CONFLICT(id) DO UPDATE SET
				period_id = excluded.period_id,
				kind = excluded.kind,
				name = excluded.name,
				description = excluded.description,
				sort_order = excluded.sort_order,
				updated_at = excluded.updated_at,
				updated_by = excluded.updated_by;`
		),

		...boardMembers.map(
			(member) => `INSERT INTO board_members (
				id, period_id, division_id, full_name, position, study_program,
				class_year, photo_media_id, sort_order, created_at, updated_at, updated_by
			) VALUES (
				${sqlLiteral(member.id)},
				${sqlLiteral('seed-period-2026')},
				${sqlLiteral(member.divisionId)},
				${sqlLiteral(member.fullName)},
				${sqlLiteral(member.position)},
				${sqlLiteral(member.studyProgram)},
				${sqlLiteral(member.classYear)},
				NULL,
				${sqlLiteral(member.sortOrder)},
				${SEED_TIMESTAMP_MS},
				${SEED_TIMESTAMP_MS},
				${sqlLiteral(SEED_ACTOR)}
			) ON CONFLICT(id) DO UPDATE SET
				period_id = excluded.period_id,
				division_id = excluded.division_id,
				full_name = excluded.full_name,
				position = excluded.position,
				study_program = excluded.study_program,
				class_year = excluded.class_year,
				photo_media_id = excluded.photo_media_id,
				sort_order = excluded.sort_order,
				updated_at = excluded.updated_at,
				updated_by = excluded.updated_by;`
		),

		...events.map(
			(event) => `INSERT INTO events (
				id, slug, title, summary, starts_at, ends_at, has_time, location,
				audience, registration_url, cover_media_id, body_json, body_html,
				status, is_cancelled, published_at, created_at, updated_at, updated_by
			) VALUES (
				${sqlLiteral(event.id)},
				${sqlLiteral(event.slug)},
				${sqlLiteral(event.title)},
				${sqlLiteral(event.summary)},
				${sqlLiteral(event.startsAt)},
				${sqlLiteral(event.endsAt)},
				${sqlLiteral(event.hasTime)},
				${sqlLiteral(event.location)},
				${sqlLiteral(event.audience)},
				${sqlLiteral(event.registrationUrl)},
				NULL,
				${sqlLiteral(event.bodyJson)},
				${sqlLiteral(event.bodyHtml)},
				${sqlLiteral(event.status)},
				${sqlLiteral(event.isCancelled)},
				${sqlLiteral(event.publishedAt)},
				${SEED_TIMESTAMP_MS},
				${SEED_TIMESTAMP_MS},
				${sqlLiteral(SEED_ACTOR)}
			) ON CONFLICT(id) DO UPDATE SET
				slug = excluded.slug,
				title = excluded.title,
				summary = excluded.summary,
				starts_at = excluded.starts_at,
				ends_at = excluded.ends_at,
				has_time = excluded.has_time,
				location = excluded.location,
				audience = excluded.audience,
				registration_url = excluded.registration_url,
				cover_media_id = excluded.cover_media_id,
				body_json = excluded.body_json,
				body_html = excluded.body_html,
				status = excluded.status,
				is_cancelled = excluded.is_cancelled,
				published_at = excluded.published_at,
				updated_at = excluded.updated_at,
				updated_by = excluded.updated_by;`
		),

		...posts.map(
			(post) => `INSERT INTO posts (
				id, slug, title, excerpt, cover_media_id, body_json, body_html,
				event_id, author_name, status, published_at, created_at, updated_at, updated_by
			) VALUES (
				${sqlLiteral(post.id)},
				${sqlLiteral(post.slug)},
				${sqlLiteral(post.title)},
				${sqlLiteral(post.excerpt)},
				NULL,
				${sqlLiteral(post.bodyJson)},
				${sqlLiteral(post.bodyHtml)},
				${sqlLiteral(post.eventId)},
				${sqlLiteral(post.authorName)},
				${sqlLiteral(post.status)},
				${sqlLiteral(post.publishedAt)},
				${SEED_TIMESTAMP_MS},
				${SEED_TIMESTAMP_MS},
				${sqlLiteral(SEED_ACTOR)}
			) ON CONFLICT(id) DO UPDATE SET
				slug = excluded.slug,
				title = excluded.title,
				excerpt = excluded.excerpt,
				cover_media_id = excluded.cover_media_id,
				body_json = excluded.body_json,
				body_html = excluded.body_html,
				event_id = excluded.event_id,
				author_name = excluded.author_name,
				status = excluded.status,
				published_at = excluded.published_at,
				updated_at = excluded.updated_at,
				updated_by = excluded.updated_by;`
		),

		...adminAccounts.map(
			(admin) => `INSERT INTO admin_access (
				email, name, role, is_active, added_by, created_at
			) VALUES (
				${sqlLiteral(admin.email)},
				${sqlLiteral(admin.name)},
				${sqlLiteral(admin.role)},
				${sqlLiteral(admin.isActive)},
				${sqlLiteral(admin.addedBy)},
				${SEED_TIMESTAMP_MS}
			) ON CONFLICT(email) DO UPDATE SET
				name = excluded.name,
				role = excluded.role,
				is_active = excluded.is_active,
				added_by = excluded.added_by;`
		)
	];

	return statements.join('\n');
}

function runLocalD1Sql(sql) {
	const npxBin = process.platform === 'win32' ? 'npx.cmd' : 'npx';
	const stdout = execFileSync(
		npxBin,
		['cf', 'd1', 'raw', DATABASE_ID, '--local', '--quiet', '--sql', sql],
		{
			cwd: REPO_ROOT,
			encoding: 'utf8',
			stdio: ['ignore', 'pipe', 'pipe']
		}
	);

	const trimmed = stdout.trim();
	if (!trimmed) {
		return [];
	}

	const parsed = JSON.parse(trimmed);
	if (!Array.isArray(parsed) || parsed.some((entry) => entry?.success !== true)) {
		throw new Error(`Eksekusi seed D1 lokal gagal: ${trimmed}`);
	}

	return parsed;
}

const sql = buildSeedStatements();
runLocalD1Sql(sql);
console.log('Seed D1 lokal selesai (idempoten, seluruh data contoh berawalan [Contoh]).');
