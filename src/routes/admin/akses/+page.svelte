<script lang="ts">
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const tambahValues = $derived(
		form?.action === 'tambah' && 'values' in form && form.values
			? form.values
			: { email: '', name: '', role: 'editor' }
	);

	const tambahFieldError = $derived(
		form?.action === 'tambah' && 'error' in form && form.error
			? {
					field: 'field' in form ? form.field : undefined,
					message: form.error
				}
			: null
	);

	const actionSuccess = $derived(form && 'success' in form && form.success ? form.success : null);

	const rowError = $derived(
		form && (form.action === 'peran' || form.action === 'status') && 'error' in form && form.error
			? {
					targetEmail: 'targetEmail' in form ? form.targetEmail : undefined,
					message: form.error
				}
			: null
	);

	const memberRows = $derived(
		data.members.map((member) => ({
			...member,
			isLastActiveIt: member.role === 'it' && member.isActive && data.activeItCount <= 1,
			roleLabel: member.role === 'it' ? 'Admin IT' : 'Editor',
			statusLabel: member.isActive ? 'Aktif' : 'Nonaktif'
		}))
	);

	function formatDate(date: Date): string {
		return new Intl.DateTimeFormat('id-ID', {
			day: 'numeric',
			month: 'long',
			year: 'numeric',
			timeZone: data.site.timezone
		}).format(date);
	}
</script>

<svelte:head>
	<title>Akses pengurus — {data.site.shortName}</title>
</svelte:head>

<div class="container">
	<div class="access-page">
		<header class="access-header">
			<h1 class="access-title">Akses pengurus</h1>
			<p class="access-lead">
				Daftar email Google yang diizinkan masuk ke halaman pengurus beserta perannya.
			</p>
		</header>

		{#if actionSuccess}
			<p class="feedback feedback-success" role="status">{actionSuccess}</p>
		{/if}

		{#if rowError}
			<p class="feedback feedback-error" role="alert">{rowError.message}</p>
		{/if}

		{#if tambahFieldError && !tambahFieldError.field}
			<p class="feedback feedback-error" role="alert">{tambahFieldError.message}</p>
		{/if}

		<section class="access-section" aria-labelledby="judul-tambah-pengurus">
			<h2 id="judul-tambah-pengurus" class="section-title">Tambah pengurus</h2>

			<form method="POST" action="?/tambah" class="add-form" novalidate>
				<div class="field-group">
					<label class="field-label" for="akses-email">Email Google</label>
					<input
						id="akses-email"
						name="email"
						type="email"
						inputmode="email"
						autocomplete="email"
						value={tambahValues.email}
						aria-invalid={tambahFieldError?.field === 'email' ? 'true' : undefined}
						aria-describedby={tambahFieldError?.field === 'email' ? 'galat-email' : undefined}
						class="field-input"
					/>
					{#if tambahFieldError?.field === 'email'}
						<p id="galat-email" class="field-error" role="alert">{tambahFieldError.message}</p>
					{/if}
				</div>

				<div class="field-group">
					<label class="field-label" for="akses-nama">Nama pengurus</label>
					<input
						id="akses-nama"
						name="name"
						type="text"
						autocomplete="name"
						value={tambahValues.name}
						aria-invalid={tambahFieldError?.field === 'name' ? 'true' : undefined}
						aria-describedby={tambahFieldError?.field === 'name' ? 'galat-nama' : undefined}
						class="field-input"
					/>
					{#if tambahFieldError?.field === 'name'}
						<p id="galat-nama" class="field-error" role="alert">{tambahFieldError.message}</p>
					{/if}
				</div>

				<div class="field-group">
					<label class="field-label" for="akses-peran">Peran</label>
					<select
						id="akses-peran"
						name="role"
						value={tambahValues.role}
						aria-invalid={tambahFieldError?.field === 'role' ? 'true' : undefined}
						aria-describedby={tambahFieldError?.field === 'role' ? 'galat-peran' : undefined}
						class="field-input"
					>
						<option value="editor">Editor</option>
						<option value="it">Admin IT</option>
					</select>
					{#if tambahFieldError?.field === 'role'}
						<p id="galat-peran" class="field-error" role="alert">{tambahFieldError.message}</p>
					{/if}
				</div>

				<div class="form-actions">
					<button type="submit" class="btn btn-primary">Tambah pengurus</button>
				</div>
			</form>
		</section>

		<section class="access-section" aria-labelledby="judul-daftar-pengurus">
			<h2 id="judul-daftar-pengurus" class="section-title">Daftar pengurus</h2>

			{#if data.members.length === 0}
				<p class="empty-note">Belum ada pengurus terdaftar.</p>
			{:else}
				<ul class="member-list">
					{#each memberRows as member (member.email)}
						<li class="member-row">
							<div class="member-info">
								<p class="member-name">
									{member.name}
									{#if member.email === data.actorEmail}
										<span class="self-tag">(Anda)</span>
									{/if}
								</p>
								<p class="member-email">{member.email}</p>
								<p class="member-meta">
									<span class="meta-item">Peran: <strong>{member.roleLabel}</strong></span>
									<span class="meta-sep" aria-hidden="true">·</span>
									<span
										class={member.isActive
											? 'meta-item status-active'
											: 'meta-item status-inactive'}
									>
										Status: <strong>{member.statusLabel}</strong>
									</span>
									<span class="meta-sep" aria-hidden="true">·</span>
									<span class="meta-item">Ditambahkan {formatDate(member.createdAt)}</span>
								</p>

								{#if member.isLastActiveIt}
									<p class="member-guard-note">
										Admin IT aktif terakhir tidak bisa diturunkan perannya atau dinonaktifkan.
									</p>
								{/if}
							</div>

							<div class="member-controls">
								<form method="POST" action="?/peran">
									<input type="hidden" name="email" value={member.email} />
									<input type="hidden" name="role" value={member.role === 'it' ? 'editor' : 'it'} />
									<button type="submit" class="btn btn-secondary" disabled={member.isLastActiveIt}>
										{member.role === 'it' ? 'Ubah ke Editor' : 'Jadikan Admin IT'}
									</button>
								</form>

								<form method="POST" action="?/status">
									<input type="hidden" name="email" value={member.email} />
									<input type="hidden" name="is_active" value={member.isActive ? '0' : '1'} />
									<button type="submit" class="btn btn-secondary" disabled={member.isLastActiveIt}>
										{member.isActive ? 'Nonaktifkan' : 'Aktifkan'}
									</button>
								</form>
							</div>
						</li>
					{/each}
				</ul>
			{/if}
		</section>
	</div>
</div>

<style>
	.access-page {
		display: flex;
		flex-direction: column;
		gap: 40px;
		max-width: 960px;
	}

	.access-header {
		display: flex;
		flex-direction: column;
		gap: 12px;
	}

	.access-title {
		font-size: clamp(1.75rem, 4vw, 2.5rem);
		font-weight: 700;
		line-height: 1.1;
		text-align: left;
		overflow-wrap: break-word;
	}

	.access-lead {
		color: var(--redup);
		max-width: 60ch;
	}

	.feedback {
		padding: 12px 16px;
		background-color: var(--putih);
		font-weight: 600;
		overflow-wrap: break-word;
	}

	.feedback-success {
		border: 1px solid var(--berhasil);
		border-left-width: 4px;
		color: var(--berhasil);
	}

	.feedback-error {
		border: 1px solid var(--galat);
		border-left-width: 4px;
		color: var(--galat);
	}

	.access-section {
		display: flex;
		flex-direction: column;
		gap: 20px;
		padding-top: 24px;
		border-top: 1px solid var(--tinta);
	}

	.add-form {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 16px;
		max-width: 640px;
	}

	.field-group {
		display: flex;
		flex-direction: column;
		gap: 6px;
		min-width: 0;
	}

	.field-label {
		font-weight: 600;
		color: var(--tinta);
	}

	.field-input {
		width: 100%;
		min-height: 44px;
		padding: 8px 12px;
	}

	.field-input[aria-invalid='true'] {
		border-color: var(--galat);
	}

	.field-error {
		font-size: var(--ukuran-keterangan);
		font-weight: 600;
		color: var(--galat);
		line-height: 1.45;
	}

	.form-actions {
		padding-top: 4px;
	}

	.empty-note {
		color: var(--redup);
	}

	.member-list {
		list-style: none;
		padding: 0;
		border-top: 1px solid var(--tinta);
	}

	.member-row {
		display: flex;
		flex-direction: column;
		gap: 16px;
		padding-block: 20px;
		border-bottom: 1px solid var(--tinta);
	}

	.member-info {
		display: flex;
		flex-direction: column;
		gap: 4px;
		min-width: 0;
	}

	.member-name {
		font-weight: 600;
		overflow-wrap: break-word;
	}

	.self-tag {
		font-weight: 400;
		color: var(--redup);
	}

	.member-email {
		color: var(--tinta);
		overflow-wrap: anywhere;
	}

	.member-meta {
		display: flex;
		flex-wrap: wrap;
		gap: 4px 8px;
		font-size: var(--ukuran-keterangan);
		line-height: 1.45;
		color: var(--redup);
	}

	.status-active {
		color: var(--berhasil);
	}

	.status-inactive {
		color: var(--redup);
	}

	.member-guard-note {
		margin-top: 4px;
		font-size: var(--ukuran-keterangan);
		line-height: 1.45;
		color: var(--redup);
	}

	.member-controls {
		display: flex;
		flex-wrap: wrap;
		gap: 8px 12px;
	}

	.member-controls button:disabled {
		color: var(--redup);
		border-color: var(--garis);
		cursor: not-allowed;
	}

	.member-controls button:disabled:hover {
		background-color: var(--putih);
		color: var(--redup);
	}

	@media (min-width: 768px) {
		.member-row {
			flex-direction: row;
			align-items: flex-start;
			justify-content: space-between;
			gap: 24px;
		}

		.member-controls {
			flex-shrink: 0;
			justify-content: flex-end;
		}
	}
</style>
