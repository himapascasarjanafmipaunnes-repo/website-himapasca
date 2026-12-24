import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cloudflareTest, readD1Migrations } from '@cloudflare/vitest-plugin';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

function svelteKitVirtualEnvPlugin(): Plugin {
	const virtualId = '\0virtual:$app/env';
	return {
		name: 'vitest-sveltekit-app-env',
		resolveId(id) {
			if (id === '$app/env') {
				return virtualId;
			}
		},
		load(id) {
			if (id === virtualId) {
				return [
					'export const browser = false;',
					'export const dev = false;',
					'export const building = false;',
					'export const prerendering = false;',
					"export const version = 'test';"
				].join('\n');
			}
		}
	};
}

export default defineConfig(async () => {
	const migrations = await readD1Migrations(path.join(import.meta.dirname, 'migrations'));

	return {
		plugins: [
			svelteKitVirtualEnvPlugin(),
			cloudflareTest({
				config: true,
				miniflare: {
					bindings: {
						TEST_MIGRATIONS: migrations,
						BETTER_AUTH_SECRET: 'vitest-local-secret-minimum-32-characters-long',
						GOOGLE_CLIENT_ID: 'vitest-google-client-id',
						GOOGLE_CLIENT_SECRET: 'vitest-google-client-secret'
					}
				}
			})
		],
		resolve: {
			alias: {
				$lib: fileURLToPath(new URL('./src/lib', import.meta.url))
			}
		},
		test: {
			setupFiles: ['./tests/setup/apply-migrations.ts'],
			include: ['tests/unit/**/*.test.ts', 'tests/integration/**/*.test.ts']
		}
	};
});
