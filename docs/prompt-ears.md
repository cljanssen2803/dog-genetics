# Image prompt: the ten ears

One fixed prompt. The ONLY thing that changes between images is the last
line, `THIS EAR:`. Paste the block, swap that one line, ten times.

---

## The prompt

```
A single dog ear, drawn as a detailed black-and-white pencil illustration
on a plain pure-white background.

STYLE: fine graphite pencil rendering. A bold, clean, solid black outline
around the whole shape. Inside the outline the ear is WHITE, shaded only
with soft pencil grey to show form, fur direction and the fold of the
cartilage. No colour. No background, no shadow on the ground, no frame,
no text, no watermark. The look should match a careful field-guide
illustration.

VIEW: side profile, as seen on a dog facing to the RIGHT. Draw the NEAR
ear only - the one on the viewer's side of the head. Not both ears, not a
head, not a dog. Just the one ear.

FRAMING: the ear fills about 90% of the image height and is centred
horizontally. The cut edge where the ear would meet the skull must be a
clean, roughly straight edge touching the edge of the frame named below -
not tapered to a point, not rounded off, not floating in the middle.

THIS EAR: <<< ONE LINE FROM THE LIST BELOW >>>
```

---

## The ten lines

Replace `THIS EAR:` with exactly one of these.

**erect**
```
THIS EAR: base at the BOTTOM edge of the image, ear rising upward. A tall, pointed, fully upright ear like a German Shepherd's - broad at the base, tapering to a sharp tip, standing straight up, short fur, visible hair inside the ear opening.
```

**semi**
```
THIS EAR: base at the BOTTOM edge of the image, ear rising upward. A mostly upright ear whose top third tips forward and over, like a Collie's - standing firm at the base, folding softly near the tip.
```

**button**
```
THIS EAR: base at the BOTTOM edge of the image, ear rising upward. A small ear that stands at the base then folds sharply forward and down, the flap covering the ear opening, like a Jack Russell's.
```

**bat**
```
THIS EAR: base at the BOTTOM edge of the image, ear rising upward. A very large, wide, rounded upright ear like a French Bulldog's or a Corgi's - broad and tall with a rounded top, standing straight up.
```

**rose**
```
THIS EAR: base at the BOTTOM edge of the image, ear rising upward. A small ear folded back and outward so the inside surface shows, like a Greyhound's or a Bulldog's - low, neat, curled back against the skull.
```

**round**
```
THIS EAR: base at the BOTTOM edge of the image, ear rising upward. A small, thick, rounded upright ear like a Chow's - heavily furred, blunt and bear-like, barely tapering.
```

**drop**
```
THIS EAR: base at the TOP edge of the image, ear hanging downward. A medium pendant ear hanging flat against the cheek, like a Labrador's - smooth, slightly rounded at the tip.
```

**shortdrop**
```
THIS EAR: base at the TOP edge of the image, ear hanging downward. A short, neat pendant ear that hangs only as far as the jaw, like a Beagle's - rounded tip, lying close to the head, short fur.
```

**hound**
```
THIS EAR: base at the TOP edge of the image, ear hanging downward. A very long, heavy pendant ear hanging well past the jaw, like a Bloodhound's - loose, soft, slightly folded along its length.
```

**spaniel**
```
THIS EAR: base at the TOP edge of the image, ear hanging downward. A long pendant ear covered in flowing feathered fur, like a Cocker Spaniel's - wavy hair hanging well below the leather itself.
```

---

## Where they go

```
C:\Users\court\OneDrive\Desktop\Sprite Kit\ears\
```

Named `erect.png`, `semi.png`, `button.png`, `bat.png`, `rose.png`,
`round.png`, `drop.png`, `shortdrop.png`, `hound.png`, `spaniel.png`.

---

## Why the framing rules are fussy

The code finds the attachment point by itself: bottom-centre of the
drawing for a standing ear, top-centre for a hanging one. That only works
if the cut edge really is at that edge of the frame. An ear drawn floating
mid-canvas, or tapered to a point at its base, has to be measured by hand -
which is how the old set ended up with ten different hand-tuned anchors,
scales and rotations, one of them drawn nearly as tall as a whole dog.

"Fills 90% of the height" matters for the same reason: every ear then
arrives the same size, and the true size of each is set once in code from
anatomy rather than reverse-engineered from the picture.
