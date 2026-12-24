<script lang="ts">
	import type { SiteSettings } from '../server/site';

	interface Props {
		site: SiteSettings;
	}

	let { site }: Props = $props();

	const navItems = [
		{ href: '/profil', label: 'Profil' },
		{ href: '/pengurus', label: 'Pengurus' },
		{ href: '/kegiatan', label: 'Kegiatan' },
		{ href: '/berita', label: 'Berita' },
		{ href: '/kontak', label: 'Kontak' }
	] as const;
</script>

<footer class="site-footer">
	<div class="container">
		<div class="grid-12 footer-main">
			<div class="footer-identity">
				<p class="footer-org">{site.orgName}</p>
				<p class="footer-desc">{site.description}</p>
				{#if site.address}
					<p class="footer-address">{site.address}</p>
				{/if}
			</div>

			<nav class="footer-nav" aria-label="Navigasi footer">
				<h2 class="footer-heading">Halaman</h2>
				<ul class="footer-list">
					{#each navItems as item (item.href)}
						<li>
							<a class="footer-link" href={item.href}>{item.label}</a>
						</li>
					{/each}
				</ul>
			</nav>

			{#if site.contactLinks.length > 0}
				<div class="footer-contacts">
					<h2 class="footer-heading">Kontak</h2>
					<ul class="footer-list">
						{#each site.contactLinks as link (link.id)}
							<li>
								<a class="footer-link" href={link.url} rel="external">{link.label}</a>
							</li>
						{/each}
					</ul>
				</div>
			{/if}
		</div>

		<div class="footer-bottom">
			<a class="footer-link admin-link" href="/admin/masuk">Masuk pengurus</a>
		</div>
	</div>
</footer>

<style>
	.site-footer {
		background-color: var(--tinta);
		color: var(--putih);
		padding-block: 48px 32px;
	}

	.footer-main {
		row-gap: 32px;
	}

	.footer-identity {
		grid-column: 1 / -1;
		display: flex;
		flex-direction: column;
		gap: 12px;
	}

	.footer-org {
		font-size: 1.25rem;
		font-weight: 700;
		line-height: 1.25;
		color: var(--putih);
		overflow-wrap: break-word;
	}

	.footer-desc {
		max-width: 52ch;
		color: var(--putih);
	}

	.footer-address {
		max-width: 52ch;
		font-size: var(--ukuran-keterangan);
		line-height: 1.45;
		color: var(--putih);
	}

	.footer-nav,
	.footer-contacts {
		grid-column: 1 / -1;
	}

	.footer-heading {
		font-size: var(--ukuran-antarmuka);
		font-weight: 600;
		line-height: 1.5;
		color: var(--putih);
		margin-bottom: 8px;
	}

	.footer-list {
		list-style: none;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 4px;
	}

	.footer-link {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		color: var(--biru);
		text-decoration: underline;
		text-underline-offset: 0.16em;
		text-decoration-thickness: 1px;
	}

	.footer-link:hover {
		color: var(--putih);
		text-decoration-thickness: 2px;
	}

	.footer-bottom {
		margin-top: 32px;
		padding-top: 16px;
		border-top: 1px solid var(--garis);
		display: flex;
		align-items: center;
		justify-content: flex-start;
	}

	.admin-link {
		font-size: var(--ukuran-keterangan);
	}

	@media (min-width: 768px) {
		.site-footer {
			padding-block: 64px 40px;
		}

		.footer-identity {
			grid-column: 1 / span 6;
		}

		.footer-nav {
			grid-column: 7 / span 3;
		}

		.footer-contacts {
			grid-column: 10 / span 3;
		}
	}
</style>
