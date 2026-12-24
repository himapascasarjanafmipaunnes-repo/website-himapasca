<script lang="ts">
	import '../app.css';
	import type { LayoutProps } from './$types';
	import Header from '../lib/components/Header.svelte';
	import Footer from '../lib/components/Footer.svelte';

	let { data, children }: LayoutProps = $props();
</script>

<svelte:head>
	<meta name="robots" content="noindex, nofollow" />
	<title>{data.site.orgName}</title>
	<meta name="description" content={data.site.description} />
</svelte:head>

<a class="skip-link" href="#isi-utama">Langsung ke isi utama</a>
<Header site={data.site} />
<main id="isi-utama">
	{@render children()}
</main>
<Footer site={data.site} />
