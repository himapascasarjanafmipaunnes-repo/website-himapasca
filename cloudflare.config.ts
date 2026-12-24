import { bindings, defineConfig } from 'cf/config';

export default defineConfig({
	worker: {
		name: 'website-himapasca',
		compatibilityDate: '2026-12-24',
		cache: {
			enabled: true
		},
		observability: {
			enabled: true,
			logs: {
				enabled: true,
				headSamplingRate: 1
			},
			traces: {
				enabled: true,
				headSamplingRate: 0.1
			}
		},
		env: {
			DB: bindings.d1({
				id: 'ce858338-617f-49bc-a5f9-f208f84a3e38',
				name: 'website-himapasca-db'
			}),
			BETTER_AUTH_SECRET: bindings.secret(),
			GOOGLE_CLIENT_ID: bindings.secret(),
			GOOGLE_CLIENT_SECRET: bindings.secret()
		}
	}
});
