import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import stayData from '../data/sydney-stay.json';
import { annotateDates, formatTripDate } from '../lib/time.js';
import { formatTwd } from '../lib/money.js';

const LANDMARK_COLOR = {
  airport: '#5E8A45',
  opera: '#F6D27A',
  stadium: '#A33C32',
};

function perPerson(total) {
  return Math.round(total / stayData.adults);
}

function markerIcon(kind, label) {
  const color = LANDMARK_COLOR[kind] || '#A8D3E6';
  const shape = kind === 'airport' ? 'pin-square' : (kind === 'stadium' ? 'pin-diamond' : 'pin-dot');
  return L.divIcon({
    className: 'pin',
    html: `<span class="${shape}" style="--c:${color}" title="${label}"></span>`,
    iconSize: [26, 26],
    iconAnchor: [13, 13],
  });
}

export function SydneyStay() {
  const holder = useRef(null);
  const mapRef = useRef(null);
  const markers = useRef(new Map());
  const [selected, setSelected] = useState(null);
  const stays = useMemo(
    () => [...stayData.stays].map((stay) => ({ ...stay, per: perPerson(stay.totalTwd) })).sort((a, b) => a.per - b.per),
    [],
  );

  useEffect(() => {
    const map = L.map(holder.current, { scrollWheelZoom: true, zoomControl: true });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 18,
    }).addTo(map);
    const group = L.layerGroup().addTo(map);
    const bounds = [];
    for (const place of stayData.landmarks) {
      const marker = L.marker([place.lat, place.lng], { icon: markerIcon(place.kind, place.name), zIndexOffset: 500 }).addTo(group);
      const root = document.createElement('div');
      const title = document.createElement('strong');
      title.textContent = place.name;
      root.append(title);
      if (place.note) {
        const note = document.createElement('p');
        note.textContent = annotateDates(place.note);
        root.append(note);
      }
      marker.bindPopup(root);
      bounds.push([place.lat, place.lng]);
    }
    for (const stay of stays) {
      const marker = L.marker([stay.lat, stay.lng], {
        icon: markerIcon(stay.reference ? 'reference' : 'stay', stay.name),
        zIndexOffset: stay.reference ? 100 : 200,
      }).addTo(group);
      const root = document.createElement('div');
      const title = document.createElement('strong');
      title.textContent = stay.name;
      root.append(title);
      const each = document.createElement('p');
      each.textContent = `每人 ${formatTwd(stay.per)}`;
      root.append(each);
      const total = document.createElement('p');
      total.textContent = `兩晚總價 ${formatTwd(stay.totalTwd)}`;
      root.append(total);
      if (stay.approx) {
        const approx = document.createElement('p');
        approx.textContent = '大約位置';
        root.append(approx);
      }
      marker.bindPopup(root);
      marker.on('click', () => setSelected(stay.id));
      markers.current.set(stay.id, marker);
      bounds.push([stay.lat, stay.lng]);
    }
    if (bounds.length) map.fitBounds(bounds, { padding: [28, 28] });
    mapRef.current = map;
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(holder.current);
    return () => {
      observer.disconnect();
      map.remove();
      markers.current.clear();
    };
  }, [stays]);

  function focusStay(stay) {
    setSelected(stay.id);
    const marker = markers.current.get(stay.id);
    const map = mapRef.current;
    if (!map || !marker) return;
    map.flyTo([stay.lat, stay.lng], 13, { duration: 0.6 });
    marker.openPopup();
    document.getElementById(`stay-${stay.id}`)?.scrollIntoView({ block: 'nearest' });
  }

  return (
    <section className="sydney-stay" data-testid="sydney-stay">
      <header className="page-card stay-intro">
        <h2>澳洲住宿</h2>
        <p>{formatTripDate('2027-11-12')}–{formatTripDate('2027-11-14')} 兩晚，4 位大人，整套兩房，含所有費用。</p>
        <ul>
          <li>價格是 2026/12/6 查到的，之後會變動。</li>
          <li>散場後住奧林匹克公園一帶最好回去；住市區的話，散場後排火車可能要 1 小時以上。</li>
          <li>{annotateDates('推薦 Wentworth Point，或拆成兩段：11/12 住市區、11/13 住球場旁飯店。')}</li>
        </ul>
      </header>
      <section className="map-card">
        <header className="map-head">
          <div>
            <h2>雪梨住宿地圖</h2>
            <p>綠方塊是機場，黃圓是歌劇院，紅菱形是球場，藍點是住宿。</p>
          </div>
        </header>
        <div className="map-canvas" ref={holder} data-testid="sydney-map" />
      </section>
      <ul className="stay-list">
        {stays.map((stay) => (
          <li key={stay.id} id={`stay-${stay.id}`} className={selected === stay.id ? 'is-on' : ''}>
            <button type="button" className="stay-card" onClick={() => focusStay(stay)}>
              <span className="stay-name">{stay.name}{stay.reference ? ' · 參考' : ''}</span>
              <strong className="stay-each">每人 {formatTwd(stay.per)}</strong>
              <span>兩晚總價 {formatTwd(stay.totalTwd)}</span>
              {stay.rating != null ? <span>{stay.rating.toFixed(2)} 分</span> : null}
              {stay.approx ? <em>大約位置</em> : null}
              {stay.note ? <small>{stay.note}</small> : null}
            </button>
            {stay.href ? (
              <a href={stay.href} target="_blank" rel="noreferrer">在 Airbnb 開啟</a>
            ) : (
              <span className="muted">沒有公開連結</span>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
