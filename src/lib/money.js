import { CURRENCY_LABEL } from './labels.js';

export function lineMultiplier(scope, travelers) {
  return scope === 'person' ? travelers : 1;
}

export function isPriced(cost) {
  return Boolean(cost && cost.amount != null && cost.amount !== '' && !Number.isNaN(Number(cost.amount)));
}

export function collectLines(activities, expenses, { includeOptional = false } = {}) {
  const lines = [];
  for (const activity of activities) {
    if (!isPriced(activity.cost)) continue;
    if (activity.optional && !includeOptional) continue;
    lines.push({
      id: activity.id,
      name: activity.name,
      category: activity.category,
      amount: Number(activity.cost.amount),
      currency: activity.cost.currency,
      scope: activity.cost.scope || 'group',
      status: activity.cost.status || 'unconfirmed',
      note: activity.cost.note || '',
      optional: Boolean(activity.optional),
      source: 'activity',
    });
  }
  for (const expense of expenses) {
    if (!isPriced(expense)) continue;
    if (expense.optional && !includeOptional) continue;
    lines.push({
      id: expense.id,
      name: expense.name,
      category: expense.category === 'admin' ? 'other' : expense.category,
      amount: Number(expense.amount),
      currency: expense.currency,
      scope: expense.scope || 'group',
      status: expense.status || 'unconfirmed',
      note: expense.note || '',
      optional: Boolean(expense.optional),
      source: 'expense',
    });
  }
  return lines;
}

export function unpricedItems(activities, expenses, { includeOptional = false } = {}) {
  const items = [];
  for (const activity of activities) {
    if (activity.optional && !includeOptional) continue;
    if (!activity.cost || isPriced(activity.cost)) continue;
    items.push({
      id: activity.id,
      name: activity.name,
      category: activity.category,
      note: activity.cost?.note || activity.notes || '',
      optional: Boolean(activity.optional),
      status: activity.cost?.status || 'unconfirmed',
    });
  }
  for (const expense of expenses) {
    if (expense.optional && !includeOptional) continue;
    if (isPriced(expense)) continue;
    items.push({
      id: expense.id,
      name: expense.name,
      category: expense.category === 'admin' ? 'other' : expense.category,
      note: expense.note || '',
      optional: Boolean(expense.optional),
      status: expense.status || 'unconfirmed',
    });
  }
  return items;
}

/**
 * Sum each currency (after per-person / per-vehicle multipliers), convert each
 * currency total, add those TWD amounts, then round once to an integer.
 */
export function summarize(lines, rates, travelers) {
  const byCurrency = {};
  for (const line of lines) {
    const mult = lineMultiplier(line.scope, travelers);
    byCurrency[line.currency] = (byCurrency[line.currency] || 0) + line.amount * mult;
  }
  const twdPer = rates?.twdPer || {};
  const converted = {};
  const missingRates = [];
  let exact = 0;
  for (const [currency, amount] of Object.entries(byCurrency)) {
    const rate = currency === 'TWD' ? 1 : twdPer[currency];
    if (rate == null || Number.isNaN(Number(rate))) {
      missingRates.push(currency);
      continue;
    }
    const twd = amount * Number(rate);
    converted[currency] = twd;
    exact += twd;
  }
  const byCategory = {};
  for (const line of lines) {
    const rate = line.currency === 'TWD' ? 1 : twdPer[line.currency];
    if (rate == null || Number.isNaN(Number(rate))) continue;
    const twd = line.amount * lineMultiplier(line.scope, travelers) * Number(rate);
    byCategory[line.category] = (byCategory[line.category] || 0) + twd;
  }
  return {
    byCurrency,
    converted,
    byCategory,
    exact,
    rounded: Math.round(exact),
    missingRates,
  };
}

export function formatAmount(amount, currency) {
  if (amount == null || Number.isNaN(Number(amount))) return '待確認';
  const value = Number(amount);
  const digits = Math.abs(value - Math.round(value)) < 0.001 ? 0 : 2;
  const formatted = new Intl.NumberFormat('zh-Hant', {
    minimumFractionDigits: digits,
    maximumFractionDigits: 2,
  }).format(value);
  return `${CURRENCY_LABEL[currency] || currency} ${formatted}`;
}

export function formatTwd(amount) {
  return `新台幣 ${new Intl.NumberFormat('zh-Hant', { maximumFractionDigits: 0 }).format(amount)}`;
}
