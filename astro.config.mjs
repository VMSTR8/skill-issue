// @ts-check
import { defineConfig, fontProviders } from 'astro/config';
import mdx from '@astrojs/mdx';

export default defineConfig({
	// Set by CI (.github/workflows/deploy.yml). Locally the site lives at "/".
	site: process.env.SITE_URL,
	base: process.env.BASE_PATH ?? '/',
	trailingSlash: 'always',
	// Keep in step with src/i18n/index.ts.
	i18n: { locales: ['ru', 'en'], defaultLocale: 'ru' },
	integrations: [mdx()],
	fonts: [
		{
			provider: fontProviders.fontsource(),
			name: 'Exo 2',
			cssVariable: '--font-exo',
			weights: [500, 700],
			styles: ['normal'],
			subsets: ['latin', 'cyrillic'],
		},
	],
});
