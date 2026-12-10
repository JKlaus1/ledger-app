// Events recorded against a wear session (a worn diaper).
//
// Each wear-session log (a "use" entry with a putOnAt time) may carry an
// optional `wettings` array, stored inline on the log object. Despite the
// name, an entry can now be one of several kinds:
//
//   { id, at, kind, amount, feel, core, tapes, posture, control, toiletWhat, note }
//
//   kind — 'wet' (default, in-diaper wetting) · 'bm' (mess in the diaper) ·
//          'toilet' (got to the toilet; the diaper came off and back on).
//          Older entries have no kind and are treated as 'wet'.
//   loggedAt — optional: when the entry was written down, as opposed to `at`
//          (when it happened). Older entries have none. See lib/catchup.js.
//   control — for wet/bm: 'voluntary' · 'couldnt_hold' · 'accident'.
//   toiletWhat — for toilet: 'pee' · 'bm' · 'both'.
//   leak — for wet/bm: true when it leaked at that moment (e.g. a small leak
//          you couldn't change for). leakEscape / leakSeverity use the same
//          values as the take-off leak detail (LEAK_ESCAPE / LEAK_SEVERITY in
//          lib/session.js). Older entries have none and count as no leak.
//
// Because it rides along on the existing log records, it needs no new
// IndexedDB store and is automatically included in backup export/import.
// Toilet uses are deliberately EXCLUDED from a diaper's load/capacity, since
// nothing went into the diaper — counting them would inflate its ceiling.

export const WETNESS = [
  { value: 'light',    label: 'Light',      weight: 1, order: 1 },
  { value: 'moderate', label: 'Moderate',   weight: 2, order: 2 },
  { value: 'heavy',    label: 'Heavy',      weight: 3, order: 3 },
  { value: 'flood',    label: 'Very heavy', weight: 4, order: 4 },
];

// How the diaper feels *after* a wetting — a rough saturation scale.
export const DIAPER_FEEL = [
  { value: 'dry',       label: 'Still dry / barely noticeable', order: 1 },
  { value: 'damp',      label: 'Slightly damp',                 order: 2 },
  { value: 'wet',       label: 'Noticeably wet',                order: 3 },
  { value: 'heavy',     label: 'Heavy / swollen',               order: 4 },
  { value: 'saturated', label: 'Saturated — near its limit',    order: 5 },
];

// Optional in-the-moment read on the core itself when you notice a wetting.
export const CORE_FEEL = [
  { value: 'firm',      label: 'Still firm',          order: 1 },
  { value: 'softening', label: 'Softening',           order: 2 },
  { value: 'clumping',  label: 'Clumping',            order: 3 },
  { value: 'shifting',  label: 'Shifting / bunching', order: 4 },
];

// Body position at the moment of the event. Optional, backward compatible.
export const POSTURES = [
  { value: 'lying',    label: 'Lying down',       order: 1 },
  { value: 'sitting',  label: 'Sitting',          order: 2 },
  { value: 'standing', label: 'Standing',         order: 3 },
  { value: 'active',   label: 'Walking / active', order: 4 },
];

// When lying down, which way you were facing. Optional sub-detail of posture
// (only meaningful when posture is 'lying'). Explains front-dry/rear-wet
// patterns — e.g. on your stomach, fluid runs to the rear and between the legs.
export const LIE_POSITIONS = [
  { value: 'back',    label: 'On my back',    order: 1 },
  { value: 'side',    label: 'On my side',    order: 2 },
  { value: 'stomach', label: 'On my stomach', order: 3 },
];

// What kind of event this entry is.
export const EVENT_KINDS = [
  { value: 'wet',    label: 'Wetting' },
  { value: 'bm',     label: 'BM (in diaper)' },
  { value: 'toilet', label: 'Toilet use' },
];

// How voluntary a wetting/BM was — the "did I mean to" axis. Optional.
export const CONTROL_LEVELS = [
  { value: 'voluntary',    label: 'On purpose',       order: 1 },
  { value: 'couldnt_hold', label: "Couldn't hold it", order: 2 },
  { value: 'accident',     label: 'True accident',    order: 3 },
];

// For a toilet use: what was done at the toilet.
export const TOILET_WHAT = [
  { value: 'pee',  label: 'Pee' },
  { value: 'bm',   label: 'BM' },
  { value: 'both', label: 'Both' },
];

export const wetnessMeta = (v) => WETNESS.find((w) => w.value === v) || null;
export const feelMeta = (v) => DIAPER_FEEL.find((f) => f.value === v) || null;
export const coreFeelMeta = (v) => CORE_FEEL.find((c) => c.value === v) || null;
export const postureMeta = (v) => POSTURES.find((p) => p.value === v) || null;

export const wetnessLabel = (v) => wetnessMeta(v)?.label || '—';
export const feelLabel = (v) => feelMeta(v)?.label || '—';
export const coreFeelLabel = (v) => coreFeelMeta(v)?.label || '—';
export const postureLabel = (v) => postureMeta(v)?.label || '—';
export const lieLabel = (v) => LIE_POSITIONS.find((p) => p.value === v)?.label || null;

export const eventKind = (e) => (e && e.kind) || 'wet';
export const eventIsWet = (e) => eventKind(e) === 'wet';
export const kindLabel = (v) => EVENT_KINDS.find((k) => k.value === v)?.label || 'Wetting';
export const controlLabel = (v) => CONTROL_LEVELS.find((c) => c.value === v)?.label || null;
export const toiletWhatLabel = (v) => TOILET_WHAT.find((t) => t.value === v)?.label || null;

// A standalone toilet-use log (type: 'toilet') — used to record a toilet trip
// when no diaper is on. Distinct from an inline 'toilet' event on a worn
// session. Both are counted together in insights.
export const isToiletLog = (l) => !!l && l.type === 'toilet';

// Did this event leak at the time it happened? Only wettings/BMs can.
export const eventLeaked = (e) => !!e && eventKind(e) !== 'toilet' && e.leak === true;

// Leak severity ranks (mirrors LEAK_SEVERITY order in lib/session.js).
const SEVERITY_ORDER = { spot: 1, clothes: 2, soaked: 3, surface: 4 };

// Did a wear session leak at all — either marked at take-off, or on any event
// while it was worn. Use this everywhere leak rates/counts are computed.
export const sessionLeaked = (l) =>
  !!l && (l.performance === 'leak' || getWettings(l).some(eventLeaked));

// Does a session carry an outcome worth counting toward a leak rate? A
// finished session with a performance rating does, and so does one still on
// that has already leaked (it can't become leak-free later).
export const sessionHasOutcome = (l) => !!l && (!!l.performance || sessionLeaked(l));

// Leak detail for a session: what was recorded at take-off wins, otherwise
// the worst event-time leak fills in (so one leak is never counted twice).
export const sessionLeakDetail = (l) => {
  if (!sessionLeaked(l)) return null;
  let escape = l.leakEscape || null;
  let severity = l.leakSeverity || null;
  if (!escape || !severity) {
    const ev = getWettings(l).filter(eventLeaked);
    const worst = ev.reduce((best, e) =>
      ((SEVERITY_ORDER[e.leakSeverity] || 0) >= (SEVERITY_ORDER[best?.leakSeverity] || 0) ? e : best), null);
    if (!severity && worst?.leakSeverity) severity = worst.leakSeverity;
    if (!escape) {
      const esc = [...new Set(ev.map((e) => e.leakEscape).filter(Boolean))];
      if (esc.length === 1) escape = esc[0];
      else if (esc.length > 1) escape = 'multiple';
    }
  }
  return { escape, severity };
};

// Always returns a time-sorted array, tolerant of older logs with no field.
export const getWettings = (log) => {
  if (!log || !Array.isArray(log.wettings)) return [];
  return [...log.wettings].sort((a, b) => (a.at || 0) - (b.at || 0));
};

// Roll a session's events into a small summary. `count`, `byAmount`, `load`,
// `peakFeel` cover wettings only (the things that actually loaded the diaper);
// BM and toilet uses are reported as separate counts so they never distort
// capacity. `list` is every event, time-sorted, for timeline rendering.
export const wettingStats = (log) => {
  const all = getWettings(log);
  const wets = all.filter(eventIsWet);
  const byAmount = { light: 0, moderate: 0, heavy: 0, flood: 0 };
  let load = 0;
  let peakOrder = 0;
  let peakFeel = null;
  wets.forEach((w) => {
    if (byAmount[w.amount] != null) byAmount[w.amount] += 1;
    load += wetnessMeta(w.amount)?.weight || 0;
    const fo = feelMeta(w.feel)?.order || 0;
    if (fo >= peakOrder) { peakOrder = fo; peakFeel = w.feel; }
  });
  const lastFeel = wets.length ? wets[wets.length - 1].feel : null;
  const bmCount = all.filter((e) => eventKind(e) === 'bm').length;
  const toiletCount = all.filter((e) => eventKind(e) === 'toilet').length;
  const accidents = all.filter(
    (e) => (eventKind(e) === 'wet' || eventKind(e) === 'bm') && e.control === 'accident'
  ).length;
  // Event-time leaks, and the running load when the first one happened —
  // a sharper "it gave out here" number than the load at take-off.
  const leakCount = all.filter(eventLeaked).length;
  let leakLoad = null;
  let running = 0;
  for (const e of all) {
    if (eventIsWet(e)) running += wetnessMeta(e.amount)?.weight || 0;
    if (eventLeaked(e)) { leakLoad = running; break; }
  }
  return {
    count: wets.length, load, lastFeel, peakFeel, byAmount, list: all,
    wetCount: wets.length, bmCount, toiletCount, eventCount: all.length, accidents,
    leakCount, leakLoad,
  };
};

// ---- Capacity profiling --------------------------------------------------
// Learn, per product, how much wetting "load" it has held before vs. without
// leaking, so the app can warn as a worn diaper nears the point it has
// historically given out. Toilet uses contribute nothing (load is wet-only).
//
// Two scoping rules keep the numbers honest:
//   Booster — a session worn WITH a booster has more capacity than the bare
//   diaper, so boosted and unboosted sessions are profiled separately. A
//   boosted dry ceiling must never inflate the bare product's ceiling (or
//   the global one). Pass { booster: true|false } to scope; null means "any"
//   (legacy behavior, kept for backward compatibility).
//   Type — the cross-product fallback can be limited to products of the same
//   type (brief/pullup/pad), so a pull-up is never compared against what a
//   premium overnight brief once held. Pass { type, products } to scope.

// Does a profile carry any usable signal at all?
export const hasCapacitySignal = (o) =>
  !!(o && (o.leakFloor != null || o.dryCeiling != null));

const boosterMatches = (l, booster) =>
  booster == null || !!l.booster === booster;

// Accumulate dry-ceiling / leak-floor over a set of sessions.
const profileOf = (sessions) => {
  let dryCeiling = null;
  let leakFloor = null;
  let dryN = 0;
  let leakN = 0;
  sessions.forEach((l) => {
    const st = wettingStats(l);
    const load = st.load;
    if (sessionLeaked(l)) {
      // Leaked mid-wear: the load when it first leaked is the real limit.
      const at = st.leakLoad != null && st.leakLoad > 0 ? st.leakLoad : load;
      leakN += 1;
      if (leakFloor == null || at < leakFloor) leakFloor = at;
    } else {
      dryN += 1;
      if (dryCeiling == null || load > dryCeiling) dryCeiling = load;
    }
  });
  return { dryCeiling, leakFloor, dryN, leakN, sampleN: sessions.length };
};

export const capacityProfile = (logs, productId, excludeLogId = null, opts = {}) => {
  const { booster = null } = opts;
  return profileOf((logs || []).filter(
    (l) => l.productId === productId && l.putOnAt &&
           l.id !== excludeLogId && wettingStats(l).count > 0 &&
           boosterMatches(l, booster)
  ));
};

// Profile across a set of product ids — used for a product's variant group,
// which shares performance stats by design.
export const groupCapacityProfile = (logs, productIds, excludeLogId = null, opts = {}) => {
  const { booster = null } = opts;
  const ids = new Set(productIds || []);
  return profileOf((logs || []).filter(
    (l) => ids.has(l.productId) && l.putOnAt &&
           l.id !== excludeLogId && wettingStats(l).count > 0 &&
           boosterMatches(l, booster)
  ));
};

// A fallback profile across every product, for when a single product has too
// little history to say anything on its own. Optionally scoped to sessions
// matching a booster state and/or a product type (type scoping requires the
// products array to resolve each session's product).
export const globalCapacity = (logs, excludeLogId = null, opts = {}) => {
  const { booster = null, type = null, products = null } = opts;
  const typeOf = type && Array.isArray(products)
    ? new Map(products.map((p) => [p.id, p.type]))
    : null;
  return profileOf((logs || []).filter(
    (l) => l.putOnAt && l.id !== excludeLogId && wettingStats(l).count > 0 &&
           boosterMatches(l, booster) &&
           (!typeOf || typeOf.get(l.productId) === type)
  ));
};

// Given a running load and a capacity profile (plus optional fallback),
// classify how close the diaper is to its historical limit.
export const capacityStatus = (load, profile, fallback = null) => {
  if (!load || load <= 0) return { level: 'none' };
  const usable = (o) => (o && (o.leakFloor != null || o.dryCeiling != null)) ? o : null;
  const src = usable(profile) || usable(fallback);
  if (!src) return { level: 'none' };
  const leakBasis = src.leakFloor != null;
  const ceiling = leakBasis ? src.leakFloor : src.dryCeiling;
  if (ceiling == null || ceiling <= 0) return { level: 'none' };
  const ratio = load / ceiling;
  let level = 'ok';
  if (leakBasis) {
    if (load >= ceiling) level = 'over';
    else if (ratio >= 0.75) level = 'watch';
  } else {
    if (load > ceiling) level = 'over';
    else if (ratio >= 0.85) level = 'watch';
  }
  return { level, basis: leakBasis ? 'leak' : 'dry', ceiling, ratio, fromProduct: src === profile };
};
