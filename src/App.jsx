import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Plus, Settings as SettingsIcon, LayoutDashboard,
  Package, ClipboardList, BarChart3, Repeat,
  ShieldAlert, X,
} from 'lucide-react';

import { Toast, ConfirmDialog } from './components/Common';
import Dashboard from './components/Dashboard';
import Inventory from './components/Inventory';
import History from './components/History';
import Insights from './components/Insights';
import ProductForm from './components/ProductForm';
import LogForm from './components/LogForm';
import WearForm from './components/WearForm';
import EditWearForm from './components/EditWearForm';
import TakeOffForm from './components/TakeOffForm';
import MoveForm from './components/MoveForm';
import RestockForm from './components/RestockForm';
import LocationManager from './components/LocationManager';
import Settings from './components/Settings';
import PhotoViewer from './components/PhotoViewer';
import WettingForm from './components/WettingForm';
import NoteForm from './components/NoteForm';
import DrinkForm from './components/DrinkForm';
import ToiletForm from './components/ToiletForm';
import StockCount from './components/StockCount';
import { DEFAULT_DRINK_PRESETS, normalizeDrinkPresets } from './lib/intake';
import { CHANGE_OUT_WINDOW_MS } from './lib/session';
import { runAutoBackup } from './lib/autobackup';
import { getWettings, wetnessLabel, toiletWhatLabel } from './lib/wetting';
import { blankEvent, sortEvents } from './lib/catchup';
import { applyCount } from './lib/stockcount';

import {
  getAllProducts, getAllLocations, getAllLogs, getAllThumbs,
  saveProduct, removeProduct, saveLocation, removeLocation,
  saveLog, removeLog, saveProductsAndLogs, kvGet, kvSet,
} from './lib/storage';
import { uid, stockAt, isWornNow, formatDuration } from './lib/helpers';

export default function App() {
  // Core data
  const [products, setProducts] = useState([]);
  const [locations, setLocations] = useState([]);
  const [logs, setLogs] = useState([]);
  const [thumbs, setThumbs] = useState({});
  const [loading, setLoading] = useState(true);

  // Backup reminder
  const [lastBackupAt, setLastBackupAt] = useState(null);
  const [lastBackupKind, setLastBackupKind] = useState(null);
  const [drinkPresets, setDrinkPresets] = useState(DEFAULT_DRINK_PRESETS);
  const [backupDismissed, setBackupDismissed] = useState(false);

  // UI state
  const [tab, setTab] = useState('home');
  const [toastMsg, setToastMsg] = useState('');

  // Modals
  const [productFormOpen, setProductFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);

  const [logFormOpen, setLogFormOpen] = useState(false);
  const [editingLog, setEditingLog] = useState(null);
  const [defaultLogProduct, setDefaultLogProduct] = useState(null);

  // Wear-session modals
  const [wearFormOpen, setWearFormOpen] = useState(false);
  const [wearDefaultProduct, setWearDefaultProduct] = useState(null);
  // Put-on time to pre-fill: a change-out hands over the time the old one
  // came off, so a change made hours ago only needs that time entered once.
  const [wearDefaultTime, setWearDefaultTime] = useState(null);
  // When the user picks "take off and change into another," this holds the
  // take-off's id so the next put-on can be marked as a direct change-out.
  const [pendingChangeFromId, setPendingChangeFromId] = useState(null);
  const [takeOffEntry, setTakeOffEntry] = useState(null);
  const [takeOffThen, setTakeOffThen] = useState('none');

  // Wetting tracking modal — holds the wear-session log being edited, and
  // (when opened via "Add detail" on a one-tap entry) the event to open on.
  const [wettingEntry, setWettingEntry] = useState(null);
  const [wettingEditId, setWettingEditId] = useState(null);

  // When the "Picking back up" notice was last dismissed (kv: gapAckAt).
  const [gapAckAt, setGapAckAt] = useState(null);
  const [editWearEntry, setEditWearEntry] = useState(null);

  // Note log modal
  const [noteFormOpen, setNoteFormOpen] = useState(false);
  const [editingNote, setEditingNote] = useState(null);
  const [noteContext, setNoteContext] = useState(null);

  const [drinkFormOpen, setDrinkFormOpen] = useState(false);
  const [editingDrink, setEditingDrink] = useState(null);

  const [toiletFormOpen, setToiletFormOpen] = useState(false);
  const [editingToilet, setEditingToilet] = useState(null);

  const [moveFormOpen, setMoveFormOpen] = useState(false);
  const [moveProductId, setMoveProductId] = useState(null);

  const [restockProduct, setRestockProduct] = useState(null);
  const [countOpen, setCountOpen] = useState(false);
  const [locationsOpen, setLocationsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [photoViewerProductId, setPhotoViewerProductId] = useState(null);

  const [confirmDeleteProduct, setConfirmDeleteProduct] = useState(null);
  const [confirmDeleteLog, setConfirmDeleteLog] = useState(null);

  // Initial load
  const loadAll = async () => {
    setLoading(true);
    try {
      const [p, l, lg, th] = await Promise.all([
        getAllProducts(),
        getAllLocations(),
        getAllLogs(),
        getAllThumbs(),
      ]);
      setProducts(p || []);
      setLocations(l || []);
      setLogs(lg || []);
      setThumbs(th || {});
      try { setLastBackupAt(await kvGet('lastBackupAt')); } catch { /* ignore */ }
      try { setLastBackupKind(await kvGet('lastBackupKind')); } catch { /* ignore */ }
      try { setDrinkPresets(normalizeDrinkPresets(await kvGet('drinkSizePresets'))); } catch { /* ignore */ }
      try { setGapAckAt(await kvGet('gapAckAt')); } catch { /* ignore */ }
    } catch (e) {
      console.error('Load failed', e);
    }
    setLoading(false);
  };

  useEffect(() => { loadAll(); }, []);

  // Auto-backup: try once shortly after load (so it never competes with
  // first paint), then hourly while the app stays open. runAutoBackup
  // itself decides whether it's enabled, configured, due, and online —
  // if not it's a cheap no-op. A success refreshes lastBackupAt, which
  // also keeps the 14-day backup nag quiet.
  useEffect(() => {
    let cancelled = false;
    const tick = async () => {
      const res = await runAutoBackup();
      if (!cancelled && res?.ok && res.at) { setLastBackupAt(res.at); setLastBackupKind('auto'); }
    };
    const first = setTimeout(tick, 8000);
    const iv = setInterval(tick, 60 * 60 * 1000);
    return () => { cancelled = true; clearTimeout(first); clearInterval(iv); };
  }, []);

  // Derived: estimate days remaining based on last 14d usage
  const daysRemainingMap = useMemo(() => {
    const map = {};
    const cutoff = Date.now() - 14 * 24 * 3600 * 1000;
    const usageLogs = logs.filter((l) => l.type !== 'move');
    products.forEach((p) => {
      const productLogs = usageLogs.filter((l) => l.productId === p.id && l.timestamp >= cutoff);
      const total = Object.values(p.stock || {}).reduce((s, n) => s + (Number(n) || 0), 0);
      if (productLogs.length === 0) {
        map[p.id] = null;
      } else {
        const span = Math.max(1, Math.ceil((Date.now() - cutoff) / (24 * 3600 * 1000)));
        const perDay = productLogs.length / span;
        map[p.id] = perDay > 0 ? Math.floor(total / perDay) : Infinity;
      }
    });
    return map;
  }, [products, logs]);

  // The diaper currently being worn (if any) — derived from logs so it
  // survives reloads. At most one active session at a time.
  const activeWear = useMemo(() => logs.find(isWornNow) || null, [logs]);

  // === One-tap logging & catch-up ===
  //
  // These write without a form, so two can land back to back (two wettings
  // tapped in quick succession). `logsRef` always holds the newest logs —
  // refreshed on every render and updated in place by each write — so the
  // second tap builds on the first instead of on a stale copy.
  const logsRef = useRef(logs);
  logsRef.current = logs;

  const saveFailed = (e) => {
    console.error('Save failed', e);
    setToastMsg("Couldn't save that — try again");
  };

  // Change one log in place (state + storage). Returns the updated log, or
  // null if it no longer exists.
  const patchLog = (logId, change) => {
    const target = logsRef.current.find((l) => l.id === logId);
    if (!target) return null;
    const updated = change(target);
    logsRef.current = logsRef.current.map((l) => (l.id === logId ? updated : l));
    setLogs((prev) => prev.map((l) => (l.id === logId ? updated : l)));
    saveLog(updated).catch(saveFailed);
    return updated;
  };

  const addLog = (entry) => {
    logsRef.current = [...logsRef.current, entry];
    setLogs((prev) => [...prev, entry]);
    saveLog(entry).catch(saveFailed);
  };

  const dropLog = (id) => {
    logsRef.current = logsRef.current.filter((l) => l.id !== id);
    setLogs((prev) => prev.filter((l) => l.id !== id));
    removeLog(id).catch(saveFailed);
  };

  // Each one-tap handler returns a descriptor of what it wrote, which the
  // Today screen uses for its "Add detail · Undo" strip.

  // A wetting on the diaper that's on, stamped now. Amount is the only thing
  // a wetting has to have; everything else can be added afterwards.
  const handleQuickWet = (amount) => {
    if (!activeWear) return null;
    const now = Date.now();
    const event = { id: uid(), loggedAt: now, ...blankEvent('wet', now, { amount }) };
    const updated = patchLog(activeWear.id, (l) => ({
      ...l, wettings: sortEvents([...getWettings(l), event]),
    }));
    if (!updated) return null;
    setToastMsg('Wetting logged');
    return {
      scope: 'wear', logId: updated.id, eventId: event.id,
      label: `${wetnessLabel(amount)} wetting`, at: now,
    };
  };

  // A toilet use, stamped now. With a diaper on it's filed on that wear (it
  // came off and went back on); otherwise it's a free-standing "no diaper"
  // entry — the same split the two full forms make.
  const handleQuickToilet = (what, onWear) => {
    const now = Date.now();
    const label = `Toilet · ${(toiletWhatLabel(what) || '').toLowerCase()}`;
    if (onWear && activeWear) {
      const event = { id: uid(), loggedAt: now, ...blankEvent('toilet', now, { toiletWhat: what }) };
      const updated = patchLog(activeWear.id, (l) => ({
        ...l, wettings: sortEvents([...getWettings(l), event]),
      }));
      if (!updated) return null;
      setToastMsg('Toilet use logged');
      return { scope: 'wear', logId: updated.id, eventId: event.id, label, at: now };
    }
    const entry = {
      id: uid(), type: 'toilet', timestamp: now, what,
      context: null, note: null, createdAt: now, updatedAt: now,
    };
    addLog(entry);
    setToastMsg('Toilet use logged');
    return { scope: 'log', kind: 'toilet', logId: entry.id, label, at: now };
  };

  // Repeat a drink that's been logged before, stamped now.
  const handleQuickDrink = (choice) => {
    if (!choice) return null;
    const now = Date.now();
    const entry = {
      id: uid(), type: 'drink', timestamp: now,
      kind: choice.kind, size: choice.size, oz: choice.oz ?? null,
      note: null, createdAt: now, updatedAt: now,
    };
    addLog(entry);
    setToastMsg('Drink logged');
    return { scope: 'log', kind: 'drink', logId: entry.id, label: choice.label, at: now };
  };

  const handleUndoQuick = (q) => {
    if (!q) return;
    if (q.scope === 'wear') {
      patchLog(q.logId, (l) => ({
        ...l, wettings: getWettings(l).filter((w) => w.id !== q.eventId),
      }));
    } else {
      dropLog(q.logId);
    }
    setToastMsg('Removed');
  };

  // Open the matching full form on the entry that was just made.
  const handleEditQuick = (q) => {
    if (!q) return;
    const target = logsRef.current.find((l) => l.id === q.logId);
    if (!target) return;
    if (q.scope === 'wear') {
      setWettingEditId(q.eventId);
      setWettingEntry(target);
    } else if (q.kind === 'drink') {
      setEditingDrink(target);
      setDrinkFormOpen(true);
    } else if (q.kind === 'toilet') {
      setEditingToilet(target);
      setToiletFormOpen(true);
    }
  };

  // "Nothing new" / "Nothing — still dry": a check-in on the diaper that's
  // on, recording that there was nothing to log as of now.
  const handleDryCheck = (entry) => {
    const done = patchLog(entry.id, (l) => ({
      ...l, checks: [...(Array.isArray(l.checks) ? l.checks : []), Date.now()],
    }));
    if (done) setToastMsg(getWettings(done).length > 0 ? 'Noted — nothing new' : 'Noted — still dry');
  };

  // "Yes, still on": stop asking about this wear for a while.
  const handleStillOn = (entry) => {
    const done = patchLog(entry.id, (l) => ({ ...l, confirmedOnAt: Date.now() }));
    if (done) setToastMsg('Still on — noted');
  };

  // Close a wear whose take-off was never logged and can't be recalled.
  // takenOffAt = putOnAt makes it a zero-length wear, so it stops counting as
  // "on now" without inventing a duration; offUnknown says why.
  const handleCloseUnknown = (entry) => {
    const done = patchLog(entry.id, (l) => ({
      ...l, takenOffAt: l.putOnAt, offUnknown: true, offLoggedAt: Date.now(),
    }));
    if (done) setToastMsg('Closed out');
  };

  const handleAckGap = async () => {
    const now = Date.now();
    setGapAckAt(now);
    try { await kvSet('gapAckAt', now); } catch { /* ignore */ }
  };

  const openWettingLog = (entry) => {
    setWettingEditId(null);
    setWettingEntry(entry);
  };

  // === Wear-session handlers ===
  const handlePutOn = async (entry) => {
    // Auto-link: if there's a recent take-off within the change-out window
    // (and this put-on doesn't already carry a link from an explicit "change into"
    // flow), record it as a direct change-out on both sides.
    let toSave = entry;
    if (pendingChangeFromId) {
      toSave = { ...toSave, changedFromId: pendingChangeFromId };
      const src = logs.find((l) => l.id === pendingChangeFromId);
      if (src) {
        const linked = { ...src, changedToId: toSave.id };
        await saveLog(linked);
        setLogs((prev) => prev.map((l) => l.id === linked.id ? linked : l));
      }
    } else if (!toSave.changedFromId) {
      const recentTakeOff = [...logs]
        .filter((l) => l.type !== 'move' && l.type !== 'note' && l.takenOffAt && !l.changedToId)
        .sort((a, b) => (b.takenOffAt || 0) - (a.takenOffAt || 0))[0];
      // Only a put-on at or shortly AFTER that take-off is a change-out. A
      // put-on back-dated to before it (filling in an earlier, missed wear)
      // is a separate wear and must not be linked.
      const sinceOff = recentTakeOff ? toSave.putOnAt - recentTakeOff.takenOffAt : null;
      if (recentTakeOff && sinceOff >= -2 * 60 * 1000 && sinceOff <= CHANGE_OUT_WINDOW_MS) {
        toSave = { ...toSave, changedFromId: recentTakeOff.id };
        const linked = { ...recentTakeOff, changedToId: toSave.id };
        await saveLog(linked);
        setLogs((prev) => prev.map((l) => l.id === linked.id ? linked : l));
      }
    }
    await saveLog(toSave);
    setLogs((prev) => [...prev, toSave]);
    // Decrement stock at the source location
    const product = products.find((p) => p.id === toSave.productId);
    if (product && toSave.locationId) {
      const currentAt = stockAt(product, toSave.locationId);
      const updated = {
        ...product,
        stock: { ...product.stock, [toSave.locationId]: Math.max(0, currentAt - 1) },
      };
      await saveProduct(updated);
      setProducts((prev) => prev.map((p) => p.id === updated.id ? updated : p));
    }
    setWearFormOpen(false);
    setWearDefaultProduct(null);
    setWearDefaultTime(null);
    setPendingChangeFromId(null);
    setToastMsg(toSave.changedFromId ? 'Changed' : 'Put on');
  };

  const handleTakeOff = async (updatedEntry, thenReplace) => {
    await saveLog(updatedEntry);
    setLogs((prev) => prev.map((l) => l.id === updatedEntry.id ? updatedEntry : l));
    setTakeOffEntry(null);
    setToastMsg('Taken off');
    if (thenReplace) {
      // Default the new one to the same product for a quick change-out;
      // remember this take-off so the next put-on links back to it.
      setWearDefaultProduct(updatedEntry.productId);
      setWearDefaultTime(updatedEntry.takenOffAt);
      setPendingChangeFromId(updatedEntry.id);
      setWearFormOpen(true);
    }
  };

  // Undo a put-on done by mistake: remove the open session and refund stock
  const handleCancelWear = async (entry) => {
    // If this put-on was linked to a take-off as a change-out, unlink it.
    if (entry.changedFromId) {
      const src = logs.find((l) => l.id === entry.changedFromId);
      if (src && src.changedToId === entry.id) {
        const unlinked = { ...src, changedToId: null };
        await saveLog(unlinked);
        setLogs((prev) => prev.map((l) => l.id === unlinked.id ? unlinked : l));
      }
    }
    await removeLog(entry.id);
    setLogs((prev) => prev.filter((l) => l.id !== entry.id));
    const product = products.find((p) => p.id === entry.productId);
    if (product && entry.locationId) {
      const currentAt = stockAt(product, entry.locationId);
      const updated = {
        ...product,
        stock: { ...product.stock, [entry.locationId]: currentAt + 1 },
      };
      await saveProduct(updated);
      setProducts((prev) => prev.map((p) => p.id === updated.id ? updated : p));
    }
    setToastMsg('Put back');
  };

  const openWearForm = (productId) => {
    if (activeWear) {
      // Already wearing one — deal with it first via change-out
      setToastMsg('Take off the current one first');
      openTakeOff(activeWear, 'replace');
      return;
    }
    setWearDefaultProduct(productId || null);
    setWearDefaultTime(null);
    setWearFormOpen(true);
  };

  const openTakeOff = (entry, then = 'none') => {
    setTakeOffEntry(entry);
    setTakeOffThen(then);
  };

  // Save/persist the wettings array for a wear-session log. Works for the
  // diaper on now or any previously worn one. Called live as the user
  // adds/edits/removes entries in the WettingForm.
  const handleSaveWettings = (logId, wettings) => {
    patchLog(logId, (l) => ({ ...l, wettings }));
  };

  // Save edits to the diaper that's on right now (put-on time, period,
  // booster, context, notes). No stock movement — product/location aren't
  // editable here, so nothing to reconcile.
  const handleSaveEditWear = async (updatedEntry) => {
    await saveLog(updatedEntry);
    setLogs((prev) => prev.map((l) => (l.id === updatedEntry.id ? updatedEntry : l)));
    setEditWearEntry(null);
    setToastMsg('Updated');
  };

  // === Save handlers ===
  const handleSaveProduct = async (product) => {
    const exists = products.find((p) => p.id === product.id);
    await saveProduct(product);
    setProducts(exists
      ? products.map((p) => p.id === product.id ? product : p)
      : [...products, product]
    );
    // Refresh thumbs map (in case photo was added/changed/removed)
    const th = await getAllThumbs();
    setThumbs(th);
    setProductFormOpen(false);
    setEditingProduct(null);
    setToastMsg(exists ? 'Product updated' : 'Product added');
  };

  const handleDeleteProduct = async (product) => {
    await removeProduct(product.id);
    setProducts(products.filter((p) => p.id !== product.id));
    const newThumbs = { ...thumbs };
    delete newThumbs[product.id];
    setThumbs(newThumbs);
    setConfirmDeleteProduct(null);
    setToastMsg('Product deleted');
  };

  const handleSaveLocation = async (location) => {
    const exists = locations.find((l) => l.id === location.id);
    await saveLocation(location);
    setLocations(exists
      ? locations.map((l) => l.id === location.id ? location : l)
      : [...locations, location]
    );
    setToastMsg(exists ? 'Location updated' : 'Location added');
  };

  const handleDeleteLocation = async (location) => {
    await removeLocation(location.id);
    setLocations(locations.filter((l) => l.id !== location.id));
    setToastMsg('Location deleted');
  };

  const handleReorderLocations = async (reordered) => {
    setLocations(reordered);
    await Promise.all(reordered.map((l) => saveLocation(l)));
  };

  const handleSaveLog = async (entry, decrementInventory) => {
    const exists = logs.find((l) => l.id === entry.id);
    await saveLog(entry);
    setLogs(exists
      ? logs.map((l) => l.id === entry.id ? entry : l)
      : [...logs, entry]
    );

    if (decrementInventory && entry.locationId) {
      const product = products.find((p) => p.id === entry.productId);
      if (product) {
        const currentAt = stockAt(product, entry.locationId);
        const updated = {
          ...product,
          stock: {
            ...product.stock,
            [entry.locationId]: Math.max(0, currentAt - 1),
          },
        };
        await saveProduct(updated);
        setProducts(products.map((p) => p.id === updated.id ? updated : p));
      }
    }

    setLogFormOpen(false);
    setEditingLog(null);
    setDefaultLogProduct(null);
    setToastMsg(exists ? 'Entry updated' : 'Logged');
  };

  const handleDeleteLog = async (entry) => {
    await removeLog(entry.id);
    setLogs(logs.filter((l) => l.id !== entry.id));
    setConfirmDeleteLog(null);
    setToastMsg('Entry deleted');
  };

  // Move stock between locations
  const handleSaveMove = async (move) => {
    const product = products.find((p) => p.id === move.productId);
    if (!product) return;
    const fromStock = stockAt(product, move.fromLocationId);
    const toStock = stockAt(product, move.toLocationId);

    const updated = {
      ...product,
      stock: {
        ...product.stock,
        [move.fromLocationId]: Math.max(0, fromStock - move.quantity),
        [move.toLocationId]: toStock + move.quantity,
      },
    };
    await saveProduct(updated);
    setProducts(products.map((p) => p.id === updated.id ? updated : p));

    // Log the move so it appears in history
    await saveLog(move);
    setLogs([...logs, move]);

    setMoveFormOpen(false);
    setMoveProductId(null);
    setToastMsg('Stock moved');
  };

  const handleRestockSave = async (updated) => {
    await saveProduct(updated);
    setProducts(products.map((p) => p.id === updated.id ? updated : p));
    setRestockProduct(null);
    setToastMsg('Stock updated');
  };

  const openMoveForm = (productId) => {
    setMoveProductId(productId || null);
    setMoveFormOpen(true);
  };

  // Apply a stock count: the counted numbers go over the log's, any product
  // the count introduced is added, and one count record per location is
  // filed in history. A count resets the baseline — it deliberately makes no
  // claim about where the difference went, so nothing is logged as a use.
  // Written in one transaction, so a count is applied whole or not at all.
  // Returns whether it was saved; the count screen keeps the tally if not.
  const handleApplyCount = async ({ plans, newProducts, source }) => {
    const out = applyCount({ products, plans, newProducts, source });
    try {
      await saveProductsAndLogs(out.changed, out.logs);
    } catch (e) {
      saveFailed(e);
      return false;
    }
    setProducts(out.products);
    logsRef.current = [...logsRef.current, ...out.logs];
    setLogs((prev) => [...prev, ...out.logs]);
    const n = out.logs.length;
    setToastMsg(n === 0 ? 'Nothing to change' : (n === 1 ? 'Stock updated' : `Stock updated at ${n} locations`));
    return true;
  };

  // Note logs (type: 'note') — free-standing or attached to the diaper on now.
  const handleSaveNote = async (note) => {
    const exists = logs.find((l) => l.id === note.id);
    await saveLog(note);
    setLogs(exists ? logs.map((l) => (l.id === note.id ? note : l)) : [...logs, note]);
    setNoteFormOpen(false);
    setEditingNote(null);
    setNoteContext(null);
    setToastMsg(exists ? 'Note updated' : 'Note added');
  };

  const openNoteForm = (context) => {
    setEditingNote(null);
    setNoteContext(context || null);
    setNoteFormOpen(true);
  };

  // Drink logs (type: 'drink') — free-standing fluid intake.
  const handleSaveDrink = async (drink) => {
    const exists = logs.find((l) => l.id === drink.id);
    await saveLog(drink);
    setLogs(exists ? logs.map((l) => (l.id === drink.id ? drink : l)) : [...logs, drink]);
    setDrinkFormOpen(false);
    setEditingDrink(null);
    setToastMsg(exists ? 'Drink updated' : 'Drink logged');
  };

  const openDrinkForm = () => {
    setEditingDrink(null);
    setDrinkFormOpen(true);
  };

  // Toilet logs (type: 'toilet') — a toilet use logged with no diaper on.
  const handleSaveToilet = async (entry) => {
    const exists = logs.find((l) => l.id === entry.id);
    await saveLog(entry);
    setLogs(exists ? logs.map((l) => (l.id === entry.id ? entry : l)) : [...logs, entry]);
    setToiletFormOpen(false);
    setEditingToilet(null);
    setToastMsg(exists ? 'Toilet use updated' : 'Toilet use logged');
  };

  const openToiletForm = () => {
    setEditingToilet(null);
    setToiletFormOpen(true);
  };

  const tabs = [
    { v: 'home', label: 'Today', icon: LayoutDashboard },
    { v: 'inventory', label: 'Inventory', icon: Package },
    { v: 'history', label: 'History', icon: ClipboardList },
    { v: 'insights', label: 'Insights', icon: BarChart3 },
  ];

  if (loading) {
    return (
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        minHeight: '100vh',
      }}>
        <div className="display-italic" style={{ fontSize: 24, color: 'var(--ink-mute)' }}>
          loading…
        </div>
      </div>
    );
  }

  const showFab = locations.length > 0 && products.length > 0;

  // Nudge a backup if there's data to lose and it's been >14 days (or never).
  const BACKUP_AGE_MS = 14 * 24 * 3600 * 1000;
  const needsBackup =
    logs.length > 0 &&
    !backupDismissed &&
    (lastBackupAt == null || Date.now() - lastBackupAt > BACKUP_AGE_MS);

  return (
    <div>
      <header className="app-header">
        <div style={{
          maxWidth: 760, margin: '0 auto',
          display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap',
        }}>
          <div style={{ flex: 1 }}>
            <span className="display-italic" style={{ fontSize: 26, letterSpacing: '-0.02em' }}>
              Diaper
            </span>
            <span className="eyebrow" style={{ marginLeft: 10, fontSize: 9.5 }}>
              usage and inventory tracking
            </span>
          </div>
          <nav className="top-tabs">
            {tabs.map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.v}
                  className={`top-tab ${tab === t.v ? 'active' : ''}`}
                  onClick={() => setTab(t.v)}
                >
                  <Icon size={14} /> {t.label}
                </button>
              );
            })}
          </nav>
          <button
            className="btn-icon"
            onClick={() => setSettingsOpen(true)}
            aria-label="Settings"
            style={{ marginLeft: 4 }}
          >
            <SettingsIcon size={18} />
          </button>
        </div>
      </header>

      <main className="with-bottom-nav" style={{
        maxWidth: 760, margin: '0 auto',
        paddingTop: 24, paddingLeft: 20, paddingRight: 20,
      }}>
        {needsBackup && (
          <div className="card" style={{
            padding: '12px 14px', marginBottom: 20,
            display: 'flex', alignItems: 'center', gap: 12,
            borderColor: 'var(--accent)',
          }}>
            <ShieldAlert size={18} style={{ color: 'var(--accent)', flexShrink: 0 }} />
            <div style={{ flex: 1, minWidth: 0, fontSize: 13 }}>
              <div style={{ fontWeight: 600 }}>Time to back up</div>
              <div style={{ color: 'var(--ink-soft)' }}>
                {lastBackupAt
                  ? `Last backup was ${formatDuration(Date.now() - lastBackupAt)} ago. `
                  : 'Your data lives only on this device. '}
                Export a copy so you don't lose it.
              </div>
            </div>
            <button
              className="btn btn-primary"
              style={{ flexShrink: 0 }}
              onClick={() => setSettingsOpen(true)}
            >
              Back up
            </button>
            <button
              className="btn-icon"
              aria-label="Dismiss backup reminder"
              style={{ flexShrink: 0 }}
              onClick={() => setBackupDismissed(true)}
            >
              <X size={16} />
            </button>
          </div>
        )}
        {tab === 'home' && (
          <Dashboard
            products={products} logs={logs} locations={locations} thumbs={thumbs}
            activeWear={activeWear}
            drinkPresets={drinkPresets}
            gapAckAt={gapAckAt}
            onAddProduct={() => { setEditingProduct(null); setProductFormOpen(true); }}
            onAddLocation={() => setLocationsOpen(true)}
            onPutOn={openWearForm}
            onChangeOut={(entry) => openTakeOff(entry, 'replace')}
            onTakeOff={(entry) => openTakeOff(entry, 'none')}
            onUndoWear={handleCancelWear}
            onLogWetting={openWettingLog}
            onQuickWet={handleQuickWet}
            onQuickToilet={handleQuickToilet}
            onQuickDrink={handleQuickDrink}
            onEditQuick={handleEditQuick}
            onUndoQuick={handleUndoQuick}
            onDryCheck={handleDryCheck}
            onStillOn={handleStillOn}
            onCloseUnknown={handleCloseUnknown}
            onAckGap={handleAckGap}
            onCountStock={() => setCountOpen(true)}
            onEditWear={(entry) => setEditWearEntry(entry)}
            onRestock={(p) => setRestockProduct(p)}
            onMove={openMoveForm}
            onAddNote={openNoteForm}
            onAddDrink={openDrinkForm}
            onAddToilet={openToiletForm}
            onPhotoTap={setPhotoViewerProductId}
          />
        )}
        {tab === 'inventory' && (
          <Inventory
            products={products} locations={locations} thumbs={thumbs}
            daysRemainingMap={daysRemainingMap}
            onAdd={() => { setEditingProduct(null); setProductFormOpen(true); }}
            onEdit={(p) => { setEditingProduct(p); setProductFormOpen(true); }}
            onLogQuick={openWearForm}
            onRestock={(p) => setRestockProduct(p)}
            onMove={openMoveForm}
            onCount={() => setCountOpen(true)}
            onPhotoTap={setPhotoViewerProductId}
          />
        )}
        {tab === 'history' && (
          <History
            logs={logs} products={products} locations={locations} thumbs={thumbs}
            onEdit={(l) => {
              if (l.type === 'note') { setEditingNote(l); setNoteContext(null); setNoteFormOpen(true); }
              else if (l.type === 'drink') { setEditingDrink(l); setDrinkFormOpen(true); }
              else if (l.type === 'toilet') { setEditingToilet(l); setToiletFormOpen(true); }
              else { setEditingLog(l); setLogFormOpen(true); }
            }}
            onDelete={(l) => setConfirmDeleteLog(l)}
            onManageWettings={openWettingLog}
            onPhotoTap={setPhotoViewerProductId}
          />
        )}
        {tab === 'insights' && (
          <Insights
            products={products} logs={logs} locations={locations} thumbs={thumbs}
            daysRemainingMap={daysRemainingMap}
            drinkPresets={drinkPresets}
          />
        )}
      </main>

      {showFab && (
        activeWear ? (
          <button className="fab" onClick={() => openTakeOff(activeWear, 'none')} aria-label="Manage what you're wearing">
            <Repeat size={22} />
          </button>
        ) : (
          <button className="fab" onClick={() => openWearForm(null)} aria-label="Put one on">
            <Plus size={24} />
          </button>
        )
      )}

      <nav className="bottom-nav">
        {tabs.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.v}
              className={`nav-btn ${tab === t.v ? 'active' : ''}`}
              onClick={() => setTab(t.v)}
            >
              <Icon size={18} />
              {t.label}
            </button>
          );
        })}
      </nav>

      {/* Modals */}
      {/* The count sits first so the product form (opened from inside it to
          add something Ledger doesn't have yet) stacks on top of it. */}
      <StockCount
        open={countOpen}
        onClose={() => setCountOpen(false)}
        products={products}
        locations={locations}
        logs={logs}
        thumbs={thumbs}
        onApply={handleApplyCount}
        onAddProduct={() => { setEditingProduct(null); setProductFormOpen(true); }}
        onShowToast={setToastMsg}
      />

      <ProductForm
        open={productFormOpen}
        onClose={() => { setProductFormOpen(false); setEditingProduct(null); }}
        onSave={handleSaveProduct}
        onDelete={(p) => { setProductFormOpen(false); setConfirmDeleteProduct(p); }}
        initial={editingProduct}
        locations={locations}
      />

      <LogForm
        open={logFormOpen}
        onClose={() => { setLogFormOpen(false); setEditingLog(null); setDefaultLogProduct(null); }}
        onSave={handleSaveLog}
        products={products}
        locations={locations}
        initial={editingLog}
        defaultProductId={defaultLogProduct}
      />

      <WearForm
        open={wearFormOpen}
        onClose={() => {
          setWearFormOpen(false); setWearDefaultProduct(null);
          setWearDefaultTime(null); setPendingChangeFromId(null);
        }}
        onSave={handlePutOn}
        products={products}
        locations={locations}
        defaultProductId={wearDefaultProduct}
        defaultPutOnAt={wearDefaultTime}
      />

      <EditWearForm
        open={!!editWearEntry}
        onClose={() => setEditWearEntry(null)}
        onSave={handleSaveEditWear}
        entry={editWearEntry ? (logs.find((l) => l.id === editWearEntry.id) || editWearEntry) : null}
        product={editWearEntry ? products.find((p) => p.id === editWearEntry.productId) : null}
        location={editWearEntry ? locations.find((l) => l.id === editWearEntry.locationId) : null}
      />

      <TakeOffForm
        open={!!takeOffEntry}
        onClose={() => setTakeOffEntry(null)}
        onConfirm={handleTakeOff}
        entry={takeOffEntry}
        product={takeOffEntry ? products.find((p) => p.id === takeOffEntry.productId) : null}
        defaultThen={takeOffThen}
      />

      <WettingForm
        open={!!wettingEntry}
        onClose={() => { setWettingEntry(null); setWettingEditId(null); }}
        entry={wettingEntry ? (logs.find((l) => l.id === wettingEntry.id) || wettingEntry) : null}
        product={wettingEntry ? products.find((p) => p.id === wettingEntry.productId) : null}
        onSave={handleSaveWettings}
        logs={logs}
        products={products}
        editEventId={wettingEditId}
      />

      <NoteForm
        open={noteFormOpen}
        onClose={() => { setNoteFormOpen(false); setEditingNote(null); setNoteContext(null); }}
        onSave={handleSaveNote}
        initial={editingNote}
        context={noteContext}
        locations={locations}
        products={products}
      />

      <DrinkForm
        open={drinkFormOpen}
        onClose={() => { setDrinkFormOpen(false); setEditingDrink(null); }}
        onSave={handleSaveDrink}
        initial={editingDrink}
        presets={drinkPresets}
      />

      <ToiletForm
        open={toiletFormOpen}
        onClose={() => { setToiletFormOpen(false); setEditingToilet(null); }}
        onSave={handleSaveToilet}
        initial={editingToilet}
      />

      <MoveForm
        open={moveFormOpen}
        onClose={() => { setMoveFormOpen(false); setMoveProductId(null); }}
        onSave={handleSaveMove}
        products={products}
        locations={locations}
        initialProductId={moveProductId}
      />

      <RestockForm
        open={!!restockProduct}
        onClose={() => setRestockProduct(null)}
        product={restockProduct}
        locations={locations}
        onSave={handleRestockSave}
      />

      <LocationManager
        open={locationsOpen}
        onClose={() => setLocationsOpen(false)}
        locations={locations}
        products={products}
        onSave={handleSaveLocation}
        onDelete={handleDeleteLocation}
        onReorder={handleReorderLocations}
      />

      <Settings
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onOpenLocations={() => setLocationsOpen(true)}
        onDataChanged={loadAll}
        onShowToast={setToastMsg}
        lastBackupAt={lastBackupAt}
        lastBackupKind={lastBackupKind}
        onBackedUp={(ts, kind) => { setLastBackupAt(ts); setLastBackupKind(kind || null); setBackupDismissed(true); }}
        drinkPresets={drinkPresets}
        onSaveDrinkPresets={setDrinkPresets}
      />

      <PhotoViewer
        productId={photoViewerProductId}
        onClose={() => setPhotoViewerProductId(null)}
      />

      <ConfirmDialog
        open={!!confirmDeleteProduct}
        title="Delete product?"
        body={(() => {
          const b = confirmDeleteProduct?.brand || '';
          const n = confirmDeleteProduct?.name || '';
          const label = `${b} ${n}`.trim() || 'This product';
          return `"${label}" will be removed. Past usage logs are kept.`;
        })()}
        onCancel={() => setConfirmDeleteProduct(null)}
        onConfirm={() => handleDeleteProduct(confirmDeleteProduct)}
      />
      <ConfirmDialog
        open={!!confirmDeleteLog}
        title="Delete this entry?"
        body={
          confirmDeleteLog?.type === 'move'
            ? "This removes the move from history but won't undo the stock change. To reverse it, do another move in the opposite direction."
            : (confirmDeleteLog?.type === 'count'
              ? 'This removes the count from history. The stock numbers it set stay as they are.'
              : "This action can't be undone. Stock counts won't change.")
        }
        onCancel={() => setConfirmDeleteLog(null)}
        onConfirm={() => handleDeleteLog(confirmDeleteLog)}
      />

      <Toast message={toastMsg} onDone={() => setToastMsg('')} />
    </div>
  );
}
