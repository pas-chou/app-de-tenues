/** Garde-robe, fiche d'un vêtement et ajout. */
import { useEffect, useMemo, useState } from 'preact/hooks';
import type { Garment, HouseId, Photo, Slot, TypeId } from '../types';
import { DETAILS, DETAILS_OF, DRESS_LABELS, FIT_IDS, MATERIAL_IDS, MATERIALS, FITS, PATTERN_IDS, PATTERNS, SLOTS, TYPES, WARMTH_LABELS } from '../data/catalog';
import { makeGarment } from '../data/demo';
import { colorInfo, SWATCHES } from '../engine/color';
import { describe } from '../engine/explain';
import { askList } from '../engine/moment';
import { soil, wash } from '../logic/laundry';
import type { Draft } from '../photo/process';
import { addFiles, drop, replaceDraft, setColor, useQueue } from '../photo/queue';
import { apply, askPersist, closeDemo, garment, getState, houseToday, newId, removeGarment, say, setSettings, updateGarments, useStore } from '../store/store';
import { getPhoto, putPhoto } from '../store/db';
import { Chips, cx, Empty, GarmentImg, Sheet, Top, Waiting } from './bits';
import { CutoutEditor } from './CutoutEditor';
import { drawingUrl } from './drawings';
import { GoesWith } from './Couleurs';
import { Icon } from './icons';
import { back, go } from './router';

type Filter = 'tout' | Slot;
const memo = { slot: 'tout' as Filter, house: '' as '' | HouseId };
export function Wardrobe() {
  const s = useStore(), { garments, settings } = s.data;
  const [slot, setSlot] = useState<Filter>(memo.slot), [house, setHouse] = useState(memo.house);
  memo.slot = slot; memo.house = house;
  const list = useMemo(() => garments.filter((g) => (!house || g.house === house)).sort((a, b) => b.createdAt - a.createdAt), [garments, house]);
  if (!garments.length) return (
    <main class="page"><h1>Vêtements</h1><Empty title="Rien ici pour l’instant"><p>Photographie tes vêtements à plat, ou ajoute-les sans photo. Tu peux en choisir plusieurs d’un coup.</p><button class="btn main big" onClick={() => go('ajouter')}><Icon n="ajouter" />Ajouter</button></Empty></main>
  );
  const asks = new Set(askList(garments, s.today, settings.styles).map((a) => a.id)).size;
  const groups = SLOTS.map((x) => ({ ...x, list: list.filter((g) => x.types.includes(g.type)) })).filter((x) => x.list.length && (slot === 'tout' || slot === x.id));
  return (
    <main class="page">
      <header class="h-row"><h1>Vêtements</h1><button class="btn main" onClick={() => go('ajouter')}><Icon n="ajouter" s={20} />Ajouter</button></header>
      <div class="filters">
        <div class="seg">{([['', 'Tout'], ['a', settings.houseNames.a], ['b', settings.houseNames.b]] as const).map(([id, l]) => <button key={id} aria-pressed={house === id} onClick={() => setHouse(id)}>{l}</button>)}</div>
        <Chips label="Type" value={slot} onPick={(v) => setSlot(v)} options={[{ id: 'tout' as Filter, label: 'Tous' }, ...SLOTS.filter((x) => garments.some((g) => x.types.includes(g.type))).map((x) => ({ id: x.id as Filter, label: x.label }))]} />
      </div>
      {asks > 0 && <p class="quiet"><button class="link" onClick={() => go('connaitre')}>Mieux connaître mes vêtements</button> ({asks} {asks > 1 ? 'pièces' : 'pièce'}, quelques secondes chacune)</p>}
      {groups.map((x) => (
        <section key={x.id} class={cx('rack', x.id)}><h2>{x.label} <small>{x.list.length}</small></h2>
          <div class="grid">{x.list.map((g) => (
            <button key={g.id} class={cx('tile', g.dirty && 'dirty')} onClick={() => go(`vetement/${g.id}`)}>
              <GarmentImg g={g} lazy /><span class="t-name">{describe(g)}</span>{(g.dirty || (!house && g.house !== houseToday(s))) && <span class="t-tag">{g.dirty ? 'Au sale' : settings.houseNames[g.house]}</span>}
            </button>))}</div>
        </section>
      ))}
      {!groups.length && <Empty title="Aucun vêtement ici"><p>Change de maison ou de type au-dessus.</p></Empty>}
    </main>
  );
}

export function ColorSheet({ value, onPick, onClose }: { value: string; onPick: (c: string) => void; onClose: () => void }) {
  const near = colorInfo(value).name;
  return (
    <Sheet title="Couleur principale" onClose={onClose}>
      <div class="swatches">{SWATCHES.map((c) => <button key={c.hex} class="swatch" aria-pressed={c.name === near} onClick={() => { onPick(c.hex); onClose(); }}><i style={{ background: c.hex }} /><span>{c.name.charAt(0).toUpperCase() + c.name.slice(1)}</span></button>)}</div>
      <label class="field inline"><span>Une autre couleur</span><input type="color" value={value} onChange={(e) => onPick(e.currentTarget.value)} /></label>
    </Sheet>
  );
}
export function TypeTiles({ color, value, onPick }: { color: string; value?: TypeId; onPick: (t: TypeId) => void }) {
  return <div class="types">{SLOTS.flatMap((x) => x.types).map((t) => <button key={t} class="type" aria-pressed={value === t} onClick={() => onPick(t)}><img src={drawingUrl({ type: t, color, pattern: 'uni', fit: 'normale' })} alt="" /><span>{TYPES[t].label}</span></button>)}</div>;
}
function HousePick({ value, onPick }: { value: HouseId; onPick: (h: HouseId) => void }) {
  const n = useStore().data.settings.houseNames;
  return <div class="seg" role="group" aria-label="Rangé dans">{(['a', 'b'] as HouseId[]).map((h) => <button key={h} aria-pressed={value === h} onClick={() => onPick(h)}>{n[h]}</button>)}</div>;
}

function Tip() {
  return (
    <aside class="tip">
      <img src={drawingUrl({ type: 'tshirt', color: '#2b5fb8', pattern: 'uni', fit: 'normale' })} alt="" />
      <div><h2>Pour un bon détourage</h2><ul><li>Vêtement à plat, bien étalé, manches écartées</li><li>Fond uni, d’une autre couleur que le vêtement</li><li>Lumière du jour, sans ombre dure</li><li>Vue de dessus, toujours à la même distance</li></ul></div>
    </aside>
  );
}
export function AddPage({ plain }: { plain: boolean }) {
  const s = useStore(), items = useQueue();
  const [house, setHouse] = useState<HouseId>(houseToday(s));
  const [color, setPlain] = useState('#1f2a44');
  const [sheet, setSheet] = useState(false), [fix, setFix] = useState(false);
  const item = items[0];
  useEffect(() => { setSheet(false); setFix(false); }, [item?.id]);
  if (s.demo) return <main class="page"><Top title="Ajouter" to="vetements" /><Empty title="Tu es dans l’exemple"><p>L’exemple ne garde rien. Ferme-le pour ajouter tes propres vêtements.</p><button class="btn main big" onClick={() => void closeDemo().then(() => go('ajouter', true))}>Fermer l’exemple</button></Empty></main>;

  const files = (e: Event) => { const i = e.currentTarget as HTMLInputElement; if (i.files?.length) { setSettings({ photoTipSeen: true }); addFiles(i.files); } i.value = ''; };
  const done = (g: Garment) => {
    apply({ garments: { [g.id]: g } }, `${describe(g)} : ajouté`, { label: 'Compléter', run: () => go(`vetement/${g.id}`) });
    if (getState().data.garments.length <= 1) void askPersist();
  };
  const savePhoto = async (t: TypeId, d: Draft) => {
    try {
      await putPhoto(d.photo);
      done(makeGarment({ id: newId(), type: t, color: d.color, house, photoId: d.photo.id, aspect: d.aspect, createdAt: Date.now() }));
      drop(item!.id);
      scrollTo(0, 0);
    } catch (e) { console.error(e); say('La photo n’a pas pu être enregistrée. La mémoire de l’appareil est peut-être pleine.'); }
  };
  const pickers = (
    <>
      <label class="btn main big file"><Icon n="photo" />Prendre une photo<input type="file" accept="image/*" capture="environment" onChange={files} /></label>
      <label class="btn big file"><Icon n="images" />Choisir des photos<input type="file" accept="image/*,.heic,.heif" multiple onChange={files} /></label>
    </>
  );
  if (plain) return (
    <main class="page add"><Top title="Sans photo" to="ajouter" />
      <p class="lead">Choisis la couleur, puis touche le type. Tu pourras ajouter une photo plus tard.</p>
      <button class="colorline" onClick={() => setSheet(true)}><i style={{ background: color }} /><span>{colorInfo(color).name}</span><b>Changer</b></button>
      <HousePick value={house} onPick={setHouse} />
      <h2>C’est…</h2>
      <TypeTiles color={color} onPick={(t) => { done(makeGarment({ id: newId(), type: t, color, house, createdAt: Date.now() })); }} />
      {sheet && <ColorSheet value={color} onPick={setPlain} onClose={() => setSheet(false)} />}
    </main>
  );
  if (!item) return (
    <main class="page add"><Top title="Ajouter" to="vetements" />
      <Tip /><div class="stack">{pickers}<button class="btn big" onClick={() => go('ajouter/sans-photo')}>Ajouter sans photo</button></div>
      <p class="hint">Les photos restent dans cet appareil. Le lieu de prise de vue est enlevé.</p>
    </main>
  );
  const d = item.draft;
  return (
    <main class="page add review"><Top title={items.length > 1 ? `Encore ${items.length} photos` : 'Nouveau vêtement'} to="vetements"><button class="link" onClick={() => drop(item.id)}>Ignorer</button></Top>
      {item.state === 'erreur' ? <Empty title="Photo impossible à utiliser"><p role="alert">{item.error}</p><div class="stack">{pickers}</div></Empty>
        : !d ? <div class="shot"><Waiting text="Détourage en cours" /></div>
        : (
          <div class="rev">
            <div class="shot"><img src={item.url!} alt="Vêtement détouré" /></div>
            <div class="rev-r">
              <div class="line spread"><button class="colorline" onClick={() => setSheet(true)}><i style={{ background: d.color }} /><span>{colorInfo(d.color).name}</span></button><button class="btn" onClick={() => setFix(true)}><Icon n="gomme" s={20} />Corriger</button></div>
              <HousePick value={house} onPick={setHouse} />
              <h2>Touche le type pour l’ajouter</h2>
              <TypeTiles color={d.color} onPick={(t) => void savePhoto(t, d)} />
            </div>
          </div>
        )}
      {sheet && d && <ColorSheet value={d.color} onPick={(c) => setColor(item.id, c)} onClose={() => setSheet(false)} />}
      {fix && d && <CutoutEditor photo={d.photo} onClose={() => setFix(false)} onSave={(n) => { replaceDraft(item.id, n); setFix(false); }} />}
    </main>
  );
}

function Steps({ label, value, names, onPick }: { label: string; value: number; names: string[]; onPick: (n: number) => void }) {
  return <div class="field"><span>{label} : <b>{names[value - 1]}</b></span><div class="steps" role="group" aria-label={label}>{names.map((n, i) => <button key={n} class={cx(i < value && 'full')} aria-pressed={value === i + 1} aria-label={n} onClick={() => onPick(i + 1)} />)}</div></div>;
}
export function GarmentPage({ id }: { id: string }) {
  const s = useStore();
  const g = garment(id);
  const [sheet, setSheet] = useState<'' | 'couleur' | 'type'>('');
  const [fix, setFix] = useState<Photo | null>(null);
  const items = useQueue();
  const [adding, setAdding] = useState(false);
  const ready = adding ? items.find((i) => i.state === 'pret' || i.state === 'erreur') : undefined;
  useEffect(() => {
    if (!ready || !g) return;
    setAdding(false); drop(ready.id);
    if (!ready.draft) { say(ready.error ?? 'Photo impossible à utiliser'); return; }
    void attach(ready.draft);
  }, [ready?.id]);
  if (!g) return <main class="page"><Top title="Vêtement" to="vetements" /><Empty title="Ce vêtement n’existe plus"><button class="btn" onClick={() => go('vetements', true)}>Voir les vêtements</button></Empty></main>;
  const names = s.data.settings.houseNames, t = TYPES[g.type];
  const set = (p: Partial<Garment>, text?: string) => updateGarments([{ ...g, ...p }], text);
  const attach = async (d: Draft) => {
    try { await putPhoto(d.photo); const cur = garment(id); if (cur) updateGarments([{ ...cur, photoId: d.photo.id, aspect: d.aspect, ...(cur.photoId ? {} : { color: d.color }) }], 'Photo enregistrée'); setFix(null); }
    catch (e) { console.error(e); say('La photo n’a pas pu être enregistrée. La mémoire de l’appareil est peut-être pleine.'); }
  };
  const setType = (type: TypeId) => { const n = TYPES[type]; set({ type, detail: undefined, skipped: undefined, washAfter: n.washAfter, warmth: n.warmth, dress: n.dress }); setSheet(''); };
  const oth: HouseId = g.house === 'a' ? 'b' : 'a';
  return (
    <main class="page gpage"><Top title={describe(g)} to="vetements" />
      <div class="g-cols">
        <div class="g-img"><div class="shot"><GarmentImg g={g} size="cut" /></div>
          {!s.demo && <div class="line">
            {g.photoId && <button class="btn" onClick={() => void getPhoto(g.photoId!).then((p) => (p ? setFix(p) : say('Photo introuvable')))}><Icon n="gomme" s={20} />Corriger</button>}
            <label class={cx('btn file', adding && 'busy')}><Icon n="photo" s={20} />{adding ? 'Détourage…' : g.photoId ? 'Autre photo' : 'Ajouter une photo'}<input type="file" accept="image/*,.heic,.heif" disabled={adding} onChange={(e) => { const f = e.currentTarget.files?.[0]; if (f) { setAdding(true); addFiles([f]); } e.currentTarget.value = ''; }} /></label>
          </div>}
        </div>
        <div class="g-form">
          <div class="line">
            <button class={cx('btn', g.dirty && 'main')} onClick={() => updateGarments([g.dirty ? wash(g) : soil(g)], g.dirty ? 'Remis au propre' : 'Mis au sale')}>{g.dirty ? 'Mettre au propre' : 'Mettre au sale'}</button>
            <button class="btn" onClick={() => set({ house: oth }, `Rangé dans ${names[oth]}`)}>Vers {names[oth]}</button>
            <button class="btn" onClick={() => document.getElementById('avec-quoi')?.scrollIntoView({ block: 'start' })}>Avec quoi ça va</button>
          </div>
          <p class="hint">{g.dirty ? 'Au sale' : 'Propre'}, dans {names[g.house]}. {g.wears ? `Porté ${g.wears} fois depuis le dernier lavage.` : 'Pas encore porté depuis le dernier lavage.'}</p>
          <button class="colorline" onClick={() => setSheet('type')}><img src={drawingUrl({ type: g.type, color: g.color, pattern: 'uni', fit: 'normale' })} alt="" /><span>{t.label}</span><b>Changer</b></button>
          <button class="colorline" onClick={() => setSheet('couleur')}><i style={{ background: g.color }} /><span>{colorInfo(g.color).name}</span><b>Changer</b></button>
          <label class="field"><span>Nom, si tu veux</span><input value={g.name} maxLength={40} placeholder={describe({ ...g, name: '' })} onChange={(e) => set({ name: e.currentTarget.value.trim() })} /></label>
          <div class="field"><span>Motif</span><div class="chips wrap">{PATTERN_IDS.map((p) => <button key={p} class="chip" aria-pressed={g.pattern === p} onClick={() => set({ pattern: p, patternKnown: true })}>{PATTERNS[p].label}</button>)}</div></div>
          {!['chaussures', 'chapeau', 'echarpe'].includes(t.slot) && <div class="field"><span>Coupe</span><div class="seg">{FIT_IDS.map((f) => <button key={f} aria-pressed={g.fit === f} onClick={() => set({ fit: f })}>{FITS[f]}</button>)}</div></div>}
          <div class="field"><span>Matière, si tu la connais</span><div class="chips wrap">{MATERIAL_IDS.map((m) => <button key={m} class="chip" aria-pressed={g.material === m} onClick={() => set({ material: g.material === m ? undefined : m })}>{MATERIALS[m].label}</button>)}</div></div>
          {DETAILS_OF[g.type] && <div class="field"><span>Détail</span><div class="chips wrap">{DETAILS_OF[g.type]!.map((d) => <button key={d} class="chip" aria-pressed={g.detail === d} onClick={() => set({ detail: g.detail === d ? undefined : d })}>{DETAILS[d]}</button>)}</div></div>}
          <Steps label="Chaleur" value={g.warmth} names={WARMTH_LABELS} onPick={(warmth) => set({ warmth })} />
          <Steps label="Niveau d’habillé" value={g.dress} names={DRESS_LABELS} onPick={(dress) => set({ dress })} />
          <div class="field"><span>Au sale après</span><div class="count">
            <button class="ic" aria-label="Moins" disabled={g.washAfter === 1} onClick={() => set({ washAfter: g.washAfter === null ? 10 : Math.max(1, g.washAfter - 1) })}><Icon n="moins" /></button>
            <b aria-live="polite">{g.washAfter === null ? 'Jamais tout seul' : g.washAfter === 1 ? '1 fois' : `${g.washAfter} fois`}</b>
            <button class="ic" aria-label="Plus" disabled={g.washAfter === null} onClick={() => set({ washAfter: g.washAfter! >= 10 ? null : g.washAfter! + 1 })}><Icon n="ajouter" /></button></div></div>
          <GoesWith g={g} />
          <button class="link danger" onClick={() => { removeGarment(g.id); back('vetements'); }}><Icon n="poubelle" s={20} />Supprimer ce vêtement</button>
        </div>
      </div>
      {sheet === 'couleur' && <ColorSheet value={g.color} onPick={(color) => set({ color })} onClose={() => setSheet('')} />}
      {sheet === 'type' && <Sheet title="Type de vêtement" tall onClose={() => setSheet('')}><TypeTiles color={g.color} value={g.type} onPick={setType} /></Sheet>}
      {fix && <CutoutEditor photo={fix} onClose={() => setFix(null)} onSave={attach} />}
    </main>
  );
}
