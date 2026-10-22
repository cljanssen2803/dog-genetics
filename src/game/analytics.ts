/**
 * GENERATION REPORTS AND POPULATION ANALYTICS
 *
 * This is what turns a series of individual matings into a campaign. After
 * each generation the game compares the population with where it was, says
 * plainly what improved and what slipped, and suggests where to aim next.
 *
 * All recommendations are advisory. The game never blocks a decision.
 */

import { LOCUS_BY_KEY } from '../engine/loci';
import { TRAITS, type PolyTrait, sizeToPounds } from '../engine/traits';
import { resolveCoat } from '../engine/phenotype';
import { DERIVED_LABEL, type DerivedKey, GOAL_HIT, scoreDog } from '../engine/standard';
import { type Dog, ageMonths } from '../engine/dog';
import {
  type GenerationSnapshot,
  type Project,
  activeDogs,
  ancestorInfluenceFor,
  breedingPopulation,
  lookupDog,
  takeSnapshot,
} from './project';
import { genomeContribution } from '../engine/pedigree';

export interface ReportLine {
  text: string;
  tone: 'good' | 'bad' | 'neutral';
}

export interface GenerationReport {
  generation: number;
  headline: string;
  lines: ReportLine[];
  suggestions: string[];
  snapshot: GenerationSnapshot;
  previous?: GenerationSnapshot;
}

function delta(current: number, previous: number | undefined): number | null {
  if (previous === undefined || previous === null) return null;
  return current - previous;
}

export function buildGenerationReport(project: Project): GenerationReport {
  const snapshot = takeSnapshot(project);
  const previous = project.history[project.history.length - 1];
  const lines: ReportLine[] = [];
  const suggestions: string[] = [];

  // --- Standard compliance ------------------------------------------------
  const meetDelta = delta(snapshot.percentMeetingStandard, previous?.percentMeetingStandard);
  if (meetDelta === null) {
    lines.push({
      text: `${Math.round(snapshot.percentMeetingStandard)}% of your adult dogs currently meet the ${project.standard.name} standard. This is your starting point.`,
      tone: 'neutral',
    });
  } else {
    lines.push({
      text: `Standard compliance ${meetDelta >= 0 ? 'rose' : 'fell'} from ${Math.round(
        previous!.percentMeetingStandard,
      )}% to ${Math.round(snapshot.percentMeetingStandard)}%.`,
      tone: meetDelta >= 0 ? 'good' : 'bad',
    });
  }

  const scoreDelta = delta(snapshot.averageScore, previous?.averageScore);
  if (scoreDelta !== null && Math.abs(scoreDelta) >= 0.7) {
    lines.push({
      text: `Average project score ${scoreDelta > 0 ? 'improved' : 'dropped'} by ${Math.abs(scoreDelta).toFixed(
        1,
      )} points to ${Math.round(snapshot.averageScore)}.`,
      tone: scoreDelta > 0 ? 'good' : 'bad',
    });
  }

  // --- Individual traits the player actually cares about -------------------
  const watched = (Object.keys(project.standard.traitGoals) as PolyTrait[]).filter(
    (t) => (project.standard.traitGoals[t]?.priority ?? 0) >= 2,
  );

  for (const trait of watched) {
    const now = snapshot.traitAverages[trait];
    const before = previous?.traitAverages?.[trait];
    if (now === undefined || before === undefined) continue;
    const change = now - before;
    const def = TRAITS[trait];

    if (def.logScale) {
      const pct = (Math.exp(now) / Math.exp(before) - 1) * 100;
      if (Math.abs(pct) >= 3) {
        lines.push({
          text: `Average adult size ${pct > 0 ? 'increased' : 'decreased'} by ${Math.abs(pct).toFixed(0)}%, now ${snapshot.averageWeight.toFixed(
            1,
          )} lb.`,
          tone: 'neutral',
        });
      }
      continue;
    }

    if (Math.abs(change) >= 2) {
      lines.push({
        text: `Average ${def.label.toLowerCase()} ${change > 0 ? 'rose' : 'fell'} ${Math.abs(change).toFixed(0)} points to ${Math.round(
          now,
        )}.`,
        tone: 'neutral',
      });
    }
  }

  // --- Disease carrier frequencies ----------------------------------------
  for (const [locusKey, freq] of Object.entries(snapshot.carrierFrequency)) {
    const locus = LOCUS_BY_KEY[locusKey];
    if (!locus || locus.category !== 'disease') continue;
    const before = previous?.carrierFrequency?.[locusKey];
    if (before === undefined) {
      if (freq >= 0.15) {
        lines.push({
          text: `${locus.name} carriers sit at ${Math.round(freq * 100)}% of the breeding population.`,
          tone: freq > 0.3 ? 'bad' : 'neutral',
        });
      }
      continue;
    }
    const change = freq - before;
    if (Math.abs(change) >= 0.04) {
      lines.push({
        text: `${locus.name} carrier frequency ${change < 0 ? 'fell' : 'rose'} from ${Math.round(
          before * 100,
        )}% to ${Math.round(freq * 100)}%.`,
        tone: change < 0 ? 'good' : 'bad',
      });
    }
  }

  // --- Diversity -----------------------------------------------------------
  const coiDelta = delta(snapshot.averageCoi, previous?.averageCoi);
  if (coiDelta !== null && Math.abs(coiDelta) >= 0.005) {
    lines.push({
      text: `Average inbreeding ${coiDelta > 0 ? 'rose' : 'fell'} from ${(previous!.averageCoi * 100).toFixed(
        1,
      )}% to ${(snapshot.averageCoi * 100).toFixed(1)}%.`,
      tone: coiDelta > 0 ? 'bad' : 'good',
    });
  }

  // Popular sire check.
  const population = breedingPopulation(project);
  const contributions = genomeContribution(population, lookupDog(project));
  let topAncestor: { name: string; share: number } | null = null;
  for (const [id, share] of contributions) {
    const dog = project.dogs[id];
    if (!dog) continue;
    if (!topAncestor || share > topAncestor.share) topAncestor = { name: dog.name, share };
  }

  if (topAncestor && topAncestor.share > 0.22) {
    lines.push({
      text: `Genetic diversity is narrowing: the ${topAncestor.name} line now accounts for ${Math.round(
        topAncestor.share * 100,
      )}% of your breeding population's ancestry.`,
      tone: 'bad',
    });
  }

  if (snapshot.familyLines <= 2 && population.length >= 4) {
    lines.push({
      text: `Only ${snapshot.familyLines} genuinely separate family line${
        snapshot.familyLines === 1 ? '' : 's'
      } remain${snapshot.familyLines === 1 ? 's' : ''} in your kennel.`,
      tone: 'bad',
    });
  }

  if (snapshot.averageLifespan !== null) {
    lines.push({
      text: `Dogs in this project are living an average of ${snapshot.averageLifespan.toFixed(1)} years.`,
      tone: 'neutral',
    });
  }

  // --- Suggestions ---------------------------------------------------------
  if (snapshot.averageCoi > 0.08 || snapshot.familyLines <= 2 || (topAncestor?.share ?? 0) > 0.3) {
    suggestions.push(
      'Bring in an outside dog. Your gene pool is closing up, and that gets harder to fix the longer you leave it.',
    );
  }

  const worstCarrier = Object.entries(snapshot.carrierFrequency)
    .filter(([k]) => LOCUS_BY_KEY[k]?.category === 'disease')
    .sort((a, b) => b[1] - a[1])[0];
  if (worstCarrier && worstCarrier[1] > 0.3) {
    suggestions.push(
      `${LOCUS_BY_KEY[worstCarrier[0]].name} carriers are at ${Math.round(
        worstCarrier[1] * 100,
      )}%. Start pairing carriers only to confirmed-clear dogs, and keep the clear puppies.`,
    );
  }

  // Which goal is furthest from being met?
  let worstGoal: { label: string; gap: number } | null = null;
  for (const trait of watched) {
    const goal = project.standard.traitGoals[trait];
    const now = snapshot.traitAverages[trait];
    if (!goal || now === undefined) continue;
    const def = TRAITS[trait];
    if (def.logScale) continue;
    const target =
      goal.mode === 'higher' ? 88 : goal.mode === 'lower' ? 12 : ((goal.preferredLow ?? 50) + (goal.preferredHigh ?? 50)) / 2;
    const gap = Math.abs(now - target) * (goal.priority / 4);
    if (!worstGoal || gap > worstGoal.gap) worstGoal = { label: def.label, gap };
  }
  if (worstGoal && worstGoal.gap > 8) {
    suggestions.push(`${worstGoal.label} is the goal you are furthest from. Make it the priority next generation.`);
  }

  if (population.length < 4) {
    suggestions.push('Your breeding population is very small. Keep more puppies, or bring in outside dogs, before you lose options entirely.');
  }

  if (suggestions.length === 0) {
    suggestions.push('Nothing urgent. Keep selecting on your highest-priority goals and watch that inbreeding does not creep up.');
  }

  const headline =
    meetDelta === null
      ? `Generation ${snapshot.generation} established.`
      : meetDelta > 2
        ? `Generation ${snapshot.generation} made real progress.`
        : meetDelta < -2
          ? `Generation ${snapshot.generation} lost ground.`
          : `Generation ${snapshot.generation} held steady.`;

  return { generation: snapshot.generation, headline, lines, suggestions, snapshot, previous };
}

// ---------------------------------------------------------------------------
// Breed establishment
// ---------------------------------------------------------------------------

export interface EstablishmentCriterion {
  label: string;
  met: boolean;
  detail: string;
}

export interface EstablishmentStatus {
  established: boolean;
  /** 0-100, how close the project is to a stable breed. */
  standardisation: number;
  criteria: EstablishmentCriterion[];
}

/**
 * Is this a breed yet? One outstanding dog proves nothing — what matters is a
 * population that reliably reproduces itself without falling apart.
 */
export function assessEstablishment(project: Project): EstablishmentStatus {
  // A one-dog project is not trying to become a breed, so none of the
  // population measures below mean anything for it. It has its own scorecard.
  if (project.goal === 'oneDog') return assessQuest(project);

  const snapshot = takeSnapshot(project);
  const population = breedingPopulation(project);

  const affected = activeDogs(project).filter((d) =>
    Object.entries(d.genotype).some(
      ([k, pair]) => LOCUS_BY_KEY[k]?.category === 'disease' && pair[0] === 'm' && pair[1] === 'm',
    ),
  ).length;
  const affectedRate = activeDogs(project).length ? affected / activeDogs(project).length : 0;

  // Set to be a genuine achievement that a thoughtful player reaches somewhere
  // around generation ten, rather than a perfectionist's checklist that almost
  // nobody completes. Reaching it is not the end — the project continues.
  const criteria: EstablishmentCriterion[] = [
    {
      label: 'At least seven generations bred',
      met: project.generation >= 7,
      detail: `Currently on generation ${project.generation}.`,
    },
    {
      label: '72% of adults meet your standard',
      met: snapshot.percentMeetingStandard >= 72,
      detail: `Currently ${Math.round(snapshot.percentMeetingStandard)}%.`,
    },
    {
      label: 'Average inbreeding below 13%',
      met: snapshot.averageCoi < 0.13,
      detail: `Currently ${(snapshot.averageCoi * 100).toFixed(1)}%.`,
    },
    {
      label: 'At least two separate family lines',
      met: snapshot.familyLines >= 2,
      detail: `Currently ${snapshot.familyLines}.`,
    },
    {
      label: 'At least six breeding adults',
      met: population.length >= 6,
      detail: `Currently ${population.length}.`,
    },
    {
      label: 'Serious inherited disease under 8%',
      met: affectedRate < 0.08,
      detail: `Currently ${Math.round(affectedRate * 100)}% of your dogs are affected by something.`,
    },
    {
      label: 'Effective founder number of three or more',
      met: snapshot.effectiveFounders >= 3,
      detail: `Currently ${snapshot.effectiveFounders.toFixed(1)}.`,
    },
  ];

  const met = criteria.filter((c) => c.met).length;
  return {
    established: met === criteria.length,
    standardisation: Math.round((met / criteria.length) * 100),
    criteria,
  };
}

/**
 * ONE DOG, NOT A BREED
 *
 * Some projects are not about founding anything. The player wants a single
 * animal: that colour, those markings, a ring tail, blue eyes. So the
 * scorecard is a shopping list instead of a population report.
 *
 * Each line is one wish. A line is ticked as soon as ANY dog in the project
 * has it — which is the useful thing to know, because it tells you the gene
 * is in your kennel and the job is now to get them all into one animal. The
 * project is finished when a single dog has the lot.
 */
export function assessQuest(project: Project): EstablishmentStatus {
  const all = Object.values(project.dogs);
  // Only dogs old enough for their adult size and temperament to be real.
  // A six-week-old puppy's numbers are a guess, and a win built on a guess
  // would be taken away again a few months later.
  const grown = all.filter((d) => ageMonths(d, project.month) >= 12);

  // The list of wishes does not depend on which dog we look at, so any dog
  // will do to read the shape of the standard off.
  const shape = all.length ? scoreDog(all[0], project.standard).breakdown : [];
  if (shape.length === 0) {
    return { established: false, standardisation: 0, criteria: [] };
  }

  const scored = grown.map((dog) => ({ dog, score: scoreDog(dog, project.standard) }));

  // Has anyone actually done it?
  //
  // It has to be a dog the player BRED. Buying in an Australian Shepherd that
  // is already a blue-eyed merle is not making one, and without this a
  // project could be finished before its first litter.
  const winner = scored.find((x) => x.score.meetsStandard && x.dog.sireId && x.dog.damId);
  if (winner && !project.foundDogId) project.foundDogId = winner.dog.id;

  // Once a dog has done it, the list is about that dog and nobody else. A
  // wish list crediting four different dogs, next to a card saying "Ophelia
  // is the dog", would leave a player wondering which to believe.
  if (winner) {
    return {
      established: true,
      standardisation: 100,
      criteria: winner.score.breakdown.map((row) => ({
        label: row.label,
        // The standard's own bar: inside the range you said you would accept.
        // Being inside the narrower range you PREFERRED is better than that,
        // and worth saying out loud.
        met: row.score >= 0.35,
        detail:
          row.score >= GOAL_HIT
            ? `${winner.dog.name}: ${row.actual}.`
            : `${winner.dog.name}: ${row.actual} — inside what you said you would accept, not what you preferred.`,
      })),
    };
  }

  const criteria: EstablishmentCriterion[] = shape.map((row) => {
    const holders = scored.filter(
      (x) => (x.score.breakdown.find((b) => b.key === row.key)?.score ?? 0) >= GOAL_HIT,
    );
    // Name one of the player's own dogs where there is one: "Rosehip has it"
    // reads very differently from "the Aussie you bought has it".
    const holder = holders.find((x) => x.dog.sireId && x.dog.damId) ?? holders[0];
    const own = holder && holder.dog.sireId && holder.dog.damId;
    return {
      label: row.label,
      met: !!holder,
      detail: holder
        ? `${holder.dog.name} has it (${holder.score.breakdown.find((b) => b.key === row.key)?.actual})${
            own ? '' : ' — brought in, not bred'
          }.`
        : 'Nobody in the kennel has this yet.',
    };
  });

  // Progress counts the best dog the player bred.
  const bestOwn = scored
    .filter((x) => x.dog.sireId && x.dog.damId)
    .reduce<{ dog: Dog; score: ReturnType<typeof scoreDog> } | null>(
      (top, x) => (!top || x.score.goalsHit > top.score.goalsHit ? x : top),
      null,
    );
  // Only your own dogs move the bar. Founders that happen to tick a box are
  // shown on the wish list as "brought in, not bred", but a project cannot
  // read 95% before a single litter has been born.
  const raw =
    bestOwn && bestOwn.score.goalsTotal > 0
      ? Math.round((bestOwn.score.goalsHit / bestOwn.score.goalsTotal) * 100)
      : 0;
  // Held below 100 until a dog of your own actually has the lot.
  return { established: false, standardisation: Math.min(raw, 95), criteria };
}

/** The dog that has come closest to a one-dog project's wish list. */
export function closestDog(project: Project): { dog: Dog; goalsHit: number; goalsTotal: number } | null {
  type Row = { dog: Dog; goalsHit: number; goalsTotal: number };
  let best: Row | null = null;
  let bestOwn: Row | null = null;
  for (const dog of Object.values(project.dogs)) {
    if (ageMonths(dog, project.month) < 12) continue;
    const score = scoreDog(dog, project.standard);
    if (score.goalsTotal === 0) continue;
    const row = { dog, goalsHit: score.goalsHit, goalsTotal: score.goalsTotal };
    if (!best || score.goalsHit > best.goalsHit) best = row;
    if (dog.sireId && dog.damId && (!bestOwn || score.goalsHit > bestOwn.goalsHit)) bestOwn = row;
  }
  // A dog you bred is the one worth showing; a founder only until then.
  return bestOwn ?? best;
}

/**
 * A quick health check the player can see at any time, without waiting for a
 * generation to end.
 */
export function populationWarnings(project: Project): string[] {
  const warnings: string[] = [];
  const population = breedingPopulation(project);
  if (population.length === 0) return ['You have no dogs old enough to breed.'];

  const males = population.filter((d) => d.sex === 'M').length;
  const females = population.filter((d) => d.sex === 'F').length;
  if (males === 0) warnings.push('You have no breeding males. Find an outside stud before your females age out.');
  if (females === 0) warnings.push('You have no breeding females. Without one, the project cannot continue.');

  for (const dog of population) {
    const influence = ancestorInfluenceFor(project, dog.id);
    if (influence > 0.38 && dog.offspringIds.length > 0) {
      warnings.push(
        `${Math.round(influence * 100)}% of your breeding population already descends from ${dog.name}. Continued use of this line will reduce your future mating options.`,
      );
    }
  }

  const snapshot = takeSnapshot(project);
  if (snapshot.averageCoi > 0.12) {
    warnings.push(
      `Average inbreeding across your breeding dogs is ${(snapshot.averageCoi * 100).toFixed(
        1,
      )}%. Fertility and lifespan are already being affected.`,
    );
  }

  return warnings;
}

// ---------------------------------------------------------------------------
// Where the population falls short of the standard
// ---------------------------------------------------------------------------

export interface GoalGap {
  key: string;
  label: string;
  /** Plain-language statement of the shortfall. */
  text: string;
  /** How far off, scaled by how much the player said they care. */
  severity: number;
  direction: 'up' | 'down' | 'mixed';
}

function goalCentre(goal: { mode: string; preferredLow?: number; preferredHigh?: number }): number {
  if (goal.mode === 'higher') return 90;
  if (goal.mode === 'lower') return 10;
  return ((goal.preferredLow ?? 50) + (goal.preferredHigh ?? 50)) / 2;
}

function rangeText(goal: { mode: string; preferredLow?: number; preferredHigh?: number }, unit = ''): string {
  if (goal.mode === 'higher') return 'as high as possible';
  if (goal.mode === 'lower') return 'as low as possible';
  return `${goal.preferredLow}–${goal.preferredHigh}${unit}`;
}

/**
 * Every goal the player cares about, ranked by how badly the breeding
 * population is missing it. This is the single most useful list in the game:
 * it is what the outside-dog search sorts by, and what the expert reads first.
 */
export function goalGaps(project: Project): GoalGap[] {
  const population = breedingPopulation(project);
  if (population.length === 0) return [];
  const standard = project.standard;
  const gaps: GoalGap[] = [];
  const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;

  for (const [key, goal] of Object.entries(standard.traitGoals)) {
    if (!goal || goal.priority < 2) continue;
    const trait = key as PolyTrait;
    const def = TRAITS[trait];

    if (def.logScale) {
      const avg = mean(population.map((d) => sizeToPounds(d.observed.size)));
      const low = goal.preferredLow ?? 0;
      const high = goal.preferredHigh ?? 999;
      if (avg >= low && avg <= high) continue;
      const off = avg < low ? low - avg : avg - high;
      gaps.push({
        key,
        label: def.label,
        text: `${avg < low ? 'bigger' : 'smaller'} dogs — averaging ${avg.toFixed(0)} lb, aiming for ${low}–${high} lb`,
        severity: (off / Math.max(5, (low + high) / 2)) * 100 * (goal.priority / 4),
        direction: avg < low ? 'up' : 'down',
      });
      continue;
    }

    const avg = mean(population.map((d) => d.observed[trait]));
    const centre = goalCentre(goal);
    const inRange =
      goal.mode === 'range'
        ? avg >= (goal.preferredLow ?? 0) && avg <= (goal.preferredHigh ?? 100)
        : Math.abs(avg - centre) < 12;
    if (inRange) continue;

    const direction = avg < centre ? 'up' : 'down';
    gaps.push({
      key,
      label: def.label,
      text: `${direction === 'up' ? 'more' : 'less'} ${def.label.toLowerCase()} — averaging ${Math.round(avg)}, aiming for ${rangeText(goal)}`,
      severity: Math.abs(avg - centre) * (goal.priority / 4),
      direction,
    });
  }

  for (const [key, goal] of Object.entries(standard.derivedGoals)) {
    if (!goal || goal.priority < 2) continue;
    const derived = key as DerivedKey;
    const avg = mean(population.map((d) => resolveCoat(d.genotype, sizeToPounds(d.observed.size))[derived]));
    const centre = goalCentre(goal);
    const inRange =
      goal.mode === 'range'
        ? avg >= (goal.preferredLow ?? 0) && avg <= (goal.preferredHigh ?? 100)
        : Math.abs(avg - centre) < 12;
    if (inRange) continue;
    const direction = avg < centre ? 'up' : 'down';
    gaps.push({
      key,
      label: DERIVED_LABEL[derived],
      text: `${direction === 'up' ? 'more' : 'less'} ${DERIVED_LABEL[derived].toLowerCase()} — averaging ${Math.round(avg)}, aiming for ${rangeText(goal)}`,
      severity: Math.abs(avg - centre) * (goal.priority / 4),
      direction,
    });
  }

  if (standard.coatGoal && standard.coatGoal.priority >= 2) {
    const hits = population.filter((d) =>
      standard.coatGoal!.kinds.includes(resolveCoat(d.genotype, sizeToPounds(d.observed.size)).kind),
    ).length;
    const share = hits / population.length;
    if (share < 0.75) {
      gaps.push({
        key: 'coatKind',
        label: 'Coat type',
        text: `the right coat type — only ${Math.round(share * 100)}% of your breeding dogs have it`,
        severity: (1 - share) * 60 * (standard.coatGoal.priority / 4),
        direction: 'mixed',
      });
    }
  }

  return gaps.sort((a, b) => b.severity - a.severity);
}
