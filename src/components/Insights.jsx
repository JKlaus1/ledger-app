import React, { useMemo, useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip,
  PieChart, Pie, Cell,
} from 'recharts';
import { BarChart3, Droplets } from 'lucide-react';
import { ProductThumb, SectionHeader } from './Common';
import { LocationIcon } from './LocationManager';
import {
  productDisplayName, totalStock, dayKey, formatDuration,
} from '../lib/helpers';
import {
  WETNESS, getWettings, wettingStats, wetnessLabel, globalCapacity,
  eventKind, CONTROL_LEVELS, controlLabel,
  sessionLeaked, sessionHasOutcome, sessionLeakDetail,
} from '../lib/wetting';
import {
  CHANGE_REASONS, contextLabel, unitCost, fmtMoney,
  LEAK_ESCAPE, LEAK_SEVERITY, isWearLog, WICKING, wickingLabel,
} from '../lib/session';
import { isDrink, DRINK_KINDS, drinkKindLabel, drinkVolumeOz } from '../lib/intake';
import { eventIsLate } from '../lib/catchup';

export default function Insights({ products, logs, locations, thumbs, daysRemainingMap, drinkPresets = null }) {
  // Filter out moves - they're inventory transfers, not consumption
  const usageLogs = logs.filter((l) => l.type !== 'move');

  // A wear log is the modern put-on/take-off kind, or an older typed/untyped
  // entry that predates it. We surface how many predate the detailed schema so
  // sections that need putOnAt (timing, wettings, context) are read against
  // the right denominator instead of looking artificially sparse.
  const legacyInfo = useMemo(() => {
    const wears = logs.filter(isWearLog);
    const detailed = wears.filter((l) => l.putOnAt);
    return { total: wears.length, detailed: detailed.length, legacy: wears.length - detailed.length };
  }, [logs]);

  // Last 14 days bar chart
  const dailyData = useMemo(() => {
    const days = 14;
    const out = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(today.getTime() - i * 24 * 3600 * 1000);
      const k = dayKey(d.getTime());
      const dayCount = usageLogs.filter((l) => dayKey(l.timestamp) === k && l.period === 'day').length;
      const nightCount = usageLogs.filter((l) => dayKey(l.timestamp) === k && l.period === 'night').length;
      out.push({
        date: d.toLocaleDateString(undefined, { month: 'numeric', day: 'numeric' }),
        Day: dayCount,
        Night: nightCount,
      });
    }
    return out;
  }, [usageLogs]);

  const periodSplit = useMemo(() => {
    const day = usageLogs.filter((l) => l.period === 'day').length;
    const night = usageLogs.filter((l) => l.period === 'night').length;
    return [
      { name: 'Daytime', value: day, color: '#C9985A' },
      { name: 'Overnight', value: night, color: '#2F4A3F' },
    ];
  }, [usageLogs]);

  // Average time worn per period, from completed wear sessions. A wear that
  // was closed without a known take-off time has no real duration — skip it.
  const avgWornByPeriod = useMemo(() => {
    const calc = (period) => {
      const durs = usageLogs
        .filter((l) => l.putOnAt && l.takenOffAt != null && !l.offUnknown && l.period === period)
        .map((l) => l.takenOffAt - l.putOnAt)
        .filter((d) => d > 0);
      if (!durs.length) return null;
      return durs.reduce((a, b) => a + b, 0) / durs.length;
    };
    return { Daytime: calc('day'), Overnight: calc('night') };
  }, [usageLogs]);

  // ---- Wetting analytics ---------------------------------------------------
  // A "wear session" is any usage log with a putOnAt time. Wettings ride
  // inline on those logs. We look at how many wettings each diaper took and,
  // per product, how much load it held before leaking vs. while staying dry.
  const wettingAgg = useMemo(() => {
    const sessions = usageLogs.filter((l) => l.putOnAt);
    const amountCounts = {};
    WETNESS.forEach((w) => { amountCounts[w.value] = 0; });
    let totalWettings = 0;
    let wetSessionCount = 0;
    sessions.forEach((l) => {
      const st = wettingStats(l); // wet-only counts; BM/toilet excluded
      if (st.count > 0) wetSessionCount += 1;
      totalWettings += st.count;
      WETNESS.forEach((w) => { amountCounts[w.value] += st.byAmount[w.value] || 0; });
    });
    return {
      sessionCount: sessions.length,
      wetSessionCount,
      totalWettings,
      amountCounts,
      avgPerDiaper: sessions.length ? totalWettings / sessions.length : 0,
      avgPerWetDiaper: wetSessionCount ? totalWettings / wetSessionCount : 0,
    };
  }, [usageLogs]);

  // Per-product capacity: average "load" (summed wetting weight) on sessions
  // that leaked vs. the most it held on a session that did NOT leak. Boosted
  // wears are tallied separately — a booster adds capacity, so mixing them in
  // would inflate the bare diaper's numbers.
  const capacityByProduct = useMemo(() => {
    const m = new Map();
    usageLogs.filter((l) => l.putOnAt).forEach((l) => {
      const st = wettingStats(l);
      if (st.count === 0) return;
      if (!m.has(l.productId)) {
        m.set(l.productId, { leakLoads: [], heldLoads: [], bLeakLoads: [], bHeldLoads: [] });
      }
      const e = m.get(l.productId);
      // A leak logged mid-wear pins the load where it actually gave out.
      const leaked = sessionLeaked(l);
      const leakAt = st.leakLoad != null && st.leakLoad > 0 ? st.leakLoad : st.load;
      if (l.booster) {
        if (leaked) e.bLeakLoads.push(leakAt);
        else e.bHeldLoads.push(st.load);
      } else if (leaked) {
        e.leakLoads.push(leakAt);
      } else {
        e.heldLoads.push(st.load); // dry / used = held without leaking
      }
    });
    const avg = (arr) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : null);
    return [...m.entries()]
      .map(([id, e]) => ({
        product: products.find((p) => p.id === id),
        avgLeakLoad: avg(e.leakLoads),
        avgHeldLoad: avg(e.heldLoads),
        maxHeld: e.heldLoads.length ? Math.max(...e.heldLoads) : null,
        leakCount: e.leakLoads.length,
        heldCount: e.heldLoads.length,
        boostedMaxHeld: e.bHeldLoads.length ? Math.max(...e.bHeldLoads) : null,
        boostedAvgLeak: avg(e.bLeakLoads),
        boostedN: e.bLeakLoads.length + e.bHeldLoads.length,
      }))
      .filter((x) => x.product && (x.leakCount + x.heldCount + x.boostedN) >= 1)
      .sort((a, b) =>
        (b.avgLeakLoad ?? b.maxHeld ?? b.boostedMaxHeld ?? 0) -
        (a.avgLeakLoad ?? a.maxHeld ?? a.boostedMaxHeld ?? 0));
  }, [usageLogs, products]);

  // Fallback ceilings across all products, shown so the live capacity
  // warning's basis is visible here too — bare and boosted kept apart.
  const globalCap = useMemo(
    () => globalCapacity(usageLogs, null, { booster: false }),
    [usageLogs]
  );
  const globalCapBoosted = useMemo(
    () => globalCapacity(usageLogs, null, { booster: true }),
    [usageLogs]
  );

  // Wetting distribution by hour of day (0–23), across every session.
  //
  // A wetting written down well after the fact has a remembered time, not a
  // read one, and remembered times drift toward round hours — so by default
  // those are left out of this chart. (Entries from before entry times were
  // recorded can't be told apart and are all kept.)
  const [includeLateHours, setIncludeLateHours] = useState(false);
  const wettingByHour = useMemo(() => {
    const hours = Array.from({ length: 24 }, (_, h) => ({ hour: h, count: 0 }));
    let late = 0;
    usageLogs.filter((l) => l.putOnAt).forEach((l) => {
      getWettings(l).forEach((w) => {
        if (eventKind(w) !== 'wet') return;
        const isLate = eventIsLate(w);
        if (isLate) late += 1;
        if (isLate && !includeLateHours) return;
        const h = new Date(w.at).getHours();
        if (h >= 0 && h < 24) hours[h].count += 1;
      });
    });
    return { hours, late };
  }, [usageLogs, includeLateHours]);

  // Booster effect: leak rate and average load with vs. without a booster.
  const boosterEffect = useMemo(() => {
    const sessions = usageLogs.filter((l) => l.putOnAt);
    const grp = (withB) => {
      const s = sessions.filter((l) => !!l.booster === withB);
      const perf = s.filter(sessionHasOutcome);
      const leaks = perf.filter(sessionLeaked).length;
      const loads = s.map((l) => wettingStats(l).load).filter((x) => x > 0);
      return {
        n: s.length,
        leakRate: perf.length ? leaks / perf.length : null,
        avgLoad: loads.length ? loads.reduce((a, b) => a + b, 0) / loads.length : null,
      };
    };
    return { withB: grp(true), withoutB: grp(false) };
  }, [usageLogs]);

  // Toilet uses, BM-in-diaper, and the voluntary/accident breakdown across
  // every event. This is the continence-pattern signal.
  const eliminationAgg = useMemo(() => {
    const sessions = usageLogs.filter((l) => l.putOnAt);
    let toilet = 0, bm = 0;
    let toiletPee = 0, toiletBM = 0, toiletBoth = 0;
    const control = { voluntary: 0, couldnt_hold: 0, accident: 0 };
    sessions.forEach((l) => {
      getWettings(l).forEach((w) => {
        const k = eventKind(w);
        if (k === 'toilet') {
          toilet += 1;
          if (w.toiletWhat === 'pee') toiletPee += 1;
          else if (w.toiletWhat === 'bm') toiletBM += 1;
          else if (w.toiletWhat === 'both') toiletBoth += 1;
        } else if (k === 'bm') {
          bm += 1;
        }
        if ((k === 'wet' || k === 'bm') && w.control && control[w.control] != null) {
          control[w.control] += 1;
        }
      });
    });
    // Standalone toilet logs (toilet trips with no diaper on) count too.
    usageLogs.filter((l) => l.type === 'toilet').forEach((l) => {
      toilet += 1;
      if (l.what === 'pee') toiletPee += 1;
      else if (l.what === 'bm') toiletBM += 1;
      else if (l.what === 'both') toiletBoth += 1;
    });
    const controlTotal = control.voluntary + control.couldnt_hold + control.accident;
    return { toilet, bm, control, controlTotal, toiletPee, toiletBM, toiletBoth,
      any: toilet > 0 || bm > 0 || controlTotal > 0 };
  }, [usageLogs]);

  // Leak detail — where leaks escaped and how bad, among sessions that leaked
  // (marked at take-off or on an event while worn). One count per diaper:
  // take-off detail wins, else the worst event-time leak fills in.
  const leakDetailAgg = useMemo(() => {
    const leaks = usageLogs.filter((l) => l.putOnAt && sessionLeaked(l));
    const escape = {}; const severity = {};
    let detailed = 0;
    leaks.forEach((l) => {
      const d = sessionLeakDetail(l);
      if (d?.escape) escape[d.escape] = (escape[d.escape] || 0) + 1;
      if (d?.severity) severity[d.severity] = (severity[d.severity] || 0) + 1;
      if (d?.escape || d?.severity) detailed += 1;
    });
    return {
      leakCount: leaks.length,
      detailed,
      escapeRows: LEAK_ESCAPE.map((e) => ({ ...e, count: escape[e.value] || 0 })).filter((r) => r.count > 0),
      severityRows: LEAK_SEVERITY.map((x) => ({ ...x, count: severity[x.value] || 0 })).filter((r) => r.count > 0),
    };
  }, [usageLogs]);

  // Padding use — how far wettings wicked through the pad, overall and by
  // product, so "which diapers actually use their padding" becomes visible.
  const wickingAgg = useMemo(() => {
    const orderOf = {}; WICKING.forEach((w) => { orderOf[w.value] = w.order; });
    const rated = usageLogs.filter((l) => l.putOnAt && l.wicking);
    const overall = {}; WICKING.forEach((w) => { overall[w.value] = 0; });
    rated.forEach((l) => { overall[l.wicking] += 1; });
    const byProduct = {};
    rated.forEach((l) => {
      const b = (byProduct[l.productId] ||= { n: 0, sum: 0, frontOnly: 0 });
      b.n += 1;
      b.sum += orderOf[l.wicking] || 0;
      if (l.wicking === 'front') b.frontOnly += 1;
    });
    const productRows = Object.entries(byProduct).map(([pid, b]) => {
      const p = products.find((x) => x.id === pid);
      return {
        id: pid,
        name: p ? productDisplayName(p) : 'Unknown',
        n: b.n,
        avg: b.sum / b.n,
        frontOnly: b.frontOnly,
      };
    }).sort((a, b) => b.avg - a.avg);
    return { count: rated.length, overall, productRows };
  }, [usageLogs, products]);

  // Sleep wettings — how often wettings happen while asleep, split into naps
  // (asleep during a day wear) vs overnight (asleep during a night wear), and
  // what share of overnight wears had a sleep-wetting at all.
  const sleepAgg = useMemo(() => {
    const sessions = usageLogs.filter((l) => l.putOnAt);
    let asleep = 0, awake = 0, napAsleep = 0, nightAsleep = 0;
    let nightSessions = 0, nightWithSleepWet = 0;
    sessions.forEach((l) => {
      const wets = getWettings(l).filter((w) => eventKind(w) === 'wet');
      let hadSleepWet = false;
      wets.forEach((w) => {
        if (w.asleep) {
          asleep += 1; hadSleepWet = true;
          if (l.period === 'night') nightAsleep += 1; else napAsleep += 1;
        } else awake += 1;
      });
      if (l.period === 'night') { nightSessions += 1; if (hadSleepWet) nightWithSleepWet += 1; }
    });
    const totalWet = asleep + awake;
    return { asleep, awake, totalWet, napAsleep, nightAsleep, nightSessions, nightWithSleepWet,
      rate: totalWet ? asleep / totalWet : 0, any: asleep > 0 };
  }, [usageLogs]);

  // Usage + leak rate broken down by the context it was worn in.
  const contextStats = useMemo(() => {
    const m = new Map();
    usageLogs.filter((l) => l.putOnAt && l.context).forEach((l) => {
      if (!m.has(l.context)) m.set(l.context, { count: 0, perf: 0, leaks: 0 });
      const e = m.get(l.context);
      e.count += 1;
      if (sessionHasOutcome(l)) { e.perf += 1; if (sessionLeaked(l)) e.leaks += 1; }
    });
    return [...m.entries()]
      .map(([value, e]) => ({ value, label: contextLabel(value) || value, ...e }))
      .sort((a, b) => b.count - a.count);
  }, [usageLogs]);

  // Why changes happen — distribution of change reasons.
  const reasonStats = useMemo(() => {
    const m = new Map();
    usageLogs.filter((l) => l.putOnAt && l.changeReason).forEach((l) => {
      m.set(l.changeReason, (m.get(l.changeReason) || 0) + 1);
    });
    const total = [...m.values()].reduce((a, b) => a + b, 0);
    return {
      total,
      rows: CHANGE_REASONS
        .map((r) => ({ ...r, count: m.get(r.value) || 0 }))
        .filter((r) => r.count > 0)
        .sort((a, b) => b.count - a.count),
    };
  }, [usageLogs]);

  // Skin check summary — how often skin was noted as pink or irritated.
  const skinStat = useMemo(() => {
    const sess = usageLogs.filter((l) => l.putOnAt && l.skin);
    const flagged = sess.filter((l) => l.skin === 'irritated' || l.skin === 'pink').length;
    return { total: sess.length, flagged };
  }, [usageLogs]);

  // Top products
  const topProducts = useMemo(() => {
    const m = new Map();
    usageLogs.forEach((l) => m.set(l.productId, (m.get(l.productId) || 0) + 1));
    return [...m.entries()]
      .map(([id, count]) => ({ product: products.find((p) => p.id === id), count }))
      .filter((x) => x.product)
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  }, [usageLogs, products]);

  // Performance per product
  const performance = useMemo(() => {
    const m = new Map();
    usageLogs.forEach((l) => {
      if (!m.has(l.productId)) m.set(l.productId, { total: 0, leaks: 0, dry: 0 });
      const e = m.get(l.productId);
      e.total += 1;
      if (sessionLeaked(l)) e.leaks += 1;
      else if (l.performance === 'dry') e.dry += 1;
    });
    return [...m.entries()]
      .map(([id, e]) => ({ product: products.find((p) => p.id === id), ...e }))
      .filter((x) => x.product && x.total >= 2)
      .sort((a, b) => (b.leaks / b.total) - (a.leaks / a.total));
  }, [usageLogs, products]);

  // Usage by location
  const locationUsage = useMemo(() => {
    const m = new Map();
    usageLogs.forEach((l) => {
      if (!l.locationId) return;
      m.set(l.locationId, (m.get(l.locationId) || 0) + 1);
    });
    return [...m.entries()]
      .map(([id, count]) => ({
        location: locations.find((loc) => loc.id === id),
        count,
      }))
      .filter((x) => x.location)
      .sort((a, b) => b.count - a.count);
  }, [usageLogs, locations]);

  // Stats — "uses" means diapers put on, not every logged event.
  const wearLogs = logs.filter(isWearLog);
  const totalUses = wearLogs.length;
  const firstLog = wearLogs.length ? Math.min(...wearLogs.map((l) => l.timestamp)) : null;
  const trackingDays = firstLog
    ? Math.max(1, Math.ceil((Date.now() - firstLog) / (24 * 3600 * 1000)))
    : 0;
  const avgPerDay = trackingDays > 0 ? (totalUses / trackingDays).toFixed(1) : '0';

  // Cost & value, from each product's pack cost ÷ pack size.
  const costAnalysis = useMemo(() => {
    const rows = [];
    let totalSpent = 0;
    products.forEach((p) => {
      const uc = unitCost(p);
      if (uc == null) return;
      const uses = usageLogs.filter((l) => l.productId === p.id).length;
      const spent = uses * uc;
      totalSpent += spent;
      const perf = usageLogs.filter((l) => l.productId === p.id && sessionHasOutcome(l));
      const leaks = perf.filter(sessionLeaked).length;
      const leakRate = perf.length ? leaks / perf.length : null;
      const perGood = leakRate != null && leakRate < 1 ? uc / (1 - leakRate) : uc;
      rows.push({ product: p, unit: uc, uses, spent, leakRate, perGood });
    });
    rows.sort((a, b) => b.spent - a.spent);
    const costPerDay = trackingDays > 0 ? totalSpent / trackingDays : 0;
    return { rows, totalSpent, costPerDay, monthly: costPerDay * 30 };
  }, [products, usageLogs, trackingDays]);

  // Fluid intake — drinks logged, by kind, and a rough daily volume.
  const intakeAgg = useMemo(() => {
    const drinks = logs.filter(isDrink);
    const byKind = {}; let totalOz = 0; let exactCount = 0;
    drinks.forEach((d) => {
      byKind[d.kind] = (byKind[d.kind] || 0) + 1;
      totalOz += drinkVolumeOz(d, drinkPresets); // exact oz when given, else preset bucket
      if (Number(d.oz) > 0) exactCount += 1;
    });
    return {
      count: drinks.length,
      totalOz,
      exactCount,
      perDay: trackingDays > 0 ? drinks.length / trackingDays : 0,
      ozPerDay: trackingDays > 0 ? totalOz / trackingDays : 0,
      kindRows: DRINK_KINDS.map((k) => ({ ...k, count: byKind[k.value] || 0 })).filter((r) => r.count > 0),
    };
  }, [logs, trackingDays, drinkPresets]);

  // Format an hour (0–23) as a compact 12-hour label, e.g. 3a, 12p, 9p.
  const fmtHour = (h) => {
    const hr = ((h % 24) + 24) % 24;
    const h12 = hr % 12 === 0 ? 12 : hr % 12;
    return `${h12}${hr < 12 ? 'a' : 'p'}`;
  };

  // Auto section numbering — increments only for sections that actually render,
  // so inserting/removing a section never desyncs the labels.
  let secCount = 0;
  const secNum = () => String(++secCount).padStart(2, '0');

  const hasWetting = wettingAgg.totalWettings > 0;

  if (usageLogs.length === 0) {
    return (
      <div className="empty-state">
        <BarChart3 size={28} style={{ color: 'var(--ink-mute)' }} />
        <div className="display" style={{ fontSize: 22, marginTop: 12 }}>No data yet</div>
        <p style={{ marginTop: 8, color: 'var(--ink-soft)' }}>
          Log a few uses and patterns will start appearing here.
        </p>
      </div>
    );
  }

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <span className="display" style={{ fontSize: 24 }}>Insights</span>
      </div>

      <div style={{
        display: 'grid', gridTemplateColumns: '1fr 1fr 1fr',
        gap: 16, marginBottom: 32,
      }}>
        <div className="stat-divider" style={{ paddingTop: 10 }}>
          <div className="num" style={{ fontSize: 32, lineHeight: 1 }}>{totalUses}</div>
          <div className="eyebrow" style={{ marginTop: 6 }}>Total uses</div>
        </div>
        <div className="stat-divider" style={{ paddingTop: 10 }}>
          <div className="num" style={{ fontSize: 32, lineHeight: 1 }}>{avgPerDay}</div>
          <div className="eyebrow" style={{ marginTop: 6 }}>Avg / day</div>
        </div>
        <div className="stat-divider" style={{ paddingTop: 10 }}>
          <div className="num" style={{ fontSize: 32, lineHeight: 1 }}>{trackingDays}</div>
          <div className="eyebrow" style={{ marginTop: 6 }}>Days tracked</div>
        </div>
      </div>

      {legacyInfo.legacy > 0 && (
        <div className="card" style={{
          padding: '12px 14px', marginBottom: 28,
          borderLeft: '3px solid var(--accent)',
        }}>
          <div style={{ fontSize: 13 }}>
            {legacyInfo.legacy} of {legacyInfo.total} logged wears predate detailed tracking
          </div>
          <div style={{ fontSize: 12, color: 'var(--ink-mute)', marginTop: 4, lineHeight: 1.45 }}>
            Those early logs have no put-on/take-off time, wettings, or context.
            Timing, wetting, capacity, booster and context sections below use only
            the {legacyInfo.detailed} detailed wear{legacyInfo.detailed !== 1 ? 's' : ''};
            totals, leak rate and cost include all {legacyInfo.total}.
          </div>
        </div>
      )}

      {/* Daily chart */}
      <section style={{ marginBottom: 36 }}>
        <SectionHeader number={secNum()} title="Last 14 days" />
        <div className="card" style={{ padding: 16 }}>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={dailyData} margin={{ top: 8, right: 4, left: -16, bottom: 0 }}>
              <XAxis
                dataKey="date" tick={{ fontSize: 10, fill: '#8A8478' }}
                axisLine={{ stroke: '#DDD6C5' }} tickLine={false} interval={1}
              />
              <YAxis
                tick={{ fontSize: 10, fill: '#8A8478' }}
                axisLine={false} tickLine={false} allowDecimals={false}
              />
              <Tooltip
                contentStyle={{
                  background: '#FBF8F2', border: '1px solid #DDD6C5',
                  borderRadius: 6, fontSize: 12,
                }}
                cursor={{ fill: 'rgba(31,42,36,0.05)' }}
              />
              <Bar dataKey="Day" stackId="a" fill="#C9985A" radius={[0, 0, 0, 0]} />
              <Bar dataKey="Night" stackId="a" fill="#2F4A3F" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
          <div style={{
            display: 'flex', gap: 16, justifyContent: 'center',
            marginTop: 8, fontSize: 12, color: 'var(--ink-soft)',
          }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <span style={{ width: 10, height: 10, background: '#C9985A', borderRadius: 2 }} /> Daytime
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <span style={{ width: 10, height: 10, background: '#2F4A3F', borderRadius: 2 }} /> Overnight
            </span>
          </div>
        </div>
      </section>

      {/* Day / night */}
      <section style={{ marginBottom: 36 }}>
        <SectionHeader number={secNum()} title="Day vs. night" />
        <div className="card" style={{
          padding: 16, display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap',
        }}>
          <div style={{ width: 160, height: 160, flexShrink: 0 }}>
            <ResponsiveContainer>
              <PieChart>
                <Pie data={periodSplit} dataKey="value" innerRadius={48} outerRadius={70} paddingAngle={2}>
                  {periodSplit.map((d, i) => <Cell key={i} fill={d.color} />)}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div style={{ flex: 1, minWidth: 160 }}>
            {periodSplit.map((s) => (
              <div key={s.name} style={{ marginBottom: 14 }}>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                  <span style={{
                    width: 8, height: 8, borderRadius: 2,
                    background: s.color, display: 'inline-block',
                  }} />
                  <span style={{ fontSize: 13 }}>{s.name}</span>
                </div>
                <div className="num" style={{ fontSize: 24, marginTop: 2 }}>
                  {s.value}
                  <span style={{
                    fontSize: 13, color: 'var(--ink-mute)',
                    fontFamily: 'inherit', marginLeft: 6,
                  }}>
                    {totalUses ? `${Math.round((s.value / totalUses) * 100)}%` : '—'}
                  </span>
                </div>
                {avgWornByPeriod[s.name] != null && (
                  <div style={{ fontSize: 11, color: 'var(--ink-mute)', marginTop: 3 }}>
                    avg {formatDuration(avgWornByPeriod[s.name])} worn
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Wetting analysis */}
      {hasWetting && (
        <section style={{ marginBottom: 36 }}>
          <SectionHeader number={secNum()} title="Wetting analysis" />
          <p style={{
            fontSize: 12, color: 'var(--ink-mute)',
            marginTop: -8, marginBottom: 12, fontStyle: 'italic',
          }}>
            Across every diaper you've logged a wetting on. "Load" is a weighted
            saturation score — light 1, moderate 2, heavy 3, very heavy 4.
          </p>

          <div style={{
            display: 'grid', gridTemplateColumns: '1fr 1fr 1fr',
            gap: 16, marginBottom: 20,
          }}>
            <div className="stat-divider" style={{ paddingTop: 10 }}>
              <div className="num" style={{ fontSize: 28, lineHeight: 1 }}>
                {wettingAgg.totalWettings}
              </div>
              <div className="eyebrow" style={{ marginTop: 6 }}>Wettings</div>
            </div>
            <div className="stat-divider" style={{ paddingTop: 10 }}>
              <div className="num" style={{ fontSize: 28, lineHeight: 1 }}>
                {wettingAgg.avgPerDiaper.toFixed(1)}
              </div>
              <div className="eyebrow" style={{ marginTop: 6 }}>Avg / diaper</div>
            </div>
            <div className="stat-divider" style={{ paddingTop: 10 }}>
              <div className="num" style={{ fontSize: 28, lineHeight: 1 }}>
                {wettingAgg.avgPerWetDiaper.toFixed(1)}
              </div>
              <div className="eyebrow" style={{ marginTop: 6 }}>Avg / wet diaper</div>
            </div>
          </div>

          {/* Amount distribution */}
          <div className="card" style={{ padding: 4, marginBottom: 20 }}>
            {WETNESS.map((w) => {
              const count = wettingAgg.amountCounts[w.value] || 0;
              const pct = wettingAgg.totalWettings
                ? (count / wettingAgg.totalWettings) * 100 : 0;
              return (
                <div key={w.value} className="row-divider" style={{ padding: '12px 14px' }}>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
                    <Droplets size={14} style={{ color: 'var(--accent)', alignSelf: 'center' }} />
                    <span style={{ flex: 1, fontSize: 14 }}>{w.label}</span>
                    <span className="num" style={{ fontSize: 16 }}>{count}</span>
                    <span style={{ fontSize: 11, color: 'var(--ink-mute)', marginLeft: 4 }}>
                      {wettingAgg.totalWettings ? `${Math.round(pct)}%` : ''}
                    </span>
                  </div>
                  <div style={{
                    height: 3, background: 'var(--line-soft)',
                    borderRadius: 2, marginTop: 8, marginLeft: 24,
                  }}>
                    <div style={{
                      height: '100%', width: `${pct}%`,
                      background: 'var(--accent)', borderRadius: 2,
                    }} />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Wetting time of day */}
          <div style={{ marginBottom: 20 }}>
            <p style={{
              fontSize: 12, color: 'var(--ink-mute)',
              marginBottom: 8, fontStyle: 'italic',
            }}>
              When wettings tend to happen, by hour of day.
            </p>
            <div className="card" style={{ padding: 16 }}>
              <ResponsiveContainer width="100%" height={170}>
                <BarChart data={wettingByHour.hours} margin={{ top: 8, right: 4, left: -16, bottom: 0 }}>
                  <XAxis
                    dataKey="hour" tick={{ fontSize: 10, fill: '#8A8478' }}
                    axisLine={{ stroke: '#DDD6C5' }} tickLine={false}
                    interval={2} tickFormatter={fmtHour}
                  />
                  <YAxis
                    tick={{ fontSize: 10, fill: '#8A8478' }}
                    axisLine={false} tickLine={false} allowDecimals={false}
                  />
                  <Tooltip
                    contentStyle={{
                      background: '#FBF8F2', border: '1px solid #DDD6C5',
                      borderRadius: 6, fontSize: 12,
                    }}
                    cursor={{ fill: 'rgba(31,42,36,0.05)' }}
                    labelFormatter={(h) => fmtHour(h)}
                  />
                  <Bar dataKey="count" fill="#C9985A" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            {wettingByHour.late > 0 && (
              <p style={{ fontSize: 11, color: 'var(--ink-mute)', marginTop: 8 }}>
                {includeLateHours
                  ? `Includes ${wettingByHour.late} wetting${wettingByHour.late !== 1 ? 's' : ''} entered more than 15 min after the fact — those times are estimates. `
                  : `${wettingByHour.late} wetting${wettingByHour.late !== 1 ? 's' : ''} entered more than 15 min after the fact ${wettingByHour.late !== 1 ? 'are' : 'is'} left out — those times are estimates. `}
                <button
                  type="button"
                  onClick={() => setIncludeLateHours((v) => !v)}
                  style={{
                    background: 'none', border: 'none', padding: 0, cursor: 'pointer',
                    font: 'inherit', color: 'var(--ink)', textDecoration: 'underline',
                    textUnderlineOffset: 3,
                  }}
                >
                  {includeLateHours ? 'Leave them out' : 'Include them'}
                </button>
              </p>
            )}
          </div>

          {/* Capacity before leak, per product */}
          {capacityByProduct.length > 0 && (
            <>
              <p style={{
                fontSize: 12, color: 'var(--ink-mute)',
                marginBottom: 12, fontStyle: 'italic',
              }}>
                How much each product tends to hold — the average load when it
                leaked vs. the most it held while staying dry.
              </p>
              <div className="card" style={{ padding: 4 }}>
                {capacityByProduct.map((c) => (
                  <div key={c.product.id} className="row-divider" style={{ padding: '12px 14px' }}>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
                      <ProductThumb
                        product={c.product} thumbs={thumbs} size={20}
                        style={{ alignSelf: 'center' }}
                      />
                      <span style={{ flex: 1, fontSize: 14 }}>{productDisplayName(c.product)}</span>
                    </div>
                    <div style={{
                      display: 'flex', gap: 12, marginTop: 6,
                      marginLeft: 22, fontSize: 12, flexWrap: 'wrap',
                    }}>
                      <span style={{ color: c.avgLeakLoad != null ? 'var(--danger)' : 'var(--ink-mute)' }}>
                        {c.avgLeakLoad != null
                          ? <>leaked at <span className="num">~{c.avgLeakLoad.toFixed(1)}</span> load <span style={{ color: 'var(--ink-mute)' }}>({c.leakCount}×)</span></>
                          : 'no leaks logged'}
                      </span>
                      {c.maxHeld != null && (
                        <span style={{ color: 'var(--primary)' }}>
                          held up to <span className="num">{c.maxHeld}</span> dry <span style={{ color: 'var(--ink-mute)' }}>({c.heldCount}×)</span>
                        </span>
                      )}
                      {c.boostedN > 0 && (
                        <span style={{ color: 'var(--ink-soft)' }}>
                          + booster:{' '}
                          {c.boostedMaxHeld != null && (
                            <>held <span className="num">{c.boostedMaxHeld}</span></>
                          )}
                          {c.boostedMaxHeld != null && c.boostedAvgLeak != null && ', '}
                          {c.boostedAvgLeak != null && (
                            <>leaked <span className="num">~{c.boostedAvgLeak.toFixed(1)}</span></>
                          )}
                          <span style={{ color: 'var(--ink-mute)' }}> ({c.boostedN}×)</span>
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              {(globalCap.dryCeiling != null || globalCap.leakFloor != null || globalCapBoosted.dryCeiling != null) && (
                <p style={{
                  fontSize: 11, color: 'var(--ink-mute)',
                  marginTop: 10, fontStyle: 'italic',
                }}>
                  Without a booster, the most any diaper held dry was a load of{' '}
                  <span className="num">{globalCap.dryCeiling ?? '—'}</span>
                  {globalCap.leakFloor != null && (
                    <>; leaks have started as low as <span className="num">{globalCap.leakFloor}</span></>
                  )}
                  {globalCapBoosted.dryCeiling != null && (
                    <>. With a booster, the most held dry was <span className="num">{globalCapBoosted.dryCeiling}</span></>
                  )}. The live heads-up on a worn diaper compares like with like: its own history first, then its variants, then other diapers of the same type — booster wears against booster wears.
                </p>
              )}
            </>
          )}
        </section>
      )}

      {/* Toilet & accidents */}
      {eliminationAgg.any && (
        <section style={{ marginBottom: 36 }}>
          <SectionHeader number={secNum()} title="Toilet & accidents" />
          <p style={{
            fontSize: 12, color: 'var(--ink-mute)',
            marginTop: -8, marginBottom: 12, fontStyle: 'italic',
          }}>
            Toilet uses (diaper off, so excluded from capacity), BMs in the diaper,
            and how voluntary your wettings were.
          </p>
          <div style={{
            display: 'grid', gridTemplateColumns: '1fr 1fr 1fr',
            gap: 16, marginBottom: eliminationAgg.controlTotal > 0 ? 20 : 0,
          }}>
            <div className="stat-divider" style={{ paddingTop: 10 }}>
              <div className="num" style={{ fontSize: 28, lineHeight: 1 }}>{eliminationAgg.toilet}</div>
              <div className="eyebrow" style={{ marginTop: 6 }}>Toilet uses</div>
            </div>
            <div className="stat-divider" style={{ paddingTop: 10 }}>
              <div className="num" style={{ fontSize: 28, lineHeight: 1 }}>{eliminationAgg.bm}</div>
              <div className="eyebrow" style={{ marginTop: 6 }}>BMs in diaper</div>
            </div>
            <div className="stat-divider" style={{ paddingTop: 10 }}>
              <div className="num" style={{ fontSize: 28, lineHeight: 1 }}>{eliminationAgg.control.accident}</div>
              <div className="eyebrow" style={{ marginTop: 6 }}>Accidents</div>
            </div>
          </div>
          {eliminationAgg.controlTotal > 0 && (
            <div className="card" style={{ padding: 4 }}>
              {CONTROL_LEVELS.map((c) => {
                const count = eliminationAgg.control[c.value] || 0;
                const pct = eliminationAgg.controlTotal ? (count / eliminationAgg.controlTotal) * 100 : 0;
                return (
                  <div key={c.value} className="row-divider" style={{ padding: '12px 14px' }}>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
                      <span style={{ flex: 1, fontSize: 14 }}>{c.label}</span>
                      <span className="num" style={{ fontSize: 16 }}>{count}</span>
                      <span style={{ fontSize: 11, color: 'var(--ink-mute)', marginLeft: 4 }}>
                        {Math.round(pct)}%
                      </span>
                    </div>
                    <div style={{ height: 3, background: 'var(--line-soft)', borderRadius: 2, marginTop: 8 }}>
                      <div style={{ height: '100%', width: `${pct}%`, background: 'var(--accent)', borderRadius: 2 }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Leak detail */}
      {leakDetailAgg.leakCount > 0 && (leakDetailAgg.escapeRows.length > 0 || leakDetailAgg.severityRows.length > 0) && (
        <section style={{ marginBottom: 36 }}>
          <SectionHeader number={secNum()} title="Leak detail" />
          <p style={{
            fontSize: 12, color: 'var(--ink-mute)',
            marginTop: -8, marginBottom: 12, fontStyle: 'italic',
          }}>
            Where leaks escaped and how bad, on {leakDetailAgg.detailed} of {leakDetailAgg.leakCount} leak{leakDetailAgg.leakCount !== 1 ? 's' : ''} with detail recorded.
          </p>
          {leakDetailAgg.escapeRows.length > 0 && (
            <div className="card" style={{ padding: 4, marginBottom: leakDetailAgg.severityRows.length ? 16 : 0 }}>
              {leakDetailAgg.escapeRows.map((e) => (
                <div key={e.value} className="row-divider" style={{ padding: '12px 14px', display: 'flex', alignItems: 'baseline', gap: 10 }}>
                  <span style={{ flex: 1, fontSize: 14 }}>{e.label}</span>
                  <span className="num" style={{ fontSize: 16, color: 'var(--danger)' }}>{e.count}</span>
                </div>
              ))}
            </div>
          )}
          {leakDetailAgg.severityRows.length > 0 && (
            <div className="card" style={{ padding: 4 }}>
              {leakDetailAgg.severityRows.map((x) => (
                <div key={x.value} className="row-divider" style={{ padding: '12px 14px', display: 'flex', alignItems: 'baseline', gap: 10 }}>
                  <span style={{ flex: 1, fontSize: 14 }}>{x.label}</span>
                  <span className="num" style={{ fontSize: 16 }}>{x.count}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Sleep wettings */}
      {sleepAgg.any && (
        <section style={{ marginBottom: 36 }}>
          <SectionHeader number={secNum()} title="Sleep wettings" />
          <p style={{
            fontSize: 12, color: 'var(--ink-mute)',
            marginTop: -8, marginBottom: 12, fontStyle: 'italic',
          }}>
            How often wettings happen while you're asleep — naps (asleep on a day wear) vs overnight (asleep on a night wear).
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16, marginBottom: 20 }}>
            <div className="stat-divider" style={{ paddingTop: 10 }}>
              <div className="num" style={{ fontSize: 26, lineHeight: 1 }}>{sleepAgg.asleep}</div>
              <div className="eyebrow" style={{ marginTop: 6 }}>Asleep wettings</div>
            </div>
            <div className="stat-divider" style={{ paddingTop: 10 }}>
              <div className="num" style={{ fontSize: 26, lineHeight: 1 }}>{Math.round(sleepAgg.rate * 100)}%</div>
              <div className="eyebrow" style={{ marginTop: 6 }}>Of all wettings</div>
            </div>
            <div className="stat-divider" style={{ paddingTop: 10 }}>
              <div className="num" style={{ fontSize: 26, lineHeight: 1 }}>
                {sleepAgg.nightWithSleepWet}<span style={{ fontSize: 15, color: 'var(--ink-mute)' }}>/{sleepAgg.nightSessions}</span>
              </div>
              <div className="eyebrow" style={{ marginTop: 6 }}>Nights with one</div>
            </div>
          </div>
          <div className="card" style={{ padding: 4 }}>
            {[
              { label: 'Overnight (night wears)', count: sleepAgg.nightAsleep },
              { label: 'Naps (day wears)', count: sleepAgg.napAsleep },
            ].map((row) => {
              const pct = sleepAgg.asleep ? (row.count / sleepAgg.asleep) * 100 : 0;
              return (
                <div key={row.label} className="row-divider" style={{ padding: '12px 14px' }}>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
                    <span style={{ flex: 1, fontSize: 14 }}>{row.label}</span>
                    <span className="num" style={{ fontSize: 16 }}>{row.count}</span>
                  </div>
                  <div style={{ height: 3, background: 'var(--line-soft)', borderRadius: 2, marginTop: 8 }}>
                    <div style={{ height: '100%', width: `${pct}%`, background: 'var(--accent)', borderRadius: 2 }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Padding use (wicking) */}
      {wickingAgg.count > 0 && (
        <section style={{ marginBottom: 36 }}>
          <SectionHeader number={secNum()} title="Padding use" />
          <p style={{
            fontSize: 12, color: 'var(--ink-mute)',
            marginTop: -8, marginBottom: 12, fontStyle: 'italic',
          }}>
            How far wettings wicked through the pad at take-off, across {wickingAgg.count} rated wear{wickingAgg.count !== 1 ? 's' : ''}. A diaper that mostly swells in front is using less of its real capacity.
          </p>
          <div className="card" style={{ padding: 4, marginBottom: wickingAgg.productRows.length > 1 ? 20 : 0 }}>
            {WICKING.map((w) => {
              const count = wickingAgg.overall[w.value] || 0;
              const pct = wickingAgg.count ? (count / wickingAgg.count) * 100 : 0;
              return (
                <div key={w.value} className="row-divider" style={{ padding: '12px 14px' }}>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
                    <span style={{ flex: 1, fontSize: 14 }}>{w.label}</span>
                    <span className="num" style={{ fontSize: 16 }}>{count}</span>
                    <span style={{ fontSize: 11, color: 'var(--ink-mute)', marginLeft: 4 }}>
                      {Math.round(pct)}%
                    </span>
                  </div>
                  <div style={{ height: 3, background: 'var(--line-soft)', borderRadius: 2, marginTop: 8 }}>
                    <div style={{ height: '100%', width: `${pct}%`, background: w.value === 'front' ? 'var(--danger)' : 'var(--accent)', borderRadius: 2 }} />
                  </div>
                </div>
              );
            })}
          </div>
          {wickingAgg.productRows.length > 1 && (
            <>
              <p style={{ fontSize: 12, color: 'var(--ink-soft)', margin: '0 0 8px' }}>
                Which use more of the pad (higher = wicks further, out of 4):
              </p>
              <div className="card" style={{ padding: 4 }}>
                {wickingAgg.productRows.map((r) => (
                  <div key={r.id} className="row-divider" style={{ padding: '12px 14px', display: 'flex', alignItems: 'baseline', gap: 10 }}>
                    <span style={{ flex: 1, fontSize: 14, minWidth: 0 }}>{r.name}</span>
                    {r.frontOnly > 0 && (
                      <span style={{ fontSize: 11, color: 'var(--danger)' }}>
                        {r.frontOnly} front-only
                      </span>
                    )}
                    <span style={{ fontSize: 11, color: 'var(--ink-mute)' }}>n={r.n}</span>
                    <span className="num" style={{ fontSize: 16 }}>{r.avg.toFixed(1)}</span>
                  </div>
                ))}
              </div>
            </>
          )}
          <p style={{ fontSize: 11, color: 'var(--ink-mute)', marginTop: 10, fontStyle: 'italic' }}>
            Distribution also depends on position when wetting — posture is logged per wetting, so patterns there can explain front-only sessions.
          </p>
        </section>
      )}

      {/* Fluid intake */}
      {intakeAgg.count > 0 && (
        <section style={{ marginBottom: 36 }}>
          <SectionHeader number={secNum()} title="Fluid intake" />
          <p style={{
            fontSize: 12, color: 'var(--ink-mute)',
            marginTop: -8, marginBottom: 12, fontStyle: 'italic',
          }}>
            Drinks you've logged. As this builds up it can be lined up against wetting timing and volume.{intakeAgg.count > 0 && (intakeAgg.exactCount > 0 ? ` Volume uses exact amounts where given (${intakeAgg.exactCount} of ${intakeAgg.count}) and your size presets otherwise.` : ' Volume uses your size presets — add exact amounts on a drink to refine it.')}
          </p>
          <div style={{
            display: 'grid', gridTemplateColumns: '1fr 1fr 1fr',
            gap: 16, marginBottom: 20,
          }}>
            <div className="stat-divider" style={{ paddingTop: 10 }}>
              <div className="num" style={{ fontSize: 24, lineHeight: 1 }}>{intakeAgg.count}</div>
              <div className="eyebrow" style={{ marginTop: 6 }}>Drinks</div>
            </div>
            <div className="stat-divider" style={{ paddingTop: 10 }}>
              <div className="num" style={{ fontSize: 24, lineHeight: 1 }}>{intakeAgg.perDay.toFixed(1)}</div>
              <div className="eyebrow" style={{ marginTop: 6 }}>Per day</div>
            </div>
            <div className="stat-divider" style={{ paddingTop: 10 }}>
              <div className="num" style={{ fontSize: 24, lineHeight: 1 }}>{Math.round(intakeAgg.ozPerDay)}</div>
              <div className="eyebrow" style={{ marginTop: 6 }}>oz / day (est.)</div>
            </div>
          </div>
          <div className="card" style={{ padding: 4 }}>
            {intakeAgg.kindRows.map((k) => {
              const max = intakeAgg.kindRows[0].count;
              const pct = max ? (k.count / max) * 100 : 0;
              return (
                <div key={k.value} className="row-divider" style={{ padding: '12px 14px' }}>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
                    <span style={{ flex: 1, fontSize: 14 }}>{k.label}</span>
                    <span className="num" style={{ fontSize: 16 }}>{k.count}</span>
                  </div>
                  <div style={{ height: 3, background: 'var(--line-soft)', borderRadius: 2, marginTop: 8 }}>
                    <div style={{ height: '100%', width: `${pct}%`, background: 'var(--primary)', borderRadius: 2 }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Cost & value */}
      {costAnalysis.rows.length > 0 && (
        <section style={{ marginBottom: 36 }}>
          <SectionHeader number={secNum()} title="Cost & value" />
          <p style={{
            fontSize: 12, color: 'var(--ink-mute)',
            marginTop: -8, marginBottom: 12, fontStyle: 'italic',
          }}>
            From each product's pack cost ÷ pack size, in whatever currency you entered. Add those on a product to include it here.
          </p>
          <div style={{
            display: 'grid', gridTemplateColumns: '1fr 1fr 1fr',
            gap: 16, marginBottom: 20,
          }}>
            <div className="stat-divider" style={{ paddingTop: 10 }}>
              <div className="num" style={{ fontSize: 24, lineHeight: 1 }}>{fmtMoney(costAnalysis.monthly)}</div>
              <div className="eyebrow" style={{ marginTop: 6 }}>Est. / month</div>
            </div>
            <div className="stat-divider" style={{ paddingTop: 10 }}>
              <div className="num" style={{ fontSize: 24, lineHeight: 1 }}>{fmtMoney(costAnalysis.costPerDay)}</div>
              <div className="eyebrow" style={{ marginTop: 6 }}>Avg / day</div>
            </div>
            <div className="stat-divider" style={{ paddingTop: 10 }}>
              <div className="num" style={{ fontSize: 24, lineHeight: 1 }}>{fmtMoney(costAnalysis.totalSpent)}</div>
              <div className="eyebrow" style={{ marginTop: 6 }}>Logged spend</div>
            </div>
          </div>
          <div className="card" style={{ padding: 4 }}>
            {costAnalysis.rows.map(({ product, unit, uses, spent, leakRate, perGood }) => (
              <div key={product.id} className="row-divider" style={{ padding: '12px 14px' }}>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
                  <ProductThumb product={product} thumbs={thumbs} size={20} style={{ alignSelf: 'center' }} />
                  <span style={{ flex: 1, fontSize: 14 }}>{productDisplayName(product)}</span>
                  <span className="num" style={{ fontSize: 15 }}>{fmtMoney(unit)}</span>
                  <span style={{ fontSize: 11, color: 'var(--ink-mute)', marginLeft: 4 }}>each</span>
                </div>
                <div style={{
                  display: 'flex', gap: 12, marginTop: 6, marginLeft: 30,
                  fontSize: 12, color: 'var(--ink-mute)', flexWrap: 'wrap',
                }}>
                  <span>{uses} used · {fmtMoney(spent)} spent</span>
                  {leakRate != null && leakRate > 0 && (
                    <span style={{ color: 'var(--primary)' }}>
                      {fmtMoney(perGood)} per leak-free wear
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Boosters */}
      {boosterEffect.withB.n > 0 && (
        <section style={{ marginBottom: 36 }}>
          <SectionHeader number={secNum()} title="Boosters" />
          <p style={{
            fontSize: 12, color: 'var(--ink-mute)',
            marginTop: -8, marginBottom: 12, fontStyle: 'italic',
          }}>
            Whether adding a booster changed how often things leaked or how much was held.
          </p>
          <div className="card" style={{ padding: 4 }}>
            {[{ key: 'withB', label: 'With booster' }, { key: 'withoutB', label: 'Without booster' }].map(({ key, label }) => {
              const g = boosterEffect[key];
              return (
                <div key={key} className="row-divider" style={{ padding: '12px 14px' }}>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
                    <span style={{ flex: 1, fontSize: 14 }}>{label}</span>
                    <span style={{ fontSize: 12, color: 'var(--ink-mute)' }}>
                      {g.n} session{g.n !== 1 ? 's' : ''}
                    </span>
                  </div>
                  <div style={{
                    display: 'flex', gap: 12, marginTop: 6,
                    fontSize: 12, flexWrap: 'wrap',
                  }}>
                    <span style={{ color: g.leakRate ? 'var(--danger)' : 'var(--ink-mute)' }}>
                      {g.leakRate == null ? 'no leak data' : `${Math.round(g.leakRate * 100)}% leaked`}
                    </span>
                    <span style={{ color: 'var(--accent)' }}>
                      {g.avgLoad == null ? 'no load data' : `avg load ${g.avgLoad.toFixed(1)}`}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* By context */}
      {contextStats.length > 0 && (
        <section style={{ marginBottom: 36 }}>
          <SectionHeader number={secNum()} title="By context" />
          <p style={{
            fontSize: 12, color: 'var(--ink-mute)',
            marginTop: -8, marginBottom: 12, fontStyle: 'italic',
          }}>
            Where you were wearing it, and how often each leaked.
          </p>
          <div className="card" style={{ padding: 4 }}>
            {contextStats.map((c) => {
              const max = contextStats[0].count;
              const pct = (c.count / max) * 100;
              return (
                <div key={c.value} className="row-divider" style={{ padding: '12px 14px' }}>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
                    <span style={{ flex: 1, fontSize: 14 }}>{c.label}</span>
                    <span className="num" style={{ fontSize: 16 }}>{c.count}</span>
                    {c.perf > 0 && (
                      <span style={{
                        fontSize: 11, marginLeft: 4,
                        color: c.leaks ? 'var(--danger)' : 'var(--ink-mute)',
                      }}>
                        {Math.round((c.leaks / c.perf) * 100)}% leak
                      </span>
                    )}
                  </div>
                  <div style={{
                    height: 3, background: 'var(--line-soft)',
                    borderRadius: 2, marginTop: 8,
                  }}>
                    <div style={{
                      height: '100%', width: `${pct}%`,
                      background: 'var(--primary)', borderRadius: 2,
                    }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Why changes happen */}
      {reasonStats.total > 0 && (
        <section style={{ marginBottom: 36 }}>
          <SectionHeader number={secNum()} title="Why changes happen" />
          <p style={{
            fontSize: 12, color: 'var(--ink-mute)',
            marginTop: -8, marginBottom: 12, fontStyle: 'italic',
          }}>
            {skinStat.total > 0
              ? `Skin noted as pink or irritated on ${skinStat.flagged} of ${skinStat.total} change${skinStat.total !== 1 ? 's' : ''}.`
              : 'What prompts a change, across your logged take-offs.'}
          </p>
          <div className="card" style={{ padding: 4 }}>
            {reasonStats.rows.map((r) => {
              const pct = (r.count / reasonStats.total) * 100;
              return (
                <div key={r.value} className="row-divider" style={{ padding: '12px 14px' }}>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
                    <span style={{ flex: 1, fontSize: 14 }}>{r.label}</span>
                    <span className="num" style={{ fontSize: 16 }}>{r.count}</span>
                    <span style={{ fontSize: 11, color: 'var(--ink-mute)', marginLeft: 4 }}>
                      {Math.round(pct)}%
                    </span>
                  </div>
                  <div style={{
                    height: 3, background: 'var(--line-soft)',
                    borderRadius: 2, marginTop: 8,
                  }}>
                    <div style={{
                      height: '100%', width: `${pct}%`,
                      background: 'var(--accent)', borderRadius: 2,
                    }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Usage by location */}
      {locationUsage.length > 0 && (
        <section style={{ marginBottom: 36 }}>
          <SectionHeader number={secNum()} title="Usage by location" />
          <p style={{
            fontSize: 12, color: 'var(--ink-mute)',
            marginTop: -8, marginBottom: 12, fontStyle: 'italic',
          }}>
            Where you're consuming most. Helpful for knowing where to keep more stock.
          </p>
          <div className="card" style={{ padding: 4 }}>
            {locationUsage.map(({ location, count }) => {
              const max = locationUsage[0].count;
              const pct = (count / max) * 100;
              return (
                <div key={location.id} className="row-divider" style={{ padding: '12px 14px' }}>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
                    <LocationIcon name={location.icon} size={14} style={{ color: 'var(--ink-soft)', alignSelf: 'center' }} />
                    <span style={{ flex: 1, fontSize: 14 }}>{location.name}</span>
                    <span className="num" style={{ fontSize: 16 }}>{count}</span>
                    <span style={{ fontSize: 11, color: 'var(--ink-mute)', marginLeft: 4 }}>
                      {totalUses ? `${Math.round((count / totalUses) * 100)}%` : ''}
                    </span>
                  </div>
                  <div style={{
                    height: 3, background: 'var(--line-soft)',
                    borderRadius: 2, marginTop: 8, marginLeft: 24,
                  }}>
                    <div style={{
                      height: '100%', width: `${pct}%`,
                      background: 'var(--accent)', borderRadius: 2,
                    }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Top products */}
      {topProducts.length > 0 && (
        <section style={{ marginBottom: 36 }}>
          <SectionHeader number={secNum()} title="Most used" />
          <div className="card" style={{ padding: 4 }}>
            {topProducts.map(({ product, count }, i) => {
              const max = topProducts[0].count;
              const pct = (count / max) * 100;
              return (
                <div key={product.id} className="row-divider" style={{ padding: '12px 14px' }}>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
                    <span className="num" style={{
                      fontSize: 14, color: 'var(--ink-mute)', width: 18,
                    }}>
                      {i + 1}.
                    </span>
                    <ProductThumb
                      product={product} thumbs={thumbs} size={20}
                      style={{ alignSelf: 'center' }}
                    />
                    <span style={{ flex: 1, fontSize: 14 }}>{productDisplayName(product)}</span>
                    <span className="num" style={{ fontSize: 16 }}>{count}</span>
                  </div>
                  <div style={{
                    height: 3, background: 'var(--line-soft)',
                    borderRadius: 2, marginTop: 8, marginLeft: 28,
                  }}>
                    <div style={{
                      height: '100%', width: `${pct}%`,
                      background: 'var(--primary)', borderRadius: 2,
                    }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Performance */}
      {performance.length > 0 && (
        <section style={{ marginBottom: 36 }}>
          <SectionHeader number={secNum()} title="Performance" />
          <p style={{
            fontSize: 12, color: 'var(--ink-mute)',
            marginTop: -8, marginBottom: 12, fontStyle: 'italic',
          }}>
            Leak rate per product (only products with 2+ logs shown).
          </p>
          <div className="card" style={{ padding: 4 }}>
            {performance.map(({ product, total, leaks, dry }) => {
              const leakRate = (leaks / total) * 100;
              const dryRate = (dry / total) * 100;
              return (
                <div key={product.id} className="row-divider" style={{ padding: '12px 14px' }}>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
                    <ProductThumb
                      product={product} thumbs={thumbs} size={20}
                      style={{ alignSelf: 'center' }}
                    />
                    <span style={{ flex: 1, fontSize: 14 }}>{productDisplayName(product)}</span>
                    <span style={{ fontSize: 12, color: 'var(--ink-mute)' }}>
                      {total} log{total !== 1 ? 's' : ''}
                    </span>
                  </div>
                  <div style={{
                    display: 'flex', gap: 12, marginTop: 6,
                    marginLeft: 22, fontSize: 12,
                  }}>
                    <span style={{ color: leakRate > 0 ? 'var(--danger)' : 'var(--ink-mute)' }}>
                      {leaks} leak{leaks !== 1 ? 's' : ''} <span className="num">({Math.round(leakRate)}%)</span>
                    </span>
                    <span style={{ color: 'var(--primary)' }}>
                      {dry} dry <span className="num">({Math.round(dryRate)}%)</span>
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Days remaining */}
      <section style={{ marginBottom: 36 }}>
        <SectionHeader number={secNum()} title="Estimated days remaining" />
        <p style={{
          fontSize: 12, color: 'var(--ink-mute)',
          marginTop: -8, marginBottom: 12, fontStyle: 'italic',
        }}>
          Based on usage in the last 14 days. Restock before items run out.
        </p>
        <div className="card" style={{ padding: 4 }}>
          {products.length === 0 && (
            <div style={{ padding: 16, color: 'var(--ink-mute)', fontSize: 13 }}>
              No products yet.
            </div>
          )}
          {products.map((p) => {
            const days = daysRemainingMap[p.id];
            return (
              <div
                key={p.id}
                className="row-divider"
                style={{
                  padding: '12px 14px',
                  display: 'flex', alignItems: 'center', gap: 10,
                }}
              >
                <ProductThumb product={p} thumbs={thumbs} size={20} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 14 }}>{productDisplayName(p)}</div>
                  <div style={{ fontSize: 12, color: 'var(--ink-mute)' }}>
                    {totalStock(p)} on hand total
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div className="num" style={{ fontSize: 18 }}>
                    {days == null ? '—' : (Number.isFinite(days) ? `${days}d` : '∞')}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
