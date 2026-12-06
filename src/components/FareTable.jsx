import { Fragment } from 'react';
import table from '../data/fare-table.json';
import { annotateDates } from '../lib/time.js';

function money(row) {
  const twd = row.twd == null ? '—' : `新台幣 ${row.twd.toLocaleString('zh-Hant')}`;
  const usd = row.usd == null ? '—' : `約 US$${row.usd.toLocaleString('en-US')}`;
  if (row.twd == null && row.usd == null) return '—';
  return `${twd}／${usd}`;
}

export function FareTable() {
  return (
    <section className="page-card" data-testid="fare-table">
      <header className="page-intro">
        <h2>票價比較表</h2>
        <p>查詢日 {table.asOf}。{table.note}</p>
        <p><a href="#/flights">回機票比較</a></p>
      </header>
      <div className="fare-scroll">
        <table className="fare-table">
          <thead>
            <tr>
              <th>方案</th>
              <th>航空公司</th>
              <th>航段與日期時間</th>
              <th>直飛或轉機</th>
              <th>托運行李</th>
              <th>改票費</th>
              <th>每人價格</th>
              <th>備註</th>
            </tr>
          </thead>
          <tbody>
            {table.plans.map((plan) => (
              <Fragment key={plan.id}>
                {plan.rows.map((row, index) => (
                  <tr key={`${plan.id}-${index}`} className={plan.recommended ? 'is-recommended' : ''}>
                    <th scope="row">
                      {plan.recommended && index === 0 ? <span className="badge recommend">推薦</span> : null}
                      {index === 0 ? plan.name : ''}
                    </th>
                    <td>{row.airline}</td>
                    <td>{annotateDates(row.segment)}</td>
                    <td>{annotateDates(row.stops)}</td>
                    <td>{row.baggage}</td>
                    <td>{row.changeFee}</td>
                    <td className="each">{money(row)}</td>
                    <td>{annotateDates(row.note)}</td>
                  </tr>
                ))}
                <tr key={`${plan.id}-total`} className="is-total">
                  <th scope="row">{plan.name}</th>
                  <td>—</td>
                  <td>每人合計</td>
                  <td>—</td>
                  <td>—</td>
                  <td>—</td>
                  <td className="each">{money(plan.total)}</td>
                  <td>{plan.total.note}</td>
                </tr>
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
