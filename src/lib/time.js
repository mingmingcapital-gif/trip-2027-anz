const formatters = new Map();

function formatter(timeZone) {
  let fmt = formatters.get(timeZone);
  if (!fmt) {
    fmt = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    formatters.set(timeZone, fmt);
  }
  return fmt;
}

export function pad(n) {
  return String(n).padStart(2, '0');
}

export function zonedParts(date, timeZone) {
  const bag = {};
  for (const part of formatter(timeZone).formatToParts(date)) {
    if (part.type !== 'literal') bag[part.type] = part.value;
  }
  let hour = Number(bag.hour);
  if (hour === 24) hour = 0;
  const minute = Number(bag.minute);
  const year = Number(bag.year);
  const month = Number(bag.month);
  const day = Number(bag.day);
  return {
    year,
    month,
    day,
    hour,
    minute,
    date: `${year}-${pad(month)}-${pad(day)}`,
    minutes: hour * 60 + minute,
  };
}

function zoneOffsetMs(instant, timeZone) {
  const parts = zonedParts(instant, timeZone);
  const asUtc = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, 0);
  return asUtc - instant.getTime();
}

/** Wall-clock date + HH:MM in a timezone, as a UTC Date. */
export function zonedToUtc(dateISO, hm, timeZone) {
  const [year, month, day] = dateISO.split('-').map(Number);
  const [hour, minute] = hm.split(':').map(Number);
  const wallAsUtc = new Date(Date.UTC(year, month - 1, day, hour, minute, 0));
  let utc = new Date(wallAsUtc.getTime() - zoneOffsetMs(wallAsUtc, timeZone));
  utc = new Date(wallAsUtc.getTime() - zoneOffsetMs(utc, timeZone));
  return utc;
}

export function nowClock(timeZone, instant = new Date()) {
  const parts = zonedParts(instant, timeZone);
  return {
    hhmm: `${pad(parts.hour)}:${pad(parts.minute)}`,
    minutes: parts.minutes,
    date: parts.date,
  };
}

export function formatHm(hm) {
  const [h, m] = hm.split(':');
  return `${h}:${m}`;
}

export function minutesToHm(total) {
  const day = Math.floor(total / (24 * 60));
  const mins = ((total % (24 * 60)) + 24 * 60) % (24 * 60);
  const hh = Math.floor(mins / 60);
  const mm = mins % 60;
  const label = `${pad(hh)}:${pad(mm)}`;
  return day > 0 ? `翌日 ${label}` : label;
}

export function formatDuration(min) {
  const n = Math.round(min);
  if (n < 60) return `${n} 分`;
  const h = Math.floor(n / 60);
  const m = n % 60;
  return m ? `${h} 小時 ${m} 分` : `${h} 小時`;
}

export function weekdayLabel(dateISO, timeZone) {
  const utc = zonedToUtc(dateISO, '12:00', timeZone);
  return new Intl.DateTimeFormat('zh-Hant', { timeZone, weekday: 'short' }).format(utc);
}

export function monthDayLabel(dateISO) {
  const [, month, day] = dateISO.split('-');
  return `${Number(month)}/${Number(day)}`;
}
