import { env } from 'cloudflare:workers';
import type { LayoutServerLoad } from './$types';
import { loadSiteSettings } from '../lib/server/site';

export const load: LayoutServerLoad = async () => {
	return {
		site: await loadSiteSettings(env.DB)
	};
};
