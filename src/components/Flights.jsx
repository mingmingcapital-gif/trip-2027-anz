import flights from '../data/flights.json';
import { perPersonLabel, perPersonSavingsLabel } from '../lib/flights.js';

export function Flights() {
  const rows = [...flights.rows].sort((a, b) => Number(Boolean(b.recommended)) - Number(Boolean(a.recommended)));
  return (
    <section className="page-card flights" data-testid="flights-page">
      <header className="page-intro">
        <h2>機票比較</h2>
        <p>只比較一個人的價格。查詢日 {flights.asOf}。訂位時請再核對。</p>
      </header>
      <div className="callout">{flights.note}</div>
      <div className="callout soft">{flights.commonLeg.detail}</div>
      <div className="callout soft">{flights.itineraryNote}</div>
      <div className="table-scroll">
        <table className="flight-table">
          <thead>
            <tr>
              <th>方案名稱</th>
              <th>去程航班與時間</th>
              <th>回程航班與時間</th>
              <th>轉機資訊</th>
              <th>一人總價（USD）</th>
              <th>優缺點</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className={row.recommended ? 'is-recommended' : ''} data-testid={`flight-${row.id}`}>
                <th scope="row">
                  {row.recommended ? <span className="badge recommend">推薦</span> : null}
                  {row.current ? <span className="badge">目前行程</span> : null}
                  <span>{row.name}</span>
                </th>
                <td>{row.outbound}</td>
                <td>{row.return}</td>
                <td>{row.stops}</td>
                <td className="price-cell">
                  <strong>{perPersonLabel(row)}</strong>
                  {row.savingsPerPersonUsd ? <small>{perPersonSavingsLabel(row)}</small> : null}
                </td>
                <td>
                  <p><span className="mini good">優</span>{row.pros}</p>
                  <p><span className="mini bad">缺</span>{row.cons}</p>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flight-cards">
        {rows.map((row) => (
          <article key={row.id} className={row.recommended ? 'flight-card is-recommended' : 'flight-card'}>
            <h3>
              {row.recommended ? <span className="badge recommend">推薦</span> : null}
              {row.current ? <span className="badge">目前行程</span> : null}
              {row.name}
            </h3>
            <p><b>去程航班與時間</b>{row.outbound}</p>
            <p><b>回程航班與時間</b>{row.return}</p>
            <p><b>轉機資訊</b>{row.stops}</p>
            <p><b>一人總價（USD）</b>{perPersonLabel(row)} {perPersonSavingsLabel(row)}</p>
            <p><b>優缺點</b>優：{row.pros} 缺：{row.cons}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
