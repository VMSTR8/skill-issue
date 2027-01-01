// Opens every built page in Chrome at common screen sizes and reports layout defects.
// Usage: npm run build && npm run check:layout [folder for screenshots]
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';

const sizes = [[320, 640], [390, 844], [844, 390], [768, 1024], [1024, 768], [1366, 768], [1920, 1080], [2560, 1440], [3440, 1440]];
const shots = process.argv[2];
const chromePath = [
	process.env.CHROME_PATH,
	'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
	'/usr/bin/google-chrome',
	'/usr/bin/chromium',
].find((p) => p && existsSync(p));
if (!chromePath) throw new Error('Chrome not found, set CHROME_PATH');
if (!existsSync('dist/index.html')) throw new Error('Run "npm run build" first');

const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const base = `/${(process.env.BASE_PATH ?? '/').replace(/^\/|\/$/g, '')}/`.replace('//', '/');
const server = createServer((req, res) => {
	const path = decodeURIComponent(new URL(req.url, 'http://local').pathname).slice(base.length);
	const file = join('dist', path, path === '' || path.endsWith('/') ? 'index.html' : '');
	if (!existsSync(file)) return res.writeHead(404).end();
	res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const origin = `http://127.0.0.1:${server.address().port}${base}`;

/** Runs in the page. */
function probe(narrow) {
	const box = (e) => e.getBoundingClientRect();
	const shown = (e) => e.checkVisibility() && box(e).width > 0;
	const label = (e) => `<${e.localName}> "${(e.textContent || e.className || '').trim().slice(0, 30)}"`;
	const out = [];
	const all = [...document.body.querySelectorAll('*')].filter(shown);
	const extra = document.documentElement.scrollWidth - innerWidth;
	if (extra > 0) out.push(`page scrolls sideways by ${extra}px`);
	// A picture may be cropped by its frame on purpose, text may only scroll.
	const scrolls = (e) => { for (let p = e; p !== document.body; p = p.parentElement) if (['auto', 'scroll', ...(e.localName === 'img' ? ['hidden', 'clip'] : [])].includes(getComputedStyle(p).overflowX)) return true; return false; };
	const wide = all.find((e) => box(e).right > innerWidth + 1 && !scrolls(e));
	if (wide) out.push(`past the right edge: ${label(wide)}`);
	const clipped = all.find((e) => e.children.length === 0 && e.localName !== 'code' && getComputedStyle(e).display !== 'inline' && e.scrollWidth > e.clientWidth + 1 && e.clientWidth);
	if (clipped) out.push(`text wider than its box: ${label(clipped)}`);
	const small = all.find((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) && parseFloat(getComputedStyle(e).fontSize) < 13);
	if (small) out.push(`text under 13px: ${label(small)} ${getComputedStyle(small).fontSize}`);
	if (narrow) {
		const tight = all.find((e) => e.matches('header a, footer a, nav a, summary, button:not(.term)') && box(e).height < 43.5);
		if (tight) out.push(`touch target under 44px: ${label(tight)} ${Math.round(box(tight).height)}px`);
	}
	return out;
}

const profile = mkdtempSync(join(tmpdir(), 'layout-'));
const chrome = spawn(chromePath, ['--headless=new', '--hide-scrollbars', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
let failed = 0;
let checked = 0;
try {
	const port = await new Promise((resolve, reject) => {
		let log = '';
		chrome.stderr.on('data', (d) => { log += d; const m = log.match(/ws:\/\/[^:]+:(\d+)/); if (m) resolve(m[1]); });
		chrome.on('exit', () => reject(new Error('Chrome did not start')));
	});
	const run = async (page) => {
		const target = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json();
		const ws = new WebSocket(target.webSocketDebuggerUrl);
		await new Promise((r) => (ws.onopen = r));
		const waiting = new Map();
		let id = 0;
		let loaded = () => {};
		ws.onmessage = ({ data }) => {
			const m = JSON.parse(data);
			if (m.method === 'Page.loadEventFired') loaded();
			waiting.get(m.id)?.(m.result);
		};
		const send = (method, params = {}) => new Promise((r) => { waiting.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
		await send('Page.enable');
		for (const [width, height] of sizes) {
			await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 900 });
			const load = new Promise((r) => (loaded = r));
			await send('Page.navigate', { url: origin + page });
			await load;
			const { result } = await send('Runtime.evaluate', { expression: `document.fonts.ready.then(() => (${probe})(${width <= 1024}))`, awaitPromise: true, returnByValue: true });
			checked++;
			if (!Array.isArray(result.value)) throw new Error(`Probe failed on ${page}`);
			for (const problem of result.value) { failed++; console.error(`/${page} ${width}x${height}: ${problem}`); }
			if (shots) {
				const { data } = await send('Page.captureScreenshot');
				writeFileSync(join(shots, `${page.replaceAll('/', '_') || 'home'}${width}.png`), Buffer.from(data, 'base64'));
			}
		}
		ws.close();
	};
	if (shots) mkdirSync(shots, { recursive: true });
	const pages = readdirSync('dist', { recursive: true }).map(String).filter((f) => f.endsWith('index.html')).map((f) => f.slice(0, -'index.html'.length));
	const queue = [...pages];
	await Promise.all(Array.from({ length: 3 }, async () => { while (queue.length) await run(queue.shift()); }));
	console.log(`${pages.length} pages x ${sizes.length} sizes = ${checked} views, ${failed} problems`);
} finally {
	const gone = new Promise((r) => chrome.once('exit', r));
	chrome.kill();
	await gone;
	server.close();
	rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
}
process.exit(failed ? 1 : 0);
