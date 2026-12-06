const R = 6371;

function rad(d) {
  return (d * Math.PI) / 180;
}

function deg(r) {
  return (r * 180) / Math.PI;
}

export function haversine(a, b) {
  if (!a || !b || a.lat == null || b.lat == null || a.lng == null || b.lng == null) return null;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const s1 = Math.sin(dLat / 2);
  const s2 = Math.sin(dLng / 2);
  const h = s1 * s1 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * s2 * s2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function greatCircle(a, b, steps = 72) {
  const φ1 = rad(a.lat);
  const λ1 = rad(a.lng);
  const φ2 = rad(b.lat);
  const λ2 = rad(b.lng);
  const d = 2 * Math.asin(Math.sqrt(
    Math.sin((φ2 - φ1) / 2) ** 2 +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin((λ2 - λ1) / 2) ** 2,
  ));
  if (d === 0) return [[a.lng, a.lat], [b.lng, b.lat]];
  const coords = [];
  for (let i = 0; i <= steps; i += 1) {
    const f = i / steps;
    const A = Math.sin((1 - f) * d) / Math.sin(d);
    const B = Math.sin(f * d) / Math.sin(d);
    const x = A * Math.cos(φ1) * Math.cos(λ1) + B * Math.cos(φ2) * Math.cos(λ2);
    const y = A * Math.cos(φ1) * Math.sin(λ1) + B * Math.cos(φ2) * Math.sin(λ2);
    const z = A * Math.sin(φ1) + B * Math.sin(φ2);
    const φ = Math.atan2(z, Math.sqrt(x * x + y * y));
    const λ = Math.atan2(y, x);
    coords.push([Number(deg(λ).toFixed(5)), Number(deg(φ).toFixed(5))]);
  }
  return coords;
}

export function mapsUrl(from, to, mode) {
  const travel = { drive: 'driving', walk: 'walking', train: 'transit' }[mode] || '';
  const url = new URL('https://www.google.com/maps/dir/');
  url.searchParams.set('api', '1');
  url.searchParams.set('origin', `${from.lat},${from.lng}`);
  url.searchParams.set('destination', `${to.lat},${to.lng}`);
  if (travel) url.searchParams.set('travelmode', travel);
  return url.toString();
}

export function lineForSegment(segment, routeBook) {
  const entry = segment.geometryKey ? routeBook?.lines?.[segment.geometryKey] : null;
  const quality = segment.geometryKey ? routeBook?.quality?.[segment.geometryKey] : null;
  if (entry?.length > 1) {
    return {
      coords: entry,
      quality: quality || 'stored',
      reason: quality === 'schematic'
        ? schematicReason(segment.mode)
        : (quality === 'osrm' ? '道路線形來自公開 OSRM 簡化路線，不含即時路況。' : ''),
    };
  }
  if (segment.mode === 'flight' && segment.from && segment.to) {
    return {
      coords: greatCircle(segment.from, segment.to),
      quality: 'schematic',
      reason: '航班以大圓弧示意，不代表實際航路或轉機點。',
    };
  }
  if (segment.from && segment.to) {
    const long = (segment.distanceKm || 0) > 15;
    return {
      coords: [[segment.from.lng, segment.from.lat], [segment.to.lng, segment.to.lat]],
      quality: long ? 'missing' : 'short',
      reason: long
        ? '這段沒有預先做好的道路線形，圖上是直線。'
        : '短距離以直線連接。',
    };
  }
  return { coords: [], quality: 'missing', reason: '沒有座標，無法畫線。' };
}

function schematicReason(mode) {
  if (mode === 'ferry') return '渡輪是示意折線，不是官方航路。';
  if (mode === 'train') return '列車是示意折線。決賽日請依 Transport for NSW。';
  if (mode === 'flight') return '航班以大圓弧示意，不代表實際航路或轉機點。';
  return '這段線形是示意。';
}
