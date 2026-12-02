import React, { useRef, useState, useEffect } from 'react';
import { Download, Upload, MapPin, AlertTriangle, GlassWater, CloudUpload, Check, Library } from 'lucide-react';
import { Modal, ConfirmDialog } from './Common';
import { exportAll, importAll, clearAll, kvSet, getAllProducts, saveProduct } from '../lib/storage';
import { formatDate, productDisplayName } from '../lib/helpers';
import { findCatalogModel, catalogIdFor, findCatalogById } from '../lib/catalog';
import CatalogPicker from './CatalogPicker';
import { DRINK_SIZES, normalizeDrinkPresets } from '../lib/intake';
import {
  getAutoBackupConfig, saveAutoBackupConfig,
  getAutoBackupLastError, runAutoBackup,
} from '../lib/autobackup';

export default function Settings({
  open, onClose, onOpenLocations, onDataChanged, onShowToast,
  lastBackupAt, lastBackupKind, onBackedUp, drinkPresets, onSaveDrinkPresets,
}) {
  const fileRef = useRef(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [confirmImport, setConfirmImport] = useState(null);

  // Editable copy of the per-bucket drink ounces, seeded from the live presets.
  const [sizeDraft, setSizeDraft] = useState(() => normalizeDrinkPresets(drinkPresets));
  useEffect(() => {
    if (open) setSizeDraft(normalizeDrinkPresets(drinkPresets));
  }, [open, drinkPresets]);

  // Auto-backup to the home server. Config (enabled + token) lives in kv on
  // this device only. The token never goes anywhere near the repo.
  const [autoCfg, setAutoCfg] = useState({ enabled: false, token: '' });
  const [autoErr, setAutoErr] = useState(null);
  const [autoBusy, setAutoBusy] = useState(false);
  useEffect(() => {
    if (!open) return;
    (async () => {
      setAutoCfg(await getAutoBackupConfig());
      setAutoErr(await getAutoBackupLastError());
    })();
  }, [open]);

  const saveAuto = async (next) => {
    setAutoCfg(next);
    try {
      await saveAutoBackupConfig(next);
    } catch {
      onShowToast?.('Could not save auto-backup settings');
    }
  };

  const backupNow = async () => {
    setAutoBusy(true);
    // Persist whatever's typed in the token field before trying it.
    try { await saveAutoBackupConfig(autoCfg); } catch { /* ignore */ }
    const res = await runAutoBackup({ force: true });
    setAutoBusy(false);
    if (res.ok) {
      setAutoErr(null);
      onBackedUp?.(res.at, 'auto');
      onShowToast?.('Backed up to server');
    } else if (res.skipped) {
      onShowToast?.('Turn it on and enter the token first');
    } else {
      setAutoErr(res.error);
      onShowToast?.(res.error?.message || 'Backup failed');
    }
  };

  const saveSizes = async () => {
    const next = normalizeDrinkPresets(sizeDraft);
    try {
      await kvSet('drinkSizePresets', next);
      onSaveDrinkPresets?.(next);
      onShowToast?.('Drink sizes saved');
    } catch {
      onShowToast?.('Could not save drink sizes');
    }
  };

  // Product-library migration: bring manually-entered products into line with
  // the built-in library. Linking adopts the library's brand, name and specs
  // (type/absorbency/backing/tabs) and stamps the catalogId; stock, cost,
  // colour/print, location, grouping, size and notes are kept as-is. Products
  // that already carry a catalogId are re-aligned if their name/specs drifted.
  const [migOpen, setMigOpen] = useState(false);
  const [migLoading, setMigLoading] = useState(false);
  const [migRows, setMigRows] = useState([]);
  const [migUnmatched, setMigUnmatched] = useState([]);
  const [migBusy, setMigBusy] = useState(false);
  const [manualTarget, setManualTarget] = useState(null);

  // A colour/print that just repeats the model name is redundant — it comes
  // from print-is-its-own-model entries (LittleForBig, Rearz, Tykables prints)
  // where the print IS the model. Dropping it stops the label reading
  // "Brand Name · Name". Real colour variants (e.g. ABDry · White) are kept.
  const cleanPrint = (model, print) => {
    const p = (print || '').trim();
    if (p && p.toLowerCase() === (model.name || '').trim().toLowerCase()) return '';
    return print || '';
  };

  // The library-owned fields to copy onto a product on link. print is tidied
  // (see cleanPrint); stock, cost, location, grouping, size and notes stay the
  // user's and are never touched here.
  const canonicalPatch = (brand, model, product) => {
    const print = cleanPrint(model, product.print);
    return {
      brand,
      name: model.name,
      type: model.type,
      absorbency: model.absorbency,
      backing: model.backing,
      tabs: model.tabs,
      print,
      catalogId: catalogIdFor(model, print),
    };
  };

  // A product needs aligning if applying the canonical patch would change any
  // library-owned field (brand/name/specs/print/catalogId).
  const needsAlign = (brand, model, p) => {
    const patch = canonicalPatch(brand, model, p);
    return (
      p.brand !== patch.brand ||
      p.name !== patch.name ||
      p.type !== patch.type ||
      p.absorbency !== patch.absorbency ||
      p.backing !== patch.backing ||
      p.tabs !== patch.tabs ||
      (p.print || '') !== (patch.print || '') ||
      (p.catalogId || null) !== (patch.catalogId || null)
    );
  };

  const scanProducts = async () => {
    const products = await getAllProducts();
    const rows = [];
    const unmatched = [];
    for (const p of products) {
      let hit = null;
      if (p.catalogId) {
        // Already linked — re-align only if it has drifted from the library.
        hit = findCatalogById(p.catalogId);
        if (hit && !needsAlign(hit.brand, hit.model, p)) continue;
      } else {
        // Not linked — try to match by brand + model name.
        hit = findCatalogModel(p.brand, p.name);
      }
      if (hit) {
        rows.push({
          id: p.id,
          product: p,
          label: productDisplayName(p),
          targetLabel: `${hit.brand} · ${hit.model.name}`,
          patch: canonicalPatch(hit.brand, hit.model, p),
          checked: true,
        });
      } else if (!p.catalogId) {
        unmatched.push({ id: p.id, product: p, label: productDisplayName(p) });
      }
    }
    return { rows, unmatched };
  };

  const openMigration = async () => {
    setMigRows([]);
    setMigUnmatched([]);
    setMigOpen(true);
    setMigLoading(true);
    try {
      const { rows, unmatched } = await scanProducts();
      setMigRows(rows);
      setMigUnmatched(unmatched);
    } catch {
      onShowToast?.('Could not scan products');
      setMigRows([]);
      setMigUnmatched([]);
    } finally {
      setMigLoading(false);
    }
  };

  const toggleMigRow = (id) =>
    setMigRows((rows) => rows.map((r) => (r.id === id ? { ...r, checked: !r.checked } : r)));

  const migSelectedCount = migRows.filter((r) => r.checked).length;

  const applyMigration = async () => {
    const chosen = migRows.filter((r) => r.checked);
    if (!chosen.length) return;
    setMigBusy(true);
    try {
      let n = 0;
      for (const r of chosen) {
        // Adopt library brand/name/specs + catalogId; keep everything else.
        await saveProduct({ ...r.product, ...r.patch });
        n++;
      }
      onShowToast?.(`Updated ${n} product${n === 1 ? '' : 's'} to match the library`);
      onDataChanged?.();
      setMigOpen(false);
    } catch {
      onShowToast?.('Could not update some products');
    } finally {
      setMigBusy(false);
    }
  };

  // Manually link an unmatched (custom-named) product to a library entry the
  // user picked. Adopts the picked entry's brand/name/specs + catalogId, and
  // its variant as the colour/print when one was chosen (else keeps the
  // product's own). Stock, cost, location, grouping, size and notes are kept.
  const applyManualLink = async (prefill) => {
    const p = manualTarget;
    setManualTarget(null);
    if (!p) return;
    try {
      let print = prefill.print || p.print || '';
      // Drop a print that just repeats the model name (see cleanPrint).
      if (print.trim().toLowerCase() === (prefill.name || '').trim().toLowerCase()) {
        print = '';
      }
      await saveProduct({
        ...p,
        brand: prefill.brand,
        name: prefill.name,
        type: prefill.type,
        absorbency: prefill.absorbency,
        backing: prefill.backing,
        tabs: prefill.tabs,
        print,
        catalogId: prefill.catalogId,
      });
      onShowToast?.('Linked to library');
      onDataChanged?.();
      const { rows, unmatched } = await scanProducts();
      setMigRows(rows);
      setMigUnmatched(unmatched);
    } catch {
      onShowToast?.('Could not link that product');
    }
  };

  const handleExport = async () => {
    try {
      const data = await exportAll();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const date = new Date().toISOString().slice(0, 10);
      a.href = url;
      a.download = `ledger-backup-${date}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      const now = Date.now();
      try { await kvSet('lastBackupAt', now); } catch {}
      try { await kvSet('lastBackupKind', 'manual'); } catch {}
      onBackedUp?.(now, 'manual');
      onShowToast?.('Backup downloaded');
    } catch (e) {
      onShowToast?.('Export failed');
    }
  };

  const handleImportFile = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target.result);
        if (data?.version !== 1) throw new Error('bad version');
        setConfirmImport(data);
      } catch {
        onShowToast?.('Could not read that file');
      }
    };
    reader.onerror = () => onShowToast?.('Could not read that file');
    reader.readAsText(file);
  };

  const doImport = async () => {
    try {
      await importAll(confirmImport);
      setConfirmImport(null);
      onShowToast?.('Restored from backup');
      onDataChanged?.();
      onClose();
    } catch (e) {
      onShowToast?.('Import failed');
      setConfirmImport(null);
    }
  };

  const doClear = async () => {
    try {
      await clearAll();
      setConfirmClear(false);
      onShowToast?.('All data cleared');
      onDataChanged?.();
      onClose();
    } catch {
      onShowToast?.('Could not clear data');
      setConfirmClear(false);
    }
  };

  return (
    <>
      <Modal open={open} onClose={onClose} title="Settings"
        footer={<button className="btn btn-ghost" onClick={onClose}>Done</button>}
      >
        <div style={{ display: 'grid', gap: 14 }}>
          <div style={{
            textAlign: 'center', fontSize: 12, color: 'var(--ink-mute)',
            padding: '2px 0 4px',
          }}>
            Ledger · build 2026-12-02.2
          </div>

          <button
            className="btn btn-ghost"
            style={{ justifyContent: 'flex-start', width: '100%', padding: 14 }}
            onClick={() => { onClose(); onOpenLocations(); }}
          >
            <MapPin size={16} />
            <span style={{ flex: 1, textAlign: 'left' }}>Manage locations</span>
          </button>

          <hr className="hairline" />

          <div className="eyebrow">Product library</div>
          <p style={{ fontSize: 13, color: 'var(--ink-soft)', margin: 0 }}>
            Bring the products you added by hand into line with the built-in library. Linked products adopt the library's brand, name and specs, so your whole inventory reads consistently — your stock, cost, colour, location, grouping and notes are kept. Custom-named items that don't match can be linked by hand.
          </p>
          <div>
            <button className="btn btn-ghost" onClick={openMigration}>
              <Library size={14} /> Match products to library
            </button>
          </div>

          <hr className="hairline" />

          <div className="eyebrow">Backup</div>
          <p style={{ fontSize: 13, color: 'var(--ink-soft)', margin: 0 }}>
            Export your data as a JSON file. Save it somewhere safe in case your phone dies or browser data gets cleared. Re-import to restore.
          </p>
          <div style={{ fontSize: 12, color: lastBackupAt ? 'var(--ink-mute)' : 'var(--accent)', fontStyle: 'italic' }}>
            {lastBackupAt
              ? `Last backed up ${formatDate(lastBackupAt, { year: true })}${lastBackupKind === 'auto' ? ' (auto)' : lastBackupKind === 'manual' ? ' (manual export)' : ''}.`
              : 'No backup yet on this device.'}
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button className="btn btn-ghost" onClick={handleExport}>
              <Download size={14} /> Export backup
            </button>
            <button className="btn btn-ghost" onClick={() => fileRef.current?.click()}>
              <Upload size={14} /> Restore from file
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              style={{ display: 'none' }}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleImportFile(f);
                e.target.value = '';
              }}
            />
          </div>

          <hr className="hairline" />

          <div className="eyebrow">Auto-backup to home server</div>
          <p style={{ fontSize: 13, color: 'var(--ink-soft)', margin: 0 }}>
            When turned on, the app quietly uploads a full backup to your server about once a day (and keeps a rolling set there). Your data still lives on this phone — this is just a safety net.
          </p>
          <button
            type="button"
            className={`check-row ${autoCfg.enabled ? 'active' : ''}`}
            onClick={() => saveAuto({ ...autoCfg, enabled: !autoCfg.enabled })}
          >
            <span style={{ flex: 1 }}>
              {autoCfg.enabled ? 'Auto-backup is on' : 'Auto-backup is off'}
            </span>
            {autoCfg.enabled && <Check size={14} />}
          </button>
          {autoCfg.enabled && (
            <>
              <div>
                <label className="label">Backup token</label>
                <input
                  className="input"
                  type="password"
                  autoComplete="off"
                  placeholder="Paste the token from your server setup"
                  value={autoCfg.token}
                  onChange={(e) => setAutoCfg((c) => ({ ...c, token: e.target.value }))}
                  onBlur={() => saveAuto(autoCfg)}
                />
                <div style={{ fontSize: 11, color: 'var(--ink-mute)', marginTop: 6, fontStyle: 'italic' }}>
                  Stored only on this device. The same token you set on the server.
                </div>
              </div>
              {autoErr?.message && (
                <div style={{ fontSize: 12, color: 'var(--danger)', fontStyle: 'italic' }}>
                  Last attempt failed: {autoErr.message}
                </div>
              )}
              <div>
                <button className="btn btn-ghost" onClick={backupNow} disabled={autoBusy}>
                  <CloudUpload size={14} /> {autoBusy ? 'Uploading…' : 'Back up to server now'}
                </button>
              </div>
            </>
          )}

          <hr className="hairline" />

          <div className="eyebrow">Drink sizes</div>
          <p style={{ fontSize: 13, color: 'var(--ink-soft)', margin: 0 }}>
            Ounces behind each size bucket, used to estimate daily intake. Set these to your usual cups and bottles. A logged drink's exact amount, when given, overrides these.
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
            {DRINK_SIZES.map((sz) => (
              <div key={sz.value}>
                <label className="label">{sz.label}</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <input
                    className="input"
                    type="number" inputMode="decimal" min="1" step="1"
                    value={sizeDraft[sz.value]}
                    onChange={(e) => setSizeDraft((d) => ({ ...d, [sz.value]: e.target.value }))}
                  />
                  <span style={{ fontSize: 12, color: 'var(--ink-mute)' }}>oz</span>
                </div>
              </div>
            ))}
          </div>
          <div>
            <button className="btn btn-ghost" onClick={saveSizes}>
              <GlassWater size={14} /> Save drink sizes
            </button>
          </div>

          <hr className="hairline" />

          <div className="eyebrow" style={{ color: 'var(--danger)' }}>Danger zone</div>
          <button className="btn btn-danger" onClick={() => setConfirmClear(true)}>
            <AlertTriangle size={14} /> Erase all data
          </button>
        </div>
      </Modal>

      <Modal
        open={migOpen}
        onClose={() => !migBusy && setMigOpen(false)}
        title="Match products to library"
        footer={
          <>
            <button className="btn btn-ghost" onClick={() => setMigOpen(false)} disabled={migBusy}>
              {(migRows.length || migUnmatched.length) && !migLoading ? 'Cancel' : 'Close'}
            </button>
            {migRows.length > 0 && !migLoading && (
              <button
                className="btn btn-primary"
                onClick={applyMigration}
                disabled={migBusy || migSelectedCount === 0}
              >
                <Check size={14} />
                {migBusy
                  ? 'Updating…'
                  : `Update ${migSelectedCount} product${migSelectedCount === 1 ? '' : 's'}`}
              </button>
            )}
          </>
        }
      >
        {migLoading ? (
          <div style={{ fontSize: 13, color: 'var(--ink-mute)', fontStyle: 'italic', padding: '8px 0' }}>
            Scanning your products…
          </div>
        ) : migRows.length === 0 && migUnmatched.length === 0 ? (
          <div style={{ fontSize: 13, color: 'var(--ink-soft)', padding: '8px 0' }}>
            Everything already matches the library. Products you add from the library, and any you've already linked, are in line.
          </div>
        ) : (
          <div style={{ display: 'grid', gap: 18 }}>
            {migRows.length > 0 && (
              <div style={{ display: 'grid', gap: 10 }}>
                <p style={{ fontSize: 13, color: 'var(--ink-soft)', margin: 0 }}>
                  These match a library entry. Confirm the ones to update — each adopts the library's name and specs, and any label that repeats the name twice (like a print shown as both name and colour) is tidied. Your stock, cost, location, grouping and notes stay as they are.
                </p>
                {migRows.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    className={`check-row ${r.checked ? 'active' : ''}`}
                    onClick={() => toggleMigRow(r.id)}
                    style={{ alignItems: 'flex-start', textAlign: 'left' }}
                  >
                    <span style={{ flex: 1, display: 'grid', gap: 2 }}>
                      <span style={{ fontSize: 14 }}>{r.label}</span>
                      <span style={{ fontSize: 12, color: 'var(--ink-mute)' }}>
                        → {r.targetLabel}
                      </span>
                    </span>
                    {r.checked && <Check size={14} style={{ marginTop: 2, flexShrink: 0 }} />}
                  </button>
                ))}
              </div>
            )}

            {migUnmatched.length > 0 && (
              <div style={{ display: 'grid', gap: 10 }}>
                <div className="eyebrow">Didn't match automatically</div>
                <p style={{ fontSize: 13, color: 'var(--ink-soft)', margin: 0 }}>
                  These couldn't be matched by name. Tap Choose to link one to a library entry by hand — it'll be renamed to match. If a product isn't in the library at all, leave it and it'll stay exactly as you have it.
                </p>
                {migUnmatched.map((u) => (
                  <div
                    key={u.id}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 10,
                      padding: '4px 0',
                    }}
                  >
                    <span style={{ flex: 1, fontSize: 14 }}>{u.label}</span>
                    <button
                      className="btn btn-ghost"
                      onClick={() => setManualTarget(u.product)}
                      disabled={migBusy}
                      style={{ flexShrink: 0 }}
                    >
                      <Library size={13} /> Choose…
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Modal>

      <CatalogPicker
        open={!!manualTarget}
        onClose={() => setManualTarget(null)}
        onPick={applyManualLink}
      />

      <ConfirmDialog
        open={confirmClear}
        title="Erase all data?"
        body="This deletes every product, location, log, and photo. The action can't be undone unless you have a backup file."
        confirmLabel="Erase everything"
        onCancel={() => setConfirmClear(false)}
        onConfirm={doClear}
      />

      <ConfirmDialog
        open={!!confirmImport}
        title="Restore from backup?"
        body="This replaces all your current data with the contents of the backup file."
        confirmLabel="Restore"
        danger={false}
        onCancel={() => setConfirmImport(null)}
        onConfirm={doImport}
      />
    </>
  );
}
