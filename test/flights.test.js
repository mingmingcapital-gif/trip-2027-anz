import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import flights from '../src/data/flights.json' with { type: 'json' };
import { perPersonLabel, perPersonSavingsLabel } from '../src/lib/flights.js';

test('推薦列在最前面，而且只有一人價格', () => {
  assert.equal(flights.rows[0].recommended, true);
  assert.equal(flights.rows[0].name, '華航直飛雪梨來回（Trip.com）');
  assert.equal(flights.rows[0].perPersonUsd, 2000);
  assert.equal(flights.rows.filter((row) => row.recommended).length, 1);
  assert.equal(flights.rows.length, 4);
  const raw = JSON.stringify(flights);
  assert.doesNotMatch(raw, /全團|四人總|groupUsd|travelers/);
  for (const row of flights.rows) {
    assert.equal(typeof row.perPersonUsd, 'number');
    assert.match(perPersonLabel(row), /^約 US\$/);
    assert.doesNotMatch(perPersonLabel(row), /四人|全團/);
  }
  assert.match(perPersonSavingsLabel(flights.rows[0]), /一人少約 US\$290/);
  assert.match(flights.rows[0].stops, /31,656/);
  assert.match(flights.rows[0].stops, /14,842/);
  assert.match(flights.rows[0].cons, /120/);
});

test('機票頁元件不計算全團', () => {
  const source = readFileSync(new URL('../src/components/Flights.jsx', import.meta.url), 'utf8');
  assert.match(source, /推薦/);
  assert.doesNotMatch(source, /travelers|全團|四人/);
});
