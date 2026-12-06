import { zonedParts, zonedToUtc, pad } from './time.js';

const ZONES = {
  'Australia/Sydney': `BEGIN:VTIMEZONE\r
TZID:Australia/Sydney\r
BEGIN:DAYLIGHT\r
DTSTART:19701004T020000\r
RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=1SU\r
TZOFFSETFROM:+1000\r
TZOFFSETTO:+1100\r
TZNAME:AEDT\r
END:DAYLIGHT\r
BEGIN:STANDARD\r
DTSTART:19700405T030000\r
RRULE:FREQ=YEARLY;BYMONTH=4;BYDAY=1SU\r
TZOFFSETFROM:+1100\r
TZOFFSETTO:+1000\r
TZNAME:AEST\r
END:STANDARD\r
END:VTIMEZONE`,
  'Pacific/Auckland': `BEGIN:VTIMEZONE\r
TZID:Pacific/Auckland\r
BEGIN:DAYLIGHT\r
DTSTART:19700927T020000\r
RRULE:FREQ=YEARLY;BYMONTH=9;BYDAY=-1SU\r
TZOFFSETFROM:+1200\r
TZOFFSETTO:+1300\r
TZNAME:NZDT\r
END:DAYLIGHT\r
BEGIN:STANDARD\r
DTSTART:19700405T030000\r
RRULE:FREQ=YEARLY;BYMONTH=4;BYDAY=1SU\r
TZOFFSETFROM:+1300\r
TZOFFSETTO:+1200\r
TZNAME:NZST\r
END:STANDARD\r
END:VTIMEZONE`,
  'Asia/Taipei': `BEGIN:VTIMEZONE\r
TZID:Asia/Taipei\r
BEGIN:STANDARD\r
DTSTART:19700101T000000\r
TZOFFSETFROM:+0800\r
TZOFFSETTO:+0800\r
TZNAME:CST\r
END:STANDARD\r
END:VTIMEZONE`,
};

function esc(text) {
  return String(text || '')
    .replace(/\\/g, '\\\\')
    .replace(/\r\n|\n|\r/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

function fold(line) {
  const encoder = new TextEncoder();
  if (encoder.encode(line).length <= 75) return line;
  const chars = [...line];
  let current = '';
  const parts = [];
  for (const ch of chars) {
    const next = current + ch;
    if (encoder.encode(next).length > 73 && current) {
      parts.push(current);
      current = ch;
    } else {
      current = next;
    }
  }
  if (current) parts.push(current);
  return parts.map((part, index) => (index === 0 ? part : ` ${part}`)).join('\r\n');
}

function stamp(parts) {
  return `${parts.year}${pad(parts.month)}${pad(parts.day)}T${pad(parts.hour)}${pad(parts.minute)}00`;
}

export function buildIcs(activities, { name = '2027 澳紐兩週' } = {}) {
  const zones = new Set(activities.map((item) => item.timezone).filter((zone) => ZONES[zone]));
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//trip-2027-anz//ZH-Hant//',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${esc(name)}`,
  ];
  for (const zone of zones) lines.push(ZONES[zone]);
  const now = new Date();
  const dtstamp = `${now.getUTCFullYear()}${pad(now.getUTCMonth() + 1)}${pad(now.getUTCDate())}T${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}${pad(now.getUTCSeconds())}Z`;
  for (const activity of activities) {
    if (!activity.date || !activity.start || !activity.timezone || !ZONES[activity.timezone]) continue;
    const startUtc = zonedToUtc(activity.date, activity.start, activity.timezone);
    const endUtc = new Date(startUtc.getTime() + activity.durationMin * 60000);
    const summary = `${activity.optional ? '（待決定）' : ''}${activity.name}`;
    const description = [activity.notes, activity.place?.address].filter(Boolean).join('\\n');
    const location = activity.place?.name || activity.transport?.to?.name || '';
    lines.push([
      'BEGIN:VEVENT',
      `UID:${activity.id}@trip-2027-anz`,
      `DTSTAMP:${dtstamp}`,
      `DTSTART;TZID=${activity.timezone}:${stamp(zonedParts(startUtc, activity.timezone))}`,
      `DTEND;TZID=${activity.timezone}:${stamp(zonedParts(endUtc, activity.timezone))}`,
      `SUMMARY:${esc(summary)}`,
      description ? `DESCRIPTION:${esc(description)}` : '',
      location ? `LOCATION:${esc(location)}` : '',
      'END:VEVENT',
    ].filter(Boolean).join('\r\n'));
  }
  lines.push('END:VCALENDAR');
  return `${lines.map((line) => line.split('\r\n').map(fold).join('\r\n')).join('\r\n')}\r\n`;
}
