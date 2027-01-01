// Downloads portraits and icons for the dolls we have into the art/ folder.
// The art belongs to the game's owners.
// Usage: node scripts/fetch-art.mjs [path to a local clone of the source repo]
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';

const local = process.argv[2];
const remote = 'https://raw.githubusercontent.com/Infernal-Crack-LED/gfl2-team-builder/main/';
const read = async (path) => {
	if (local) return readFile(join(local, path));
	const res = await fetch(remote + path);
	if (!res.ok) throw new Error(`${res.status} ${path}`);
	return Buffer.from(await res.arrayBuffer());
};
// Same rule as slugify() in src/lib/art.ts.
const slugify = (s) => s.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// The source repo translates some names of CN-only dolls differently.
const aliases = {
	'fatal-insight': 'lethal-insight',
	'approachable-charm': 'affable-charm',
	'graceful-pivot': 'nimble-pivot',
	'harmless-disguise': 'harmless-guise',
};

// The source repo has four of Qiongjiu's icons under each other's names (checked against gfl2.help).
// Our key -> the key whose picture is the right one.
const swapped = {
	'concentration': 'steadiness',
	'efficient-planning': 'concentration',
	'point-of-vulnerability': 'efficient-planning',
	'steadiness': 'point-of-vulnerability',
};

// Pictures the source repo lacks or has under a wrong name: our file -> picture on gfl2.help.
const extra = {
	'skills/cecilia-area': 'Cecilia/skills/skill3',
	'skills/cecilia-targeted': 'Cecilia/skills/skill4',
	'skills/ots-14-blast': 'OTs-14/skills/sk_ucfg7p98',
	'keys/efficient-processing': 'Centaureissi/helix/key3',
	'keys/thorough-preparation': 'Centaureissi/helix/key5',
	'keys/lucky-menu': 'Centaureissi/helix/key6',
	'keys/fireblossom-dance': 'Sakura/helix/expansion',
	'keys/thermal-feedback': 'Sharkry/helix/key2',
	'keys/deadly-allure': 'Sharkry/helix/key3',
	'keys/idol-training-day': 'Sharkry/helix/key4',
	'keys/mutual-benefit': 'Ksenia/helix/key4',
	'keys/discount-guide': 'Ksenia/helix/key6',
	'keys/goldfinger': 'Cheeta/helix/key3',
	'keys/big-prank': 'Cheeta/helix/key4',
	'keys/genius-support-plan': 'Cheeta/helix/key5',
	'keys/fierce-predator': 'Krolik/helix/key2',
	'keys/instinctive-pursuit': 'Krolik/helix/key5',
};

const dir = 'src/content/dolls/gfl2';
const catalog = JSON.parse(await read('data/dolls.json')).dolls;
const keys = JSON.parse(await read('data/keys.json')).keys;
const jobs = [];
const missing = [];

for (const file of await readdir(dir)) {
	const doll = JSON.parse(await readFile(join(dir, file)));
	const source = catalog.find((d) => d.gunDataId === doll.gameId);
	if (!source) { missing.push(doll.name); continue; }
	jobs.push([source.avatarUrl, `dolls/${file.replace('.json', '')}`]);
	for (const icon of new Set(doll.skills.map((s) => s.icon))) {
		if (extra[`skills/${icon}`]) continue;
		const skill = source.skills.find((s) => s.id === icon);
		if (skill?.imageUrl) jobs.push([skill.imageUrl, `skills/${icon}`]);
		else missing.push(`${doll.name}: skill ${icon}`);
	}
	const { fixed, alternatives, common, expansion } = doll.keys;
	for (const { name } of [...fixed, ...alternatives, common, ...(expansion ? [expansion] : [])]) {
		if (extra[`keys/${slugify(name)}`]) continue;
		const same = keys.filter((k) => slugify(k.displayTitle) === (swapped[slugify(name)] ?? aliases[slugify(name)] ?? slugify(name)));
		const key = same.find((k) => k.dollId === source.id) ?? same[0];
		if (key?.imageUrl) jobs.push([key.imageUrl, `keys/${slugify(name)}`]);
		else missing.push(`${doll.name}: key ${name}`);
	}
}
for (const kind of ['dolls', 'skills', 'keys']) await mkdir(`art/gfl2/${kind}`, { recursive: true });
await Promise.all(jobs.map(async ([url, out]) => writeFile(`art/gfl2/${out}.webp`, await read(`web/public${url}`))));
await Promise.all(Object.entries(extra).map(async ([out, path]) => {
	const res = await fetch(`https://gfl2.help/static/images/chara-info/${path}.png`);
	if (!res.ok) throw new Error(`${res.status} ${path}`);
	await sharp(Buffer.from(await res.arrayBuffer())).resize(128).webp({ quality: 85 }).toFile(`art/gfl2/${out}.webp`);
}));
console.log(`${jobs.length + Object.keys(extra).length} images saved to art/gfl2`);
if (missing.length) console.log(`No image for:\n  ${missing.join('\n  ')}`);
