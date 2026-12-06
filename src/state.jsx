import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import seed from './data/trip.json';
import { hydrateActivities, deriveSegments, analyze, affectedSegmentKeys } from './lib/schedule.js';
import { assertImportSafe } from './lib/privacy.js';

const KEY = 'trip-2027-anz-draft-v1';
const DraftContext = createContext(null);

export function emptyDraft() {
  return {
    version: 1,
    seedRevision: seed.revision,
    meta: { travelers: seed.meta.travelers },
    activities: seed.activities,
    expenses: seed.expenses,
    rates: seed.rates,
    packingChecked: {},
    packingEdits: {},
    checklistChecked: Object.fromEntries(seed.checklist.map((item) => [item.id, item.done])),
    legOverrides: [],
    ui: { costVisible: false },
  };
}

function loadDraft() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { draft: emptyDraft(), stale: false, source: 'seed' };
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.activities)) {
      return { draft: emptyDraft(), stale: false, source: 'seed' };
    }
    return {
      draft: { ...emptyDraft(), ...parsed, ui: { costVisible: false, ...parsed.ui } },
      stale: parsed.seedRevision !== seed.revision,
      source: 'draft',
    };
  } catch {
    return { draft: emptyDraft(), stale: false, source: 'seed' };
  }
}

function saveDraft(draft) {
  localStorage.setItem(KEY, JSON.stringify(draft));
}

export function useDraft() {
  const value = useContext(DraftContext);
  if (!value) throw new Error('DraftProvider 尚未掛上');
  return value;
}

export function DraftProvider({ children }) {
  const initial = useMemo(() => loadDraft(), []);
  const [draft, setDraft] = useState(initial.draft);
  const [stale, setStale] = useState(initial.stale);
  const [source, setSource] = useState(initial.source);
  const [highlightKeys, setHighlightKeys] = useState([]);
  const [toast, setToast] = useState('');
  const undoRef = useRef([]);

  useEffect(() => {
    try {
      saveDraft(draft);
    } catch {
      setToast('這個瀏覽器存不下草稿');
    }
  }, [draft]);

  useEffect(() => {
    if (!toast) return undefined;
    const id = setTimeout(() => setToast(''), 2400);
    return () => clearTimeout(id);
  }, [toast]);

  const commit = (updater, { undo = true, touchId = null } = {}) => {
    setDraft((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      if (undo) {
        undoRef.current.push(prev);
        if (undoRef.current.length > 40) undoRef.current.shift();
      }
      if (touchId) {
        const before = deriveSegments(hydrateActivities(prev.activities, seed.places, seed.days), prev.legOverrides || []);
        const after = deriveSegments(hydrateActivities(next.activities, seed.places, seed.days), next.legOverrides || []);
        setHighlightKeys(affectedSegmentKeys(before, after, touchId));
      }
      return next;
    });
    setSource('draft');
  };

  const model = useMemo(() => {
    const activities = hydrateActivities(draft.activities, seed.places, seed.days);
    const segments = deriveSegments(activities, draft.legOverrides || []);
    const warnings = analyze(activities, segments);
    return { activities, segments, warnings };
  }, [draft]);

  const api = {
    seed,
    draft,
    model,
    stale,
    source,
    highlightKeys,
    toast,
    notify: setToast,
    undo() {
      const prev = undoRef.current.pop();
      if (!prev) {
        setToast('沒有可復原的動作');
        return;
      }
      setDraft(prev);
      setToast('已復原');
    },
    reset() {
      undoRef.current.push(draft);
      const fresh = emptyDraft();
      setDraft(fresh);
      setStale(false);
      setSource('seed');
      setToast('已回到資料檔');
    },
    dismissStale() {
      setStale(false);
    },
    updateActivity(id, patch) {
      commit((prev) => ({
        ...prev,
        activities: prev.activities.map((item) => (item.id === id ? { ...item, ...patch } : item)),
      }), { touchId: id });
    },
    addActivity(activity) {
      commit((prev) => ({ ...prev, activities: [...prev.activities, activity] }), { touchId: activity.id });
      setToast('已新增行程');
    },
    deleteActivity(id) {
      commit((prev) => ({ ...prev, activities: prev.activities.filter((item) => item.id !== id) }), { touchId: id });
      setToast('已刪除，可按復原');
    },
    setLegOverride(override) {
      commit((prev) => ({
        ...prev,
        legOverrides: [...(prev.legOverrides || []).filter((item) => item.key !== override.key), override],
      }));
    },
    clearLegOverride(key) {
      commit((prev) => ({
        ...prev,
        legOverrides: (prev.legOverrides || []).filter((item) => item.key !== key),
      }));
    },
    setRates(patch) {
      commit((prev) => ({ ...prev, rates: { ...prev.rates, ...patch, status: 'manual' } }));
    },
    setTravelers(travelers) {
      commit((prev) => ({ ...prev, meta: { ...prev.meta, travelers } }));
    },
    setCostVisible(costVisible) {
      setDraft((prev) => ({ ...prev, ui: { ...prev.ui, costVisible } }));
    },
    togglePack(id) {
      commit((prev) => ({
        ...prev,
        packingChecked: { ...prev.packingChecked, [id]: !prev.packingChecked?.[id] },
      }));
    },
    editPack(id, patch) {
      commit((prev) => ({
        ...prev,
        packingEdits: { ...prev.packingEdits, [id]: { ...prev.packingEdits?.[id], ...patch } },
      }));
    },
    toggleCheck(id) {
      commit((prev) => ({
        ...prev,
        checklistChecked: { ...prev.checklistChecked, [id]: !prev.checklistChecked?.[id] },
      }));
    },
    importDraft(data) {
      assertImportSafe(data);
      commit(() => ({
        ...emptyDraft(),
        ...data,
        version: 1,
        seedRevision: seed.revision,
        ui: { costVisible: false, ...data.ui },
      }), { undo: true });
      setStale(false);
      setToast('已匯入 JSON');
    },
    exportBody() {
      return {
        version: 1,
        seedRevision: draft.seedRevision,
        meta: draft.meta,
        activities: draft.activities,
        expenses: draft.expenses,
        rates: draft.rates,
        packingChecked: draft.packingChecked,
        packingEdits: draft.packingEdits,
        checklistChecked: draft.checklistChecked,
        legOverrides: draft.legOverrides,
      };
    },
  };

  return <DraftContext.Provider value={api}>{children}</DraftContext.Provider>;
}

export function newActivityId() {
  return `act-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}
