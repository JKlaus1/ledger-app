import React from 'react';
import { Clock, Droplets, CalendarClock } from 'lucide-react';
import { formatDate, formatTime, formatDuration, dayKey } from '../lib/helpers';
import { getWettings } from '../lib/wetting';
import { DAY } from '../lib/catchup';

// CatchUpCard — the prompt shown at the top of Today when the log has
// probably fallen behind. `state` comes from catchUpState() in lib/catchup:
//
//   stale      "Still wearing this?"      the open wear has outlasted the usual
//   abandoned  "Still marked as on"       the open wear was clearly never closed
//   quiet      "Anything since 10:40?"    wearing, nothing logged for a while
//   gap        "Picking back up"          nothing logged for days
//
// Every card can be answered in one tap; the answers that need a time open
// the normal forms, which now take a time in a tap or two as well.

const days = (ms) => {
  const n = Math.max(1, Math.round(ms / DAY));
  return `${n} day${n !== 1 ? 's' : ''}`;
};

// "10:40 AM" when it was today, otherwise with the date in front.
const when = (ts) => {
  const time = formatTime(ts);
  if (dayKey(ts) === dayKey(Date.now())) return time;
  if (dayKey(ts) === dayKey(Date.now() - DAY)) return `${time} yesterday`;
  return `${formatDate(ts)}, ${time}`;
};

function Shell({ icon: Icon, title, children, actions }) {
  return (
    <section
      className="card"
      style={{ padding: '14px 14px 12px', borderColor: 'var(--accent)' }}
      aria-label={title}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
        <Icon size={18} style={{ color: 'var(--accent)', flexShrink: 0, marginTop: 2 }} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="display" style={{ fontSize: 17, lineHeight: 1.25 }}>{title}</div>
          <div style={{ fontSize: 13, color: 'var(--ink-soft)', marginTop: 3 }}>{children}</div>
        </div>
      </div>
      <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
        {actions}
      </div>
    </section>
  );
}

const grow = { flex: '1 1 auto' };

export default function CatchUpCard({
  state, wear,
  onStillOn, onChangeOut, onTakeOff, onCloseUnknown,
  onDryCheck, onAddEvents, onAckGap, onCountStock,
}) {
  if (!state) return null;

  if (state.kind === 'stale' && wear) {
    const which = state.period === 'night' ? 'overnight' : 'daytime';
    return (
      <Shell
        icon={Clock}
        title="Still wearing this?"
        actions={(
          <>
            <button className="btn btn-primary" style={grow} onClick={() => onStillOn(wear)}>
              Yes, still on
            </button>
            <button className="btn btn-ghost" style={grow} onClick={() => onChangeOut(wear)}>
              Changed
            </button>
            <button className="btn btn-ghost" style={grow} onClick={() => onTakeOff(wear)}>
              Took it off
            </button>
          </>
        )}
      >
        On for {formatDuration(state.on)}
        {state.learned
          ? ` — longer than nine in ten of your ${which} wears.`
          : '.'}
      </Shell>
    );
  }

  if (state.kind === 'abandoned' && wear) {
    return (
      <Shell
        icon={Clock}
        title="This one is still marked as on"
        actions={(
          <>
            <button className="btn btn-primary" style={grow} onClick={() => onCloseUnknown(wear)}>
              Close it — time unknown
            </button>
            <button className="btn btn-ghost" style={grow} onClick={() => onTakeOff(wear)}>
              Set a time
            </button>
          </>
        )}
      >
        Put on {formatDate(state.since, { year: true })}, {days(state.on)} ago. If you
        don't know when it came off, close it without a time — it stays in your
        history and is left out of wear-time averages.
      </Shell>
    );
  }

  if (state.kind === 'quiet' && wear) {
    return (
      <Shell
        icon={Droplets}
        title={`Anything since ${when(state.since)}?`}
        actions={(
          <>
            {/* "Still dry" would be the wrong words once something's been logged. */}
            <button className="btn btn-primary" style={grow} onClick={() => onDryCheck(wear)}>
              {getWettings(wear).length > 0 ? 'Nothing new' : 'Nothing — still dry'}
            </button>
            <button className="btn btn-ghost" style={grow} onClick={() => onAddEvents(wear)}>
              Add what happened
            </button>
          </>
        )}
      >
        Nothing logged for {formatDuration(state.gap)}.
      </Shell>
    );
  }

  if (state.kind === 'gap') {
    return (
      <Shell
        icon={CalendarClock}
        title="Picking back up"
        actions={(
          <>
            {onCountStock && (
              <button className="btn btn-primary" style={grow} onClick={onCountStock}>
                Count stock
              </button>
            )}
            <button className="btn btn-ghost" style={grow} onClick={onAckGap}>
              Got it
            </button>
          </>
        )}
      >
        Nothing logged since {formatDate(state.since, { year: true })} — {days(state.gap)}.
        Stock numbers have probably drifted in that time, so each spot is worth
        a recount.
      </Shell>
    );
  }

  return null;
}
