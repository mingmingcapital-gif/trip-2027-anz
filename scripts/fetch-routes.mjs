import { readFile, writeFile } from 'node:fs/promises';

const trip = JSON.parse(await readFile(new URL('../src/data/trip.json', import.meta.url), 'utf8'));
const places = Object.fromEntries(trip.places.map((place) => [place.id, place]));

const drives = [
  ['place-syd-hotel', 'place-syd-airport'],
  ['place-akl-airport', 'place-akl-hotel'],
  ['place-akl-hotel', 'place-hobbiton'],
  ['place-hobbiton', 'place-rotorua'],
  ['place-hobbiton', 'place-waitomo'],
  ['place-waitomo', 'place-rotorua'],
  ['place-rotorua', 'place-huka'],
  ['place-huka', 'place-taupo'],
  ['place-taupo', 'place-desert'],
  ['place-desert', 'place-mangawhero'],
  ['place-desert', 'place-wellington'],
  ['place-wellington', 'place-weta'],
  ['place-weta', 'place-mtvic'],
  ['place-wellington', 'place-ferry-wlg'],
  ['place-ferry-pic', 'place-kaikoura'],
  ['place-kaikoura', 'place-chch'],
  ['place-chch', 'place-tekapo'],
  ['place-chch', 'place-mt-sunday'],
  ['place-tekapo', 'place-pukaki'],
  ['place-pukaki', 'place-tekapo'],
  ['place-pukaki', 'place-cook'],
  ['place-cook', 'place-tekapo'],
  ['place-tekapo', 'place-elephant'],
  ['place-elephant', 'place-oamaru'],
  ['place-oamaru', 'place-chc-airport'],
];

const lines = {};
const quality = {};

async function osrm(fromId, toId) {
  const from = places[fromId];
  const to = places[toId];
  const url = `https://router.project-osrm.org/route/v1/driving/${from.lng},${from.lat};${to.lng},${to.lat}?overview=simplified&geometries=geojson`;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${fromId} ${response.status}`);
  const body = await response.json();
  if (body.code !== 'Ok') throw new Error(`${fromId} ${body.code}`);
  const coords = body.routes[0].geometry.coordinates.map(([lng, lat]) => [
    Number(lng.toFixed(5)),
    Number(lat.toFixed(5)),
  ]);
  const km = body.routes[0].distance / 1000;
  const min = Math.round(body.routes[0].duration / 60);
  return { coords, km: Math.round(km), min };
}

for (const [fromId, toId] of drives) {
  const key = `${fromId}|${toId}|drive`;
  const route = await osrm(fromId, toId);
  lines[key] = route.coords;
  quality[key] = 'osrm';
  console.log(`${key} ${route.km} km, ${route.min} min, ${route.coords.length} pts`);
  await new Promise((resolve) => setTimeout(resolve, 250));
}

lines['place-opera|place-stadium|train'] = [
  [151.2153, -33.8568],
  [151.2108, -33.861],
  [151.2066, -33.8825],
  [151.18, -33.884],
  [151.094, -33.8715],
  [151.0453, -33.8636],
  [151.069, -33.8465],
  [151.0634, -33.8471],
];
quality['place-opera|place-stadium|train'] = 'schematic';

lines['place-stadium|place-syd-hotel|train'] = [
  [151.0634, -33.8471],
  [151.069, -33.8465],
  [151.0453, -33.8636],
  [151.094, -33.8715],
  [151.2066, -33.8825],
  [151.2108, -33.861],
  [151.2084, -33.8587],
];
quality['place-stadium|place-syd-hotel|train'] = 'schematic';

lines['place-syd-airport|place-syd-hotel|train'] = [
  [151.1753, -33.9399],
  [151.19, -33.923],
  [151.2066, -33.8825],
  [151.2108, -33.861],
  [151.2084, -33.8587],
];
quality['place-syd-airport|place-syd-hotel|train'] = 'schematic';

lines['place-syd-hotel|place-syd-airport|train'] = [
  [151.2084, -33.8587],
  [151.2108, -33.861],
  [151.2066, -33.8825],
  [151.19, -33.923],
  [151.1753, -33.9399],
];
quality['place-syd-hotel|place-syd-airport|train'] = 'schematic';

lines['place-ferry-wlg|place-ferry-pic|ferry'] = [
  [174.7895, -41.2575],
  [174.81, -41.3],
  [174.84, -41.35],
  [174.62, -41.42],
  [174.35, -41.34],
  [174.22, -41.24],
  [174.08, -41.26],
  [174.0058, -41.2872],
];
quality['place-ferry-wlg|place-ferry-pic|ferry'] = 'schematic';

const book = {
  fetchedAt: '2026-12-06',
  drivingSource: 'https://router.project-osrm.org 公開路線，overview=simplified。不含即時路況，也沒有使用任何金鑰。',
  lines,
  quality,
};

await writeFile(new URL('../src/data/routes.json', import.meta.url), JSON.stringify(book));
console.log('wrote routes', Object.keys(lines).length);
