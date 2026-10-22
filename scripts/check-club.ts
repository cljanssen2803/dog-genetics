/**
 * Is the breed club a real choice yet?
 *
 * Before: resisting was +14 reputation on a guarantee against following's +8
 * plus a moved goalpost, so holding the line was strictly better every time.
 * Now following opens the club's stud book, and can be undone. This checks
 * both of those actually happen.
 *
 *   npx tsx --tsconfig tsconfig.app.json scripts/_club.ts
 */

import { createProject, recordGeneration } from '../src/game/project';
import { HEARTHDOG } from '../src/engine/standard';
import { afterGenerationClosed, answerClub, dropFashion, droppableFashions } from '../src/game/club';

function projectWithProposal(seed: number) {
  const project = createProject({ name: 'Hearthdog', standard: structuredClone(HEARTHDOG), seed });
  for (let i = 0; i < 12; i++) {
    recordGeneration(project);
    const { proposal } = afterGenerationClosed(project);
    if (proposal) return { project, proposal };
  }
  return null;
}

const found = projectWithProposal(42) ?? projectWithProposal(7) ?? projectWithProposal(99);
if (!found) {
  console.log('no proposal arrived in 12 generations');
} else {
  const { project, proposal } = found;
  console.log(`proposal: "${proposal.title}" (${proposal.flavour})`);

  const before = {
    standard: JSON.stringify(project.standard),
    candidates: project.candidates.length,
    reputation: project.reputation ?? 0,
  };

  const message = answerClub(project, proposal, true);
  console.log(`\nfollowing it says:\n  ${message}`);
  console.log(`  reputation ${before.reputation} -> ${project.reputation}`);
  console.log(`  outside dogs on offer ${before.candidates} -> ${project.candidates.length}`);
  const gift = project.candidates[project.candidates.length - 1];
  console.log(`  gift dog: ${gift ? `${gift.name}, ${gift.breedLabel}` : 'NONE — the reward did not arrive'}`);
  console.log(`  standard changed: ${JSON.stringify(project.standard) !== before.standard}`);

  const droppable = droppableFashions(project);
  console.log(`\ncan it be taken back? ${droppable.length === 1 ? 'yes' : 'NO — the player is stuck with it'}`);
  if (droppable.length) {
    console.log(`  ${dropFashion(project, droppable[0].id)}`);
    console.log(`  standard back to what it was: ${JSON.stringify(project.standard) === before.standard}`);
    console.log(`  reputation kept: ${project.reputation}`);
  }
}

// And a one-dog chase should never hear from a club at all.
const quest = createProject({ name: 'Q', standard: structuredClone(HEARTHDOG), seed: 5, goal: 'oneDog' });
for (let i = 0; i < 12; i++) recordGeneration(quest);
const q = afterGenerationClosed(quest);
console.log(`\none-dog chase gets a club proposal: ${q.proposal ? 'YES — it should not' : 'no'}`);
