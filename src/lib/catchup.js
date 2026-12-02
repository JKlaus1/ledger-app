// Catch-up logic — what lets Ledger cope with entries that get logged late,
// or not at all. Kept in its own module (not helpers.js) so it can be tested
// and can grow without touching the shared helpers.
//
// Everything here is optional on a log and backward compatible: older
// records simply lack the fields, and every consumer reads that as
// "not known" rather than as a value.
//
//   1. Entry time vs. event time. Next to WHEN something happened we keep
//      when it was WRITTEN DOWN:
//
//        wear log        loggedAt      when the put-on was recorded
//                        offLoggedAt   when the take-off was recorded
//        wetting event   loggedAt      when the event was recorded
//        drink / toilet / note         createdAt (these always had one)
//
//      An entry written more than LATE_MS after it happened is "estimated":
//      its time is a recollection, not a reading. That is derived, never
//      stored, so correcting a time later re-derives it on its own.
//
//   2. Wears that were never closed. A wear whose take-off went unlogged can
//      be closed with `offUnknown: true`. Its takenOffAt is set equal to
//      putOnAt — a zero-length wear — purely so it stops counting as "on
//      now". Duration stats skip it.
//
//   3. Dry check-ins. `checks: [ts, …]` on a wear log means "nothing new to
//      log as of ts", so a quiet stretch that really was dry can be told
//      apart from one that just went unlogged. `confirmedOnAt` is the last
//      time a long wear was confirmed as still on.

import { getWettings, eventKind } from './wetting';
import { isDrink, drinkVolumeOz, drinkKindLabel } from './intake';

export const MINUTE = 60 * 1000;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;

// Written down more than this long after it happened => the time is estimated.
export const LATE_MS = 15 * MINUTE;
// A wear "on" for longer than this was almost certainly never closed.
export const ABANDONED_MS = 36 * HOUR;
// No activity of any kind for this long => tracking lapsed for a while. Kept
// long on purpose: a couple of quiet days is ordinary, a silent week is not.
export const LONG_GAP_MS = 7 * DAY;
// After "yes, still on", don't ask again for this long.
export const RECONFIRM_MS = 3 * HOUR;
// Completed wears needed before the app trusts its own idea of "unusually long".
export const MIN_DURATION_SAMPLES = 8;
// Wetting gaps needed before the quiet-stretch threshold is learned.
export const MIN_GAP_SAMPLES = 10;

const num = (v) => typeof v === 'number' && Number.isFinite(v);

// ---- Entry time vs. event time --------------------------------------------

export const isLate = (at, loggedAt) => num(at) && num(loggedAt) && loggedAt - at > LATE_MS;

// A single event on a wear session (a wetting, BM or toilet use).
export const eventIsLate = (w) => !!w && isLate(w.at, w.loggedAt);

// A wear log's two ends.
export const putOnIsLate = (l) => !!l && isLate(l.putOnAt, l.loggedAt);
export const offIsUnknown = (l) => !!(l && l.offUnknown);
export const takeOffIsLate = (l) =>
  !!l && !l.offUnknown && l.takenOffAt != null && isLate(l.takenOffAt, l.offLoggedAt);

// A free-standing log — drink, toilet use or note.
export const logIsLate = (l) => !!l && isLate(l.timestamp, l.createdAt);

// ---- Small shared pieces --------------------------------------------------

// The value at or below which a fraction p of the values fall.
export const percentile = (values, p) => {
  const sorted = (values || []).filter(num).sort((a, b) => a - b);
  if (!sorted.length) return null;
  const i = Math.min(sorted.length - 1, Math.max(0, Math.ceil(p * sorted.length) - 1));
  return sorted[i];
};

const isWear = (l) => !!l && l.type !== 'move' && num(l.putOnAt);

// A blank event in the shape WettingForm writes, so one-tap entries and the
// full form produce identical records.
export const blankEvent = (kind, at, fields = {}) => ({
  at,
  kind,
  note: '',
  amount: null,
  feel: null,
  core: null,
  tapes: null,
  posture: null,
  lieSide: null,
  control: null,
  toiletWhat: null,
  asleep: false,
  ...fields,
});

export const sortEvents = (events) =>
  [...(events || [])].sort((a, b) => (a.at || 0) - (b.at || 0));

// ---- "Still wearing this?" ------------------------------------------------

// Durations of wears that were actually closed with a known take-off.
export const completedDurations = (logs, period = null) =>
  (logs || [])
    .filter((l) => isWear(l) && l.takenOffAt != null && !l.offUnknown && (!period || l.period === period))
    .map((l) => l.takenOffAt - l.putOnAt)
    .filter((d) => d > 0 && d < 2 * DAY);

// How long a wear has to run before it looks forgotten. Once there is enough
// history this is the user's own 90th-percentile wear for that period, held
// between sane bounds; before that, a plain default.
//
// `learned` is true only when passing the threshold really does mean "longer
// than nine in ten of your wears" — i.e. not when the upper bound cut it
// short of the 90th percentile — so the card never claims more than it knows.
export const staleThreshold = (logs, period) => {
  const night = period === 'night';
  const durations = completedDurations(logs, night ? 'night' : 'day');
  if (durations.length < MIN_DURATION_SAMPLES) {
    return { ms: night ? 12 * HOUR : 8 * HOUR, learned: false };
  }
  const lo = night ? 6 * HOUR : 3 * HOUR;
  const hi = night ? 14 * HOUR : 12 * HOUR;
  const p90 = percentile(durations, 0.9);
  const ms = Math.min(hi, Math.max(lo, p90));
  return { ms, learned: ms >= p90 };
};

// ---- "Anything since…?" ---------------------------------------------------

// Waking gaps between one wetting and the next (or put-on and the first).
export const wettingGaps = (logs, period = null) => {
  const out = [];
  (logs || []).forEach((l) => {
    if (!isWear(l) || (period && l.period !== period)) return;
    let prev = l.putOnAt;
    getWettings(l).forEach((w) => {
      if (eventKind(w) !== 'wet' || !num(w.at)) return;
      const gap = w.at - prev;
      if (!w.asleep && gap > 0 && gap < 12 * HOUR) out.push(gap);
      prev = Math.max(prev, w.at);
    });
  });
  return out;
};

// How long with nothing logged before the app asks. Overnight wears are
// expected to go quiet, so they get a long fixed window; daytime wears use
// the user's own rhythm once there is enough of it.
export const quietThreshold = (logs, period) => {
  if (period === 'night') return 6 * HOUR;
  const gaps = wettingGaps(logs, 'day');
  if (gaps.length < MIN_GAP_SAMPLES) return 3 * HOUR;
  return Math.min(5 * HOUR, Math.max(2 * HOUR, percentile(gaps, 0.75)));
};

// The most recent moment the wear is accounted for: when it went on, the
// latest event, the latest time an event was entered, or the latest dry
// check-in. (Entering a back-dated put-on deliberately does NOT count — right
// after one is the moment to ask what happened since.)
export const lastSignal = (wear) => {
  if (!wear) return null;
  let t = num(wear.putOnAt) ? wear.putOnAt : 0;
  getWettings(wear).forEach((w) => {
    if (num(w.at)) t = Math.max(t, w.at);
    if (num(w.loggedAt)) t = Math.max(t, w.loggedAt);
  });
  (Array.isArray(wear.checks) ? wear.checks : []).forEach((c) => {
    if (num(c)) t = Math.max(t, c);
  });
  return t;
};

export const lastCheck = (wear) => {
  const checks = (wear && Array.isArray(wear.checks) ? wear.checks : []).filter(num);
  return checks.length ? Math.max(...checks) : null;
};

// When anything last HAPPENED, by event time. Entry times are ignored on
// purpose: closing out an old wear today doesn't mean the months in between
// were tracked.
export const lastActivity = (logs) => {
  let t = null;
  (logs || []).forEach((l) => {
    if (!l) return;
    [l.timestamp, l.takenOffAt].forEach((v) => {
      if (num(v) && (t == null || v > t)) t = v;
    });
  });
  return t;
};

// ---- Which catch-up card (if any) to show ---------------------------------
//
//   abandoned  the open wear has run so long it was clearly never closed
//   stale      the open wear has outlasted the user's usual
//   quiet      wearing, and nothing logged for a while
//   gap        nothing on, and nothing logged for a long time
//
// At most one at a time, most pressing first.
export const catchUpState = ({ logs, activeWear, now = Date.now(), gapAckAt = null }) => {
  if (activeWear && num(activeWear.putOnAt)) {
    const on = now - activeWear.putOnAt;
    if (on > ABANDONED_MS) {
      return { kind: 'abandoned', since: activeWear.putOnAt, on };
    }
    const threshold = staleThreshold(logs, activeWear.period);
    const confirmed = num(activeWear.confirmedOnAt) ? activeWear.confirmedOnAt : 0;
    if (on > threshold.ms && now - confirmed > RECONFIRM_MS) {
      return {
        kind: 'stale', on,
        threshold: threshold.ms, learned: threshold.learned,
        period: activeWear.period === 'night' ? 'night' : 'day',
      };
    }
    const since = lastSignal(activeWear);
    if (now - since > quietThreshold(logs, activeWear.period)) {
      return { kind: 'quiet', since, gap: now - since };
    }
    return null;
  }

  const last = lastActivity(logs);
  if (last != null && now - last > LONG_GAP_MS && !(num(gapAckAt) && gapAckAt >= last)) {
    return { kind: 'gap', since: last, gap: now - last };
  }
  return null;
};

// ---- One-tap drinks -------------------------------------------------------

// The drinks logged most often lately, as ready-to-repeat choices. Grouped by
// kind + volume so "medium water" and "16oz water" don't show up twice.
export const quickDrinks = (logs, presets = null, limit = 3) => {
  const recent = (logs || [])
    .filter(isDrink)
    .sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0))
    .slice(0, 60);
  const combos = new Map();
  recent.forEach((d, rank) => {
    const kind = d.kind || 'other';
    const volume = drinkVolumeOz(d, presets);
    const key = `${kind}|${volume}`;
    if (!combos.has(key)) {
      combos.set(key, {
        key, kind,
        size: d.size || 'medium',
        oz: Number(d.oz) > 0 ? Number(d.oz) : null,
        volume, count: 0, rank,
      });
    }
    combos.get(key).count += 1;
  });
  return [...combos.values()]
    .sort((a, b) => b.count - a.count || a.rank - b.rank)
    .slice(0, limit)
    .map((c) => ({
      ...c,
      label: c.volume > 0
        ? `${drinkKindLabel(c.kind)} · ${Math.round(c.volume * 10) / 10}oz`
        : drinkKindLabel(c.kind),
    }));
};
