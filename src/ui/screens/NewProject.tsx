/**
 * NEW PROJECT
 *
 * There used to be seven choices on this screen, with Free play (the version
 * of the game with the game removed) in the first slot and the preset the
 * game itself calls "the gentlest start" third. There are three now, and the
 * two that lead somewhere are the two things a player actually wants:
 *
 *   One special dog  — a colour, a tail, blue eyes. Chase a single animal.
 *   A breed of your own — build a line that produces it reliably.
 *   Just mess about  — free play, nothing scored.
 *
 * The five old breed-shaped starts live behind the second one.
 */

import { useMemo, useState } from 'react';
import { Button, Card, Chip, Section } from '../components';
import { DifficultyBar, DifficultyPanel, StandardFields, useStandardEditor } from '../StandardEditor';
import {
  type BreedStandard,
  HEARTHDOG,
  MOUSIE,
  assessDifficulty,
  blankStandard,
  designerCrossStandard,
  purebredStandard,
} from '../../engine/standard';
import { BREEDS, BREED_GROUPS, breedFamily } from '../../engine/breeds';
import { COLOUR_TWISTS } from '../../engine/twists';
import type { CoatKind } from '../../engine/phenotype';
import { createProject } from '../../game/project';
import { saveProject } from '../../game/storage';
import { assessEstablishment } from '../../game/analytics';

type Mode = 'choose' | 'breedMenu' | 'custom' | 'designer' | 'purebred' | 'sandbox';

export function NewProject({
  onCreated,
  onCancel,
  onLab,
}: {
  onCreated: (id: string) => void;
  onCancel: () => void;
  /** Opens the Lab, optionally as the first step of a project of that kind. */
  onLab: (goal?: 'breed' | 'oneDog') => void;
}) {
  const [mode, setMode] = useState<Mode>('choose');

  const start = async (name: string, standard: BreedStandard, founderBreeds?: string[]) => {
    const project = createProject({ name, standard, founderBreeds });
    await saveProject(project, assessEstablishment(project).standardisation);
    onCreated(project.id);
  };

  if (mode === 'custom') {
    return <CustomBuilder onBack={() => setMode('choose')} onStart={start} />;
  }
  if (mode === 'designer') {
    return <DesignerBuilder onBack={() => setMode('choose')} onStart={start} />;
  }
  if (mode === 'purebred') {
    return <PurebredBuilder onBack={() => setMode('choose')} onStart={start} />;
  }
  if (mode === 'sandbox') {
    return (
      <SandboxBuilder
        onBack={() => setMode('choose')}
        onStart={async (name, breeds) => {
          const project = createProject({ name, standard: blankStandard(name), founderBreeds: breeds, sandbox: true });
          await saveProject(project, 0);
          onCreated(project.id);
        }}
      />
    );
  }

  if (mode === 'breedMenu') {
    return (
      <div className="paper min-h-full">
        <div className="safe-top" />
        <div className="max-w-lg mx-auto px-4 pt-4 pb-24">
          <button onClick={() => setMode('choose')} className="text-[13px] text-[var(--text-soft)] mb-4">
            ‹ Back
          </button>

          <h1 className="display text-[26px] font-semibold leading-tight mb-2">A breed of your own</h1>
          <p className="text-[13px] text-[var(--text-soft)] leading-relaxed mb-5">
            Five ways in. The first is the one to pick if you have never played before — it comes with
            a goal already written and the game telling you what to do next.
          </p>

          <PresetCard
            title="Hearthdog"
            tagline="Start here"
            body="A calm, low-shedding family dog, 30–50 lb. The goal is written for you and the advice is switched on."
            bullets={['30–50 lb', 'Low shedding', 'Steady temperament']}
            onStart={() => start('Hearthdog', structuredClone(HEARTHDOG))}
          />
          <PresetCard
            title="Mousie"
            tagline="Tiny cold-weather vermin hunter"
            body="A tiny mouser that is calm indoors. More interesting: drive and calm pull against each other."
            bullets={['10–18 lb', 'Dense coat', 'Prey drive + calm']}
            onStart={() => start('Mousie', structuredClone(MOUSIE))}
          />
          <PresetCard
            title="Purebred with a twist"
            tagline="One real breed, one colour it never comes in"
            body="A Dudley Newfoundland, a merle Poodle: a real breed plus a colour it never comes in."
            bullets={[]}
            onStart={() => setMode('purebred')}
            action="Choose a breed"
          />
          <PresetCard
            title="Designer cross"
            tagline="Two real breeds, one new dog"
            body="A Great Dane in a Poodle's coat. Can you make it breed true?"
            bullets={[]}
            onStart={() => setMode('designer')}
            action="Choose breeds"
          />
          <PresetCard
            title="Write the goal yourself"
            tagline="Every characteristic, and how much it matters"
            body="The long way round: set a target for each characteristic and say how much you care about each one."
            bullets={[]}
            onStart={() => setMode('custom')}
            action="Open the goal builder"
          />
        </div>
      </div>
    );
  }

  return (
    <div className="paper min-h-full">
      <div className="safe-top" />
      <div className="max-w-lg mx-auto px-4 pt-4 pb-24">
        <button onClick={onCancel} className="text-[13px] text-[var(--text-soft)] mb-4">
          ‹ Back
        </button>

        <h1 className="display text-[26px] font-semibold leading-tight mb-5">
          What are you trying to create?
        </h1>

        <PresetCard
          title="One special dog"
          tagline="A rare colour, odd markings, blue eyes"
          body="Pick out the dog you want, feature by feature, then go and breed it. You have won the moment a single puppy turns out to be it — no population to build, no standard to maintain."
          bullets={['One animal', 'Tick what you want', 'Finished when it appears']}
          onStart={() => onLab('oneDog')}
          action="Design the dog"
        />

        <PresetCard
          title="A breed of your own"
          tagline="A whole line that produces it reliably"
          body="The long game: get your whole kennel producing the dog you described, generation after generation, without wrecking the gene pool. Comes with presets if you would rather not write a goal from scratch."
          bullets={['Hearthdog', 'Mousie', 'Designer cross', '+2 more']}
          onStart={() => setMode('breedMenu')}
          action="Choose a starting point"
        />

        <PresetCard
          title="Just mess about"
          tagline="No standard, no scores, no advice"
          body="A roomy kennel, a pair of every breed you pick, and nothing judged. Cross whatever you like and see what comes out."
          bullets={[]}
          onStart={() => setMode('sandbox')}
          action="Choose breeds"
        />

        <button
          onClick={() => onLab()}
          className="w-full text-left mt-2 px-1 py-3 text-[12.5px] text-[var(--text-soft)] leading-relaxed"
        >
          Not sure yet? Open <b>the Lab</b> to play with features and genes without starting anything ›
        </button>
      </div>
    </div>
  );
}

function PresetCard({
  title,
  tagline,
  body,
  bullets,
  onStart,
  action = 'Start this project',
}: {
  title: string;
  tagline: string;
  body: string;
  bullets: string[];
  onStart: () => void;
  action?: string;
}) {
  return (
    <Card className="mb-3">
      <div className="display text-[18px] font-semibold">{title}</div>
      <div className="text-[12px] text-rust-deep font-semibold mb-1.5">{tagline}</div>
      <p className="text-[13px] text-[var(--text-soft)] leading-relaxed mb-2">{body}</p>
      {bullets.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-3">
          {bullets.map((b) => (
            <Chip key={b}>{b}</Chip>
          ))}
        </div>
      )}
      <Button full small onClick={onStart}>
        {action}
      </Button>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Custom builder
// ---------------------------------------------------------------------------

function CustomBuilder({
  onBack,
  onStart,
}: {
  onBack: () => void;
  onStart: (name: string, standard: BreedStandard, founders?: string[]) => void;
}) {
  const { state, setState, standard } = useStandardEditor(blankStandard(''));
  const difficulty = useMemo(() => assessDifficulty(standard), [standard]);

  const finished: BreedStandard = {
    ...standard,
    vision: `A custom breed of roughly ${Math.min(state.sizeLow, state.sizeHigh)}–${Math.max(
      state.sizeLow,
      state.sizeHigh,
    )} lb.`,
  };

  /**
   * How many goals the player has actually set. The builder opens with one
   * size goal filled in as an example, so tapping straight through used to
   * create a project whose only requirement was "be a medium-sized dog" —
   * which every founder already meets. The first screen said "average puppy
   * 100" at generation one, and there was nothing left to play.
   */
  const realGoals = useMemo(() => {
    const goals = [...Object.values(standard.traitGoals), ...Object.values(standard.derivedGoals)].filter(
      (g) => g && g.priority > 0,
    ).length;
    const extras = [standard.coatGoal, standard.earGoal, standard.tailGoal, standard.colorGoal].filter(
      (g) => g && g.priority > 0,
    ).length;
    return goals + extras;
  }, [standard]);
  const tooEasy = realGoals < 2;

  return (
    <div className="paper min-h-full">
      <div className="safe-top" />

      {/* The difficulty readout follows you down the page. */}
      <div className="sticky top-0 z-10 bg-[var(--bg)]/95 backdrop-blur border-b border-[var(--line)]">
        <div className="max-w-lg mx-auto px-4 py-2 flex items-center justify-between gap-3">
          <button onClick={onBack} className="text-[13px] text-[var(--text-soft)] flex-none">
            ‹ Back
          </button>
          <DifficultyBar difficulty={difficulty} />
        </div>
      </div>

      <div className="max-w-lg mx-auto px-4 pt-4 pb-32">
        <h1 className="display text-[24px] font-semibold mb-1">Breed goal builder</h1>
        <p className="text-[13px] text-[var(--text-soft)] leading-relaxed mb-4">
          Say what you want for each characteristic and how much you care. Anything left on
          "Don't care" is ignored completely — including by the difficulty warnings above.
        </p>

        <StandardFields state={state} setState={setState} />

        <DifficultyPanel difficulty={difficulty} />

        {tooEasy && (
          <div className="card p-3 mt-4 border-rust/50">
            <p className="text-[13px] leading-relaxed">
              <b>This goal has nothing in it yet.</b> With only {realGoals === 0 ? 'no goals' : 'one goal'}{' '}
              set, your very first founders already meet it — the project would open as finished, with
              nothing to breed toward. Set at least two things you care about above.
            </p>
          </div>
        )}

        <Button
          full
          disabled={tooEasy}
          onClick={() => onStart(finished.name, finished)}
          className="mt-4"
        >
          {tooEasy ? 'Set a couple of goals first' : 'Create this project'}
        </Button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Designer cross
// ---------------------------------------------------------------------------

function DesignerBuilder({
  onBack,
  onStart,
}: {
  onBack: () => void;
  onStart: (name: string, standard: BreedStandard, founders?: string[]) => void;
}) {
  const [bodyKey, setBodyKey] = useState('greatDane');
  const [coatKey, setCoatKey] = useState('poodleStandard');
  const [name, setName] = useState('');

  const body = BREEDS.find((b) => b.key === bodyKey)!;
  const coatBreed = BREEDS.find((b) => b.key === coatKey)!;

  // What a first cross would actually weigh: the geometric mean of the parents,
  // which is how body size really behaves in dogs.
  const f1Weight = Math.sqrt(body.weight * coatBreed.weight);

  const coatKinds = useMemo<CoatKind[]>(() => {
    const a = coatBreed.alleles ?? {};
    if ((a.hairlessDom?.Hd ?? 0) > 0.2 || (a.hairlessRec?.hr ?? 0) > 0.4) return ['hairless'];
    const curly = (a.curl?.Cu ?? 0) > 0.5;
    const long = (a.coatLength?.l ?? 0.5) > 0.6;
    const furnished = (a.furnishings?.F ?? 0.15) > 0.5;
    if (curly && long) return ['curly'];
    if (curly || (furnished && long)) return ['wavyFurnished', 'curly'];
    if (furnished) return ['wire'];
    if (long) return ['silky', 'doubleThick', 'long'];
    return ['smooth'];
  }, [coatBreed]);

  const standard = useMemo(
    () =>
      designerCrossStandard(
        name.trim() || `${body.name} × ${coatBreed.name}`,
        { name: body.name, weight: body.weight },
        { name: coatBreed.name },
        coatKinds,
      ),
    [name, body, coatBreed, coatKinds],
  );

  const difficulty = useMemo(() => assessDifficulty(standard), [standard]);

  return (
    <div className="paper min-h-full">
      <div className="safe-top" />
      <div className="max-w-lg mx-auto px-4 pt-4 pb-32">
        <button onClick={onBack} className="text-[13px] text-[var(--text-faint)] mb-4">
          ‹ Back
        </button>
        <h1 className="display text-[24px] font-semibold mb-1">Designer cross</h1>
        <p className="text-[13px] text-[var(--text-soft)] mb-5 leading-relaxed">
          Pick one breed for the size and build, and another for the coat. You will start with
          founders from both, and the interesting part is generation two: first crosses look uniform,
          but their puppies scatter wildly.
        </p>

        <Section title="Body and size">
          <BreedPicker value={bodyKey} onChange={setBodyKey} />
        </Section>

        <Section title="Coat">
          <BreedPicker value={coatKey} onChange={setCoatKey} />
        </Section>

        <Section title="What you are aiming at">
          <Card>
            <div className="display text-[17px] font-semibold mb-1">
              {name.trim() || `${body.name} × ${coatBreed.name}`}
            </div>
            <p className="text-[13px] text-[var(--text-soft)] leading-relaxed mb-2">
              {standard.vision}
            </p>
            <div className="flex flex-wrap gap-1 mb-3">
              <Chip>Target {Math.round(body.weight * 0.82)}–{Math.round(body.weight * 1.18)} lb</Chip>
              <Chip tone="info">First cross would be about {f1Weight.toFixed(0)} lb</Chip>
              {coatKinds.map((k) => (
                <Chip key={k} tone="rare">
                  {k}
                </Chip>
              ))}
            </div>
            <p className="text-[12px] text-[var(--text-faint)] leading-relaxed">
              To hit the target size you will have to breed back toward the {body.name} side while
              holding on to the {coatBreed.name} coat — and the coat genes are mostly recessive, so
              they will keep disappearing and reappearing.
            </p>
          </Card>
        </Section>

        <Section title="Name">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={`${body.name} × ${coatBreed.name}`}
            className="w-full rounded-xl border border-[var(--line)] bg-[var(--card)] px-3 py-3 text-[15px]"
          />
        </Section>

        <DifficultyPanel difficulty={difficulty} />

        <Button
          full
          className="mt-4"
          onClick={() =>
            onStart(name.trim() || `${body.name} × ${coatBreed.name}`, standard, [bodyKey, coatKey])
          }
        >
          Create this project
        </Button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Purebred with a twist
// ---------------------------------------------------------------------------

/** Colours and markings a breed can be asked to carry that it normally does not. */
/** Colours and markings a purebred can be given: the shared list. */
const TWISTS = COLOUR_TWISTS.map((t) => ({ key: t.key, label: t.label, colourText: t.colourText ?? t.label.toLowerCase(), blurb: t.blurb }));

function PurebredBuilder({
  onBack,
  onStart,
}: {
  onBack: () => void;
  onStart: (name: string, standard: BreedStandard, founders?: string[]) => void;
}) {
  const [breedKey, setBreedKey] = useState('newfoundland');
  const [twist, setTwist] = useState<string | null>('dudley');
  const breed = BREEDS.find((b) => b.key === breedKey)!;
  const chosen = TWISTS.find((t) => t.key === twist) ?? null;
  const standard = useMemo(
    () => purebredStandard(breed, chosen ? { label: chosen.label, colourText: chosen.colourText } : undefined),
    [breed, chosen],
  );
  const difficulty = useMemo(() => assessDifficulty(standard), [standard]);

  return (
    <div className="paper min-h-full">
      <div className="safe-top" />
      <div className="max-w-lg mx-auto px-4 pt-4 pb-32">
        <button onClick={onBack} className="text-[13px] text-[var(--text-faint)] mb-4">
          ‹ Back
        </button>
        <h1 className="display text-[24px] font-semibold mb-1">Purebred with a twist</h1>
        <p className="text-[13px] text-[var(--text-soft)] leading-relaxed mb-5">
          The standard is built from the breed itself. The twist is scored on top, so the dogs that
          count are the ones that look like the breed <em>and</em> wear the new colour.
        </p>

        <Section title="The breed">
          <BreedPicker value={breedKey} onChange={setBreedKey} />
        </Section>

        <Section title="The twist" subtitle="Pick one, or none for a plain purebred project.">
          <div className="flex flex-wrap gap-1.5 mb-2">
            {TWISTS.map((t) => (
              <button
                key={t.key}
                onClick={() => setTwist(twist === t.key ? null : t.key)}
                className={`rounded-full border px-3 py-1.5 text-[12px] font-semibold ${
                  twist === t.key
                    ? 'bg-[var(--brand)] text-white border-transparent'
                    : 'bg-[var(--card)] border-[var(--line)] text-[var(--text-soft)]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          {chosen && (
            <Card>
              <div className="text-[13px] font-semibold mb-1">{chosen.label} {breed.name}</div>
              <p className="text-[12.5px] text-[var(--text-soft)] leading-relaxed">{chosen.blurb}</p>
              <p className="text-[12.5px] leading-relaxed mt-2">
                <span className="font-semibold">How to get it: </span>
                your founders are ordinary {breed.name}s. Open <em>Find an outside dog</em> on the Breed
                tab, choose {breed.name}, and tick the gene under <em>Must carry a hidden gene</em> to
                find a carrier. Breed carrier to carrier and the colour appears in the grandchildren.
              </p>
            </Card>
          )}
        </Section>

        <DifficultyPanel difficulty={difficulty} />

        <Button full onClick={() => onStart(standard.name, standard, [breedKey])} className="mt-4">
          Start with {breed.name} founders
        </Button>
      </div>
    </div>
  );
}

/** Free play: pick as many breeds as you like. */
function SandboxBuilder({ onBack, onStart }: { onBack: () => void; onStart: (name: string, breeds: string[]) => void }) {
  const [breeds, setBreeds] = useState<string[]>(['labrador', 'poodleStandard']);
  const [picking, setPicking] = useState('borderCollie');
  const [name, setName] = useState('Free play');
  const add = () => {
    if (!breeds.includes(picking)) setBreeds([...breeds, picking]);
  };
  return (
    <div className="paper min-h-full">
      <div className="safe-top" />
      <div className="max-w-lg mx-auto px-4 pt-4 pb-32">
        <button onClick={onBack} className="text-[13px] text-[var(--text-faint)] mb-4">
          ‹ Back
        </button>
        <h1 className="display text-[24px] font-semibold mb-1">Free play</h1>
        <p className="text-[13px] text-[var(--text-soft)] leading-relaxed mb-5">
          You get a male and a female of every breed you pick. No standard, no scores — just dogs,
          and whatever you can make from them. You can always bring more breeds in later from the
          outside-dog search.
        </p>

        <Section title="Kennel name">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-xl border border-[var(--line)] bg-[var(--card)] px-3 py-2.5 text-[14px]"
          />
        </Section>

        <Section title={`Your breeds (${breeds.length})`} subtitle="Tap one to remove it.">
          <div className="flex flex-wrap gap-1.5 mb-3">
            {breeds.map((k) => (
              <button
                key={k}
                onClick={() => setBreeds(breeds.filter((b) => b !== k))}
                className="rounded-full border px-3 py-1.5 text-[12px] font-semibold bg-[var(--brand)] text-white border-transparent"
              >
                {BREEDS.find((b) => b.key === k)?.name ?? k} ×
              </button>
            ))}
            {breeds.length === 0 && <span className="text-[12.5px] text-[var(--text-faint)]">Nobody yet. Add a breed below.</span>}
          </div>
          <BreedPicker value={picking} onChange={setPicking} />
          <Button full tone="secondary" className="mt-2" onClick={add} disabled={breeds.includes(picking)}>
            {breeds.includes(picking) ? 'Already in' : `+ Add ${BREEDS.find((b) => b.key === picking)?.name ?? ''}`}
          </Button>
        </Section>

        <Button full onClick={() => onStart(name.trim() || 'Free play', breeds)} disabled={breeds.length === 0}>
          Start with {breeds.length * 2} dogs
        </Button>
      </div>
    </div>
  );
}

export function BreedPicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (key: string) => void;
}) {
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState<string>('All');

  const filtered = BREEDS.filter((b) => {
    if (group !== 'All' && breedFamily(b) !== group) return false;
    if (!query.trim()) return true;
    return b.name.toLowerCase().includes(query.trim().toLowerCase());
  }).sort((a, b) => a.name.localeCompare(b.name));

  const selected = BREEDS.find((b) => b.key === value);

  return (
    <>
      {selected && (
        <Card className="mb-2 border-[var(--brand)]">
          <div className="display text-[15px] font-semibold">{selected.name}</div>
          <div className="text-[12px] text-[var(--text-faint)] mb-1">
            {selected.group} · about {selected.weight} lb
          </div>
          <p className="text-[12.5px] text-[var(--text-soft)] leading-relaxed">{selected.blurb}</p>
        </Card>
      )}

      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search breeds…"
        className="w-full rounded-xl border border-[var(--line)] bg-[var(--card)] px-3 py-2.5 text-[14px] mb-2"
      />

      <div className="scroll-x flex gap-1.5 mb-2 pb-1">
        {['All', ...BREED_GROUPS].map((g) => (
          <button
            key={g}
            onClick={() => setGroup(g)}
            className={`flex-none rounded-full border px-3 py-1.5 text-[11.5px] font-medium whitespace-nowrap ${
              group === g
                ? 'bg-[var(--brand)] text-white border-transparent'
                : 'bg-[var(--bg-2)] border-[var(--line)] text-[var(--text-soft)]'
            }`}
          >
            {g}
          </button>
        ))}
      </div>

      <div className="max-h-64 overflow-y-auto card p-1">
        {filtered.map((b) => (
          <button
            key={b.key}
            onClick={() => onChange(b.key)}
            className={`w-full text-left px-2.5 py-2 rounded-lg text-[13px] flex justify-between items-center gap-2 ${
              b.key === value ? 'bg-[var(--brand)] text-white' : 'active:bg-[var(--bg-2)]'
            }`}
          >
            <span className="truncate">{b.name}</span>
            <span className={`text-[11px] tabular-nums ${b.key === value ? 'text-white/70' : 'text-[var(--text-faint)]'}`}>
              {b.weight} lb
            </span>
          </button>
        ))}
        {filtered.length === 0 && (
          <div className="px-3 py-4 text-[13px] text-[var(--text-faint)]">No breeds match that.</div>
        )}
      </div>
    </>
  );
}
