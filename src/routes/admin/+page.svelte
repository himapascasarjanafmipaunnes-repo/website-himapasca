<script lang="ts">
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	function formatDate(date: Date): string {
		return new Intl.DateTimeFormat('id-ID', {
			day: 'numeric',
			month: 'long',
			year: 'numeric',
			timeZone: data.site.timezone
		}).format(date);
	}

	function formatEventSchedule(startsAt: Date, hasTime: number): string {
		const dateText = formatDate(startsAt);
		if (hasTime !== 1) {
			return dateText;
		}
		const timeText = new Intl.DateTimeFormat('id-ID', {
			hour: '2-digit',
			minute: '2-digit',
			hour12: false,
			timeZoneName: 'short',
			timeZone: data.site.timezone
		}).format(startsAt);
		return `${dateText}, ${timeText}`;
	}
</script>

<svelte:head>
	<title>Ringkasan pengurus — {data.site.shortName}</title>
</svelte:head>

<div class="container">
	<div class="admin-page">
		<header class="admin-header">
			<h1 class="admin-title">Ringkasan pengurus</h1>
			{#if data.admin}
				<p class="admin-lead">
					Masuk sebagai {data.admin.name} ({data.admin.role === 'it' ? 'Admin IT' : 'Editor'}).
				</p>
			{/if}
			{#if data.admin?.role === 'it'}
				<div class="admin-quick-actions">
					<a class="btn btn-primary" href="/admin/akses">Kelola akses pengurus</a>
				</div>
			{/if}
		</header>

		<section class="admin-section" aria-labelledby="bagian-kegiatan-mendatang">
			<h2 id="bagian-kegiatan-mendatang" class="section-title">Kegiatan mendatang terdekat</h2>
			{#if data.upcomingEvents.length === 0}
				<p class="empty-note">Belum ada kegiatan mendatang yang terbit.</p>
			{:else}
				<ul class="summary-list">
					{#each data.upcomingEvents as item (item.id)}
						<li class="summary-row">
							<div class="summary-main">
								<p class="summary-title">{item.title}</p>
								<p class="summary-meta">
									{formatEventSchedule(item.startsAt, item.hasTime)}
									{#if item.location}
										· {item.location}
									{/if}
								</p>
							</div>
							{#if item.isCancelled === 1}
								<p class="status-cancelled">Dibatalkan</p>
							{/if}
						</li>
					{/each}
				</ul>
			{/if}
		</section>

		<section class="admin-section" aria-labelledby="bagian-draf-kegiatan">
			<h2 id="bagian-draf-kegiatan" class="section-title">Draf kegiatan</h2>
			{#if data.draftEvents.length === 0}
				<p class="empty-note">Tidak ada draf kegiatan.</p>
			{:else}
				<ul class="summary-list">
					{#each data.draftEvents as item (item.id)}
						<li class="summary-row">
							<div class="summary-main">
								<p class="summary-title">{item.title}</p>
								<p class="summary-meta">
									Jadwal: {formatEventSchedule(item.startsAt, item.hasTime)}
									{#if item.location}
										· {item.location}
									{/if}
								</p>
							</div>
							<p class="summary-updated">Diubah {formatDate(item.updatedAt)}</p>
						</li>
					{/each}
				</ul>
			{/if}
		</section>

		<section class="admin-section" aria-labelledby="bagian-draf-berita">
			<h2 id="bagian-draf-berita" class="section-title">Draf berita</h2>
			{#if data.draftPosts.length === 0}
				<p class="empty-note">Tidak ada draf berita.</p>
			{:else}
				<ul class="summary-list">
					{#each data.draftPosts as item (item.id)}
						<li class="summary-row">
							<div class="summary-main">
								<p class="summary-title">{item.title}</p>
								<p class="summary-meta">Penulis: {item.authorName}</p>
							</div>
							<p class="summary-updated">Diubah {formatDate(item.updatedAt)}</p>
						</li>
					{/each}
				</ul>
			{/if}
		</section>
	</div>
</div>

<style>
	.admin-page {
		display: flex;
		flex-direction: column;
		gap: 40px;
		max-width: 960px;
	}

	.admin-header {
		display: flex;
		flex-direction: column;
		gap: 12px;
	}

	.admin-title {
		font-size: clamp(1.75rem, 4vw, 2.5rem);
		font-weight: 700;
		line-height: 1.1;
		text-align: left;
		overflow-wrap: break-word;
	}

	.admin-lead {
		color: var(--redup);
	}

	.admin-quick-actions {
		padding-top: 8px;
	}

	.admin-section {
		display: flex;
		flex-direction: column;
		gap: 16px;
		padding-top: 24px;
		border-top: 1px solid var(--tinta);
	}

	.empty-note {
		color: var(--redup);
	}

	.summary-list {
		list-style: none;
		padding: 0;
		border-top: 1px solid var(--tinta);
	}

	.summary-row {
		display: flex;
		flex-direction: column;
		gap: 4px;
		padding-block: 16px;
		border-bottom: 1px solid var(--tinta);
	}

	.summary-main {
		display: flex;
		flex-direction: column;
		gap: 4px;
		min-width: 0;
	}

	.summary-title {
		font-weight: 600;
		overflow-wrap: break-word;
	}

	.summary-meta,
	.summary-updated {
		font-size: var(--ukuran-keterangan);
		line-height: 1.45;
		color: var(--redup);
	}

	.status-cancelled {
		font-size: var(--ukuran-keterangan);
		font-weight: 600;
		color: var(--galat);
	}

	@media (min-width: 768px) {
		.summary-row {
			flex-direction: row;
			align-items: baseline;
			justify-content: space-between;
			gap: 24px;
		}

		.summary-updated,
		.status-cancelled {
			flex-shrink: 0;
		}
	}
</style>
