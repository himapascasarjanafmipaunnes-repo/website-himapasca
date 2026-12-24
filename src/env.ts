import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
	PUBLIC_MEDIA_BASE_URL: {
		public: true,
		schema: (value) => value?.trim() ?? '',
		description: 'Alamat dasar media R2 kustom setelah domain tersedia (Tahap 6).'
	}
});
