import React, { useState, useEffect } from 'react';
import {
  Check, X, Droplets, Droplet, Pencil, AlertTriangle, ShieldCheck, Toilet,
  ChevronDown, ChevronRight,
} from 'lucide-react';
import { Modal } from './Common';
import TimeField from './TimeField';
import {
  uid, productDisplayName, formatTime, formatDuration, wearDuration,
} from '../lib/helpers';
import {
  WETNESS, DIAPER_FEEL, CORE_FEEL, POSTURES, LIE_POSITIONS, EVENT_KINDS, CONTROL_LEVELS, TOILET_WHAT,
  getWettings, wettingStats, eventKind,
  wetnessLabel, feelLabel, coreFeelLabel, postureLabel, lieLabel,
  kindLabel, controlLabel, toiletWhatLabel,
  capacityProfile, groupCapacityProfile, globalCapacity, capacityStatus, hasCapacitySignal,
} from '../lib/wetting';
import {
  TAPE_STATES, tapeLabel, LEAK_ESCAPE, LEAK_SEVERITY, leakEscapeLabel, leakSeverityLabel,
} from '../lib/session';
import { groupKeyOf } from '../lib/variants';
import { eventIsLate, offIsUnknown } from '../lib/catchup';
import { kvGet, kvSet } from '../lib/storage';

// One-line description of a single event for the logged-so-far list.
function describeEvent(w) {
  const k = eventKind(w);
  if (k === 'toilet') {
    const what = toiletWhatLabel(w.toiletWhat);
    return `Toilet use${what ? ` · ${what.toLowerCase()}` : ''}`;
  }
  const head = k === 'bm' ? 'BM' : wetnessLabel(w.amount);
  const bits = [];
  if (w.feel) bits.push(feelLabel(w.feel).toLowerCase());
  if (w.core) bits.push(`core ${coreFeelLabel(w.core).toLowerCase()}`);
  if (w.posture) bits.push(postureLabel(w.posture).toLowerCase() + (w.posture === 'lying' && w.lieSide ? ` (${lieLabel(w.lieSide).toLowerCase()})` : ''));
  if (w.tapes) bits.push(`tapes ${tapeLabel(w.tapes).toLowerCase()}`);
  if (w.control) bits.push(controlLabel(w.control).toLowerCase());
  if (w.asleep) bits.push('asleep');
  if (w.leak) {
    const leakBits = [leakSeverityLabel(w.leakSeverity), leakEscapeLabel(w.leakEscape)]
      .filter(Boolean).map((x) => x.toLowerCase());
    bits.push(`leaked${leakBits.length ? ` (${leakBits.join(', ')})` : ''}`);
  }
  return head + (bits.length ? ` · ${bits.join(' · ')}` : '');
}

// WettingSummary — compact, reusable read-out of a wear session's events.
export function WettingSummary({ log, compact = false, style = {} }) {
  const { count, peakFeel, byAmount, bmCount, toiletCount, leakCount } = wettingStats(log);
  const extras = [];
  if (bmCount > 0) extras.push(`${bmCount} BM`);
  if (toiletCount > 0) extras.push(`${toiletCount} toilet`);

  if (count === 0 && extras.length === 0) {
    if (compact) return null;
    return (
      <div style={{ fontSize: 12, color: 'var(--ink-mute)', ...style }}>
        No events logged yet.
      </div>
    );
  }

  const breakdown = WETNESS
    .filter((w) => byAmount[w.value] > 0)
    .map((w) => `${byAmount[w.value]} ${w.label.toLowerCase()}`)
    .join(' · ');

  if (compact) {
    return (
      <span style={{
        display: 'inline-flex', alignItems: 'center', gap: 5,
        color: 'var(--accent)', flexWrap: 'wrap', ...style,
      }}>
        <Droplet size={11} />
        {count} wetting{count !== 1 ? 's' : ''}
        {peakFeel && (
          <span style={{ color: 'var(--ink-mute)' }}>· {feelLabel(peakFeel).toLowerCase()}</span>
        )}
        {extras.length > 0 && (
          <span style={{ color: 'var(--ink-mute)' }}>· {extras.join(' · ')}</span>
        )}
        {leakCount > 0 && (
          <span style={{ color: 'var(--danger)' }}>· leaked{leakCount > 1 ? ` ${leakCount}×` : ''} while worn</span>
        )}
      </span>
    );
  }

  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, ...style }}>
      <span style={{
        display: 'inline-flex', alignItems: 'center', gap: 5,
        fontSize: 13, color: 'var(--accent)', fontWeight: 600,
      }}>
        <Droplets size={14} /> {count} wetting{count !== 1 ? 's' : ''}
      </span>
      {breakdown && <span style={{ fontSize: 12, color: 'var(--ink-soft)' }}>{breakdown}</span>}
      {peakFeel && (
        <span style={{ fontSize: 12, color: 'var(--ink-mute)' }}>
          · felt {feelLabel(peakFeel).toLowerCase()}
        </span>
      )}
      {extras.length > 0 && (
        <span style={{ fontSize: 12, color: 'var(--ink-mute)' }}>· {extras.join(' · ')}</span>
      )}
      {leakCount > 0 && (
        <span style={{ fontSize: 12, color: 'var(--danger)' }}>
          · leaked{leakCount > 1 ? ` ${leakCount}×` : ''} while worn
        </span>
      )}
    </div>
  );
}

const TYPE_PLURAL = { brief: 'briefs', pullup: 'pull-ups', pad: 'pads', booster: 'boosters' };

// Live capacity read for one wear session. Sessions worn with a booster hold
// more than the bare diaper, so history is compared booster-to-booster: a
// boosted ceiling never inflates a bare wear's basis, and vice versa. Basis
// ladder, most to least specific:
//   1. this product, same booster state
//   2. its variant group (variants share performance stats), same state
//   3. same product TYPE across the stash, same state — dry ceiling only,
//      so one weak product's leak floor can't cry wolf for everything,
//      and a pull-up is never held to a premium brief's number
//   4. boosted wear only: the bare diaper's own dry ceiling — a booster
//      holds at least what the diaper held alone, so this only ever
//      warns early, never late
// Shared by the diaper log and the Today card so both read the same number.
// `wettings` overrides the session's own list (the form passes its live copy).
export function capacityRead(entry, product, logs = [], products = [], wettings = null) {
  if (!entry) return { stats: wettingStats(null), load: 0, status: { level: 'none' }, basis: null };
  const stats = wettingStats(wettings ? { ...entry, wettings } : entry);
  const withBooster = !!entry.booster;
  const gKey = product ? groupKeyOf(product) : null;
  const groupIds = gKey
    ? products.filter((p) => groupKeyOf(p) === gKey).map((p) => p.id)
    : [entry.productId];

  const own = capacityProfile(logs, entry.productId, entry.id, { booster: withBooster });
  const grp = groupCapacityProfile(logs, groupIds, entry.id, { booster: withBooster });
  const typed = globalCapacity(logs, entry.id, {
    booster: withBooster, type: product?.type || null, products,
  });
  const bareOwn = withBooster
    ? capacityProfile(logs, entry.productId, entry.id, { booster: false })
    : null;

  const ladder = [
    { p: own, label: 'this diaper', boosted: withBooster },
    { p: grp, label: "this diaper's variants", boosted: withBooster },
    { p: { dryCeiling: typed.dryCeiling }, label: `similar ${TYPE_PLURAL[product?.type] || 'diapers'}`, boosted: withBooster },
    ...(withBooster && bareOwn
      ? [{ p: { dryCeiling: bareOwn.dryCeiling }, label: 'this diaper without a booster', boosted: false }]
      : []),
  ];
  const basis = ladder.find((x) => hasCapacitySignal(x.p)) || null;
  const status = capacityStatus(stats.load, basis ? basis.p : null, null);
  return { stats, load: stats.load, status, basis };
}

// CapacityMeter — how close this diaper's running load is to where it (or
// similar diapers) have historically leaked. Quiet when there's no basis yet.
// `sourceLabel` names whose history the ceiling came from; `boosted` marks
// that the comparison is against booster-assisted wears.
export function CapacityMeter({ load, status, isOn, sourceLabel, boosted }) {
  if (status.level === 'none' || load <= 0) return null;

  const palette = {
    ok:    { bar: 'var(--primary)', fg: 'var(--ink-soft)', Icon: ShieldCheck },
    watch: { bar: '#C9985A',        fg: '#9A6A2E',         Icon: AlertTriangle },
    over:  { bar: 'var(--danger)',  fg: 'var(--danger)',   Icon: AlertTriangle },
  }[status.level];
  const { bar, fg, Icon } = palette;

  const pct = Math.max(6, Math.min(100, Math.round((status.ratio || 0) * 100)));
  const where = sourceLabel || (status.fromProduct ? 'this diaper' : 'similar diapers');
  const boostTag = boosted ? ' with a booster' : '';
  const ceilTxt = Number.isInteger(status.ceiling) ? status.ceiling : status.ceiling.toFixed(1);

  let msg;
  if (status.level === 'over') {
    msg = status.basis === 'leak'
      ? `At/over the load ${where} has leaked at${boostTag} (~${ceilTxt}).${isOn ? ' Consider changing soon.' : ''}`
      : `Past the most ${where} held dry${boostTag} (${ceilTxt}) — uncharted territory.`;
  } else if (status.level === 'watch') {
    msg = status.basis === 'leak'
      ? `Nearing the load ${where} has leaked at${boostTag} (~${ceilTxt}).`
      : `Approaching the most ${where} held dry${boostTag} (${ceilTxt}).`;
  } else {
    msg = status.basis === 'leak'
      ? `Comfortably under the ~${ceilTxt} load ${where} has leaked at${boostTag}.`
      : `Under the ${ceilTxt} load ${where} has held dry${boostTag}.`;
  }

  return (
    <div style={{ marginTop: 10 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: fg }}>
        <Icon size={13} />
        <span style={{ flex: 1 }}>{msg}</span>
        <span className="num" style={{ color: fg }}>{load}</span>
      </div>
      <div style={{
        height: 4, background: 'var(--line-soft)',
        borderRadius: 3, marginTop: 6, overflow: 'hidden',
      }}>
        <div style={{ height: '100%', width: `${pct}%`, background: bar, borderRadius: 3 }} />
      </div>
    </div>
  );
}

// A small selectable grid of options.
function OptionGrid({ options, value, onPick, cols = 2 }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, 1fr)`, gap: 8 }}>
      {options.map((o) => (
        <button
          key={o.value} type="button"
          className={`check-row ${value === o.value ? 'active' : ''}`}
          onClick={() => onPick(value === o.value ? '' : o.value)}
        >
          <span style={{ flex: 1 }}>{o.label}</span>
          {value === o.value && <Check size={14} />}
        </button>
      ))}
    </div>
  );
}

// Remembers whether the optional detail was left open, so the form comes back
// the way it was last used. On-device preference; rides along in backups.
const DETAIL_PREF_KEY = 'wettingDetailOpen';

// WettingForm — add / edit / remove events on a single wear session.
//
// Only what's needed to record an event is asked up front — what happened,
// when, and how much. Everything else sits behind "More detail", so a quick
// entry is a couple of taps and the detail is still there when wanted.
// `editEventId` opens the form straight onto one existing event (used by the
// Today card's "Add detail" after a one-tap entry).
export default function WettingForm({
  open, onClose, entry, product, onSave, logs = [], products = [], editEventId = null,
}) {
  const [list, setList] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [detailOpen, setDetailOpen] = useState(false);
  // Bumped whenever the entry being added/edited changes, so the time field
  // starts over (back to "Now" for a new entry, pinned for an existing one).
  const [formKey, setFormKey] = useState(0);
  const [kind, setKind] = useState('wet');
  const [at, setAt] = useState(Date.now());
  const [amount, setAmount] = useState('');
  const [feel, setFeel] = useState('');
  const [core, setCore] = useState('');
  const [tapes, setTapes] = useState('');
  const [posture, setPosture] = useState('');
  const [lieSide, setLieSide] = useState('');
  const [control, setControl] = useState('');
  const [asleep, setAsleep] = useState(false);
  const [toiletWhat, setToiletWhat] = useState('');
  const [note, setNote] = useState('');
  // Leaked at the moment of this event (e.g. couldn't change right away).
  const [leak, setLeak] = useState(false);
  const [leakEscape, setLeakEscape] = useState('');
  const [leakSeverity, setLeakSeverity] = useState('');

  const defaultAt = () => {
    if (!entry) return Date.now();
    return entry.takenOffAt == null ? Date.now() : entry.takenOffAt;
  };

  const resetSubForm = () => {
    setEditingId(null);
    setKind('wet');
    setAt(defaultAt());
    setAmount('');
    setFeel('');
    setCore('');
    setTapes('');
    setPosture('');
    setLieSide('');
    setControl('');
    setAsleep(false);
    setToiletWhat('');
    setNote('');
    setLeak(false);
    setLeakEscape('');
    setLeakSeverity('');
    setFormKey((k) => k + 1);
  };

  const loadRow = (w) => {
    setEditingId(w.id);
    setKind(eventKind(w));
    setAt(w.at || Date.now());
    setAmount(w.amount || '');
    setFeel(w.feel || '');
    setCore(w.core || '');
    setTapes(w.tapes || '');
    setPosture(w.posture || '');
    setLieSide(w.lieSide || '');
    setControl(w.control || '');
    setAsleep(!!w.asleep);
    setToiletWhat(w.toiletWhat || '');
    setNote(w.note || '');
    setLeak(w.leak === true);
    setLeakEscape(w.leakEscape || '');
    setLeakSeverity(w.leakSeverity || '');
    setFormKey((k) => k + 1);
  };

  useEffect(() => {
    if (!(open && entry)) return undefined;
    let cancelled = false;
    const current = getWettings(entry);
    setList(current);
    const target = editEventId ? current.find((w) => w.id === editEventId) : null;
    if (target) {
      // Opened to add detail to one event — show the detail.
      loadRow(target);
      setDetailOpen(true);
    } else {
      resetSubForm();
      setDetailOpen(false);
      kvGet(DETAIL_PREF_KEY)
        .then((v) => { if (!cancelled && v === true) setDetailOpen(true); })
        .catch(() => {});
    }
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, entry?.id, editEventId]);

  if (!open || !entry) return null;

  const toggleDetail = () => {
    const next = !detailOpen;
    setDetailOpen(next);
    kvSet(DETAIL_PREF_KEY, next).catch(() => {});
  };

  const persist = (next) => {
    const sorted = [...next].sort((a, b) => (a.at || 0) - (b.at || 0));
    setList(sorted);
    onSave(entry.id, sorted);
  };

  const canAdd =
    (kind === 'wet' && !!amount) ||
    (kind === 'bm') ||
    (kind === 'toilet' && !!toiletWhat);

  const addOrUpdate = () => {
    if (!canAdd) return;
    const base = { at, kind, note: note.trim() };
    let fields;
    if (kind === 'toilet') {
      fields = { ...base, toiletWhat: toiletWhat || null,
        amount: null, feel: null, core: null, tapes: null, posture: null, lieSide: null, control: null, asleep: false,
        leak: false, leakEscape: null, leakSeverity: null };
    } else {
      fields = { ...base,
        amount: kind === 'wet' ? amount : null,
        feel: feel || null, core: core || null, tapes: tapes || null,
        posture: posture || null, lieSide: posture === 'lying' ? (lieSide || null) : null,
        control: control || null, toiletWhat: null, asleep: !!asleep,
        leak: !!leak,
        leakEscape: leak ? (leakEscape || null) : null,
        leakSeverity: leak ? (leakSeverity || null) : null };
    }
    if (editingId) {
      // Editing keeps the original loggedAt: moving an event's time later on
      // is exactly what makes that time an estimate.
      persist(list.map((w) => (w.id === editingId ? { ...w, ...fields } : w)));
    } else {
      persist([...list, { id: uid(), loggedAt: Date.now(), ...fields }]);
    }
    resetSubForm();
  };

  const editRow = (w) => {
    loadRow(w);
    // Don't hide detail that's already been filled in.
    if (w.feel || w.core || w.tapes || w.posture || w.control || w.asleep || w.note) {
      setDetailOpen(true);
    }
  };

  const removeRow = (id) => {
    persist(list.filter((w) => w.id !== id));
    if (editingId === id) resetSubForm();
  };

  // Live capacity read against this form's working copy of the events.
  const { stats, status: capStatus, basis } = capacityRead(entry, product, logs, products, list);
  const dur = wearDuration(entry);
  const isOn = entry.takenOffAt == null;

  const isToilet = kind === 'toilet';
  const isBM = kind === 'bm';

  // How many of the optional fields are filled, so a collapsed "More detail"
  // never hides the fact that something is set.
  const detailCount = [feel, control, core, posture, tapes, note.trim()].filter(Boolean).length
    + (asleep ? 1 : 0);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Diaper log"
      footer={<button className="btn btn-primary" onClick={onClose}>Done</button>}
    >
      <div style={{ display: 'grid', gap: 16 }}>
        {/* Session summary */}
        <div className="card" style={{ padding: '12px 14px' }}>
          <div style={{ fontSize: 14 }}>
            {product ? productDisplayName(product) : 'This diaper'}
          </div>
          <div style={{ fontSize: 12, color: 'var(--ink-mute)', marginTop: 3 }}>
            {entry.takenOffAt == null ? 'On now' : 'Previously worn'}
            {offIsUnknown(entry)
              ? ' · take-off not logged'
              : (dur != null && ` · worn ${formatDuration(dur)}`)}
            {` · ${stats.count} wetting${stats.count !== 1 ? 's' : ''}`}
            {stats.bmCount > 0 && ` · ${stats.bmCount} BM`}
            {stats.toiletCount > 0 && ` · ${stats.toiletCount} toilet`}
            {stats.leakCount > 0 && (
              <span style={{ color: 'var(--danger)' }}>
                {` · leaked${stats.leakCount > 1 ? ` ${stats.leakCount}×` : ''}`}
              </span>
            )}
          </div>
          <CapacityMeter
            load={stats.load}
            status={capStatus}
            isOn={isOn}
            sourceLabel={basis?.label}
            boosted={!!basis?.boosted}
          />
        </div>

        {/* Existing events */}
        {list.length > 0 && (
          <div>
            <label className="label">Logged so far</label>
            <div className="card" style={{ padding: 4 }}>
              {list.map((w) => {
                const k = eventKind(w);
                const Icon = k === 'toilet' ? Toilet : Droplet;
                const tint = k === 'toilet' ? 'var(--primary)' : (w.leak ? 'var(--danger)' : 'var(--accent)');
                return (
                  <div
                    key={w.id}
                    className="row-divider"
                    style={{ padding: '10px 12px', display: 'flex', alignItems: 'center', gap: 10 }}
                  >
                    <Icon size={14} style={{ color: tint, flexShrink: 0 }} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13 }}>{describeEvent(w)}</div>
                      <div style={{ fontSize: 11, color: 'var(--ink-mute)', marginTop: 1 }}>
                        {eventIsLate(w) ? '~' : ''}{formatTime(w.at)}
                        {eventIsLate(w) ? ' · entered later' : ''}
                        {w.note ? ` · ${w.note}` : ''}
                      </div>
                    </div>
                    <button className="btn-icon" onClick={() => editRow(w)} aria-label="Edit event">
                      <Pencil size={13} />
                    </button>
                    <button className="btn-icon" onClick={() => removeRow(w.id)} aria-label="Remove event">
                      <X size={14} />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <hr className="hairline" />

        {/* Add / edit a single event */}
        <div style={{ display: 'grid', gap: 14 }}>
          <div className="eyebrow">{editingId ? 'Edit entry' : 'Add an entry'}</div>

          <div>
            <label className="label">What happened?</label>
            <OptionGrid options={EVENT_KINDS} value={kind} onPick={(v) => setKind(v || 'wet')} cols={3} />
          </div>

          {/* A diaper that's on now gets the quick time choices; an older
              session only makes sense with the full picker. */}
          <TimeField
            key={formKey}
            label="When"
            value={at}
            onChange={setAt}
            min={entry.putOnAt || null}
            fresh={isOn && !editingId}
            relative={isOn}
          />

          {isToilet ? (
            <div>
              <label className="label">What did you do?</label>
              <OptionGrid options={TOILET_WHAT} value={toiletWhat} onPick={setToiletWhat} cols={3} />
              <p style={{ fontSize: 11, color: 'var(--ink-mute)', marginTop: 6, fontStyle: 'italic' }}>
                Toilet uses don't count toward the diaper's capacity.
              </p>
            </div>
          ) : (
            !isBM && (
              <div>
                <label className="label">How much?</label>
                <OptionGrid options={WETNESS} value={amount} onPick={setAmount} cols={2} />
              </div>
            )
          )}

          {/* Leaked right then? Kept outside "More detail" so a leak you
              can't change for yet is one tap to record. */}
          {!isToilet && (
            <div>
              <label className="label">Any leaking?</label>
              <button
                type="button"
                className={`check-row ${leak ? 'active' : ''}`}
                onClick={() => setLeak(!leak)}
                style={leak ? { borderColor: 'var(--danger)', color: 'var(--danger)' } : undefined}
              >
                <span style={{ flex: 1 }}>{leak ? 'Yes — it leaked' : 'No leak'}</span>
                {leak && <Check size={14} />}
              </button>
              {leak && (
                <div style={{ display: 'grid', gap: 12, marginTop: 12 }}>
                  <div>
                    <label className="label">Where did it leak? (optional)</label>
                    <OptionGrid options={LEAK_ESCAPE} value={leakEscape} onPick={setLeakEscape} cols={2} />
                  </div>
                  <div>
                    <label className="label">How bad? (optional)</label>
                    <OptionGrid options={LEAK_SEVERITY} value={leakSeverity} onPick={setLeakSeverity} cols={2} />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Everything past this point is optional. Collapsed by default so
              the Add button sits right under the one required answer. */}
          {!isToilet && (
            <button
              type="button"
              className="detail-toggle"
              onClick={toggleDetail}
              aria-expanded={detailOpen}
            >
              {detailOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
              <span>More detail</span>
              <span style={{ color: 'var(--ink-mute)', fontWeight: 400 }}>
                optional{!detailOpen && detailCount > 0 ? ` · ${detailCount} set` : ''}
              </span>
            </button>
          )}

          {!isToilet && detailOpen && (
            <>
              <div>
                <label className="label">How does it feel now? (optional)</label>
                <div style={{ display: 'grid', gap: 8 }}>
                  {DIAPER_FEEL.map((f) => (
                    <button
                      key={f.value} type="button"
                      className={`check-row ${feel === f.value ? 'active' : ''}`}
                      onClick={() => setFeel(feel === f.value ? '' : f.value)}
                    >
                      <span style={{ flex: 1 }}>{f.label}</span>
                      {feel === f.value && <Check size={14} />}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="label">Was it…? (optional)</label>
                <OptionGrid options={CONTROL_LEVELS} value={control} onPick={setControl} cols={3} />
              </div>

              <div>
                <label className="label">Were you asleep?</label>
                <button
                  type="button"
                  className={`check-row ${asleep ? 'active' : ''}`}
                  onClick={() => setAsleep(!asleep)}
                >
                  <span style={{ flex: 1 }}>{asleep ? 'Yes — happened while asleep' : 'No — awake'}</span>
                  {asleep && <Check size={14} />}
                </button>
              </div>

              <div>
                <label className="label">Core feel? (optional)</label>
                <OptionGrid options={CORE_FEEL} value={core} onPick={setCore} cols={2} />
              </div>

              <div>
                <label className="label">Body position? (optional)</label>
                <OptionGrid options={POSTURES} value={posture} onPick={setPosture} cols={2} />
                {posture === 'lying' && (
                  <div style={{ marginTop: 8 }}>
                    <OptionGrid options={LIE_POSITIONS} value={lieSide} onPick={setLieSide} cols={3} />
                  </div>
                )}
              </div>

              <div>
                <label className="label">Tape trouble? (optional)</label>
                <OptionGrid options={TAPE_STATES} value={tapes} onPick={setTapes} cols={2} />
              </div>
            </>
          )}

          {(isToilet || detailOpen) && (
            <div>
              <label className="label">Note (optional)</label>
              <input
                className="input"
                placeholder="e.g. after a big drink, woke up wet…"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>
          )}

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              className="btn btn-primary"
              onClick={addOrUpdate}
              disabled={!canAdd}
              style={{ flex: '1 1 auto' }}
            >
              <Droplets size={15} /> {editingId ? 'Update entry' : 'Add entry'}
            </button>
            {editingId && (
              <button className="btn btn-ghost" onClick={resetSubForm}>
                Cancel edit
              </button>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
}
