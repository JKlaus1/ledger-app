import React, { useState, useEffect } from 'react';
import { Sun, Moon, Check } from 'lucide-react';
import { Modal, ProductThumb } from './Common';
import { LocationIcon } from './LocationManager';
import {
  productDisplayName, toLocalInputValue, fromLocalInputValue,
} from '../lib/helpers';
import { CONTEXTS } from '../lib/session';

// EditWearForm — adjust the details of the diaper that's ON RIGHT NOW,
// without taking it off or moving any stock. Built for the "reality didn't
// match the plan" cases: you meant a daytime change but ended up wearing it
// to sleep (flip to overnight), you added a booster you forgot to record, or
// the put-on time is off.
//
// Deliberately does NOT edit product or location: changing those means stock
// moved, which is what "Change out" (a fresh put-on) already handles cleanly.
// Here we only touch the session's own attributes — put-on time, period,
// booster, context, notes — and save through the same log path as everything
// else, so wettings and capacity history ride along untouched.
export default function EditWearForm({ open, onClose, onSave, entry, product, location }) {
  const makeForm = (e) => ({
    putOnAt: e?.putOnAt || Date.now(),
    period: e?.period || 'day',
    booster: !!e?.booster,
    context: e?.context || '',
    notes: e?.notes || '',
  });
  const [form, setForm] = useState(makeForm(entry));

  useEffect(() => {
    if (open) setForm(makeForm(entry));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, entry?.id]);

  if (!entry) return null;
  const update = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = () => {
    // Merge edited fields back onto the existing session. timestamp tracks
    // putOnAt for sorting/filtering, so keep them in step.
    onSave({
      ...entry,
      putOnAt: form.putOnAt,
      timestamp: form.putOnAt,
      period: form.period,
      booster: !!form.booster,
      context: form.context || null,
      notes: form.notes.trim(),
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Edit what you're wearing"
      footer={
        <>
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={submit}>Save changes</button>
        </>
      }
    >
      <div style={{ display: 'grid', gap: 14 }}>
        {/* Read-only reminder of which diaper this is — product/location are
            changed via Change out, not here. */}
        <div className="card" style={{ padding: '12px 14px', display: 'flex', alignItems: 'center', gap: 12 }}>
          {product && <ProductThumb product={product} size={36} />}
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 14 }}>
              {product ? productDisplayName(product) : 'This diaper'}
            </div>
            {location && (
              <div style={{
                fontSize: 12, color: 'var(--ink-mute)', marginTop: 3,
                display: 'flex', alignItems: 'center', gap: 5,
              }}>
                <LocationIcon name={location.icon} size={12} /> {location.name}
              </div>
            )}
          </div>
        </div>

        <div>
          <label className="label">When did you put it on?</label>
          <input
            className="input" type="datetime-local"
            value={toLocalInputValue(form.putOnAt)}
            onChange={(e) => update('putOnAt', fromLocalInputValue(e.target.value))}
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
          <label className="label">Booster / doubler added?</label>
          <button
            type="button"
            className={`check-row ${form.booster ? 'active' : ''}`}
            onClick={() => update('booster', !form.booster)}
          >
            <span style={{ flex: 1 }}>
              {form.booster ? 'Yes — booster added' : 'No booster'}
            </span>
            {form.booster && <Check size={14} />}
          </button>
        </div>

        <div>
          <label className="label">Context (optional)</label>
          <select
            className="select"
            value={form.context}
            onChange={(e) => update('context', e.target.value)}
          >
            <option value="">Not set</option>
            {CONTEXTS.map((c) => (
              <option key={c.value} value={c.value}>{c.label}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="label">Notes (optional)</label>
          <textarea
            className="textarea"
            placeholder="Anything you want to remember about this one…"
            value={form.notes}
            onChange={(e) => update('notes', e.target.value)}
          />
        </div>
      </div>
    </Modal>
  );
}
