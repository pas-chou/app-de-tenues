import { useLayoutEffect, useRef, useState } from 'preact/hooks';

/** Suit une valeur extérieure. Relit la valeur à l'abonnement : un changement arrivé juste avant n'est jamais perdu. */
export function useWatch<T>(subs: Set<() => void>, read: () => T): T {
  const [, tick] = useState(0);
  const seen = useRef<T | undefined>(undefined);
  const value = read();
  seen.current = value;
  useLayoutEffect(() => {
    const f = () => { if (read() !== seen.current) tick((n) => n + 1); };
    subs.add(f); f();
    return () => { subs.delete(f); };
  }, []);
  return value;
}
