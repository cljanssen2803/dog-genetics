# Image prompt: the ten ears

Paste the STYLE block plus ONE ear description per image. Ten images.

The two rules that matter most are the framing ones. They are what let the
code find the attachment point on its own, instead of me measuring ten of
them by hand and getting them wrong.

---

## STYLE (paste this every time)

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
horizontally. [INSERT THE FRAMING LINE FROM THE EAR BELOW]

The cut edge where the ear would meet the skull must be a clean, roughly
straight edge touching that side of the frame - not tapered to a point,
not rounded off, not floating in the middle of the image.
```

---

## The ten ears

Six **stand up** from their base, so their base sits at the bottom:

> FRAMING LINE: *"The base of the ear - where it joins the skull - sits at
> the BOTTOM edge of the image, centred. The ear rises upward from there."*

| file | describe it as |
|---|---|
| `erect` | A tall, pointed, fully upright ear, like a German Shepherd's. Broad at the base, tapering to a sharp tip, standing straight up. Short fur, visible hair inside the ear opening. |
| `semi` | A mostly upright ear whose top third tips forward and over, like a Collie's. Standing at the base, folded softly at the top. |
| `button` | A small ear that stands at the base then folds sharply forward and down, the flap covering the ear opening, like a Jack Russell's. |
| `bat` | A very large, wide, rounded upright ear, like a French Bulldog's or a Corgi's. Broad and tall with a rounded top, standing straight up. |
| `rose` | A small ear folded back and outward so the inside shows, like a Greyhound's or a Bulldog's. Low, neat, curled back against the skull. |
| `round` | A small, thick, rounded upright ear like a Chow's. Heavily furred, blunt and bear-like, barely tapering. |

Four **hang down** from their base, so their base sits at the top:

> FRAMING LINE: *"The base of the ear - where it joins the skull - sits at
> the TOP edge of the image, centred. The ear hangs downward from there."*

| file | describe it as |
|---|---|
| `drop` | A medium pendant ear hanging flat against the cheek, like a Labrador's. Smooth, slightly rounded at the tip. |
| `shortdrop` | A short, neat pendant ear that hangs only to the jaw, like a Beagle's. Rounded tip, close to the head, short fur. |
| `hound` | A very long, heavy pendant ear hanging well past the jaw, like a Bloodhound's. Loose, soft, slightly folded along its length. |
| `spaniel` | A long pendant ear covered in flowing feathered fur, like a Cocker Spaniel's. Wavy hair hanging well below the leather. |

---

## Why the framing rules are there

The code finds the attachment point by itself: for a standing ear it takes
the bottom-centre of the drawing, for a hanging ear the top-centre. That
only works if the cut edge really is at that edge of the frame. An ear
drawn floating in the middle, or tapered to a point at its base, has to be
measured by hand - which is how the old set ended up with ten different
hand-tuned anchors, scales and rotations.

"Fills 90% of the height" matters for the same reason: every ear then
arrives the same size, and the real size of each one is set once in code
from anatomy, not reverse-engineered from the drawing.
