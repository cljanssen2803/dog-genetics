# The full sprite catalogue

Everything we could want, not everything we need tomorrow. Built against
the 127 breeds actually in the game, so nothing here is invented and no
breed is left without a home.

Current state: **33 bodies, 10 ears, 14 tails, 12 fur textures.**
This catalogue wants **70 bodies, 22 ears, 22 tails, 18 textures.**

`leg` is the share of the dog's height that is leg rather than body.
`long` is body length in heights at the shoulder, measured across the whole
silhouette including the head. Both are what the warping layer aims at, so
filling them in is half the work of adding a body.

Rows marked **HAVE** already exist in some form.

---

## BODIES — 70

### Sighthounds and running dogs (6)

| body | leg | long | the shape | breeds it carries |
|---|---|---|---|---|
| `greyhound` **HAVE** | 0.62 | 1.58 | extreme tuck, arched loin, deep narrow chest, fine bone | Greyhound, Whippet, Italian Greyhound |
| `saluki` | 0.62 | 1.62 | finer and slighter than a greyhound, feathered ear and tail | Saluki |
| `borzoi` | 0.63 | 1.66 | very tall, narrow, strongly arched back, long silky coat | Borzoi |
| `pharaoh` | 0.60 | 1.58 | square, hard-muscled, big erect ears, tight skin | Pharaoh Hound, Basenji |
| `wolfhound` **HAVE** (`roughHound`) | 0.60 | 1.66 | giant, rough-coated, heavy-boned sighthound | Irish Wolfhound, Scottish Deerhound |
| `ridgeback` | 0.55 | 1.72 | heavy muscular smooth athlete, level back | Rhodesian Ridgeback, Dogo Argentino |

### Scent hounds (5)

| body | leg | long | the shape | breeds |
|---|---|---|---|---|
| `beagle` **HAVE** (`hound`) | 0.47 | 1.80 | compact, level, sturdy, moderate everything | Beagle |
| `coonhound` | 0.52 | 1.86 | tall and rangy, long pendant ears, loose lip | Redbone, Bluetick |
| `bloodhound` | 0.48 | 1.90 | heavy, deeply wrinkled, enormous ears, loose skin | Bloodhound |
| `basset` **HAVE** | 0.17 | 2.46 | heaviest of the low dogs, crooked front, huge ears | Basset Hound |
| `dachshund` **HAVE** (`lowSmooth`) | 0.20 | 2.70 | long low sprung chest, keel in front | Dachshund |

### Gundogs (6)

| body | leg | long | the shape | breeds |
|---|---|---|---|---|
| `pointer` **HAVE** | 0.56 | 1.72 | clean, high on the leg, athletic, short coat | Pointer, German Shorthaired Pointer, Vizsla, Weimaraner |
| `setter` | 0.55 | 1.80 | elegant and longer, heavy feathering everywhere | Irish Setter, English Setter |
| `retriever` **HAVE** | 0.50 | 1.76 | substantial, otter tail, workmanlike | Labrador, Chesapeake Bay, Flat-Coated |
| `goldenRetriever` | 0.49 | 1.80 | a retriever with feathering on chest, legs and tail | Golden, Nova Scotia Duck Tolling |
| `springer` **HAVE** (`spaniel`) | 0.45 | 1.78 | compact feathered spaniel, longer leg than a cocker | English Springer, Brittany |
| `cocker` | 0.42 | 1.72 | small, low, domed skull, very heavy ear and skirt | Cocker Spaniel, Clumber Spaniel |

### Herding (8)

| body | leg | long | the shape | breeds |
|---|---|---|---|---|
| `collieRough` | 0.50 | 1.78 | long narrow head, huge mane, elegant | Rough Collie, Shetland Sheepdog |
| `borderCollie` | 0.51 | 1.78 | moderate, medium coat, slightly crouching | Border Collie, Australian Kelpie |
| `shepherd` **HAVE** | 0.52 | 1.92 | sloping topline, long body, angulated rear | German Shepherd, Belgian Tervuren, Dutch Shepherd |
| `malinois` | 0.55 | 1.62 | square, short coat, upstanding, no slope | Belgian Malinois |
| `aussie` | 0.50 | 1.74 | moderate, often bobtailed, medium coat | Australian Shepherd |
| `cattleDog` | 0.48 | 1.70 | compact, thick-set, hard short coat, prick ears | Australian Cattle Dog |
| `corgi` | 0.22 | 2.40 | short-legged herder, deep chest, big erect ears | Pembroke Welsh Corgi, Cardigan Welsh Corgi |
| `beardie` | 0.46 | 1.84 | shaggy from nose to tail, outline lost in coat | Bearded Collie, Old English Sheepdog, Bouvier des Flandres |

### Spitz and northern (6)

| body | leg | long | the shape | breeds |
|---|---|---|---|---|
| `husky` **HAVE** (`spitz`) | 0.50 | 1.64 | moderate, double coat, brush tail over the back | Siberian Husky, Norwegian Elkhound |
| `malamute` | 0.48 | 1.68 | heavier and bigger-boned than a husky | Alaskan Malamute |
| `samoyed` | 0.50 | 1.58 | square, profuse stand-off coat, smiling head | Samoyed, American Eskimo Dog, Keeshond |
| `shiba` | 0.52 | 1.56 | small, compact, square, tight curled tail | Shiba Inu, Finnish Spitz, Schipperke |
| `akita` | 0.47 | 1.62 | large, heavy, bear-headed, thick coat | Akita, Chow Chow |
| `pomeranian` | 0.44 | 1.44 | a ball of coat on short legs, tiny face | Pomeranian |

### Working and molosser (9)

| body | leg | long | the shape | breeds |
|---|---|---|---|---|
| `doberman` | 0.56 | 1.62 | sleek, square, elegant, tight skin | Doberman Pinscher, Miniature Pinscher |
| `boxer` | 0.52 | 1.60 | square, deep chest, short back, blunt head | Boxer |
| `rottweiler` | 0.46 | 1.68 | heavy, square, massive bone, short coat | Rottweiler, Cane Corso |
| `mastiff` **HAVE** (`jowl`) | 0.38 | 1.74 | massive, heavy loose head, enormous bone | English Mastiff, Bullmastiff, Tibetan Mastiff |
| `greatDane` **HAVE** (`tallHound`) | 0.58 | 1.52 | tall and elegant for its size, square | Great Dane |
| `stBernard` | 0.42 | 1.70 | massive, heavy coat, big loose head | Saint Bernard, Leonberger |
| `newfoundland` | 0.42 | 1.70 | massive, deep, heavy oily double coat | Newfoundland |
| `bernese` **HAVE** (`mountain`) | 0.46 | 1.68 | moderate-heavy, long coat, strong bone | Bernese Mountain Dog, Greater Swiss |
| `pyrenees` **HAVE** (`plush`) | 0.48 | 1.68 | big white guardian, profuse coat, calm outline | Great Pyrenees |

### Bull breeds (5)

| body | leg | long | the shape | breeds |
|---|---|---|---|---|
| `bulldog` **HAVE** (`bull`) | 0.33 | 1.62 | widest dog there is, roach back, low, huge head | English Bulldog |
| `frenchie` | 0.42 | 1.56 | compact, bat ears, screw tail, square | French Bulldog, Boston Terrier |
| `staffy` **HAVE** (`bully`) | 0.44 | 1.70 | muscular, compact, wide front, short coat | Staffordshire Bull Terrier, American Staffordshire |
| `bullTerrier` **HAVE** (`egg`) | 0.47 | 1.78 | the egg head, downfaced, nothing else like it | Bull Terrier |
| `pug` | 0.40 | 1.48 | tiny, cobby, square, flat face, double curl tail | Pug |

### Terriers (8)

| body | leg | long | the shape | breeds |
|---|---|---|---|---|
| `foxTerrier` | 0.55 | 1.58 | square and leggy, harsh wire jacket | Wire Fox Terrier |
| `jackRussell` **HAVE** (`terrier`) | 0.53 | 1.62 | small, slightly rectangular, hard and quick | Jack Russell, Rat Terrier, Border Terrier |
| `scottie` **HAVE** (`lowWire`) | 0.24 | 2.74 | short-legged, heavy-coated, low-slung terrier | Scottish Terrier, Cairn, West Highland White, Norwich |
| `airedale` | 0.54 | 1.64 | the large square terrier, long head, wire jacket | Airedale, Giant Schnauzer, Kerry Blue |
| `schnauzer` | 0.52 | 1.60 | square, heavy beard and brows, harsh coat | Standard Schnauzer, Miniature Schnauzer, Affenpinscher |
| `bedlington` | 0.56 | 1.66 | arched roach back, lamb-like, tasselled ear | Bedlington Terrier |
| `wheaten` | 0.50 | 1.64 | square, soft falling coat, no hard edges | Soft-Coated Wheaten, Lagotto Romagnolo |
| `yorkie` | 0.46 | 1.58 | tiny with a floor-length parted silk coat | Yorkshire Terrier, Silky Terrier |

### Toys and companions (9)

| body | leg | long | the shape | breeds |
|---|---|---|---|---|
| `chihuahua` | 0.50 | 1.56 | tiny, apple head, enormous erect ears | Chihuahua |
| `papillon` | 0.50 | 1.58 | tiny, fine, butterfly ears, plumed tail | Papillon |
| `maltese` | 0.44 | 1.60 | tiny under a floor-length white silk curtain | Maltese |
| `shihTzu` | 0.34 | 1.76 | low, broad, profuse coat to the ground | Shih Tzu, Lhasa Apso |
| `pekingese` **HAVE** (`flatLong`) | 0.10 | 2.38 | flat, low, lion-like, coat on the floor | Pekingese, Japanese Chin |
| `cavalier` | 0.46 | 1.66 | small spaniel, round head, long feathered ears | Cavalier King Charles Spaniel |
| `havanese` | 0.44 | 1.64 | small, wavy, soft, slightly longer than tall | Havanese, Coton de Tulear, Bichon Frise |
| `griffon` | 0.46 | 1.52 | tiny, bearded, flat monkey face, upright | Brussels Griffon |
| `poodleClipped` | 0.56 | 1.56 | square and leggy, SHAVED face and legs, pompoms | Standard, Miniature and Toy Poodle |

### Coated specials (4)

| body | leg | long | the shape | breeds |
|---|---|---|---|---|
| `komondor` **HAVE** (`corded`) | 0.30 | 1.80 | a mop: heavy cords to the ground, no outline | Komondor |
| `puli` | 0.38 | 1.66 | smaller, springier cords, more dog visible | Puli |
| `afghan` | 0.58 | 1.66 | sighthound under floor-length silk, hip bones proud | Afghan Hound |
| `irishWater` | 0.52 | 1.70 | tight curls, topknot, bare rat tail | Irish Water Spaniel |

### Hairless and skin (4)

| body | leg | long | the shape | breeds |
|---|---|---|---|---|
| `chineseCrested` **HAVE** (`hairless`) | 0.56 | 1.80 | bare body, crest, socks and plume | Chinese Crested |
| `xolo` | 0.56 | 1.72 | bare, clean, elegant, no furnishings at all | Xoloitzcuintli |
| `hairlessTerrier` | 0.52 | 1.62 | small bare terrier, muscular | American Hairless Terrier |
| `sharPei` **HAVE** (`wrinkle`) | 0.42 | 1.66 | folds everywhere, hippo muzzle, tiny ears | Shar Pei |

---

## EARS — 22

| ear | what it is | breeds |
|---|---|---|
| `erect` **HAVE** | tall pointed, standing | German Shepherd, Malinois |
| `erectSmall` | small neat prick, well furred | Shiba, Husky, Elkhound |
| `erectHuge` | oversized for the head | Chihuahua, Corgi |
| `bat` **HAVE** | wide, rounded, upright | French Bulldog, Boston |
| `round` **HAVE** | thick blunt bear ear | Chow, Akita |
| `butterfly` | erect with a long fringe of hair | Papillon |
| `erectFeathered` | erect with feathering behind | Sheltie, Collie (semi) |
| `semi` **HAVE** | upright, tip folding forward | Rough Collie, Border Collie |
| `button` **HAVE** | folds forward over the opening | Jack Russell, Fox Terrier |
| `rose` **HAVE** | folded back, inside showing | Greyhound, Bulldog |
| `drop` **HAVE** | medium pendant, flat to cheek | Labrador |
| `shortdrop` **HAVE** | short, to the jaw only | Beagle, Shiba (dropped) |
| `vDrop` | high-set folded triangle | Vizsla, Great Dane natural, Foxhound |
| `hound` **HAVE** | very long, heavy, loose | Bloodhound, Basset |
| `spaniel` **HAVE** | long with flowing feathering | Cocker, Setter, Cavalier |
| `silkyDrop` | long, straight, fine silk | Afghan, Maltese, Yorkie |
| `beardedDrop` | drop ear buried in a wire beard | Schnauzer, Airedale |
| `tassel` | low-set, narrow, tasselled tip | Bedlington |
| `tinyTriangle` | very small, pressed tight to skull | Shar Pei |
| `cordedEar` | hanging ropes, no ear visible | Komondor, Puli |
| `crestedWisp` | bare leather with wispy fringe | Chinese Crested |
| `prickLarge` | big upright, broad base, hard | Pharaoh Hound, Basenji |

---

## TAILS — 22

| tail | what it is | breeds |
|---|---|---|
| `full` **HAVE** | long, straight, level, short-coated | hounds, general |
| `whip` **HAVE** | very long, fine, low, tapering | Greyhound, Whippet |
| `sabre` **HAVE** | long, shallow upward curve | German Shepherd, Pointer |
| `sickle` **HAVE** | crescent, carried above the back | Spitz types, Terriers |
| `flag` **HAVE** | high and upright with a fringe | Setter, Beagle |
| `plume` **HAVE** | long with a banner hanging beneath | Golden Retriever, Collie |
| `otter` **HAVE** | thick, round, short-coated, no feather | Labrador |
| `brush` **HAVE** | thick fox brush, hanging | Husky, Elkhound |
| `bushy` **HAVE** | heavily furred, carried level | Samoyed, Pyrenees |
| `curled` **HAVE** | single ring over the back | Akita, Basenji |
| `curlfluff` **HAVE** | furred ring over the back | Husky (curled), Chow |
| `tightRing` | flat ring pressed onto the back | Pug, Shiba, Pomeranian |
| `doubleCurl` | two full turns, very short | Pug |
| `screw` **HAVE** | short twisted corkscrew | English Bulldog, Boston |
| `bob` **HAVE** | short smooth natural stub | Corgi, Aussie |
| `bobfluff` **HAVE** | short furred pom-pom stub | Pembroke, Schipperke |
| `docked` | clean docked stub, short coat | Boxer, Rottweiler, Doberman |
| `squirrel` | arched over the back with long fringe | Papillon, Maltese |
| `carrot` | short, thick, straight up | West Highland White, Cairn |
| `ratTail` | thick at base, bare and tapered | Irish Water Spaniel |
| `tufted` | bare with a plume on the end only | Chinese Crested |
| `cordedTail` | covered in hanging cords | Komondor, Puli |

---

## FUR TEXTURES — 18

Textures are a grey grain laid over the flat colour, so they cost almost
nothing and carry a lot of the "what is this dog made of" signal.

| texture | what it reads as | breeds |
|---|---|---|
| `smooth_short` **HAVE** | tight, glossy, skin close | Doberman, Boxer, Vizsla |
| `short_dense` | slightly plush, not glossy | Labrador, Rottweiler |
| `plush_double` **HAVE** | stand-off undercoat, soft | Husky, Samoyed |
| `harsh_standoff` | dense and harsh, lion mane | Chow, Akita |
| `silky_long` **HAVE** | straight, fine, drapes and parts | Afghan, Maltese, Yorkie |
| `feathered` **HAVE** | short body, long furnishings | Golden, Setter, Cavalier |
| `shaggy` **HAVE** | long and unkempt, outline lost | Old English Sheepdog, Beardie |
| `rough_long` | long, harsh-topped, with a mane | Rough Collie, Sheltie |
| `wiry_rough` **HAVE** | harsh, crinkled, broken | Fox Terrier, Schnauzer |
| `wiry_soft` | softer wire, falling not standing | Wheaten, Lagotto |
| `curly` **HAVE** | tight springy astrakhan curls | Poodle, Curly-Coated Retriever |
| `wavy` **HAVE** | open waves, not curls | Portuguese Water Dog |
| `woolly` **HAVE** | dense cottony fluff | Bichon, Coton, Samoyed undercoat |
| `corded` **HAVE** | hanging ropes | Komondor, Puli |
| `furnished` **HAVE** | beard, brows and leg furnishings | Schnauzer, Griffon |
| `hairless_skin` **HAVE** | bare, slightly shiny, mottled | Xolo, Chinese Crested |
| `bristle_wrinkle` | harsh short horse-coat over folds | Shar Pei |
| `ridge` | a whorl of reversed hair on the back | Rhodesian Ridgeback |

---

## What to make first

Not all 70 at once. In order of how much each buys:

**Tier 1 — breeds that currently look wrong (9 bodies)**
`poodleClipped` · `corgi` · `pug` · `frenchie` · `bloodhound` · `afghan` ·
`collieRough` · `samoyed` · `doberman`

Every one of these is a famous shape that nothing in the set approximates.
The poodle is the clearest: the clip, not the curl, is what makes it read.

**Tier 2 — splits a crowded bucket (12 bodies)**
`boxer` · `rottweiler` · `malinois` · `setter` · `goldenRetriever` ·
`cocker` · `beardie` · `akita` · `shiba` · `foxTerrier` · `schnauzer` ·
`cavalier`

**Tier 3 — the long tail (the rest)**
Worth having, but the warping layer gets close enough for now.

**Ears and tails** are cheap and each one serves many breeds. The highest
value are `docked`, `vDrop`, `tightRing`, `squirrel`, `erectHuge` and
`silkyDrop` — all common, all currently approximated by something wrong.

**Textures** are the cheapest of the lot: one 320px square each, no framing
rules, no attachment points. `short_dense`, `rough_long`, `wiry_soft`,
`harsh_standoff`, `bristle_wrinkle` and `ridge` would finish the set.
