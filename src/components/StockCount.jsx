import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft, ChevronRight, ChevronDown, Search, Plus, Check,
  FileDown, FileUp, AlertTriangle,
} from 'lucide-react';
import { Modal, ProductThumb } from './Common';
import { LocationIcon } from './LocationManager';
import {
  productDisplayName, stockAt, formatDate, formatTime, isToday,
} from '../lib/helpers';
import { kvGet, kvSet } from '../lib/storage';
import {
  DRAFTS_KEY, isCount, isCountLog, planLocation, uncountedHere, unitsAt,
  buildCountSheet, parseCountFile,
} from '../lib/stockcount';

// StockCount — set the stock at a location to what is physically there.
//
// Built for counting the way it actually happens: stand at a spot, pick up a
// bag, add it; find another bag of the same thing further back, add that
// too. So a count is a running tally per product rather than one number
// typed once, and nothing is written until the review step is confirmed.
//
//   pick    choose the location (or load a count prepared elsewhere)
//   tally   add packs / singles per product; add products Ledger doesn't have
//   review  was → now for every line, including anything the log has there
//           that wasn't counted (offered as "set to 0"), then apply
//
// A tally in progress is kept per location in kv (stockCountDrafts), so
// closing the app or a reload mid-count loses nothing.

const sortByName = (list) =>
  [...list].sort((a, b) => productDisplayName(a).localeCompare(productDisplayName(b)));

const matches = (product, query) => {
  const hay = `${productDisplayName(product)} ${product.size || ''}`.toLowerCase();
  return query.toLowerCase().split(/\s+/).filter(Boolean).every((word) => hay.includes(word));
};

const when = (ts) => (isToday(ts) ? `today, ${formatTime(ts)}` : formatDate(ts, { year: true }));

const signed = (n) => (n > 0 ? `+${n}` : `${n}`);

// Name plus size — two sizes of one product are separate records with the
// same display name, and a count has to keep them apart.
const fullName = (p) => {
  const name = productDisplayName(p);
  return p && p.size ? `${name}, ${p.size}` : name;
};

const MAX_COUNT = 100000;

// One product in the tally: its running count, and the buttons that add to it.
function TallyRow({ product, thumbs, was, count, onSet, onClear }) {
  // "+ other": add an odd amount (the seven left in an open bag) to the
  // running count without doing the sum in your head.
  const [adding, setAdding] = useState(false);
  const [amount, setAmount] = useState('');
  const counted = isCount(count);
  const name = fullName(product);
  const pack = Number.isInteger(Number(product.packSize)) && Number(product.packSize) > 1
    ? Number(product.packSize) : null;
  const add = (n) => onSet(Math.min(MAX_COUNT, Math.max(0, (counted ? count : 0) + n)));
  const extra = Number(amount);
  const extraOk = amount.trim() !== '' && Number.isInteger(extra) && extra > 0 && extra <= MAX_COUNT;
  const closeAdd = () => { setAdding(false); setAmount(''); };
  const addAmount = () => { if (extraOk) { add(extra); closeAdd(); } };
  return (
    <div
      className="row-divider"
      style={{ padding: '12px 10px', borderLeft: `3px solid ${counted ? 'var(--primary)' : 'transparent'}` }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <ProductThumb product={product} thumbs={thumbs} size={30} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 14, lineHeight: 1.3 }}>{productDisplayName(product)}</div>
          <div style={{ fontSize: 12, color: 'var(--ink-mute)', marginTop: 2 }}>
            {product.size ? `${product.size} · ` : ''}
            {was > 0 ? `log says ${was} here` : 'not expected here'}
          </div>
        </div>
        <input
          className="input"
          type="number" inputMode="numeric" min="0" step="1"
          aria-label={`Count of ${name}`}
          placeholder="—"
          value={counted ? String(count) : ''}
          onChange={(e) => {
            const v = e.target.value;
            if (v === '') { onClear(); return; }
            const n = Math.floor(Number(v));
            if (isCount(n)) onSet(n);
          }}
          style={{
            width: 68, padding: '8px 6px', fontSize: 18, textAlign: 'center', flexShrink: 0,
            fontWeight: counted ? 600 : 400,
          }}
        />
      </div>
      <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        {/* Below zero un-counts it: back to "—", as if it had never been tapped. */}
        <button
          type="button" className="quick-chip"
          onClick={() => (count > 0 ? add(-1) : onClear())}
          disabled={!counted}
          style={{ opacity: counted ? 1 : 0.4 }}
          aria-label={count > 0 ? `One fewer ${name}` : `Clear the count of ${name}`}
        >
          −1
        </button>
        <button
          type="button" className="quick-chip" onClick={() => add(1)}
          aria-label={`Add one ${name}`}
        >
          +1
        </button>
        {pack && (
          <button
            type="button" className="quick-chip" onClick={() => add(pack)}
            aria-label={`Add a pack of ${pack} ${name}`}
          >
            +{pack} pack
          </button>
        )}
        <button
          type="button" className="quick-chip"
          onClick={() => (adding ? closeAdd() : setAdding(true))}
          aria-expanded={adding}
          aria-label={`Add another amount of ${name}`}
        >
          + other
        </button>
        <button
          type="button" className="quick-chip" onClick={() => onSet(0)}
          aria-label={`None of ${name} here`}
        >
          None
        </button>
      </div>
      {adding && (
        <div style={{ display: 'flex', gap: 6, marginTop: 8, alignItems: 'center' }}>
          <input
            className="input"
            type="number" inputMode="numeric" min="1" step="1" autoFocus
            aria-label={`How many ${name} to add`}
            placeholder="How many to add?"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addAmount(); } }}
            style={{ flex: 1, minWidth: 0, padding: '8px 10px', fontSize: 15 }}
          />
          <button
            type="button" className="btn btn-primary" onClick={addAmount} disabled={!extraOk}
            style={{ padding: '9px 14px', flexShrink: 0 }}
          >
            Add
          </button>
          <button
            type="button" className="btn btn-ghost" onClick={closeAdd}
            style={{ padding: '9px 12px', flexShrink: 0 }}
          >
            Cancel
          </button>
        </div>
      )}
    </div>
  );
}

// was → now for one location.
function ReviewSection({
  location, products, counts, zero, canToggleZero, onToggleZero, newIds,
}) {
  const [showSame, setShowSame] = useState(false);
  const plan = planLocation({ products, locationId: location.id, counts, zeroUncounted: zero });
  const byId = new Map(products.map((p) => [p.id, p]));
  const label = (id) => productDisplayName(byId.get(id));
  const sizeOf = (id) => (byId.get(id) && byId.get(id).size) || '';
  const counted = plan.items.filter((i) => i.counted);
  const changed = counted.filter((i) => i.after !== i.before).sort((a, b) => label(a.productId).localeCompare(label(b.productId)));
  const same = counted.filter((i) => i.after === i.before);
  const missed = sortByName(uncountedHere(products, location.id, counts));
  const delta = plan.totalAfter - plan.totalBefore;

  const line = { padding: '10px 12px', display: 'flex', alignItems: 'baseline', gap: 10 };
  return (
    <section aria-label={`Count for ${location.name}`}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 8 }}>
        <LocationIcon name={location.icon} size={14} style={{ color: 'var(--ink-soft)', alignSelf: 'center' }} />
        <span className="display" style={{ fontSize: 18, flex: 1 }}>{location.name}</span>
        <span className="num" style={{ fontSize: 15 }}>
          {plan.totalBefore} → {plan.totalAfter}
        </span>
        <span style={{ fontSize: 12, color: 'var(--ink-mute)' }}>({signed(delta)})</span>
      </div>

      {changed.length > 0 && (
        <div className="card" style={{ padding: 4 }}>
          {changed.map((i) => (
            <div key={i.productId} className="row-divider" style={line}>
              <span style={{ flex: 1, minWidth: 0, fontSize: 14 }}>
                {label(i.productId)}
                {sizeOf(i.productId) && (
                  <span style={{ color: 'var(--ink-mute)', fontSize: 12 }}> · {sizeOf(i.productId)}</span>
                )}
                {newIds.has(i.productId) && (
                  <span style={{ color: 'var(--accent)', fontSize: 12 }}> · new</span>
                )}
              </span>
              <span className="num" style={{ fontSize: 15, whiteSpace: 'nowrap' }}>{i.before} → {i.after}</span>
              <span style={{
                fontSize: 12, width: 40, textAlign: 'right',
                color: i.after > i.before ? 'var(--primary)' : 'var(--accent)',
              }}>
                {signed(i.after - i.before)}
              </span>
            </div>
          ))}
        </div>
      )}

      {same.length > 0 && (
        <button
          type="button" className="detail-toggle" style={{ marginTop: 10 }}
          onClick={() => setShowSame((v) => !v)} aria-expanded={showSame}
        >
          {showSame ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
          <span>{same.length} already right</span>
          <span style={{ color: 'var(--ink-mute)', fontWeight: 400 }}>no change</span>
        </button>
      )}
      {showSame && (
        <div style={{ fontSize: 13, color: 'var(--ink-soft)', padding: '8px 4px' }}>
          {same.map((i) => `${fullName(byId.get(i.productId))} (${i.after})`).join(' · ')}
        </div>
      )}

      {missed.length > 0 && (
        <div className="card" style={{ padding: '10px 12px', marginTop: 10, borderColor: 'var(--accent)' }}>
          <label style={{ display: 'flex', alignItems: 'flex-start', gap: 10, cursor: canToggleZero ? 'pointer' : 'default' }}>
            <input
              type="checkbox" checked={zero} disabled={!canToggleZero}
              onChange={(e) => onToggleZero(e.target.checked)}
              style={{ marginTop: 3, width: 18, height: 18, flexShrink: 0, accentColor: 'var(--primary)' }}
            />
            <span style={{ fontSize: 14 }}>
              Set the {missed.length} not counted to 0
              <span style={{ display: 'block', fontSize: 12, color: 'var(--ink-mute)', marginTop: 2 }}>
                {zero
                  ? 'The log has these here, but they were not in the count — treated as used up.'
                  : 'Left as the log has them.'}
              </span>
            </span>
          </label>
          <div style={{ fontSize: 13, color: 'var(--ink-soft)', marginTop: 8, marginLeft: 28 }}>
            {missed.map((p) => `${fullName(p)} (${stockAt(p, location.id)})`).join(' · ')}
          </div>
        </div>
      )}

      {changed.length === 0 && missed.length === 0 && (
        <div style={{ fontSize: 13, color: 'var(--ink-soft)', padding: '4px 2px' }}>
          Nothing to change here — the log already matches.
        </div>
      )}
    </section>
  );
}

export default function StockCount({
  open, onClose, products, locations, logs = [], thumbs = {},
  onApply, onAddProduct, onShowToast,
}) {
  const [step, setStep] = useState('pick');
  const [locationId, setLocationId] = useState(null);
  const [drafts, setDrafts] = useState({});
  const [search, setSearch] = useState('');
  const [showOthers, setShowOthers] = useState(false);
  // Locations where "set the uncounted to 0" has been switched off.
  const [keepUncounted, setKeepUncounted] = useState({});
  // A count loaded from a file, waiting at the review step.
  const [fileCount, setFileCount] = useState(null);
  const [applying, setApplying] = useState(false);
  const fileInput = useRef(null);
  // Product ids seen so far, so one added mid-count can be put straight into the tally.
  const knownIds = useRef(null);
  // Products that belong in the main list for this visit besides the ones
  // the log expects here: anything already counted when the tally was
  // opened, or added mid-count. Fixed for the visit on purpose — a row that
  // jumped to another section the moment it was tapped would take its
  // buttons out from under the thumb, right when a second bag needs adding.
  const [pinned, setPinned] = useState(() => new Set());

  useEffect(() => {
    if (!open) return undefined;
    let cancelled = false;
    setStep('pick');
    setLocationId(null);
    setSearch('');
    setShowOthers(false);
    setKeepUncounted({});
    setFileCount(null);
    setApplying(false);
    setPinned(new Set());
    kvGet(DRAFTS_KEY)
      .then((saved) => { if (!cancelled) setDrafts(saved && typeof saved === 'object' ? saved : {}); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [open]);

  const saveDrafts = (next) => {
    setDrafts(next);
    kvSet(DRAFTS_KEY, next).catch(() => {});
  };

  const sortedLocations = useMemo(
    () => [...locations].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)),
    [locations]
  );
  const location = locations.find((l) => l.id === locationId) || null;
  const counts = (locationId && drafts[locationId]?.counts) || {};

  const setCount = (productId, n) => {
    if (!locationId) return;
    const prev = drafts[locationId] || { counts: {}, startedAt: Date.now() };
    saveDrafts({
      ...drafts,
      [locationId]: { ...prev, counts: { ...prev.counts, [productId]: n }, updatedAt: Date.now() },
    });
  };
  const clearCount = (productId) => {
    if (!locationId || !drafts[locationId]) return;
    const nextCounts = { ...drafts[locationId].counts };
    delete nextCounts[productId];
    saveDrafts({ ...drafts, [locationId]: { ...drafts[locationId], counts: nextCounts, updatedAt: Date.now() } });
  };
  const discardDraft = (id) => {
    const next = { ...drafts };
    delete next[id];
    saveDrafts(next);
  };

  // A product added while counting goes straight into the tally, with
  // whatever stock was typed for this location in the product form.
  useEffect(() => {
    const ids = new Set(products.map((p) => p.id));
    if (open && step === 'tally' && locationId && knownIds.current) {
      const fresh = products.filter((p) => !knownIds.current.has(p.id));
      if (fresh.length) {
        const prev = drafts[locationId] || { counts: {}, startedAt: Date.now() };
        const add = {};
        fresh.forEach((p) => { add[p.id] = stockAt(p, locationId); });
        saveDrafts({
          ...drafts,
          [locationId]: { ...prev, counts: { ...prev.counts, ...add }, updatedAt: Date.now() },
        });
        setPinned((prevPinned) => new Set([...prevPinned, ...fresh.map((p) => p.id)]));
      }
    }
    knownIds.current = ids;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [products, open, step, locationId]);

  if (!open) return null;

  const lastCounted = (id) => {
    const times = logs.filter((l) => isCountLog(l) && l.countLocationId === id).map((l) => l.timestamp);
    return times.length ? Math.max(...times) : null;
  };

  // ---- count sheet out / count file in ------------------------------------

  const saveSheet = () => {
    try {
      const blob = new Blob([JSON.stringify(buildCountSheet(products, locations), null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'ledger-count-sheet.json';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      onShowToast?.('Count sheet saved');
    } catch {
      onShowToast?.('Could not save the count sheet');
    }
  };

  const loadFile = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      let data = null;
      try { data = JSON.parse(e.target.result); } catch { /* handled below */ }
      const parsed = parseCountFile(data, { products, locations });
      if (!parsed.ok) { onShowToast?.(parsed.error); return; }
      setFileCount(parsed);
      setKeepUncounted(Object.fromEntries(parsed.locations.filter((l) => !l.complete).map((l) => [l.locationId, true])));
      setStep('review');
    };
    reader.onerror = () => onShowToast?.('Could not read that file');
    reader.readAsText(file);
  };

  // ---- what the review step is looking at ---------------------------------

  // A file's new products are shown alongside the existing ones. Once applied
  // they ARE existing ones, so anything already present is not listed twice.
  const reviewProducts = fileCount
    ? [...products, ...fileCount.newProducts.filter((np) => !products.some((p) => p.id === np.id))]
    : products;
  const reviewSections = fileCount
    ? fileCount.locations
    : (locationId ? [{ locationId, counts, complete: true }] : []);
  const newIds = new Set(fileCount ? fileCount.newProducts.map((p) => p.id) : []);

  const apply = async () => {
    if (applying) return;
    const plans = reviewSections.map((sec) => planLocation({
      products: reviewProducts,
      locationId: sec.locationId,
      counts: sec.counts,
      zeroUncounted: !keepUncounted[sec.locationId],
    }));
    setApplying(true);
    let ok = true;
    try {
      ok = (await onApply({
        plans,
        newProducts: fileCount ? fileCount.newProducts : [],
        source: fileCount ? 'file' : 'manual',
      })) !== false;
    } catch {
      ok = false;
    }
    setApplying(false);
    // Not saved: the app has said so, and the tally stays put to try again.
    if (!ok) return;
    if (fileCount) {
      setFileCount(null);
    } else if (locationId) {
      discardDraft(locationId);
    }
    setKeepUncounted({});
    setLocationId(null);
    setSearch('');
    setStep('pick');
  };

  // ---- pick ---------------------------------------------------------------

  if (step === 'pick') {
    return (
      <Modal
        open={open} onClose={onClose} title="Count stock"
        footer={<button className="btn btn-ghost" onClick={onClose}>Done</button>}
      >
        <div style={{ display: 'grid', gap: 16 }}>
          <p style={{ margin: 0, fontSize: 13.5, color: 'var(--ink-soft)' }}>
            Pick the spot you're standing at and count what's actually there. Those
            numbers replace what the log thought it had. Nothing changes until you
            confirm the review.
          </p>

          <div style={{ display: 'grid', gap: 8 }}>
            {sortedLocations.map((loc) => {
              const draft = drafts[loc.id];
              const inProgress = draft ? Object.keys(draft.counts || {}).length : 0;
              const here = products.filter((p) => stockAt(p, loc.id) > 0).length;
              const last = lastCounted(loc.id);
              return (
                <button
                  key={loc.id} type="button" className="check-row"
                  style={{ padding: '12px 12px' }}
                  onClick={() => {
                    setLocationId(loc.id);
                    setSearch('');
                    setShowOthers(false);
                    setPinned(new Set(Object.keys(draft?.counts || {})));
                    setStep('tally');
                  }}
                >
                  <LocationIcon name={loc.icon} size={16} style={{ color: 'var(--ink-soft)', flexShrink: 0 }} />
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span style={{ display: 'block', fontSize: 15 }}>{loc.name}</span>
                    <span style={{ display: 'block', fontSize: 12, color: draft ? 'var(--accent)' : 'var(--ink-mute)', marginTop: 2 }}>
                      {draft
                        ? `Count in progress · ${inProgress} counted`
                        : (last ? `Last counted ${when(last)}` : 'Never counted')}
                    </span>
                  </span>
                  <span style={{ textAlign: 'right', flexShrink: 0 }}>
                    <span className="num" style={{ display: 'block', fontSize: 20, lineHeight: 1 }}>{unitsAt(products, loc.id)}</span>
                    <span style={{ display: 'block', fontSize: 11, color: 'var(--ink-mute)', marginTop: 2 }}>
                      {here} product{here !== 1 ? 's' : ''}
                    </span>
                  </span>
                  <ChevronRight size={16} style={{ color: 'var(--ink-mute)', flexShrink: 0 }} />
                </button>
              );
            })}
          </div>

          <hr className="hairline" />

          <div>
            <div className="eyebrow" style={{ marginBottom: 6 }}>Counting out loud instead</div>
            <p style={{ margin: '0 0 10px', fontSize: 13, color: 'var(--ink-soft)' }}>
              Save the count sheet (just your locations and products — no logs or
              photos), hand it over along with a count you've dictated, and load
              the count file that comes back. You review it here before anything
              is written.
            </p>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-ghost" style={{ flex: '1 1 auto' }} onClick={saveSheet}>
                <FileDown size={15} /> Save count sheet
              </button>
              <button type="button" className="btn btn-ghost" style={{ flex: '1 1 auto' }} onClick={() => fileInput.current?.click()}>
                <FileUp size={15} /> Load count file
              </button>
              <input
                ref={fileInput} type="file" accept="application/json,.json"
                aria-label="Count file" style={{ display: 'none' }}
                onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; loadFile(f); }}
              />
            </div>
          </div>
        </div>
      </Modal>
    );
  }

  // ---- review -------------------------------------------------------------

  if (step === 'review') {
    const sections = reviewSections
      .map((sec) => ({ ...sec, location: locations.find((l) => l.id === sec.locationId) }))
      .filter((sec) => sec.location);
    const unplaced = fileCount
      ? fileCount.newProducts.filter((p) => !fileCount.locations.some((l) => l.counts[p.id] > 0))
      : [];
    return (
      <Modal
        open={open} onClose={onClose} title="Review the count"
        footer={(
          <>
            <button
              className="btn btn-ghost"
              onClick={() => { if (fileCount) { setFileCount(null); setKeepUncounted({}); setStep('pick'); } else setStep('tally'); }}
            >
              <ChevronLeft size={15} /> {fileCount ? 'Cancel' : 'Back'}
            </button>
            <button className="btn btn-primary" onClick={apply} disabled={sections.length === 0 || applying}>
              <Check size={15} /> {applying ? 'Saving…' : 'Apply count'}
            </button>
          </>
        )}
      >
        <div style={{ display: 'grid', gap: 22 }}>
          {fileCount && (
            <p style={{ margin: 0, fontSize: 13.5, color: 'var(--ink-soft)' }}>
              From a count file{fileCount.note ? ` — ${fileCount.note}` : ''}. Check it
              against what you remember counting; nothing is written until you apply.
            </p>
          )}

          {fileCount && fileCount.warnings.length > 0 && (
            <div className="card" style={{ padding: '10px 12px', borderColor: 'var(--danger)' }} role="alert">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, color: 'var(--danger)' }}>
                <AlertTriangle size={15} /> {fileCount.warnings.length} line{fileCount.warnings.length !== 1 ? 's' : ''} left out
              </div>
              <ul style={{ margin: '8px 0 0', paddingLeft: 20, fontSize: 12.5, color: 'var(--ink-soft)' }}>
                {fileCount.warnings.map((w, i) => <li key={i}>{w}</li>)}
              </ul>
            </div>
          )}

          {fileCount && fileCount.newProducts.length > 0 && (
            <section aria-label="New products">
              <div className="eyebrow" style={{ marginBottom: 6 }}>
                {fileCount.newProducts.length} product{fileCount.newProducts.length !== 1 ? 's' : ''} to add
              </div>
              <div className="card" style={{ padding: 4 }}>
                {fileCount.newProducts.map((p) => (
                  <div key={p.id} className="row-divider" style={{ padding: '10px 12px', display: 'flex', alignItems: 'center', gap: 10 }}>
                    <ProductThumb product={p} size={22} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 14 }}>{productDisplayName(p)}</div>
                      <div style={{ fontSize: 12, color: 'var(--ink-mute)' }}>
                        {p.size} · {p.type}{p.packSize ? ` · packs of ${p.packSize}` : ''}
                        {p.catalogId ? ' · from the library' : ''}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              {unplaced.length > 0 && (
                <div style={{ fontSize: 12, color: 'var(--ink-mute)', marginTop: 6 }}>
                  {unplaced.length} of these {unplaced.length !== 1 ? 'have' : 'has'} no count anywhere and will be added with zero stock.
                </div>
              )}
            </section>
          )}

          {sections.map((sec) => (
            <ReviewSection
              key={sec.locationId}
              location={sec.location}
              products={reviewProducts}
              counts={sec.counts}
              zero={!keepUncounted[sec.locationId]}
              canToggleZero
              onToggleZero={(on) => setKeepUncounted((prev) => ({ ...prev, [sec.locationId]: !on }))}
              newIds={newIds}
            />
          ))}
        </div>
      </Modal>
    );
  }

  // ---- tally --------------------------------------------------------------

  if (!location) return null;

  const isHere = (p) => stockAt(p, location.id) > 0 || pinned.has(p.id);
  const query = search.trim();
  const expected = sortByName(products.filter((p) => isHere(p) && (!query || matches(p, query))));
  const others = sortByName(products.filter((p) => !isHere(p) && (!query || matches(p, query))));
  const countedIds = Object.keys(counts).filter((id) => isCount(counts[id]));
  const countedUnits = countedIds.reduce((s, id) => s + counts[id], 0);
  const stillToDo = uncountedHere(products, location.id, counts).length;
  const othersOpen = showOthers || !!query;

  const row = (p) => (
    <TallyRow
      key={p.id} product={p} thumbs={thumbs}
      was={stockAt(p, location.id)} count={counts[p.id]}
      onSet={(n) => setCount(p.id, n)} onClear={() => clearCount(p.id)}
    />
  );

  return (
    <Modal
      open={open} onClose={onClose} title={`Count · ${location.name}`}
      footer={(
        <>
          <button className="btn btn-ghost" onClick={() => { setLocationId(null); setStep('pick'); }}>
            <ChevronLeft size={15} /> Locations
          </button>
          <button className="btn btn-primary" onClick={() => setStep('review')}>
            Review <ChevronRight size={15} />
          </button>
        </>
      )}
    >
      <div style={{ display: 'grid', gap: 14 }}>
        <div style={{ fontSize: 13, color: 'var(--ink-soft)' }} role="status">
          {countedIds.length === 0
            ? 'Add each bag or box as you come to it — the same product as many times as you find it.'
            : `${countedIds.length} counted · ${countedUnits} item${countedUnits !== 1 ? 's' : ''} so far`
              + (stillToDo > 0 ? ` · ${stillToDo} the log expects here still uncounted` : '')}
        </div>

        <div style={{ position: 'relative' }}>
          <Search size={15} style={{ position: 'absolute', left: 12, top: 13, color: 'var(--ink-mute)' }} />
          <input
            className="input" type="search" placeholder="Find a product…"
            aria-label="Find a product"
            value={search} onChange={(e) => setSearch(e.target.value)}
            style={{ paddingLeft: 34 }}
          />
        </div>

        {expected.length > 0 && (
          <div>
            <div className="eyebrow" style={{ marginBottom: 6 }}>
              {query ? 'Here' : 'Expected here'} · {expected.length}
            </div>
            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
              {expected.map(row)}
            </div>
          </div>
        )}

        {others.length > 0 && (
          <div>
            <button
              type="button" className="detail-toggle"
              onClick={() => setShowOthers((v) => !v)} aria-expanded={othersOpen}
            >
              {othersOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
              <span>Found something else here?</span>
              <span style={{ color: 'var(--ink-mute)', fontWeight: 400 }}>
                {others.length} other product{others.length !== 1 ? 's' : ''}
              </span>
            </button>
            {othersOpen && (
              <div className="card" style={{ padding: 0, overflow: 'hidden', marginTop: 8 }}>
                {others.map(row)}
              </div>
            )}
          </div>
        )}

        {query && expected.length === 0 && others.length === 0 && (
          <div style={{ fontSize: 13, color: 'var(--ink-mute)', textAlign: 'center', padding: 8 }}>
            Nothing in Ledger matches "{query}".
          </div>
        )}

        <button type="button" className="btn btn-ghost" onClick={() => onAddProduct?.()} style={{ width: '100%' }}>
          <Plus size={15} /> Add a product that isn't in Ledger
        </button>

        {drafts[location.id] && countedIds.length > 0 && (
          <button
            type="button"
            onClick={() => { discardDraft(location.id); setPinned(new Set()); }}
            style={{
              background: 'none', border: 'none', padding: 0, cursor: 'pointer',
              font: 'inherit', fontSize: 12, color: 'var(--ink-mute)', justifySelf: 'start',
            }}
          >
            Start this count over
          </button>
        )}
      </div>
    </Modal>
  );
}
