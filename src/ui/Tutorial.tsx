/**
 * FIRST-RUN TUTORIAL
 *
 * A short walkthrough that explains the loop in plain language. It does not
 * lock the interface or force a sequence — the player can close it at any
 * point and poke around instead.
 */

import { useState } from 'react';
import { Button, Sheet } from './components';

interface Step {
  title: string;
  body: string[];
  goTo?: string;
  goToLabel?: string;
}

/**
 * The first card has to say what THIS project is, because the two kinds end
 * in completely different places: a breed project is finished when the whole
 * kennel reliably produces the dog, a one-dog chase the moment a single
 * puppy is it. Telling a player in a one-dog chase to go and start one would
 * be the worst possible first sentence.
 */
function firstStep(quest: boolean): Step {
  return {
    title: 'The card tells you what to do',
    body: [
      'The Today screen has one card: Do this next. It reads your kennel and says what the sensible move is — breed, wait, sort a litter, bring in a dog. You can always ignore it.',
      quest
        ? 'You are after ONE dog, not a breed. Your wish list is on the Today screen: each line is ticked as soon as any dog in the kennel has that one thing, and you have finished the moment a single puppy you bred has the lot. There is no population to build and no standard to keep up afterwards.'
        : 'You are building a breed, not a dog: a whole population that reliably produces what you described. That takes seven generations or more, a handful of decisions each. If you only ever wanted ONE dog — a rare colour, blue eyes, an odd tail — there is a "One special dog" project for that instead.',
    ],
  };
}

const STEPS: Step[] = [
  firstStep(false),
  {
    title: 'Breed, wait, sort — that is the loop',
    body: [
      'Breed: pick a parent and a mate (or let the plan pick). Wait: press ⏩ and the puppies arrive. Sort: keep the ones that move you forward, place the rest in good homes.',
      'Every dog shows how many of your goals it hits (the little dots). Watch those climb.',
    ],
    goTo: 'breed',
    goToLabel: 'Show me the Breed tab',
  },
  {
    title: 'Two things can go wrong',
    body: [
      'Space: the kennel is small on purpose, so keeping a puppy means letting someone go.',
      'Inbreeding: every dog bred inside the kennel makes the next generation more related. When the number creeps up, bring in an outside dog. Everything else is detail.',
    ],
  },
];

export function Tutorial({
  onClose,
  onGoTo,
  quest = false,
}: {
  onClose: () => void;
  onGoTo: (tab: string) => void;
  /** True in a one-dog chase, which ends somewhere else entirely. */
  quest?: boolean;
}) {
  const [index, setIndex] = useState(0);
  const steps = quest ? [firstStep(true), ...STEPS.slice(1)] : STEPS;
  const step = steps[index];
  const last = index === steps.length - 1;

  return (
    <Sheet
      open
      onClose={onClose}
      title={step.title}
      subtitle={`${index + 1} of ${steps.length}`}
      footer={
        <div className="flex gap-2">
          {index > 0 && (
            <Button tone="secondary" onClick={() => setIndex((i) => i - 1)}>
              Back
            </Button>
          )}
          <Button
            full
            onClick={() => {
              if (last) onClose();
              else setIndex((i) => i + 1);
            }}
          >
            {last ? 'Start breeding' : 'Next'}
          </Button>
        </div>
      }
    >
      {step.body.map((paragraph, i) => (
        <p key={i} className="text-[14px] leading-relaxed mb-3 text-[var(--text-soft)]">
          {paragraph}
        </p>
      ))}

      {step.goTo && (
        <Button
          tone="secondary"
          full
          small
          className="mt-2"
          onClick={() => {
            onGoTo(step.goTo!);
          }}
        >
          {step.goToLabel}
        </Button>
      )}

      <button onClick={onClose} className="w-full text-center text-[12px] text-[var(--text-faint)] mt-4">
        Skip the tutorial
      </button>
    </Sheet>
  );
}
