import type { LayoutServerLoad } from './$types';
import { getSiteSettings } from '../lib/server/site';

export const load: LayoutServerLoad = () => {
	return {
		site: getSiteSettings()
	};
};
