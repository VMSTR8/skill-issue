// Draws the GFL2 section background: an invented contour map with a grid and a squad route.
// Original artwork, no game files. Usage: node scripts/make-terrain.mjs
import { writeFileSync } from 'node:fs';

const W = 1600, H = 1000, step = 20;
let seed = 41;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const hills = Array.from({ length: 26 }, () => ({ x: rnd() * W, y: rnd() * H, r: 90 + rnd() * 230, h: rnd() * 1.5 - 0.45 }));
const height = (x, y) => hills.reduce((s, m) => s + m.h * Math.exp(-((x - m.x) ** 2 + ((y - m.y) * 1.25) ** 2) / (2 * m.r ** 2)), 0);

// Marching squares, then segments joined into polylines.
function contour(level) {
	const next = new Map();
	const key = ([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`;
	const add = (a, b) => { for (const [p, q] of [[a, b], [b, a]]) next.set(key(p), [...(next.get(key(p)) ?? []), q]); };
	for (let x = -step; x < W + step; x += step) for (let y = -step; y < H + step; y += step) {
		const c = [[x, y], [x + step, y], [x + step, y + step], [x, y + step]].map((p) => ({ p, v: height(...p) - level }));
		const cuts = [];
		for (let i = 0; i < 4; i++) {
			const a = c[i], b = c[(i + 1) % 4];
			if (a.v > 0 !== b.v > 0) { const t = a.v / (a.v - b.v); cuts.push([a.p[0] + (b.p[0] - a.p[0]) * t, a.p[1] + (b.p[1] - a.p[1]) * t]); }
		}
		for (let i = 0; i + 1 < cuts.length; i += 2) add(cuts[i], cuts[i + 1]);
	}
	const lines = [];
	const take = (from) => {
		const line = [from];
		for (let p = from; ;) {
			const q = next.get(key(p))?.pop();
			if (!q) return line;
			const back = next.get(key(q));
			const i = back.findIndex((r) => key(r) === key(p));
			if (i >= 0) back.splice(i, 1);
			line.push(q);
			p = q;
		}
	};
	const ends = [...next].filter(([, v]) => v.length === 1).map(([k]) => k);
	for (const k of [...ends, ...next.keys()]) while (next.get(k)?.length) lines.push(take(k.split(',').map(Number)));
	return lines.filter((l) => l.length > 4).map((l) => `M${l.map((p) => p.map(Math.round).join(' ')).join('L')}`).join('');
}

const thin = [], bold = [];
for (let i = 0, level = -0.9; level < 3; level += 0.13, i++) (i % 5 === 0 ? bold : thin).push(contour(level));
let marks = '';
for (let x = 100; x < W; x += 200) for (let y = 100; y < H; y += 200) marks += `M${x - 6} ${y}h12M${x} ${y - 6}v12`;
const route = [[1040, 1000], [1120, 860], [1290, 790], [1340, 610], [1480, 520], [1450, 330], [1545, 190]];
const nodes = route.slice(1).map(([x, y]) => `M${x - 6} ${y - 6}h12v12h-12z`).join('');
const [tx, ty] = route.at(-1);

writeFileSync('src/games/gfl2/terrain.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" fill="none" stroke-linejoin="round"><path stroke="#8f8a7c" stroke-opacity=".3" d="${thin.join('')}"/><path stroke="#a8a08c" stroke-opacity=".5" stroke-width="1.6" d="${bold.join('')}"/><path stroke="#d9d4c6" stroke-opacity=".55" d="${marks}"/><g stroke="#e87a1d" stroke-width="2"><path stroke-dasharray="10 8" d="M${route.map((p) => p.join(' ')).join('L')}"/><path fill="#131517" d="${nodes}"/><path d="M${tx - 26} ${ty - 14}v-12h12M${tx + 14} ${ty - 26}h12v12M${tx + 26} ${ty + 14}v12h-12M${tx - 14} ${ty + 26}h-12v-12"/></g></svg>\n`);
