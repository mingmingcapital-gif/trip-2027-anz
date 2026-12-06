import assert from 'node:assert/strict';
import test from 'node:test';
import { zonedToUtc, formatDuration } from '../src/lib/time.js';

test('十一月的雪梨、紐西蘭、台北時差', () => {
  assert.equal(zonedToUtc('2027-11-14', '11:50', 'Australia/Sydney').toISOString(), '2027-11-14T00:50:00.000Z');
  assert.equal(zonedToUtc('2027-11-14', '17:00', 'Pacific/Auckland').toISOString(), '2027-11-14T04:00:00.000Z');
  assert.equal(zonedToUtc('2027-11-11', '23:50', 'Asia/Taipei').toISOString(), '2027-11-11T15:50:00.000Z');
});

test('時長不滿一小時用分，滿一小時用時分', () => {
  assert.equal(formatDuration(45), '45 分');
  assert.equal(formatDuration(60), '1 小時');
  assert.equal(formatDuration(90), '1 小時 30 分');
});
