<script lang="ts">
	import type { PageProps } from './$types';
	import { authClient } from '../../../lib/auth-client';

	let { data }: PageProps = $props();

	let isSubmitting = $state(false);
	let clientError = $state<string | null>(null);

	function mapAuthError(code: string | null): string | null {
		if (!code) {
			return null;
		}
		if (code === 'access_denied') {
			return 'Proses masuk dengan Google dibatalkan. Coba lagi jika ingin masuk.';
		}
		if (code === 'ADMIN_ACCESS_INACTIVE') {
			return 'Akses akun ini sudah dinonaktifkan. Hubungi admin IT.';
		}
		if (code === 'ADMIN_EMAIL_NOT_ALLOWED') {
			return 'Email ini belum terdaftar sebagai pengurus. Minta admin IT menambahkannya.';
		}
		return 'Proses masuk gagal. Periksa koneksi, lalu coba lagi.';
	}

	const errorMessage = $derived.by(() => {
		if (clientError) {
			return clientError;
		}
		if (data.rejectedEmail) {
			return `Email ${data.rejectedEmail} belum terdaftar sebagai pengurus. Minta admin IT menambahkannya.`;
		}
		return mapAuthError(data.authError);
	});

	async function handleGoogleSignIn() {
		if (isSubmitting) {
			return;
		}

		isSubmitting = true;
		clientError = null;

		try {
			const result = await authClient.signIn.social({
				provider: 'google',
				callbackURL: '/admin',
				errorCallbackURL: '/admin/masuk'
			});

			if (result?.error) {
				clientError = 'Gagal memulai masuk dengan Google. Periksa koneksi, lalu coba lagi.';
				isSubmitting = false;
			}
		} catch {
			clientError = 'Gagal memulai masuk dengan Google. Periksa koneksi, lalu coba lagi.';
			isSubmitting = false;
		}
	}
</script>

<svelte:head>
	<title>Masuk pengurus — {data.site.shortName}</title>
</svelte:head>

<div class="container">
	<section class="login-section" aria-labelledby="judul-masuk-pengurus">
		<h1 id="judul-masuk-pengurus" class="login-title">Masuk pengurus</h1>
		<p class="login-desc">
			Gunakan akun Google yang sudah didaftarkan admin IT untuk mengelola isi situs.
		</p>

		{#if errorMessage}
			<p class="login-error" role="alert">{errorMessage}</p>
		{/if}

		<div class="login-action">
			<button
				type="button"
				class="btn btn-primary"
				onclick={handleGoogleSignIn}
				disabled={isSubmitting}
			>
				{isSubmitting ? 'Mengarahkan ke Google…' : 'Masuk dengan Google'}
			</button>
		</div>
	</section>
</div>

<style>
	.login-section {
		max-width: 560px;
		display: flex;
		flex-direction: column;
		gap: 24px;
		padding-top: 24px;
		border-top: 1px solid var(--tinta);
	}

	.login-title {
		font-size: clamp(1.75rem, 4vw, 2.5rem);
		font-weight: 700;
		line-height: 1.1;
		text-align: left;
		overflow-wrap: break-word;
	}

	.login-desc {
		color: var(--redup);
		max-width: 52ch;
	}

	.login-error {
		padding: 12px 16px;
		border: 1px solid var(--galat);
		border-left-width: 4px;
		background-color: var(--putih);
		color: var(--galat);
		font-weight: 600;
		overflow-wrap: break-word;
	}

	.login-action {
		display: flex;
		flex-wrap: wrap;
	}
</style>
