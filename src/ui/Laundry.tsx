import type { Garment, HouseId } from '../types';
import { useState } from 'preact/hooks';
import { describe } from '../engine/explain';
import { shortages, shortageText, soil, wash } from '../logic/laundry';
import { houseToday, machineDone, updateGarments, useStore } from '../store/store';
import { Empty, GarmentImg, PickGrid, Sheet, toggle } from './bits';
import { Icon } from './icons';
import { go } from './router';

export function Laundry() {
  const s = useStore(), { garments, settings } = s.data, h = houseToday(s);
  const [add, setAdd] = useState(false), [sel, setSel] = useState<string[]>([]);
  if (!garments.length) return <main class="page"><h1>Linge</h1><Empty title="Pas encore de linge"><p>Tes vêtements passeront ici tout seuls après avoir été portés.</p><button class="btn main big" onClick={() => go('ajouter')}>Ajouter un vêtement</button></Empty></main>;
  const order: HouseId[] = h === 'a' ? ['a', 'b'] : ['b', 'a'];
  const clean = garments.filter((g) => !g.dirty);
  const soon = clean.filter((g) => g.washAfter !== null && g.washAfter > 1 && g.wears === g.washAfter - 1);
  const Row = ({ g }: { g: Garment }) => (
    <li class="l-row"><button class="l-open" onClick={() => go(`vetement/${g.id}`)}><GarmentImg g={g} lazy /><span>{describe(g)}</span></button>
      <button class="btn" onClick={() => updateGarments([g.dirty ? wash(g) : soil(g)], `${describe(g)} : ${g.dirty ? 'au propre' : 'au sale'}`)}>{g.dirty ? 'Au propre' : 'Au sale'}</button></li>
  );
  return (
    <main class="page laundry">
      <header class="h-row"><h1>Linge</h1><button class="btn" onClick={() => { setSel([]); setAdd(true); }}><Icon n="ajouter" s={20} />Mettre au sale</button></header>
      {shortages(garments, h).map((x) => <p key={x.slot} class="note warn">{shortageText(x)}.</p>)}
      <div class="l-cols">
        {order.map((x) => {
          const list = garments.filter((g) => g.dirty && g.house === x);
          return (
            <section key={x} class="l-house"><header><div><h2>{settings.houseNames[x]}</h2><p>{list.length ? `${list.length} au sale` : 'Tout est propre'}</p></div>
              {list.length > 0 && <button class="btn main" onClick={() => machineDone(x)}>Machine faite</button>}</header>
              <ul>{list.map((g) => <Row key={g.id} g={g} />)}</ul></section>
          );
        })}
      </div>
      {soon.length > 0 && <section class="soon"><h2>Encore une fois, puis au sale</h2><ul class="l-list">{soon.map((g) => <Row key={g.id} g={g} />)}</ul></section>}
      {add && <Sheet title="Mettre au sale" tall onClose={() => setAdd(false)}>
        {clean.length ? order.map((x) => { const l = clean.filter((g) => g.house === x); return l.length ? <section key={x}><h3>{settings.houseNames[x]}</h3><PickGrid list={l} chosen={sel} onToggle={(id) => setSel(toggle(sel, id))} /></section> : null; }) : <p>Tout est déjà au sale.</p>}
        <button class="btn main big stick" disabled={!sel.length} onClick={() => { updateGarments(garments.filter((g) => sel.includes(g.id)).map(soil), `${sel.length} au sale`); setAdd(false); }}>Mettre au sale ({sel.length})</button></Sheet>}
    </main>
  );
}
