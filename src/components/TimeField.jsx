import React, { useEffect, useRef, useState } from 'react';
import {
  toLocalInputValue, fromLocalInputValue,
  formatTime, formatDate, formatDuration, dayKey,
} from '../lib/helpers';

// TimeField — "when did this happen?" without the native date/time picker.
//
// Most entries are either happening right now or happened a little while
// ago, so the common answers are one tap: Now, or 15m / 30m / 1h / 2h back.
// From any of those the −/+ buttons nudge by 15 minutes or an hour, which
// covers "about four hours ago" in three taps. "Other" opens the full picker
// for another day or an exact minute.
//
// `value` / `onChange` are epoch milliseconds.
//
//   fresh     a brand-new entry: start on "Now" and keep tracking the clock
//             until saved, so a form left open doesn't save a stale time.
//             Leave it off when editing — an existing time must never drift.
//   min       earliest sensible time (e.g. when the diaper went on). Choices
//             that would land before it are disabled.
//   relative  false for entries in the past (an old session), where "15
//             minutes ago" means nothing: only the full picker is shown.

const MINUTE = 60 * 1000;

const CHIPS = [
  { key: 'now', label: 'Now', ms: 0 },
  { key: '15m', label: '15m', ms: 15 * MINUTE },
  { key: '30m', label: '30m', ms: 30 * MINUTE },
  { key: '1h', label: '1h', ms: 60 * MINUTE },
  { key: '2h', label: '2h', ms: 120 * MINUTE },
];

const EARLIER = [
  { label: '−1h', say: 'One hour earlier', ms: -60 * MINUTE },
  { label: '−15m', say: '15 minutes earlier', ms: -15 * MINUTE },
];
const LATER = [
  { label: '+15m', say: '15 minutes later', ms: 15 * MINUTE },
  { label: '+1h', say: 'One hour later', ms: 60 * MINUTE },
];

const describe = (ts, now) => {
  const time = formatTime(ts);
  if (dayKey(ts) === dayKey(now)) return `Today, ${time}`;
  if (dayKey(ts) === dayKey(now - 24 * 60 * MINUTE)) return `Yesterday, ${time}`;
  return `${formatDate(ts, { year: new Date(ts).getFullYear() !== new Date(now).getFullYear() })}, ${time}`;
};

export default function TimeField({
  label, value, onChange, min = null, fresh = false, relative = true,
}) {
  // 'now'    tracking the clock
  // a chip   that long before the moment it was tapped
  // 'set'    a specific time — nudged to, or an existing entry's
  // 'other'  as 'set', with the full picker open
  const [mode, setMode] = useState(!relative ? 'other' : fresh ? 'now' : 'set');
  const [now, setNow] = useState(Date.now());

  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    const tick = () => {
      const t = Date.now();
      setNow(t);
      if (mode === 'now') onChangeRef.current(t);
    };
    const iv = setInterval(tick, 20 * 1000);
    const onVisible = () => { if (!document.hidden) tick(); };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', tick);
    return () => {
      clearInterval(iv);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', tick);
    };
  }, [mode]);

  const v = Number.isFinite(value) ? value : now;
  const hasMin = Number.isFinite(min);

  const pick = (chip) => {
    const t = Date.now();
    setNow(t);
    setMode(chip.key);
    onChange(t - chip.ms);
  };

  const nudge = (ms) => {
    const t = Date.now();
    setNow(t);
    let next = v + ms;
    if (next > t) next = t;
    if (hasMin && next < min) next = min;
    if (mode !== 'other') setMode('set');
    onChange(next);
  };

  const onPicker = (e) => {
    const t = fromLocalInputValue(e.target.value);
    if (Number.isFinite(t)) onChange(t);
  };

  if (!relative) {
    return (
      <div>
        {label && <label className="label">{label}</label>}
        <input
          className="input" type="datetime-local"
          value={toLocalInputValue(v)} onChange={onPicker}
        />
      </div>
    );
  }

  const diff = now - v;
  const future = diff < -MINUTE;
  let ago;
  if (future) ago = `${formatDuration(-diff)} from now`;
  else if (diff < MINUTE) ago = 'just now';
  else ago = `${formatDuration(diff)} ago`;

  // Later only makes sense from the past; earlier only down to the floor.
  const canStep = (ms) => {
    if (ms > 0) return v < now - MINUTE;
    return !hasMin || v > min + MINUTE;
  };
  const stepStyle = (ms) => ({
    padding: '7px 6px', fontSize: 12, minWidth: 40,
    opacity: canStep(ms) ? 1 : 0.35,
    cursor: canStep(ms) ? 'pointer' : 'not-allowed',
  });

  return (
    <div>
      {label && <label className="label">{label}</label>}
      <div className="seg" style={{ width: '100%' }} role="group" aria-label={label || 'When'}>
        {CHIPS.map((chip) => {
          const blocked = chip.ms > 0 && hasMin && now - chip.ms < min - MINUTE;
          return (
            <button
              key={chip.key}
              type="button"
              disabled={blocked}
              className={`seg-btn ${mode === chip.key ? 'active' : ''}`}
              style={{
                flex: 1, justifyContent: 'center', padding: '10px 2px',
                opacity: blocked ? 0.35 : 1,
                cursor: blocked ? 'not-allowed' : 'pointer',
              }}
              aria-label={chip.ms ? `${chip.label} ago` : 'Now'}
              onClick={() => pick(chip)}
            >
              {chip.label}
            </button>
          );
        })}
        <button
          type="button"
          className={`seg-btn ${mode === 'other' ? 'active' : ''}`}
          style={{ flex: 1, justifyContent: 'center', padding: '10px 2px' }}
          aria-label="Pick another date or time"
          onClick={() => setMode(mode === 'other' ? 'set' : 'other')}
        >
          Other
        </button>
      </div>

      {mode === 'now' ? (
        <div style={{ fontSize: 12, color: 'var(--ink-mute)', marginTop: 6 }}>
          {describe(v, now)}
        </div>
      ) : (
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 8 }}>
          {EARLIER.map((s) => (
            <button
              key={s.label} type="button" className="btn btn-ghost"
              style={stepStyle(s.ms)} aria-label={s.say}
              disabled={!canStep(s.ms)} onClick={() => nudge(s.ms)}
            >
              {s.label}
            </button>
          ))}
          <div style={{ flex: 1, minWidth: 0, textAlign: 'center', lineHeight: 1.3 }}>
            <div style={{ fontSize: 13.5 }}>{describe(v, now)}</div>
            <div style={{ fontSize: 11.5, color: future ? 'var(--accent)' : 'var(--ink-mute)' }}>
              {ago}
            </div>
          </div>
          {LATER.map((s) => (
            <button
              key={s.label} type="button" className="btn btn-ghost"
              style={stepStyle(s.ms)} aria-label={s.say}
              disabled={!canStep(s.ms)} onClick={() => nudge(s.ms)}
            >
              {s.label}
            </button>
          ))}
        </div>
      )}

      {mode === 'other' && (
        <input
          className="input" type="datetime-local" style={{ marginTop: 8 }}
          aria-label="Exact date and time"
          value={toLocalInputValue(v)} onChange={onPicker}
        />
      )}
    </div>
  );
}
