<script lang="ts">
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<section class="hero">
	<div class="container">
		<div class="grid-12">
			<div class="hero-content">
				<h1 class="hero-title">{data.site.orgName}</h1>
				<p class="hero-desc">{data.site.description}</p>
			</div>
		</div>
	</div>
</section>

<style>
	.hero {
		width: 100%;
		background-color: var(--biru);
		color: var(--tinta);
		border-bottom: 1px solid var(--tinta);
		padding-block: 48px 64px;
	}

	.hero-content {
		grid-column: 1 / -1;
		display: flex;
		flex-direction: column;
		gap: 24px;
	}

	.hero-desc {
		font-size: var(--ukuran-artikel);
		font-weight: 400;
		line-height: 1.65;
		max-width: 68ch;
		color: var(--tinta);
	}

	@media (min-width: 768px) {
		.hero {
			padding-block: 72px 120px;
		}

		.hero-content {
			gap: 32px;
		}
	}
</style>
