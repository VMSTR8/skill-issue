import { ui } from './ui';

export const langs = ['ru', 'en'] as const;
export type Lang = (typeof langs)[number];
/** Lives at the site root. Other languages get a prefix: /en/... Keep in step with astro.config.mjs. */
export const defaultLang: Lang = 'ru';

/** Replaces every { ru, en } pair with the value for one language. */
export type Localized<T> = T extends { ru: infer V; en: unknown }
	? V
	: T extends readonly (infer U)[]
		? Localized<U>[]
		: T extends object
			? { [K in keyof T]: Localized<T[K]> }
			: T;

function localize<T>(value: T, lang: Lang): Localized<T> {
	if (Array.isArray(value)) return value.map((v) => localize(v, lang)) as Localized<T>;
	if (value === null || typeof value !== 'object') return value as Localized<T>;
	if ('ru' in value && 'en' in value) return value[lang] as Localized<T>;
	return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, localize(v, lang)])) as Localized<T>;
}

const base = import.meta.env.BASE_URL.replace(/\/$/, '');

/** Everything a page or component needs to speak one language: i18n(Astro.currentLocale). */
export function i18n(locale: string | undefined) {
	const lang = langs.find((l) => l === locale) ?? defaultLang;
	/** Internal link with the deploy base and the language prefix. */
	const href = (path = '') => {
		const parts = [lang === defaultLang ? '' : lang, path.replace(/^\/|\/$/g, '')].filter(Boolean);
		return `${base}/${parts.map((p) => `${p}/`).join('')}`;
	};
	return {
		lang,
		t: ui[lang],
		href,
		/** "gfl2/cecilia" -> "/gfl2/dolls/cecilia/" */
		dollHref: (id: string) => href(id.replace('/', '/dolls/')),
		teamHref: (id: string) => href(id.replace('/', '/teams/')),
		loc: <T>(value: T) => localize(value, lang),
	};
}

/** Same page in every language, for the switch and hreflang. */
export function translations(pathname: string) {
	const [first, ...rest] = pathname.slice(base.length).split('/').filter(Boolean);
	const path = langs.some((l) => l === first) ? rest.join('/') : [first, ...rest].filter(Boolean).join('/');
	return langs.map((lang) => ({ lang, href: i18n(lang).href(path) }));
}

/** Repeats static paths for each language. The default one has no prefix. */
export const inEveryLang = <P extends object, R extends object>(paths: { params: P; props?: R }[]) =>
	langs.flatMap((l) => paths.map(({ params, props }) => ({ params: { ...params, lang: l === defaultLang ? undefined : l }, props: props as R })));
