/** Cuts rendered guide HTML at every h2. The caller decides what to do with a section by its number. */
export function splitSections(html: string, count: number, where: string) {
	const sections = html.split(/(?=<h2[\s>])/).filter((s) => s.trim());
	if (!sections[0]?.startsWith('<h2')) throw new Error(`${where}: text before the first "##" heading belongs to no section`);
	if (sections.length !== count) throw new Error(`${where}: expected ${count} "##" sections, found ${sections.length}`);
	return sections;
}
