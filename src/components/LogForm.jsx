import React, { useState, useEffect } from 'react';
import { Sun, Moon, Check } from 'lucide-react';
import { Modal } from './Common';
import { LocationIcon } from './LocationManager';
import {
  PERFORMANCE, ABSORBENCY, uid, guessPeriod,
  toLocalInputValue, fromLocalInputValue,
  productDisplayName, stockAt,
} from '../lib/helpers';
import {
  ACTIVITY_LEVELS, CORE_CONDITIONS, TAPE_STATES, CHANGE_REASONS, SKIN_STATES,
  CLEANUP_METHODS, LEAK_ESCAPE, LEAK_SEVERITY, WICKING,
} from '../lib/session';

// A small selectable grid; clicking the active option clears it (optional field).
function Grid({ options, value, onPick, cols = 2 }) {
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

export default function LogForm({
  open, onClose, onSave, products, locations, initial, defaultProductId,
}) {
  const blank = {
    productId: defaultProductId || (products[0]?.id || ''),
    locationId: '', // ALWAYS ASK - no default
    timestamp: Date.now(),
    period: guessPeriod(Date.now()),
    performance: 'used',
    notes: '',
    decrementInventory: true,
    // take-off detail (only used when editing a completed wear)
    takenOffAt: null,
    activity: '', core: '', tapes: '', changeReason: '', skin: '',
    cream: false, creamProduct: '', cleanup: [],
    wicking: '', leakEscape: '', leakSeverity: '',
  };
  const [form, setForm] = useState(blank);

  useEffect(() => {
    if (open) {
      if (initial) {
        setForm({
          productId: initial.productId,
          locationId: initial.locationId || '',
          timestamp: initial.timestamp,
          period: initial.period,
          // '' = never recorded (still on, or closed without a known
          // take-off). Editing something else must not invent an answer.
          performance: initial.performance || '',
          notes: initial.notes || '',
          decrementInventory: false,
          takenOffAt: initial.takenOffAt || null,
          activity: initial.activity || '',
          core: initial.core || '',
          tapes: initial.tapes || '',
          changeReason: initial.changeReason || '',
          skin: initial.skin || '',
          cream: !!initial.cream,
          creamProduct: initial.creamProduct || '',
          cleanup: Array.isArray(initial.cleanup) ? initial.cleanup : [],
          wicking: initial.wicking || '',
          leakEscape: initial.leakEscape || '',
          leakSeverity: initial.leakSeverity || '',
        });
      } else {
        setForm({
          ...blank,
          productId: defaultProductId || (products[0]?.id || ''),
          locationId: '',
          timestamp: Date.now(),
          period: guessPeriod(Date.now()),
        });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initial, defaultProductId]);

  const update = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const toggleCleanup = (v) =>
    setForm((f) => ({
      ...f,
      cleanup: f.cleanup.includes(v) ? f.cleanup.filter((x) => x !== v) : [...f.cleanup, v],
    }));

  const product = products.find((p) => p.id === form.productId);
  const availableLocations = locations
    .filter((loc) => initial ? true : stockAt(product, loc.id) > 0)
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

  const valid = form.productId && form.locationId;
  // A taken-off wear — show its full take-off detail for viewing/editing.
  const isCompleted = !!(initial && initial.takenOffAt);
  const isLeak = form.performance === 'leak';

  const submit = () => {
    if (!valid) return;
    const base = initial ? { ...initial } : {};
    const out = {
      ...base,
      id: initial?.id || uid(),
      type: initial?.type && initial.type !== 'move' ? initial.type : 'use',
      productId: form.productId,
      locationId: form.locationId,
      timestamp: form.timestamp,
      period: form.period,
      performance: form.performance || null,
      notes: form.notes.trim(),
    };
    if (initial?.putOnAt) out.putOnAt = form.timestamp;
    if (isCompleted) {
      // A wear closed without a known take-off keeps takenOffAt pinned to its
      // put-on time (zero length) until a real time is entered here; entering
      // one clears the flag and counts as written down now.
      const offEntered = !!initial.offUnknown
        && Number.isFinite(form.takenOffAt) && form.takenOffAt !== initial.takenOffAt;
      if (initial.offUnknown && !offEntered) {
        out.takenOffAt = form.timestamp;
      } else {
        out.takenOffAt = Math.max(form.takenOffAt || initial.takenOffAt, form.timestamp);
        if (offEntered) {
          out.offUnknown = false;
          out.offLoggedAt = Date.now();
        }
      }
      out.activity = form.activity || null;
      out.core = form.core || null;
      out.tapes = form.tapes || null;
      out.changeReason = form.changeReason || null;
      out.skin = form.skin || null;
      out.cream = !!form.cream;
      out.creamProduct = form.cream ? (form.creamProduct.trim() || null) : null;
      out.cleanup = form.cleanup.length ? form.cleanup : null;
      out.wicking = form.wicking || null;
      out.leakEscape = isLeak ? (form.leakEscape || null) : null;
      out.leakSeverity = isLeak ? (form.leakSeverity || null) : null;
    }
    onSave(out, form.decrementInventory && !initial);
  };

  if (open && (products.length === 0 || locations.length === 0)) {
    return (
      <Modal
        open={open} onClose={onClose} title="Log usage"
        footer={<button className="btn btn-primary" onClick={onClose}>OK</button>}
      >
        <p style={{ color: 'var(--ink-soft)', margin: 0 }}>
          {locations.length === 0
            ? 'Add at least one location before logging usage.'
            : 'Add a product to your inventory before logging usage.'}
        </p>
      </Modal>
    );
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? 'Edit log entry' : 'Log a use'}
      footer={
        <>
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={submit} disabled={!valid}>
            {initial ? 'Save changes' : 'Save log'}
          </button>
        </>
      }
    >
      <div style={{ display: 'grid', gap: 14 }}>
        <div>
          <label className="label">Product</label>
          <select
            className="select"
            value={form.productId}
            onChange={(e) => update('productId', e.target.value)}
          >
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {productDisplayName(p)} — {p.size}, {ABSORBENCY.find((a) => a.value === p.absorbency)?.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="label">From which location?</label>
          {availableLocations.length === 0 ? (
            <div className="card" style={{ padding: 12, fontSize: 13, color: 'var(--ink-soft)' }}>
              No location currently has this product in stock.
            </div>
          ) : (
            <div style={{ display: 'grid', gap: 8 }}>
              {availableLocations.map((loc) => {
                const stock = stockAt(product, loc.id);
                return (
                  <button
                    key={loc.id}
                    type="button"
                    className={`check-row ${form.locationId === loc.id ? 'active' : ''}`}
                    onClick={() => update('locationId', loc.id)}
                  >
                    <LocationIcon name={loc.icon} size={14} style={{ color: 'var(--ink-soft)' }} />
                    <span style={{ flex: 1 }}>{loc.name}</span>
                    <span style={{ fontSize: 12, color: 'var(--ink-mute)', marginRight: 6 }}>
                      {stock} on hand
                    </span>
                    {form.locationId === loc.id && <Check size={14} />}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div>
          <label className="label">{isCompleted ? 'Put on' : 'When'}</label>
          <input
            className="input" type="datetime-local"
            value={toLocalInputValue(form.timestamp)}
            onChange={(e) => update('timestamp', fromLocalInputValue(e.target.value))}
          />
        </div>

        <div>
          <label className="label">Period</label>
          <div className="seg" style={{ width: '100%' }}>
            <button
              type="button" style={{ flex: 1 }}
              className={`seg-btn ${form.period === 'day' ? 'active' : ''}`}
              onClick={() => update('period', 'day')}
            >
              <Sun size={14} /> Daytime
            </button>
            <button
              type="button" style={{ flex: 1 }}
              className={`seg-btn ${form.period === 'night' ? 'active' : ''}`}
              onClick={() => update('period', 'night')}
            >
              <Moon size={14} /> Overnight
            </button>
          </div>
        </div>

        <div>
          <label className="label">How did it perform?</label>
          <div style={{ display: 'grid', gap: 8 }}>
            {PERFORMANCE.map((p) => (
              <button
                key={p.value} type="button"
                className={`check-row ${form.performance === p.value ? 'active' : ''}`}
                onClick={() => update('performance', p.value)}
              >
                <span style={{ flex: 1 }}>{p.label}</span>
                {form.performance === p.value && <Check size={14} />}
              </button>
            ))}
          </div>
        </div>

        {isCompleted && (
          <>
            <hr className="hairline" />
            <div className="eyebrow">Take-off details</div>

            <div>
              <label className="label">Taken off</label>
              <input
                className="input" type="datetime-local"
                value={toLocalInputValue(form.takenOffAt || initial.takenOffAt)}
                onChange={(e) => update('takenOffAt', fromLocalInputValue(e.target.value))}
              />
              {initial.offUnknown && (
                <p style={{ fontSize: 11, color: 'var(--ink-mute)', marginTop: 6, fontStyle: 'italic' }}>
                  The take-off was never logged, so this just mirrors the put-on
                  time. Set it here if you know when it came off.
                </p>
              )}
            </div>

            {isLeak && (
              <>
                <div>
                  <label className="label">Where did it leak?</label>
                  <Grid options={LEAK_ESCAPE} value={form.leakEscape} onPick={(v) => update('leakEscape', v)} />
                </div>
                <div>
                  <label className="label">How bad?</label>
                  <Grid options={LEAK_SEVERITY} value={form.leakSeverity} onPick={(v) => update('leakSeverity', v)} />
                </div>
              </>
            )}

            <div>
              <label className="label">How well did it wick through the padding?</label>
              <Grid options={WICKING} value={form.wicking} onPick={(v) => update('wicking', v)} cols={1} />
            </div>

            <div>
              <label className="label">How active were you?</label>
              <Grid options={ACTIVITY_LEVELS} value={form.activity} onPick={(v) => update('activity', v)} />
            </div>

            <div>
              <label className="label">How did the padding hold up?</label>
              <Grid options={CORE_CONDITIONS} value={form.core} onPick={(v) => update('core', v)} />
            </div>

            <div>
              <label className="label">Tape trouble?</label>
              <Grid options={TAPE_STATES} value={form.tapes} onPick={(v) => update('tapes', v)} />
            </div>

            <div>
              <label className="label">Why the change?</label>
              <select
                className="select"
                value={form.changeReason}
                onChange={(e) => update('changeReason', e.target.value)}
              >
                <option value="">Not set</option>
                {CHANGE_REASONS.map((r) => (
                  <option key={r.value} value={r.value}>{r.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="label">Skin check</label>
              <div className="seg" style={{ width: '100%' }}>
                {SKIN_STATES.map((sk) => (
                  <button
                    key={sk.value}
                    type="button" style={{ flex: 1 }}
                    className={`seg-btn ${form.skin === sk.value ? 'active' : ''}`}
                    onClick={() => update('skin', form.skin === sk.value ? '' : sk.value)}
                  >
                    {sk.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="label">Cleanup</label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                {CLEANUP_METHODS.map((m) => (
                  <button
                    key={m.value} type="button"
                    className={`check-row ${form.cleanup.includes(m.value) ? 'active' : ''}`}
                    onClick={() => toggleCleanup(m.value)}
                  >
                    <span style={{ flex: 1 }}>{m.label}</span>
                    {form.cleanup.includes(m.value) && <Check size={14} />}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="label">Barrier cream applied?</label>
              <button
                type="button"
                className={`check-row ${form.cream ? 'active' : ''}`}
                onClick={() => update('cream', !form.cream)}
              >
                <span style={{ flex: 1 }}>{form.cream ? 'Yes — applied' : 'No'}</span>
                {form.cream && <Check size={14} />}
              </button>
              {form.cream && (
                <input
                  className="input"
                  style={{ marginTop: 8 }}
                  placeholder="Which cream? (optional)"
                  value={form.creamProduct}
                  onChange={(e) => update('creamProduct', e.target.value)}
                />
              )}
            </div>

            <hr className="hairline" />
          </>
        )}

        <div>
          <label className="label">Notes (optional)</label>
          <textarea
            className="textarea"
            placeholder="Any observations about fit, comfort, time worn…"
            value={form.notes}
            onChange={(e) => update('notes', e.target.value)}
          />
        </div>

        {!initial && (
          <label style={{
            display: 'flex', alignItems: 'center', gap: 10,
            cursor: 'pointer', fontSize: 14, color: 'var(--ink-soft)',
          }}>
            <input
              type="checkbox"
              checked={form.decrementInventory}
              onChange={(e) => update('decrementInventory', e.target.checked)}
            />
            Subtract one from this location's stock
          </label>
        )}
      </div>
    </Modal>
  );
}
