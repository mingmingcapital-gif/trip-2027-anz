import { haversine } from './geo.js';
import { zonedToUtc } from './time.js';

export function activityInterval(activity) {
  const start = zonedToUtc(activity.date, activity.start, activity.timezone);
  const end = new Date(start.getTime() + activity.durationMin * 60000);
  return { start, end };
}

export function sortActivities(activities) {
  return [...activities].sort((a, b) => {
    const diff = activityInterval(a).start - activityInterval(b).start;
    if (diff) return diff;
    return a.id.localeCompare(b.id);
  });
}

export function startPoint(activity) {
  if (activity.transport?.from) return activity.transport.from;
  if (activity.place) return activity.place;
  return null;
}

export function endPoint(activity) {
  if (activity.transport?.to) return activity.transport.to;
  if (activity.place) return activity.place;
  return null;
}

export function estimateLeg(km, from, to) {
  const ids = [from?.placeId, to?.placeId];
  const stadiumHop = ids.includes('place-stadium') && (ids.includes('place-opera') || ids.includes('place-syd-hotel') || ids.includes('place-syd-airport'));
  if (stadiumHop && km >= 1.6) {
    return { mode: 'train', durationMin: Math.max(35, Math.round((km / 32) * 60)) };
  }
  if (km < 1.6) {
    return { mode: 'walk', durationMin: Math.max(8, Math.round((km / 4.5) * 60)) };
  }
  return { mode: 'drive', durationMin: Math.max(10, Math.round((km / 68) * 60) + 4) };
}

function needsConnector(a, b) {
  if (a.date !== b.date) return false;
  const from = endPoint(a);
  const to = startPoint(b);
  if (!from || !to || from.lat == null || to.lat == null) return false;
  if (from.placeId && from.placeId === to.placeId) return false;
  const km = haversine(from, to);
  if (km == null || km < 0.15) return false;
  return true;
}

function round1(km) {
  return Math.round(km * 10) / 10;
}

export function deriveSegments(activities, overrides = []) {
  const sorted = sortActivities(activities);
  const overrideByKey = new Map(overrides.map((item) => [item.key, item]));
  const segments = [];

  for (const activity of sorted) {
    const from = activity.transport?.from;
    const to = activity.transport?.to;
    if (!from || !to) continue;
    const km = haversine(from, to);
    segments.push({
      id: `seg-${activity.id}`,
      key: `act:${activity.id}`,
      kind: 'activity',
      activityId: activity.id,
      date: activity.date,
      mode: activity.transport.mode,
      durationMin: activity.durationMin,
      distanceKm: km == null ? null : round1(km),
      manual: false,
      estimated: false,
      source: 'itinerary',
      from,
      to,
      geometryKey: `${from.placeId}|${to.placeId}|${activity.transport.mode}`,
      cost: activity.cost,
      optional: Boolean(activity.optional),
      locked: Boolean(activity.locked),
      name: activity.name,
      icons: activity.transport.icons || [activity.transport.mode],
    });
  }

  const chain = sorted.filter((item) => !item.optional);
  for (let i = 0; i < chain.length - 1; i += 1) {
    const a = chain[i];
    const b = chain[i + 1];
    if (!needsConnector(a, b)) continue;
    const from = endPoint(a);
    const to = startPoint(b);
    const km = haversine(from, to);
    const key = `${a.id}__${b.id}`;
    const estimate = estimateLeg(km, from, to);
    const override = overrideByKey.get(key);
    const mode = override?.mode || estimate.mode;
    segments.push({
      id: `seg-${key}`,
      key,
      kind: 'connector',
      fromActivityId: a.id,
      toActivityId: b.id,
      date: b.date,
      mode,
      durationMin: override?.durationMin ?? estimate.durationMin,
      distanceKm: round1(km),
      manual: Boolean(override?.manual),
      estimated: !override?.manual,
      source: override?.manual ? 'manual' : 'estimated',
      from,
      to,
      geometryKey: `${from.placeId}|${to.placeId}|${mode}`,
      cost: override?.cost || null,
      optional: Boolean(a.optional && b.optional),
      locked: false,
      name: `${from.name} → ${to.name}`,
      icons: [mode],
      warning: null,
    });
  }

  return segments;
}

export function analyze(activities, segments) {
  const warnings = {};
  const add = (id, warning) => {
    const list = warnings[id] || [];
    if (!list.some((item) => item.type === warning.type && item.text === warning.text)) list.push(warning);
    warnings[id] = list;
  };
  const sorted = sortActivities(activities);
  for (let i = 0; i < sorted.length; i += 1) {
    const a = activityInterval(sorted[i]);
    for (let j = i + 1; j < sorted.length; j += 1) {
      const b = activityInterval(sorted[j]);
      if (b.start >= a.end) break;
      if (Boolean(sorted[i].optional) !== Boolean(sorted[j].optional)) continue;
      if (b.start < a.end && a.start < b.end) {
        add(sorted[i].id, { type: 'overlap', text: '時間重疊' });
        add(sorted[j].id, { type: 'overlap', text: '時間重疊' });
      }
    }
  }
  for (const segment of segments) {
    if (segment.kind !== 'connector') continue;
    const from = activities.find((item) => item.id === segment.fromActivityId);
    const to = activities.find((item) => item.id === segment.toActivityId);
    if (!from || !to) continue;
    const gap = (activityInterval(to).start - activityInterval(from).end) / 60000;
    if (gap < segment.durationMin - 1) {
      const late = Math.round(segment.durationMin - gap);
      const text = `可能遲到 ${late} 分`;
      segment.warning = text;
      add(to.id, { type: 'late', text, segmentId: segment.id });
    }
  }
  return warnings;
}

export function affectedSegmentKeys(before, after, activityId) {
  const keys = new Set();
  const touch = (segment) => segment.activityId === activityId
    || segment.fromActivityId === activityId
    || segment.toActivityId === activityId;
  for (const segment of [...before, ...after]) {
    if (touch(segment)) keys.add(segment.key);
  }
  return [...keys];
}

export function hydrateActivities(activities, places, days) {
  const placeById = Object.fromEntries(places.map((place) => [place.id, place]));
  const dayById = Object.fromEntries(days.map((day) => [day.id, day]));
  return activities.map((activity) => {
    const day = dayById[activity.dayId];
    const place = activity.placeId ? placeById[activity.placeId] : null;
    const point = (placeId) => {
      const found = placeById[placeId];
      if (!found) return null;
      return { placeId, name: found.name, lat: found.lat, lng: found.lng, address: found.address };
    };
    return {
      ...activity,
      timezone: activity.timezone || day?.timezone,
      place: place ? { placeId: place.id, name: place.name, lat: place.lat, lng: place.lng, address: place.address, kind: place.kind } : null,
      transport: activity.transport ? {
        ...activity.transport,
        from: point(activity.transport.fromPlaceId),
        to: point(activity.transport.toPlaceId),
      } : null,
    };
  });
}
