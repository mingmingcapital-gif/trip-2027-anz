import assert from 'node:assert/strict';
import test from 'node:test';
import stays from '../src/data/sydney-stay.json' with { type: 'json' };
import fares from '../src/data/fare-table.json' with { type: 'json' };

test('住宿每人價格是兩晚總價除以 4', () => {
  const expected = {
    epping: 2667,
    kingsgrove: 2940,
    bankstown: 3173,
    mascot: 4300,
    chatswood: 4447,
    wentworth: 5171,
    millers: 5040,
    lidcombe: 23543,
  };
  for (const stay of stays.stays) {
    assert.equal(Math.round(stay.totalTwd / stays.adults), expected[stay.id]);
  }
  const sorted = [...stays.stays].sort((a, b) => a.totalTwd - b.totalTwd);
  assert.equal(sorted[0].id, 'epping');
  assert.equal(sorted.at(-1).id, 'lidcombe');
});

test('票價表只有一人價格，推薦方案在最上面', () => {
  assert.equal(fares.plans[0].recommended, true);
  assert.equal(fares.plans[0].total.usd, 2000);
  assert.equal(fares.plans[0].rows[1].twd, 31656);
  assert.equal(fares.plans[0].rows[1].usd, 1000);
  assert.equal(fares.plans[1].total.usd, 1626);
  assert.equal(fares.plans[1].total.twd, null);
  const raw = JSON.stringify(fares);
  assert.doesNotMatch(raw, /全團|四人總|group/);
  assert.equal(fares.plans.every((plan) => plan.total && plan.total.usd), true);
});
