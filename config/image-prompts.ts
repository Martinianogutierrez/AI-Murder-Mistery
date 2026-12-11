// Every prompt lives here so variants (thinking, answering) can be added later.
const STYLE =
  'Painterly English oil illustration of 1938, visible brushwork, muted umber, amber, oxblood and sage palette. ' +
  'Low-key warm lamplight from the upper left, deep soft shadows, restrained realistic faces, eye-level view. ' +
  'No text, no lettering, no border, no frame, no watermark.';

export type ImageJob = {
  path: string; // under public/images
  prompt: string;
  aspect: string;
  transparent: boolean;
  reference?: string; // path of an image to keep the same face
};

const SUSPECTS: { slug: string; look: string; room: string; roomAspect: string }[] = [
  {
    slug: 'rupert-ashby',
    look: 'a bluff, hearty, impatient wealthy English stockbroker, a man of 52, broad and ruddy, iron-grey hair brushed back, clipped moustache, dark three-piece suit with watch chain and club tie, very sure of himself',
    room: 'standing full length, head to shoes, weight on one leg, one elbow slightly raised, a tumbler of whisky in his hand, body turned a little to the right as if talking to someone seated there',
    roomAspect: '9:16',
  },
  {
    slug: 'edmund-ashby',
    look: 'a gentle, vague, apologetic English country squire and amateur herbalist, a man of 55, thin and stooped, untidy greying hair, round spectacles, worn sage-green tweed jacket with elbow patches and a knitted waistcoat',
    room: 'seated full length in a worn oxblood leather wing armchair turned a little to the left, an old herbal book open on his knees, glancing up over his spectacles toward someone on his left',
    roomAspect: '3:4',
  },
  {
    slug: 'vivien-marsh',
    look: 'a beautiful, cool, bored titled English society woman of 36, pale, dark waved bobbed hair, dark red lips, bias-cut ivory satin evening gown with a fur stole, hard watchful eyes',
    room: 'reclining full length on a low faded sage velvet chaise longue, one arm along its back, an unlit cigarette in a long holder, face turned coolly away to the right, the whole chaise visible',
    roomAspect: '4:3',
  },
  {
    slug: 'harriet-pell',
    look: 'an upright, exact, dry and fearless retired English governess, a woman of 64, thin, white hair in a tight bun, high-necked charcoal wool dress with a small cameo brooch, pince-nez',
    room: 'seated full length, very straight-backed on a plain wooden chair beside a small round sewing table, seen three-quarter front, mending a stocking, lips pressed together, whole chair and table visible',
    roomAspect: '3:4',
  },
  {
    slug: 'nora-lisle',
    look: 'a brisk, warm, clever English archaeologist, a woman of 31, sun-browned, chestnut hair cut short, blind in her left eye, which is pale and clouded with a faint old scar beside it, practical tan belted field jacket over a cream blouse and a dark skirt, half a smile',
    room: 'standing full length, head to shoes, leaning sideways with arms folded and one shoulder forward as if against a window frame, seen in three-quarter view looking to the left, no window drawn',
    roomAspect: '9:16',
  },
];

const ALONE =
  'The figure only, completely isolated on a transparent background: no room, no floor, no cast shadow, no backdrop, nothing cropped.';

export const IMAGE_JOBS: ImageJob[] = [
  {
    path: 'scenes/title.png',
    aspect: '16:9',
    transparent: false,
    prompt: `${STYLE} A solitary Georgian country house on a wooded sea cliff in Devon at night, seen from its drive. Mostly darkness, moonlit cloud, faint sea beyond, a single ground-floor window glowing amber on the right third. A wide area of dark empty sky in the centre and upper left. No people.`,
  },
  {
    path: 'scenes/room.png',
    aspect: '16:9',
    transparent: false,
    prompt: `${STYLE} A wide, empty English country-house library at dusk, seen straight on like a theatre set, filling the frame edge to edge. Far left: one very tall window with heavy faded curtains and blue dusk sea light. Left of centre: a painter's easel with its canvas covered by a cloth. Centre: a carved stone fireplace with a low fire and a gilt-framed seascape above it, a brass lamp on the mantel. Right: bookshelves, a small side table with a crystal decanter and a lit table lamp. A wide open, empty Persian carpet and dark floorboards fill the whole lower 40 percent of the picture. Floor is empty: no chairs, no sofas, no desk, no people.`,
  },
  ...SUSPECTS.flatMap(({ slug, look, room, roomAspect }): ImageJob[] => [
    {
      path: `suspects/${slug}/neutral.png`,
      aspect: '3:4',
      transparent: true,
      prompt: `${STYLE} Waist-up portrait of ${look}. Facing the viewer, turned slightly to the right, neutral guarded expression, whole head visible with space above it. ${ALONE}`,
    },
    {
      path: `suspects/${slug}/room.png`,
      aspect: roomAspect,
      transparent: true,
      reference: `suspects/${slug}/neutral.png`,
      prompt: `${STYLE} The same person as in the reference image, same face, hair and clothes: ${look}. Now ${room}. ${ALONE}`,
    },
  ]),
];
