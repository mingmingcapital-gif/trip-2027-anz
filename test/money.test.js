import assert from 'node:assert/strict';
import test from 'node:test';
import { summarize } from '../src/lib/money.js';

test('先換算再加總，最後才取整', () => {
  const lines = [
    { amount: 0.4, currency: 'USD', scope: 'group', category: 'transport' },
    { amount: 0.4, currency: 'USD', scope: 'group', category: 'transport' },
  ];
  const rates = { twdPer: { USD: 1.4 } };
  const result = summarize(lines, rates, 4);
  assert.equal(result.rounded, Math.round(0.8 * 1.4));
  assert.notEqual(result.rounded, Math.round(0.4 * 1.4) + Math.round(0.4 * 1.4));
});

test('每人金額會先乘人數', () => {
  const lines = [{ amount: 58, currency: 'NZD', scope: 'person', category: 'other' }];
  const rates = { twdPer: { NZD: 10 } };
  const result = summarize(lines, rates, 4);
  assert.equal(result.byCurrency.NZD, 232);
  assert.equal(result.rounded, 2320);
});
