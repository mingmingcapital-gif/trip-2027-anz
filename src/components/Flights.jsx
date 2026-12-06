import flights from '../data/flights.json';
import { perPersonLabel, perPersonSavingsLabel } from '../lib/flights.js';
import { annotateDates } from '../lib/time.js';

export function Flights() {
  const rows = [...flights.rows].sort((a, b) => Number(Boolean(b.recommended)) - Number(Boolean(a.recommended)));
  return (
    <section className="page-card flights" data-testid="flights-page">
      <header className="page-intro">
        <h2>機票比較</h2>
        <p>只比較一個人的價格。查詢日 {flights.asOf}。訂位時請再核對。</p>
        <p><a href="#/fare-table">看票價比較表</a></p>
      </header>
      <div className="callout">{flights.note}</div>
      <div className="callout soft">{annotateDates(flights.commonLeg.detail)}</div>
      <div className="callout soft">{annotateDates(flights.itineraryNote)}</div>
      <div className="flight-cards">
        {rows.map((row) => (
          <article key={row.id} className={row.recommended ? 'flight-card is-recommended' : 'flight-card'}>
            <h3>
              {row.recommended ? <span className="badge recommend">推薦</span> : null}
              {row.current ? <span className="badge">目前行程</span> : null}
              {row.name}
            </h3>
            <p><b>去程航班與時間</b>{annotateDates(row.outbound)}</p>
            <p><b>回程航班與時間</b>{annotateDates(row.return)}</p>
            <p><b>轉機資訊</b>{annotateDates(row.stops)}</p>
            <p><b>一人總價（USD）</b>{perPersonLabel(row)} {perPersonSavingsLabel(row)}</p>
            <p><b>優缺點</b>優：{row.pros} 缺：{row.cons}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
