/**
 * Fire Control Preset codes ("APC:" + base64). What is known from published and exported codes:
 *
 * byte 0     1 in published codes, 2 in a newer export; maybe the format version
 * bytes 1-2  u16 LE, gameId * 10 + V-level
 * bytes 3-4  u16 LE, differs by doll and sometimes by code; unknown
 * byte 5     flag, 12, 13, 32 and 33 seen; unknown
 * bytes 6+   u16 LE values, one per listed skill, then a zero byte
 *
 * The first decimal digit of a value is the skill slot. Usually 2 is the ultimate, 3 the basic
 * attack, 4 and 5 the active skills, but dolls with extra skills number them differently, and slot 0
 * is written as a three-digit value. Check the slots of every doll in the game's plan editor.
 * The other three digits are probably type, priority targets and "only use once".
 * Generated codes carry `untested: true` until they have been loaded in the game.
 */
export function readPreset(code: string) {
	const [prefix, body] = code.split(':');
	if (prefix !== 'APC' || !body) throw new Error(`Not a preset code: ${code}`);
	const bytes = Uint8Array.from(atob(body), (c) => c.charCodeAt(0));
	const unit = bytes[1] | (bytes[2] << 8);
	return { version: bytes[0], gameId: Math.floor(unit / 10), level: unit % 10 };
}
