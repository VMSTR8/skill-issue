export interface Term { id: string; title: string; match: string[]; text: string; note?: string; href?: string; link?: string }

/** Text inside these is a control, a name or code: never put a button there. */
const skip = new Set(['a', 'button', 'code', 'dt', 'h1', 'h2', 'h3', 'h4', 'script', 'style', 'summary', 'svg', 'thead']);
/**
 * A term is marked once per section (h2), otherwise dense pages turn into a field of dots.
 * Inside an element with data-terms every one is marked: skills in the rotation, the "untested" badge.
 */
const always = /\sdata-terms[\s=>]/;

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
	let local: { tag: string; depth: number; outer: Set<Term> } | undefined;
	let skipping: string | undefined;
	let depth = 0;

	const out = html.replace(/<!--[\s\S]*?-->|<(script|style)\b[\s\S]*?<\/\1>|<(\/?)([a-z][\w-]*)[^>]*>|[^<]+/gi, (token, raw, close, name) => {
		if (raw || token.startsWith('<!--')) return token;
		if (name) {
			const tag = name.toLowerCase();
			if (!close && tag === 'h2') seen = new Set();
			if (local && tag === local.tag) {
				local.depth += close ? -1 : 1;
				if (local.depth === 0) {
					seen = local.outer;
					local = undefined;
				}
			} else if (!local && !close && always.test(token)) {
				local = { tag, depth: 1, outer: seen };
				seen = new Set();
			}
			if (skipping) {
				if (tag === skipping) depth += close ? -1 : 1;
				if (depth === 0) skipping = undefined;
			} else if (!close && skip.has(tag)) {
				skipping = tag;
				depth = 1;
			}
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
