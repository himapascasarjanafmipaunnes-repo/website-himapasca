<script lang="ts">
	import { page } from '$app/state';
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

	let mobileMenuEl: HTMLDetailsElement | undefined = $state();

	function isActive(href: string): boolean {
		const pathname = page.url.pathname;
		return pathname === href || pathname.startsWith(`${href}/`);
	}

	function handleWindowKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape' && mobileMenuEl?.open) {
			mobileMenuEl.open = false;
			const summary = mobileMenuEl.querySelector('summary');
			if (summary instanceof HTMLElement) {
				summary.focus();
			}
		}
	}

	function closeMobileMenu() {
		if (mobileMenuEl?.open) {
			mobileMenuEl.open = false;
		}
	}
</script>

<svelte:window onkeydown={handleWindowKeydown} />

<header class="site-header">
	<div class="container header-inner">
		<a
			class="brand-link"
			href="/"
			aria-current={page.url.pathname === '/' ? 'page' : undefined}
			onclick={closeMobileMenu}
		>
			{site.shortName}
		</a>

		<nav class="desktop-nav" aria-label="Navigasi utama">
			<ul class="desktop-nav-list">
				{#each navItems as item (item.href)}
					<li>
						<a
							class="nav-link"
							href={item.href}
							aria-current={isActive(item.href) ? 'page' : undefined}
						>
							{item.label}
						</a>
					</li>
				{/each}
			</ul>
		</nav>

		<details class="mobile-menu" bind:this={mobileMenuEl}>
			<summary class="mobile-menu-toggle">Menu</summary>
			<nav class="mobile-nav-panel" aria-label="Navigasi utama">
				<ul class="mobile-nav-list">
					{#each navItems as item (item.href)}
						<li class="mobile-nav-item">
							<a
								class="mobile-nav-link"
								href={item.href}
								aria-current={isActive(item.href) ? 'page' : undefined}
								onclick={closeMobileMenu}
							>
								{item.label}
							</a>
						</li>
					{/each}
				</ul>
			</nav>
		</details>
	</div>
</header>

<style>
	.site-header {
		position: relative;
		background-color: var(--biru);
		color: var(--tinta);
		border-bottom: 1px solid var(--tinta);
	}

	.header-inner {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
		min-height: 64px;
		padding-block: 8px;
	}

	.brand-link {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		min-width: 0;
		color: var(--tinta);
		font-size: 1.125rem;
		font-weight: 700;
		line-height: 1.2;
		text-decoration: none;
		overflow-wrap: break-word;
	}

	.brand-link:hover {
		text-decoration: underline;
		text-underline-offset: 0.2em;
		text-decoration-thickness: 2px;
	}

	.desktop-nav {
		display: none;
	}

	.desktop-nav-list {
		display: flex;
		align-items: center;
		gap: 24px;
		list-style: none;
		padding: 0;
	}

	.nav-link {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		color: var(--tinta);
		font-size: var(--ukuran-antarmuka);
		font-weight: 600;
		text-decoration: none;
	}

	.nav-link:hover,
	.nav-link[aria-current='page'] {
		text-decoration: underline;
		text-underline-offset: 0.2em;
		text-decoration-thickness: 2px;
	}

	.mobile-menu {
		flex-shrink: 0;
	}

	.mobile-menu-toggle {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-height: 44px;
		padding: 8px 16px;
		list-style: none;
		background-color: var(--putih);
		color: var(--tinta);
		border: 1px solid var(--tinta);
		border-radius: var(--radius-kontrol);
		font-size: var(--ukuran-antarmuka);
		font-weight: 600;
		line-height: 1.25;
		cursor: pointer;
		transition:
			background-color var(--transisi-cepat),
			color var(--transisi-cepat);
	}

	.mobile-menu-toggle::-webkit-details-marker {
		display: none;
	}

	.mobile-menu-toggle::marker {
		content: '';
	}

	.mobile-menu[open] > .mobile-menu-toggle {
		background-color: var(--tinta);
		color: var(--putih);
	}

	.mobile-nav-panel {
		position: absolute;
		left: 0;
		right: 0;
		top: 100%;
		z-index: 20;
		background-color: var(--putih);
		border-top: 1px solid var(--tinta);
		border-bottom: 1px solid var(--tinta);
	}

	.mobile-nav-list {
		list-style: none;
		padding: 0;
	}

	.mobile-nav-item + .mobile-nav-item {
		border-top: 1px solid var(--tinta);
	}

	.mobile-nav-link {
		display: flex;
		align-items: center;
		min-height: 48px;
		padding: 8px var(--tepi-halaman);
		color: var(--tinta);
		font-size: var(--ukuran-antarmuka);
		font-weight: 600;
		text-decoration: none;
	}

	.mobile-nav-link:hover {
		background-color: var(--biru);
		text-decoration: underline;
		text-underline-offset: 0.2em;
		text-decoration-thickness: 2px;
	}

	.mobile-nav-link[aria-current='page'] {
		background-color: var(--kuning);
		text-decoration: underline;
		text-underline-offset: 0.2em;
		text-decoration-thickness: 2px;
	}

	@media (min-width: 768px) {
		.desktop-nav {
			display: block;
		}

		.mobile-menu {
			display: none;
		}
	}
</style>
