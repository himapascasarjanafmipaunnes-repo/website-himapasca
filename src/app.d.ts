// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
	namespace App {
		// interface Error {}
		interface Locals {
			admin: {
				userId: string;
				email: string;
				name: string;
				role: 'editor' | 'it';
			} | null;
		}
		// interface PageData {}
		// interface PageState {}
	}
}

export {};
