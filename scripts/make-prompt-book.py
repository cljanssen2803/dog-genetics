"""
Builds the sprite prompt book: every body, ear, tail and texture we could
want, each with a complete prompt ready to paste into ChatGPT.

The prompts are assembled rather than written out one by one, so the style
and framing rules are identical in all 132 of them. Only the ANATOMY line
differs, which is also the only line the artist needs to read.

    python scripts/make-prompt-book.py   ->  docs/sprite-prompt-book.xlsx
"""

from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

# --------------------------------------------------------------------------
# The shared blocks. Everything specific to one sprite goes in ANATOMY.
# --------------------------------------------------------------------------

BODY_STYLE = """A single dog, drawn as a detailed black-and-white pencil illustration on a plain pure-white background.

STYLE: fine graphite pencil rendering. A bold, clean, solid black outline around the whole animal. Inside the outline the dog is WHITE, shaded only with soft pencil grey to show muscle, bone and the direction of the coat. No colour anywhere. No background, no ground shadow, no grass, no frame, no text, no watermark, no signature. The look is a careful field-guide illustration.

VIEW: strict side profile, the dog facing to the RIGHT, standing square and still on all four legs, weight evenly on all of them. All four legs visible and separated. Head held level and in full profile.

CRITICAL - NO EARS AND NO TAIL: draw the dog with NO EAR on the side of the head at all, and NO TAIL at all. The head is bare where an ear would be and the rump ends cleanly with nothing behind it. These are added separately afterwards. An ear or a tail in the picture makes it unusable.

FRAMING: the dog fills about 80% of the image and sits in the middle with clear white space all round it. Nothing touches or runs off the edge of the frame.

ANATOMY: {anatomy}

PROPORTIONS: {proportions}"""

PART_STYLE = """A single dog {part}, drawn as a detailed black-and-white pencil illustration on a plain pure-white background.

STYLE: fine graphite pencil rendering. A bold, clean, solid black outline around the whole shape. Inside the outline it is WHITE, shaded only with soft pencil grey to show form and the direction of the hair. No colour. No background, no ground shadow, no frame, no text, no watermark. The look is a careful field-guide illustration.

VIEW: side profile, as seen on a dog facing to the RIGHT. Just the {part} on its own - no dog, no head, no body, nothing else in the picture.

FRAMING: the {part} fills about 90% of the image. {framing} The cut edge where it would join the dog must be a clean, roughly straight edge touching that side of the frame - not tapered to a point, not rounded off, not floating in the middle of the image.

THIS {upper}: {anatomy}"""

TEXTURE_STYLE = """A seamless close-up photograph-like pencil study of dog fur, filling the entire square image.

STYLE: fine graphite pencil rendering in black and white only. No colour. No dog, no outline, no silhouette, no background - the fur fills every part of the frame edge to edge, as if the camera is two inches from the coat. No frame, no text, no watermark.

FRAMING: a perfectly square image, entirely filled with the coat. No part of the dog's shape is visible. Even lighting across the whole square, with no strong highlight on one side and no vignette in the corners.

THIS COAT: {anatomy}"""

STAND = "The base of the ear - where it joins the skull - sits at the BOTTOM edge of the image, centred, and the ear rises upward from there."
HANG = "The base of the ear - where it joins the skull - sits at the TOP edge of the image, centred, and the ear hangs downward from there."
TAILF = "The root of the tail - where it joins the rump - sits at the RIGHT edge of the image, at the vertical middle, and the tail extends leftward and/or upward from there."

# --------------------------------------------------------------------------
# BODIES.  (tier, group, name, have, leg, long, breeds, anatomy)
# --------------------------------------------------------------------------

BODIES = [
 (1,"Toy / companion","poodleClipped","",0.56,1.56,"Standard, Miniature and Toy Poodle",
  "A Standard Poodle in a working trim. Square, elegant and high on the leg, with a long fine muzzle, a flat skull and an arched neck carried proudly. The defining feature is the CLIP: the face, throat and feet are SHAVED to bare smooth skin; the lower legs are shaved with a round pompom of curled coat left at each ankle; the hindquarters are shaved with a rounded pompom on each hip; and the chest, shoulders and ribcage carry a dense mane of tight springy curls. The contrast between bare skin and curled mane is the whole point of this dog."),
 (1,"Herding","corgi","",0.22,2.40,"Pembroke Welsh Corgi, Cardigan Welsh Corgi",
  "A Pembroke Welsh Corgi. A full-sized herding dog on absurdly short legs: long low body, deep chest reaching below the elbow, strong level topline, and a foxy wedge-shaped head with a pointed muzzle. Thick weatherproof double coat that stands slightly off the body, heavier round the neck and the breeches. Short straight legs with the front feet turning slightly outward. Substantial and workmanlike, not dainty."),
 (1,"Bull breeds","pug","",0.40,1.48,"Pug",
  "A Pug. Tiny, square and cobby - as deep through the body as it is long in the leg. Large perfectly round head with a very short blunt black muzzle, a deep nose wrinkle across the face and heavy folds over the brow. Wide, well-sprung ribcage, short thick straight legs, compact rounded feet. Short smooth close-lying coat with no furnishings at all. The impression is a small heavy barrel on short legs."),
 (1,"Bull breeds","frenchie","",0.42,1.56,"French Bulldog, Boston Terrier",
  "A French Bulldog. Small, compact and heavily muscled for its size, with a short square body and a roach back that rises slightly over the loin. Large square head with a very short broad muzzle, a deep stop and heavy wrinkles above the nose. Wide chest, front noticeably wider and heavier than the rear, short straight thick legs. Very short smooth tight coat. Sturdy and bat-like in build, never delicate."),
 (1,"Scent hounds","bloodhound","",0.48,1.90,"Bloodhound",
  "A Bloodhound. A very large heavy scent hound, long in the body and loose all over. The skin is noticeably loose: deep folds hang from the cheeks and throat into a pronounced dewlap, and the brow is heavily furrowed. Long narrow deep skull with a square muzzle and pendulous flews. Deep chest, slightly arched loin, heavy bone, large round feet. Short dense coat. The whole dog looks as if its skin is a size too big."),
 (1,"Coated specials","afghan","",0.58,1.66,"Afghan Hound",
  "An Afghan Hound. A tall sighthound almost entirely covered by a floor-length coat of fine silky straight hair that hangs in a curtain from the body, legs and chest and sweeps the ground. Prominent hip bones stand proud above the coat, and the saddle over the back is noticeably shorter-haired than the rest. Long narrow head with a long fine muzzle and a distinct silky topknot of long hair on the skull. Long fine legs, very steep tuck-up under the loin."),
 (1,"Herding","collieRough","",0.50,1.78,"Rough Collie, Shetland Sheepdog",
  "A Rough Collie. Elegant and moderately long, with a very long narrow wedge-shaped head, a flat skull and almost no stop. Enormous standing ruff of long coat around the neck and chest that frames the head like a mane; long harsh outer coat over the body with heavy feathering on the backs of the legs; the face and the front of the legs are smooth and short-haired, which makes the ruff read even bigger. Moderate bone, level back, well-let-down hocks."),
 (1,"Spitz / northern","samoyed","",0.50,1.58,"Samoyed, American Eskimo Dog, Keeshond",
  "A Samoyed. Square and compact under an enormous profuse double coat that stands straight OUT from the body rather than lying flat, giving a soft cloudlike outline with the dog's real shape hidden inside it. Wedge-shaped head with a broad skull, a tapering muzzle and a thick ruff. Straight strong legs heavily furred, large flat feet. Deep chest, straight back, slightly longer than tall. The coat should read as dense, standing and weatherproof, not silky or hanging."),
 (1,"Working / molosser","doberman","",0.56,1.62,"Doberman Pinscher, Miniature Pinscher",
  "A Doberman Pinscher. Square, sleek and athletic, carried proudly with an arched muscular neck and a topline that slopes very slightly from withers to croup. Long clean wedge head with a blunt tapering muzzle and a flat skull. Deep chest to the elbow, firm tight tuck-up, hard flat muscle visible under the skin everywhere. Long straight fine-boned legs, compact cat feet. Extremely short, hard, tight-lying coat with no furnishings whatsoever."),

 (2,"Working / molosser","boxer","",0.52,1.60,"Boxer",
  "A Boxer. A square, hard-muscled dog of medium size, deep in the chest to the elbow, short in the back, with clean dry muscle showing through a very short tight coat. Distinctive head: broad blunt square muzzle about a third the length of the head, an undershot jaw, a deep stop and a few soft wrinkles over the brow. Strong straight front legs, powerful rear with good angulation, tight-up loin. Alert, upstanding and athletic."),
 (2,"Working / molosser","rottweiler","",0.46,1.68,"Rottweiler, Cane Corso",
  "A Rottweiler. A powerfully built, heavy-boned, compact dog, slightly longer than tall, deep and broad through the chest. Broad head with a well-developed stop, a strong square muzzle and heavy cheeks, but clean and dry with no hanging flews. Straight firm back, broad loin, very heavy bone in the legs, large round compact feet. Short coarse flat-lying coat. The impression is mass and strength, calm rather than racy."),
 (2,"Herding","malinois","",0.55,1.62,"Belgian Malinois",
  "A Belgian Malinois. Square, elegant and high on the leg, noticeably lighter in build than a German Shepherd and with a LEVEL back, no slope at all. Long fine chiselled head with a pointed muzzle and a flat skull. Deep but not broad chest, moderate tuck-up, long clean dry legs, well-defined muscle. Short hard close-lying coat, slightly longer round the neck and the backs of the thighs. Taut, upstanding and ready to move."),
 (2,"Gundogs","setter","",0.55,1.80,"Irish Setter, English Setter",
  "An Irish Setter. Tall, racy and elegant, longer in the body than a pointer, with a long lean head, a well-defined stop and a clean muzzle. Deep narrow chest, moderate tuck-up, long sloping shoulders, long straight fine-boned legs. Abundant straight silky FEATHERING: long fringes hanging from the brisket, the belly, the backs of all four legs and under the body, while the back and skull stay short and smooth. Graceful, never heavy."),
 (2,"Gundogs","goldenRetriever","",0.49,1.80,"Golden Retriever, Nova Scotia Duck Tolling Retriever",
  "A Golden Retriever. A substantial, balanced gundog, slightly longer than tall, with a broad kindly head, a straight muzzle and a well-defined stop. Deep chest, level topline, powerful level back, strong moderately boned legs. Dense water-resistant coat lying flat or in soft waves over the body, with heavy FEATHERING on the chest, the back of the front legs, the belly and the breeches. Solid, athletic and friendly in outline."),
 (2,"Gundogs","cocker","",0.42,1.72,"Cocker Spaniel, Clumber Spaniel",
  "A Cocker Spaniel. Small, compact and low to the ground for a gundog, with a rounded domed skull, a distinct stop and a square muzzle. Deep chest that reaches well below a short leg, sloping topline falling slightly to the rear, short strong legs. Very heavy coat: silky, slightly wavy, with profuse feathering forming a long skirt hanging from the belly and the backs of all four legs nearly to the ground. Soft and luxurious in outline."),
 (2,"Herding","beardie","",0.46,1.84,"Bearded Collie, Old English Sheepdog, Bouvier des Flandres",
  "A Bearded Collie. A long, low-set shaggy herding dog whose real shape is almost entirely hidden under a long harsh straight outer coat that hangs from a parting down the spine and falls to the ground on every side. The face is covered too, with a long beard under the chin and a fringe of hair over the brow. Longer than tall, level topline, strong bone. The outline should read as a moving haystack with a dog somewhere inside it."),
 (2,"Spitz / northern","akita","",0.47,1.62,"Akita, Chow Chow",
  "An Akita. A large, heavy, powerfully built spitz, slightly longer than tall, broad and deep through the chest with very heavy bone. Massive broad blunt head shaped like a triangle from above, with a deep muzzle, a defined stop and small deep-set eyes. Thick straight double coat standing off the body, markedly longer and denser around the neck and shoulders where it forms a heavy mane. Strong straight legs, large thick knuckled feet. Dignified and bear-like."),
 (2,"Spitz / northern","shiba","",0.52,1.56,"Shiba Inu, Finnish Spitz, Schipperke",
  "A Shiba Inu. A small, compact, well-muscled spitz, square in outline, firm and taut with nothing loose about it. Foxy head with a broad flat skull, a tapering muzzle, a moderate stop and small triangular deep-set eyes. Deep chest to the elbow, moderate tuck-up, straight level back, strong straight short-coupled legs, thick cat-like feet. Stiff straight harsh outer coat with a soft dense undercoat, lying close rather than standing right out."),
 (2,"Terriers","foxTerrier","",0.55,1.58,"Wire Fox Terrier",
  "A Wire Fox Terrier. Square, upstanding and very high on the leg, short in the back, with a long flat-sided narrow head that tapers evenly from skull to nose with almost no stop. Deep narrow chest, level back, straight slim legs. Dense harsh WIRE coat of broken crinkled hair that stands away from the skin, with heavy furnishings: a long prominent beard, bushy eyebrows and thick leg furnishings, while the back and skull are shorter and harsher. Alert and on its toes."),
 (2,"Terriers","schnauzer","",0.52,1.60,"Standard Schnauzer, Miniature Schnauzer, Affenpinscher",
  "A Standard Schnauzer. Square, robust and sturdily built, as tall as it is long, with a strong rectangular head. The face is the signature: a long thick BEARD hanging from the muzzle and heavy bushy EYEBROWS overhanging the eyes. Hard wiry coat lying close over the back and sides, with thicker furnishings on the legs and underbody. Deep chest to the elbow, straight firm back dropping slightly to the rear, strong straight legs. Solid and whiskery."),
 (2,"Toy / companion","cavalier","",0.46,1.66,"Cavalier King Charles Spaniel",
  "A Cavalier King Charles Spaniel. A small elegant toy spaniel, slightly longer than tall, with a gently rounded skull, a shallow stop and a short tapering muzzle. Moderately deep chest, level back, fine straight legs. Long silky coat, straight or very slightly waved, with abundant feathering on the chest, belly, backs of the legs and feet. Soft and gentle in outline, delicate but not frail."),

 (3,"Sighthounds","saluki","",0.62,1.62,"Saluki",
  "A Saluki. A tall, extremely slender and graceful sighthound, finer and lighter in bone than a greyhound. Long narrow head with a long tapering muzzle and almost no stop. Very deep narrow chest, dramatically arched loin and an extreme tuck-up with hip bones and the last ribs clearly visible under the skin. Very long fine legs. Smooth short coat over the body with long silky FEATHERING on the backs of the thighs and the underside."),
 (3,"Sighthounds","borzoi","",0.63,1.66,"Borzoi",
  "A Borzoi. A very tall, narrow, aristocratic sighthound with a strongly ARCHED back rising over the loin and falling to a sloping croup. Extremely long narrow head, almost no stop, a slightly convex nose. Very deep but narrow chest, dramatic tuck-up, long fine legs with narrow hare feet. Long silky coat, flat or wavy, forming a heavy frill on the neck and chest and long feathering on the hindquarters and underside."),
 (3,"Sighthounds","pharaoh","",0.60,1.58,"Pharaoh Hound, Basenji",
  "A Pharaoh Hound. A medium-sized, hard, clean-lined sighthound, almost square, with tight glossy skin and no loose flesh anywhere. Long chiselled wedge-shaped head with a long muzzle and only a slight stop. Deep chest to the elbow, moderate but clear tuck-up, long straight clean legs with hard muscle. Very short fine glossy coat with no furnishings. Athletic and sculptural rather than fragile."),
 (3,"Sighthounds","ridgeback","",0.55,1.72,"Rhodesian Ridgeback, Dogo Argentino",
  "A Rhodesian Ridgeback. A large, powerfully muscled, smooth-coated hound, longer than tall, balanced and symmetrical. Flat broad skull, a long deep muzzle, a well-defined stop. Very deep capacious chest to the elbow, strong level back, moderate tuck-up, heavy clean muscle over the shoulders and thighs. Short dense sleek glossy coat. Along the spine, running forward from the hips, a distinct RIDGE of hair growing in the opposite direction to the rest of the coat."),
 (3,"Scent hounds","coonhound","",0.52,1.86,"Redbone Coonhound, Bluetick Coonhound",
  "A Coonhound. A tall, rangy, lightly built scent hound, noticeably longer than tall, with plenty of daylight under it. Long broad head with a square muzzle, a moderate stop and loose flews hanging below the jawline. Deep but not broad chest, slightly arched loin, long straight legs with good bone, well-knuckled feet. Short smooth coarse coat lying flat. Loose-skinned around the throat but not as heavy as a bloodhound."),
 (3,"Herding","borderCollie","",0.51,1.78,"Border Collie, Australian Kelpie",
  "A Border Collie. A medium-sized, athletic, well-balanced working dog, slightly longer than tall, with a crouching intent carriage and the head carried low and level with the back. Moderately broad skull with a distinct stop and a tapering muzzle. Deep chest, slightly arched loin, moderate bone, strong well-angulated hindquarters. Medium-length double coat, flat or slightly wavy, with moderate feathering on the chest, the backs of the legs and the breeches."),
 (3,"Herding","aussie","",0.50,1.74,"Australian Shepherd",
  "An Australian Shepherd. A medium-sized herding dog, slightly longer than tall, solid and muscular without being coarse. Moderate head with a defined stop and a muzzle tapering slightly to the nose. Deep chest to the elbow, strong level topline, moderate bone, straight strong legs. Medium-length weather-resistant double coat, straight or wavy, with a moderate mane on the neck and feathering on the backs of the forelegs and the breeches."),
 (3,"Herding","cattleDog","",0.48,1.70,"Australian Cattle Dog",
  "An Australian Cattle Dog. A compact, thick-set, hard-muscled working dog, longer than tall, built low and strong with heavy bone for its size. Broad skull with a definite stop, a strong deep muzzle, and powerful jaws. Deep broad chest, level topline, strong short-coupled loin, muscular rear, round compact feet. Short dense hard weather-resistant double coat lying flat and close everywhere with no feathering at all."),
 (3,"Spitz / northern","malamute","",0.48,1.68,"Alaskan Malamute",
  "An Alaskan Malamute. A large, heavily built freighting dog, substantially bigger-boned and heavier than a husky, deep and broad through the chest, with a powerful compact body. Broad massive head with a bulky muzzle that only slightly tapers, and a moderate stop. Heavy straight legs with large snowshoe feet. Thick coarse double coat standing well off the body, markedly longer over the shoulders, neck and breeches. Powerful and solid rather than quick."),
 (3,"Spitz / northern","pomeranian","",0.44,1.44,"Pomeranian",
  "A Pomeranian. A tiny compact square toy spitz almost entirely buried in an enormous profuse double coat that stands straight out from the body, making the dog look like a ball of fur with a small foxy face at one end. Short fine-boned legs barely visible under the coat. Short wedge-shaped foxy muzzle. The outline is nearly circular; the coat is longest and densest around the neck and shoulders, forming a huge frill."),
 (3,"Working / molosser","stBernard","",0.42,1.70,"Saint Bernard, Leonberger",
  "A Saint Bernard. A giant, massive, powerfully built mountain dog, slightly longer than tall, immensely broad and deep through the chest with very heavy bone. Enormous broad head with a short deep square muzzle, a very abrupt stop, heavy hanging flews and loose folds above the eyes. Strong straight heavy legs, very large feet. Dense medium-length coat, slightly wavy, with a heavy ruff and feathering on the legs and thighs."),
 (3,"Working / molosser","newfoundland","",0.42,1.70,"Newfoundland",
  "A Newfoundland. A giant, deep-bodied, massively boned working dog, slightly longer than tall, broad everywhere and built for strength in water. Broad massive head with a short square muzzle and a moderate stop. Very deep broad chest, strong level back, broad loin, huge webbed feet. Thick heavy flat water-resistant double coat, slightly oily in appearance, with heavy feathering on the chest, the backs of the legs and the hindquarters. Calm and immense."),
 (3,"Bull breeds","staffy","",0.44,1.70,"Staffordshire Bull Terrier, American Staffordshire Terrier",
  "A Staffordshire Bull Terrier. A short, close-coupled, extremely muscular dog, wide in front and narrowing to the rear, standing low to the ground on short strong legs. Short deep broad head with very pronounced cheek muscles, a distinct stop and a short foreface. Wide deep chest, level topline, immense visible muscle over the shoulders and thighs. Very short smooth tight close-lying coat with no furnishings. Solid, blocky and powerful for its size."),
 (3,"Terriers","airedale","",0.54,1.64,"Airedale Terrier, Giant Schnauzer, Kerry Blue Terrier",
  "An Airedale Terrier. The largest terrier: square, upstanding and high on the leg, short in the back, with a long flat narrow head that shows almost no stop and runs in one plane from skull to nose. Deep narrow chest, level back, straight heavy-boned legs. Hard dense WIRE coat lying close, crinkled and harsh, with a distinct beard on the muzzle, bushy eyebrows and thick furnishings on the legs. Dignified and squarely built."),
 (3,"Terriers","bedlington","",0.56,1.66,"Bedlington Terrier",
  "A Bedlington Terrier. Unlike any other dog: a graceful, lithe terrier with a strongly ARCHED ROACH BACK rising over the loin, a deep narrow chest and a marked tuck-up, so the outline resembles a lamb. Narrow pear-shaped head with no stop at all, running in one unbroken curve from the back of the skull to the nose, topped by a profuse soft TOPKNOT of hair. Long fine legs, the rear slightly longer than the front. Thick linty crisp coat standing out from the skin."),
 (3,"Terriers","wheaten","",0.50,1.64,"Soft-Coated Wheaten Terrier, Lagotto Romagnolo",
  "A Soft-Coated Wheaten Terrier. A square, medium-sized terrier of moderate bone, level in the back and balanced in outline. Rectangular head with a defined stop and a strong square muzzle. The coat is the signature: a single soft silky gently WAVING coat that FALLS in loose waves rather than standing out or lying flat, covering the whole dog evenly including a heavy fall of hair over the eyes and a soft beard on the muzzle. Nothing harsh or wiry about it."),
 (3,"Terriers","yorkie","",0.46,1.58,"Yorkshire Terrier, Silky Terrier",
  "A Yorkshire Terrier. A tiny, compact, upstanding toy terrier with a level back and short fine-boned legs, almost entirely covered by a long perfectly STRAIGHT fine glossy silky coat that is PARTED down the centre of the spine and hangs evenly to the ground on both sides like a curtain. Small flat skull with a short muzzle. A long fall of the same silky hair over the head. Dainty and elegant, the body shape only hinted at under the coat."),
 (3,"Toy / companion","chihuahua","",0.50,1.56,"Chihuahua",
  "A Chihuahua. The smallest of all dogs: a tiny, dainty, compact animal slightly longer than tall, with fine delicate bone and surprisingly brisk upstanding carriage. Distinctive rounded APPLE-DOMED skull with a very abrupt stop and a short pointed muzzle, and large round eyes set wide. Level back, moderate tuck-up, slender straight legs, small dainty feet. Smooth soft close-lying coat with a slight ruff at the neck."),
 (3,"Toy / companion","papillon","",0.50,1.58,"Papillon",
  "A Papillon. A tiny, fine-boned, elegant toy dog, slightly longer than tall, light and dainty with a level back and slender straight legs. Small rounded skull with a well-defined stop and a fine tapering muzzle. Long fine silky straight coat lying flat with no undercoat, forming a profuse frill on the chest and long feathering on the backs of the legs and the hindquarters. Refined and airy rather than sturdy."),
 (3,"Toy / companion","maltese","",0.44,1.60,"Maltese",
  "A Maltese. A tiny compact toy dog whose body is almost completely hidden beneath a single coat of long, perfectly STRAIGHT, fine, heavy silky hair that hangs from a parting down the spine all the way to the ground on both sides and over the feet. No undercoat and no curl at all. Short fine-boned legs barely visible. Slightly rounded skull with a medium stop and a fine tapering muzzle. The silhouette is a long low curtain of hair."),
 (3,"Toy / companion","shihTzu","",0.34,1.76,"Shih Tzu, Lhasa Apso",
  "A Shih Tzu. A small, sturdy, LOW-set dog, distinctly longer than tall, broad and solid under its coat with short heavy-boned legs. Broad round head with a very short square muzzle and a pronounced stop. The coat is enormous: long dense double coat, flowing and slightly wavy, hanging to the ground on every side and completely obscuring the legs, with a long fall of hair over the face and a heavy beard. Solid and rectangular in outline."),
 (3,"Toy / companion","havanese","",0.44,1.64,"Havanese, Coton de Tulear, Bichon Frise",
  "A Havanese. A small, sturdy toy dog, slightly longer than tall, with a topline that rises very slightly over the rump. Moderate head with a defined stop and a tapering muzzle. Abundant long soft WAVY double coat, light and airy rather than heavy, standing a little away from the body and falling in loose waves over the whole dog including the legs and the face. Short strong legs mostly hidden by coat. Soft, cottony and cheerful in outline."),
 (3,"Toy / companion","griffon","",0.46,1.52,"Brussels Griffon",
  "A Brussels Griffon. A tiny, thick-set, square toy dog with a short cobby body and a distinctly upright proud carriage. The head is everything: a large round skull, a very short upturned muzzle, a deeply set chin, a pronounced stop, and a dense fringe of harsh whiskers forming a full BEARD and heavy EYEBROWS that give an almost human or monkey-like expression. Harsh wiry coat over the body. Short straight legs, compact feet."),
 (3,"Coated specials","puli","",0.38,1.66,"Puli",
  "A Puli. A medium-sized herding dog completely covered in long natural CORDS of felted hair - narrow rope-like strands hanging from every part of the body, head and legs down to the ground, so that no part of the dog's outline is visible beneath them. The cords are springier and thinner than a Komondor's, and the dog beneath is lighter and more square. The whole animal reads as a bundle of hanging ropes with no visible face or feet."),
 (3,"Coated specials","irishWater","",0.52,1.70,"Irish Water Spaniel",
  "An Irish Water Spaniel. A tall upstanding gundog covered in dense crisp TIGHT RINGLETS of curled hair over the body and legs, with a distinct loose TOPKNOT of long curls falling over the forehead and a smooth hairless face. Deep chest, slightly arched loin, long strong legs, large webbed feet. The sharp contrast between the curled body and the smooth bare face and muzzle is the signature of the breed."),
 (3,"Hairless / skin","xolo","",0.56,1.72,"Xoloitzcuintli",
  "A Xoloitzcuintli. A completely HAIRLESS dog with smooth bare skin over the entire body - no coat, no tufts, no crest, no furnishings anywhere. Elegant and moderately built, slightly longer than tall, with clean dry lines and visible muscle and bone beneath taut skin. Long wedge-shaped head with a tapering muzzle and a flat skull. Deep chest, clear tuck-up, long slender legs. The skin should read as smooth and slightly shiny, wrinkling only at the neck and shoulders."),
 (3,"Hairless / skin","hairlessTerrier","",0.52,1.62,"American Hairless Terrier",
  "An American Hairless Terrier. A small, muscular, completely HAIRLESS terrier with smooth bare skin all over, no coat of any kind anywhere on the body, face or legs. Square sturdy build with a deep chest, level back and a short strong loin. Broad wedge head with a defined stop and a tapering muzzle. Straight well-boned legs, compact feet. Visible muscle and sinew under taut smooth skin; alert and hard rather than fragile."),

 (0,"HAVE - sighthounds","greyhound","yes",0.62,1.58,"Greyhound, Whippet, Italian Greyhound",
  "A Greyhound. Extreme running build: very deep narrow chest reaching well below the elbow, a dramatically arched loin, an extreme tuck-up, and very long fine-boned legs. Long narrow head with almost no stop. Short tight smooth coat."),
 (0,"HAVE - sighthounds","wolfhound","yes",0.60,1.66,"Irish Wolfhound, Scottish Deerhound",
  "An Irish Wolfhound. A giant rough-coated sighthound with heavy bone for a running dog, a deep chest, an arched loin and a clear tuck-up. Harsh shaggy wiry coat all over with a beard and bushy eyebrows."),
 (0,"HAVE - scent hounds","beagle","yes",0.47,1.80,"Beagle",
  "A Beagle. Compact, solid and level, longer than tall, with moderate bone, a deep chest and a square muzzle. Short hard close coat."),
 (0,"HAVE - scent hounds","basset","yes",0.17,2.46,"Basset Hound",
  "A Basset Hound. Extremely short heavy crooked legs under a long heavy body, a deep keel-shaped chest almost touching the ground, loose skin and a heavy wrinkled head."),
 (0,"HAVE - scent hounds","dachshund","yes",0.20,2.70,"Dachshund",
  "A Dachshund. A very long low body on very short legs, a deep prominent keel in front of the forelegs, a long narrow head and a smooth tight coat."),
 (0,"HAVE - gundogs","pointer","yes",0.56,1.72,"Pointer, German Shorthaired Pointer, Vizsla, Weimaraner",
  "A Pointer. Clean, athletic and high on the leg, with a deep chest, a moderate tuck-up, long clean legs and a short hard glossy coat."),
 (0,"HAVE - gundogs","retriever","yes",0.50,1.76,"Labrador Retriever, Chesapeake Bay Retriever, Flat-Coated Retriever",
  "A Labrador Retriever. Substantial and balanced, slightly longer than tall, deep in the chest with a broad skull, a strong level back and a short dense weather-resistant coat."),
 (0,"HAVE - gundogs","springer","yes",0.45,1.78,"English Springer Spaniel, Brittany",
  "An English Springer Spaniel. A compact feathered gundog, longer than tall, with a deep chest, moderate legs and heavy feathering on the chest, belly and legs."),
 (0,"HAVE - herding","shepherd","yes",0.52,1.92,"German Shepherd Dog, Belgian Tervuren, Dutch Shepherd",
  "A German Shepherd Dog. Long in the body with a topline sloping clearly from withers to croup, a deep chest, strongly angulated hindquarters and a medium harsh double coat."),
 (0,"HAVE - spitz","spitz","yes",0.50,1.64,"Siberian Husky, Norwegian Elkhound, Schipperke, Finnish Spitz",
  "A spitz-type dog: square and compact with a wedge head, a thick standing double coat and a heavy neck ruff."),
 (0,"HAVE - working","mastiff","yes",0.38,1.74,"English Mastiff, Bullmastiff, Tibetan Mastiff",
  "An English Mastiff. Massive and heavy-boned, broad and deep, with an enormous square head, heavy hanging flews, loose folds over the brow and a short close coat."),
 (0,"HAVE - working","greatDane","yes",0.58,1.52,"Great Dane",
  "A Great Dane. Very tall and square, elegant for its size, with a long rectangular head, a very deep narrow chest, long clean legs and a short glossy coat."),
 (0,"HAVE - working","bernese","yes",0.46,1.68,"Bernese Mountain Dog, Greater Swiss Mountain Dog",
  "A Bernese Mountain Dog. A large sturdy tri-coloured mountain dog, slightly longer than tall, with heavy bone, a broad head and a thick moderately long slightly wavy coat."),
 (0,"HAVE - working","pyrenees","yes",0.48,1.68,"Great Pyrenees",
  "A Great Pyrenees. A giant calm livestock guardian with heavy bone, a broad wedge head, and a thick profuse weather-resistant double coat with a heavy mane."),
 (0,"HAVE - bull breeds","bulldog","yes",0.33,1.62,"English Bulldog",
  "An English Bulldog. The widest dog there is: a very broad low body, a roach back rising over the loin, short thick bowed legs, an enormous wrinkled head with a very short muzzle and heavy flews."),
 (0,"HAVE - bull breeds","bullTerrier","yes",0.47,1.78,"Bull Terrier",
  "A Bull Terrier. The unmistakable egg-shaped downfaced head curving in one unbroken arc from the top of the skull to the nose, on a muscular compact body with a deep chest and short strong legs."),
 (0,"HAVE - terriers","jackRussell","yes",0.53,1.62,"Jack Russell Terrier, Rat Terrier, Border Terrier",
  "A Jack Russell Terrier. A small hard rectangular terrier, slightly longer than tall, with a flat skull, a strong muzzle, a deep but narrow chest and a short hard coat."),
 (0,"HAVE - terriers","scottie","yes",0.24,2.74,"Scottish Terrier, Cairn Terrier, West Highland White, Norwich Terrier",
  "A Scottish Terrier. A short-legged heavy-coated terrier, long and low with a very deep body close to the ground, a long head, a harsh wiry jacket and a long beard and leg furnishings nearly brushing the floor."),
 (0,"HAVE - toy","pekingese","yes",0.10,2.38,"Pekingese, Japanese Chin",
  "A Pekingese. A low, broad, heavy little dog whose floor-length straight coat hides the legs entirely, with an enormous mane around the neck and shoulders and a flat wrinkled face."),
 (0,"HAVE - coated","komondor","yes",0.30,1.80,"Komondor",
  "A Komondor. A giant white guardian completely covered in heavy felted CORDS hanging to the ground from every part of the body, so no outline, face or feet are visible at all."),
 (0,"HAVE - hairless","chineseCrested","yes",0.56,1.80,"Chinese Crested",
  "A Chinese Crested. A fine-boned hairless dog with bare smooth skin over the body, a long flowing CREST of hair on the head and neck, feathered SOCKS on the lower legs and feet, and a plume on the tail."),
 (0,"HAVE - hairless","sharPei","yes",0.42,1.66,"Shar Pei",
  "A Shar Pei. A medium compact dog covered in deep loose WRINKLES over the head, neck, shoulders and body, with a broad padded hippopotamus muzzle and a harsh prickly short coat."),
]

# --------------------------------------------------------------------------
# EARS.  (name, have, stands?, breeds, anatomy)
# --------------------------------------------------------------------------

EARS = [
 ("erect","yes",1,"German Shepherd, Belgian Malinois",
  "A tall, pointed, fully upright ear like a German Shepherd's - broad at the base, tapering evenly to a sharp tip, standing straight up and very slightly turned forward. Short dense fur outside, with visible lighter hair inside the ear opening."),
 ("erectSmall","",1,"Shiba Inu, Siberian Husky, Norwegian Elkhound",
  "A small, neat, thick, triangular prick ear like a Shiba Inu's - noticeably SMALL for a dog's head, standing firmly upright, well furred and slightly rounded at the tip rather than needle-sharp, with dense hair filling the ear opening."),
 ("erectHuge","",1,"Chihuahua, Pembroke Welsh Corgi",
  "An enormous upright ear, far too big for the head it belongs to - very tall and broad at the base, flaring outward, standing straight up with a slightly rounded tip. Thin leather with fine short fur and clearly visible internal folds."),
 ("bat","yes",1,"French Bulldog, Boston Terrier",
  "A very large, wide, ROUNDED upright ear like a French Bulldog's - almost as wide as it is tall, with a very broad base and a smoothly curved semicircular top. It must NOT taper or come to a point of any kind."),
 ("round","yes",1,"Chow Chow, Akita",
  "A small, thick, heavily furred, blunt ROUNDED upright ear like a Chow Chow's - short, bear-like, barely tapering, with a thick cushion of dense fur all round it and a rounded top."),
 ("butterfly","",1,"Papillon",
  "A large upright ear carrying a long BUTTERFLY FRINGE - an oval upright leather set obliquely, edged all round with long fine silky hair that hangs well below and beyond the ear itself like a wing. The fringe is as striking as the ear."),
 ("erectFeathered","",1,"Shetland Sheepdog, Rough Collie",
  "A small, high-set, semi-erect ear carrying heavy FEATHERING - the leather stands up with its top quarter tipping forward, and long silky hair fringes the back and edges, flowing behind the ear."),
 ("semi","yes",1,"Rough Collie, Border Collie",
  "A mostly upright ear whose top third tips cleanly FORWARD and over, like a Collie's - standing firm at the base, folding softly near the tip, moderately furred."),
 ("button","yes",1,"Jack Russell Terrier, Wire Fox Terrier",
  "A small ear that stands at the base then folds sharply FORWARD and DOWN, the flap covering the ear opening and lying flat against the side of the head, like a Jack Russell's."),
 ("rose","yes",1,"Greyhound, English Bulldog",
  "A small ear folded BACK and outward so the inside surface shows, like a Greyhound's - low, neat, the leather curled back against the skull with the rim rolled over."),
 ("prickLarge","",1,"Pharaoh Hound, Basenji",
  "A large, broad-based, hard upright ear carried very high and alert, like a Pharaoh Hound's - wide at the base, tapering to a rounded point, with thin fine leather and very short close fur."),
 ("drop","yes",0,"Labrador Retriever",
  "A medium pendant ear hanging flat against the cheek, like a Labrador's - smooth, moderately thick, slightly rounded at the tip, with short dense fur."),
 ("shortdrop","yes",0,"Beagle, Boxer",
  "A short, neat pendant ear that hangs only as far as the jawline, like a Beagle's - rounded tip, lying close to the head, short fur, nothing loose or heavy about it."),
 ("vDrop","",0,"Vizsla, Great Dane, Foxhound",
  "A high-set, folded, V-SHAPED drop ear like a Vizsla's - the leather folds over cleanly near the top and hangs forward in a neat triangle, the tip rounded, the fur very short and close."),
 ("hound","yes",0,"Bloodhound, Basset Hound",
  "A very long, heavy, thin pendant ear hanging well past the jaw, like a Bloodhound's - loose, soft, slightly folded and curling inward along its length, with very fine short hair and visible weight."),
 ("spaniel","yes",0,"Cocker Spaniel, Irish Setter, Cavalier",
  "A long pendant ear covered in flowing FEATHERED fur, like a Cocker Spaniel's - the leather itself moderate, with long wavy silky hair hanging well below it."),
 ("silkyDrop","",0,"Afghan Hound, Maltese, Yorkshire Terrier",
  "A long pendant ear completely covered in long, perfectly STRAIGHT, fine silky hair that hangs well past the leather like a curtain, with no wave or curl at all."),
 ("beardedDrop","",0,"Standard Schnauzer, Airedale Terrier",
  "A small, neat, V-shaped drop ear folded forward and set high, buried in harsh WIRY furnishings - the leather itself almost hidden by crinkled bristly hair growing around and over it."),
 ("tassel","",0,"Bedlington Terrier",
  "A low-set, narrow, triangular pendant ear hanging flat against the cheek, finishing in a distinct TASSEL of longer, finer, silky hair at the very tip - the rest of the ear covered in short linty hair."),
 ("tinyTriangle","",0,"Shar Pei",
  "A VERY SMALL, thick, equilateral triangular ear pressed tight and flat against the skull, barely lifting away from the head at all - almost comically undersized, with the tip pointing toward the eye and thick padded leather."),
 ("cordedEar","",0,"Komondor, Puli",
  "A pendant ear entirely hidden under hanging CORDS - narrow rope-like felted strands of hair falling from where the ear is, so no ear leather is visible at all, only a bundle of ropes."),
 ("crestedWisp","",0,"Chinese Crested",
  "A large thin pendant ear of BARE hairless leather, fringed along its lower edge with long wispy fine hair that hangs well past the tip - the leather itself visibly naked and smooth."),
]

# --------------------------------------------------------------------------
# TAILS.  (name, have, breeds, anatomy)
# --------------------------------------------------------------------------

TAILS = [
 ("full","yes","hounds and general purpose",
  "A long, straight, medium-thick tail carried level with the back, with short smooth close-lying fur, tapering gently and evenly to a pointed tip."),
 ("whip","yes","Greyhound, Whippet",
  "A very long, very thin, fine tail like a Greyhound's - almost bare of fur, thick only at the very root and tapering to a fine point, hanging in a low gentle downward curve."),
 ("sabre","yes","German Shepherd, Pointer",
  "A long tail carried in a shallow upward SABRE curve, like a scimitar blade - thicker at the root, tapering steadily, curving gently upward and then levelling off. Moderate short fur."),
 ("sickle","yes","Spitz types, many terriers",
  "A tail curving up and over in a clear CRESCENT, carried well above the level of the back but NOT touching it, moderately furred, tapering to the tip."),
 ("flag","yes","Irish Setter, Beagle",
  "A long tail carried HIGH and nearly upright, straight rather than curved, with a fringe of long hair hanging from its underside like a banner on a flagpole."),
 ("plume","yes","Golden Retriever, Rough Collie",
  "A long tail carried level or slightly raised, with abundant long silky FEATHERING hanging from the underside in a wide flowing plume far longer than the tail itself."),
 ("otter","yes","Labrador Retriever",
  "A thick, round, OTTER tail - very stout and broad at the root, tapering steadily to the tip, covered all round in short dense close hair with no feathering whatsoever, carried level."),
 ("brush","yes","Siberian Husky, Norwegian Elkhound",
  "A thick bushy FOX BRUSH tail hanging downward - dense fur standing out all round it so the tail looks cylindrical and fat, with a blunt rounded tip."),
 ("bushy","yes","Samoyed, Great Pyrenees",
  "A thick, heavily furred tail carried level or slightly up, the long coat standing out all round so the tail is as broad as a forearm, with a full rounded end."),
 ("curled","yes","Akita, Basenji",
  "A thick tail curled into a single complete RING carried over the back, the tip coming round to touch or nearly touch the root, moderately furred."),
 ("curlfluff","yes","Chow Chow, curled-tail Husky",
  "A thickly furred tail curled up and over the back in a full ring, the dense long coat making it read as a plume of fur rather than a tail."),
 ("tightRing","","Pug, Shiba Inu, Pomeranian",
  "A short thick tail curled into a TIGHT flat ring pressed down onto the back itself, lying against the body rather than arching above it, well furred."),
 ("doubleCurl","","Pug",
  "A very short thick tail twisted into TWO complete turns, a tight double corkscrew sitting high and close over the hip, with short smooth fur."),
 ("screw","yes","English Bulldog, Boston Terrier",
  "A very short, thick, twisted CORKSCREW tail, kinked and gnarled into a spiral, set low, with short smooth fur - more a knot than a tail."),
 ("bob","yes","Pembroke Welsh Corgi, Australian Shepherd",
  "A very short smooth natural STUB of a tail, only a few inches long, blunt at the end, with short close fur."),
 ("bobfluff","yes","Pembroke Welsh Corgi, Schipperke",
  "A very short stub of a tail thickly covered in dense standing fur, so it reads as a round POM-POM rather than a tail."),
 ("docked","","Boxer, Rottweiler, Doberman Pinscher",
  "A short, clean, straight DOCKED tail - a neat stub of even thickness ending bluntly, carried slightly upward, covered in very short tight smooth fur with no feathering."),
 ("squirrel","","Papillon, Maltese",
  "A long fine tail arched up and forward over the BACK like a squirrel's, carrying a very long flowing fringe of fine silky hair that hangs down to one side."),
 ("carrot","","West Highland White Terrier, Cairn Terrier",
  "A short, thick, straight CARROT-shaped tail carried straight UP - noticeably thick at the root and tapering to the tip, covered in harsh wiry hair, never curling."),
 ("ratTail","","Irish Water Spaniel",
  "A distinctive RAT TAIL - thick and covered in short curls for the first few inches from the root, then abruptly BARE, smooth and tapering to a fine point for the rest of its length."),
 ("tufted","","Chinese Crested",
  "A long fine BARE tail of smooth hairless skin for most of its length, carrying a soft PLUME of long flowing hair on the last third only, like a feather tied to the end."),
 ("cordedTail","","Komondor, Puli",
  "A tail entirely hidden under hanging CORDS - rope-like felted strands of hair falling from it so only a bundle of ropes is visible, no tail shape at all."),
]

# --------------------------------------------------------------------------
# TEXTURES.  (name, have, breeds, anatomy)
# --------------------------------------------------------------------------

TEXTURES = [
 ("smooth_short","yes","Doberman, Boxer, Vizsla",
  "Extremely short, hard, tight-lying fur, so close to the skin that the muscle beneath shows through. Individual hairs barely distinguishable, a fine even grain running in one direction, with a glossy sheen."),
 ("short_dense","","Labrador Retriever, Rottweiler",
  "Short dense fur with a slight plush thickness to it, lying flat but not glossy - the hairs just long enough to see individually, packed tightly with a soft undercoat showing at the roots."),
 ("plush_double","yes","Siberian Husky, Samoyed",
  "A thick double coat: long guard hairs standing well OUT from a dense soft woolly undercoat, giving a deep cushioned texture with visible depth, the hairs radiating outward rather than lying flat."),
 ("harsh_standoff","","Chow Chow, Akita",
  "An extremely dense harsh coat standing straight out from the skin like a brush, with coarse straight guard hairs over a thick woolly underlayer - stiff and abundant, giving a deep even pile with no parting or flow."),
 ("silky_long","yes","Afghan Hound, Maltese",
  "Very long, perfectly straight, fine silky hair hanging in a smooth heavy curtain, with a high sheen and clear long parallel strands flowing in one direction, parting naturally into soft locks."),
 ("feathered","yes","Golden Retriever, Irish Setter",
  "Long wavy feathering: flowing strands of medium-length silky hair curving and overlapping in soft waves, hanging downward, with the ends slightly separated into pointed wisps."),
 ("shaggy","yes","Old English Sheepdog, Bearded Collie",
  "Long shaggy unkempt hair falling in heavy uneven hanks, strands going in slightly different directions, some clumping together, giving a rough tousled surface with no sleekness at all."),
 ("rough_long","","Rough Collie, Shetland Sheepdog",
  "A harsh straight outer coat of medium-long hair lying over a dense soft undercoat, the guard hairs straight and coarse and all flowing in one direction, standing slightly off at the ends."),
 ("wiry_rough","yes","Wire Fox Terrier, Standard Schnauzer",
  "Harsh broken wire hair: short stiff crinkled bristly strands growing in every direction and standing away from the skin, dense and prickly, with a crisp irregular broken surface."),
 ("wiry_soft","","Soft-Coated Wheaten Terrier, Lagotto Romagnolo",
  "A soft falling wire coat: gently waving strands of medium length that FALL rather than stand, softer and silkier than harsh wire but still irregular and slightly crinkled."),
 ("curly","yes","Standard Poodle, Curly-Coated Retriever",
  "Tight, springy, dense ASTRAKHAN curls - small tight uniform ringlets packed closely together over the whole surface, each curl crisply defined, giving a dense bubbled texture like lambswool."),
 ("wavy","yes","Portuguese Water Dog",
  "Open loose WAVES rather than curls - medium-length hair falling in broad soft undulations, each wave clearly visible but gentle, with the strands lying in long flowing ripples."),
 ("woolly","yes","Bichon Frise, Coton de Tulear",
  "Dense soft cottony fluff: fine crimped hair packed into a cloudlike mass with no clear direction and no distinct curls, soft-edged and powder-puff like, standing out from the skin."),
 ("corded","yes","Komondor, Puli",
  "Heavy felted CORDS: thick rope-like strands of matted hair hanging straight downward in parallel, each cord distinct and slightly irregular in thickness, with a tapered rounded end."),
 ("furnished","yes","Standard Schnauzer, Brussels Griffon",
  "Long harsh furnishing hair: coarse straight strands of noticeably longer hair growing out over a shorter base coat, as found in a beard or on the legs, bristly and slightly unruly."),
 ("hairless_skin","yes","Xoloitzcuintli, Chinese Crested",
  "Bare hairless dog skin: smooth, slightly shiny, faintly mottled with darker patches, showing fine natural creases and a soft leathery grain - no hair of any kind."),
 ("bristle_wrinkle","","Shar Pei",
  "An extremely short harsh prickly HORSE COAT over loose folded skin - the hair so short it is almost invisible, bristly and standing straight up, with deep soft wrinkles and creases crossing the surface."),
 ("ridge","","Rhodesian Ridgeback",
  "Short sleek glossy fur with a distinct RIDGE running through it: a band where the hair grows in the OPPOSITE direction to the surrounding coat, meeting it in two clear whorls and a raised crest line."),
]

# --------------------------------------------------------------------------
# Build the workbook
# --------------------------------------------------------------------------

HEAD_FILL = PatternFill("solid", fgColor="2C2D5A")
HEAD_FONT = Font(name="Arial", bold=True, color="FFFFFF", size=11)
BODY_FONT = Font(name="Arial", size=10)
WRAP = Alignment(wrap_text=True, vertical="top")
TOP = Alignment(vertical="top")
HAVE_FILL = PatternFill("solid", fgColor="DDEFD8")
T1_FILL = PatternFill("solid", fgColor="FFE9C7")
THIN = Border(*[Side(style="thin", color="D5D5E0")] * 4)


def style_sheet(ws, widths, n_rows, wrap_cols):
    for i, w in enumerate(widths, start=1):
        ws.column_dimensions[get_column_letter(i)].width = w
    for c in range(1, len(widths) + 1):
        cell = ws.cell(row=1, column=c)
        cell.fill = HEAD_FILL
        cell.font = HEAD_FONT
        cell.alignment = Alignment(wrap_text=True, vertical="center")
    ws.freeze_panes = "A2"
    ws.row_dimensions[1].height = 28
    for r in range(2, n_rows + 2):
        ws.row_dimensions[r].height = 150
        for c in range(1, len(widths) + 1):
            cell = ws.cell(row=r, column=c)
            cell.font = BODY_FONT
            cell.alignment = WRAP if c in wrap_cols else TOP
            cell.border = THIN


wb = Workbook()

# ---- How to use -----------------------------------------------------------
ws = wb.active
ws.title = "How to use"
ws.column_dimensions["A"].width = 110
lines = [
    ("The sprite prompt book", True),
    ("", False),
    ("Four tabs: Bodies, Ears, Tails, Textures. Every row has a complete prompt in the PROMPT column, ready", False),
    ("to paste into ChatGPT exactly as it is. Nothing needs editing or combining.", False),
    ("", False),
    ("HOW TO WORK THROUGH IT", True),
    ("1. Pick a row. Copy the whole PROMPT cell.", False),
    ("2. Paste it into ChatGPT as a single message and ask for the image.", False),
    ("3. Save the result using the exact name in the SAVE AS column, into the folder in SAVE WHERE.", False),
    ("4. Tell Claude which category you have added. Everything else is automatic.", False),
    ("", False),
    ("WHY THE PROMPTS LOOK REPETITIVE", True),
    ("The style and framing wording is identical in every prompt on purpose. It is what keeps 132 images", False),
    ("looking like one set, and the framing rules are what let the code find each part's attachment point", False),
    ("by itself instead of thirty hand-measured numbers that go stale the next time anything is redrawn.", False),
    ("", False),
    ("Bodies are drawn with NO EARS AND NO TAIL. That is deliberate and it is what lets any ear go on any", False),
    ("dog - a pug with erect ears, a greyhound with a hound's ears. An ear or tail in a body image makes", False),
    ("that image unusable.", False),
    ("", False),
    ("COLOUR KEY", True),
    ("Green row  = we already have this one. Regenerate only if you want to improve it.", False),
    ("Amber row  = Tier 1. The famous shapes nothing in the set currently approximates. Do these first.", False),
    ("White row  = Tier 2 and 3. Worth having; the warping layer gets close enough meanwhile.", False),
    ("", False),
    ("THE NUMBERS", True),
    ("LEG is the share of the dog's height that is leg rather than body. LONG is body length measured in", False),
    ("heights at the shoulder, across the whole silhouette including the head. The game warps each drawing", False),
    ("towards these, so they matter even when a drawing comes back slightly off.", False),
    ("", False),
    ("COUNTS", True),
    ("Bodies 70  (23 already have)    Ears 22  (10 already have)", False),
    ("Tails  22  (14 already have)    Textures 18  (12 already have)", False),
]
for i, (text, bold) in enumerate(lines, start=1):
    c = ws.cell(row=i, column=1, value=text)
    c.font = Font(name="Arial", size=12 if bold and i == 1 else 10, bold=bold)
    c.alignment = Alignment(vertical="top")

# ---- Bodies ---------------------------------------------------------------
ws = wb.create_sheet("Bodies")
ws.append(["Tier", "Group", "SAVE AS", "Have?", "Leg", "Long", "Breeds it carries", "SAVE WHERE", "PROMPT"])
rows = sorted(BODIES, key=lambda b: (b[0] if b[0] else 9, b[1], b[2]))
for tier, group, name, have, leg, lng, breeds, anat in rows:
    prop = (f"This dog's legs make up about {int(leg*100)}% of its total height at the shoulder, "
            f"and its body from nose to rump is about {lng:.2f} times its height at the shoulder. "
            "Draw it to those proportions even if that looks unusual.")
    prompt = BODY_STYLE.format(anatomy=anat, proportions=prop)
    ws.append([("HAVE" if have else f"Tier {tier}"), group, f"{name}.png", ("yes" if have else ""),
               leg, lng, breeds, "Sprite Kit\\", prompt])
style_sheet(ws, [9, 20, 18, 7, 7, 7, 34, 14, 100], len(rows), {2, 7, 9})
for r in range(2, len(rows) + 2):
    if ws.cell(row=r, column=4).value == "yes":
        for c in range(1, 10):
            ws.cell(row=r, column=c).fill = HAVE_FILL
    elif ws.cell(row=r, column=1).value == "Tier 1":
        for c in range(1, 10):
            ws.cell(row=r, column=c).fill = T1_FILL
    ws.cell(row=r, column=5).number_format = "0.00"
    ws.cell(row=r, column=6).number_format = "0.00"

# ---- Ears -----------------------------------------------------------------
ws = wb.create_sheet("Ears")
ws.append(["SAVE AS", "Have?", "Sits", "Breeds it carries", "SAVE WHERE", "PROMPT"])
for name, have, stands, breeds, anat in EARS:
    prompt = PART_STYLE.format(part="ear", upper="EAR",
                               framing=(STAND if stands else HANG), anatomy=anat)
    ws.append([f"{name}.png", ("yes" if have else ""), ("stands up" if stands else "hangs down"),
               breeds, "Sprite Kit\\ears\\", prompt])
style_sheet(ws, [18, 7, 11, 34, 18, 110], len(EARS), {4, 6})
for r in range(2, len(EARS) + 2):
    if ws.cell(row=r, column=2).value == "yes":
        for c in range(1, 7):
            ws.cell(row=r, column=c).fill = HAVE_FILL

# ---- Tails ----------------------------------------------------------------
ws = wb.create_sheet("Tails")
ws.append(["SAVE AS", "Have?", "Breeds it carries", "SAVE WHERE", "PROMPT"])
for name, have, breeds, anat in TAILS:
    prompt = PART_STYLE.format(part="tail", upper="TAIL", framing=TAILF, anatomy=anat)
    ws.append([f"{name}.png", ("yes" if have else ""), breeds, "Sprite Kit\\tails\\", prompt])
style_sheet(ws, [18, 7, 34, 18, 110], len(TAILS), {3, 5})
for r in range(2, len(TAILS) + 2):
    if ws.cell(row=r, column=2).value == "yes":
        for c in range(1, 6):
            ws.cell(row=r, column=c).fill = HAVE_FILL

# ---- Textures -------------------------------------------------------------
ws = wb.create_sheet("Textures")
ws.append(["SAVE AS", "Have?", "Breeds it carries", "SAVE WHERE", "PROMPT"])
for name, have, breeds, anat in TEXTURES:
    ws.append([f"{name}.png", ("yes" if have else ""), breeds, "Sprite Kit\\textures\\",
               TEXTURE_STYLE.format(anatomy=anat)])
style_sheet(ws, [20, 7, 34, 20, 110], len(TEXTURES), {3, 5})
for r in range(2, len(TEXTURES) + 2):
    if ws.cell(row=r, column=2).value == "yes":
        for c in range(1, 6):
            ws.cell(row=r, column=c).fill = HAVE_FILL

wb.save("docs/sprite-prompt-book.xlsx")
print(f"bodies {len(BODIES)}  ears {len(EARS)}  tails {len(TAILS)}  textures {len(TEXTURES)}")
print(f"total prompts {len(BODIES)+len(EARS)+len(TAILS)+len(TEXTURES)}")
print("wrote docs/sprite-prompt-book.xlsx")
