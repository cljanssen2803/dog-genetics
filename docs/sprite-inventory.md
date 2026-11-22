# What goes in the sprite folder

Every graphic the renderer loads, what exists, and what is still to make.
Written 22 Nov 2026, after the Sprite Kit bodies landed.

The renderer reads everything from `public/sprites/`. A file missing from
there is a crash, so all 69 slots are filled today - but many are filled
with the OLD artwork, which no longer matches the new bodies.

---

## 1. Bodies - 35 slots - essentially DONE

Drawn earless and tailless on purpose, so ears and tails can be swapped
from the genes. White on white, with the artist's shading in grey; the
converter turns that into a cut-out.

**26 build bodies**
sighthound · tallHound · greyhound · pointer · hound · shepherd · terrier ·
retriever · spitz · egg · bully · wrinkle · jowl · heavy · bull · spaniel ·
plush · mountain · roughHound · silkyHound · softWavy · lowSmooth ·
lowHeavy · lowWire · flatLong · basset

**9 coat bodies**
smooth · silky · long · double · wire · wavy · curly · corded · hairless

| | count |
|---|---|
| New kit, converted and measured | 33 |
| Still to source: **jowl**, **retriever** | 2 |

Older versions of jowl and retriever exist and convert cleanly, so these
two are a nice-to-have, not a blocker.

### The five with ears already drawn on
basset · spaniel · lowWire · lowHeavy · softWavy

These cannot wear ears from the genes - whatever ear a dog inherits, these
bodies will show the ear the artist drew. Three are forgivable (a basset,
a spaniel and a wire dachshund nearly always have that ear anyway).
**lowHeavy** and **softWavy** are the two worth redrawing earless.

`flatLong` is a sixth special case: no ear is drawn, but the head is buried
under floor-length coat, so there is nowhere to attach one either.

---

## 2. Ears - 10 slots - ALL NEED REDRAWING

erect · semi · button · drop · rose · bat · hound · spaniel · round · shortdrop

The ten in the folder are flat vector shapes: smooth gradients, no outline,
no pencil grain. The new bodies are pencil drawings with a bold black
outline. Stuck together they look like a sticker on a drawing.

Each one is a single ear, near side, facing right, to sit at the body's ear
point. Same white-on-white treatment as the bodies.

---

## 3. Tails - 14 slots - ALL NEED REDRAWING

full · bob · screw · whip · plume · sickle · curled · brush · curlfluff ·
bobfluff · bushy · otter · flag · sabre

Same problem as the ears, same fix. Each is one tail rooted at its left
end, to sit at the body's tail point.

---

## 4. Markings - 10 slots - SHOULD NOT BE DRAWN AT ALL

brindle · collar · extended · extreme · irish · merle · patches · piebald ·
tan · ticking

These are not pictures of a dog, they are masks: a shape painted over the
body in a colour taken from the genes. The ten that exist are drawn on one
generic dog and stretched to fit whatever body is underneath.

That was tolerable when every body was the same shape. It is not any more:
the set now runs from a greyhound at 1.67 body lengths to a dachshund at
2.96, and a tan-point mask stretched across a dachshund puts the tan
points nowhere near its feet.

**Recommendation: compute these instead of drawing them.** A marking is
defined by WHERE it falls on the dog - feet, chest, blaze, saddle, muzzle -
and the measuring tools already find those landmarks on each body. Computed
markings would fit every body exactly, cost no artwork, and add nothing to
the download. This is the one category where more art is the wrong answer.

---

## 5. Eyes and noses - no artwork needed

The renderer does not load an eye sprite. It paints a dot at a coordinate,
which is how a blue-eyed dog gets blue eyes. Nothing to draw.

---

## 6. Two coordinate tables - not graphics, but required

Both were measured by hand against the old bodies and are stale.

| table | holds | per body | status |
|---|---|---|---|
| `RIG` | where the ear and the tail attach | 2 points | **generated** by `scripts/measure-rig.mjs` |
| `FACE` | where the eye and the nose sit | 2 points | still hand-measured, needs the same treatment |

The new bodies have eyes and noses drawn into the artwork, which the old
ones did not. Either the renderer stops painting its own and tints the
drawn ones, or it paints over them. That decision has to be made before
`FACE` is regenerated.

---

## The short version

| category | slots | ready | to make |
|---|---|---|---|
| bodies | 35 | 33 | 2 (+2 earless redraws) |
| ears | 10 | 0 | **10** |
| tails | 14 | 0 | **14** |
| markings | 10 | 0 | 0 - compute them |
| eyes/noses | 0 | - | - |

**Ears and tails are the whole remaining art job: 24 graphics.**
