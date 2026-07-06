import React, { useState, useEffect } from 'react';
import { ChevronRight, ChevronLeft, Check } from 'lucide-react';
import { Modal, Pill } from './Common';
import { TYPES, ABSORBENCY } from '../lib/helpers';
import { backingLabel, tabsLabel } from '../lib/session';
import { catalogBrands, brandModels, catalogPrefill, variantColor } from '../lib/catalog';

// A small color dot for solid-color variants. Prints get no swatch — the
// catalog stays offline-only, so there are no product photos to lean on.
function Swatch({ variant, size = 12 }) {
  const hex = variantColor(variant);
  if (!hex) return null;
  return (
    <span
      aria-hidden
      style={{
        width: size, height: size, borderRadius: 999, background: hex,
        border: '1px solid var(--line)', display: 'inline-block', flexShrink: 0,
      }}
    />
  );
}

// Pick a product out of the built-in library. Three quick steps in one
// modal: brand -> model -> variant + size, then hands a ProductForm
// prefill back via onPick. Purely a chooser — nothing is saved here.
export default function CatalogPicker({ open, onClose, onPick }) {
  const [brand, setBrand] = useState(null);
  const [model, setModel] = useState(null);
  const [variant, setVariant] = useState('');
  const [size, setSize] = useState('');

  // Fresh start every time it opens.
  useEffect(() => {
    if (open) {
      setBrand(null);
      setModel(null);
      setVariant('');
      setSize('');
    }
  }, [open]);

  const pickModel = (m) => {
    setModel(m);
    setVariant(m.variants.length === 1 ? m.variants[0] : '');
    setSize(m.sizes.length === 1 ? m.sizes[0] : '');
  };

  const needsVariant = model ? model.variants.length > 1 : false;
  const ready =
    !!model && !!size && (!needsVariant || !!variant);

  const confirm = () => {
    if (!ready) return;
    onPick(catalogPrefill(brand, model, variant, size));
  };

  const title = model
    ? model.name
    : brand
      ? brand
      : 'Product library';

  const back = () => {
    if (model) { setModel(null); setVariant(''); setSize(''); }
    else if (brand) setBrand(null);
  };

  const chipStyle = (active) => ({
    padding: '8px 14px', borderRadius: 999, fontSize: 13,
    border: '1px solid ' + (active ? 'var(--ink)' : 'var(--line)'),
    background: active ? 'var(--ink)' : 'transparent',
    color: active ? 'var(--bg)' : 'var(--ink-soft)',
    cursor: 'pointer', fontFamily: 'inherit', fontWeight: 500,
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      footer={
        <>
          {(brand || model) && (
            <button className="btn btn-ghost" onClick={back} style={{ marginRight: 'auto' }}>
              <ChevronLeft size={14} /> Back
            </button>
          )}
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          {model && (
            <button className="btn btn-primary" disabled={!ready} onClick={confirm}>
              <Check size={14} /> Use this
            </button>
          )}
        </>
      }
    >
      {/* Step 1: brand */}
      {!brand && (
        <div>
          <div style={{ fontSize: 13, color: 'var(--ink-soft)', marginBottom: 10 }}>
            Pick a brand, then a model — the form fills itself in from the library.
          </div>
          {catalogBrands().map((b) => (
            <button
              key={b}
              className="row-divider row-hover"
              onClick={() => setBrand(b)}
              style={{
                display: 'flex', alignItems: 'center', gap: 10, width: '100%',
                padding: '14px 6px', background: 'transparent', border: 'none',
                borderRadius: 8, cursor: 'pointer', font: 'inherit',
                color: 'inherit', textAlign: 'left',
              }}
            >
              <span className="display" style={{ fontSize: 16, flex: 1 }}>{b}</span>
              <span style={{ fontSize: 12, color: 'var(--ink-mute)' }}>
                {brandModels(b).length} models
              </span>
              <ChevronRight size={16} style={{ color: 'var(--ink-mute)' }} />
            </button>
          ))}
        </div>
      )}

      {/* Step 2: model */}
      {brand && !model && (
        <div>
          {brandModels(brand).map((m) => (
            <button
              key={m.id}
              className="row-divider row-hover"
              onClick={() => pickModel(m)}
              style={{
                display: 'block', width: '100%', padding: '13px 6px',
                background: 'transparent', border: 'none', borderRadius: 8,
                cursor: 'pointer', font: 'inherit', color: 'inherit',
                textAlign: 'left',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span className="display" style={{ fontSize: 15.5, flex: 1 }}>{m.name}</span>
                <ChevronRight size={15} style={{ color: 'var(--ink-mute)', flexShrink: 0 }} />
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 6 }}>
                <Pill>{TYPES.find((t) => t.value === m.type)?.short}</Pill>
                <Pill>{ABSORBENCY.find((a) => a.value === m.absorbency)?.label}</Pill>
                <Pill>{backingLabel(m.backing)}</Pill>
                <Pill>{tabsLabel(m.tabs)}</Pill>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginTop: 6 }}>
                <span style={{ fontSize: 12, color: 'var(--ink-mute)', fontStyle: 'italic', flex: 1 }}>
                  {m.info}
                  {m.variants.length > 1 ? ` · ${m.variants.length} colors` : ''}
                </span>
                {m.variants.length > 1 && m.variants.some((v) => variantColor(v)) && (
                  <span style={{ display: 'inline-flex', gap: 3, flexShrink: 0 }}>
                    {m.variants.map((v) => <Swatch key={v} variant={v} size={10} />)}
                  </span>
                )}
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Step 3: variant + size */}
      {model && (
        <div style={{ display: 'grid', gap: 16 }}>
          <div style={{ fontSize: 12.5, color: 'var(--ink-mute)', fontStyle: 'italic' }}>
            {model.info}
          </div>

          {needsVariant && (
            <div>
              <label className="label">Color / variant</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {model.variants.map((v) => (
                  <button
                    key={v}
                    type="button"
                    style={{ ...chipStyle(variant === v), display: 'inline-flex', alignItems: 'center', gap: 6 }}
                    onClick={() => setVariant(v)}
                  >
                    <Swatch variant={v} />
                    {v}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <label className="label">Size</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {model.sizes.map((s) => (
                <button key={s} type="button" style={chipStyle(size === s)} onClick={() => setSize(s)}>
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div style={{ fontSize: 11, color: 'var(--ink-mute)', fontStyle: 'italic' }}>
            You'll still get the full form to set stock, cost, and anything else before it's added.
          </div>
        </div>
      )}
    </Modal>
  );
}
