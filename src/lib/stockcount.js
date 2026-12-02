// Stock counts — replacing what the log believes is at a location with what
// is physically there.
//
// The log's stock numbers only stay right if every put-on and restock gets
// entered. They won't always, so a count is the reset: go to a spot, count
// what's on the shelf, and those numbers win. Kept in its own module so the
// arithmetic can be tested without the screen.
//
// Three records live here.
//
//   Count log — one per location counted, stored with the other logs:
//
//     { id, type: 'count', timestamp, createdAt,
//       countLocationId,            which location was counted
//       source,                     'manual' | 'file'
//       items: [{ productId, before, after }],
//       totalBefore, totalAfter }   units at that location, all products
//
//     Deliberately NOT `locationId` / `productId` at the top level: several
//     older tallies treat any log carrying those as a use at that place or
//     of that product. A count is an audit record, never a use — it sets a
//     baseline and makes no claim about where the difference went.
//
//   Count sheet — a small file listing locations and products (ids, names,
//     pack sizes, current stock). No logs, no photos, no settings. It exists
//     so a count can be prepared somewhere else — dictated, say — against
//     the right ids.
//
//   Count file — a prepared count coming back in:
//
//     { ledgerCount: 1, note?,
//       newProducts?: [{ id, brand, name, print, size, type, … }],
//       locations: [{ locationId, complete?, counts: [{ productId, count }] }] }
//
//     The same product may be listed more than once at a location (a bag
//     here, a box there); listings add up. `complete` (default true) means
//     the whole location was gone through, so anything the log has there
//     that wasn't listed is offered as "set to 0".

import {
  TYPES, ABSORBENCY, SIZES, COLORS, uid, stockAt, productDisplayName,
} from './helpers';
import { BACKINGS, TAB_TYPES } from './session';

export const DRAFTS_KEY = 'stockCountDrafts';

// A sane whole number of items.
export const isCount = (n) => Number.isInteger(n) && n >= 0 && n <= 100000;

export const isCountLog = (l) => !!l && l.type === 'count';

const own = (obj, key) => !!obj && Object.prototype.hasOwnProperty.call(obj, key);

export const unitsAt = (products, locationId) =>
  (products || []).reduce((s, p) => s + stockAt(p, locationId), 0);

// Products the log has at this location that the count didn't touch.
export const uncountedHere = (products, locationId, counts) =>
  (products || []).filter((p) => stockAt(p, locationId) > 0 && !(own(counts, p.id) && isCount(counts[p.id])));

// Turn a tally for one location into the list of what will be written.
//   counts         { [productId]: n } — only the products actually counted
//   zeroUncounted  also set to 0 anything the log has here that wasn't counted
export const planLocation = ({ products, locationId, counts, zeroUncounted = true }) => {
  const items = [];
  (products || []).forEach((p) => {
    const before = stockAt(p, locationId);
    if (own(counts, p.id) && isCount(counts[p.id])) {
      items.push({ productId: p.id, before, after: counts[p.id], counted: true });
    } else if (zeroUncounted && before > 0) {
      items.push({ productId: p.id, before, after: 0, counted: false });
    }
  });
  const totalBefore = unitsAt(products, locationId);
  const delta = items.reduce((s, i) => s + (i.after - i.before), 0);
  return {
    locationId, items,
    totalBefore, totalAfter: totalBefore + delta,
    changed: items.filter((i) => i.after !== i.before).length,
  };
};

// Apply one or more location plans (and any new products) to the product
// list. Pure: returns the new list, the records that need saving, and one
// count log per location.
export const applyCount = ({
  products, plans, newProducts = [], now = Date.now(), source = 'manual', makeId = uid,
}) => {
  const byId = new Map((products || []).map((p) => [p.id, p]));
  const added = [];
  (newProducts || []).forEach((np) => {
    if (np && np.id && !byId.has(np.id)) { byId.set(np.id, np); added.push(np.id); }
  });
  const touched = new Set(added);
  const logs = [];

  (plans || []).forEach((plan) => {
    if (!plan || !plan.locationId) return;
    const current = () => [...byId.values()];
    const totalBefore = unitsAt(current(), plan.locationId);
    const items = [];
    (plan.items || []).forEach(({ productId, after }) => {
      const p = byId.get(productId);
      if (!p || !isCount(after)) return;
      const before = stockAt(p, plan.locationId);
      if (before !== after) {
        byId.set(productId, {
          ...p,
          stock: { ...(p.stock || {}), [plan.locationId]: after },
          updatedAt: now,
        });
        touched.add(productId);
      }
      items.push({ productId, before, after });
    });
    if (!items.length) return;
    logs.push({
      id: makeId(), type: 'count', timestamp: now, createdAt: now,
      countLocationId: plan.locationId, source,
      items, totalBefore, totalAfter: unitsAt(current(), plan.locationId),
    });
  });

  const order = [...(products || []).map((p) => p.id), ...added];
  return {
    products: order.map((id) => byId.get(id)),
    changed: [...touched].map((id) => byId.get(id)),
    logs,
  };
};

// ---- Count sheet (out) ----------------------------------------------------

export const buildCountSheet = (products, locations, now = Date.now()) => ({
  ledgerCountSheet: 1,
  createdAt: new Date(now).toISOString(),
  locations: [...(locations || [])]
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
    .map((l) => ({ id: l.id, name: l.name })),
  products: [...(products || [])]
    .sort((a, b) => productDisplayName(a).localeCompare(productDisplayName(b)))
    .map((p) => ({
      id: p.id,
      label: productDisplayName(p),
      brand: p.brand || '',
      name: p.name || '',
      print: p.print || '',
      size: p.size || '',
      type: p.type || '',
      absorbency: p.absorbency || '',
      packSize: Number(p.packSize) > 0 ? Number(p.packSize) : null,
      catalogId: p.catalogId || null,
      stock: { ...(p.stock || {}) },
    })),
});

// ---- Count file (in) ------------------------------------------------------

const oneOf = (list, v, fallback) => (list.some((x) => x.value === v) ? v : fallback);
const text = (v, max = 120) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const positive = (v) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : null);

// A product that isn't in Ledger yet, in exactly the shape the product form
// saves. Anything missing or unrecognised falls back to the form's defaults.
export const normalizeNewProduct = (raw, now = Date.now()) => {
  if (!raw || typeof raw !== 'object') return null;
  const brand = text(raw.brand);
  const name = text(raw.name);
  if (!brand && !name) return null;
  return {
    id: text(raw.id, 40) || uid(),
    brand,
    name,
    type: oneOf(TYPES, raw.type, 'brief'),
    absorbency: oneOf(ABSORBENCY, raw.absorbency, 'overnight'),
    size: SIZES.includes(raw.size) ? raw.size : 'M',
    stock: {},
    packSize: positive(raw.packSize),
    cost: positive(raw.cost),
    color: COLORS.some((c) => c.hex === raw.color) ? raw.color : COLORS[0].hex,
    print: text(raw.print),
    groupId: null,
    catalogId: text(raw.catalogId, 80) || null,
    backing: oneOf(BACKINGS, raw.backing, null),
    tabs: oneOf(TAB_TYPES, raw.tabs, null),
    notes: text(raw.notes, 500),
    createdAt: now,
    updatedAt: now,
  };
};

// Read a count file against this Ledger's products and locations. Anything
// that doesn't line up is skipped and reported rather than guessed at.
// Returns { ok: true, locations: [{ locationId, complete, counts }],
//           newProducts, warnings, note } or { ok: false, error }.
export const parseCountFile = (data, { products, locations, now = Date.now() }) => {
  if (!data || typeof data !== 'object' || data.ledgerCount !== 1 || !Array.isArray(data.locations)) {
    return { ok: false, error: "That isn't a Ledger count file." };
  }
  const warnings = [];
  const known = new Map((products || []).map((p) => [p.id, p]));
  const places = new Map((locations || []).map((l) => [l.id, l]));

  const newProducts = [];
  (Array.isArray(data.newProducts) ? data.newProducts : []).forEach((raw) => {
    // Already here — the same file loaded a second time. Count it, don't re-add it.
    if (raw && raw.id && known.has(String(raw.id))) return;
    const p = normalizeNewProduct(raw, now);
    if (!p) { warnings.push('Skipped a new product with no brand or name.'); return; }
    if (known.has(p.id)) return;
    known.set(p.id, p);
    newProducts.push(p);
  });

  const merged = new Map();
  data.locations.forEach((loc) => {
    const place = loc && places.get(loc.locationId);
    if (!place) {
      warnings.push(`Skipped "${text(loc && (loc.name || loc.locationId)) || 'a location'}" — no such location in this Ledger.`);
      return;
    }
    if (!merged.has(place.id)) merged.set(place.id, { locationId: place.id, complete: true, counts: {} });
    const target = merged.get(place.id);
    if (loc.complete === false) target.complete = false;
    (Array.isArray(loc.counts) ? loc.counts : []).forEach((c) => {
      const label = text(c && (c.label || c.productId)) || 'an item';
      if (!c || !known.has(c.productId)) {
        warnings.push(`Skipped "${label}" at ${place.name} — no such product.`);
        return;
      }
      const n = typeof c.count === 'number' ? c.count : Number.NaN;
      if (!isCount(n)) {
        warnings.push(`Skipped "${label}" at ${place.name} — "${text(String(c.count), 20)}" isn't a count.`);
        return;
      }
      // Listed more than once (a bag here, a box there): add them up.
      target.counts[c.productId] = (target.counts[c.productId] || 0) + n;
    });
  });

  const out = [...merged.values()];
  if (!out.length) return { ok: false, error: 'Nothing in that file matches the locations in this Ledger.' };
  return {
    ok: true, locations: out, newProducts, warnings,
    note: text(data.note, 200),
  };
};
