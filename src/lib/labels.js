export const CATEGORY_LABEL = {
  attraction: '景點',
  food: '餐飲',
  lodging: '住宿',
  transport: '交通航班',
  other: '其他',
};

export const CATEGORY_COLOR = {
  attraction: '#F6D27A',
  food: '#F2A497',
  lodging: '#A8D3E6',
  transport: '#B9DAA5',
  other: '#DED2ED',
};

export const MODE_LABEL = {
  flight: '航班',
  drive: '自駕',
  ferry: '渡輪',
  walk: '步行',
  train: '火車',
};

export const MODE_COLOR = {
  flight: '#4C6A8A',
  drive: '#5E8A45',
  ferry: '#2F6F86',
  walk: '#C4963A',
  train: '#8C5D00',
};

export const DAY_COLORS = {
  '2027-11-11': '#C4512C',
  '2027-11-12': '#C89210',
  '2027-11-13': '#B4333A',
  '2027-11-14': '#2C6E8A',
  '2027-11-15': '#3E7D45',
  '2027-11-16': '#C45B86',
  '2027-11-17': '#6A4C93',
  '2027-11-18': '#C56A22',
  '2027-11-19': '#1F7A68',
  '2027-11-20': '#3A56A8',
  '2027-11-21': '#A35A32',
  '2027-11-22': '#7A3E78',
  '2027-11-23': '#5C7A28',
  '2027-11-24': '#B44A62',
  '2027-11-25': '#8A5A12',
  '2027-11-26': '#1F4E79',
};

export function dayColor(date) {
  return DAY_COLORS[date] || '#3E3A39';
}

export function dayInk(date) {
  const hex = dayColor(date).replace('#', '');
  const r = Number.parseInt(hex.slice(0, 2), 16);
  const g = Number.parseInt(hex.slice(2, 4), 16);
  const b = Number.parseInt(hex.slice(4, 6), 16);
  const luminance = (r * 299 + g * 587 + b * 114) / 1000;
  return luminance > 160 ? '#3E3A39' : '#FFFFFF';
}

export const STATUS_LABEL = {
  quoted: '已查價',
  official: '官方公開',
  estimated: '估算',
  unconfirmed: '待確認',
};

export const SCOPE_LABEL = {
  person: '每人',
  vehicle: '每車',
  group: '全團',
};

export const CURRENCY_LABEL = {
  USD: '美元',
  AUD: '澳幣',
  NZD: '紐幣',
  TWD: '新台幣',
};

export const ZONE_LABEL = {
  'Australia/Sydney': '雪梨',
  'Pacific/Auckland': '紐西蘭',
  'Asia/Taipei': '台北',
};
