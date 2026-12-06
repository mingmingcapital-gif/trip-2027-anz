import { useState } from 'react';
import { useDraft } from '../state.jsx';
import { CATEGORY_LABEL, MODE_LABEL } from '../lib/labels.js';
import { formatTripDate } from '../lib/time.js';

export function ActivityDialog({ activity, onClose, onSave }) {
  const { seed } = useDraft();
  const [form, setForm] = useState(() => ({
    ...activity,
    placeId: activity.placeId || '',
    notes: activity.notes || '',
    costAmount: activity.cost?.amount ?? '',
    costCurrency: activity.cost?.currency || 'NZD',
    costScope: activity.cost?.scope || 'group',
    costStatus: activity.cost?.status || 'unconfirmed',
    costNote: activity.cost?.note || '',
    mode: activity.transport?.mode || 'drive',
    fromPlaceId: activity.transport?.fromPlaceId || '',
    toPlaceId: activity.transport?.toPlaceId || '',
  }));
  const set = (patch) => setForm((prev) => ({ ...prev, ...patch }));
  const day = seed.days.find((item) => item.date === form.date) || seed.days[0];

  return (
    <div className="dialog-back" role="presentation" onMouseDown={onClose}>
      <form className="dialog" onMouseDown={(event) => event.stopPropagation()} onSubmit={(event) => {
        event.preventDefault();
        if (!form.name.trim()) return;
        const cost = form.costAmount === '' ? null : {
          amount: Number(form.costAmount),
          currency: form.costCurrency,
          scope: form.costScope,
          status: form.costStatus,
          note: form.costNote,
        };
        const transport = form.category === 'transport' && form.fromPlaceId && form.toPlaceId
          ? {
            mode: form.mode,
            fromPlaceId: form.fromPlaceId,
            toPlaceId: form.toPlaceId,
            icons: form.transport && form.transport.mode === form.mode ? form.transport.icons : [form.mode],
          }
          : null;
        onSave({
          ...activity,
          name: form.name.trim(),
          dayId: day.id,
          date: day.date,
          start: form.start,
          durationMin: Math.max(15, Number(form.durationMin) || 15),
          timezone: form.timezone,
          category: form.category,
          placeId: form.placeId || null,
          notes: form.notes,
          locked: Boolean(form.locked),
          optional: Boolean(form.optional),
          cost,
          transport,
        });
      }}>
        <h3>{activity.isNew ? '新增行程' : '編輯行程'}</h3>
        <label>名稱<input value={form.name} onChange={(event) => set({ name: event.target.value })} required /></label>
        <label>日期
          <select value={form.date} onChange={(event) => {
            const next = seed.days.find((item) => item.date === event.target.value);
            set({ date: event.target.value, timezone: next?.timezone || form.timezone });
          }}>
            {seed.days.map((item) => <option key={item.id} value={item.date}>{formatTripDate(item.date)} {item.title}</option>)}
          </select>
        </label>
        <label>開始<input type="time" value={form.start} onChange={(event) => set({ start: event.target.value })} required /></label>
        <label>時長（分）<input type="number" min="15" step="5" value={form.durationMin} onChange={(event) => set({ durationMin: event.target.value })} /></label>
        <label>時區
          <select value={form.timezone} onChange={(event) => set({ timezone: event.target.value })}>
            <option value="Australia/Sydney">雪梨</option>
            <option value="Pacific/Auckland">紐西蘭</option>
            <option value="Asia/Taipei">台北</option>
          </select>
        </label>
        <label>類別
          <select value={form.category} onChange={(event) => set({ category: event.target.value })}>
            {Object.entries(CATEGORY_LABEL).filter(([id]) => id !== 'other').map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
        </label>
        <label>地點
          <select value={form.placeId} onChange={(event) => set({ placeId: event.target.value })}>
            <option value="">不指定</option>
            {seed.places.map((place) => <option key={place.id} value={place.id}>{place.name}</option>)}
          </select>
        </label>
        {form.category === 'transport' ? (
          <>
            <label>交通
              <select value={form.mode} onChange={(event) => set({ mode: event.target.value })}>
                {Object.entries(MODE_LABEL).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
              </select>
            </label>
            <label>起點
              <select value={form.fromPlaceId} onChange={(event) => set({ fromPlaceId: event.target.value })}>
                <option value="">選擇</option>
                {seed.places.map((place) => <option key={place.id} value={place.id}>{place.name}</option>)}
              </select>
            </label>
            <label>終點
              <select value={form.toPlaceId} onChange={(event) => set({ toPlaceId: event.target.value })}>
                <option value="">選擇</option>
                {seed.places.map((place) => <option key={place.id} value={place.id}>{place.name}</option>)}
              </select>
            </label>
          </>
        ) : null}
        <label>費用金額（可空白）<input type="number" min="0" step="0.01" value={form.costAmount} onChange={(event) => set({ costAmount: event.target.value })} /></label>
        <label>幣別
          <select value={form.costCurrency} onChange={(event) => set({ costCurrency: event.target.value })}>
            {['NZD', 'AUD', 'USD', 'TWD'].map((code) => <option key={code}>{code}</option>)}
          </select>
        </label>
        <label>計算
          <select value={form.costScope} onChange={(event) => set({ costScope: event.target.value })}>
            <option value="group">全團</option>
            <option value="person">每人</option>
            <option value="vehicle">每車</option>
          </select>
        </label>
        <label>備註<textarea value={form.notes} onChange={(event) => set({ notes: event.target.value })} rows={3} /></label>
        <label className="check-row"><input type="checkbox" checked={form.locked} onChange={(event) => set({ locked: event.target.checked })} />鎖定時段</label>
        <label className="check-row"><input type="checkbox" checked={form.optional} onChange={(event) => set({ optional: event.target.checked })} />待決定</label>
        <div className="row-actions">
          <button type="submit">儲存</button>
          <button type="button" onClick={onClose}>取消</button>
        </div>
      </form>
    </div>
  );
}
