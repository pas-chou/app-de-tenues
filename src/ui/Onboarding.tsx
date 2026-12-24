import { useEffect, useRef } from 'preact/hooks';
import { houseToday, openDemo, setSettings, askPersist, useStore } from '../store/store';
import { CityEditor, HousesEditor, NeverEditor, StylesEditor } from './editors';
import { Icon } from './icons';
import { go } from './router';

export function Onboarding() {
  const { data: { settings: s } } = useStore();
  const step = Math.min(s.onboardingStep, 4);
  const head = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);
  useEffect(() => { if (first.current) { first.current = false; return; } scrollTo(0, 0); head.current?.focus(); }, [step]);
  const to = (n: number) => setSettings({ onboardingStep: n });
  const finish = (path: string) => { setSettings({ onboarded: true, currentHouse: houseToday() }); void askPersist(); go(path, true); };
  const demo = () => { openDemo(); go('matin', true); };
  const pages = [
    { t: 'Quels styles te ressemblent ?', d: 'Prends-en 2 ou 3. Un seul suffit pour commencer.', c: <StylesEditor />, skip: false },
    { t: 'Ce que tu ne veux jamais porter', d: 'Touche ce que l’app ne doit jamais proposer.', c: <NeverEditor />, skip: true },
    { t: 'Tes deux maisons', d: 'L’app ne propose que les vêtements de la maison du jour.', c: <HousesEditor />, skip: true },
    { t: 'Ta ville, pour la météo', d: 'Pour adapter la tenue au froid, à la pluie et au vent.', c: <CityEditor />, skip: true },
    { t: 'Tes premiers vêtements', d: 'Un haut, un bas et des chaussures suffisent pour une première tenue.', c: (
      <div class="starts">
        <button class="btn main big" onClick={() => finish('ajouter')}><Icon n="photo" />Ajouter mes vêtements</button>
        <button class="btn big" onClick={demo}>Voir un exemple rempli</button>
        <p class="hint">L’exemple sert à essayer. Rien n’y est enregistré.</p>
        <button class="link" onClick={() => finish('matin')}>Plus tard</button>
        <p class="note">Tout reste dans cet appareil. Ton téléphone et ton PC ne sont pas synchronisés, et effacer l’app efface tout. Tu pourras faire une sauvegarde dans les réglages.</p>
      </div>), skip: false },
  ];
  const p = pages[step]!;
  const ok = step > 0 || s.styles.length > 0;
  return (
    <main class="onb">
      <header class="onb-top">
        {step > 0 ? <button class="ic" onClick={() => to(step - 1)} aria-label="Étape précédente"><Icon n="retour" /></button> : <span class="ic" />}
        <div class="bar" role="progressbar" aria-valuemin={1} aria-valuemax={5} aria-valuenow={step + 1} aria-label={`Étape ${step + 1} sur 5`}><i style={{ width: `${(step + 1) * 20}%` }} /></div>
        <span class="onb-n">{step + 1}/5</span>
      </header>
      <h1 ref={head} tabIndex={-1}>{p.t}</h1>
      <p class="lead">{p.d}</p>
      <div class="onb-c">{p.c}</div>
      {step < 4 && (
        <footer class="dock">
          <button class="btn main big" disabled={!ok} onClick={() => to(step + 1)}>{ok ? 'Continuer' : 'Choisis au moins un style'}</button>
          {p.skip && <button class="link" onClick={() => to(step + 1)}>Passer</button>}
        </footer>
      )}
    </main>
  );
}
