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
];

const slug = (s) =>
  (s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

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
