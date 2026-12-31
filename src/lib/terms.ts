export interface Term { id: string; title: string; match: string[]; text: string }

/** Text inside these is a control, a name or code: never put a button there. */
const skip = new Set(['a', 'button', 'code', 'dt', 'h1', 'h2', 'h3', 'h4', 'script', 'style', 'summary', 'svg', 'thead']);
/** A term is marked once per block, otherwise dense pages turn into a field of dots. */
const blocks = new Set(['p', 'li', 'dd', 'td']);

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/['’]/g, "(?:'|’|&#39;|&#x27;)");
const plain = (s: string) => s.replace(/’|&#39;|&#x27;/g, "'");

/** Wrap known terms in rendered HTML with buttons that open #term-<id>. */
export function linkTerms(html: string, terms: Term[]) {
	const byText = new Map(terms.flatMap((t) => t.match.map((m) => [plain(m), t] as const)));
	// Longest first: "Glowing Embers" must win over "Embers".
	const words = [...byText.keys()].sort((a, b) => b.length - a.length).map(escape);
	const pattern = new RegExp(`(?<![\\p{L}\\p{N}&#])(?:${words.join('|')})(?![\\p{L}\\p{N}])`, 'gu');
	const used = new Set<Term>();
	let seen = new Set<Term>();
	let skipping: string | undefined;
	let depth = 0;

	const out = html.replace(/<!--[\s\S]*?-->|<(script|style)\b[\s\S]*?<\/\1>|<(\/?)([a-z][\w-]*)[^>]*>|[^<]+/gi, (token, raw, close, name) => {
		if (raw || token.startsWith('<!--')) return token;
		if (name) {
			const tag = name.toLowerCase();
			if (skipping) {
				if (tag === skipping) depth += close ? -1 : 1;
				if (depth === 0) skipping = undefined;
			} else if (!close && skip.has(tag)) {
				skipping = tag;
				depth = 1;
			} else if (!close && blocks.has(tag)) seen = new Set();
			return token;
		}
		if (skipping) return token;
		return token.replace(pattern, (word: string) => {
			const term = byText.get(plain(word))!;
			if (seen.has(term)) return word;
			seen.add(term);
			used.add(term);
			return `<button type="button" class="term" popovertarget="term-${term.id}">${word}</button>`;
		});
	});
	return { html: out, used: [...used] };
}
