/** Choix du matin en cours : gardé tant que l'app est ouverte, remis à zéro chaque jour. */
import { useMemo } from 'preact/hooks';
import { useStore, houseToday, weatherToday, type State } from '../store/store';
import { propose, type Request, type Result } from '../engine/propose';
import type { StyleId } from '../types';

const rounds = new Map<string, number>();
export const roundOf = (day: string, style: StyleId) => rounds.get(`${day}|${style}`) ?? 0;
export const nextRound = (day: string, style: StyleId) => rounds.set(`${day}|${style}`, roundOf(day, style) + 1);

export function requestFor(s: State, style: StyleId, round = 0): Request {
  const { garments, settings, worn, votes, looks } = s.data;
  return { garments, style, house: houseToday(s), weather: weatherToday(s), settings, worn, votes, looks, date: s.today, round };
}
export function useProposals(style: StyleId | null, round: number): Result | null {
  const s = useStore();
  const { garments, settings, worn, votes, looks } = s.data;
  return useMemo(() => (style ? propose(requestFor(s, style, round)) : null), [style, round, garments, settings, worn, votes, looks, s.today]);
}
