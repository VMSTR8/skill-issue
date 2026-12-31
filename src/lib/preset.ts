/**
 * Fire Control Preset codes ("APC:" + base64).
 *
 * Known: byte 0 is 1 in every sample; bytes 1-2 (little endian) are gameId * 10 + V-level.
 * Bytes 6+ are little endian u16 values, one per skill use, ending with a zero byte. The first
 * decimal digit is the skill slot: 2 ultimate, 3 basic, 4 and 5 the two active skills. This
 * matches the known 7-turn rotations of Loreley and Vector; for Lewis only the ultimate turns are
 * confirmed. V0 samples use only x110.
 * Unknown: the u16 at bytes 3-4, the flag at byte 5 and the other digits of a skill value.
 * Generated codes carry `untested: true` until they have been loaded in the game.
 */
export function readPreset(code: string) {
	const [prefix, body] = code.split(':');
	if (prefix !== 'APC' || !body) throw new Error(`Not a preset code: ${code}`);
	const bytes = Uint8Array.from(atob(body), (c) => c.charCodeAt(0));
	const unit = bytes[1] | (bytes[2] << 8);
	return { version: bytes[0], gameId: Math.floor(unit / 10), level: unit % 10 };
}
