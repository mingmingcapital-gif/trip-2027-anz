import assert from 'node:assert/strict';
import test from 'node:test';
import trip from '../src/data/trip.json' with { type: 'json' };
import { hydrateActivities, deriveSegments, analyze } from '../src/lib/schedule.js';
import { findPrivacyIssues } from '../src/lib/privacy.js';
import { buildIcs } from '../src/lib/ics.js';

test('行程沒有重疊或遲到，也沒有個資', () => {
  const activities = hydrateActivities(trip.activities, trip.places, trip.days);
  const warnings = analyze(activities, deriveSegments(activities, []));
  assert.deepEqual(warnings, {});
  assert.deepEqual(findPrivacyIssues(trip), []);
  const ballet = activities.find((item) => item.id === 'act-ballet');
  const final = activities.find((item) => item.id === 'act-final');
  assert.equal(ballet.locked, true);
  assert.equal(ballet.start, '13:30');
  assert.equal(final.locked, true);
  assert.equal(final.start, '20:00');
  assert.equal(activities.find((item) => item.id === 'act-salome').optional, true);
  assert.equal(activities.some((item) => item.date === '2027-11-13' && /Salome/.test(item.name) && !item.optional), false);
  assert.equal(activities.find((item) => item.id === 'act-hobbiton').film.href.includes('hobbitontours.com'), true);
  assert.equal(activities.find((item) => item.id === 'act-weta').film.href.includes('wetaworkshop.com'), true);
  assert.equal(trip.checklist.some((item) => item.id === 'chk-hobbiton'), true);
  assert.equal(trip.checklist.some((item) => item.id === 'chk-weta'), true);
  const ics = buildIcs(activities);
  assert.match(ics, /DTSTART;TZID=Australia\/Sydney:20271113T133000/);
  assert.match(ics, /END:VCALENDAR/);
});
