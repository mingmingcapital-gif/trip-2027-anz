import { useEffect, useRef, useState } from 'react';
import { DraftProvider, newActivityId, useDraft } from './state.jsx';
import { BrandMark, EyeIcon } from './components/Illustrations.jsx';
import { Planner } from './components/Planner.jsx';
import { Flights } from './components/Flights.jsx';
import { Costs } from './components/Costs.jsx';
import { Packing } from './components/Packing.jsx';
import { SydneyStay } from './components/SydneyStay.jsx';
import { FareTable } from './components/FareTable.jsx';
import { ActivityDialog } from './components/ActivityDialog.jsx';
import { collectLines, summarize, formatTwd } from './lib/money.js';
import { buildIcs } from './lib/ics.js';
import { assertImportSafe } from './lib/privacy.js';

const PAGES = [
  ['plan', '行程', '行程規劃'],
  ['flights', '機票', '機票比較'],
  ['sydney-stay', '住宿', '澳洲住宿'],
  ['fare-table', '票價', '票價比較表'],
  ['costs', '費用', '費用總覽'],
  ['packing', '用品', '攜帶用品'],
];

function pageFromHash() {
  const hash = location.hash.replace('#', '');
  if (hash.startsWith('/flights')) return 'flights';
  if (hash.startsWith('/sydney-stay')) return 'sydney-stay';
  if (hash.startsWith('/fare-table')) return 'fare-table';
  if (hash.startsWith('/costs')) return 'costs';
  if (hash.startsWith('/packing')) return 'packing';
  return 'plan';
}

function download(name, text, type) {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

function Shell() {
  const api = useDraft();
  const { seed, draft, model, stale, toast, reset, dismissStale, undo, addActivity, updateActivity, importDraft, exportBody, setCostVisible, notify } = api;
  const [page, setPage] = useState(pageFromHash);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileRef = useRef(null);
  const placeCount = new Set(model.activities.map((item) => item.placeId).filter(Boolean)).size
    + model.activities.filter((item) => item.transport?.fromPlaceId).length * 0;
  const uniquePlaces = new Set();
  for (const activity of model.activities) {
    if (activity.placeId) uniquePlaces.add(activity.placeId);
    if (activity.transport?.fromPlaceId) uniquePlaces.add(activity.transport.fromPlaceId);
    if (activity.transport?.toPlaceId) uniquePlaces.add(activity.transport.toPlaceId);
  }
  const summary = summarize(collectLines(draft.activities, draft.expenses), draft.rates, draft.meta.travelers);

  useEffect(() => {
    const onHash = () => setPage(pageFromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  function createFor(day) {
    setEditing({
      id: newActivityId(),
      isNew: true,
      dayId: day.id,
      date: day.date,
      start: '12:00',
      durationMin: 60,
      timezone: day.timezone,
      category: 'attraction',
      name: '',
      placeId: '',
      locked: false,
      optional: false,
      notes: '',
      cost: null,
      transport: null,
    });
  }

  return (
    <div className="phone">
      <div className="phone-scroll">
      <header className="site-head">
        <BrandMark />
        <div className="titles">
          <h1>{seed.meta.name}</h1>
          <p>{seed.meta.destinations}</p>
          <p className="stats">{seed.days.length} 天 · {seed.meta.nights} 晚 · {uniquePlaces.size} 個地點</p>
        </div>
        <button type="button" className="eye" aria-pressed={draft.ui.costVisible} aria-label={draft.ui.costVisible ? '隱藏總花費' : '顯示總花費'} onClick={() => setCostVisible(!draft.ui.costVisible)}>
          <EyeIcon off={!draft.ui.costVisible} />
          <span>{draft.ui.costVisible ? formatTwd(summary.rounded) : '新台幣 ••••'}</span>
        </button>
      </header>
      {stale ? (
        <div className="banner">
          資料檔已更新，這個瀏覽器還留著舊草稿。
          <button type="button" onClick={reset}>改用資料檔</button>
          <button type="button" onClick={dismissStale}>留著草稿</button>
        </div>
      ) : null}
      <main>
        {page === 'plan' ? <Planner onEdit={(activity) => setEditing(activity)} onCreate={createFor} /> : null}
        {page === 'flights' ? <Flights /> : null}
        {page === 'sydney-stay' ? <SydneyStay /> : null}
        {page === 'fare-table' ? <FareTable /> : null}
        {page === 'costs' ? <Costs /> : null}
        {page === 'packing' ? <Packing /> : null}
      </main>
      </div>
      <div className="dock">
        {open ? (
          <div className="dock-menu">
            <button type="button" onClick={() => { setOpen(false); createFor(seed.days[1]); }}>新增行程</button>
            <button type="button" onClick={() => { setOpen(false); undo(); }}>復原</button>
            <button type="button" onClick={() => { download('trip-2027-anz.json', JSON.stringify(exportBody(), null, 2), 'application/json'); notify('已匯出 JSON'); }}>匯出 JSON</button>
            <button type="button" onClick={() => fileRef.current?.click()}>匯入 JSON</button>
            <button type="button" onClick={() => { download('trip-2027-anz.ics', buildIcs(model.activities, { name: seed.meta.name }), 'text/calendar'); notify('已匯出日曆'); }}>匯出 ICS</button>
            <button type="button" onClick={() => { if (!confirmReset) { setConfirmReset(true); return; } reset(); setConfirmReset(false); setOpen(false); }}>{confirmReset ? '再按一次還原' : '還原預設行程'}</button>
          </div>
        ) : null}
        <button type="button" className="dock-btn" aria-expanded={open} aria-label="工具選單" onClick={() => { setOpen((value) => !value); setConfirmReset(false); }}>
          <span className="burger" aria-hidden="true"><i /></span>
        </button>
      </div>
      <nav className="tabbar">
        {PAGES.map(([id, short, label]) => (
          <a key={id} href={`#/${id}`} className={page === id ? 'is-on' : ''} aria-current={page === id ? 'page' : undefined} title={label}>{short}</a>
        ))}
      </nav>
      <input ref={fileRef} type="file" accept="application/json" hidden onChange={async (event) => {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (!file) return;
        try {
          const data = JSON.parse(await file.text());
          assertImportSafe(data);
          importDraft(data);
          setOpen(false);
        } catch (error) {
          notify(error.message || '匯入失敗');
        }
      }} />
      {editing ? (
        <ActivityDialog activity={editing} onClose={() => setEditing(null)} onSave={(next) => {
          if (editing.isNew) addActivity(next);
          else updateActivity(editing.id, next);
          setEditing(null);
        }} />
      ) : null}
      {toast ? <p className="toast" role="status">{toast}</p> : null}
      <span className="sr-only">{placeCount}</span>
    </div>
  );
}

export function App() {
  return (
    <DraftProvider>
      <Shell />
    </DraftProvider>
  );
}
