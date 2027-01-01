// Verifies that every auto-battle code shown on a team page casts the same skills as the team's rotation table.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const root = 'src/content';
const read = (path) => JSON.parse(readFileSync(join(root, path), 'utf8'));
// Skill slot by the kind of icon the client gives it. Dolls with extra skills set `slot` in their JSON.
const usual = { '0401': 2, '0101': 3, '0501': 4, '0701': 5 };
const slotOf = (skill) => skill.slot ?? usual[skill.icon.slice(-4)];
const slotsIn = (code) => {
	const bytes = Buffer.from(code.slice(4), 'base64');
	return Array.from({ length: (bytes.length - 7) >> 1 }, (_, i) => Math.floor(bytes.readUInt16LE(6 + i * 2) / 1000));
};

const problems = [];
let checked = 0;
for (const file of readdirSync(join(root, 'teams'), { recursive: true }).map(String).filter((f) => f.endsWith('.json'))) {
	const team = read(join('teams', file));
	for (const { doll: id, investment } of team.members) {
		const doll = read(`dolls/${id}.json`);
		const codes = doll.presets.filter((p) => `V${p.level}` === investment);
		if (!codes.length) console.warn(`${file}: no code for ${doll.name} ${investment}`);
		const cast = team.rotations[0].turns.flatMap((turn) => turn[id] ?? []);
		const want = cast.map((skillId) => slotOf(doll.skills.find((s) => s.id === skillId))).join();
		for (const { code } of codes) {
			checked++;
			if (slotsIn(code).join() !== want) problems.push(`${file}: ${doll.name} ${investment}\n    table ${want}\n    code  ${slotsIn(code)}`);
		}
	}
}
console.log(`${checked} preset codes, ${problems.length} differ from the rotation`);
if (problems.length) {
	console.error(problems.map((p) => `  ${p}`).join('\n'));
	process.exit(1);
}
