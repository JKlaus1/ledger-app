import React, { useMemo, useState, useEffect, useRef } from 'react';
import {
  Plus, ChevronRight, Sun, Moon, ArrowRight, Repeat, X, Clock, Droplets,
  StickyNote, GlassWater, Toilet, Pencil, Check, ClipboardCheck,
} from 'lucide-react';
import { ProductThumb, Eyebrow, SectionHeader, Pill } from './Common';
import { LocationIcon } from './LocationManager';
import { WettingSummary, CapacityMeter, capacityRead } from './WettingForm';
import CatchUpCard from './CatchUpCard';
import QuickLog from './QuickLog';
import {
  ABSORBENCY, formatDate, formatTime, isToday,
  productDisplayName, totalStock, formatDuration, wearDuration,
} from '../lib/helpers';
import { groupProducts, groupKeyOf } from '../lib/variants';
import { isWearLog } from '../lib/session';
import { getWettings, isToiletLog, toiletWhatLabel, sessionLeaked } from '../lib/wetting';
import { isDrink, drinkKindLabel, drinkSizeLabel } from '../lib/intake';
import {
  catchUpState, quickDrinks, lastCheck,
  putOnIsLate, takeOffIsLate, offIsUnknown, logIsLate,
} from '../lib/catchup';
import { isCountLog } from '../lib/stockcount';

// How a drink, a no-diaper toilet use, a note, or a stock count reads in
// "Recent activity". (Wears and moves are product rows and are handled where
// they render.)
const describeOther = (l, locations) => {
  if (isCountLog(l)) {
    const loc = (locations || []).find((x) => x.id === l.countLocationId);
    return {
      Icon: ClipboardCheck, tint: 'var(--primary)',
      title: `Stock count${loc ? ` · ${loc.name}` : ''}`,
      tag: `${l.totalBefore} → ${l.totalAfter}`,
    };
  }
  if (isDrink(l)) {
    const amount = Number(l.oz) > 0
      ? ` · ${l.oz}oz`
      : (l.size ? ` · ${drinkSizeLabel(l.size).toLowerCase()}` : '');
    return { Icon: GlassWater, tint: 'var(--primary)', title: `${drinkKindLabel(l.kind)}${amount}`, tag: 'Drink' };
  }
  if (isToiletLog(l)) {
    const what = toiletWhatLabel(l.what);
    return {
      Icon: Toilet, tint: 'var(--primary)',
      title: `Toilet use${what ? ` · ${what.toLowerCase()}` : ''}`, tag: 'No diaper',
    };
  }
  if (l.type === 'note') {
    return { Icon: StickyNote, tint: 'var(--accent)', title: l.text || 'Note', tag: 'Note' };
  }
  return null;
};

const stamp = (ts) => (
  isToday(ts) ? `Today, ${formatTime(ts)}` : `${formatDate(ts)}, ${formatTime(ts)}`
);

export default function Dashboard({
  products, logs, locations, thumbs, activeWear,
  drinkPresets, gapAckAt,
  onAddProduct, onAddLocation,
  onPutOn, onChangeOut, onTakeOff, onUndoWear, onLogWetting, onEditWear,
  onRestock, onMove, onAddNote, onAddDrink, onAddToilet, onPhotoTap,
  // One-tap logging. Each returns a descriptor of what it just wrote (or
  // null), which drives the "Add detail · Undo" strip.
  onQuickWet, onQuickToilet, onQuickDrink, onEditQuick, onUndoQuick,
  // Catch-up answers.
  onDryCheck, onStillOn, onCloseUnknown, onAckGap, onCountStock,
}) {
  const today = new Date();

  // Tick every minute so the "worn for…" duration and the catch-up prompts
  // stay fresh while a diaper is on.
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!activeWear) return;
    const t = setInterval(() => setTick((n) => n + 1), 60000);
    return () => clearInterval(t);
  }, [activeWear]);

  // The entry most recently made with one tap, kept briefly so it can be
  // detailed or undone.
  const [lastQuick, setLastQuick] = useState(null);
  useEffect(() => {
    if (!lastQuick) return undefined;
    const t = setTimeout(() => setLastQuick(null), 15000);
    return () => clearTimeout(t);
  }, [lastQuick]);

  // One tap means one entry: a second tap landing within a moment of the
  // first is a bounce or a slip, not a second wetting.
  const lastTapAt = useRef(0);
  const quick = (fn) => (...args) => {
    const t = Date.now();
    if (t - lastTapAt.current < 700) return;
    lastTapAt.current = t;
    const made = fn ? fn(...args) : null;
    setLastQuick(made || null);
  };
  const editQuick = (q) => { setLastQuick(null); if (onEditQuick) onEditQuick(q); };
  const undoQuick = (q) => { setLastQuick(null); if (onUndoQuick) onUndoQuick(q); };

  // Wear logs only — diapers actually put on. Notes, drinks, toilet logs and
  // moves are not "uses" and must not inflate the today / most-used counts.
  const wearLogs = logs.filter(isWearLog);
  const todayLogs = wearLogs.filter((l) => isToday(l.timestamp));
  const grandTotal = products.reduce((s, p) => s + totalStock(p), 0);

  // Low stock = total across all locations <= 5 (matches spirit of original)
  const lowStock = products
    .filter((p) => totalStock(p) > 0 && totalStock(p) <= 5)
    .sort((a, b) => totalStock(a) - totalStock(b));
  const outOfStock = products.filter((p) => totalStock(p) <= 0);

  // Most-used products (grouped by variant) in the last 14 days
  const quickGroups = useMemo(() => {
    const cutoff = Date.now() - 14 * 24 * 3600 * 1000;
    const groups = groupProducts(products);
    const byKey = new Map(groups.map((g) => [g.key, g]));
    const counts = new Map();
    wearLogs.filter((l) => l.timestamp >= cutoff).forEach((l) => {
      const p = products.find((x) => x.id === l.productId);
      if (!p) return;
      const k = groupKeyOf(p);
      counts.set(k, (counts.get(k) || 0) + 1);
    });
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([k]) => byKey.get(k))
      .filter((g) => g && g.total > 0)
      .slice(0, 3);
  }, [wearLogs, products]);

  // Has the log probably fallen behind? At most one prompt at a time.
  const catchUp = useMemo(
    () => catchUpState({ logs, activeWear, now: Date.now(), gapAckAt }),
    // `tick` is here so the answer is re-evaluated as time passes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [logs, activeWear, gapAckAt, tick]
  );

  // The drinks worth offering as one-tap repeats.
  const drinkChoices = useMemo(() => quickDrinks(logs, drinkPresets), [logs, drinkPresets]);

  // Live capacity read for the diaper that's on — the same number the diaper
  // log shows, so one-tap entries still get the "nearing its limit" heads-up.
  const wornProduct = activeWear ? products.find((p) => p.id === activeWear.productId) : null;
  const capacity = useMemo(
    () => (activeWear ? capacityRead(activeWear, wornProduct, logs, products) : null),
    [activeWear, wornProduct, logs, products]
  );

  const recentLogs = [...logs]
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, 5);

  const quickVisible = !activeWear && quickGroups.length > 0;

  // Empty state - no locations yet
  if (locations.length === 0) {
    return (
      <div className="empty-state" style={{ paddingTop: 60 }}>
        <div className="display-italic" style={{ fontSize: 32, color: 'var(--ink)' }}>
          Welcome
        </div>
        <p style={{
          marginTop: 12, fontSize: 15, color: 'var(--ink-soft)',
          maxWidth: 380, marginInline: 'auto',
        }}>
          Start by adding the locations where you keep stock — like a closet, dresser, work bag, or your truck.
        </p>
        <button className="btn btn-primary" onClick={onAddLocation} style={{ marginTop: 24 }}>
          <Plus size={16} /> Add your first location
        </button>
      </div>
    );
  }

  // Empty state - no products yet
  if (products.length === 0) {
    return (
      <div className="empty-state" style={{ paddingTop: 60 }}>
        <div className="display-italic" style={{ fontSize: 32, color: 'var(--ink)' }}>
          Ready when you are
        </div>
        <p style={{
          marginTop: 12, fontSize: 15, color: 'var(--ink-soft)',
          maxWidth: 380, marginInline: 'auto',
        }}>
          You have {locations.length} location{locations.length !== 1 ? 's' : ''} set up.
          Now add the products you keep at them.
        </p>
        <button className="btn btn-primary" onClick={onAddProduct} style={{ marginTop: 24 }}>
          <Plus size={16} /> Add your first product
        </button>
      </div>
    );
  }

  // A wear that was never closed isn't one to keep logging against: no
  // one-tap wettings on it, and a toilet use is filed as "nothing on".
  const abandoned = catchUp?.kind === 'abandoned';
  const wearingNow = !!activeWear && !abandoned;

  return (
    // minmax(0, 1fr): let the single column shrink to the screen even when a
    // child (the side-scrolling drinks row) has a wide natural width.
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 36 }}>
      {/* Catch-up prompt — only when the log looks like it has fallen behind */}
      {catchUp && (
        <CatchUpCard
          state={catchUp}
          wear={activeWear}
          onStillOn={onStillOn}
          onChangeOut={onChangeOut}
          onTakeOff={onTakeOff}
          onCloseUnknown={onCloseUnknown}
          onDryCheck={onDryCheck}
          onAddEvents={onLogWetting}
          onAckGap={onAckGap}
          onCountStock={onCountStock}
        />
      )}

      {/* Today summary */}
      <section>
        <Eyebrow>{today.toLocaleDateString(undefined, { weekday: 'long' })} · {formatDate(today)}</Eyebrow>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 20, marginTop: 12 }}>
          <div className="stat-divider" style={{ paddingTop: 10 }}>
            <div className="num" style={{ fontSize: 38, lineHeight: 1 }}>{todayLogs.length}</div>
            <div className="eyebrow" style={{ marginTop: 6 }}>Used today</div>
          </div>
          <div className="stat-divider" style={{ paddingTop: 10 }}>
            <div className="num" style={{ fontSize: 38, lineHeight: 1 }}>{grandTotal}</div>
            <div className="eyebrow" style={{ marginTop: 6 }}>Total stock</div>
          </div>
          <div className="stat-divider" style={{ paddingTop: 10 }}>
            <div className="num" style={{ fontSize: 38, lineHeight: 1 }}>{products.length}</div>
            <div className="eyebrow" style={{ marginTop: 6 }}>Products</div>
          </div>
        </div>
      </section>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 12 }}>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            className="btn btn-ghost"
            onClick={() => onAddNote()}
            style={{ flex: 1 }}
          >
            <StickyNote size={15} /> Note
          </button>
          <button
            className="btn btn-ghost"
            onClick={() => onAddDrink && onAddDrink()}
            style={{ flex: 1 }}
          >
            <GlassWater size={15} /> Drink
          </button>
          <button
            className="btn btn-ghost"
            onClick={() => onAddToilet && onAddToilet()}
            style={{ flex: 1 }}
          >
            <Toilet size={15} /> Toilet
          </button>
        </div>

        {/* The same things minus the form: one tap, stamped now. Sits above
            the "Right now" card so the buttons are on screen without
            scrolling, with that card just below showing the result. */}
        <QuickLog
          wearing={wearingNow}
          drinks={drinkChoices}
          wetNote={capacity && ['watch', 'over'].includes(capacity.status.level) ? (
            <CapacityMeter
              load={capacity.load}
              status={capacity.status}
              isOn
              sourceLabel={capacity.basis?.label}
              boosted={!!capacity.basis?.boosted}
            />
          ) : null}
          onWet={quick(onQuickWet)}
          onDrink={quick(onQuickDrink)}
          onToilet={quick((what) => onQuickToilet && onQuickToilet(what, wearingNow))}
          last={lastQuick}
          onEdit={editQuick}
          onUndo={undoQuick}
        />
      </div>

      {/* Currently wearing */}
      {activeWear && (() => {
        const wp = wornProduct;
        const loc = locations.find((l) => l.id === activeWear.locationId);
        const dur = formatDuration(Date.now() - activeWear.putOnAt) || 'a moment';
        // Show the last check-in only while it's the latest word on this wear.
        const checked = lastCheck(activeWear);
        const lastEventAt = getWettings(activeWear).reduce((t, w) => Math.max(t, w.at || 0), 0);
        const showCheck = checked != null && checked >= lastEventAt;
        return (
          <section>
            <Eyebrow>Right now</Eyebrow>
            <div className="card" style={{
              padding: 16,
              border: '1px solid var(--primary)',
              background: 'var(--primary-soft)',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                {wp && (
                  <ProductThumb
                    product={wp} thumbs={thumbs} size={44}
                    onClick={() => thumbs[wp.id] && onPhotoTap(wp.id)}
                  />
                )}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{
                    fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.1em',
                    color: 'var(--primary)', fontWeight: 600,
                  }}>
                    Currently wearing
                  </div>
                  <div className="display" style={{ fontSize: 18, marginTop: 3 }}>
                    {wp ? productDisplayName(wp) : 'Unknown product'}
                  </div>
                  <div style={{
                    fontSize: 12.5, color: 'var(--ink-soft)', marginTop: 5,
                    display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap',
                  }}>
                    <Clock size={12} />
                    <span>On for {dur}</span>
                    <span>
                      · since {putOnIsLate(activeWear) ? '~' : ''}
                      {isToday(activeWear.putOnAt)
                        ? formatTime(activeWear.putOnAt)
                        : `${formatDate(activeWear.putOnAt)}, ${formatTime(activeWear.putOnAt)}`}
                    </span>
                    {activeWear.period === 'night'
                      ? <><span>·</span><Moon size={12} /></>
                      : <><span>·</span><Sun size={12} /></>}
                    {loc && <><span>·</span><LocationIcon name={loc.icon} size={12} /><span>{loc.name}</span></>}
                  </div>
                  <WettingSummary log={activeWear} compact style={{ marginTop: 6, fontSize: 12.5 }} />
                  {showCheck && (
                    <div style={{
                      fontSize: 12, color: 'var(--ink-soft)', marginTop: 5,
                      display: 'flex', alignItems: 'center', gap: 5,
                    }}>
                      <Check size={12} style={{ color: 'var(--primary)' }} />
                      <span>Nothing new as of {formatTime(checked)}</span>
                    </div>
                  )}
                </div>
                <button
                  className="btn-icon"
                  onClick={() => onEditWear(activeWear)}
                  aria-label="Edit what you're wearing"
                  style={{ alignSelf: 'flex-start', flexShrink: 0 }}
                >
                  <Pencil size={15} />
                </button>
              </div>

              {capacity && (
                <CapacityMeter
                  load={capacity.load}
                  status={capacity.status}
                  isOn
                  sourceLabel={capacity.basis?.label}
                  boosted={!!capacity.basis?.boosted}
                />
              )}

              {/* The full diaper log — for a BM, an earlier time, or detail
                  that a single tap above can't carry. */}
              <button
                className="btn btn-ghost"
                onClick={() => onLogWetting(activeWear)}
                style={{ width: '100%', marginTop: 14 }}
              >
                <Droplets size={15} /> Open the diaper log
              </button>

              <button
                className="btn btn-ghost"
                onClick={() => onAddNote({
                  productId: activeWear.productId,
                  locationId: activeWear.locationId,
                  sessionId: activeWear.id,
                })}
                style={{ width: '100%', marginTop: 8 }}
              >
                <StickyNote size={15} /> Note on this diaper
              </button>

              <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
                <button
                  className="btn btn-primary"
                  onClick={() => onChangeOut(activeWear)}
                  style={{ flex: '1 1 auto' }}
                >
                  <Repeat size={15} /> Change out
                </button>
                <button
                  className="btn btn-ghost"
                  onClick={() => onTakeOff(activeWear)}
                  style={{ flex: '1 1 auto' }}
                >
                  Take off
                </button>
              </div>
              <button
                onClick={() => onUndoWear(activeWear)}
                style={{
                  marginTop: 10, background: 'none', border: 'none',
                  color: 'var(--ink-mute)', fontSize: 12, cursor: 'pointer',
                  display: 'inline-flex', alignItems: 'center', gap: 4,
                  padding: 0, font: 'inherit',
                }}
              >
                <X size={12} /> Put back — I didn't wear this
              </button>
            </div>
          </section>
        );
      })()}

      {/* Stock by location summary */}
      <section>
        <SectionHeader number="01" title="Locations at a glance" />
        <div className="card" style={{ padding: 4 }}>
          {[...locations]
            .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
            .map((loc) => {
              const total = products.reduce(
                (s, p) => s + (p.stock?.[loc.id] || 0),
                0
              );
              return (
                <div
                  key={loc.id}
                  className="row-divider"
                  style={{
                    padding: '12px 14px',
                    display: 'flex', alignItems: 'center', gap: 10,
                  }}
                >
                  <div style={{
                    width: 32, height: 32, borderRadius: 8,
                    background: 'var(--surface-2)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    color: 'var(--ink-soft)',
                  }}>
                    <LocationIcon name={loc.icon} size={16} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 14 }}>{loc.name}</div>
                  </div>
                  <div className="num" style={{ fontSize: 22 }}>{total}</div>
                </div>
              );
            })}
        </div>
      </section>

      {/* Quick log */}
      {!activeWear && quickGroups.length > 0 && (
        <section>
          <SectionHeader number="02" title="Quick start" />
          <p style={{
            fontSize: 12, color: 'var(--ink-mute)', marginTop: -8, marginBottom: 12, fontStyle: 'italic',
          }}>
            Tap a product to put one on. You'll pick the variant (if any) and location next.
          </p>
          <div style={{ display: 'grid', gap: 8 }}>
            {quickGroups.map((g) => {
              const rep = g.rep;
              const absorb = ABSORBENCY.find((a) => a.value === rep.absorbency)?.label;
              return (
                <button
                  key={g.key}
                  onClick={() => onPutOn(rep.id)}
                  className="card row-hover"
                  style={{
                    textAlign: 'left', padding: '14px 16px',
                    display: 'flex', alignItems: 'center', gap: 12,
                    border: '1px solid var(--line)', cursor: 'pointer',
                    font: 'inherit', color: 'inherit', width: '100%',
                  }}
                >
                  <ProductThumb product={rep} thumbs={thumbs} size={32} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="display" style={{ fontSize: 15 }}>{g.label}</div>
                    <div style={{ fontSize: 12, color: 'var(--ink-mute)' }}>
                      {rep.size} · {absorb}
                      {g.isMulti ? ` · ${g.products.length} variants` : ''} · {g.total} total
                    </div>
                  </div>
                  <span style={{
                    fontSize: 13, color: 'var(--ink-soft)',
                    display: 'inline-flex', alignItems: 'center', gap: 4,
                  }}>
                    {g.isMulti ? 'Choose' : 'Put on'} <ChevronRight size={14} />
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Low stock */}
      {(lowStock.length > 0 || outOfStock.length > 0) && (
        <section>
          <SectionHeader number={quickVisible ? '03' : '02'} title="Running low" />
          <div className="card" style={{ padding: 4 }}>
            {[...outOfStock, ...lowStock].map((p) => (
              <div
                key={p.id}
                className="row-divider"
                style={{
                  padding: '12px 14px',
                  display: 'flex', alignItems: 'center', gap: 10,
                }}
              >
                <ProductThumb
                  product={p} thumbs={thumbs} size={28}
                  onClick={() => thumbs[p.id] && onPhotoTap(p.id)}
                />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 14 }}>{productDisplayName(p)}</div>
                  <div style={{ fontSize: 12, color: 'var(--ink-mute)' }}>
                    {totalStock(p) === 0 ? 'Out of stock' : `${totalStock(p)} left across all locations`}
                  </div>
                </div>
                <button
                  className="btn btn-ghost"
                  onClick={() => onRestock(p)}
                  style={{ padding: '6px 12px', fontSize: 13 }}
                >
                  Restock
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Recent activity */}
      {recentLogs.length > 0 && (
        <section>
          <SectionHeader
            number={
              quickVisible && (lowStock.length || outOfStock.length) ? '04' :
              (quickVisible || lowStock.length || outOfStock.length) ? '03' : '02'
            }
            title="Recent activity"
          />
          <div className="card" style={{ padding: 4 }}>
            {recentLogs.map((l) => {
              // Drinks, no-diaper toilet uses and notes aren't product rows.
              const other = describeOther(l, locations);
              if (other) {
                const { Icon } = other;
                return (
                  <div
                    key={l.id}
                    className="row-divider"
                    style={{
                      padding: '12px 14px',
                      display: 'flex', alignItems: 'center', gap: 12,
                    }}
                  >
                    <div style={{
                      width: 28, height: 28, borderRadius: 6, flexShrink: 0,
                      background: 'var(--surface-2)', color: other.tint,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}>
                      <Icon size={15} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{
                        fontSize: 14, whiteSpace: 'nowrap',
                        overflow: 'hidden', textOverflow: 'ellipsis',
                      }}>
                        {other.title}
                      </div>
                      <div style={{
                        fontSize: 12, color: 'var(--ink-mute)',
                        display: 'flex', alignItems: 'center', gap: 6, marginTop: 2,
                        flexWrap: 'wrap',
                      }}>
                        <span>{logIsLate(l) ? '~' : ''}{stamp(l.timestamp)}</span>
                        <span>· {other.tag}</span>
                      </div>
                    </div>
                  </div>
                );
              }

              const p = products.find((x) => x.id === l.productId);
              const isMove = l.type === 'move';
              const fromLoc = isMove ? locations.find((loc) => loc.id === l.fromLocationId) : null;
              const toLoc = isMove ? locations.find((loc) => loc.id === l.toLocationId) : null;
              const useLoc = !isMove ? locations.find((loc) => loc.id === l.locationId) : null;
              return (
                <div
                  key={l.id}
                  className="row-divider"
                  style={{
                    padding: '12px 14px',
                    display: 'flex', alignItems: 'center', gap: 12,
                  }}
                >
                  {p && (
                    <ProductThumb
                      product={p} thumbs={thumbs} size={28}
                      onClick={() => thumbs[p.id] && onPhotoTap(p.id)}
                    />
                  )}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 14 }}>
                      {p ? productDisplayName(p) : <span style={{ color: 'var(--ink-mute)' }}>Removed product</span>}
                    </div>
                    <div style={{
                      fontSize: 12, color: 'var(--ink-mute)',
                      display: 'flex', alignItems: 'center', gap: 6, marginTop: 2,
                      flexWrap: 'wrap',
                    }}>
                      {isMove ? (
                        <>
                          <span>Moved {l.quantity} ·</span>
                          {fromLoc && <LocationIcon name={fromLoc.icon} size={11} />}
                          <span>{fromLoc?.name || 'Unknown'}</span>
                          <ArrowRight size={11} />
                          {toLoc && <LocationIcon name={toLoc.icon} size={11} />}
                          <span>{toLoc?.name || 'Unknown'}</span>
                        </>
                      ) : (
                        <>
                          {l.period === 'night' ? <Moon size={11} /> : <Sun size={11} />}
                          <span>{putOnIsLate(l) ? '~' : ''}{stamp(l.timestamp)}</span>
                          {useLoc && <span>· {useLoc.name}</span>}
                          {l.putOnAt && l.takenOffAt == null && (
                            <span style={{ color: 'var(--primary)' }}>· on now</span>
                          )}
                          {offIsUnknown(l) ? (
                            <span>· take-off not logged</span>
                          ) : (wearDuration(l) != null && (
                            <span>
                              · worn {(putOnIsLate(l) || takeOffIsLate(l)) ? '~' : ''}{formatDuration(wearDuration(l))}
                            </span>
                          ))}
                          <WettingSummary log={l} compact style={{ fontSize: 12 }} />
                        </>
                      )}
                    </div>
                  </div>
                  {!isMove && sessionLeaked(l) && <Pill variant="danger">Leaked</Pill>}
                  {!isMove && !sessionLeaked(l) && l.performance === 'dry' && <Pill variant="primary">Dry</Pill>}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
