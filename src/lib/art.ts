import type { ImageMetadata } from 'astro';

/**
 * Optional game art from the git-ignored /art folder (see scripts/fetch-art.mjs).
 * In CI the folder does not exist, so every lookup is undefined and components draw a fallback.
 */
const files = import.meta.glob<{ default: ImageMetadata }>('/art/**/*.webp', { eager: true });

export const slugify = (name: string) =>
	name.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export const art = (game: string, kind: 'dolls' | 'skills' | 'keys', name: string) =>
	files[`/art/${game}/${kind}/${name}.webp`]?.default.src;

const brand = import.meta.glob<{ default: ImageMetadata }>('/art/*/*.avif', { eager: true });

/** Compact logo for page headers, art/<game>/logo-mark.avif. */
export const logoMark = (game: string) => brand[`/art/${game}/logo-mark.avif`]?.default;

/** Picture on the game's card on the front page, art/<game>/cover.avif, 5:7. */
export const cover = (game: string) => brand[`/art/${game}/cover.avif`]?.default;
