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
        variants: ['White', 'Black', 'Pink'],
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
  {
    brand: 'Rearz',
    models: [
      {
        id: 'rz-inspire',
        name: 'Inspire',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'taped',
        sizes: ['S', 'M', 'L', 'XL'],
        variants: ['White'],
        info: 'All-white workhorse · plastic · tape tabs',
      },
      {
        id: 'rz-inspire-plus-incontrol',
        name: 'Inspire+ InControl',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'taped',
        sizes: ['S', 'M', 'L', 'XL'],
        variants: ['White'],
        info: 'Thicker Inspire nighttime brief · plastic · tape tabs',
      },
      {
        id: 'rz-select',
        name: 'Select',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'taped',
        sizes: ['M', 'L', 'XL'],
        variants: ['White'],
        info: 'Ultra-thick white (lavender accents, scented) · plastic · tape tabs',
      },
      {
        id: 'rz-daydreamer',
        name: 'Daydreamer',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'taped',
        sizes: ['M', 'L', 'XL', '2XL'],
        variants: [],
        info: 'Sky/mice print · 11,000 mL · clear plastic · tapes (2XL: hook & loop)',
      },
      {
        id: 'rz-lil-monsters',
        name: 'Lil Monsters',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'taped',
        sizes: ['M', 'L', 'XL'],
        variants: [],
        info: 'Monster print · 11,000 mL · plastic · tapes + landing zone',
      },
      {
        id: 'rz-safari',
        name: 'Safari',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'taped',
        sizes: ['M', 'L', 'XL'],
        variants: [],
        info: 'Safari print · plastic · tapes + landing zone',
      },
      {
        id: 'rz-princess-pink',
        name: 'Princess Pink',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'taped',
        sizes: ['M', 'L', 'XL'],
        variants: [],
        info: 'Princess print · plastic · tapes + landing zone',
      },
      {
        id: 'rz-dinosaur',
        name: 'Dinosaur',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'taped',
        sizes: ['M', 'L', 'XL'],
        variants: [],
        info: 'Dino print · plastic · tapes + landing zone',
      },
      {
        id: 'rz-barnyard',
        name: 'Barnyard',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'taped',
        sizes: ['M', 'L', 'XL'],
        variants: [],
        info: 'Farm print (scented) · plastic · tapes + landing zone',
      },
      {
        id: 'rz-alpaca',
        name: 'Alpaca',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'taped',
        sizes: ['M', 'L', 'XL'],
        variants: [],
        info: 'Alpaca print · plastic · tapes + landing zone',
      },
      {
        id: 'rz-critter-caboose',
        name: 'Critter Caboose',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'taped',
        sizes: ['M', 'L', 'XL'],
        variants: [],
        info: 'Train critters print · plastic · tapes + landing zone',
      },
      {
        id: 'rz-mermaid-tales',
        name: 'Mermaid Tales',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'taped',
        sizes: ['M', 'L', 'XL'],
        variants: [],
        info: 'Mermaid print · plastic · tapes + landing zone',
      },
      {
        id: 'rz-lil-squirts-splash',
        name: 'Lil Squirts Splash',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'taped',
        sizes: ['M', 'L', 'XL'],
        variants: [],
        info: 'Water-play print · plastic · tapes + landing zone',
      },
      {
        id: 'rz-omutsu-purrfection',
        name: 'Omutsu Purrfection',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'taped',
        sizes: ['M', 'L'],
        variants: [],
        info: 'Japanese-style cat print · plastic · tapes + landing zone',
      },
      {
        id: 'rz-lil-bella',
        name: 'Lil Bella',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'taped',
        sizes: ['M', 'L', 'XL'],
        variants: [],
        info: 'Printed · plastic · tapes + landing zone',
      },
      {
        id: 'rz-rebel',
        name: 'Rebel',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'taped',
        sizes: ['M', 'L', 'XL'],
        variants: ['Original', 'Pink'],
        info: 'Rebel print in two colorways · plastic · tapes + landing zone',
      },
      {
        id: 'rz-lunar-cub',
        name: 'Lunar Cub',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'taped',
        sizes: ['M', 'L', 'XL'],
        variants: [],
        info: 'Night-sky cub print · 12,000 mL class · plastic',
      },
      {
        id: 'rz-seduction',
        name: 'Seduction',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'taped',
        sizes: ['M', 'L', 'XL'],
        variants: ['Violet'],
        info: 'Adult-styled colored shell · plastic · tape tabs',
      },
    ],
  },
  {
    brand: 'Landofgenie',
    models: [
      {
        id: 'log-solid',
        name: 'Solid',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'taped',
        sizes: ['M', 'L'],
        variants: ['White', 'Blue'],
        info: 'Solid colors · ~5000 mL · plastic · 4 tapes + landing zone',
      },
      {
        id: 'log-panda',
        name: 'Panda',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'taped',
        sizes: ['M', 'L'],
        variants: [],
        info: 'Panda print · ~5000 mL · plastic · 4 tapes',
      },
      {
        id: 'log-astronaut-bunny',
        name: 'Astronaut Bunny',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'taped',
        sizes: ['M', 'L'],
        variants: [],
        info: 'Space bunny print · plastic · 4 tapes',
      },
      {
        id: 'log-strawberry-cow',
        name: 'Strawberry Cow',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'taped',
        sizes: ['M', 'L'],
        variants: [],
        info: 'Strawberry cow print · plastic · 4 tapes',
      },
      {
        id: 'log-puppy-sweet-bakery',
        name: 'Puppy Sweet Bakery',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'taped',
        sizes: ['M', 'L'],
        variants: [],
        info: 'Puppy bakery print · plastic · 4 tapes',
      },
      {
        id: 'log-candy-castle',
        name: 'Candy Castle',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'taped',
        sizes: ['M', 'L'],
        variants: [],
        info: 'Candy castle print · plastic · 4 tapes',
      },
    ],
  },
  {
    brand: 'Dotty Diaper Co',
    models: [
      {
        id: 'ddc-white',
        name: 'White',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'taped',
        sizes: ['M', 'L', 'XL'],
        variants: ['White'],
        info: 'All-white · plastic · 4 tape tabs',
      },
      {
        id: 'ddc-dreamlike',
        name: 'Dreamlike',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'taped',
        sizes: ['M', 'L', 'XL'],
        variants: ['Blue', 'Pink'],
        info: 'Dreamlike print in two colorways · plastic · 4 tapes',
      },
      {
        id: 'ddc-teddy',
        name: 'Teddy',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'taped',
        sizes: ['M', 'L', 'XL'],
        variants: ['Blue', 'Pink'],
        info: 'Teddy print in two colorways · plastic · 4 tapes',
      },
      {
        id: 'ddc-pacifier',
        name: 'Pacifier',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'taped',
        sizes: ['M', 'L', 'XL'],
        variants: [],
        info: 'Pacifier print · plastic · 4 tapes',
      },
      {
        id: 'ddc-panda',
        name: 'Panda',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'taped',
        sizes: ['M', 'L', 'XL'],
        variants: [],
        info: 'Panda print · plastic · 4 tapes',
      },
      {
        id: 'ddc-city',
        name: 'City',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'taped',
        sizes: ['M', 'L', 'XL'],
        variants: [],
        info: 'City print · plastic · 4 tapes',
      },
      {
        id: 'ddc-pride',
        name: 'Pride',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'taped',
        sizes: ['M', 'L', 'XL'],
        variants: [],
        info: 'Pride print · plastic · 4 tapes',
      },
    ],
  },
  {
    brand: 'NRU',
    models: [
      {
        id: 'nru-str8up',
        name: 'STR8UP',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'taped',
        sizes: ['M', 'L', 'XL'],
        variants: ['White'],
        info: 'All-white · 8000 mL rating · plastic · tape tabs',
      },
      {
        id: 'nru-little-rascals',
        name: 'Little Rascals',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'taped',
        sizes: ['M', 'L', 'XL'],
        variants: [],
        info: 'Cheeky print · ~7000-8000 mL · plastic · tape tabs',
      },
      {
        id: 'nru-stompers',
        name: 'Stompers',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'taped',
        sizes: ['M', 'L', 'XL'],
        variants: [],
        info: 'Dino print · 7500 mL rating · plastic · tape tabs',
      },
      {
        id: 'nru-sprogs',
        name: 'Sprogs',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'taped',
        sizes: ['M', 'L', 'XL'],
        variants: [],
        info: 'Frog print · 8000 mL rating · plastic · tape tabs',
      },
      {
        id: 'nru-playdayz',
        name: 'PlayDayz',
        type: 'brief', absorbency: 'heavy', backing: 'plastic', tabs: 'taped',
        sizes: ['M', 'L'],
        variants: ['Blue', 'Pink'],
        info: 'Daytime printed landing zones (4 designs/pack) · 3500 mL · PE plastic',
      },
      {
        id: 'nru-step-ins',
        name: 'Step-Ins',
        type: 'pullup', absorbency: 'heavy', backing: 'cloth', tabs: 'tearaway',
        sizes: ['M', 'L', 'XL'],
        variants: [],
        info: 'Printed training-pant style pull-on · tear-away sides',
      },
    ],
  },
  {
    brand: 'MyDiaper',
    models: [
      {
        id: 'md-classic',
        name: 'Classic',
        type: 'brief', absorbency: 'heavy', backing: 'plastic', tabs: 'taped',
        sizes: ['M', 'L'],
        variants: ['White', 'Blue'],
        info: 'EU solid-color brief · plastic · tape tabs',
      },
      {
        id: 'md-night',
        name: 'Night',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'taped',
        sizes: ['M', 'L'],
        variants: [],
        info: 'Printed nighttime brief · plastic · tape tabs',
      },
    ],
  },
  {
    brand: 'Abena',
    models: [
      {
        id: 'ab-abriform-premium-2',
        name: 'Abri-Form Premium 2',
        type: 'brief', absorbency: 'heavy', backing: 'cloth', tabs: 'taped',
        sizes: ['XS', 'S', 'M', 'L', 'XL'],
        variants: [],
        info: 'Breathable cloth-backed · level 2 · flexible re-fastenable tapes',
      },
      {
        id: 'ab-abriform-premium-3',
        name: 'Abri-Form Premium 3',
        type: 'brief', absorbency: 'overnight', backing: 'cloth', tabs: 'taped',
        sizes: ['M', 'L'],
        variants: [],
        info: 'Breathable cloth-backed · level 3 (formerly Extra Air Plus)',
      },
      {
        id: 'ab-abriform-premium-4',
        name: 'Abri-Form Premium 4',
        type: 'brief', absorbency: 'overnight', backing: 'cloth', tabs: 'taped',
        sizes: ['S', 'M', 'L', 'XL'],
        variants: [],
        info: 'Breathable cloth-backed · level 4, most absorbent Premium',
      },
      {
        id: 'ab-abriform-comfort-4',
        name: 'Abri-Form Comfort 4',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'taped',
        sizes: ['M', 'L'],
        variants: [],
        info: 'Plastic-backed level 4 · 2 re-fastenable tapes per side',
      },
      {
        id: 'ab-slip-special',
        name: 'Slip Special (Classic)',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'taped',
        sizes: ['M', 'L'],
        variants: [],
        info: 'Classic-design plastic slip · level 4 · tape tabs',
      },
      {
        id: 'ab-abriflex-1',
        name: 'Abri-Flex Premium 1',
        type: 'pullup', absorbency: 'moderate', backing: 'cloth', tabs: 'tearaway',
        sizes: ['XS', 'S', 'M', 'L', 'XL', '2XL'],
        variants: [],
        info: 'Breathable pull-on · level 1 · tear-away sides',
      },
      {
        id: 'ab-abriflex-3',
        name: 'Abri-Flex Premium 3',
        type: 'pullup', absorbency: 'heavy', backing: 'cloth', tabs: 'tearaway',
        sizes: ['M', 'L', 'XL'],
        variants: [],
        info: 'Breathable pull-on · level 3, most absorbent Abri-Flex',
      },
    ],
  },
  {
    brand: 'MoliCare',
    models: [
      {
        id: 'mc-elastic-6',
        name: 'Premium Elastic 6 Drops',
        type: 'brief', absorbency: 'heavy', backing: 'cloth', tabs: 'velcro',
        sizes: ['S', 'M', 'L', 'XL'],
        variants: [],
        info: 'Elastic side panels · re-closable hook & loop tapes · breathable',
      },
      {
        id: 'mc-elastic-8',
        name: 'Premium Elastic 8 Drops',
        type: 'brief', absorbency: 'overnight', backing: 'cloth', tabs: 'velcro',
        sizes: ['S', 'M', 'L', 'XL'],
        variants: [],
        info: 'Elastic side panels · re-closable hook & loop tapes · breathable',
      },
      {
        id: 'mc-elastic-10',
        name: 'Premium Elastic 10 Drops',
        type: 'brief', absorbency: 'overnight', backing: 'cloth', tabs: 'velcro',
        sizes: ['S', 'M', 'L', 'XL'],
        variants: [],
        info: 'Highest-absorbency Elastic (formerly Maxi Plus) · hook & loop',
      },
      {
        id: 'mc-slip-maxi',
        name: 'Premium Slip Maxi',
        type: 'brief', absorbency: 'overnight', backing: 'cloth', tabs: 'taped',
        sizes: ['S', 'M', 'L'],
        variants: [],
        info: 'Classic slip cut · textile backsheet · tape tabs',
      },
      {
        id: 'mc-mobile-6',
        name: 'Premium Mobile 6 Drops',
        type: 'pullup', absorbency: 'moderate', backing: 'cloth', tabs: 'tearaway',
        sizes: ['S', 'M', 'L', 'XL'],
        variants: [],
        info: 'Breathable pull-on · tear-open side seams',
      },
      {
        id: 'mc-mobile-8',
        name: 'Premium Mobile 8 Drops',
        type: 'pullup', absorbency: 'heavy', backing: 'cloth', tabs: 'tearaway',
        sizes: ['M', 'L', 'XL'],
        variants: [],
        info: 'Breathable pull-on · tear-open side seams',
      },
      {
        id: 'mc-mobile-10',
        name: 'Premium Mobile 10 Drops',
        type: 'pullup', absorbency: 'heavy', backing: 'cloth', tabs: 'tearaway',
        sizes: ['M', 'L', 'XL'],
        variants: [],
        info: 'Most absorbent Mobile pull-on · tear-open side seams',
      },
    ],
  },
  {
    brand: 'Tranquility',
    models: [
      {
        id: 'tq-atn',
        name: 'ATN',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'taped',
        sizes: ['S', 'M', 'L', 'XL'],
        variants: [],
        info: 'All-Through-the-Night · 34 oz retention · poly-backed · tape tabs',
      },
      {
        id: 'tq-smartcore',
        name: 'SmartCore',
        type: 'brief', absorbency: 'overnight', backing: 'cloth', tabs: 'velcro',
        sizes: ['S', 'M', 'L', 'XL'],
        variants: [],
        info: 'Peach Mat core · cloth-like · re-fastenable micro-hook tabs',
      },
      {
        id: 'tq-slimline',
        name: 'SlimLine',
        type: 'brief', absorbency: 'heavy', backing: 'cloth', tabs: 'velcro',
        sizes: ['S', 'M', 'L', 'XL'],
        variants: [],
        info: 'Slimmer-fit Peach Mat brief · cloth-like',
      },
      {
        id: 'tq-overnight-underwear',
        name: 'Premium OverNight Underwear',
        type: 'pullup', absorbency: 'overnight', backing: 'cloth', tabs: 'tearaway',
        sizes: ['S', 'M', 'L', 'XL', '2XL', '3XL'],
        variants: [],
        info: '34 oz retention · 100% breathable · tear-away sides',
      },
      {
        id: 'tq-daytime-underwear',
        name: 'Premium DayTime Underwear',
        type: 'pullup', absorbency: 'heavy', backing: 'cloth', tabs: 'tearaway',
        sizes: ['M', 'L', 'XL', '2XL'],
        variants: [],
        info: '25 oz retention · 100% breathable · tear-away sides',
      },
      {
        id: 'tq-essential-briefs-heavy',
        name: 'Essential Breathable Briefs',
        type: 'brief', absorbency: 'heavy', backing: 'cloth', tabs: 'velcro',
        sizes: ['S', 'M', 'L', 'XL'],
        variants: [],
        info: 'Value line · breathable · re-fastenable tabs',
      },
      {
        id: 'tq-essential-underwear-heavy',
        name: 'Essential Underwear – Heavy',
        type: 'pullup', absorbency: 'heavy', backing: 'cloth', tabs: 'tearaway',
        sizes: ['M', 'L', 'XL', '2XL', '3XL'],
        variants: [],
        info: 'Value pull-on · 19 oz retention · tear-away sides',
      },
      {
        id: 'tq-essential-underwear-moderate',
        name: 'Essential Underwear – Moderate',
        type: 'pullup', absorbency: 'moderate', backing: 'cloth', tabs: 'tearaway',
        sizes: ['M', 'L', 'XL', '2XL'],
        variants: [],
        info: 'Value pull-on · tear-away sides',
      },
    ],
  },
  {
    brand: 'Seni',
    models: [
      {
        id: 'sn-super',
        name: 'Super',
        type: 'brief', absorbency: 'heavy', backing: 'cloth', tabs: 'velcro',
        sizes: ['S', 'M', 'L', 'XL'],
        variants: [],
        info: 'Breathable brief · elastic combi-tapes (re-attachable)',
      },
      {
        id: 'sn-super-plus',
        name: 'Super Plus',
        type: 'brief', absorbency: 'heavy', backing: 'cloth', tabs: 'velcro',
        sizes: ['S', 'M', 'L', 'XL'],
        variants: [],
        info: 'Breathable brief, step up from Super · combi-tapes',
      },
      {
        id: 'sn-super-quatro',
        name: 'Super Quatro',
        type: 'brief', absorbency: 'overnight', backing: 'cloth', tabs: 'velcro',
        sizes: ['S', 'M', 'L', 'XL'],
        variants: [],
        info: 'Most absorbent Seni · breathable · combi-tapes (also a "Regular" M/L size)',
      },
      {
        id: 'sn-active',
        name: 'Active',
        type: 'pullup', absorbency: 'moderate', backing: 'cloth', tabs: 'tearaway',
        sizes: ['S', 'M', 'L', 'XL', '2XL'],
        variants: [],
        info: 'Breathable pull-on · tear-away sides',
      },
      {
        id: 'sn-active-super',
        name: 'Active Super',
        type: 'pullup', absorbency: 'heavy', backing: 'cloth', tabs: 'tearaway',
        sizes: ['S', 'M', 'L', 'XL', '2XL'],
        variants: [],
        info: 'Heavier breathable pull-on · tear-away sides',
      },
    ],
  },
  {
    brand: 'TENA',
    models: [
      {
        id: 'tena-proskin-super',
        name: 'ProSkin Super Briefs',
        type: 'brief', absorbency: 'heavy', backing: 'cloth', tabs: 'taped',
        sizes: ['M', 'L', 'XL'],
        variants: [],
        info: 'Breathable brief · adjustable hook tabs · day/night',
      },
      {
        id: 'tena-proskin-ultra',
        name: 'ProSkin Ultra Briefs',
        type: 'brief', absorbency: 'overnight', backing: 'cloth', tabs: 'taped',
        sizes: ['M', 'L', 'XL'],
        variants: [],
        info: 'Most absorbent ProSkin brief · breathable · hook tabs',
      },
      {
        id: 'tena-stretch-super',
        name: 'ProSkin Stretch Super Briefs',
        type: 'brief', absorbency: 'heavy', backing: 'cloth', tabs: 'taped',
        sizes: ['M', 'L', 'XL', '3XL'],
        variants: [],
        info: 'Stretch-side breathable brief · full-length hook tabs',
      },
      {
        id: 'tena-stretch-ultra',
        name: 'ProSkin Stretch Ultra Briefs',
        type: 'brief', absorbency: 'overnight', backing: 'cloth', tabs: 'taped',
        sizes: ['M', 'L', 'XL', '2XL'],
        variants: [],
        info: 'Stretch-side · extra-heavy · breathable · hook tabs',
      },
      {
        id: 'tena-stretch-night',
        name: 'ProSkin Overnight Stretch Briefs',
        type: 'brief', absorbency: 'overnight', backing: 'cloth', tabs: 'taped',
        sizes: ['M', 'L', 'XL', '2XL'],
        variants: [],
        info: 'Overnight stretch brief · lie-down protection',
      },
      {
        id: 'tena-proskin-plus-underwear',
        name: 'ProSkin Plus Underwear',
        type: 'pullup', absorbency: 'moderate', backing: 'cloth', tabs: 'tearaway',
        sizes: ['S', 'M', 'L', 'XL'],
        variants: [],
        info: 'Breathable pull-on · moderate/heavy · tear-away sides',
      },
      {
        id: 'tena-men-underwear',
        name: 'ProSkin Underwear for Men',
        type: 'pullup', absorbency: 'heavy', backing: 'cloth', tabs: 'tearaway',
        sizes: ['S', 'M', 'L', 'XL'],
        variants: [],
        info: "Men's pull-on · gray · maximum · tear-away sides",
      },
      {
        id: 'tena-overnight-women',
        name: 'Sensitive Care Overnight Underwear for Women',
        type: 'pullup', absorbency: 'overnight', backing: 'cloth', tabs: 'tearaway',
        sizes: ['S', 'M', 'L', 'XL'],
        variants: [],
        info: "Women's overnight pull-on · better fit · tear-away sides",
      },
    ],
  },
  {
    brand: 'Attends',
    models: [
      {
        id: 'att-advanced',
        name: 'Advanced Briefs',
        type: 'brief', absorbency: 'heavy', backing: 'cloth', tabs: 'taped',
        sizes: ['M', 'L', 'XL'],
        variants: [],
        info: 'DermaDry core · breathable side panels · SecureGrip tabs',
      },
      {
        id: 'att-stretch',
        name: 'Stretch Briefs',
        type: 'brief', absorbency: 'overnight', backing: 'cloth', tabs: 'taped',
        sizes: ['M', 'L', 'XL'],
        variants: [],
        info: 'Ultimate absorbency · breathable stretch panels · SecureGrip tabs',
      },
      {
        id: 'att-premier',
        name: 'Premier Briefs',
        type: 'brief', absorbency: 'overnight', backing: 'cloth', tabs: 'taped',
        sizes: ['M', 'L', 'XL', '2XL'],
        variants: [],
        info: 'SmartCool 100% breathable · Dry-Lock core · overnight',
      },
      {
        id: 'att-underwear',
        name: 'Advanced Protective Underwear',
        type: 'pullup', absorbency: 'heavy', backing: 'cloth', tabs: 'tearaway',
        sizes: ['S', 'M', 'L', 'XL', '2XL'],
        variants: [],
        info: 'Pull-on · low-profile · tear-away sides',
      },
      {
        id: 'att-premier-underwear',
        name: 'Premier Protective Underwear',
        type: 'pullup', absorbency: 'overnight', backing: 'cloth', tabs: 'tearaway',
        sizes: ['S', 'M', 'L', 'XL'],
        variants: [],
        info: 'SmartCool breathable pull-on · Dry-Lock core · tear-away sides',
      },
    ],
  },
  {
    brand: 'Depend',
    models: [
      {
        id: 'dep-fresh-men',
        name: 'Fresh Protection Underwear for Men',
        type: 'pullup', absorbency: 'heavy', backing: 'cloth', tabs: 'tearaway',
        sizes: ['S', 'M', 'L', 'XL', '2XL'],
        variants: [],
        info: 'Maximum · gray · DryShield core · tear-away sides',
      },
      {
        id: 'dep-fresh-women',
        name: 'Fresh Protection Underwear for Women',
        type: 'pullup', absorbency: 'heavy', backing: 'cloth', tabs: 'tearaway',
        sizes: ['S', 'M', 'L', 'XL', '2XL'],
        variants: [],
        info: 'Maximum · blush · DryShield core · tear-away sides',
      },
      {
        id: 'dep-fitflex-men',
        name: 'FIT-FLEX Underwear for Men',
        type: 'pullup', absorbency: 'heavy', backing: 'cloth', tabs: 'tearaway',
        sizes: ['S', 'M', 'L', 'XL', '2XL'],
        variants: [],
        info: 'Maximum · gray · form-fitting · tear-away sides',
      },
      {
        id: 'dep-fitflex-women',
        name: 'FIT-FLEX Underwear for Women',
        type: 'pullup', absorbency: 'heavy', backing: 'cloth', tabs: 'tearaway',
        sizes: ['S', 'M', 'L', 'XL', '2XL'],
        variants: [],
        info: 'Maximum · blush · form-fitting · tear-away sides',
      },
      {
        id: 'dep-night-men',
        name: 'Night Defense Underwear for Men',
        type: 'pullup', absorbency: 'overnight', backing: 'cloth', tabs: 'tearaway',
        sizes: ['S', 'M', 'L', 'XL'],
        variants: [],
        info: 'Overnight · gray · reinforced core · tear-away sides',
      },
      {
        id: 'dep-night-women',
        name: 'Night Defense Underwear for Women',
        type: 'pullup', absorbency: 'overnight', backing: 'cloth', tabs: 'tearaway',
        sizes: ['S', 'M', 'L', 'XL'],
        variants: [],
        info: 'Overnight · blush · reinforced core · tear-away sides',
      },
      {
        id: 'dep-realfit-men',
        name: 'Real Fit Underwear for Men',
        type: 'pullup', absorbency: 'moderate', backing: 'cloth', tabs: 'tearaway',
        sizes: ['S', 'M', 'L', 'XL'],
        variants: [],
        info: 'Maximum (lighter core) · underwear-like fit · tear-away sides',
      },
      {
        id: 'dep-silhouette',
        name: 'Silhouette Underwear for Women',
        type: 'pullup', absorbency: 'heavy', backing: 'cloth', tabs: 'tearaway',
        sizes: ['S', 'M', 'L', 'XL'],
        variants: [],
        info: 'Maximum · shapewear feel · feminine colors · tear-away sides',
      },
      {
        id: 'dep-tabs',
        name: 'Protection with Tabs',
        type: 'brief', absorbency: 'heavy', backing: 'cloth', tabs: 'taped',
        sizes: ['M', 'L'],
        variants: [],
        info: 'Unisex tab brief · maximum · adjustable tabs',
      },
    ],
  },
  {
    brand: 'Unique Wellness',
    models: [
      {
        id: 'uw-original',
        name: 'Wellness Brief Original',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'taped',
        sizes: ['S', 'M', 'L', 'XL'],
        variants: [],
        info: 'InconTek multi-layer · heavy plastic back · ~2.6 L · side tabs',
      },
      {
        id: 'uw-superio',
        name: 'Wellness Brief Superio',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'taped',
        sizes: ['S', 'M', 'L', 'XL'],
        variants: [],
        info: 'Quiet plastic back · SpeedSorb · ~87 oz · resealable side tabs',
      },
    ],
  },
  {
    brand: 'Prevail',
    models: [
      {
        id: 'pv-air-overnight',
        name: 'Air Overnight Briefs',
        type: 'brief', absorbency: 'overnight', backing: 'cloth', tabs: 'taped',
        sizes: ['S', 'M', 'L', 'XL', '2XL'],
        variants: [],
        info: '100% breathable · MaxSorb gel · overnight · refastenable tabs',
      },
      {
        id: 'pv-perfit',
        name: 'Per-Fit Briefs',
        type: 'brief', absorbency: 'heavy', backing: 'cloth', tabs: 'taped',
        sizes: ['S', 'M', 'L', 'XL', '2XL'],
        variants: [],
        info: 'Maximum-plus · cloth-like · refastenable tabs',
      },
      {
        id: 'pv-underwear',
        name: 'Daily Protective Underwear',
        type: 'pullup', absorbency: 'heavy', backing: 'cloth', tabs: 'tearaway',
        sizes: ['S', 'M', 'L', 'XL', '2XL'],
        variants: [],
        info: 'Maximum pull-on · cloth-like · tear-away sides',
      },
    ],
  },
  {
    brand: 'Nateen',
    models: [
      {
        id: 'nat-ultima',
        name: 'Ultima Brief',
        type: 'brief', absorbency: 'overnight', backing: 'plastic', tabs: 'taped',
        sizes: ['M', 'L', 'XL'],
        variants: [],
        info: 'Highest-capacity plastic-backed brief · 12-hr · two tapes/side',
      },
      {
        id: 'nat-combi-super-ultra',
        name: 'Combi Super Ultra',
        type: 'brief', absorbency: 'overnight', backing: 'cloth', tabs: 'taped',
        sizes: ['S', 'M', 'L', 'XL'],
        variants: [],
        info: 'High-capacity breathable brief · wetness indicator · adjustable tabs',
      },
      {
        id: 'nat-combi-maxi',
        name: 'Combi Maxi',
        type: 'brief', absorbency: 'heavy', backing: 'cloth', tabs: 'taped',
        sizes: ['S', 'M', 'L', 'XL'],
        variants: [],
        info: 'Breathable brief · maximum absorbency · refastenable tabs',
      },
      {
        id: 'nat-combi-plus',
        name: 'Combi Plus',
        type: 'brief', absorbency: 'moderate', backing: 'cloth', tabs: 'taped',
        sizes: ['S', 'M', 'L', 'XL'],
        variants: [],
        info: 'Breathable brief · moderate absorbency · refastenable tabs',
      },
      {
        id: 'nat-flexi-ultra',
        name: 'Flexi Ultra Underwear',
        type: 'pullup', absorbency: 'heavy', backing: 'cloth', tabs: 'tearaway',
        sizes: ['S', 'M', 'L', 'XL'],
        variants: [],
        info: 'Breathable pull-on · heavy absorbency · tear-away sides',
      },
    ],
  },
  {
    brand: 'Medline FitRight',
    models: [
      {
        id: 'mdl-extra',
        name: 'FitRight OptiFit Extra+ Briefs',
        type: 'brief', absorbency: 'heavy', backing: 'cloth', tabs: 'taped',
        sizes: ['M', 'L', 'XL', '2XL'],
        variants: [],
        info: 'OptiFit · 4D core · breathable stretch panels · refastenable tabs',
      },
      {
        id: 'mdl-ultra',
        name: 'FitRight OptiFit Ultra Briefs',
        type: 'brief', absorbency: 'overnight', backing: 'cloth', tabs: 'taped',
        sizes: ['M', 'L', 'XL', '2XL'],
        variants: [],
        info: 'OptiFit · extra-heavy 4D core · wetness indicator · refastenable tabs',
      },
      {
        id: 'mdl-underwear',
        name: 'FitRight Ultra Protective Underwear',
        type: 'pullup', absorbency: 'heavy', backing: 'cloth', tabs: 'tearaway',
        sizes: ['S', 'M', 'L', 'XL', '2XL'],
        variants: [],
        info: 'Pull-on · heavy absorbency · tear-away sides',
      },
    ],
  },
  {
    brand: 'Cardinal Health Wings',
    models: [
      {
        id: 'chw-plus',
        name: 'Wings Plus Quilted Briefs',
        type: 'brief', absorbency: 'heavy', backing: 'cloth', tabs: 'taped',
        sizes: ['S', 'M', 'L', 'XL'],
        variants: [],
        info: 'Quilted cloth-like back · blue dryness strip · four tape tabs',
      },
      {
        id: 'chw-super',
        name: 'Wings Super Quilted Briefs',
        type: 'brief', absorbency: 'overnight', backing: 'cloth', tabs: 'taped',
        sizes: ['M', 'L', 'XL', '2XL'],
        variants: [],
        info: 'BreatheEasy quilted · maximum absorbency · four tape tabs',
      },
      {
        id: 'chw-ultra',
        name: 'Wings Ultra Quilted Briefs',
        type: 'brief', absorbency: 'heavy', backing: 'cloth', tabs: 'taped',
        sizes: ['L', 'XL'],
        variants: [],
        info: 'Quilted cloth-like back · extra-heavy · four tape tabs',
      },
      {
        id: 'chw-overnight',
        name: 'Wings Overnight Quilted Briefs',
        type: 'brief', absorbency: 'overnight', backing: 'cloth', tabs: 'taped',
        sizes: ['M', 'L', 'XL'],
        variants: [],
        info: 'BreatheEasy overnight · super-absorbent core · four tape tabs',
      },
    ],
  },
  {
    brand: 'McKesson',
    models: [
      {
        id: 'mck-ultra-brief',
        name: 'Ultra Briefs',
        type: 'brief', absorbency: 'heavy', backing: 'cloth', tabs: 'taped',
        sizes: ['S', 'M', 'L', 'XL', '2XL'],
        variants: [],
        info: 'Cloth-like back · dual core · refastenable tabs',
      },
      {
        id: 'mck-ultimate-brief',
        name: 'Ultimate Briefs',
        type: 'brief', absorbency: 'overnight', backing: 'cloth', tabs: 'taped',
        sizes: ['M', 'L', 'XL'],
        variants: [],
        info: 'Cloth-like back · maximum absorbency · refastenable tabs',
      },
      {
        id: 'mck-ultra-underwear',
        name: 'Ultra Underwear',
        type: 'pullup', absorbency: 'heavy', backing: 'cloth', tabs: 'tearaway',
        sizes: ['S', 'M', 'L', 'XL', '2XL'],
        variants: [],
        info: 'Cloth-like pull-on · heavy absorbency · tear-away sides',
      },
      {
        id: 'mck-extended-underwear',
        name: 'Extended Wear Underwear',
        type: 'pullup', absorbency: 'overnight', backing: 'cloth', tabs: 'tearaway',
        sizes: ['L', 'XL'],
        variants: [],
        info: 'Cloth-like pull-on · maximum absorbency · tear-away sides',
      },
    ],
  },
  {
    brand: 'Because',
    models: [
      {
        id: 'bec-overnight-plus',
        name: 'Premium Overnight Plus Underwear',
        type: 'pullup', absorbency: 'overnight', backing: 'cloth', tabs: 'tearaway',
        sizes: ['S', 'M', 'L', 'XL', '2XL'],
        variants: [],
        info: 'Up to 6 cups · reinforced side guards · tear-away sides',
      },
      {
        id: 'bec-maximum',
        name: 'Premium Maximum Underwear',
        type: 'pullup', absorbency: 'heavy', backing: 'cloth', tabs: 'tearaway',
        sizes: ['S', 'M', 'L', 'XL', '2XL'],
        variants: [],
        info: 'Up to 4 cups · dual core · discreet fit · tear-away sides',
      },
      {
        id: 'bec-tabbed',
        name: 'Premium Maximum Tabbed Briefs',
        type: 'brief', absorbency: 'overnight', backing: 'cloth', tabs: 'taped',
        sizes: ['S', 'M', 'L', 'XL', '2XL'],
        variants: [],
        info: 'Unisex tab brief · dual core · refastenable side tabs',
      },
    ],
  },
  {
    brand: 'Assurance',
    models: [
      {
        id: 'asr-overnight',
        name: 'Overnight Underwear',
        type: 'pullup', absorbency: 'overnight', backing: 'cloth', tabs: 'tearaway',
        sizes: ['S', 'M', 'L', 'XL', '2XL'],
        variants: [],
        info: 'Walmart brand · unisex overnight pull-on · tear-away sides',
      },
      {
        id: 'asr-max-underwear',
        name: 'Maximum Underwear',
        type: 'pullup', absorbency: 'heavy', backing: 'cloth', tabs: 'tearaway',
        sizes: ['S', 'M', 'L', 'XL', '2XL'],
        variants: [],
        info: "Walmart brand · men's & women's cuts · maximum · tear-away sides",
      },
      {
        id: 'asr-briefs',
        name: 'Unisex Briefs',
        type: 'brief', absorbency: 'heavy', backing: 'cloth', tabs: 'taped',
        sizes: ['M', 'L', 'XL'],
        variants: [],
        info: 'Walmart brand · unisex tab brief · maximum · adjustable tabs',
      },
    ],
  },
  {
    brand: 'Certainty',
    models: [
      {
        id: 'cty-briefs',
        name: 'Unisex Stretch Briefs',
        type: 'brief', absorbency: 'heavy', backing: 'cloth', tabs: 'taped',
        sizes: ['S', 'M', 'L', 'XL'],
        variants: [],
        info: 'Walgreens brand · Dry-Lock/GelBloc core · wetness indicator · grip tabs',
      },
      {
        id: 'cty-underwear-max',
        name: 'Maximum Underwear',
        type: 'pullup', absorbency: 'heavy', backing: 'cloth', tabs: 'tearaway',
        sizes: ['S', 'M', 'L', 'XL', '2XL'],
        variants: [],
        info: "Walgreens brand · men's & women's cuts · maximum · tear-away sides",
      },
      {
        id: 'cty-overnight',
        name: 'Overnight ComfortLux Underwear',
        type: 'pullup', absorbency: 'overnight', backing: 'cloth', tabs: 'tearaway',
        sizes: ['S', 'M', 'L', 'XL'],
        variants: [],
        info: 'Walgreens brand · overnight pull-on · tear-away sides',
      },
    ],
  },
  {
    brand: 'Up&Up',
    models: [
      {
        id: 'uu-max-underwear',
        name: 'Maximum Absorbency Underwear',
        type: 'pullup', absorbency: 'heavy', backing: 'cloth', tabs: 'tearaway',
        sizes: ['S', 'M', 'L', 'XL', '2XL'],
        variants: [],
        info: "Target brand (made by Attends) · men's & women's cuts · tear-away sides",
      },
    ],
  },
  {
    brand: 'Amazon Basics',
    models: [
      {
        id: 'amz-max',
        name: 'Maximum Absorbency Underwear',
        type: 'pullup', absorbency: 'heavy', backing: 'cloth', tabs: 'tearaway',
        sizes: ['S', 'M', 'L', 'XL', '2XL'],
        variants: [],
        info: "Amazon brand · men's & women's cuts · Dri-Fit · tear-away sides",
      },
      {
        id: 'amz-overnight',
        name: 'Overnight Underwear',
        type: 'pullup', absorbency: 'overnight', backing: 'cloth', tabs: 'tearaway',
        sizes: ['S', 'M', 'L', 'XL'],
        variants: [],
        info: 'Amazon brand · unisex overnight pull-on · Dri-Fit · tear-away sides',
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
  violet: '#8f6bb0',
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

// === Migration helpers (link existing manually-entered products) ===

// Normalize a brand/name for matching: lowercase, collapse whitespace, trim.
const normMatch = (s) => (s || '').toLowerCase().replace(/\s+/g, ' ').trim();

// Find the catalog model a manually-entered product corresponds to, matching
// on brand + model name (case/whitespace-insensitive). Exact-name match only,
// so it never guesses across models. Returns { brand, model } or null.
export const findCatalogModel = (brand, name) => {
  const nb = normMatch(brand);
  const nn = normMatch(name);
  if (!nb || !nn) return null;
  for (const b of CATALOG) {
    if (normMatch(b.brand) !== nb) continue;
    for (const m of b.models) {
      if (normMatch(m.name) === nn) return { brand: b.brand, model: m };
    }
  }
  return null;
};

// Build the catalogId to stamp on a matched product. If the product's own
// print/color exactly matches one of the model's variants, the variant is
// encoded too; otherwise the bare model id is used (same format the picker
// produces, so old and new inventory key off catalogId identically).
export const catalogIdFor = (model, variant) => {
  if (!model) return null;
  if (variant) {
    const hit = (model.variants || []).find((v) => slug(v) === slug(variant));
    if (hit) return model.id + ':' + slug(hit);
  }
  return model.id;
};

// Resolve a stamped catalogId back to its catalog entry (ignoring any
// ':variant' suffix). Lets the migration tool re-align an already-linked
// product to the library's current canonical brand/name/specs.
export const findCatalogById = (catalogId) => {
  if (!catalogId) return null;
  const baseId = String(catalogId).split(':')[0];
  for (const b of CATALOG) {
    for (const m of b.models) {
      if (m.id === baseId) return { brand: b.brand, model: m };
    }
  }
  return null;
};
