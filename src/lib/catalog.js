// Product library ("catalog") — a built-in reference of diaper brands,
// models, and their variants, so adding to inventory can start from a
// pick-list instead of blank fields.
//
// This is public manufacturer product data only (no personal data), so it
// ships with the code. It is a snapshot: brands add and retire prints all
// the time, and new entries are cheap data-only additions to this file.
//
// Shape:
//   CATALOG = [{ brand, models: [model] }]
//   model = {
//     id         stable key, referenced by product.catalogId
//     name       style/model name as tracked in inventory
//     type       'brief' | 'pullup'            (helpers TYPES)
//     absorbency 'light'|'moderate'|'heavy'|'overnight' (helpers ABSORBENCY)
//                — manufacturers publish capacity claims with inconsistent
//                methodology, so these are consistent judgment mappings from
//                claimed capacity + intended use, not lab facts.
//     backing    'plastic' | 'cloth'           (session BACKINGS)
//     tabs       'taped' | 'velcro' | 'tearaway' (session TAB_TYPES)
//     sizes      subset of helpers SIZES offered for this model
//     variants   color/print options that are the SAME product (they share
//                the model name, so the existing brand+name auto-grouping
//                folds them into one inventory group). A print that is its
//                own product is its own model instead — e.g. each
//                LittleForBig print — matching how variants vs. standalone
//                prints should group.
//     info       one-line spec summary shown in the picker
//   }
//
// product.catalogId = model.id, plus ':<variant-slug>' when a variant was
// chosen — the hook the future migration tool and any catalog-aware stats
// key off.

export const CATALOG = [
  {
    brand: 'NorthShore',
    models: [
      {
        id: 'ns-megamax',
        name: 'MegaMax',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'taped',
        sizes: ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL'],
        variants: ['White', 'Blue', 'Pink', 'Black', 'Purple', 'Tie-Dye'],
        info: '12-hr overnight · plastic · tape tabs + landing zone',
      },
      {
        id: 'ns-megamax-airlock',
        name: 'MegaMax AirLock',
        type: 'brief', absorbency: 'heavy', backing: 'cloth', tabs: 'taped',
        sizes: ['S', 'M', 'L', 'XL'],
        variants: ['White', 'Black'],
        info: '9-hr · breathable cloth-like · tape tabs + landing zone',
      },
      {
        id: 'ns-megamax-air',
        name: 'MegaMax Air',
        type: 'brief', absorbency: 'heavy', backing: 'cloth', tabs: 'velcro',
        sizes: ['XS', 'S', 'M', 'L', 'XL', '2XL'],
        variants: ['White'],
        info: '9-hr · breathable cloth-like · hook & loop tabs',
      },
      {
        id: 'ns-megamax-airlock-lite',
        name: 'MegaMax AirLock Lite',
        type: 'brief', absorbency: 'moderate', backing: 'cloth', tabs: 'taped',
        sizes: ['M', 'L', 'XL'],
        variants: ['White'],
        info: '6-hr daytime · breathable cloth-like · tape tabs',
      },
      {
        id: 'ns-megamax-lite',
        name: 'MegaMax Lite',
        type: 'brief', absorbency: 'moderate', backing: 'plastic', tabs: 'taped',
        sizes: ['S', 'M', 'L', 'XL'],
        variants: ['White', 'Blue', 'Pink'],
        info: '6-hr daytime · plastic · tape tabs',
      },
      {
        id: 'ns-supreme',
        name: 'Supreme',
        type: 'brief', absorbency: 'heavy', backing: 'plastic', tabs: 'taped',
        sizes: ['M', 'L', 'XL'],
        variants: ['White'],
        info: '8-hr · plastic · tape tabs',
      },
      {
        id: 'ns-airsupreme',
        name: 'AirSupreme',
        type: 'brief', absorbency: 'heavy', backing: 'cloth', tabs: 'velcro',
        sizes: ['S', 'M', 'L', 'XL', '2XL'],
        variants: ['White'],
        info: '8-hr · breathable cloth-like · hook & loop tabs',
      },
      {
        id: 'ns-gosupreme',
        name: 'GoSupreme',
        type: 'pullup', absorbency: 'overnight', backing: 'cloth', tabs: 'tearaway',
        sizes: ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL'],
        variants: ['White', 'Black'],
        info: '8-hr overnight pull-on · tear-away sides',
      },
      {
        id: 'ns-gosupreme-lite',
        name: 'GoSupreme Lite',
        type: 'pullup', absorbency: 'moderate', backing: 'cloth', tabs: 'tearaway',
        sizes: ['M', 'L', 'XL', '2XL'],
        variants: ['White', 'Black'],
        info: '6-hr lighter pull-on · tear-away sides',
      },
    ],
  },
  {
    brand: 'LittleForBig',
    models: [
      {
        id: 'lfb-abdry',
        name: 'ABDry',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'taped',
        sizes: ['M', 'L', 'XL'],
        variants: ['White', 'Pink', 'Blue'],
        info: 'Ultra-absorbent solid colors · plastic · 4 tape tabs',
      },
      // Plastic-backed printed line — each print is its own product.
      {
        id: 'lfb-little-fantasy',
        name: 'Little Fantasy',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'taped',
        sizes: ['M', 'L', 'XL'],
        variants: [],
        info: 'Rocking-horse print · plastic · 4 tape tabs',
      },
      {
        id: 'lfb-little-dreamers',
        name: 'Little Dreamers',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'taped',
        sizes: ['M', 'L', 'XL'],
        variants: [],
        info: 'Printed · plastic · 4 tape tabs',
      },
      {
        id: 'lfb-blushing-baby',
        name: 'Blushing Baby',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'taped',
        sizes: ['M', 'L', 'XL'],
        variants: [],
        info: 'Printed · plastic · 4 tape tabs',
      },
      {
        id: 'lfb-baby-cuties',
        name: 'Baby Cuties',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'taped',
        sizes: ['M', 'L', 'XL'],
        variants: [],
        info: 'Printed · plastic · 4 tape tabs',
      },
      {
        id: 'lfb-astro-babies',
        name: 'Astro Babies',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'taped',
        sizes: ['M', 'L', 'XL'],
        variants: [],
        info: 'Space print · plastic · 4 tape tabs',
      },
      {
        id: 'lfb-vintage-baby',
        name: 'Vintage Baby',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'taped',
        sizes: ['M', 'L', 'XL'],
        variants: [],
        info: 'Printed · plastic · 4 tape tabs',
      },
      {
        id: 'lfb-little-trunks',
        name: 'Little Trunks',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'taped',
        sizes: ['M', 'L', 'XL'],
        variants: [],
        info: 'Elephant print · plastic · 4 tape tabs',
      },
      {
        id: 'lfb-little-circus',
        name: 'Little Circus',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'taped',
        sizes: ['M', 'L'],
        variants: [],
        info: 'Circus print · plastic · 4 tape tabs',
      },
      {
        id: 'lfb-potty-pants',
        name: 'Potty Pants',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'taped',
        sizes: ['M', 'L', 'XL'],
        variants: [],
        info: 'Printed · plastic · 4 tape tabs',
      },
      {
        id: 'lfb-baby-usagi',
        name: 'Baby Usagi',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'taped',
        sizes: ['M', 'L', 'XL'],
        variants: [],
        info: 'Usagi print · plastic · 4 tape tabs',
      },
      {
        id: 'lfb-nursery',
        name: 'Nursery',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'taped',
        sizes: ['M', 'L', 'XL'],
        variants: ['Pink', 'Blue'],
        info: 'Nursery print in two colorways · plastic · 4 tape tabs',
      },
      // Cloth-backed hook & loop 7000 mL line — each print its own product.
      {
        id: 'lfb-baby-parade',
        name: 'Baby Parade',
        type: 'brief', absorbency: 'overnight', backing: 'cloth', tabs: 'velcro',
        sizes: ['M', 'L', 'XL'],
        variants: [],
        info: 'Ultra-absorbent cloth-back print · hook & loop tabs',
      },
      {
        id: 'lfb-little-blue-babyfur',
        name: 'Little Blue BabyFur',
        type: 'brief', absorbency: 'overnight', backing: 'cloth', tabs: 'velcro',
        sizes: ['M', 'L', 'XL'],
        variants: [],
        info: 'Ultra-absorbent cloth-back print · hook & loop tabs',
      },
      {
        id: 'lfb-fairy-littles',
        name: 'Fairy Littles in Dreamland',
        type: 'brief', absorbency: 'overnight', backing: 'cloth', tabs: 'velcro',
        sizes: ['M', 'L', 'XL'],
        variants: [],
        info: 'Ultra-absorbent cloth-back print · hook & loop tabs',
      },
    ],
  },
  {
    brand: 'ABUniverse',
    models: [
      {
        id: 'abu-peekabu',
        name: 'PeekABU',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'taped',
        sizes: ['S', 'M', 'L', 'XL', '2XL'],
        variants: [],
        info: 'Shy-animals landing zone · 7500 mL · plastic · 4 adhesive tapes',
      },
      {
        id: 'abu-oops-all-huskies',
        name: 'Oops All Huskies',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'taped',
        sizes: ['M', 'L', 'XL'],
        variants: [],
        info: 'Husky print on the PeekABU shell · 7500 mL · plastic · adhesive tapes',
      },
      {
        id: 'abu-simple-ultra',
        name: 'Simple Ultra',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'taped',
        sizes: ['S', 'M', 'L', 'XL'],
        variants: ['White'],
        info: 'All-white · 7500 mL · plastic · 4 adhesive tapes',
      },
      {
        id: 'abu-simple-daytime',
        name: 'Simple Daytime',
        type: 'brief', absorbency: 'heavy', backing: 'plastic', tabs: 'taped',
        sizes: ['M', 'L', 'XL'],
        variants: ['White'],
        info: 'All-white lighter daily wear · 4500 mL · plastic · adhesive tapes',
      },
      {
        id: 'abu-super-dry-kids',
        name: 'Super Dry Kids',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'taped',
        sizes: ['M', 'L', 'XL'],
        variants: [],
        info: 'Classic SDK print · vintage 2-tape shell · 5500 mL · plastic',
      },
      {
        id: 'abu-dinorawrz',
        name: 'DinoRawrZ',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'taped',
        sizes: ['M', 'L', 'XL'],
        variants: [],
        info: 'Dino print · 6050 mL · plastic · adhesive tapes',
      },
      {
        id: 'abu-bunnyhopps-4t',
        name: 'BunnyHopps 4-Tape',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'velcro',
        sizes: ['M', 'L', 'XL'],
        variants: [],
        info: 'Pastel bunny print · 6050 mL · plastic · hook & loop',
      },
      {
        id: 'abu-alphagatorz',
        name: 'AlphaGatorZ',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'velcro',
        sizes: ['M', 'L', 'XL'],
        variants: [],
        info: 'Gator print · 7500 mL · plastic · hook & loop',
      },
      {
        id: 'abu-littlepawz',
        name: 'LittlePawz',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'velcro',
        sizes: ['M', 'L', 'XL'],
        variants: [],
        info: 'Critter/paw print · 7500 mL · plastic · hook & loop',
      },
      {
        id: 'abu-tinytails',
        name: 'TinyTails',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'velcro',
        sizes: ['S', 'M', 'L', 'XL'],
        variants: [],
        info: 'Furry positional print · 7500 mL · plastic · hook & loop',
      },
      {
        id: 'abu-little-kings',
        name: 'Little Kings',
        type: 'brief', absorbency: 'overnight', backing: 'cloth', tabs: 'velcro',
        sizes: ['M', 'L', 'XL'],
        variants: [],
        info: 'Positional print · 7500 mL · cloth-backed · 4 hook & loop tapes',
      },
    ],
  },
  {
    brand: 'Tykables',
    models: [
      {
        id: 'tyk-overnights',
        name: 'Overnights',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'velcro',
        sizes: ['M', 'L', 'XL'],
        variants: ['White'],
        info: 'All-white · 7500 mL ISO · plastic · Active Littles Grips',
      },
      {
        id: 'tyk-tighty-whities',
        name: 'Tighty Whities',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'velcro',
        sizes: ['M', 'L', 'XL'],
        variants: [],
        info: 'Underwear-look print · 7500 mL ISO · plastic · hook & loop',
      },
      {
        id: 'tyk-waddler',
        name: 'Waddler',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'velcro',
        sizes: ['M', 'L', 'XL'],
        variants: [],
        info: 'Lion/tiger/bear print · 7500 mL ISO · plastic · hook & loop',
      },
      {
        id: 'tyk-cammies',
        name: 'Cammies',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'velcro',
        sizes: ['M', 'L', 'XL'],
        variants: ['Blue', 'Pink'],
        info: 'Camo print in two colorways · 7500 mL ISO · plastic · hook & loop',
      },
      {
        id: 'tyk-puppers',
        name: 'Puppers',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'velcro',
        sizes: ['M', 'L', 'XL'],
        variants: [],
        info: 'Puppy print · 7500 mL ISO · plastic · hook & loop',
      },
      {
        id: 'tyk-unicorns',
        name: 'Unicorns',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'velcro',
        sizes: ['M', 'L', 'XL'],
        variants: [],
        info: 'Unicorn print · 7500 mL ISO · plastic · hook & loop',
      },
      {
        id: 'tyk-camelot',
        name: 'Camelot',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'velcro',
        sizes: ['M', 'L', 'XL'],
        variants: [],
        info: 'Dragon landing-zone print · 7500 mL ISO · plastic · hook & loop',
      },
      {
        id: 'tyk-animooz',
        name: 'Animooz',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'velcro',
        sizes: ['M', 'L', 'XL'],
        variants: [],
        info: 'Zoo animals print · 7500 mL ISO · plastic · hook & loop',
      },
      {
        id: 'tyk-little-rascals',
        name: 'Little Rascals',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'velcro',
        sizes: ['M', 'L', 'XL'],
        variants: [],
        info: 'Printed · 7500 mL ISO · plastic · hook & loop',
      },
      {
        id: 'tyk-tinimals',
        name: 'Tinimals',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'velcro',
        sizes: ['M', 'L', 'XL'],
        variants: [],
        info: 'Printed · 7500 mL ISO · plastic · hook & loop',
      },
      {
        id: 'tyk-little-builders',
        name: 'Little Builders',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'velcro',
        sizes: ['M', 'L', 'XL'],
        variants: [],
        info: 'Construction print · 5000 mL ISO · plastic · hook & loop',
      },
      {
        id: 'tyk-potty-monsters',
        name: 'Potty Monsters',
        type: 'brief', absorbency: 'overnight', backing: 'cloth', tabs: 'velcro',
        sizes: ['M', 'L', 'XL'],
        variants: [],
        info: 'Monster print · Cuddle Cloth outer · hook & loop',
      },
      {
        id: 'tyk-purrfect-cafe',
        name: 'Purrfect Cafe',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'velcro',
        sizes: ['M', 'L', 'XL'],
        variants: [],
        info: 'Cat cafe print · 7500 mL ISO · plastic · hook & loop',
      },
      {
        id: 'tyk-little-rawrs',
        name: 'Little Rawrs',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'velcro',
        sizes: ['M', 'L', 'XL'],
        variants: [],
        info: 'Dino print · 7500 mL ISO · plastic · hook & loop',
      },
      {
        id: 'tyk-galactic',
        name: 'Galactic',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'velcro',
        sizes: ['M', 'L', 'XL'],
        variants: [],
        info: 'Space print · 7500 mL ISO · plastic · hook & loop',
      },
      {
        id: 'tyk-soggers',
        name: 'Soggers',
        type: 'pullup', absorbency: 'heavy', backing: 'cloth', tabs: 'tearaway',
        sizes: ['M', 'L', 'XL'],
        variants: [],
        info: 'Printed pull-on · tear-away sides',
      },
    ],
  },
  {
    brand: 'Bambino',
    models: [
      {
        id: 'bam-classico',
        name: 'Classico',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'taped',
        sizes: ['M', 'L', 'XL'],
        variants: ['Landing Zone', 'All Over Print'],
        info: 'Baby-blocks print · 5000 mL · plastic · wide tape tabs',
      },
      {
        id: 'bam-teddy',
        name: 'Teddy',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'taped',
        sizes: ['M', 'L', 'XL'],
        variants: [],
        info: 'Teddy landing-zone print · plastic · tape tabs',
      },
      {
        id: 'bam-bianco',
        name: 'Bianco',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'taped',
        sizes: ['M', 'L', 'XL'],
        variants: ['White'],
        info: 'All-white · extra-wide core · plastic · 4 tape tabs',
      },
      {
        id: 'bam-bianco-ultra-stretch',
        name: 'Bianco Ultra Stretch',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'velcro',
        sizes: ['M', 'L', 'XL'],
        variants: ['White'],
        info: 'All-white hybrid stretch shell · plastic · hook & loop',
      },
      {
        id: 'bam-bellissimo',
        name: 'Bellissimo',
        type: 'brief', absorbency: 'overnight', backing: 'cloth', tabs: 'taped',
        sizes: ['M', 'L', 'XL'],
        variants: ['Landing Zone', 'All Over Print'],
        info: 'Soft non-woven cover · 5000 mL · double-thick core · tape tabs',
      },
      {
        id: 'bam-magnifico',
        name: 'Magnifico',
        type: 'brief', absorbency: 'heavy', backing: 'plastic', tabs: 'velcro',
        sizes: ['M', 'L', 'XL'],
        variants: [],
        info: 'Dino all-over print · hybrid stretch waist · 4500 mL · hook & loop',
      },
      {
        id: 'bam-bloomeez',
        name: 'Bloomeez',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'velcro',
        sizes: ['M', 'L', 'XL'],
        variants: [],
        info: 'Spring all-over print · 5000 mL · plastic · hook & loop',
      },
      {
        id: 'bam-catstronaut',
        name: 'Catstronaut',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'velcro',
        sizes: ['M', 'L', 'XL'],
        variants: [],
        info: 'Galaxy all-over print · 5000 mL · plastic · hook & loop',
      },
      {
        id: 'bam-cloudee',
        name: 'Cloudee Slip-On',
        type: 'pullup', absorbency: 'heavy', backing: 'cloth', tabs: 'tearaway',
        sizes: ['M', 'L', 'XL'],
        variants: [],
        info: 'All-over print pull-on · tear-away sides',
      },
    ],
  },
  {
    brand: 'InControl',
    models: [
      {
        id: 'inc-elite-hybrid',
        name: 'Elite Hybrid',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'velcro',
        sizes: ['XS', 'S', 'M', 'L', 'XL'],
        variants: ['White'],
        info: '5400 mL · plastic · hook & loop with landing zone',
      },
      {
        id: 'inc-bedry-premium',
        name: 'BeDry Premium',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'taped',
        sizes: ['S', 'M', 'L', 'XL'],
        variants: ['White'],
        info: '12-hr Whiff-X core · plastic · tape tabs',
      },
      {
        id: 'inc-bedry-night',
        name: 'BeDry Night',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'taped',
        sizes: ['M', 'L', 'XL'],
        variants: ['White'],
        info: 'Thicker overnight BeDry · plastic · tape tabs',
      },
      {
        id: 'inc-bedry-elitecare',
        name: 'BeDry EliteCare',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'velcro',
        sizes: ['S', 'M', 'L', 'XL', '2XL'],
        variants: ['White'],
        info: '10,000 mL ISO · 12-hr · plastic · hook & loop',
      },
      {
        id: 'inc-active-air',
        name: 'Active Air',
        type: 'brief', absorbency: 'heavy', backing: 'cloth', tabs: 'taped',
        sizes: ['M', 'L', 'XL'],
        variants: ['White'],
        info: 'Breathable cloth-like · 4200 mL · tape tabs',
      },
      {
        id: 'inc-bedry-underwear',
        name: 'BeDry Ultra Premium Underwear',
        type: 'pullup', absorbency: 'heavy', backing: 'cloth', tabs: 'tearaway',
        sizes: ['M', 'L', 'XL'],
        variants: ['White'],
        info: 'Heavy pull-on · tear-away sides',
      },
    ],
  },
  {
    brand: 'Crinklz',
    models: [
      {
        id: 'crz-brief',
        name: 'Brief',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'taped',
        sizes: ['S', 'M', 'L', 'XL'],
        variants: ['Original', 'Aquanaut', 'Astronaut', 'Fairy Tale'],
        info: 'Character prints on the BetterDry shell · plastic · big tape tabs',
      },
    ],
  },
  {
    brand: 'BetterDry',
    models: [
      {
        id: 'bd-10',
        name: '10',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'taped',
        sizes: ['S', 'M', 'L', 'XL'],
        variants: ['White'],
        info: 'All-white EU classic · stretchy plastic · big tape tabs',
      },
    ],
  },
];

const slug = (s) =>
  (s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

// Swatch colors for solid-color variants, rendered locally in the picker.
// (Real manufacturer photos would either bloat the public repo or make the
// offline app phone home to vendor CDNs — a swatch stays private and true.)
// Prints and patterns have no single color, so they get no swatch.
const VARIANT_COLORS = {
  white: '#f5f3ee',
  black: '#33322f',
  blue: '#7ba7d7',
  pink: '#e8a7bf',
  purple: '#a98bc9',
};

export const variantColor = (variant) => VARIANT_COLORS[slug(variant)] || null;

export const catalogBrands = () => CATALOG.map((b) => b.brand);

export const brandModels = (brand) =>
  CATALOG.find((b) => b.brand === brand)?.models || [];

// Build the ProductForm prefill for a picked model (+ optional variant, size).
// groupId stays null: variants share the model name, so the default
// brand+name auto-grouping already folds them into one group.
export const catalogPrefill = (brand, model, variant, size) => ({
  brand,
  name: model.name,
  print: variant || '',
  type: model.type,
  absorbency: model.absorbency,
  backing: model.backing,
  tabs: model.tabs,
  size: size || model.sizes[0] || 'M',
  catalogId: model.id + (variant ? ':' + slug(variant) : ''),
});
