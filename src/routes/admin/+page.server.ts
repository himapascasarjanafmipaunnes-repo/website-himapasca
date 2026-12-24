import { env } from 'cloudflare:workers';
import { redirect } from '@sveltejs/kit';
import { and, asc, desc, eq, gte } from 'drizzle-orm';
import type { PageServerLoad } from './$types';
import { getDb } from '../../lib/server/db';
import { events, posts } from '../../lib/server/db/schema';

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.admin) {
		throw redirect(303, '/admin/masuk');
	}

	const db = getDb(env.DB);
	const now = new Date();

	const [draftPosts, draftEvents, upcomingEvents] = await Promise.all([
		db
			.select({
				id: posts.id,
				title: posts.title,
				authorName: posts.authorName,
				updatedAt: posts.updatedAt
			})
			.from(posts)
			.where(eq(posts.status, 'draft'))
			.orderBy(desc(posts.updatedAt))
			.limit(20),
		db
			.select({
				id: events.id,
				title: events.title,
				startsAt: events.startsAt,
				hasTime: events.hasTime,
				location: events.location,
				updatedAt: events.updatedAt
			})
			.from(events)
			.where(eq(events.status, 'draft'))
			.orderBy(asc(events.startsAt))
			.limit(20),
		db
			.select({
				id: events.id,
				title: events.title,
				startsAt: events.startsAt,
				hasTime: events.hasTime,
				location: events.location,
				isCancelled: events.isCancelled
			})
			.from(events)
			.where(and(eq(events.status, 'published'), gte(events.startsAt, now)))
			.orderBy(asc(events.startsAt))
			.limit(10)
	]);

	return {
		draftPosts,
		draftEvents,
		upcomingEvents
	};
};
