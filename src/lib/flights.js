export function perPersonLabel(row) {
  const amount = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(row.perPersonUsd);
  return `約 US$${amount}`;
}

export function perPersonSavingsLabel(row) {
  if (!row.savingsPerPersonUsd) return '';
  const amount = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(row.savingsPerPersonUsd);
  return `一人少約 US$${amount}`;
}
