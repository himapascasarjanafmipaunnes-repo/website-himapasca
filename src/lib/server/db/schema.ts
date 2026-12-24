import { sql } from 'drizzle-orm';
import {
	index,
	integer,
	primaryKey,
	sqliteTable,
	text,
	uniqueIndex
} from 'drizzle-orm/sqlite-core';

export * from './auth.schema';

const timestampColumns = {
	createdAt: integer('created_at', { mode: 'timestamp_ms' })
		.default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
		.notNull(),
	updatedAt: integer('updated_at', { mode: 'timestamp_ms' })
		.default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
		.notNull(),
	updatedBy: text('updated_by')
};

export const media = sqliteTable('media', {
	id: text('id').primaryKey(),
	kind: text('kind').$type<'image' | 'document'>().notNull(),
	originalName: text('original_name').notNull(),
	mimeType: text('mime_type').notNull(),
	sizeBytes: integer('size_bytes').notNull(),
	width: integer('width'),
	height: integer('height'),
	variants: text('variants').notNull(),
	altText: text('alt_text').notNull(),
	credit: text('credit'),
	...timestampColumns
});

export const siteSettings = sqliteTable('site_settings', {
	id: integer('id').primaryKey(),
	orgName: text('org_name').notNull(),
	shortName: text('short_name').notNull(),
	description: text('description').notNull(),
	department: text('department'),
	faculty: text('faculty'),
	university: text('university'),
	foundedYear: integer('founded_year'),
	logoMediaId: text('logo_media_id').references(() => media.id),
	address: text('address'),
	mapUrl: text('map_url'),
	timezone: text('timezone').notNull().default('Asia/Jakarta'),
	...timestampColumns
});

export const contactLinks = sqliteTable('contact_links', {
	id: text('id').primaryKey(),
	kind: text('kind')
		.$type<'whatsapp' | 'email' | 'instagram' | 'youtube' | 'tiktok' | 'other'>()
		.notNull(),
	label: text('label').notNull(),
	url: text('url').notNull(),
	sortOrder: integer('sort_order').notNull().default(0),
	...timestampColumns
});

export const pages = sqliteTable('pages', {
	key: text('key').primaryKey(),
	title: text('title').notNull(),
	bodyJson: text('body_json').notNull(),
	bodyHtml: text('body_html').notNull(),
	...timestampColumns
});

export const documents = sqliteTable('documents', {
	id: text('id').primaryKey(),
	title: text('title').notNull(),
	mediaId: text('media_id')
		.notNull()
		.references(() => media.id),
	sortOrder: integer('sort_order').notNull().default(0),
	...timestampColumns
});

export const periods = sqliteTable(
	'periods',
	{
		id: text('id').primaryKey(),
		name: text('name').notNull(),
		slug: text('slug').notNull().unique(),
		startsOn: text('starts_on').notNull(),
		endsOn: text('ends_on').notNull(),
		isCurrent: integer('is_current').notNull().default(0),
		...timestampColumns
	},
	(table) => [
		uniqueIndex('periods_single_current_idx')
			.on(table.isCurrent)
			.where(sql`${table.isCurrent} = 1`)
	]
);

export const divisions = sqliteTable(
	'divisions',
	{
		id: text('id').primaryKey(),
		periodId: text('period_id')
			.notNull()
			.references(() => periods.id),
		kind: text('kind').$type<'division' | 'study_program'>().notNull().default('division'),
		name: text('name').notNull(),
		description: text('description'),
		sortOrder: integer('sort_order').notNull().default(0),
		...timestampColumns
	},
	(table) => [index('divisions_period_sort_idx').on(table.periodId, table.sortOrder)]
);

export const boardMembers = sqliteTable(
	'board_members',
	{
		id: text('id').primaryKey(),
		periodId: text('period_id')
			.notNull()
			.references(() => periods.id),
		divisionId: text('division_id').references(() => divisions.id),
		fullName: text('full_name').notNull(),
		position: text('position').notNull(),
		studyProgram: text('study_program'),
		classYear: integer('class_year'),
		photoMediaId: text('photo_media_id').references(() => media.id),
		sortOrder: integer('sort_order').notNull().default(0),
		...timestampColumns
	},
	(table) => [
		index('board_members_period_division_sort_idx').on(
			table.periodId,
			table.divisionId,
			table.sortOrder
		)
	]
);

export const events = sqliteTable(
	'events',
	{
		id: text('id').primaryKey(),
		slug: text('slug').notNull().unique(),
		title: text('title').notNull(),
		summary: text('summary').notNull(),
		startsAt: integer('starts_at', { mode: 'timestamp_ms' }).notNull(),
		endsAt: integer('ends_at', { mode: 'timestamp_ms' }),
		hasTime: integer('has_time').notNull().default(1),
		location: text('location'),
		audience: text('audience'),
		registrationUrl: text('registration_url'),
		coverMediaId: text('cover_media_id').references(() => media.id),
		bodyJson: text('body_json'),
		bodyHtml: text('body_html'),
		status: text('status').$type<'draft' | 'published' | 'archived'>().notNull().default('draft'),
		isCancelled: integer('is_cancelled').notNull().default(0),
		publishedAt: integer('published_at', { mode: 'timestamp_ms' }),
		...timestampColumns
	},
	(table) => [index('events_status_starts_at_idx').on(table.status, table.startsAt)]
);

export const eventMedia = sqliteTable(
	'event_media',
	{
		eventId: text('event_id')
			.notNull()
			.references(() => events.id),
		mediaId: text('media_id')
			.notNull()
			.references(() => media.id),
		caption: text('caption'),
		sortOrder: integer('sort_order').notNull().default(0)
	},
	(table) => [primaryKey({ columns: [table.eventId, table.mediaId] })]
);

export const posts = sqliteTable(
	'posts',
	{
		id: text('id').primaryKey(),
		slug: text('slug').notNull().unique(),
		title: text('title').notNull(),
		excerpt: text('excerpt').notNull(),
		coverMediaId: text('cover_media_id').references(() => media.id),
		bodyJson: text('body_json').notNull(),
		bodyHtml: text('body_html').notNull(),
		eventId: text('event_id').references(() => events.id),
		authorName: text('author_name').notNull(),
		status: text('status').$type<'draft' | 'published' | 'archived'>().notNull().default('draft'),
		publishedAt: integer('published_at', { mode: 'timestamp_ms' }),
		...timestampColumns
	},
	(table) => [
		index('posts_status_published_at_idx').on(table.status, table.publishedAt),
		index('posts_event_id_idx').on(table.eventId)
	]
);

export const adminAccess = sqliteTable('admin_access', {
	email: text('email').primaryKey(),
	name: text('name').notNull(),
	role: text('role').$type<'editor' | 'it'>().notNull(),
	isActive: integer('is_active').notNull().default(1),
	addedBy: text('added_by'),
	createdAt: integer('created_at', { mode: 'timestamp_ms' })
		.default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
		.notNull()
});

export const auditLog = sqliteTable(
	'audit_log',
	{
		id: text('id').primaryKey(),
		actorEmail: text('actor_email').notNull(),
		action: text('action')
			.$type<'create' | 'update' | 'publish' | 'archive' | 'restore' | 'access_change'>()
			.notNull(),
		entityType: text('entity_type').notNull(),
		entityId: text('entity_id').notNull(),
		createdAt: integer('created_at', { mode: 'timestamp_ms' })
			.default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
			.notNull()
	},
	(table) => [index('audit_log_created_at_idx').on(table.createdAt)]
);
