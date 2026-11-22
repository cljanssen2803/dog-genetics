/**
 * A DOG DRAWN FROM ITS NUMBERS
 *
 * The sprite system this is a candidate to replace picks one of about
 * thirty-five finished paintings using a cascade of if/else rules. A dog's
 * build runs continuously from whippety to cobby and arrives on screen as
 * one of two pictures, so ten generations of breeding for a rangier dog
 * changes nothing you can see.
 *
 * Here the outline is geometry. Every measurement is a number the genetics
 * already works out, so the drawing moves when the dog moves.
 *
 * HOW IT IS BUILT
 *
 * Not as a list of outline points — that gives a lumpy, hand-placed look.
 * Instead the dog has a SPINE: a line running from the tip of the nose, over
 * the skull, down the neck, along the back to the base of the tail. At each
 * station along that spine the dog has a thickness ABOVE the line and a
 * thickness BELOW it, and those two are different, which is what lets a
 * deep chest sit under a level back and a belly tuck up behind it.
 *
 * The outline is then the top edge walked forwards and the bottom edge
 * walked back, offset perpendicular to the spine so the neck bend stays
 * round instead of pinching.
 *
 * EVERYTHING IS IN WITHERS UNITS: one unit is the height of the dog at the
 * shoulder, so proportions are written the way a breed standard writes them
 * ("chest reaching to the elbow", "muzzle half the length of the head").
 * The dog faces right and stands on y = 0.
 */

import type { CoatKind } from '../../engine/phenotype';

export interface DogShapeParams {
  /** Adult weight. Sets the final scale, and nothing else. */
  weightLbs: number;
  /** 0 racy and fine, 100 heavy and cobby. */
  substance: number;
  /** 0 flat-faced, 100 long and elegant. */
  muzzle: number;
  /** 0 hanging, 100 fully erect. */
  earSet: number;
  /** 0 clamped low, 100 curled tight over the back. */
  tailSet: number;
  /** 0 normal, 1 a full Dachshund. */
  legShortening: number;
  /** 0 weak topline and straight angles, 100 sound. */
  structure: number;
  coat: CoatKind;
}

export interface DogShape {
  body: string;
  legsFar: string[];
  legsNear: string[];
  tail: string;
  earNear: string;
  earFar: string;
  /** A line along the lower edge of the chest, for shading. */
  chestShade: string;
  eye: Point;
  nose: Point;
  mouth: string;
  viewBox: string;
  /** Height at the withers in drawing units, so callers can scale sensibly. */
  withersHeight: number;
}

type Point = [number, number];
/** One place along the spine: where it is, and how thick the dog is there. */
interface Station {
  x: number;
  y: number;
  /** Distance from the spine to the top of the dog at this point. */
  up: number;
  /** And to the underside. */
  down: number;
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * Math.max(0, Math.min(1, t));
const pt = (x: number, y: number): Point => [x, y];
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/** A smooth path through points. Catmull-Rom turned into cubics. */
function smooth(points: Point[], closed: boolean, tension = 1): string {
  const n = points.length;
  if (n < 2) return '';
  const at = (i: number): Point => (closed ? points[(i + n) % n] : points[Math.max(0, Math.min(n - 1, i))]);

  let d = `M ${points[0][0].toFixed(3)} ${points[0][1].toFixed(3)}`;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const p0 = at(i - 1);
    const p1 = at(i);
    const p2 = at(i + 1);
    const p3 = at(i + 2);
    const c1: Point = [p1[0] + ((p2[0] - p0[0]) / 6) * tension, p1[1] + ((p2[1] - p0[1]) / 6) * tension];
    const c2: Point = [p2[0] - ((p3[0] - p1[0]) / 6) * tension, p2[1] - ((p3[1] - p1[1]) / 6) * tension];
    d += ` C ${c1[0].toFixed(3)} ${c1[1].toFixed(3)}, ${c2[0].toFixed(3)} ${c2[1].toFixed(3)}, ${p2[0].toFixed(3)} ${p2[1].toFixed(3)}`;
  }
  return closed ? `${d} Z` : d;
}

/** Walk a spine's top edge forward and its underside back, as one outline. */
function sheathe(spine: Station[]): Point[] {
  const n = spine.length;
  const normalAt = (i: number): Point => {
    const prev = spine[Math.max(0, i - 1)];
    const next = spine[Math.min(n - 1, i + 1)];
    const dx = next.x - prev.x;
    const dy = next.y - prev.y;
    const len = Math.hypot(dx, dy) || 1;
    // Rotate the tangent a quarter turn: "up" in a side view.
    return [dy / len, -dx / len];
  };

  const top: Point[] = [];
  const bottom: Point[] = [];
  for (let i = 0; i < n; i++) {
    const s = spine[i];
    const [nx, ny] = normalAt(i);
    top.push(pt(s.x + nx * s.up, s.y + ny * s.up));
    bottom.push(pt(s.x - nx * s.down, s.y - ny * s.down));
  }
  return [...top, ...bottom.reverse()];
}

/** How far the coat puffs the outline out. */
const COAT_FLUFF: Record<CoatKind, number> = {
  hairless: -0.01,
  smooth: 0,
  short: 0.008,
  silky: 0.04,
  long: 0.075,
  doubleThick: 0.085,
  wire: 0.042,
  wavyFurnished: 0.065,
  curly: 0.072,
  corded: 0.1,
};

/**
 * How much more the coat shows in each region than it does over the ribs.
 * A thick-coated dog is not evenly furry: it has a ruff round the neck,
 * breeches behind the thigh and a plume on the tail, and those are most of
 * what makes a spitz look like a spitz.
 */
const COAT_RUFF: Record<CoatKind, number> = {
  hairless: 1, smooth: 1, short: 1, silky: 1.4, long: 1.8,
  doubleThick: 2.4, wire: 1.2, wavyFurnished: 1.5, curly: 1.3, corded: 1.6,
};

export function buildDogShape(p: DogShapeParams): DogShape {
  const sub = clamp01(p.substance / 100);
  const muz = clamp01(p.muzzle / 100);
  const earUp = clamp01(p.earSet / 100);
  const tailUp = clamp01(p.tailSet / 100);
  const sound = clamp01(p.structure / 100);
  const dwarf = clamp01(p.legShortening);
  const fluff = COAT_FLUFF[p.coat] ?? 0;

  // ------------------------------------------------------------ the frame
  // Measured off the reference illustrations: a moderate dog is 0.49 deep
  // through the chest and 0.51 in the leg, a mastiff 0.64 and 0.36.
  //
  // Note what is NOT here. A racy dog is not shallow-chested — a greyhound
  // is as deep as a labrador or deeper. What makes it look racy is the huge
  // tuck-up behind the ribs and the fine bone, which are set below. Getting
  // this backwards made every lean dog look starved rather than athletic.
  const chestDepth = lerp(0.47, 0.64, sub);
  const legLength = (1 - chestDepth) * (1 - 0.64 * dwarf);
  const withersY = -(legLength + chestDepth);
  const elbowY = -legLength;

  // Racy dogs are longer in the body, heavy ones shorter-coupled, and a
  // dwarf is longer again because the legs came off rather than the spine.
  const bodyLength = lerp(1.18, 0.9, sub) * (1 + 0.3 * dwarf);
  const withersX = 0.1;
  const croupX = withersX + bodyLength;

  // ------------------------------------------------------------ the spine
  // Half the chest depth is the radius at the shoulder; the spine runs along
  // the middle of the dog, not along its back.
  const chestR = chestDepth * 0.5;
  const backY = withersY + chestR;

  // Shorter and more upright than a first guess suggests: a standing dog
  // carries its head well above the topline, not reaching forward.
  const neckLength = lerp(0.42, 0.3, sub) * lerp(0.9, 1, sound);
  const neckR = lerp(0.085, 0.15, sub);
  const neckRise = 0.82;
  const crestX = withersX - neckLength * 0.42;
  const crestY = backY - neckLength * neckRise * 0.55;
  const pollX = withersX - neckLength * 0.66;
  const pollY = backY - neckLength * neckRise;

  const headLength = lerp(0.34, 0.42, sub) * lerp(0.84, 1.1, muz);
  const skullR = lerp(0.12, 0.195, sub) * lerp(1.16, 0.94, muz);
  const muzzleLength = headLength * lerp(0.26, 0.58, muz);
  const muzzleR = skullR * lerp(0.9, 0.46, muz);
  // Nearly level off the poll; only a heavy, low-headed dog droops.
  const headAngle = lerp(0.14, 0.05, sub);
  const skullX = pollX - headLength * 0.34;
  const skullY = pollY + headLength * 0.34 * headAngle;
  const stopX = skullX - headLength * 0.3;
  const stopY = skullY + headLength * 0.3 * headAngle;
  const noseX = stopX - muzzleLength;
  const noseY = stopY + muzzleLength * lerp(0.08, 0.2, muz);

  // The belly: a deep tuck on a racy dog, almost none on a heavy one.
  const tuck = lerp(0.26, 0.015, sub);
  const loinR = chestR - tuck * 0.5;
  // A sound back is level; a weak one dips behind the withers.
  const dip = lerp(0.055, 0.0, sound);
  const croupR = chestR * lerp(0.86, 0.95, sub);
  const croupY = backY + lerp(0.055, 0.015, sound);

  const spine: Station[] = [
    // The muzzle, from the nose back.
    { x: noseX, y: noseY, up: muzzleR * 0.62, down: muzzleR * 0.74 },
    { x: lerp(noseX, stopX, 0.5), y: lerp(noseY, stopY, 0.5), up: muzzleR * 0.82, down: muzzleR * 0.92 },
    // The stop: where the muzzle meets the skull.
    { x: stopX, y: stopY, up: lerp(muzzleR * 1.15, skullR * 0.9, muz), down: muzzleR * 1.05 },
    // The skull.
    { x: skullX, y: skullY, up: skullR, down: skullR * 0.95 },
    { x: pollX, y: pollY, up: skullR * 0.9, down: skullR * 1.05 },
    // Down the neck. The crest is the thick part.
    { x: crestX, y: crestY, up: neckR * 1.15, down: neckR * 1.5 },
    // The base of the neck, where the forechest juts ahead of the front leg.
    // Without this the chest looks sliced off and the leg hangs from nothing.
    { x: lerp(crestX, withersX, 0.58), y: lerp(crestY, backY, 0.58), up: neckR * 1.25, down: neckR * 2.0 },
    { x: lerp(crestX, withersX, 0.86), y: lerp(crestY, backY, 0.9), up: chestR * 0.8, down: chestR * lerp(0.95, 1.15, sub) },
    // Withers, where the neck becomes the body.
    { x: withersX, y: backY, up: chestR * 0.97, down: chestR * 1.02 },
    // Shoulder and rib cage: the deepest part of the dog.
    { x: withersX + bodyLength * 0.2, y: backY + 0.004, up: chestR * 0.99, down: chestR * 1.03 },
    { x: withersX + bodyLength * 0.42, y: backY + dip, up: chestR * 0.95, down: chestR * 0.99 },
    // Loin: the back narrows and the belly comes up.
    { x: withersX + bodyLength * 0.66, y: backY + dip * 0.6, up: chestR * 0.9, down: loinR },
    { x: withersX + bodyLength * 0.84, y: backY + dip * 0.2, up: croupR * 0.98, down: loinR * 1.04 },
    // Croup and the point of the buttock.
    { x: croupX, y: croupY, up: croupR * 0.92, down: croupR * 1.0 },
    { x: croupX + 0.07, y: croupY + 0.045, up: croupR * 0.62, down: croupR * 0.72 },
  ].map((s, i) => {
    // Stations 4 to 7 are the neck and withers, where the ruff sits.
    const ruff = i >= 4 && i <= 7 ? (COAT_RUFF[p.coat] ?? 1) : 1;
    // The head keeps its shape: a furry dog does not get a furry muzzle.
    const head = i <= 3 ? 0.35 : 1;
    return { ...s, up: s.up + fluff * ruff * head, down: s.down + fluff * 0.8 * ruff * head };
  });

  const outline = sheathe(spine);

  // ------------------------------------------------------------- the legs
  const boneW = (lerp(0.038, 0.095, sub) + fluff * 0.5) * (1 + 0.35 * dwarf);
  const frontX = withersX + bodyLength * 0.14;
  const rearX = croupX - bodyLength * 0.1;

  /**
   * One leg: shoulder or thigh at the top, a joint that bends, a pastern,
   * and a foot. Drawn as a tapering shape so it reads as a limb rather than
   * a plank. `bend` is how far the joint sits behind the top of the leg.
   */
  const buildLeg = (topX: number, topY: number, bend: number, thigh: number): string => {
    const footY = 0;
    // Upper limb, joint, lower limb, pastern, foot. The joint sits behind
    // the top of the leg and the pastern brings the foot back under it,
    // which is what makes a leg read as a leg rather than a plank.
    const jointY = lerp(topY, footY, 0.5);
    const jointX = topX + bend;
    const pasternY = lerp(topY, footY, 0.86);
    const pasternX = topX + bend * 0.45;
    const footX = pasternX + boneW * 0.1;
    const wTop = boneW * thigh;
    const wJoint = boneW * 0.72;
    const wPastern = boneW * 0.58;
    const footLen = boneW * 1.5;
    const front: Point[] = [
      pt(topX - wTop, topY),
      pt(jointX - wJoint * 1.06, jointY),
      pt(pasternX - wPastern, pasternY),
      pt(footX - footLen * 0.62, footY - boneW * 0.42),
      pt(footX - footLen * 0.66, footY),
    ];
    const back: Point[] = [
      pt(footX + footLen * 0.72, footY),
      pt(footX + footLen * 0.5, footY - boneW * 0.46),
      pt(pasternX + wPastern, pasternY),
      pt(jointX + wJoint * 1.12, jointY),
      pt(topX + wTop, topY),
    ];
    return smooth([...front, ...back], true, 0.55);
  };

  // Front legs drop nearly straight; rear legs are angulated, and a sound
  // dog has more angulation than a weak one.
  const rearBend = lerp(0.035, 0.1, sound);
  const thighMass = lerp(1.35, 1.75, sub);
  const legNearTop = elbowY - chestDepth * 0.42;

  const legsNear = [
    buildLeg(frontX, legNearTop, -0.015, lerp(1.2, 1.5, sub)),
    buildLeg(rearX, legNearTop - 0.02, rearBend, thighMass),
  ];
  const legsFar = [
    buildLeg(frontX - 0.085, legNearTop, -0.012, lerp(1.15, 1.42, sub)),
    buildLeg(rearX - 0.085, legNearTop - 0.02, rearBend * 0.85, thighMass * 0.95),
  ];

  // ------------------------------------------------------------- the tail
  const tailBase = pt(croupX + 0.05, croupY - croupR * 0.5);
  const tailLength = lerp(0.58, 0.4, sub) + fluff * 2;
  const tailW = lerp(0.02, 0.042, sub) + fluff * 2.2;
  // Clamped between the legs, through level, to curled tight over the back.
  const tailAngle = lerp(Math.PI * 0.62, -Math.PI * 0.62, tailUp);
  const tailCurl = lerp(-0.1, 2.2, tailUp);
  const spineTail: Station[] = [];
  const STEPS = 6;
  for (let i = 0; i <= STEPS; i++) {
    const t = i / STEPS;
    const a = tailAngle + tailCurl * t * t;
    const dist = tailLength * t;
    spineTail.push({
      x: tailBase[0] + Math.cos(a) * dist,
      y: tailBase[1] + Math.sin(a) * dist,
      up: tailW * (1 - t * 0.55),
      down: tailW * (1 - t * 0.55),
    });
  }
  const tail = smooth(sheathe(spineTail), true, 0.8);

  // ------------------------------------------------------------- the ears
  const earRootX = skullX + skullR * 0.25;
  const earRootY = skullY - skullR * 0.72;
  const earLength = lerp(0.3, 0.2, muz) * (1 + fluff * 2.4) * lerp(1.12, 0.92, earUp);
  const earWidth = earLength * lerp(0.52, 0.36, earUp);
  // Hanging ears fall forward and down; erect ears stand up and slightly back.
  const earAngle = lerp(Math.PI * 0.42, -Math.PI * 0.46, earUp);
  // A half-lifted ear folds: the tip breaks over.
  const fold = Math.sin(Math.PI * earUp) * 0.5;

  const buildEar = (dx: number, scale: number): string => {
    const rx = earRootX + dx;
    const ry = earRootY;
    const midX = rx + Math.cos(earAngle) * earLength * 0.55 * scale * -1;
    const midY = ry + Math.sin(earAngle) * earLength * 0.55 * scale;
    const tipAngle = earAngle + fold * 0.9;
    const tipX = midX + Math.cos(tipAngle) * earLength * 0.5 * scale * -1;
    const tipY = midY + Math.sin(tipAngle) * earLength * 0.5 * scale;
    const ear: Station[] = [
      { x: rx, y: ry, up: earWidth * 0.5 * scale, down: earWidth * 0.5 * scale },
      { x: midX, y: midY, up: earWidth * 0.56 * scale, down: earWidth * 0.56 * scale },
      { x: tipX, y: tipY, up: earWidth * 0.14 * scale, down: earWidth * 0.14 * scale },
    ];
    return smooth(sheathe(ear), true, 0.85);
  };

  const earNear = buildEar(0.018, 1);
  const earFar = buildEar(-0.028, 0.9);

  // -------------------------------------------------------------- the face
  const eye = pt(stopX + skullR * 0.34, stopY - skullR * 0.1);
  const nose = pt(noseX + muzzleR * 0.22, noseY - muzzleR * 0.12);
  const mouth = smooth(
    [
      pt(noseX + muzzleR * 0.3, noseY + muzzleR * 0.5),
      pt(lerp(noseX, stopX, 0.45), noseY + muzzleR * 0.78),
      pt(lerp(noseX, stopX, 0.78), stopY + muzzleR * 0.8),
    ],
    false,
    0.8,
  );

  // A line along the bottom of the ribcage, for a soft shadow.
  const chestShade = smooth(
    [
      pt(withersX - neckR * 0.4, backY + chestR * 0.5),
      pt(withersX + bodyLength * 0.22, backY + chestR * 0.92),
      pt(withersX + bodyLength * 0.56, backY + chestR * 0.8),
    ],
    false,
    0.9,
  );

  // ------------------------------------------------------------ the extent
  const pad = 0.08;
  const xs = outline.concat(spineTail.map((s) => pt(s.x, s.y))).map((q) => q[0]);
  const ys = outline.concat(spineTail.map((s) => pt(s.x, s.y))).map((q) => q[1]);
  const minX = Math.min(...xs) - pad - earLength * 0.2;
  const maxX = Math.max(...xs) + pad + tailW * 2;
  const minY = Math.min(...ys, earRootY - earLength) - pad;

  return {
    body: smooth(outline, true, 0.9),
    legsFar,
    legsNear,
    tail,
    earNear,
    earFar,
    chestShade,
    eye,
    nose,
    mouth,
    viewBox: `${minX.toFixed(3)} ${minY.toFixed(3)} ${(maxX - minX).toFixed(3)} ${(pad * 0.8 - minY).toFixed(3)}`,
    withersHeight: -withersY,
  };
}
