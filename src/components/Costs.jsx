import { useMemo, useState } from 'react';
import { useDraft } from '../state.jsx';
import { collectLines, summarize, unpricedItems, formatAmount, formatTwd, lineMultiplier } from '../lib/money.js';
import { CATEGORY_COLOR, CATEGORY_LABEL, SCOPE_LABEL, STATUS_LABEL, CURRENCY_LABEL } from '../lib/labels.js';

function piePath(cx, cy, r, start, end) {
  const large = end - start > Math.PI ? 1 : 0;
  const a = [cx + r * Math.cos(start), cy + r * Math.sin(start)];
  const b = [cx + r * Math.cos(end), cy + r * Math.sin(end)];
  return `M ${cx} ${cy} L ${a[0]} ${a[1]} A ${r} ${r} 0 ${large} 1 ${b[0]} ${b[1]} Z`;
}

export function Costs() {
  const { draft, setRates, setTravelers } = useDraft();
  const [includeOptional, setIncludeOptional] = useState(false);
  const travelers = draft.meta.travelers || 1;
  const lines = useMemo(
    () => collectLines(draft.activities, draft.expenses, { includeOptional }),
    [draft, includeOptional],
  );
  const open = useMemo(
    () => unpricedItems(draft.activities, draft.expenses, { includeOptional }),
    [draft, includeOptional],
  );
  const summary = summarize(lines, draft.rates, travelers);
  const slices = Object.entries(summary.byCategory).filter(([, value]) => value > 0);
  const total = slices.reduce((sum, [, value]) => sum + value, 0);
  let angle = -Math.PI / 2;
  const paths = slices.map(([key, value]) => {
    const sweep = total ? (value / total) * Math.PI * 2 : 0;
    const start = angle;
    angle += sweep;
    return { key, value, d: sweep >= Math.PI * 2 - 0.001 ? null : piePath(110, 110, 86, start, start + sweep) };
  });

  return (
    <section className="costs" data-testid="costs-page">
      <div className="cost-grid">
        <div className="page-card">
          <h2>外幣與結算</h2>
          <p className="muted">先把同一幣別加總，乘上匯率，再把新台幣加在一起，最後四捨五入。人數
            <input className="tiny" type="number" min="1" max="12" value={travelers} onChange={(event) => setTravelers(Math.max(1, Number(event.target.value) || 1))} />
          </p>
          <ul className="money-list">
            {['USD', 'AUD', 'NZD'].map((code) => (
              <li key={code}>
                <span>{CURRENCY_LABEL[code]}</span>
                <strong>{summary.byCurrency[code] ? formatAmount(summary.byCurrency[code], code) : '沒有已查到的金額'}</strong>
                {summary.converted[code] != null ? <small>約 {formatTwd(summary.converted[code])}</small> : null}
              </li>
            ))}
          </ul>
          <p className="total-line" data-testid="cost-total">結算 {formatTwd(summary.rounded)}</p>
          <p className="muted">換算後 {summary.exact.toFixed(2)}，取整為 {summary.rounded}。約每人 {formatTwd(Math.round(summary.rounded / travelers))}（全團取整後再平均）。</p>
          <h3>匯率</h3>
          <p className="muted">{draft.rates.source} 日期
            <input value={draft.rates.asOf} onChange={(event) => setRates({ asOf: event.target.value })} />
            。狀態：{draft.rates.status === 'manual' ? '手動' : '已查公開中價'}。
          </p>
          {['USD', 'AUD', 'NZD'].map((code) => (
            <label key={code} className="rate-row">1 {code}
              <input type="number" step="0.0001" value={draft.rates.twdPer[code]} onChange={(event) => setRates({ twdPer: { ...draft.rates.twdPer, [code]: Number(event.target.value) } })} />
              新台幣
            </label>
          ))}
          <label className="check-row">
            <input type="checkbox" checked={includeOptional} onChange={(event) => setIncludeOptional(event.target.checked)} />
            把待決定項目算進總額
          </label>
          <table className="plain">
            <thead><tr><th>項目</th><th>算法</th><th>狀態</th></tr></thead>
            <tbody>
              {lines.map((line) => (
                <tr key={line.id}>
                  <td>{line.name}<small>{line.note}</small></td>
                  <td>{SCOPE_LABEL[line.scope]} {formatAmount(line.amount, line.currency)}{line.scope === 'person' ? ` × ${travelers}` : ''} = {formatAmount(line.amount * lineMultiplier(line.scope, travelers), line.currency)}</td>
                  <td>{STATUS_LABEL[line.status] || line.status}{line.optional ? ' · 待決定' : ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <h3>尚未入帳</h3>
          <ul className="open-list">
            {open.map((item) => (
              <li key={item.id}><b>{item.name}</b> <span className="badge warn">待確認</span><small>{item.note}</small></li>
            ))}
          </ul>
        </div>
        <div className="page-card">
          <h2>類別</h2>
          <svg viewBox="0 0 220 220" className="pie" role="img" aria-label="費用類別圓餅圖">
            {paths.map((slice) => (
              slice.d
                ? <path key={slice.key} d={slice.d} fill={CATEGORY_COLOR[slice.key]} stroke="#3E3A39" strokeWidth="2" />
                : <circle key={slice.key} cx="110" cy="110" r="86" fill={CATEGORY_COLOR[slice.key]} stroke="#3E3A39" strokeWidth="2" />
            ))}
          </svg>
          <ul className="legend">
            {paths.map((slice) => (
              <li key={slice.key}><i style={{ background: CATEGORY_COLOR[slice.key] }} />{CATEGORY_LABEL[slice.key]} {formatTwd(Math.round(slice.value))}</li>
            ))}
          </ul>
          <p className="muted">圓餅只用有數字的項目。待確認而沒有金額的，列在左欄，不進圖。</p>
        </div>
      </div>
    </section>
  );
}
