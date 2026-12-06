import { useMemo, useState } from 'react';
import { useDraft } from '../state.jsx';

export function Packing() {
  const { seed, draft, togglePack, editPack } = useDraft();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const items = seed.packing.map((item) => ({
    ...item,
    ...draft.packingEdits?.[item.id],
    checked: Boolean(draft.packingChecked?.[item.id]),
  }));
  const shown = useMemo(() => items.filter((item) => {
    const text = `${item.name} ${item.note || ''}`.toLowerCase();
    if (query && !text.includes(query.trim().toLowerCase())) return false;
    if (filter === 'open' && item.checked) return false;
    if (filter === 'done' && !item.checked) return false;
    return true;
  }), [items, query, filter]);
  const done = items.filter((item) => item.checked).length;

  return (
    <section className="packing" data-testid="packing-page">
      <div className="page-card packing-tools">
        <h2>攜帶用品</h2>
        <p className="muted">已勾 {done}／{items.length}</p>
        <div className="progress" aria-hidden="true"><span style={{ width: `${(done / items.length) * 100}%` }} /></div>
        <input placeholder="搜尋" value={query} onChange={(event) => setQuery(event.target.value)} />
        <div className="segmented">
          {[['all', '全部'], ['open', '未完成'], ['done', '已完成']].map(([id, label]) => (
            <button key={id} type="button" className={filter === id ? 'is-on' : ''} onClick={() => setFilter(id)}>{label}</button>
          ))}
        </div>
      </div>
      {seed.packingCategories.map((category) => {
        const group = shown.filter((item) => item.categoryId === category.id);
        if (!group.length) return null;
        const groupDone = group.filter((item) => item.checked).length;
        return (
          <section key={category.id} className="pack-group">
            <h3 style={{ background: category.color }}>{category.name} <small>{groupDone}/{group.length}</small></h3>
            <ul>
              {group.map((item) => (
                <li key={item.id} className={item.checked ? 'is-done' : ''}>
                  <label>
                    <input type="checkbox" checked={item.checked} onChange={() => togglePack(item.id)} />
                    <span>{item.name}</span>
                  </label>
                  <input className="qty" type="number" min="0" value={item.qty} onChange={(event) => editPack(item.id, { qty: Number(event.target.value) })} aria-label={`${item.name} 數量`} />
                  <input className="note" value={item.note || ''} onChange={(event) => editPack(item.id, { note: event.target.value })} aria-label={`${item.name} 備註`} />
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </section>
  );
}
