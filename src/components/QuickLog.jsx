import React from 'react';
import { Droplets, GlassWater, Toilet, Check } from 'lucide-react';
import { formatTime } from '../lib/helpers';
import { WETNESS, TOILET_WHAT } from '../lib/wetting';

// One-tap logging. Each button writes an entry stamped "now" with nothing
// else to fill in — the point is that capturing the moment costs a single
// tap, and any detail can be added afterwards (or never).

// QuickStrip — confirms the entry that was just made and offers the two
// things you might want next: add detail, or take it back. `last` is the
// descriptor a one-tap handler returns:
//   { scope: 'wear' | 'log', logId, eventId?, kind?, label, at }
// scope 'wear' is an event on the diaper that's on; 'log' is a free-standing
// entry (a drink, or a toilet use with nothing on).
export function QuickStrip({ last, onEdit, onUndo }) {
  if (!last) return null;
  return (
    <div className="quick-strip" role="status">
      <Check size={13} style={{ color: 'var(--primary)', flexShrink: 0 }} />
      <span style={{ flex: 1, minWidth: 0 }}>
        {last.label} · {formatTime(last.at)}
      </span>
      <button type="button" className="quick-strip-action" onClick={() => onEdit(last)}>
        {last.scope === 'wear' ? 'Add detail' : 'Edit'}
      </button>
      <button type="button" className="quick-strip-action" onClick={() => onUndo(last)}>
        Undo
      </button>
    </div>
  );
}

// One labelled row: an icon in a fixed gutter, the choices beside it.
function Row({ icon: Icon, label, children }) {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }} role="group" aria-label={label}>
      <Icon size={16} style={{ color: 'var(--ink-soft)', flexShrink: 0, marginTop: 12 }} aria-hidden="true" />
      <div style={{ flex: 1, minWidth: 0 }}>{children}</div>
    </div>
  );
}

// QuickLog — the one-tap panel on Today.
//   wearing  a diaper is on (and is one worth logging against). Shows the
//            wetting amounts, and decides where a toilet use is filed: on
//            that wear, or as a free-standing "no diaper" entry.
//   drinks   [{ key, kind, size, oz, label }] from quickDrinks() — the ones
//            logged most often lately; the row stays hidden until there are any.
//   wetNote  shown under the wetting buttons — the capacity heads-up when the
//            diaper is nearing or past its limit, so a one-tap entry can't
//            sail past the warning the full form would have shown.
//   last     the entry just made, for the Add detail · Undo strip.
export default function QuickLog({
  wearing, drinks = [], wetNote = null, onWet, onDrink, onToilet, last, onEdit, onUndo,
}) {
  return (
    <section aria-label="One-tap logging">
      <div
        className="card"
        style={{ padding: 12, display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 10 }}
      >
        <div className="eyebrow">One tap · logged as right now</div>

        {/* A wetting only needs an amount, so each amount is its own button. */}
        {wearing && (
          <Row icon={Droplets} label="Wetting on the diaper you're wearing">
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              {WETNESS.map((w) => (
                <button
                  key={w.value} type="button" className="quick-btn"
                  aria-label={`Log a ${w.label.toLowerCase()} wetting now`}
                  onClick={() => onWet(w.value)}
                >
                  {w.label}
                </button>
              ))}
            </div>
            {wetNote}
          </Row>
        )}

        {drinks.length > 0 && (
          <Row icon={GlassWater} label="Repeat a drink">
            <div className="scroll-x" style={{ display: 'flex', gap: 8 }}>
              {drinks.map((d) => (
                <button
                  key={d.key} type="button" className="quick-chip"
                  style={{ flexShrink: 0 }}
                  aria-label={`Log a drink: ${d.label}`}
                  onClick={() => onDrink(d)}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </Row>
        )}

        <Row icon={Toilet} label={wearing ? 'Toilet use, with this diaper on' : 'Toilet use, nothing on'}>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {TOILET_WHAT.map((t) => (
              <button
                key={t.value} type="button" className="quick-chip"
                aria-label={`Log a toilet use: ${t.label}`}
                onClick={() => onToilet(t.value)}
              >
                {t.label}
              </button>
            ))}
          </div>
        </Row>

        {last && <QuickStrip last={last} onEdit={onEdit} onUndo={onUndo} />}
      </div>
    </section>
  );
}
