// Verifies that every internal href/src in dist/ resolves to a built file or anchor.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const dist = 'dist';
const base = `/${(process.env.BASE_PATH ?? '/').replace(/^\/|\/$/g, '')}/`.replace('//', '/');
const pages = readdirSync(dist, { recursive: true }).map(String).filter((f) => f.endsWith('.html'));
const broken = [];
let checked = 0;

for (const page of pages) {
	const html = readFileSync(join(dist, page), 'utf8');
	const url = new URL(base + page.replace(/index\.html$/, ''), 'http://local');
	for (const [, raw] of html.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
		const target = new URL(raw.replaceAll('&amp;', '&'), url);
		if (target.host !== 'local') continue;
		checked++;
		const path = decodeURIComponent(target.pathname);
		const file = join(dist, path.slice(base.length), path.endsWith('/') ? 'index.html' : '');
		if (!path.startsWith(base) || !existsSync(file)) broken.push(`${page}: ${raw}`);
		else if (target.hash && file.endsWith('.html')) {
			const id = decodeURIComponent(target.hash.slice(1));
			if (!readFileSync(file, 'utf8').includes(`id="${id}"`)) broken.push(`${page}: ${raw} (no anchor)`);
		}
	}
}
console.log(`${pages.length} pages, ${checked} internal links, ${broken.length} broken`);
if (broken.length) { console.error(broken.join('\n')); process.exit(1); }
