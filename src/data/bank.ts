import type { Question } from './types';
import { genQuestion, isGen } from '../engine/generate';

/** questions/ に置いた JSON をすべて読み込む。ファイルを足すだけで問題が増える。 */
const files = import.meta.glob<{ default: Question[] }>('./questions/*.json', { eager: true });
export const BANK: Question[] = Object.keys(files).sort().flatMap((k) => files[k].default);
const BY = new Map(BANK.map((q) => [q.id, q]));
export const getQ = (id: string): Question | null => BY.get(id) ?? (isGen(id) ? genQuestion(id) : null);
