/**
 * THE BREED STANDARD
 *
 * A breed standard is the player's written definition of the dog they are
 * trying to create. Everything in the game is scored against it, and nothing
 * is scored against anything else — there is deliberately no universal "good
 * dog". The same animal can be a 91 for one project and a 42 for another.
 *
 * A standard is built from goals. Each goal says what the player wants for one
 * characteristic and how much they care. Anything set to "Don't care" is
 * completely ignored, including by the difficulty warnings.
 */

import {
  type PolyTrait,
  TRAITS,
  poundsToSize,
  sizeToPounds,
  calmnessFrom,
} from './traits';
import type { Dog } from './dog';
import {
  type CoatKind,
  type CoatProfile,
  type EarType,
  type TailType,
  EAR_LABEL,
  TAIL_LABEL,
  resolveCoat,
  resolveColor,
  resolveEars,
  resolveTail,
  geneticHealthFlags,
} from './phenotype';
import { copies } from './loci';

export type Priority = 0 | 1 | 2 | 3 | 4;

export const PRIORITY_LABEL: Record<Priority, string> = {
  0: "Don't care",
  1: 'Nice to have',
  2: 'Moderate',
  3: 'High',
  4: 'Very high',
};

/** How much each priority level counts when the scores are averaged. */
export const PRIORITY_WEIGHT: Record<Priority, number> = { 0: 0, 1: 1, 2: 2, 3: 4, 4: 7 };

export type GoalMode = 'range' | 'higher' | 'lower';

/**
 * The numeric part of a wish about a measurement: what you would prefer and
 * what you would still accept. In pounds for size, on the 1-100 scale for
 * everything else.
 */
export interface Range {
  mode: GoalMode;
  preferredLow?: number;
  preferredHigh?: number;
  acceptableLow?: number;
  acceptableHigh?: number;
}

/** Characteristics worked out from the coat rather than inherited directly. */
export type DerivedKey =
  | 'shedding'
  | 'grooming'
  | 'coldTolerance'
  | 'heatTolerance'
  | 'waterResistance';

export const DERIVED_LABEL: Record<DerivedKey, string> = {
  shedding: 'Shedding',
  grooming: 'Grooming burden',
  coldTolerance: 'Cold tolerance',
  heatTolerance: 'Heat tolerance',
  waterResistance: 'Water resistance',
};

/**
 * ONE SHAPE FOR EVERY WISH
 *
 * A standard used to hold its goals in seven different shapes: a map of trait
 * goals, a map of coat-derived goals, and five one-off fields for coat, ears,
 * tail, colour and named genes. Every piece of code that wanted to walk "all
 * the goals" therefore had to know about all seven, and each one quietly
 * grew its own rules. That is how ear and tail goals came to be scored but
 * never counted toward meeting the standard, and how ticking "Blue eyes" in
 * the Lab came to add nothing at all: there was simply nowhere to put it.
 *
 * Now there is one list. Each entry says what kind of wish it is, and the
 * table of kinds below says how to score it, how to describe it, and when
 * missing it means the dog does not meet the standard. Adding a new kind of
 * wish is adding one entry to that table; everything that walks goals picks
 * it up for free.
 */
export type Goal =
  | ({ kind: 'trait'; trait: PolyTrait; priority: Priority } & Range)
  | ({ kind: 'derived'; derived: DerivedKey; priority: Priority } & Range)
  | { kind: 'coat'; kinds: CoatKind[]; priority: Priority }
  | { kind: 'ears'; types: EarType[]; priority: Priority }
  | { kind: 'tail'; types: TailType[]; priority: Priority }
  /** Free text, matched against the dog's colour and eye colour. */
  | { kind: 'colour'; text: string; priority: Priority }
  /**
   * One named gene. Blue eyes, ticking, short legs: each is a single gene
   * that either shows or does not, and none of them is a measurement or a
   * look worked out from several genes. `needed` is how many copies it takes
   * to show — 1 for a dominant like blue eyes, 2 for a recessive.
   */
  | { kind: 'gene'; locus: string; allele: string; label: string; needed: 1 | 2; priority: Priority };

export type GoalKind = Goal['kind'];

/** Narrowed aliases, for code that only deals in one kind. */
export type TraitGoal = Extract<Goal, { kind: 'trait' }>;
export type DerivedGoal = Extract<Goal, { kind: 'derived' }>;
export type CoatGoal = Extract<Goal, { kind: 'coat' }>;
export type EarGoal = Extract<Goal, { kind: 'ears' }>;
export type TailGoal = Extract<Goal, { kind: 'tail' }>;
export type ColourGoal = Extract<Goal, { kind: 'colour' }>;
export type GeneGoal = Extract<Goal, { kind: 'gene' }>;

/**
 * A stable name for one goal, used as the key of its row on a dog's card and
 * to match the same goal between two dogs. Two goals of the same kind about
 * the same thing share an id, and a standard never holds two of those.
 */
export function goalId(goal: Goal): string {
  switch (goal.kind) {
    case 'trait':
      return goal.trait;
    case 'derived':
      return goal.derived;
    case 'coat':
      return 'coatKind';
    case 'ears':
      return 'ears';
    case 'tail':
      return 'tail';
    case 'colour':
      return 'color';
    case 'gene':
      return `gene:${goal.locus}:${goal.allele}`;
  }
}

export interface BreedStandard {
  name: string;
  /** One or two sentences describing the dog, shown at the top of the project. */
  vision: string;
  /** Everything the player asked for, in one list. */
  goals: Goal[];
  /** How harshly inherited disease is punished. */
  healthPriority: Priority;
}

// ---------------------------------------------------------------------------
// Opening a standard written before the goals became one list
// ---------------------------------------------------------------------------

/** The shape standards were stored in before. Only the reader knows about it. */
interface LegacyStandard {
  goals?: Goal[];
  traitGoals?: Partial<Record<PolyTrait, Range & { priority: Priority }>>;
  derivedGoals?: Partial<Record<DerivedKey, Range & { priority: Priority }>>;
  coatGoal?: { kinds: CoatKind[]; priority: Priority };
  earGoal?: { types: EarType[]; priority: Priority };
  tailGoal?: { types: TailType[]; priority: Priority };
  colorGoal?: { text: string; priority: Priority };
  geneGoals?: { locus: string; allele: string; label: string; needed: 1 | 2; priority: Priority }[];
}

/**
 * Turn a standard saved in the old seven-field shape into the one list.
 * Called for every project as it loads, and it is safe to call on a standard
 * that has already been converted.
 *
 * The order matters only for how the goals are listed back to the player, so
 * it follows the order the old fields were declared in: measurements, then
 * coat-derived, then coat, ears, tail, colour, genes.
 */
export function migrateStandard<T extends { goals?: Goal[] }>(standard: T): T {
  const old = standard as T & LegacyStandard;
  if (Array.isArray(old.goals)) return standard;

  const goals: Goal[] = [];
  for (const [trait, band] of Object.entries(old.traitGoals ?? {})) {
    if (band) goals.push({ kind: 'trait', trait: trait as PolyTrait, ...band });
  }
  for (const [derived, band] of Object.entries(old.derivedGoals ?? {})) {
    if (band) goals.push({ kind: 'derived', derived: derived as DerivedKey, ...band });
  }
  if (old.coatGoal) goals.push({ kind: 'coat', ...old.coatGoal });
  if (old.earGoal) goals.push({ kind: 'ears', ...old.earGoal });
  if (old.tailGoal) goals.push({ kind: 'tail', ...old.tailGoal });
  if (old.colorGoal) goals.push({ kind: 'colour', ...old.colorGoal });
  for (const gene of old.geneGoals ?? []) goals.push({ kind: 'gene', ...gene });

  standard.goals = goals;
  delete old.traitGoals;
  delete old.derivedGoals;
  delete old.coatGoal;
  delete old.earGoal;
  delete old.tailGoal;
  delete old.colorGoal;
  delete old.geneGoals;
  return standard;
}

// ---------------------------------------------------------------------------
// Reading and changing the list
// ---------------------------------------------------------------------------

/** Every goal the player actually cares about (priority above "Don't care"). */
export function activeGoals(standard: BreedStandard): Goal[] {
  return (standard.goals ?? []).filter((g) => g.priority > 0);
}

export function findGoal(standard: BreedStandard, id: string): Goal | undefined {
  return (standard.goals ?? []).find((g) => goalId(g) === id);
}

export function traitGoal(standard: BreedStandard, trait: PolyTrait): TraitGoal | undefined {
  return (standard.goals ?? []).find((g): g is TraitGoal => g.kind === 'trait' && g.trait === trait);
}

export function derivedGoal(standard: BreedStandard, key: DerivedKey): DerivedGoal | undefined {
  return (standard.goals ?? []).find((g): g is DerivedGoal => g.kind === 'derived' && g.derived === key);
}

export function coatGoal(standard: BreedStandard): CoatGoal | undefined {
  return (standard.goals ?? []).find((g): g is CoatGoal => g.kind === 'coat');
}

export function earGoal(standard: BreedStandard): EarGoal | undefined {
  return (standard.goals ?? []).find((g): g is EarGoal => g.kind === 'ears');
}

export function tailGoal(standard: BreedStandard): TailGoal | undefined {
  return (standard.goals ?? []).find((g): g is TailGoal => g.kind === 'tail');
}

export function colourGoal(standard: BreedStandard): ColourGoal | undefined {
  return (standard.goals ?? []).find((g): g is ColourGoal => g.kind === 'colour');
}

export function geneGoals(standard: BreedStandard): GeneGoal[] {
  return (standard.goals ?? []).filter((g): g is GeneGoal => g.kind === 'gene');
}

export function traitGoals(standard: BreedStandard): TraitGoal[] {
  return (standard.goals ?? []).filter((g): g is TraitGoal => g.kind === 'trait');
}

export function derivedGoals(standard: BreedStandard): DerivedGoal[] {
  return (standard.goals ?? []).filter((g): g is DerivedGoal => g.kind === 'derived');
}

/** Add a goal, or replace the one already covering the same thing. In place. */
export function setGoal(standard: BreedStandard, goal: Goal): void {
  standard.goals ??= [];
  const id = goalId(goal);
  const at = standard.goals.findIndex((g) => goalId(g) === id);
  if (at >= 0) standard.goals[at] = goal;
  else standard.goals.push(goal);
}

/** Take a goal out entirely, so nothing walks it and nothing scores it. */
export function removeGoal(standard: BreedStandard, id: string): void {
  standard.goals = (standard.goals ?? []).filter((g) => goalId(g) !== id);
}

// ---------------------------------------------------------------------------
// Scoring one dog against one standard
// ---------------------------------------------------------------------------

/** Score a single value against a goal, from 0 (miss) to 1 (perfect). */
function scoreGoal(value: number, goal: Range & { priority: Priority }): number {
  if (goal.priority === 0) return 1;

  if (goal.mode === 'higher') {
    return Math.max(0, Math.min(1, value / 100));
  }
  if (goal.mode === 'lower') {
    return Math.max(0, Math.min(1, (100 - value) / 100));
  }

  const pLow = goal.preferredLow ?? -Infinity;
  const pHigh = goal.preferredHigh ?? Infinity;
  if (value >= pLow && value <= pHigh) return 1;

  const aLow = goal.acceptableLow ?? pLow;
  const aHigh = goal.acceptableHigh ?? pHigh;

  if (value < pLow) {
    if (value <= aLow) {
      // Outside the acceptable range entirely: fall away, but never below zero.
      const overshoot = (aLow - value) / Math.max(1, pLow - aLow || 10);
      return Math.max(0, 0.35 - overshoot * 0.35);
    }
    return 0.35 + 0.65 * ((value - aLow) / Math.max(0.0001, pLow - aLow));
  }

  if (value >= aHigh) {
    const overshoot = (value - aHigh) / Math.max(1, aHigh - pHigh || 10);
    return Math.max(0, 0.35 - overshoot * 0.35);
  }
  return 0.35 + 0.65 * ((aHigh - value) / Math.max(0.0001, aHigh - pHigh));
}

export interface ScoreBreakdown {
  key: string;
  label: string;
  /** What the dog actually is, in words. */
  actual: string;
  score: number;
  priority: Priority;
  weight: number;
}

export interface DogScore {
  /** 0-100 against this project's standard. */
  total: number;
  /** True when the dog satisfies every goal the player marked High or above. */
  meetsStandard: boolean;
  /**
   * How many of the standard's goals this dog hits, out of how many there
   * are. "Meets the standard" is a cliff — a dog either clears every High
   * goal or it does not — and a project can sit at 0% for years while it
   * quietly improves. Six of nine is a slope you can watch.
   */
  goalsHit: number;
  goalsTotal: number;
  breakdown: ScoreBreakdown[];
  /** Goals this dog fails, worst first. Used for "likely weaknesses". */
  weaknesses: ScoreBreakdown[];
  strengths: ScoreBreakdown[];
  healthPenalty: number;
  healthNotes: string[];
}

/**
 * Score a dog. `useBreedingValue` switches from "what this dog is" to "what
 * this dog is likely to pass on", which is the more useful figure when you are
 * choosing breeding stock rather than admiring a pet.
 */
/** The genes a colour wish needs, by the words the wish uses. */
export const COLOUR_GENES: { word: RegExp; locus: string; allele: string; label: string }[] = [
  { word: /dudley/, locus: 'locusE', allele: 'e', label: 'recessive red' },
  { word: /dudley/, locus: 'locusB', allele: 'b', label: 'chocolate' },
  { word: /chocolate|liver|brown/, locus: 'locusB', allele: 'b', label: 'chocolate' },
  // "blue" the colour, but not "blue eyes".
  { word: /\bblue\b(?!\s*eyes)|dilute|grey/, locus: 'locusD', allele: 'd', label: 'dilute' },
  { word: /blue eyes/, locus: 'blueEyes', allele: 'Be', label: 'blue eyes' },
  { word: /fawn|sable/, locus: 'locusA', allele: 'ay', label: 'sable' },
  { word: /wolf/, locus: 'locusA', allele: 'aw', label: 'wolf sable' },
  { word: /mask/, locus: 'locusE', allele: 'Em', label: 'dark mask' },
  { word: /cocoa/, locus: 'cocoa', allele: 'co', label: 'cocoa' },
  { word: /tick|roan|spots/, locus: 'ticking', allele: 'T', label: 'ticking' },
  { word: /lilac|isabella/, locus: 'locusB', allele: 'b', label: 'chocolate' },
  { word: /lilac|isabella/, locus: 'locusD', allele: 'd', label: 'dilute' },
  { word: /\bred\b|yellow|gold|apricot/, locus: 'locusE', allele: 'e', label: 'recessive red' },
  { word: /cream/, locus: 'locusE', allele: 'e', label: 'recessive red' },
  { word: /cream/, locus: 'intensity', allele: 'i', label: 'cream' },
  { word: /brindle/, locus: 'locusK', allele: 'kbr', label: 'brindle' },
  { word: /merle/, locus: 'merle', allele: 'M', label: 'merle' },
  { word: /harlequin/, locus: 'harlequin', allele: 'H', label: 'harlequin' },
  { word: /harlequin/, locus: 'merle', allele: 'M', label: 'merle' },
  { word: /\btan\b|points/, locus: 'locusA', allele: 'at', label: 'tan points' },
  { word: /white|piebald|pied/, locus: 'locusS', allele: 'sp', label: 'piebald' },
];

/**
 * HOW CLOSE IS THIS DOG'S COLOUR TO WHAT WAS ASKED FOR?
 *
 * Colour wishes are free text ("blue merle with blue eyes", "chocolate and
 * tan"), so they have to be read rather than looked up. Two things used to go
 * wrong:
 *
 *   · Eye colour was never checked at all, because it is not part of a
 *     dog's colour name. A wish for BLUE EYES was ticked by any dog with the
 *     word "blue" in its coat — so a brown-eyed blue merle counted.
 *   · A single matching word satisfied the whole wish. Ask for three things
 *     and getting one of them scored full marks.
 *
 * So: the eye part of the wish is pulled out and checked against the eyes,
 * the rest against the coat, and the result is the FRACTION satisfied. A dog
 * halfway there scores halfway, which keeps the number climbing while you
 * breed without ever claiming you have arrived.
 */
export function colourMatch(wish: string, color: { name: string; eyeName: string }): number {
  const want = wish.toLowerCase().trim();
  if (want.length === 0) return 1;
  const coat = color.name.toLowerCase();
  const eyes = color.eyeName.toLowerCase();
  const parts: boolean[] = [];

  // "blue eyes", "amber eyes" — about the eyes, not the coat.
  let rest = want;
  const eyeWish = want.match(/([a-z-]+)\s+eyes?\b/);
  if (eyeWish) {
    rest = want.replace(eyeWish[0], ' ');
    const asked = eyeWish[1];
    parts.push(eyes.includes(asked) || asked.includes(eyes));
  }

  const SKIP = new Set(['and', 'with', 'the', 'eyes', 'eye', 'coat', 'dog', 'some', 'any']);
  for (const word of rest.split(/[\s,;]+/)) {
    if (word.length < 3 || SKIP.has(word)) continue;
    parts.push(coat.includes(word));
  }

  if (parts.length === 0) return 1;
  return parts.filter(Boolean).length / parts.length;
}

/** The genes a colour wish (free text) needs, deduplicated. */
export function colourGenesFor(text: string): { locus: string; allele: string; label: string }[] {
  const out: { locus: string; allele: string; label: string }[] = [];
  for (const g of COLOUR_GENES) {
    if (!g.word.test(text.toLowerCase())) continue;
    if (out.some((o) => o.locus === g.locus && o.allele === g.allele)) continue;
    out.push({ locus: g.locus, allele: g.allele, label: g.label });
  }
  return out;
}

/** The per-goal score at which a goal is counted as hit for the pips. */
export const GOAL_HIT = 0.7;

// ---------------------------------------------------------------------------
// How each kind of wish is judged
// ---------------------------------------------------------------------------

/**
 * Everything an evaluator might need about the dog in front of it, worked out
 * once. `coat` and `colour` are only computed if something actually asks for
 * them, because most standards ask for neither.
 */
export interface GoalContext {
  dog: Dog;
  /** What the dog IS, or what it would PASS ON, depending on the question. */
  values: Record<PolyTrait, number>;
  weightLbs: number;
  readonly coat: CoatProfile;
  readonly colour: ReturnType<typeof resolveColor>;
  useBreedingValue: boolean;
}

interface GoalKindDef<G extends Goal> {
  /** The row's name on a dog's card. */
  label(goal: G): string;
  /** What this dog actually is, in words, for that row. */
  actual(goal: G, ctx: GoalContext): string;
  /** 0 to 1: how well this dog answers the wish. */
  score(goal: G, ctx: GoalContext): number;
  /**
   * Whether the wish is met at all. Asked separately from the score because
   * they are different questions — a dog carrying the target coat scores
   * well as a parent while plainly not having the coat itself.
   */
  satisfied(goal: G, ctx: GoalContext): boolean;
  /**
   * The priority at which missing this wish means the dog does not meet the
   * standard. Three ("High") for almost everything: if you said a thing
   * mattered a lot and the dog has not got it, the dog is not what you asked
   * for. Colour is the exception, because it is matched on words rather than
   * measured, so it only blocks when you marked it "Very high".
   */
  blocksAt: Priority;
}

/** Score a value against a wish about a measurement, in either direction. */
function scoreRange(goal: (TraitGoal | DerivedGoal), value: number): number {
  return scoreGoal(value, goal);
}

const GOAL_KINDS: { [K in GoalKind]: GoalKindDef<Extract<Goal, { kind: K }>> } = {
  trait: {
    label: (goal) => TRAITS[goal.trait].label,
    actual: (goal, ctx) => {
      const def = TRAITS[goal.trait];
      const shown = def.logScale ? sizeToPounds(ctx.values[goal.trait]) : ctx.values[goal.trait];
      return def.logScale ? `${shown.toFixed(shown < 20 ? 1 : 0)} lb` : `${Math.round(shown)}`;
    },
    score: (goal, ctx) => {
      const def = TRAITS[goal.trait];
      const raw = ctx.values[goal.trait];
      return scoreRange(goal, def.logScale ? sizeToPounds(raw) : raw);
    },
    // Inside the range you said you would accept, which is looser than the
    // range you said you preferred.
    satisfied: (goal, ctx) => GOAL_KINDS.trait.score(goal, ctx) >= 0.35,
    blocksAt: 3,
  },

  derived: {
    label: (goal) => DERIVED_LABEL[goal.derived],
    actual: (goal, ctx) => `${Math.round(ctx.coat[goal.derived])}`,
    score: (goal, ctx) => scoreRange(goal, ctx.coat[goal.derived]),
    satisfied: (goal, ctx) => GOAL_KINDS.derived.score(goal, ctx) >= 0.35,
    blocksAt: 3,
  },

  coat: {
    label: () => 'Coat type',
    actual: (goal, ctx) =>
      goal.kinds.includes(ctx.coat.kind) || !ctx.useBreedingValue
        ? ctx.coat.label
        : `${ctx.coat.label} (carries the target coat)`,
    /**
     * What the dog IS scores one way; what it can PRODUCE scores another.
     *
     * Coat genes are mostly recessive, so the first cross between two breeds
     * almost never shows the coat you want — it just carries it. Judged
     * purely on appearance those first-cross dogs score terribly, and a
     * sensible player culls the only animals holding the genes they need.
     * That is a valley with no way across. So when the question is "what
     * will this dog give me?", a dog carrying every gene the target coat
     * needs gets most of the credit.
     */
    score: (goal, ctx) => {
      const hit = goal.kinds.includes(ctx.coat.kind);
      if (hit) return 1;
      return ctx.useBreedingValue ? Math.max(0.1, coatPotential(ctx.dog, goal.kinds)) : 0.1;
    },
    satisfied: (goal, ctx) => goal.kinds.includes(ctx.coat.kind),
    blocksAt: 3,
  },

  ears: {
    label: () => 'Ear carriage',
    actual: (_goal, ctx) => resolveEars(ctx.values.earSet),
    score: (goal, ctx) => (goal.types.includes(resolveEars(ctx.values.earSet)) ? 1 : 0.2),
    satisfied: (goal, ctx) => goal.types.includes(resolveEars(ctx.values.earSet)),
    blocksAt: 3,
  },

  tail: {
    label: () => 'Tail',
    actual: (_goal, ctx) => TAIL_LABEL[tailOf(ctx)],
    score: (goal, ctx) => (goal.types.includes(tailOf(ctx)) ? 1 : 0.2),
    satisfied: (goal, ctx) => goal.types.includes(tailOf(ctx)),
    blocksAt: 3,
  },

  colour: {
    label: () => 'Colour',
    actual: (goal, ctx) => {
      const said = `${ctx.colour.name}, ${ctx.colour.eyeName} eyes`;
      return GOAL_KINDS.colour.satisfied(goal, ctx) ? said : `${said} — not what you asked for`;
    },
    score: (goal, ctx) => {
      const fraction = colourMatch(goal.text.toLowerCase().trim(), ctx.colour);
      let score = Math.max(0.25, fraction);
      // Carrying the genes a colour needs is real progress toward a puppy
      // that shows it, so a parent gets credit for it.
      if (fraction < GOAL_HIT && ctx.useBreedingValue) {
        const needed = colourGenesFor(goal.text.toLowerCase().trim());
        if (needed.length > 0) {
          const carried = needed.filter((g) => ctx.dog.genotype[g.locus]?.includes(g.allele)).length;
          score = Math.max(score, 0.25 + 0.55 * (carried / needed.length));
        }
      }
      return score;
    },
    satisfied: (goal, ctx) => colourMatch(goal.text.toLowerCase().trim(), ctx.colour) >= GOAL_HIT,
    // Words, not a measurement, so it only decides "meets the standard" when
    // the player marked it Very high.
    blocksAt: 4,
  },

  gene: {
    label: (goal) => goal.label.charAt(0).toUpperCase() + goal.label.slice(1),
    actual: (goal, ctx) => {
      const have = copies(ctx.dog.genotype, goal.locus, goal.allele);
      return have >= goal.needed ? 'Yes' : have > 0 ? 'Carries it, does not show it' : 'No';
    },
    score: (goal, ctx) => {
      const have = copies(ctx.dog.genotype, goal.locus, goal.allele);
      if (have >= goal.needed) return 1;
      return ctx.useBreedingValue && have > 0 ? 0.7 : have > 0 ? 0.3 : 0.1;
    },
    satisfied: (goal, ctx) => copies(ctx.dog.genotype, goal.locus, goal.allele) >= goal.needed,
    blocksAt: 3,
  },
};

/**
 * What a goal asks for, in words, with no dog involved. Used wherever the
 * standard is listed back to the player.
 *
 * Because this walks the same list as the scoring does, a standard can no
 * longer be displayed with some of its goals quietly missing — the "what you
 * are aiming at" card used to list trait, coat-derived, coat and colour
 * goals, and simply never mentioned ears, tail or named genes.
 */
export function describeGoal(goal: Goal): { label: string; target: string } {
  const label = GOAL_KINDS[goal.kind].label(goal as never);
  switch (goal.kind) {
    case 'trait':
    case 'derived': {
      if (goal.mode === 'higher') return { label, target: 'as high as possible' };
      if (goal.mode === 'lower') return { label, target: 'as low as possible' };
      const unit = goal.kind === 'trait' && TRAITS[goal.trait].logScale ? ' lb' : '';
      return { label, target: `${goal.preferredLow}–${goal.preferredHigh}${unit}` };
    }
    case 'coat':
      return { label, target: goal.kinds.join(', ') };
    case 'ears':
      return { label, target: goal.types.map((t) => EAR_LABEL[t].toLowerCase()).join(' or ') };
    case 'tail':
      return { label, target: goal.types.map((t) => TAIL_LABEL[t].toLowerCase()).join(' or ') };
    case 'colour':
      return { label, target: goal.text };
    case 'gene':
      return { label, target: 'required' };
  }
}

/** The tail a dog is drawn with. Read from what it grew, not what it carries. */
function tailOf(ctx: GoalContext): TailType {
  return resolveTail(ctx.dog.genotype, ctx.dog.observed.tailSet, ctx.dog.observed.muzzle, ctx.coat.kind, ctx.weightLbs);
}

export function scoreDog(
  dog: Dog,
  standard: BreedStandard,
  useBreedingValue = false,
): DogScore {
  const values = useBreedingValue ? dog.bv : dog.observed;
  const breakdown: ScoreBreakdown[] = [];

  // The legendary coat scores a perfect hundred against any standard. That
  // is the whole point of it.
  if (dog.genotype.rainbow && dog.genotype.rainbow[0] === 'Rb' && dog.genotype.rainbow[1] === 'Rb') {
    const perfect: ScoreBreakdown = { key: 'rainbow', label: 'Sparkling rainbow', actual: 'Perfect, by definition', score: 1, priority: 4, weight: 7 };
    return { total: 100, meetsStandard: true, goalsHit: 1, goalsTotal: 1, breakdown: [perfect], weaknesses: [], strengths: [perfect], healthPenalty: 0, healthNotes: [] };
  }
  let weightedSum = 0;
  let weightTotal = 0;
  let meets = true;

  // One pass over one list. Each goal is handed to the entry in GOAL_KINDS
  // that knows how to judge it, and the same three rules then apply to all
  // of them: the weighted score, whether it counts as hit, and whether
  // missing it means this dog does not meet the standard.
  const context: GoalContext = {
    dog,
    values,
    weightLbs: sizeToPounds(values.size),
    get coat() {
      return coatCache ?? (coatCache = resolveCoat(dog.genotype, sizeToPounds(values.size)));
    },
    get colour() {
      return colourCache ?? (colourCache = resolveColor(dog.genotype));
    },
    useBreedingValue,
  };
  let coatCache: CoatProfile | undefined;
  let colourCache: ReturnType<typeof resolveColor> | undefined;

  for (const goal of standard.goals ?? []) {
    if (goal.priority === 0) continue;
    const kind = GOAL_KINDS[goal.kind];
    const score = kind.score(goal as never, context);
    const weight = PRIORITY_WEIGHT[goal.priority];

    breakdown.push({
      key: goalId(goal),
      label: kind.label(goal as never),
      actual: kind.actual(goal as never, context),
      score,
      priority: goal.priority,
      weight,
    });

    weightedSum += score * weight;
    weightTotal += weight;

    // Whether a goal is satisfied is asked separately from how it scores,
    // because they are different questions: a dog that merely CARRIES the
    // target coat scores well as a parent while plainly not having the coat.
    if (goal.priority >= kind.blocksAt && !kind.satisfied(goal as never, context)) meets = false;
  }

  // --- Health --------------------------------------------------------------
  const flags = geneticHealthFlags(dog.genotype);
  const healthNotes: string[] = [];
  let healthPenalty = 0;
  const healthWeight = PRIORITY_WEIGHT[standard.healthPriority] / 7;

  for (const flag of flags) {
    if (flag.severity === 'affected') {
      healthPenalty += 16 * healthWeight;
      healthNotes.push(flag.text);
      meets = false;
    } else if (flag.severity === 'carrier') {
      healthPenalty += 2.2 * healthWeight;
    } else {
      healthPenalty += 4 * healthWeight;
      healthNotes.push(flag.text);
    }
  }

  // Being heavily inbred is itself a fault in a breeding programme.
  healthPenalty += Math.min(14, dog.coi * 100 * 0.45) * healthWeight;

  /**
   * How the goals are combined into one number.
   *
   * A plain average would let a dog abandon one important goal completely and
   * still score well by being excellent at everything else. That is not how
   * breeding works: if you asked for a 140 lb dog, a superb 30 lb dog has not
   * partially succeeded, it has failed.
   *
   * So we blend the average with a GEOMETRIC mean, which collapses toward zero
   * as soon as any heavily-weighted goal is badly missed. The average keeps
   * useful separation between decent dogs; the geometric mean makes sure a
   * total miss on a Very high priority cannot be bought off elsewhere.
   */
  // A standard with no goals judges nothing: every dog scores zero and none
  // "meets" it, so nothing downstream celebrates a fit that was never asked for.
  if (weightTotal === 0) {
    return { total: 0, meetsStandard: false, goalsHit: 0, goalsTotal: 0, breakdown: [], weaknesses: [], strengths: [], healthPenalty: Math.round(healthPenalty), healthNotes };
  }
  const arithmetic = weightedSum / weightTotal;

  let logSum = 0;
  for (const entry of breakdown) {
    logSum += entry.weight * Math.log(Math.max(0.04, entry.score));
  }
  const geometric = Math.exp(logSum / weightTotal);

  // Leaning a little back toward the average, so that real progress on most
  // goals still shows up as a rising number rather than being flattened by one
  // stubborn trait. The geometric half keeps a badly-missed priority from being
  // ignored; it just no longer dominates everything else.
  const base = (arithmetic * 0.48 + geometric * 0.52) * 100;
  const total = Math.max(0, Math.min(100, base - healthPenalty));

  const sorted = breakdown.slice().sort((a, b) => a.score * a.weight - b.score * b.weight);

  // A goal counts as hit when the dog is inside, or right at the edge of,
  // the preferred range — a categorical goal is simply hit or missed.
  const goalsHit = breakdown.filter((b) => b.score >= GOAL_HIT).length;

  return {
    total: Math.round(total),
    meetsStandard: meets && healthPenalty < 8,
    goalsHit,
    goalsTotal: breakdown.length,
    breakdown,
    weaknesses: sorted.filter((b) => b.score < 0.7).slice(0, 4),
    strengths: sorted
      .slice()
      .reverse()
      .filter((b) => b.score > 0.85 && b.priority >= 2)
      .slice(0, 4),
    healthPenalty: Math.round(healthPenalty),
    healthNotes,
  };
}

/**
 * The genes each target coat actually needs. Used to give a dog credit for
 * carrying a coat it does not wear.
 */
const COAT_REQUIREMENTS: Record<CoatKind, { locus: string; allele: string; needed: number }[]> = {
  corded: [
    { locus: 'curl', allele: 'Cu', needed: 2 },
    { locus: 'coatLength', allele: 'l', needed: 2 },
    { locus: 'undercoat', allele: 'U', needed: 1 },
  ],
  curly: [
    { locus: 'curl', allele: 'Cu', needed: 2 },
    { locus: 'coatLength', allele: 'l', needed: 2 },
  ],
  wavyFurnished: [
    { locus: 'curl', allele: 'Cu', needed: 1 },
    { locus: 'furnishings', allele: 'F', needed: 1 },
  ],
  long: [
    { locus: 'coatLength', allele: 'l', needed: 2 },
    { locus: 'furnishings', allele: 'F', needed: 1 },
  ],
  silky: [{ locus: 'coatLength', allele: 'l', needed: 2 }],
  doubleThick: [{ locus: 'coatLength', allele: 'l', needed: 2 }],
  wire: [{ locus: 'furnishings', allele: 'F', needed: 1 }],
  smooth: [{ locus: 'coatLength', allele: 'L', needed: 1 }],
  short: [{ locus: 'coatLength', allele: 'L', needed: 1 }],
  hairless: [{ locus: 'hairlessDom', allele: 'Hd', needed: 1 }],
};

/**
 * How much of a target coat this dog is holding, from 0 (none of the genes) to
 * 0.65 (carries everything needed but does not show it). Capped below 1 so a
 * dog that actually wears the coat still scores higher than one that merely
 * carries it.
 */
function coatPotential(dog: Dog, kinds: CoatKind[]): number {
  let best = 0;

  for (const kind of kinds) {
    const requirements = COAT_REQUIREMENTS[kind];
    if (!requirements || requirements.length === 0) continue;

    let held = 0;
    for (const requirement of requirements) {
      const carried = copies(dog.genotype, requirement.locus, requirement.allele);
      if (carried >= requirement.needed) held += 1;
      // One copy of a gene that needs two: the dog is halfway there, and can
      // produce the coat when bred to another carrier.
      else if (carried >= 1) held += 0.7;
    }

    best = Math.max(best, (held / requirements.length) * 0.65);
  }

  return best;
}

// ---------------------------------------------------------------------------
// Goal conflict detection
// ---------------------------------------------------------------------------

export interface GoalConflict {
  severity: 'note' | 'conflict';
  title: string;
  body: string;
}

export interface DifficultyReport {
  level: 'Gentle' | 'Moderate' | 'High' | 'Very high' | 'Extreme';
  score: number;
  conflicts: GoalConflict[];
}

function wants(standard: BreedStandard, trait: PolyTrait, direction: 'high' | 'low'): number {
  const goal = traitGoal(standard, trait);
  if (!goal || goal.priority === 0) return 0;
  const weight = PRIORITY_WEIGHT[goal.priority] / 7;

  if (goal.mode === 'higher') return direction === 'high' ? weight : 0;
  if (goal.mode === 'lower') return direction === 'low' ? weight : 0;

  const mid = ((goal.preferredLow ?? 50) + (goal.preferredHigh ?? 50)) / 2;
  if (direction === 'high' && mid >= 68) return weight * ((mid - 68) / 32 + 0.4);
  if (direction === 'low' && mid <= 32) return weight * ((32 - mid) / 32 + 0.4);
  return 0;
}

function wantsDerived(standard: BreedStandard, key: DerivedKey, direction: 'high' | 'low'): number {
  const goal = derivedGoal(standard, key);
  if (!goal || goal.priority === 0) return 0;
  const weight = PRIORITY_WEIGHT[goal.priority] / 7;
  if (goal.mode === 'higher') return direction === 'high' ? weight : 0;
  if (goal.mode === 'lower') return direction === 'low' ? weight : 0;
  const mid = ((goal.preferredLow ?? 50) + (goal.preferredHigh ?? 50)) / 2;
  if (direction === 'high' && mid >= 68) return weight;
  if (direction === 'low' && mid <= 32) return weight;
  return 0;
}

/**
 * Look at the standard as a whole and tell the player honestly how hard it is
 * going to be. The game never refuses an unusual combination — it just warns
 * that some of them fight each other.
 */
export function assessDifficulty(standard: BreedStandard): DifficultyReport {
  const conflicts: GoalConflict[] = [];
  let score = 0;

  const sizeGoal = traitGoal(standard, 'size');
  const targetWeight = sizeGoal
    ? ((sizeGoal.preferredLow ?? 25) + (sizeGoal.preferredHigh ?? 25)) / 2
    : 35;

  // --- drive versus calm ---------------------------------------------------
  const drive = Math.max(wants(standard, 'preyDrive', 'high'), wants(standard, 'persistence', 'high'));
  const calm = Math.max(wants(standard, 'energy', 'low'), wants(standard, 'stability', 'high'));
  if (drive > 0.4 && calm > 0.4) {
    score += 22;
    conflicts.push({
      severity: 'conflict',
      title: 'Strong drive alongside a calm household',
      body: 'You want real hunting motivation and a dog that switches off indoors. These can coexist — plenty of working terriers manage it — but the same hidden genes push drive, alertness and barking up together. Expect several generations of selecting the quiet ones out of otherwise driven litters.',
    });
  }

  const quiet = wants(standard, 'vocality', 'low');
  if (drive > 0.4 && quiet > 0.4) {
    score += 16;
    conflicts.push({
      severity: 'conflict',
      title: 'High drive with a quiet voice',
      body: 'Barking and predatory drive travel together. You can separate them, but you will lose good puppies to noise along the way.',
    });
  }

  const alertLow = wants(standard, 'alertness', 'low');
  if (drive > 0.4 && alertLow > 0.4) {
    score += 12;
    conflicts.push({
      severity: 'note',
      title: 'Driven but unobservant',
      body: 'A dog that hunts hard but notices little is an unusual combination. It is achievable, but it works against the natural correlation.',
    });
  }

  // --- coat conflicts ------------------------------------------------------
  const lowShed = wantsDerived(standard, 'shedding', 'low');
  const lowGroom = wantsDerived(standard, 'grooming', 'low');
  const cold = wantsDerived(standard, 'coldTolerance', 'high');

  if (lowShed > 0.4 && lowGroom > 0.4) {
    score += 20;
    conflicts.push({
      severity: 'conflict',
      title: 'Low shedding and low grooming',
      body: 'This is the hardest coat request in dogs. Coats that do not shed hold on to their dead hair, so it has to be brushed and clipped out instead. A wiry, moderately furnished coat is your best compromise — never a curly one.',
    });
  }

  if (lowShed > 0.4 && cold > 0.5) {
    score += 18;
    conflicts.push({
      severity: 'conflict',
      title: 'Dense winter coat with very low shedding',
      body: 'Cold tolerance comes largely from a thick undercoat, and an undercoat is precisely what sheds. A dense curly coat gets you part of the way, at a real cost in grooming.',
    });
  }

  if (coatGoal(standard)?.kinds.includes('hairless') && cold > 0.3) {
    score += 30;
    conflicts.push({
      severity: 'conflict',
      title: 'Hairless and cold-hardy',
      body: 'A hairless dog cannot be cold tolerant. You can select for a hardy constitution, but this pair of goals cannot both be satisfied.',
    });
  }

  const heat = wantsDerived(standard, 'heatTolerance', 'high');
  if (cold > 0.5 && heat > 0.5) {
    score += 14;
    conflicts.push({
      severity: 'note',
      title: 'Comfortable in both extremes',
      body: 'Coats that hold heat in also hold heat in during summer. A moderate double coat is the usual compromise and will score middling at both ends.',
    });
  }

  // --- size conflicts ------------------------------------------------------
  const wantsLongLife = wants(standard, 'longevity', 'high');
  if (targetWeight > 85 && wantsLongLife > 0.4) {
    score += 25;
    conflicts.push({
      severity: 'conflict',
      title: 'A giant dog that lives a long time',
      body: 'Body size and lifespan pull against each other more strongly than almost any other pair of traits in dogs. This is an excellent, genuinely valuable project — just expect it to take many generations, and expect to lose good dogs young along the way.',
    });
  }

  if (targetWeight < 9) {
    score += 16;
    conflicts.push({
      severity: 'note',
      title: 'Very small target size',
      body: 'Under about nine pounds you will start meeting dental crowding, fragile bones, difficult whelping and smaller litters. The game will not stop you, but every generation will be slower because there are fewer puppies to choose from.',
    });
  }

  if (targetWeight > 110) {
    score += 12;
    conflicts.push({
      severity: 'note',
      title: 'Very large target size',
      body: 'Giant dogs carry more joint problems, more heart disease and much shorter lives. Selecting hard on soundness and longevity from the start will save you a great deal of trouble later.',
    });
  }

  // --- social conflicts ----------------------------------------------------
  const social = wants(standard, 'sociability', 'high');
  const alert = wants(standard, 'alertness', 'high');
  if (social > 0.5 && alert > 0.5) {
    score += 8;
    conflicts.push({
      severity: 'note',
      title: 'Friendly and watchful at once',
      body: 'A dog that loves everybody and also announces everybody is common enough, but a dog that is friendly and discriminating takes careful selection.',
    });
  }

  const independent = wants(standard, 'independence', 'high');
  const biddable = wants(standard, 'biddability', 'high');
  if (independent > 0.5 && biddable > 0.5) {
    score += 14;
    conflicts.push({
      severity: 'conflict',
      title: 'Independent but eager to please',
      body: 'These sit at opposite ends of the same underlying tendency. You are asking for a dog that works happily alone and still wants to cooperate closely — possible, but slow.',
    });
  }

  // --- sheer number of demands --------------------------------------------
  // Every high-priority wish counts, not just the measurable ones. A required
  // coat, colour or named gene is every bit as demanding as a size range, and
  // while the goals lived in seven separate fields this only ever counted
  // two of them.
  const demanding = activeGoals(standard).filter((g) => g.priority >= 3).length;

  score += Math.max(0, demanding - 4) * 3.5;
  if (demanding >= 9) {
    conflicts.push({
      severity: 'note',
      title: 'A great many high priorities',
      body: `You have marked ${demanding} characteristics as High or Very high. Every additional demand means fewer puppies qualify, so progress on each one slows down. Consider dropping one or two to Moderate.`,
    });
  }

  const level: DifficultyReport['level'] =
    score >= 65 ? 'Extreme' : score >= 45 ? 'Very high' : score >= 28 ? 'High' : score >= 14 ? 'Moderate' : 'Gentle';

  return { level, score, conflicts };
}

// ---------------------------------------------------------------------------
// Preset standards
// ---------------------------------------------------------------------------

/** Shorthand for a wish about one measurable trait. */
const t = (
  trait: PolyTrait,
  priority: Priority,
  mode: GoalMode,
  preferredLow?: number,
  preferredHigh?: number,
  acceptableLow?: number,
  acceptableHigh?: number,
): Goal => ({ kind: 'trait', trait, mode, priority, preferredLow, preferredHigh, acceptableLow, acceptableHigh });

/** The same, for a wish about something worked out from the coat. */
const d = (
  derived: DerivedKey,
  priority: Priority,
  mode: GoalMode,
  preferredLow?: number,
  preferredHigh?: number,
  acceptableLow?: number,
  acceptableHigh?: number,
): Goal => ({ kind: 'derived', derived, mode, priority, preferredLow, preferredHigh, acceptableLow, acceptableHigh });

export const HEARTHDOG: BreedStandard = {
  name: 'Hearthdog',
  vision:
    'A calm, confident, healthy family companion that sheds very little, needs manageable grooming, and lives a long time.',
  goals: [
    t('size', 3, 'range', 30, 50, 22, 62),
    t('stability', 4, 'range', 78, 100, 62, 100),
    t('sociability', 3, 'range', 70, 92, 55, 100),
    t('biddability', 3, 'range', 70, 95, 55, 100),
    t('energy', 3, 'range', 30, 52, 18, 66),
    t('handling', 3, 'range', 74, 100, 58, 100),
    t('vocality', 2, 'range', 12, 40, 5, 55),
    t('preyDrive', 2, 'range', 15, 45, 5, 62),
    t('alertness', 1, 'range', 35, 62, 20, 78),
    t('longevity', 4, 'higher'),
    t('structure', 4, 'higher'),
    t('fertility', 2, 'higher'),
    t('independence', 1, 'range', 30, 58, 15, 72),
    d('shedding', 4, 'range', 0, 25, 0, 42),
    d('grooming', 3, 'range', 20, 50, 8, 66),
  ],
  healthPriority: 4,
};

export const MOUSIE: BreedStandard = {
  name: 'Mousie',
  vision:
    'A tiny, cold-hardy companion for an older owner: calm and easy indoors, but with enough drive and persistence to genuinely clear a barn of mice.',
  goals: [
    t('size', 4, 'range', 10, 18, 7, 23),
    t('preyDrive', 4, 'range', 78, 100, 62, 100),
    t('persistence', 4, 'range', 76, 100, 60, 100),
    t('energy', 3, 'range', 32, 55, 20, 68),
    t('stability', 3, 'range', 68, 100, 52, 100),
    t('handling', 3, 'range', 72, 100, 55, 100),
    t('biddability', 2, 'range', 60, 88, 45, 100),
    t('sociability', 2, 'range', 55, 85, 40, 100),
    t('vocality', 2, 'range', 20, 52, 8, 68),
    t('longevity', 3, 'higher'),
    t('structure', 3, 'higher'),
    t('fertility', 2, 'higher'),
    d('coldTolerance', 4, 'range', 72, 100, 55, 100),
    d('grooming', 2, 'range', 15, 50, 5, 65),
    d('shedding', 1, 'range', 0, 55, 0, 75),
  ],
  healthPriority: 3,
};

/** True when the standard asks for nothing at all \u2014 a free-play project. */
export function isScoreless(standard: BreedStandard): boolean {
  return activeGoals(standard).length === 0;
}

/** The standard a free-play project runs on: no goals, nothing judged. */
export const FREE_PLAY: BreedStandard = {
  name: 'Free play',
  vision: 'No standard, no goals. Put any dogs together and see what you get.',
  goals: [],
  healthPriority: 0,
};

/**
 * Starting point for a brand new custom project: one example size goal, so
 * the builder has something in it, and nothing else.
 */
export function blankStandard(name = 'My breed'): BreedStandard {
  return {
    name,
    vision: '',
    goals: [t('size', 3, 'range', 25, 45, 18, 55)],
    healthPriority: 3,
  };
}

/**
 * PUREBRED WITH A TWIST
 *
 * A standard built from a real breed's profile \u2014 its size, coat, ears and
 * the temperament it is known for \u2014 plus one thing the breed does not
 * normally come in: a Dudley Newfoundland, a merle Poodle, a brindle Lab.
 * The founders come from the breed; the twist has to be hunted for.
 */
export function purebredStandard(
  breed: { name: string; weight: number; traits: Partial<Record<Exclude<PolyTrait, 'size'>, number>>; alleles?: Record<string, Record<string, number>> },
  twist?: { label: string; colourText: string },
): BreedStandard {
  const f = (locus: string, allele: string) => breed.alleles?.[locus]?.[allele] ?? 0;
  const long = f('coatLength', 'l') >= 0.6;
  const furnished = f('furnishings', 'F') >= 0.5;
  const curl = f('curl', 'Cu');
  const plush = f('undercoat', 'U') >= 0.5;
  const hairless = f('hairlessDom', 'Hd') >= 0.3 || f('hairlessRec', 'hr') >= 0.6;

  let kinds: CoatKind[];
  if (hairless) kinds = ['hairless'];
  else if (curl >= 0.8 && long) kinds = plush ? ['corded', 'curly'] : ['curly'];
  else if (curl >= 0.4 && furnished) kinds = ['wavyFurnished', 'curly'];
  else if (long && furnished) kinds = ['long'];
  else if (long) kinds = plush ? ['doubleThick', 'silky'] : ['silky', 'doubleThick'];
  else if (furnished) kinds = ['wire'];
  else kinds = ['smooth', 'short'];

  const earSet = breed.traits.earSet ?? 50;
  const ears: EarType[] = earSet >= 76 ? ['erect'] : earSet >= 58 ? ['semiErect', 'erect'] : earSet >= 40 ? ['button', 'semiErect'] : ['drop', 'button'];

  const goals: Goal[] = [
    t('size', 4, 'range', Math.round(breed.weight * 0.85), Math.round(breed.weight * 1.15), Math.round(breed.weight * 0.7), Math.round(breed.weight * 1.3)),
    t('structure', 3, 'higher'),
    t('longevity', 2, 'higher'),
  ];
  // The temperament the breed is known for: anything well away from average.
  for (const trait of ['biddability', 'sociability', 'energy', 'stability', 'preyDrive', 'independence', 'vocality', 'alertness'] as const) {
    const mean = breed.traits[trait] ?? 50;
    if (mean >= 70) goals.push(t(trait, 2, 'higher'));
    else if (mean <= 30) goals.push(t(trait, 2, 'lower'));
  }
  goals.push({ kind: 'coat', kinds, priority: 3 });
  goals.push({ kind: 'ears', types: ears, priority: 2 });
  if (twist) goals.push({ kind: 'colour', text: twist.colourText, priority: 4 });

  return {
    name: twist ? `${twist.label} ${breed.name}` : breed.name,
    vision: twist
      ? `A true-to-type ${breed.name} in a colour the breed does not come in: ${twist.label.toLowerCase()}. The look has to be hunted for and bred back into the breed without losing the breed.`
      : `A true-to-type ${breed.name}: the size, coat and character of the breed, kept sound.`,
    goals,
    healthPriority: 3,
  };
}

/**
 * DESIGNER CROSS
 *
 * Build a standard that says "take the shape of breed A and the coat of breed
 * B" \u2014 for example a Great Dane in a Standard Poodle's curly, low-shedding
 * coat. The result is usually difficult and always interesting.
 */
export function designerCrossStandard(
  name: string,
  bodyBreed: { name: string; weight: number },
  coatBreed: { name: string },
  coatKinds: CoatKind[],
): BreedStandard {
  const low = Math.round(bodyBreed.weight * 0.82);
  const high = Math.round(bodyBreed.weight * 1.18);

  return {
    name,
    vision: `The size and build of a ${bodyBreed.name} carrying the coat of a ${coatBreed.name}.`,
    goals: [
      t('size', 4, 'range', low, high, Math.round(low * 0.78), Math.round(high * 1.22)),
      t('structure', 3, 'higher'),
      t('longevity', 3, 'higher'),
      t('stability', 2, 'range', 62, 100, 45, 100),
      t('handling', 2, 'range', 62, 100, 45, 100),
      { kind: 'coat', kinds: coatKinds, priority: 4 },
    ],
    healthPriority: 3,
  };
}

// ---------------------------------------------------------------------------
// Helpers used by the interface
// ---------------------------------------------------------------------------


export function sizeGoalInternal(goal: Range | undefined) {
  if (!goal) return undefined;
  return {
    preferredLow: poundsToSize(goal.preferredLow ?? 1),
    preferredHigh: poundsToSize(goal.preferredHigh ?? 300),
    acceptableLow: poundsToSize(goal.acceptableLow ?? 1),
    acceptableHigh: poundsToSize(goal.acceptableHigh ?? 300),
  };
}

/** A short, readable summary line for a dog's temperament, in plain language. */
export function temperamentLine(dog: Dog): string {
  const calm = calmnessFrom(dog.observed.energy, dog.observed.stability, dog.observed.vocality);
  return `Calm ${Math.round(calm)} · Trainable ${Math.round(dog.observed.biddability)} · Prey drive ${Math.round(
    dog.observed.preyDrive,
  )}`;
}
