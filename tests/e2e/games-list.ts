import { GAMES } from '../../src/games';
export const GAMES_LIST: [string, number][] = Object.entries(GAMES).flatMap(([g, d]) => d.levels.map(([n]) => [g, n] as [string, number]));
