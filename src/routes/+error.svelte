<script lang="ts">
	import { page } from '$app/state';

	const notFoundLinks = [
		{ href: '/kegiatan', label: 'Kegiatan' },
		{ href: '/berita', label: 'Berita' },
		{ href: '/kontak', label: 'Kontak' }
	] as const;

	const isNotFound = $derived(page.status === 404);
</script>

<svelte:head>
	<title>{isNotFound ? 'Halaman ini tidak ada.' : 'Situs sedang bermasalah.'}</title>
</svelte:head>

<section class="section">
	<div class="container">
		<div class="grid-12">
			<div class="error-content">
				{#if isNotFound}
					<h1 class="page-title">Halaman ini tidak ada.</h1>
					<ul class="error-links">
						{#each notFoundLinks as item (item.href)}
							<li>
								<a class="error-link" href={item.href}>{item.label}</a>
							</li>
						{/each}
					</ul>
				{:else}
					<h1 class="page-title error-server-title">
						Situs sedang bermasalah. Coba muat ulang beberapa menit lagi.
					</h1>
				{/if}
			</div>
		</div>
	</div>
</section>

<style>
	.error-content {
		grid-column: 1 / -1;
		display: flex;
		flex-direction: column;
		gap: 32px;
	}

	.error-server-title {
		max-width: 24ch;
	}

	.error-links {
		list-style: none;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 8px;
		border-top: 1px solid var(--tinta);
	}

	.error-links li {
		border-bottom: 1px solid var(--tinta);
	}

	.error-link {
		display: inline-flex;
		align-items: center;
		min-height: 48px;
		font-size: var(--ukuran-artikel);
		font-weight: 600;
	}

	@media (min-width: 768px) {
		.error-content {
			grid-column: 1 / span 10;
		}
	}
</style>
