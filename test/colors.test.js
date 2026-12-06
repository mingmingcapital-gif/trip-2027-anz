import assert from 'node:assert/strict';
import test from 'node:test';
import { DAY_COLORS, dayColor } from '../src/lib/labels.js';

test('11/11 到 11/26 每天顏色都不一樣', () => {
  const dates = Object.keys(DAY_COLORS);
  assert.deepEqual(dates[0], '2027-11-11');
  assert.deepEqual(dates.at(-1), '2027-11-26');
  assert.equal(dates.length, 16);
  assert.equal(new Set(Object.values(DAY_COLORS)).size, 16);
  for (const date of dates) assert.equal(dayColor(date), DAY_COLORS[date]);
});
