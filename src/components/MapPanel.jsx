import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import routes from '../data/routes.json';
import { lineForSegment, mapsUrl } from '../lib/geo.js';
import { MODE_COLOR, MODE_LABEL, CATEGORY_COLOR, dayColor, dayInk } from '../lib/labels.js';
import { formatDuration, monthDayLabel } from '../lib/time.js';
import { formatAmount } from '../lib/money.js';

function markerColor(kinds) {
  if (kinds.has('lodging')) return CATEGORY_COLOR.lodging;
  if (kinds.has('attraction')) return CATEGORY_COLOR.attraction;
  return CATEGORY_COLOR.transport;
}

function collectPlaces(activities) {
  const map = new Map();
  const add = (point, activity, kind) => {
    if (!point?.placeId || point.lat == null) return;
    const current = map.get(point.placeId) || { ...point, kinds: new Set(), activities: [], dates: new Set() };
    current.kinds.add(kind);
    current.dates.add(activity.date);
    current.activities.push(activity);
    map.set(point.placeId, current);
  };
  for (const activity of activities) {
    if (activity.category === 'lodging' || activity.category === 'attraction') add(activity.place, activity, activity.category);
    if (activity.transport?.from) add(activity.transport.from, activity, 'hub');
    if (activity.transport?.to) add(activity.transport.to, activity, 'hub');
  }
  return [...map.values()];
}

export function MapPanel({ activities, segments, days = [], day, scope, onScope, highlightKeys, onPreview, onEditSegment, onSelectDay }) {
  const holder = useRef(null);
  const mapRef = useRef(null);
  const groupRef = useRef(null);
  const playRef = useRef(() => {});
  const previewRef = useRef(onPreview);
  previewRef.current = onPreview;
  const [legsOpen, setLegsOpen] = useState(true);
  const [frame, setFrame] = useState('anz');
  const [focusDate, setFocusDate] = useState(null);
  const visible = segments.filter((segment) => {
    if (scope === 'day') return segment.date === day.date;
    return !(segment.kind === 'connector' && (segment.distanceKm || 0) < 8);
  });

  useEffect(() => {
    const map = L.map(holder.current, { scrollWheelZoom: true, zoomControl: true });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 18,
    }).addTo(map);
    groupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(holder.current);
    return () => {
      playRef.current();
      observer.disconnect();
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const group = groupRef.current;
    if (!map || !group) return;
    group.clearLayers();
    const bounds = [];
    const ground = [];
    const focused = [];
    for (const segment of visible) {
      const line = lineForSegment(segment, routes);
      if (line.coords.length < 2) continue;
      const latlngs = line.coords.map(([lng, lat]) => [lat, lng]);
      const byDay = scope === 'trip';
      const style = byDay ? dayColor(segment.date) : (MODE_COLOR[segment.mode] || '#5E8A45');
      const dim = byDay && focusDate && segment.date !== focusDate;
      const path = L.polyline(latlngs, {
        color: !byDay && highlightKeys.includes(segment.key) ? '#A33C32' : style,
        weight: (byDay && focusDate === segment.date) || highlightKeys.includes(segment.key) ? 6 : 4,
        opacity: dim ? 0.15 : (segment.optional ? 0.55 : 0.92),
        dashArray: segment.optional || segment.mode === 'flight' ? '7 8' : (segment.mode === 'walk' ? '2 7' : null),
      }).addTo(group);
      path.bindPopup(`${monthDayLabel(segment.date)} ${segment.name}<br>${MODE_LABEL[segment.mode] || ''} · ${formatDuration(segment.durationMin)}`);
      latlngs.forEach((point) => bounds.push(point));
      if (segment.mode !== 'flight') ground.push(...latlngs);
      if (byDay && focusDate === segment.date) focused.push(...latlngs);
    }
    const placeList = collectPlaces(scope === 'day' ? activities.filter((item) => item.date === day.date) : activities);
    for (const place of placeList) {
      const dates = scope === 'trip' ? [...place.dates].sort() : [day.date];
      dates.forEach((date, index) => {
        if (scope === 'trip' && focusDate && date !== focusDate) return;
        const color = scope === 'trip' ? dayColor(date) : markerColor(place.kinds);
        const icon = L.divIcon({
          className: 'pin',
          html: `<span class="pin-dot" style="--c:${color}"></span>`,
          iconSize: [26, 26],
          iconAnchor: [13 - index * 7, 13],
        });
        const marker = L.marker([place.lat, place.lng], { icon, zIndexOffset: index }).addTo(group);
      const root = document.createElement('div');
      const title = document.createElement('strong');
      title.textContent = place.name;
      root.append(title);
      for (const activity of place.activities.filter((item) => item.date === date).slice(0, 6)) {
        const row = document.createElement('button');
        row.type = 'button';
        row.textContent = `${activity.start} ${activity.name}`;
        row.addEventListener('click', () => previewRef.current(activity));
        root.append(row);
      }
      marker.bindPopup(root);
        const point = [place.lat, place.lng];
        bounds.push(point);
        if (place.lat < -10) ground.push(point);
        if (scope === 'trip' && focusDate === date) focused.push(point);
      });
    }
    const fitThese = scope === 'trip' && focusDate && focused.length
      ? focused
      : (frame === 'all' ? bounds : (ground.length ? ground : bounds));
    if (fitThese.length) map.fitBounds(fitThese, { padding: [24, 24], maxZoom: 11 });
  }, [activities, segments, day, scope, highlightKeys, frame, focusDate]);

  function fit(kind) {
    setFrame(kind);
  }

  function previewPath() {
    playRef.current();
    const map = mapRef.current;
    const coords = visible.flatMap((segment) => (segment.mode === 'flight' ? [] : lineForSegment(segment, routes).coords));
    if (!map || coords.length < 2) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      map.fitBounds(coords.map(([lng, lat]) => [lat, lng]), { padding: [20, 20] });
      return;
    }
    const latlngs = coords.map(([lng, lat]) => L.latLng(lat, lng));
    const marker = L.circleMarker(latlngs[0], {
      radius: 7, color: '#3E3A39', weight: 2, fillColor: '#fff', fillOpacity: 1,
    }).addTo(map);
    const started = performance.now();
    let frameId = 0;
    const step = (now) => {
      const progress = Math.min(1, (now - started) / 7000);
      const index = Math.min(latlngs.length - 1, Math.floor(progress * (latlngs.length - 1)));
      marker.setLatLng(latlngs[index]);
      if (progress < 1) frameId = requestAnimationFrame(step);
    };
    frameId = requestAnimationFrame(step);
    playRef.current = () => {
      cancelAnimationFrame(frameId);
      marker.remove();
    };
  }

  return (
    <section className="map-card" data-testid={scope === 'day' ? 'day-map' : 'trip-map'}>
      <header className="map-head" style={scope === 'day' ? { background: dayColor(day.date), color: dayInk(day.date) } : undefined}>
        <div>
          <h2>{scope === 'day' ? `${day.title} · 每日地圖` : '全程大地圖'}</h2>
          <p>{scope === 'day' ? day.summary : '雪梨、奧克蘭、北島、渡輪、南島東岸到基督城。'}</p>
        </div>
        <div className="segmented">
          <button type="button" className={scope === 'trip' ? 'is-on' : ''} onClick={() => onScope('trip')}>全程</button>
          <button type="button" className={scope === 'day' ? 'is-on' : ''} onClick={() => onScope('day')}>每日</button>
        </div>
      </header>
      <div className="map-toolbar">
        {scope === 'day' ? (
          <>
            <button type="button" onClick={previewPath}>路徑預覽</button>
            <button type="button" onClick={() => fit('anz')}>整天概覽</button>
          </>
        ) : (
          <>
            <button type="button" onClick={() => fit('anz')}>澳紐範圍</button>
            <button type="button" onClick={() => fit('all')}>含國際航線</button>
          </>
        )}
      </div>
      {scope === 'trip' ? (
        <div className="day-legend" data-testid="day-legend">
          {days.map((item) => (
            <button
              key={item.date}
              type="button"
              className={focusDate === item.date ? 'is-on' : ''}
              style={{ '--day': dayColor(item.date) }}
              aria-pressed={focusDate === item.date}
              onClick={() => {
                const next = focusDate === item.date ? null : item.date;
                setFocusDate(next);
                setFrame(next ? 'focus' : 'anz');
                if (next) onSelectDay?.(item);
              }}
            >
              <i />
              {monthDayLabel(item.date)}
            </button>
          ))}
        </div>
      ) : (
        <div className="legend-row">
          {Object.entries(MODE_LABEL).map(([mode, label]) => (
            <span key={mode}><i style={{ background: MODE_COLOR[mode] }} />{label}</span>
          ))}
        </div>
      )}
      <div className="map-canvas" ref={holder} data-testid="map" />
      <section className="leg-panel">
        <button type="button" className="leg-toggle" aria-expanded={legsOpen} onClick={() => setLegsOpen((open) => !open)}>
          交通明細 {legsOpen ? '收合' : '展開'}
        </button>
        {legsOpen ? (
          <ul>
            {visible.map((segment) => {
              const line = lineForSegment(segment, routes);
              return (
                <li key={segment.id} className={highlightKeys.includes(segment.key) ? 'is-hot' : ''}>
                  <div>
                    <strong>{segment.name}</strong>
                    <small>{segment.optional ? '待決定 · ' : ''}{segment.source === 'estimated' ? '估算' : segment.source === 'manual' ? '手動' : '行程內'} · {MODE_LABEL[segment.mode]} · {formatDuration(segment.durationMin)}{segment.distanceKm != null ? ` · ${segment.distanceKm} 公里` : ''}</small>
                    {segment.warning ? <em>{segment.warning}</em> : null}
                    {line.reason ? <small>{line.reason}</small> : null}
                  </div>
                  <div className="leg-actions">
                    {segment.from && segment.to ? <a href={mapsUrl(segment.from, segment.to, segment.mode)} target="_blank" rel="noreferrer">Google 地圖</a> : null}
                    <button type="button" onClick={() => onEditSegment(segment)}>改這段</button>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : null}
      </section>
    </section>
  );
}

export function SegmentEditor({ segment, onClose, onSave }) {
  const [mode, setMode] = useState(segment.mode);
  const [durationMin, setDurationMin] = useState(segment.durationMin);
  const [amount, setAmount] = useState(segment.cost?.amount ?? '');
  const [currency, setCurrency] = useState(segment.cost?.currency || 'NZD');
  return (
    <div className="dialog-back" role="presentation" onMouseDown={onClose}>
      <form className="dialog" onMouseDown={(event) => event.stopPropagation()} onSubmit={(event) => {
        event.preventDefault();
        onSave({
          mode,
          durationMin: Math.max(15, Number(durationMin) || 15),
          cost: amount === '' ? null : { amount: Number(amount), currency, scope: 'group', status: 'estimated', note: '手動填的交通費' },
        });
      }}>
        <h3>改交通</h3>
        <p>{segment.name}</p>
        <label>方式
          <select value={mode} onChange={(event) => setMode(event.target.value)}>
            {Object.entries(MODE_LABEL).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
        </label>
        <label>時長（分）<input type="number" min="15" step="5" value={durationMin} onChange={(event) => setDurationMin(event.target.value)} /></label>
        <label>費用（可空白）<input type="number" min="0" step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} /></label>
        <label>幣別
          <select value={currency} onChange={(event) => setCurrency(event.target.value)}>
            {['NZD', 'AUD', 'USD', 'TWD'].map((code) => <option key={code}>{code}</option>)}
          </select>
        </label>
        {segment.cost ? <p className="muted">目前 {formatAmount(segment.cost.amount, segment.cost.currency)}</p> : null}
        <div className="row-actions">
          <button type="submit">儲存</button>
          <button type="button" onClick={onClose}>取消</button>
        </div>
      </form>
    </div>
  );
}
