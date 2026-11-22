/**
 * THE ASSISTANT
 *
 * Three hand-holding helpers that turn the game's own analysis into things
 * you can tap:
 *
 *   planGeneration  — the best set of pairings for the whole kennel, one per
 *                     female, spread across sires so no single dog floods
 *                     the gene pool.
 *   triageLitter    — a recommended Keep / Wait / Pet home for every puppy in
 *                     a litter, with the reason.
 *   nextStep        — the one thing to do now.
 *
 * None of these do anything by themselves. They recommend; the player taps.
 */

import { type Dog, ageMonths, breedingEligibility } from '../engine/dog';
import { colourGenesFor, colourGoal, geneGoals, scoreDog } from '../engine/standard';
import { geneticHealthFlags } from '../engine/phenotype';
import {
  type Litter,
  type Project,
  activeDogs,
  breedingPopulation,
  kennelCount,
  placementFit,
  puppiesOf,
  takeSnapshot,
} from './project';
import { type PairingPreview, previewPairing } from './matchmaking';
import { type ClubProposal, pendingProposal } from './club';

// ---------------------------------------------------------------------------
// Plan the generation
// ---------------------------------------------------------------------------

export interface PlannedPairing {
  dam: Dog;
  sire: Dog;
  preview: PairingPreview;
  /** One line: why this pair, in plain words. */
  reason: string;
  /**
   * A second opinion: the mate that keeps the gene pool widest while still
   * moving the kennel forward. Present only when it is a genuinely different
   * choice from the best-for-score sire. The player picks.
   */
  alternative?: { sire: Dog; preview: PairingPreview; reason: string };
}

export interface GenerationPlan {
  pairings: PlannedPairing[];
  /** Females left out, and why. */
  skipped: { dog: Dog; why: string }[];
  /** Puppies these litters are likely to add, against the space you have. */
  expectedPuppies: number;
  spaceLeft: number;
}

/**
 * The best-for-diversity mate for a dam: lowest inbreeding and least-used
 * sire among the options that still pass on nearly as much as the top
 * choice. Nothing is returned when the top choice is already the widest.
 */
function diversityOption(
  top: { dam: Dog; sire: Dog; preview: PairingPreview },
  options: { dam: Dog; sire: Dog; preview: PairingPreview }[],
): PlannedPairing['alternative'] {
  const rivals = options.filter(
    (o) => o.dam.id === top.dam.id && o.sire.id !== top.sire.id && o.preview.meanBreedingValue >= top.preview.meanBreedingValue - 10,
  );
  if (rivals.length === 0) return undefined;
  const width = (o: { sire: Dog; preview: PairingPreview }) =>
    -o.preview.coi * 100 - o.preview.sireInfluence * 30 - Math.min(6, o.sire.littersProduced) + o.preview.diversityGain * 10;
  const best = rivals.reduce((a, b) => (width(b) > width(a) ? b : a));
  // Only worth offering if it is clearly wider than the top choice.
  if (width(best) < width(top) + 1.5) return undefined;
  const lines = best.preview.sharedAncestorNames.length === 0 ? 'no shared ancestors' : `fewer shared ancestors`;
  return {
    sire: best.sire,
    preview: best.preview,
    reason: `Best for diversity: inbreeding ${(best.preview.coi * 100).toFixed(1)}% (vs ${(top.preview.coi * 100).toFixed(1)}%), ${lines}, average puppy ${Math.round(best.preview.meanScore)}. Keeps more family lines open for later.`,
  };
}

function shiftWords(p: PairingPreview): string {
  const ups = p.improvements.slice(0, 2).map((s) => s.label.toLowerCase());
  return ups.length ? `should lift ${ups.join(' and ')}` : 'holds what you have';
}

export function planGeneration(project: Project): GenerationPlan {
  const inWhelp = new Set(project.pregnancies.map((p) => p.damId));
  const eligible = activeDogs(project).filter(
    (d) => breedingEligibility(d, project.month, project.lastLitter[d.id]).eligible && !inWhelp.has(d.id),
  );
  const dams = eligible.filter((d) => d.sex === 'F');
  const sires = eligible.filter((d) => d.sex === 'M');
  const skipped: { dog: Dog; why: string }[] = [];

  if (sires.length === 0) {
    return { pairings: [], skipped: dams.map((dog) => ({ dog, why: 'no eligible male in the kennel' })), expectedPuppies: 0, spaceLeft: project.kennelCapacity - kennelCount(project) };
  }

  // Every usable combination, best first.
  const options: { dam: Dog; sire: Dog; preview: PairingPreview }[] = [];
  for (const dam of dams) {
    for (const sire of sires) {
      const preview = previewPairing(project, sire, dam);
      if (preview.verdict === 'Do not breed') continue;
      options.push({ dam, sire, preview });
    }
  }
  // Rank by what the puppies would pass on as much as by how they would look:
  // a designer cross is won by carriers, and the phenotype average hides them.
  // A sire that has already fathered a lot, or already sits under most of the
  // kennel, is marked down so the gene pool does not narrow to one stud.
  const worth = (o: { sire: Dog; preview: PairingPreview }) =>
    0.5 * o.preview.meanScore +
    0.5 * o.preview.meanBreedingValue -
    Math.min(8, o.sire.littersProduced * 1.5) -
    Math.max(0, o.preview.sireInfluence - 0.2) * 40 -
    o.preview.coi * 60;
  options.sort((a, b) => worth(b) - worth(a));

  // Greedy: take the best option for each dam, but no sire more than twice
  // in a season — a kennel built on one stud runs out of unrelated mates.
  const sireUse = new Map<string, number>();
  const chosen: PlannedPairing[] = [];
  const damsDone = new Set<string>();
  for (const o of options) {
    if (damsDone.has(o.dam.id)) continue;
    if ((sireUse.get(o.sire.id) ?? 0) >= 2) continue;
    damsDone.add(o.dam.id);
    sireUse.set(o.sire.id, (sireUse.get(o.sire.id) ?? 0) + 1);
    const risky = o.preview.verdict === 'Risky pairing' ? ' Some risk — read the preview.' : '';
    chosen.push({
      dam: o.dam,
      sire: o.sire,
      preview: o.preview,
      reason: `Best for score: average puppy ${Math.round(o.preview.meanScore)}, passing on ${Math.round(o.preview.meanBreedingValue)}, inbreeding ${(o.preview.coi * 100).toFixed(1)}%, ${shiftWords(o.preview)}.${risky}`,
      alternative: diversityOption(o, options),
    });
  }
  for (const dam of dams) {
    if (!damsDone.has(dam.id)) skipped.push({ dog: dam, why: 'every available male is too closely related' });
  }

  // Never breed backwards: a litter whose puppies would pass on less than
  // the kennel already has is space wasted, however nice the dam. The single
  // best pairing is always allowed, so a weak kennel can still move.
  // The bar is the better half of the kennel, not the whole of it — the
  // whole includes the dogs you are trying to breed past.
  // Except in a one-dog chase. There the dog carrying the gene you need is
  // very often a poor dog in every other way, and refusing to breed it would
  // throw away the only copy of the thing you are after.
  const adultBvs = breedingPopulation(project).map((d) => scoreDog(d, project.standard, true).total).sort((a, b) => b - a);
  const topHalf = adultBvs.slice(0, Math.max(1, Math.ceil(adultBvs.length / 2)));
  const adultBv = topHalf.length ? topHalf.reduce((t, v) => t + v, 0) / topHalf.length : 0;
  const forward =
    project.goal === 'oneDog'
      ? chosen
      : chosen.filter((p, i) => i === 0 || p.preview.meanBreedingValue >= adultBv - 1);
  for (const p of chosen) {
    if (!forward.includes(p)) skipped.push({ dog: p.dam, why: `her best litter would pass on less (${Math.round(p.preview.meanBreedingValue)}) than the kennel already has (${Math.round(adultBv)})` });
  }

  // Only as many litters as there is room to raise.
  const spaceLeft = project.kennelCapacity - kennelCount(project);
  let expected = 0;
  const fitting: PlannedPairing[] = [];
  for (const p of forward) {
    if (fitting.length > 0 && expected + p.preview.expectedLitterSize > spaceLeft + 10) {
      skipped.push({ dog: p.dam, why: 'not enough kennel space for another litter this season' });
      continue;
    }
    fitting.push(p);
    expected += p.preview.expectedLitterSize;
  }

  return { pairings: fitting, skipped, expectedPuppies: Math.round(expected), spaceLeft };
}

// ---------------------------------------------------------------------------
// Sort the litter
// ---------------------------------------------------------------------------

export type Triage = 'keep' | 'wait' | 'retainNoBreed' | 'pet';

export interface PuppyAdvice {
  dog: Dog;
  choice: Triage;
  reason: string;
  /** For a pet placement, the home that suits the puppy best. */
  placement?: ReturnType<typeof placementFit>[number]['type'];
}

export function triageLitter(project: Project, litter: Litter): PuppyAdvice[] {
  const puppies = puppiesOf(project, litter.id).filter((p) => p.status === 'kennel' && (!p.retention || p.retention === 'wait'));
  if (puppies.length === 0) return [];
  const age = project.month - litter.bornMonth;
  const space = project.kennelCapacity - kennelCount(project);

  // Rank by what each puppy would pass on, not what it looks like today.
  const ranked = puppies
    .map((dog) => {
      const bv = scoreDog(dog, project.standard, true).total;
      const shown = scoreDog(dog, project.standard).total;
      const affected = geneticHealthFlags(dog.genotype).some((f) => f.severity === 'affected');
      return { dog, bv, shown, affected };
    })
    .sort((a, b) => b.bv - a.bv);

  // How many to keep: the best two of a good litter, one of a middling one,
  // never more than the space allows (the kennel is counted with the puppies
  // already in it, so this is extra room beyond them).
  const adultAverage = breedingPopulation(project).length
    ? breedingPopulation(project).reduce((s, d) => s + scoreDog(d, project.standard, true).total, 0) / breedingPopulation(project).length
    : 50;
  // Two from a good litter as a floor, more when the kennel has room to
  // raise them: one extra keeper for every four free spaces.
  // Selection only works if you keep FEW. Two from a litter when it stands
  // alone; one when another litter of the same season is competing for the
  // same spaces — the best of each, and the kennel stays sharp.
  const concurrent = project.litters.filter(
    (l) => l.id !== litter.id && Math.abs(l.bornMonth - litter.bornMonth) <= 3 && puppiesOf(project, l.id).some((d) => d.status === 'kennel' && !d.retention),
  ).length;
  // Chasing one dog is a numbers game: keeping more puppies means more
  // chances that the right combination turns up, and there is no population
  // to keep sharp. Chasing a breed is the opposite — selection only works if
  // you keep few.
  const normalBudget = concurrent > 0 ? 1 : 2;
  const questBudget = concurrent > 0 ? 2 : 3;
  const budget = project.goal === 'oneDog' ? questBudget : normalBudget;
  const keepBudget = Math.max(1, Math.min(budget, puppies.length, space + puppies.length));

  const advice: PuppyAdvice[] = [];
  let kept = 0;
  for (const r of ranked) {
    const better = r.bv - adultAverage;
    if (r.affected) {
      const home = placementFit(r.dog).sort((a, b) => b.fit - a.fit)[0];
      advice.push({ dog: r.dog, choice: 'pet', reason: 'Affected by an inherited condition — a loved pet, not a breeding dog.', placement: home?.type });
      continue;
    }
    if (kept < keepBudget && better >= -2) {
      kept += 1;
      advice.push({
        dog: r.dog,
        choice: 'keep',
        reason: `${kept === 1 ? 'Best' : 'Second best'} breeding value in the litter (${Math.round(r.bv)}), ${better >= 0 ? `${Math.round(better)} above` : 'level with'} your current adults.`,
      });
      continue;
    }
    // "Wait" only makes sense for a young litter with room to keep it: a close
    // call under four months old, when the kennel is not already bursting.
    if (age < 4 && space >= 0 && better >= -6 && kept < keepBudget + 1) {
      advice.push({ dog: r.dog, choice: 'wait', reason: `Close call (${Math.round(r.bv)}). Give it a couple of months for the estimate to settle.` });
      continue;
    }
    const home = placementFit(r.dog).sort((a, b) => b.fit - a.fit)[0];
    advice.push({
      dog: r.dog,
      choice: 'pet',
      reason:
        better >= 0
          ? `A good one (${Math.round(r.bv)}), but you only have room to keep ${keepBudget} and the ones above are better.`
          : `Would not move the breed forward (${Math.round(r.bv)} against adults at ${Math.round(adultAverage)}).`,
      placement: home?.type,
    });
  }
  return advice;
}

// ---------------------------------------------------------------------------
// What next
// ---------------------------------------------------------------------------

/**
 * Genes the project's goal asks for that nobody in the kennel has even one
 * copy of. Until one walks through the door there is no amount of breeding
 * that can produce them, so this is the one piece of advice that outranks
 * "breed this pair".
 */
export function missingColourGenes(project: Project): { locus: string; allele: string; label: string }[] {
  const wanted: { locus: string; allele: string; label: string }[] = [];

  const colour = colourGoal(project.standard);
  if (colour && colour.priority >= 3) wanted.push(...colourGenesFor(colour.text.toLowerCase()));
  for (const gene of geneGoals(project.standard)) {
    if (gene.priority >= 3) wanted.push({ locus: gene.locus, allele: gene.allele, label: gene.label });
  }

  const dogs = activeDogs(project);
  const missing: { locus: string; allele: string; label: string }[] = [];
  for (const g of wanted) {
    if (missing.some((m) => m.locus === g.locus && m.allele === g.allele)) continue;
    const anyone = dogs.some((d) => d.genotype[g.locus]?.includes(g.allele));
    if (!anyone) missing.push({ locus: g.locus, allele: g.allele, label: g.label });
  }
  return missing;
}

export type NextAction =
  | { kind: 'evaluate' }
  | { kind: 'makeRoom'; over: number }
  | { kind: 'breed'; plan: GenerationPlan }
  | { kind: 'advance'; months?: number }
  | { kind: 'outcross'; why: string; carrying?: { locus: string; allele: string }; sex?: 'M' | 'F' }
  | { kind: 'closeGeneration' }
  /** Open one dog's own page. */
  | { kind: 'look'; dogId: string }
  | { kind: 'club'; proposal: ClubProposal }
  | { kind: 'wait' };

export interface NextStep {
  title: string;
  detail: string;
  action: NextAction;
  buttonLabel: string;
}

export function nextStep(project: Project): NextStep {
  // A one-dog chase that has been won. Say so, loudly, before anything else:
  // the whole point of the project has just happened.
  if (project.goal === 'oneDog' && project.foundDogId) {
    const found = project.dogs[project.foundDogId];
    if (found) {
      return {
        title: `${found.name} is the dog`,
        detail: `${found.name} matches every must-have on your list. Found a breed on ${found.name} if you want more like them, or carry on and try to do it again — nothing is taken away from you.`,
        action: { kind: 'look', dogId: found.id },
        buttonLabel: `Go and look at ${found.name}`,
      };
    }
  }

  // The club is waiting on an answer. Nothing else is blocked by it, but a
  // standard in limbo makes every other number provisional.
  const notice = pendingProposal(project);
  if (notice) {
    return {
      title: `The breed club says: ${notice.title.toLowerCase()}`,
      detail: `${notice.text} Follow the fashion and the standard changes; hold your line and it does not.`,
      action: { kind: 'club', proposal: notice },
      buttonLabel: 'Read the notice',
    };
  }

  const dogs = activeDogs(project);
  const over = kennelCount(project) - project.kennelCapacity;
  // Puppies still needing a decision: never decided and at least eight
  // weeks old, or parked on "wait" and now four months old.
  const undecided = dogs.filter((d) => {
    if (!d.litterId) return false;
    const age = ageMonths(d, project.month);
    return (!d.retention && age >= 2) || (d.retention === 'wait' && age >= 4);
  });
  const babies = dogs.filter((d) => d.litterId && !d.retention && ageMonths(d, project.month) < 2);
  const pregnancies = project.pregnancies.length;

  if (undecided.length > 0) {
    return {
      title: `Sort the litter — ${undecided.length} ${undecided.length === 1 ? 'puppy' : 'puppies'} waiting on you`,
      detail: 'Decide who stays and who goes to a pet home. There is a Sort for me button if you would rather be told.',
      action: { kind: 'evaluate' },
      buttonLabel: 'Go to the puppies',
    };
  }
  // A brand-new litter takes you over capacity every time; that is normal.
  // Let them reach eight weeks before anyone is asked to leave.
  if (over > 0 && over > babies.length) {
    const inWhelp = new Set(project.pregnancies.map((p) => p.damId));
    const candidates = dogs
      .filter((d) => ageMonths(d, project.month) >= 4 && !inWhelp.has(d.id))
      .sort((a, b) => scoreDog(a, project.standard, true).total - scoreDog(b, project.standard, true).total)
      .slice(0, over)
      .map((d) => d.name);
    return {
      title: `Make room — ${over} over capacity`,
      detail: `Nobody can be bred while the kennel is over capacity. Lowest breeding value right now: ${candidates.join(', ')}. Place ${over === 1 ? 'one' : over} in a pet home from the dog's Decide tab.`,
      action: { kind: 'makeRoom', over },
      buttonLabel: 'Go to the kennel',
    };
  }
  if (pregnancies > 0 || babies.length > 0) {
    const due = pregnancies > 0 ? Math.max(1, Math.min(...project.pregnancies.map((p) => p.dueMonth - project.month))) : 0;
    const grow = babies.length > 0 ? Math.max(1, 2 - Math.min(...babies.map((d) => ageMonths(d, project.month)))) : 0;
    const months = pregnancies > 0 ? due : grow;
    return {
      title: pregnancies > 0 ? 'Wait for the puppies' : 'Let the puppies grow',
      detail: pregnancies > 0 ? `${pregnancies} litter${pregnancies === 1 ? ' is' : 's are'} on the way.` : 'They are too young to judge. At eight weeks their estimates firm up.',
      action: { kind: 'advance', months },
      buttonLabel: `Advance ${months} month${months === 1 ? '' : 's'}`,
    };
  }

  // A generation is a chapter the player closes. Prompt for it once the
  // chapter has some substance: two litters born and sorted, or one litter
  // and a year gone by.
  const last = project.history.length ? project.history[project.history.length - 1].month : -1;
  const sinceLast = project.litters.filter((l) => l.bornMonth > last);
  const chapterStart = sinceLast.length ? Math.min(...sinceLast.map((l) => l.bornMonth)) : project.month;
  const ripe = sinceLast.length >= 2 || (sinceLast.length === 1 && project.month - chapterStart >= 12);
  if (ripe) {
    return {
      title: `Close out generation ${project.generation}`,
      detail: `${sinceLast.length} litter${sinceLast.length === 1 ? '' : 's'} born and sorted since your last report. Record the generation to see what changed and what to aim at next.`,
      action: { kind: 'closeGeneration' },
      buttonLabel: 'Close out the generation',
    };
  }

  // A colour goal nobody in the kennel can produce: go and find a carrier.
  const missing = missingColourGenes(project);
  if (missing.length > 0) {
    return {
      title: `Find a carrier of ${missing[0].label}`,
      detail: `Your goal asks for ${missing.map((m) => m.label).join(' and ')}, and no dog in the kennel carries ${missing.length === 1 ? 'it' : 'them'} — so no amount of breeding what you have can produce ${missing.length === 1 ? 'it' : 'them'}. Search for an outside dog that must carry it.`,
      action: { kind: 'outcross', why: `No carrier of ${missing[0].label}.`, carrying: { locus: missing[0].locus, allele: missing[0].allele } },
      buttonLabel: 'Find a carrier',
    };
  }

  const plan = planGeneration(project);
  const snapshot = takeSnapshot(project);
  const breeders = breedingPopulation(project);

  // A kennel with only one sex can never produce a litter, however long the
  // player presses Time. Say so plainly: the generic "nothing is ready yet"
  // message at the bottom of this function would be simply untrue, and a
  // player who believes it can sit there for in-game decades.
  const couldBreedOneDay = (sex: Dog['sex']) =>
    dogs.filter((d) => {
      if (d.sex !== sex) return false;
      if (d.breedingRetired || d.retention === 'retainNoBreed') return false;
      const age = ageMonths(d, project.month);
      // Past breeding age, or a female who has had her five litters, will
      // never come back into the pool.
      if (sex === 'F') return age <= 84 && d.littersProduced < 5;
      return age <= 120;
    });

  for (const sex of ['M', 'F'] as const) {
    const word = sex === 'M' ? 'male' : 'female';
    const possible = couldBreedOneDay(sex);
    if (possible.length === 0) {
      return {
        title: `Bring in a ${word}`,
        detail: `No ${word} in your kennel can have a litter, so no puppies are possible however long you wait. Find an outside ${word} and the project carries on from there.`,
        action: { kind: 'outcross', why: `No usable ${word} in the kennel.`, sex },
        buttonLabel: `Find a ${word}`,
      };
    }
    const readyAt = sex === 'F' ? 18 : 12;
    const oldest = Math.max(...possible.map((d) => ageMonths(d, project.month)));
    if (oldest < readyAt) {
      const months = Math.max(1, readyAt - oldest);
      return {
        title: `Wait for your ${word}s to grow up`,
        detail: `Your ${possible.length === 1 ? `only ${word} is` : `${word}s are`} still too young — a ${word} can have its first litter at ${readyAt} months. Nothing else is holding you up.`,
        action: { kind: 'advance', months },
        buttonLabel: `Advance ${months} month${months === 1 ? '' : 's'}`,
      };
    }
  }

  // Fresh blood before the pool closes up, not after: two family lines left,
  // or inbreeding creeping past 8%, and no outsider in the last two years.
  const recentOutsider = dogs.some((d) =>
    (d.events ?? []).some((e) => e.kind === 'arrived' && e.month > 0 && project.month - e.month < 24),
  );
  const narrowing = snapshot.familyLines <= 2 || snapshot.averageCoi > 0.08;
  if (narrowing && !recentOutsider && breeders.length >= 3) {
    return {
      title: 'Bring in an outside dog',
      detail: snapshot.familyLines <= 2 ? 'Only a couple of family lines are left. An unrelated dog now keeps your options open.' : `Inbreeding is at ${(snapshot.averageCoi * 100).toFixed(0)}% and climbing. An unrelated dog resets it.`,
      action: { kind: 'outcross', why: 'The gene pool is narrowing.' },
      buttonLabel: 'Find an outside dog',
    };
  }

  if (plan.pairings.length > 0) {
    const p = plan.pairings[0];
    // One pairing with no real alternative can be bred from the button; a
    // choice between sires deserves the plan screen.
    const direct = plan.pairings.length === 1 && !p.alternative;
    return {
      title: plan.pairings.length === 1 ? `Breed ${p.dam.name} to ${p.sire.name}` : `Breed this season — ${plan.pairings.length} pairings ready`,
      detail: p.alternative && plan.pairings.length === 1 ? `${p.reason} Or ${p.alternative.sire.name}: ${p.alternative.reason.toLowerCase()}` : p.reason,
      action: { kind: 'breed', plan },
      buttonLabel: direct ? 'Breed them' : plan.pairings.length === 1 ? 'Choose the sire' : 'See the plan',
    };
  }
  if (breeders.length < 3 || snapshot.familyLines <= 1 || snapshot.averageCoi > 0.12) {
    const why = breeders.length < 3 ? 'Too few breeding adults.' : snapshot.familyLines <= 1 ? 'Everyone left is related.' : 'Inbreeding is climbing.';
    return {
      title: 'Bring in an outside dog',
      detail: `${why} Fresh blood resets relatedness and gives you mates again.`,
      action: { kind: 'outcross', why },
      buttonLabel: 'Find an outside dog',
    };
  }
  // Nothing to breed, but both sexes are present and usable — so somebody is
  // simply resting or growing. Name them, rather than asserting a reason.
  const waiting = dogs
    .map((d) => ({ dog: d, why: breedingEligibility(d, project.month, project.lastLitter[d.id]).reason }))
    .filter((x) => x.why && ageMonths(x.dog, project.month) >= 2)
    .slice(0, 2);
  return {
    title: 'Move time on',
    detail: waiting.length
      ? `Nothing can be bred this month. ${waiting.map((w) => `${w.dog.name}: ${w.why!.toLowerCase()}`).join('. ')}.`
      : 'Nothing is ready to breed this month.',
    action: { kind: 'advance' },
    buttonLabel: 'Advance time',
  };
}
