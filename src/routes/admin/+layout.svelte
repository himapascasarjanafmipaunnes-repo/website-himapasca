<script lang="ts">
	import { page } from '$app/state';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();

	const roleLabel = $derived(data.admin?.role === 'it' ? 'Admin IT' : 'Editor');
</script>

<div class="admin-shell">
	{#if data.admin}
		<div class="admin-bar">
			<div class="container admin-bar-inner">
				<nav class="admin-nav" aria-label="Navigasi pengurus">
					<ul class="admin-nav-list">
						<li>
							<a
								class="admin-nav-link"
								href="/admin"
								aria-current={page.url.pathname === '/admin' ? 'page' : undefined}
							>
								Ringkasan
							</a>
						</li>
						{#if data.admin.role === 'it'}
							<li>
								<a
									class="admin-nav-link"
									href="/admin/akses"
									aria-current={page.url.pathname.startsWith('/admin/akses') ? 'page' : undefined}
								>
									Akses pengurus
								</a>
							</li>
						{/if}
					</ul>
				</nav>

				<div class="admin-account">
					<p class="admin-identity">
						<span class="admin-name">{data.admin.name}</span>
						<span class="admin-role">({roleLabel})</span>
					</p>
					<form method="POST" action="/admin/keluar">
						<button type="submit" class="btn btn-secondary">Keluar</button>
					</form>
				</div>
			</div>
		</div>
	{/if}

	<div class="admin-content">
		{@render children()}
	</div>
</div>

<style>
	.admin-shell {
		background-color: var(--putih);
		color: var(--tinta);
	}

	.admin-bar {
		background-color: var(--putih);
		border-bottom: 1px solid var(--tinta);
	}

	.admin-bar-inner {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 12px 24px;
		padding-block: 12px;
	}

	.admin-nav-list {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px 24px;
		list-style: none;
		padding: 0;
	}

	.admin-nav-link {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		color: var(--tinta);
		font-weight: 600;
		text-decoration: none;
	}

	.admin-nav-link:hover,
	.admin-nav-link[aria-current='page'] {
		text-decoration: underline;
		text-underline-offset: 0.2em;
		text-decoration-thickness: 2px;
	}

	.admin-account {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px 16px;
	}

	.admin-identity {
		font-size: var(--ukuran-keterangan);
		line-height: 1.45;
		color: var(--tinta);
	}

	.admin-name {
		font-weight: 600;
	}

	.admin-role {
		color: var(--redup);
	}

	.admin-content {
		padding-block: 32px 64px;
	}

	@media (min-width: 768px) {
		.admin-content {
			padding-block: 48px 80px;
		}
	}
</style>
