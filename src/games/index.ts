/**
 * Registry of games. Each one gets its pages from content/<collection>/<id>/
 * and its look from games/<id>/theme.css.
 */
export const games = [
	{ id: 'gfl2', name: "Girls' Frontline 2", owner: 'Sunborn Network Technology' },
];

export function getGame(id: string) {
	const game = games.find((g) => g.id === id);
	if (!game) throw new Error(`Unknown game: ${id}`);
	return game;
}
