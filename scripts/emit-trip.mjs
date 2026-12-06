import { writeFile } from 'node:fs/promises';
import { hydrateActivities, deriveSegments, analyze } from '../src/lib/schedule.js';

const place = (id, name, address, lng, lat, kind) => ({ id, name, address, lng, lat, kind });
const places = [
  place('place-tpe', '台北桃園機場 TPE', '台灣桃園國際機場', 121.2342, 25.0797, 'hub'),
  place('place-syd-airport', '雪梨機場 SYD', 'Sydney Airport (SYD)', 151.1753, -33.9399, 'hub'),
  place('place-syd-hotel', '雪梨市中心／環形碼頭一帶', 'Circular Quay／The Rocks 一帶（尚未訂房，不是特定旅館）', 151.2084, -33.8587, 'lodging'),
  place('place-opera', '雪梨歌劇院', 'Sydney Opera House, Bennelong Point', 151.2153, -33.8568, 'attraction'),
  place('place-stadium', 'Stadium Australia', 'Accor Stadium, Sydney Olympic Park', 151.0634, -33.8471, 'attraction'),
  place('place-akl-airport', '奧克蘭機場 AKL', 'Auckland Airport (AKL)', 174.785, -37.0082, 'hub'),
  place('place-akl-hotel', '奧克蘭市區', '奧克蘭市區（尚未訂房）', 174.7633, -36.8485, 'lodging'),
  place('place-hobbiton', '哈比村 Hobbiton', 'Hobbiton Movie Set, Matamata', 175.680909, -37.8579455, 'attraction'),
  place('place-waitomo', '懷托摩螢火蟲洞穴', 'Waitomo Glowworm Caves', 175.1117, -38.2607, 'attraction'),
  place('place-rotorua', '羅托魯瓦', '羅托魯瓦市區（尚未訂房）', 176.2497, -38.1368, 'lodging'),
  place('place-tepuia', 'Te Puia', 'Te Puia, Rotorua（或改 Whakarewarewa）', 176.2542, -38.1635, 'attraction'),
  place('place-redwood', '羅托魯瓦紅木森林', 'Whakarewarewa Forest', 176.2705, -38.1578, 'attraction'),
  place('place-huka', '胡卡瀑布', 'Huka Falls, Taupō', 176.0894, -38.6496, 'attraction'),
  place('place-taupo', '陶波', '陶波市區（尚未訂房）', 176.0702, -38.6857, 'lodging'),
  place('place-taupo-lake', '陶波湖畔', '陶波湖畔', 176.069, -38.692, 'attraction'),
  place('place-desert', '沙漠公路眺望 Ngauruhoe', 'SH1 沙漠公路路旁（Rangipō 一帶，遠眺用，不是登山口）', 175.741517, -39.221103, 'attraction'),
  place('place-mangawhero', '曼加威羅瀑布', 'Mangawhero Falls, Ohakune Mountain Road', 175.5026284, -39.3197204, 'attraction'),
  place('place-kaitoke', 'Kaitoke 區域公園', 'Kaitoke Regional Park（瑞文德爾取景一帶）', 175.1934321, -41.0563737, 'attraction'),
  place('place-wellington', '威靈頓市區', '威靈頓市區（尚未訂房）', 174.7762, -41.2866, 'lodging'),
  place('place-tepapa', 'Te Papa', 'Te Papa Tongarewa, Wellington', 174.7821, -41.2905, 'attraction'),
  place('place-weta', 'Wētā Workshop', 'Wētā Workshop, Park Road, Miramar', 174.8224866, -41.3081533, 'attraction'),
  place('place-mtvic', '維多利亞山觀景台', 'Mount Victoria Lookout, Wellington', 174.7943249, -41.2960371, 'attraction'),
  place('place-ferry-wlg', '威靈頓渡輪站', 'Interislander 威靈頓碼頭一帶（示意位置）', 174.7895, -41.2575, 'hub'),
  place('place-ferry-pic', '皮克頓渡輪站', 'Picton ferry terminal', 174.0058, -41.2872, 'hub'),
  place('place-kaikoura', '凱庫拉', '凱庫拉市區（尚未訂房）', 173.6814, -42.4008, 'lodging'),
  place('place-chch', '基督城市區', '基督城市區（尚未訂房）', 172.6362, -43.5321, 'lodging'),
  place('place-mt-sunday', '伊多拉斯 Mt Sunday', 'Mount Sunday, Hakatere Conservation Park', 170.8928853, -43.5478217, 'attraction'),
  place('place-tekapo', '蒂卡波', '蒂卡波（尚未訂房）', 170.4764, -44.0044, 'lodging'),
  place('place-church', '好牧羊人教堂', 'Church of the Good Shepherd, Lake Tekapo', 170.4772, -44.004, 'attraction'),
  place('place-pukaki', '普卡基湖觀景', 'Tekapo–Twizel Road 湖岸公路一帶', 170.159532, -44.175716, 'attraction'),
  place('place-cook', '庫克山村', 'Aoraki / Mount Cook Village', 170.0974, -43.734, 'attraction'),
  place('place-elephant', '丹特隆象岩', 'Elephant Rocks, Duntroon', 170.6558271, -44.894204, 'attraction'),
  place('place-oamaru', '奧馬魯', '奧馬魯市區（尚未訂房）', 170.9704, -45.0975, 'lodging'),
  place('place-penguin', '奧馬魯企鵝灘', '海邊企鵝觀看點（時段待查）', 170.9785, -45.1055, 'attraction'),
  place('place-chc-airport', '基督城機場 CHC', 'Christchurch Airport (CHC) 一帶', 172.532, -43.489, 'hub'),
];

const day = (id, date, timezone, title, city, glyph, glyphLabel, summary) => ({
  id, date, timezone, title, city, glyph, glyphLabel, summary,
});
const days = [
  day('day-20271111', '2027-11-11', 'Asia/Taipei', '台北出發', '台北', 'depart', '起飛日：飛機', '晚上華航直飛。這班尚未訂位。'),
  day('day-20271112', '2027-11-12', 'Australia/Sydney', '抵雪梨', '雪梨', 'arrive', '抵達日：飛機', '中午前後抵雪梨。園區散步即可，導覽與芭蕾留到明天。《Salome》可看可不看。'),
  day('day-20271113', '2027-11-13', 'Australia/Sydney', '決賽日', '雪梨', 'final', '決賽日：橄欖球與雪梨歌劇院', '下午芭蕾鎖定，晚上決賽鎖定。不要排 19:00 的《Salome》。'),
  day('day-20271114', '2027-11-14', 'Australia/Sydney', '飛往奧克蘭', '雪梨／奧克蘭', 'flight', '飛往奧克蘭的飛機', '上午是雪梨時間，下午起是紐西蘭時間，快 2 小時。時間軸對齊雪梨。'),
  day('day-20271115', '2027-11-15', 'Pacific/Auckland', '哈比村到羅托魯瓦', '馬塔馬塔／羅托魯瓦', 'hobbit', '哈比村圓門', '預設去哈比村再進羅托魯瓦。懷托摩改為可選，不要和直達路線同時算進同一段時間。'),
  day('day-20271116', '2027-11-16', 'Pacific/Auckland', '羅托魯瓦', '羅托魯瓦', 'steam', '羅托魯瓦地熱', '地熱與毛利文化，熱門場次要早訂。續住，不換城。'),
  day('day-20271117', '2027-11-17', 'Pacific/Auckland', '陶波', '陶波', 'lake', '陶波湖與瀑布', '車程短。不把湯加里羅橫貫排進今天。'),
  day('day-20271118', '2027-11-18', 'Pacific/Auckland', '南下威靈頓', '沙漠公路／威靈頓', 'volcano', '沙漠公路上的火山', '全程最長的一天。沙漠公路可遠眺 Ngauruhoe。瀑布與瑞文德爾是可選岔路。'),
  day('day-20271119', '2027-11-19', 'Pacific/Auckland', '威靈頓', '威靈頓', 'film', '威靈頓電影取景', 'Wētā 要先預約。維多利亞山是魔戒取景。順便確認明天的渡輪。'),
  day('day-20271120', '2027-11-20', 'Pacific/Auckland', '渡輪到凱庫拉', '庫克海峽／凱庫拉', 'ferry', '庫克海峽渡輪', '要當天到凱庫拉，預設早上 8:30 開船。2027 時刻表可能改。'),
  day('day-20271121', '2027-11-21', 'Pacific/Auckland', '凱庫拉到基督城', '凱庫拉／基督城', 'whale', '凱庫拉觀鯨', '觀鯨看天氣。下午沿東岸南下。'),
  day('day-20271122', '2027-11-22', 'Pacific/Auckland', '前往蒂卡波', '基督城／蒂卡波', 'stars', '蒂卡波教堂與星空', '預設直達蒂卡波。Mt Sunday 是可選岔路。晚上若天晴可看星。'),
  day('day-20271123', '2027-11-23', 'Pacific/Auckland', '普卡基湖', '蒂卡波／普卡基湖', 'peak', '普卡基湖與雪山', '湖岸公路可看佩蘭諾平原那個方向的山景。庫克山村仍看天氣，可去可不去。'),
  day('day-20271124', '2027-11-24', 'Pacific/Auckland', '象岩與奧馬魯', '丹特隆／奧馬魯', 'penguin', '奧馬魯企鵝，途中可看象岩', '順路停象岩，南端仍停在奧馬魯，不去但尼丁。'),
  day('day-20271125', '2027-11-25', 'Pacific/Auckland', '回基督城', '基督城機場', 'return', '開車回基督城', '還車後住機場一帶，方便明天清晨出門。'),
  day('day-20271126', '2027-11-26', 'Pacific/Auckland', '回台北', '基督城', 'home', '回台北的飛機', '目前方案是清晨轉機回台北，當天晚上到。推薦的直飛回程不同，見機票比較。'),
];

const SYD = 'Australia/Sydney';
const NZ = 'Pacific/Auckland';
const TPE = 'Asia/Taipei';
let activities = [];
const A = (partial) => activities.push({
  locked: false,
  optional: false,
  timeTentative: false,
  cost: null,
  transport: null,
  film: null,
  notes: '',
  ...partial,
});
const go = (mode, from, to, icons = [mode]) => ({ mode, fromPlaceId: from, toPlaceId: to, icons });

A({ id: 'act-flight-tpe-syd', dayId: 'day-20271111', date: '2027-11-11', start: '23:50', durationMin: 40, timezone: TPE, category: 'transport', name: '華航直飛起飛', placeId: 'place-tpe', transport: go('flight', 'place-tpe', 'place-syd-airport'), cost: { amount: 4024.8, currency: 'USD', scope: 'group', status: 'quoted', note: '2026-12-06 草稿記載的 4 人經濟艙查價，尚未訂位。一人大約的比較在機票比較頁，那一頁不列全團總價。' }, notes: '建議班次，飛行約 9.5 小時，跨夜。這 40 分鐘只代表起飛時段。' });
A({ id: 'act-arrive-syd', dayId: 'day-20271112', date: '2027-11-12', start: '12:15', durationMin: 70, timezone: SYD, category: 'transport', name: '抵達雪梨機場', placeId: 'place-syd-airport', notes: '草稿與 Trip.com 查到的直飛都約在 12:15 落地。入境與提行李是預留，不是時刻表。' });
A({ id: 'act-syd-transfer', dayId: 'day-20271112', date: '2027-11-12', start: '13:40', durationMin: 50, timezone: SYD, category: 'transport', name: '前往市區', transport: go('train', 'place-syd-airport', 'place-syd-hotel'), notes: '預設搭機場線。費用併入下方「雪梨大眾運輸」待確認，這裡不另計。' });
A({ id: 'act-hotel-syd', dayId: 'day-20271112', date: '2027-11-12', start: '14:45', durationMin: 60, timezone: SYD, category: 'lodging', name: '入住雪梨（市中心／環形碼頭）', placeId: 'place-syd-hotel', notes: '尚未訂房。若決賽散場優先，可改住奧林匹克公園，但歌劇院會比較遠。' });
A({ id: 'act-opera-walk', dayId: 'day-20271112', date: '2027-11-12', start: '16:15', durationMin: 90, timezone: SYD, category: 'attraction', name: '歌劇院園區散步', placeId: 'place-opera', notes: '前庭、大台階與港邊步道可免費走。剛下飛機，導覽留到明天。' });
A({ id: 'act-salome', dayId: 'day-20271112', date: '2027-11-12', start: '19:00', durationMin: 120, timezone: SYD, category: 'attraction', name: 'SSO《Salome》', placeId: 'place-opera', optional: true, notes: '待決定。Concert Hall。不要改看 11/13 19:00，那會撞上決賽。120 分鐘是預留，不是節目單。票價未查。' });
A({ id: 'act-tour', dayId: 'day-20271113', date: '2027-11-13', start: '10:00', durationMin: 75, timezone: SYD, category: 'attraction', name: '歌劇院一小時導覽', placeId: 'place-opera', optional: true, notes: '待決定。請提前 15 分到 Lower Concourse Welcome Centre。官網自 2027-04-01 起，一小時導覽成人提前訂 52 澳幣、當日 57；建築導覽提前 65。費用頁把 52 澳幣列為待決定。' });
A({ id: 'act-lunch-opera', dayId: 'day-20271113', date: '2027-11-13', start: '12:00', durationMin: 60, timezone: SYD, category: 'food', name: '歌劇院附近午餐', placeId: 'place-opera', notes: '未訂位，金額未估。' });
A({ id: 'act-ballet', dayId: 'day-20271113', date: '2027-11-13', start: '13:30', durationMin: 100, timezone: SYD, category: 'attraction', name: '澳洲芭蕾 Mixed Bill', placeId: 'place-opera', locked: true, notes: 'Joan Sutherland Theatre。約 100 分鐘，約 15:10 結束。看完不要留下用餐。票價草稿未附，不估算。' });
A({ id: 'act-train-stadium', dayId: 'day-20271113', date: '2027-11-13', start: '16:15', durationMin: 50, timezone: SYD, category: 'transport', name: '火車前往體育場', transport: go('train', 'place-opera', 'place-stadium', ['walk', 'train', 'walk']), notes: '建議 16:00–16:30 出發。Central 轉 T7 到 Olympic Park。自 Central 約 30 分鐘，決賽日要再多留時間。不要開車。' });
A({ id: 'act-final', dayId: 'day-20271113', date: '2027-11-13', start: '20:00', durationMin: 150, timezone: SYD, category: 'attraction', name: '橄欖球世界盃決賽', placeId: 'place-stadium', locked: true, notes: '20:00 開球。150 分鐘含預熱與頒獎的預留，散場可能更晚。已有 4 張票，金額與座位不記。' });
A({ id: 'act-back-hotel', dayId: 'day-20271113', date: '2027-11-13', start: '23:00', durationMin: 60, timezone: SYD, category: 'transport', name: '回雪梨住宿', transport: go('train', 'place-stadium', 'place-syd-hotel', ['walk', 'train']), notes: '列車會擠。機場宵禁 23:00–06:00，今晚不飛。' });
A({ id: 'act-syd-checkout', dayId: 'day-20271114', date: '2027-11-14', start: '07:30', durationMin: 40, timezone: SYD, category: 'lodging', name: '退房', placeId: 'place-syd-hotel', notes: '決賽後可能晚睡，時間可再往後挪，但不要誤了 11:50 的飛機。' });
A({ id: 'act-to-syd-airport', dayId: 'day-20271114', date: '2027-11-14', start: '08:20', durationMin: 80, timezone: SYD, category: 'transport', name: '前往雪梨機場', transport: go('train', 'place-syd-hotel', 'place-syd-airport'), notes: '預設機場線，含緩衝。可改計程車。' });
A({ id: 'act-flight-syd-akl', dayId: 'day-20271114', date: '2027-11-14', start: '11:50', durationMin: 190, timezone: SYD, category: 'transport', name: '紐航 SYD → AKL', transport: go('flight', 'place-syd-airport', 'place-akl-airport'), cost: { amount: 3121.2, currency: 'USD', scope: 'group', status: 'quoted', note: '2026-12-06 草稿記載的 4 人查價。一人約 780 美元，見機票比較。' }, notes: '11:50 雪梨時間到 17:00 紐西蘭時間。不要改早班。條塊畫到雪梨時間約 15:00。' });
A({ id: 'act-pickup-car', dayId: 'day-20271114', date: '2027-11-14', start: '17:00', durationMin: 50, timezone: NZ, category: 'transport', name: '奧克蘭機場取車', placeId: 'place-akl-airport', notes: '4 人與兩週行李，建議一輛空間夠的車。左側通行。租金另列，未查價。' });
A({ id: 'act-akl-to-hotel', dayId: 'day-20271114', date: '2027-11-14', start: '18:00', durationMin: 40, timezone: NZ, category: 'transport', name: '開往市區住宿', transport: go('drive', 'place-akl-airport', 'place-akl-hotel'), notes: '若改住機場附近，可刪掉這段。40 分鐘是預留。' });
A({ id: 'act-hotel-akl', dayId: 'day-20271114', date: '2027-11-14', start: '18:50', durationMin: 60, timezone: NZ, category: 'lodging', name: '入住奧克蘭', placeId: 'place-akl-hotel', notes: '尚未訂房。取車後不必再開遠。' });
A({ id: 'act-to-hobbiton', dayId: 'day-20271115', date: '2027-11-15', start: '08:00', durationMin: 150, timezone: NZ, category: 'transport', name: '開車前往哈比村', transport: go('drive', 'place-akl-hotel', 'place-hobbiton'), notes: '行車時間是預留，不是查過的路況。含上路緩衝。' });
A({ id: 'act-hobbiton', dayId: 'day-20271115', date: '2027-11-15', start: '10:45', durationMin: 150, timezone: NZ, category: 'attraction', name: '哈比村 Hobbiton', placeId: 'place-hobbiton', film: { href: 'https://www.hobbitontours.com/experiences/hobbiton-movie-set-tour/', source: 'Hobbiton Tours' }, notes: '必須預約。150 分鐘是預留，實際場次以官網為準。不記票價。' });
A({ id: 'act-hobbiton-rotorua', dayId: 'day-20271115', date: '2027-11-15', start: '13:30', durationMin: 90, timezone: NZ, category: 'transport', name: '開車前往羅托魯瓦', transport: go('drive', 'place-hobbiton', 'place-rotorua'), notes: '預設不繞懷托摩。90 分鐘是預留。' });
A({ id: 'act-waitomo-drive', dayId: 'day-20271115', date: '2027-11-15', start: '13:30', durationMin: 90, timezone: NZ, category: 'transport', name: '改道懷托摩', placeId: 'place-waitomo', optional: true, transport: go('drive', 'place-hobbiton', 'place-waitomo'), notes: '與直達羅托魯瓦二擇一。待決定。' });
A({ id: 'act-waitomo', dayId: 'day-20271115', date: '2027-11-15', start: '15:10', durationMin: 120, timezone: NZ, category: 'attraction', name: '懷托摩螢火蟲洞穴', placeId: 'place-waitomo', optional: true, notes: '待決定。須預約。這天若去，就不要同時保留直達羅托魯瓦。費用未查。2 小時是預留。' });
A({ id: 'act-waitomo-rotorua', dayId: 'day-20271115', date: '2027-11-15', start: '17:20', durationMin: 140, timezone: NZ, category: 'transport', name: '懷托摩前往羅托魯瓦', optional: true, transport: go('drive', 'place-waitomo', 'place-rotorua'), notes: '只有改道時才走。140 分鐘是預留。' });
A({ id: 'act-hotel-rotorua', dayId: 'day-20271115', date: '2027-11-15', start: '15:20', durationMin: 60, timezone: NZ, category: 'lodging', name: '入住羅托魯瓦', placeId: 'place-rotorua', notes: '尚未訂房。若改去懷托摩，入住會再晚。' });
A({ id: 'act-dinner-rotorua', dayId: 'day-20271115', date: '2027-11-15', start: '18:30', durationMin: 90, timezone: NZ, category: 'food', name: '羅托魯瓦晚餐或溫泉', placeId: 'place-rotorua', notes: '未訂，金額未估。' });
A({ id: 'act-tepuia', dayId: 'day-20271116', date: '2027-11-16', start: '09:00', durationMin: 180, timezone: NZ, category: 'attraction', name: 'Te Puia／Whakarewarewa', placeId: 'place-tepuia', notes: '兩處擇一，建議早訂。費用未查。3 小時是預留。' });
A({ id: 'act-lunch-rotorua', dayId: 'day-20271116', date: '2027-11-16', start: '12:30', durationMin: 75, timezone: NZ, category: 'food', name: '羅托魯瓦午餐', placeId: 'place-rotorua', notes: '未訂，金額未估。' });
A({ id: 'act-redwood', dayId: 'day-20271116', date: '2027-11-16', start: '14:30', durationMin: 90, timezone: NZ, category: 'attraction', name: '紅木森林步道', placeId: 'place-redwood', notes: '步道可免費走。時間可縮。' });
A({ id: 'act-to-huka', dayId: 'day-20271117', date: '2027-11-17', start: '09:00', durationMin: 70, timezone: NZ, category: 'transport', name: '開車前往胡卡瀑布', transport: go('drive', 'place-rotorua', 'place-huka'), notes: '羅托魯瓦到陶波草稿約 80 公里、約 1 小時。這段先到瀑布，預留 70 分。' });
A({ id: 'act-huka', dayId: 'day-20271117', date: '2027-11-17', start: '10:30', durationMin: 50, timezone: NZ, category: 'attraction', name: '胡卡瀑布', placeId: 'place-huka', notes: '停留可再縮短。' });
A({ id: 'act-to-taupo', dayId: 'day-20271117', date: '2027-11-17', start: '11:35', durationMin: 25, timezone: NZ, category: 'transport', name: '前往陶波市區', transport: go('drive', 'place-huka', 'place-taupo'), notes: '距離很近，25 分鐘是預留。' });
A({ id: 'act-taupo-lake', dayId: 'day-20271117', date: '2027-11-17', start: '12:20', durationMin: 120, timezone: NZ, category: 'attraction', name: '陶波湖', placeId: 'place-taupo-lake', notes: '時間寬。天氣不穩就把山路留到明天的沙漠公路，不要今天硬闖。' });
A({ id: 'act-hotel-taupo', dayId: 'day-20271117', date: '2027-11-17', start: '15:00', durationMin: 60, timezone: NZ, category: 'lodging', name: '入住陶波', placeId: 'place-taupo', notes: '尚未訂房。' });
A({ id: 'act-dinner-taupo', dayId: 'day-20271117', date: '2027-11-17', start: '18:00', durationMin: 75, timezone: NZ, category: 'food', name: '陶波晚餐', placeId: 'place-taupo', notes: '未訂，金額未估。' });
A({ id: 'act-to-desert', dayId: 'day-20271118', date: '2027-11-18', start: '07:30', durationMin: 80, timezone: NZ, category: 'transport', name: '開車前往沙漠公路', transport: go('drive', 'place-taupo', 'place-desert'), notes: '80 分鐘是預留。草稿說陶波到威靈頓約 380 公里、5–5.5 小時，不含長停留。' });
A({ id: 'act-ngauruhoe', dayId: 'day-20271118', date: '2027-11-18', start: '09:00', durationMin: 30, timezone: NZ, category: 'attraction', name: '遠眺 Ngauruhoe（末日火山外形）', placeId: 'place-desert', film: { href: 'https://www.doc.govt.nz/parks-and-recreation/places-to-go/lord-of-the-rings-locations', source: 'DOC' }, notes: '在沙漠公路路旁看外形即可，不安排登頂。30 分鐘是預留。' });
A({ id: 'act-mangawhero', dayId: 'day-20271118', date: '2027-11-18', start: '10:00', durationMin: 100, timezone: NZ, category: 'attraction', name: '曼加威羅瀑布', placeId: 'place-mangawhero', optional: true, transport: go('drive', 'place-desert', 'place-mangawhero'), film: { href: 'https://www.doc.govt.nz/parks-and-recreation/places-to-go/lord-of-the-rings-locations', source: 'DOC' }, notes: '待決定。要離開 SH1 往奧哈庫內。看完再接回南下的路。100 分鐘是預留。' });
A({ id: 'act-desert-wlg', dayId: 'day-20271118', date: '2027-11-18', start: '09:40', durationMin: 240, timezone: NZ, category: 'transport', name: '續開威靈頓', transport: go('drive', 'place-desert', 'place-wellington'), notes: '預設走 SH1。4 小時是預留，不含長停留。11 月山區仍可能封路。' });
A({ id: 'act-kaitoke', dayId: 'day-20271118', date: '2027-11-18', start: '13:00', durationMin: 50, timezone: NZ, category: 'attraction', name: 'Kaitoke 瑞文德爾', placeId: 'place-kaitoke', optional: true, film: { href: 'https://www.gw.govt.nz/parks/kaitoke-regional-park/', source: 'Greater Wellington' }, notes: '待決定。預設不繞，地圖只標點、不把 SH2 畫進主線。若改走 SH2，入住會更晚。' });
A({ id: 'act-hotel-wlg', dayId: 'day-20271118', date: '2027-11-18', start: '14:00', durationMin: 60, timezone: NZ, category: 'lodging', name: '入住威靈頓', placeId: 'place-wellington', notes: '尚未訂房。港邊可留到明天。' });
A({ id: 'act-wlg-walk', dayId: 'day-20271118', date: '2027-11-18', start: '16:00', durationMin: 90, timezone: NZ, category: 'attraction', name: '港邊散步', placeId: 'place-wellington', optional: true, notes: '開了一天，可刪。待決定。' });
A({ id: 'act-tepapa', dayId: 'day-20271119', date: '2027-11-19', start: '09:00', durationMin: 120, timezone: NZ, category: 'attraction', name: 'Te Papa', placeId: 'place-tepapa', notes: '2027 是否收費未查，不估票價。' });
A({ id: 'act-lunch-wlg', dayId: 'day-20271119', date: '2027-11-19', start: '11:20', durationMin: 60, timezone: NZ, category: 'food', name: '威靈頓午餐', placeId: 'place-tepapa', notes: '未訂，金額未估。' });
A({ id: 'act-to-weta', dayId: 'day-20271119', date: '2027-11-19', start: '12:40', durationMin: 30, timezone: NZ, category: 'transport', name: '前往 Wētā', transport: go('drive', 'place-tepapa', 'place-weta'), notes: '米拉馬不算遠。30 分鐘是預留。' });
A({ id: 'act-weta', dayId: 'day-20271119', date: '2027-11-19', start: '13:15', durationMin: 120, timezone: NZ, category: 'attraction', name: 'Wētā Workshop 導覽', placeId: 'place-weta', film: { href: 'https://www.wetaworkshop.com/tours/wellington/experiences/tour', source: 'Wētā Workshop' }, notes: '要提前預約。2 小時是預留，場次以官網為準。不記票價。' });
A({ id: 'act-to-mtvic', dayId: 'day-20271119', date: '2027-11-19', start: '15:30', durationMin: 25, timezone: NZ, category: 'transport', name: '前往維多利亞山', transport: go('drive', 'place-weta', 'place-mtvic'), notes: '25 分鐘是預留。' });
A({ id: 'act-mtvic', dayId: 'day-20271119', date: '2027-11-19', start: '16:00', durationMin: 70, timezone: NZ, category: 'attraction', name: '維多利亞山', placeId: 'place-mtvic', film: { href: 'https://www.doc.govt.nz/parks-and-recreation/places-to-go/lord-of-the-rings-locations', source: 'DOC' }, notes: '魔戒在此取過景。風大就縮短。' });
A({ id: 'act-ferry-check', dayId: 'day-20271119', date: '2027-11-19', start: '17:45', durationMin: 40, timezone: NZ, category: 'transport', name: '確認渡輪與還車', placeId: 'place-wellington', notes: '確認明天船班，以及車是上船還是威靈頓還、皮克頓再取。' });
A({ id: 'act-to-ferry', dayId: 'day-20271120', date: '2027-11-20', start: '07:00', durationMin: 50, timezone: NZ, category: 'transport', name: '前往渡輪站', transport: go('drive', 'place-wellington', 'place-ferry-wlg'), notes: '人與車約提前 60 分。07:00 是預留，請按住宿位置改。' });
A({ id: 'act-ferry', dayId: 'day-20271120', date: '2027-11-20', start: '08:30', durationMin: 210, timezone: NZ, category: 'transport', name: '渡輪威靈頓 → 皮克頓', transport: go('ferry', 'place-ferry-wlg', 'place-ferry-pic'), notes: '草稿：Interislander 班次含 8:30、15:30，航行約 3.5 小時。週末易滿。費用未查。' });
A({ id: 'act-to-kaikoura', dayId: 'day-20271120', date: '2027-11-20', start: '12:20', durationMin: 150, timezone: NZ, category: 'transport', name: '開車前往凱庫拉', transport: go('drive', 'place-ferry-pic', 'place-kaikoura'), notes: '草稿約 155 公里、約 2–2.5 小時。預留 2.5 小時。' });
A({ id: 'act-hotel-kaikoura', dayId: 'day-20271120', date: '2027-11-20', start: '15:10', durationMin: 60, timezone: NZ, category: 'lodging', name: '入住凱庫拉', placeId: 'place-kaikoura', notes: '尚未訂房。' });
A({ id: 'act-dinner-kaikoura', dayId: 'day-20271120', date: '2027-11-20', start: '18:30', durationMin: 75, timezone: NZ, category: 'food', name: '凱庫拉晚餐', placeId: 'place-kaikoura', notes: '未訂，金額未估。' });
A({ id: 'act-whale', dayId: 'day-20271121', date: '2027-11-21', start: '08:30', durationMin: 180, timezone: NZ, category: 'attraction', name: '凱庫拉觀鯨', placeId: 'place-kaikoura', notes: '看天氣，要提前訂。3 小時含報到預留。票價未查。' });
A({ id: 'act-lunch-kaikoura', dayId: 'day-20271121', date: '2027-11-21', start: '12:00', durationMin: 60, timezone: NZ, category: 'food', name: '凱庫拉午餐', placeId: 'place-kaikoura', notes: '未訂，金額未估。' });
A({ id: 'act-to-chch', dayId: 'day-20271121', date: '2027-11-21', start: '13:20', durationMin: 170, timezone: NZ, category: 'transport', name: '開車前往基督城', transport: go('drive', 'place-kaikoura', 'place-chch'), notes: '草稿約 180 公里、約 2.5 小時。公開路線約 2 小時 40 分，這裡預留 2 小時 50 分。' });
A({ id: 'act-hotel-chch', dayId: 'day-20271121', date: '2027-11-21', start: '16:30', durationMin: 60, timezone: NZ, category: 'lodging', name: '入住基督城', placeId: 'place-chch', notes: '尚未訂房。' });
A({ id: 'act-chch-walk', dayId: 'day-20271122', date: '2027-11-22', start: '09:30', durationMin: 60, timezone: NZ, category: 'attraction', name: '基督城市區散步', placeId: 'place-chch', optional: true, notes: '可改晚出發。待決定。' });
A({ id: 'act-mt-sunday', dayId: 'day-20271122', date: '2027-11-22', start: '11:00', durationMin: 180, timezone: NZ, category: 'attraction', name: '伊多拉斯 Mt Sunday', placeId: 'place-mt-sunday', optional: true, transport: go('drive', 'place-chch', 'place-mt-sunday'), film: { href: 'https://www.doc.govt.nz/parks-and-recreation/places-to-go/canterbury/places/hakatere-conservation-park/things-to-do/tracks/mount-sunday-track/', source: 'DOC' }, notes: '待決定。不在直達蒂卡波的預設路上。虛線只是岔路。3 小時是預留，不含一定走得完步道。' });
A({ id: 'act-to-tekapo', dayId: 'day-20271122', date: '2027-11-22', start: '11:00', durationMin: 190, timezone: NZ, category: 'transport', name: '開車前往蒂卡波', transport: go('drive', 'place-chch', 'place-tekapo'), notes: '草稿約 230 公里、約 3 小時。公開路線約 3 小時 5 分，這裡預留 3 小時 10 分。預設不繞 Mt Sunday。' });
A({ id: 'act-hotel-tekapo', dayId: 'day-20271122', date: '2027-11-22', start: '14:30', durationMin: 60, timezone: NZ, category: 'lodging', name: '入住蒂卡波', placeId: 'place-tekapo', notes: '尚未訂房。晚上偏冷。' });
A({ id: 'act-stars', dayId: 'day-20271122', date: '2027-11-22', start: '21:00', durationMin: 60, timezone: NZ, category: 'attraction', name: '看星', placeId: 'place-tekapo', notes: '暗夜空域，要天晴。未排付費觀星，不計費用。' });
A({ id: 'act-church', dayId: 'day-20271123', date: '2027-11-23', start: '08:00', durationMin: 90, timezone: NZ, category: 'attraction', name: '好牧羊人教堂與湖邊', placeId: 'place-church', notes: '早上光線較好。' });
A({ id: 'act-to-pukaki', dayId: 'day-20271123', date: '2027-11-23', start: '10:00', durationMin: 50, timezone: NZ, category: 'transport', name: '開車前往普卡基湖', transport: go('drive', 'place-tekapo', 'place-pukaki'), notes: '沿湖岸公路。50 分鐘是預留。' });
A({ id: 'act-pukaki', dayId: 'day-20271123', date: '2027-11-23', start: '11:00', durationMin: 40, timezone: NZ, category: 'attraction', name: '普卡基湖／崔澤爾（佩蘭諾視角）', placeId: 'place-pukaki', film: { href: 'https://www.doc.govt.nz/parks-and-recreation/places-to-go/lord-of-the-rings-locations', source: 'DOC' }, notes: '在公路觀景處看湖與山。崔澤爾平原曾用來拍佩蘭諾那個方向的場景。不進私人地。' });
A({ id: 'act-back-tekapo', dayId: 'day-20271123', date: '2027-11-23', start: '12:00', durationMin: 50, timezone: NZ, category: 'transport', name: '返回蒂卡波', transport: go('drive', 'place-pukaki', 'place-tekapo'), notes: '預設下午留在湖區。若改去庫克山，就不要走這段回程。' });
A({ id: 'act-to-cook', dayId: 'day-20271123', date: '2027-11-23', start: '11:40', durationMin: 90, timezone: NZ, category: 'transport', name: '續往庫克山', optional: true, transport: go('drive', 'place-pukaki', 'place-cook'), notes: '待決定。草稿單程約 1.5 小時。山區天氣變得快。' });
A({ id: 'act-cook', dayId: 'day-20271123', date: '2027-11-23', start: '13:20', durationMin: 120, timezone: NZ, category: 'attraction', name: '庫克山村', placeId: 'place-cook', optional: true, notes: '待決定。2 小時是預留。' });
A({ id: 'act-cook-back', dayId: 'day-20271123', date: '2027-11-23', start: '15:30', durationMin: 90, timezone: NZ, category: 'transport', name: '庫克山返回蒂卡波', optional: true, transport: go('drive', 'place-cook', 'place-tekapo'), notes: '待決定。90 分鐘是預留。' });
A({ id: 'act-dinner-tekapo', dayId: 'day-20271123', date: '2027-11-23', start: '18:30', durationMin: 75, timezone: NZ, category: 'food', name: '蒂卡波晚餐', placeId: 'place-tekapo', notes: '續住。未訂，金額未估。' });
A({ id: 'act-to-elephant', dayId: 'day-20271124', date: '2027-11-24', start: '09:30', durationMin: 140, timezone: NZ, category: 'transport', name: '開車前往象岩', transport: go('drive', 'place-tekapo', 'place-elephant'), notes: '草稿直達奧馬魯約 3 小時。繞象岩的這段，公開路線約 2 小時 10 分，這裡預留 2 小時 20 分。' });
A({ id: 'act-elephant', dayId: 'day-20271124', date: '2027-11-24', start: '12:05', durationMin: 40, timezone: NZ, category: 'attraction', name: '丹特隆象岩', placeId: 'place-elephant', film: { href: 'https://waitakinz.com/explore/elephant-rocks', source: 'Waitaki' }, notes: '納尼亞在此取過景。40 分鐘是預留。不記票價。' });
A({ id: 'act-elephant-oamaru', dayId: 'day-20271124', date: '2027-11-24', start: '13:00', durationMin: 70, timezone: NZ, category: 'transport', name: '開車前往奧馬魯', transport: go('drive', 'place-elephant', 'place-oamaru'), notes: '公開路線約 40 分，這裡預留 70 分。不去但尼丁。' });
A({ id: 'act-oamaru-town', dayId: 'day-20271124', date: '2027-11-24', start: '14:30', durationMin: 80, timezone: NZ, category: 'attraction', name: '奧馬魯維多利亞城區', placeId: 'place-oamaru', notes: '建築散步。' });
A({ id: 'act-hotel-oamaru', dayId: 'day-20271124', date: '2027-11-24', start: '16:10', durationMin: 60, timezone: NZ, category: 'lodging', name: '入住奧馬魯', placeId: 'place-oamaru', notes: '尚未訂房。' });
A({ id: 'act-penguin', dayId: 'day-20271124', date: '2027-11-24', start: '19:00', durationMin: 75, timezone: NZ, category: 'attraction', name: '企鵝（時段待查）', placeId: 'place-penguin', timeTentative: true, notes: '19:00 只是占位。當季時段與票價都還沒查。' });
A({ id: 'act-to-chc-airport', dayId: 'day-20271125', date: '2027-11-25', start: '09:00', durationMin: 210, timezone: NZ, category: 'transport', name: '開車回基督城機場', transport: go('drive', 'place-oamaru', 'place-chc-airport'), notes: '草稿約 250 公里、約 3 小時。公開路線約 3 小時 30 分，這裡預留 3 小時 30 分。還車前加油。' });
A({ id: 'act-return-car', dayId: 'day-20271125', date: '2027-11-25', start: '12:50', durationMin: 40, timezone: NZ, category: 'transport', name: '機場還車', placeId: 'place-chc-airport', notes: '手續預留。合約細節還沒訂。' });
A({ id: 'act-hotel-chc-airport', dayId: 'day-20271125', date: '2027-11-25', start: '14:00', durationMin: 60, timezone: NZ, category: 'lodging', name: '入住基督城機場一帶', placeId: 'place-chc-airport', notes: '尚未訂房。為了明天 4:45 就要出門。' });
A({ id: 'act-dinner-chc', dayId: 'day-20271125', date: '2027-11-25', start: '18:00', durationMin: 60, timezone: NZ, category: 'food', name: '提早晚餐', placeId: 'place-chc-airport', notes: '建議早睡。金額未估。' });
A({ id: 'act-to-terminal', dayId: 'day-20271126', date: '2027-11-26', start: '04:45', durationMin: 70, timezone: NZ, category: 'transport', name: '辦理登機', placeId: 'place-chc-airport', notes: '國際線建議至少提前兩小時。若住在機場飯店，這段主要是報到，不是長途移動。目前方案對應 06:45 起飛。' });
A({ id: 'act-flight-chc-tpe', dayId: 'day-20271126', date: '2027-11-26', start: '06:45', durationMin: 80, timezone: NZ, category: 'transport', name: '紐航＋長榮起飛 CHC → TPE', transport: go('flight', 'place-chc-airport', 'place-tpe'), cost: { amount: 2028.8, currency: 'USD', scope: 'group', status: 'quoted', note: '2026-12-06 草稿記載的 4 人查價。這是目前方案，不是機票比較裡的推薦直飛。' }, notes: '轉機，不是直飛。轉機城市未定，地圖只連接基督城與台北。80 分鐘是登機與起飛，不是整段飛行。預計當天 21:25 台北時間落地。' });
A({ id: 'act-arrive-tpe', dayId: 'day-20271126', date: '2027-11-26', start: '21:25', durationMin: 60, timezone: TPE, category: 'transport', name: '抵達台北桃園', placeId: 'place-tpe', notes: '目前方案的落地時間。紐西蘭這天已經過了午夜，所以單日軸上會放在時區備註，不畫進紐西蘭的白天。' });

const exp = (partial) => ({ optional: false, amount: null, status: 'unconfirmed', ...partial });
const expenses = [
  exp({ id: 'exp-hotel-syd', name: '雪梨住宿（11/12、11/13）', category: 'lodging', currency: 'AUD', scope: 'group', note: '決賽週房價變動大。沒有可核對的訂單，不估價。' }),
  exp({ id: 'exp-hotel-nz', name: '紐西蘭住宿（11/14–11/25）', category: 'lodging', currency: 'NZD', scope: 'group', note: '含奧克蘭、羅托魯瓦、陶波、威靈頓、凱庫拉、基督城、蒂卡波、奧馬魯、基督城機場。未查價。' }),
  exp({ id: 'exp-car', name: '紐西蘭租車（一輛）', category: 'transport', currency: 'NZD', scope: 'vehicle', note: '先問能不能隨渡輪過海。未查價。' }),
  exp({ id: 'exp-ferry', name: '庫克海峽渡輪（人與車）', category: 'transport', currency: 'NZD', scope: 'group', note: '預設 11/20 早班。2027 票價未查。' }),
  exp({ id: 'exp-fuel', name: '燃油與停車', category: 'transport', currency: 'NZD', scope: 'vehicle', note: '未估算油量或油價。' }),
  exp({ id: 'exp-nzeta', name: 'NZeTA 與 IVL', category: 'admin', amount: 58, currency: 'NZD', scope: 'person', status: 'official', note: '草稿引公開費率：網路申請 23 紐幣，另 IVL 35。App 是 17＋35。出發前以 immigration.govt.nz 為準。' }),
  exp({ id: 'exp-eta', name: '澳洲 ETA', category: 'admin', currency: 'AUD', scope: 'person', note: '草稿只說多以官方 App 申請，沒有金額。' }),
  exp({ id: 'exp-tour', name: '歌劇院一小時導覽', category: 'attraction', amount: 52, currency: 'AUD', scope: 'person', status: 'official', optional: true, note: '草稿引歌劇院官網：2027-04-01 起成人提前訂 52 澳幣。整項待決定，不進預設總額。' }),
  exp({ id: 'exp-whale', name: '凱庫拉觀鯨', category: 'attraction', currency: 'NZD', scope: 'person', note: '未查當季票價。' }),
  exp({ id: 'exp-waitomo', name: '懷托摩洞穴', category: 'attraction', currency: 'NZD', scope: 'person', optional: true, note: '這天改為可選。未查價。' }),
  exp({ id: 'exp-geothermal', name: '羅托魯瓦地熱園區', category: 'attraction', currency: 'NZD', scope: 'person', note: '未查價。' }),
  exp({ id: 'exp-ballet', name: '澳洲芭蕾 Mixed Bill', category: 'attraction', currency: 'AUD', scope: 'person', note: '時段已鎖定。草稿未附票價，不估算。' }),
  exp({ id: 'exp-rwc', name: '橄欖球世界盃決賽', category: 'attraction', currency: 'AUD', scope: 'group', note: '已有 4 張票。草稿未附金額與座位，不回填。' }),
  exp({ id: 'exp-salome', name: 'SSO《Salome》', category: 'attraction', currency: 'AUD', scope: 'person', optional: true, note: '11/12 19:00 待決定。未查票價。' }),
  exp({ id: 'exp-penguin', name: '奧馬魯企鵝', category: 'attraction', currency: 'NZD', scope: 'person', note: '時段與票價待查。' }),
  exp({ id: 'exp-food', name: '餐飲', category: 'food', currency: 'NZD', scope: 'group', note: '全程餐費未估算。' }),
  exp({ id: 'exp-opal', name: '雪梨大眾運輸', category: 'transport', currency: 'AUD', scope: 'person', note: '含決賽日。未查 Opal 或活動票價。' }),
];

const cat = (id, name, color) => ({ id, name, color });
const categories = [
  cat('docs', '證件與票券', '#F6D27A'),
  cat('drive', '駕駛文件', '#A8D3E6'),
  cat('clothes', '衣物', '#F2A497'),
  cat('road', '自駕與戶外', '#B9DAA5'),
  cat('health', '電子與健康', '#DED2ED'),
  cat('misc', '其他', '#F4C7AA'),
];
const item = (id, categoryId, name, qty, note) => ({ id, categoryId, name, qty, note });
const packing = [
  item('pack-passport', 'docs', '護照', 4, '有效期要蓋過全程。不要把證件編號存進這個網站。'),
  item('pack-eta', 'docs', '澳洲 ETA、紐西蘭 NZeTA 完成紀錄', 4, '用官方管道申請。NZeTA 另含 IVL。'),
  item('pack-tickets', 'docs', '機票與決賽電子票', 4, '決賽已有 4 張。不要記座位。'),
  item('pack-hotel', 'docs', '住宿與租車訂單', 1, '訂到以後再存進自己的信箱，不要貼進公開行程。'),
  item('pack-card', 'docs', '信用卡與少量澳幣、紐幣', 4, '租車押金通常要信用卡。'),
  item('pack-tw-licence', 'drive', '台灣汽車駕照', 2, '預設 2 位駕駛，請按實際人數改。開車時要帶在身上，而且在有效期內。'),
  item('pack-idp', 'drive', '國際駕照或 NZTA 認可英譯本', 2, '須與原照一起帶。只有國際駕照、沒有原照，不能開。'),
  item('pack-rental', 'drive', '租車合約', 1, '先問清車能不能隨渡輪過海。'),
  item('pack-jacket', 'clothes', '可分層外套', 4, '蒂卡波和山區晚上偏冷。'),
  item('pack-wind', 'clothes', '防風外套', 4, '威靈頓常有風。'),
  item('pack-layers', 'clothes', '薄長袖、短袖與長褲', 4, '11 月是晚春，白天通常不必厚重冬衣。'),
  item('pack-shoes', 'clothes', '好走的鞋', 4, '步道與港邊都會用到。'),
  item('pack-swim', 'clothes', '泳衣與拖鞋', 4, '若要泡溫泉。'),
  item('pack-smart', 'clothes', '稍正式的上衣', 4, '芭蕾或晚餐可以穿。'),
  item('pack-sun', 'clothes', '帽子、太陽眼鏡、防曬', 4, '湖區紫外線強。'),
  item('pack-warm', 'clothes', '保暖內層', 4, '庫克山與夜晚。'),
  item('pack-mount', 'road', '手機架與車充', 1, '導航用。'),
  item('pack-offline', 'road', '離線地圖', 1, '南北島都先下載。'),
  item('pack-bottle', 'road', '水瓶', 4, '長途車程。'),
  item('pack-torch', 'road', '小手電筒', 2, '蒂卡波看星。'),
  item('pack-rain', 'road', '折傘或薄雨衣', 4, '雪梨與威靈頓都可能下雨。'),
  item('pack-plug', 'road', 'Type I 轉接頭', 2, '澳紐插座與台灣不同。'),
  item('pack-phone', 'health', '手機與行動電源', 4, ''),
  item('pack-esim', 'health', '上網方案', 4, 'eSIM 或漫遊都還沒選。'),
  item('pack-meds', 'health', '個人藥品與英文藥名', 4, '處方內容不要寫進這個公開網站。'),
  item('pack-sea', 'health', '抗暈船藥', 4, '庫克海峽可能有浪。'),
  item('pack-kit', 'health', 'OK 繃與腸胃藥', 1, '共用一小包即可。'),
  item('pack-neck', 'misc', '頸枕與眼罩', 4, '長途飛行。'),
  item('pack-towel', 'misc', '快乾毛巾', 4, '溫泉或看企鵝若會弄濕。'),
  item('pack-bag', 'misc', '洗衣袋', 2, ''),
  item('pack-note', 'misc', '紙本行程備份', 1, '只印時間與地點，不要印證件號碼。'),
];

const trip = {
  version: 1,
  revision: '2026-12-06',
  meta: {
    id: 'trip-2027-anz',
    name: '2027 澳紐兩週',
    destinations: '雪梨、紐西蘭北島與南島東岸',
    travelers: 4,
    nights: 14,
    startDate: '2027-11-11',
    endDate: '2027-11-26',
  },
  days,
  places,
  activities,
  expenses,
  packingCategories: categories,
  packing,
  rates: {
    asOf: '2026-12-05',
    status: 'quoted',
    source: 'fawazahmed0/currency-api 公開中價，非銀行牌告。數字四捨五入到小數 6 位。',
    twdPer: { USD: 33.066692, AUD: 21.769037, NZD: 17.787295, TWD: 1 },
  },
  assumptions: [
    '4 位大人、1 輛車。車能不能隨渡輪過海，還沒問租車公司。',
    '每日行程照「目前方案」：11/11 華航 23:50 直飛，約 11/12 12:15 到雪梨；11/14 紐航 11:50 到奧克蘭；11/26 06:45 紐航轉長榮離開基督城，約 21:25 到台北。',
    '機票比較頁的推薦列是另一種買法，不會自動改這本日曆。推薦回程是 11/27 凌晨到台北。',
    '四人機票查價寫在費用頁（2026-12-06 草稿）：華航 4,024.80 美元、紐航雪梨到奧克蘭 3,121.20 美元、回程 2,028.80 美元。一人大約的比較只放在機票比較頁。',
    '11/13 13:30 芭蕾與 20:00 決賽的時間鎖定。票價與座位草稿沒寫，不估算、不回填。',
    '11/12 19:00《Salome》待決定。11/13 19:00 那場不排。',
    '歌劇院一小時導覽成人提前訂 52 澳幣，是草稿引述的 2027-04-01 起官網價格，整項待決定。',
    'NZeTA 以網路 23＋IVL 35＝58 紐幣／人計入。澳洲 ETA 沒有金額。',
    '住宿、租車、渡輪、觀鯨、餐飲、燃油、大部分門票都還沒查到價格，金額留空。',
    '哈比村與 Wētā 必須預約。頁面上不放票價。',
    '電影取景只連官網，不估門票。懷托摩、曼加威羅瀑布、Kaitoke、Mt Sunday、庫克山村是可選。',
    '草稿沒寫的車程標成預留或估算，不是查過的路況。自駕線形來自公開 OSRM，不含即時路況。',
    '匯率是 2026-12-05 的公開中價，可以改。先把各幣別換成新台幣再加總，最後四捨五入到整數。',
    '渡輪預設 11/20 08:30。南島南端停在奧馬魯，不去但尼丁。',
    '雪梨住宿預設市中心／環形碼頭一帶，不是某一家旅館。',
    '回程轉機點未定。雪梨機場宵禁 23:00–06:00，決賽夜不排航班。',
    'NZTA Factsheet 56（草稿引 2026-10 版）：2026-11-01 起，有效海外駕照可在紐西蘭開 12 個月。台灣駕照要附英譯或國際駕照，而且要帶原照。',
  ],
  openQuestions: [
    '11/12 要不要看《Salome》。不要訂 11/13 19:00。',
    '雪梨住市中心，還是住奧林匹克公園。現在預設市中心。',
    '租車要隨船過海，還是威靈頓還車、皮克頓再取。',
    '11/15 要不要改去懷托摩。現在預設哈比村後直達羅托魯瓦。',
    '11/18 要不要繞瀑布或 Kaitoke。11/22 要不要去 Mt Sunday。11/23 天氣好要不要進庫克山村。',
    '南島要不要加但尼丁。現在到奧馬魯為止。',
    '回程要維持目前的轉機票，還是改成機票比較裡的華航直飛。',
  ],
  checklist: [
    { id: 'chk-rwc', text: '橄欖球世界盃決賽 4 張票', done: true, meta: '已購' },
    { id: 'chk-hotel-syd', text: '雪梨 11/12、11/13 兩晚住宿', done: false, meta: '決賽週最搶' },
    { id: 'chk-flights', text: '機票', done: false, meta: '尚未訂。一人價格見機票比較' },
    { id: 'chk-car', text: '紐西蘭租車', done: false, meta: '先問能否隨船' },
    { id: 'chk-ferry', text: '渡輪', done: false, meta: '週六班次易滿' },
    { id: 'chk-ballet', text: '11/13 13:30 澳洲芭蕾', done: false, meta: '必要時再加 11/12《Salome》' },
    { id: 'chk-visa', text: '澳洲 ETA 與紐西蘭 NZeTA', done: false, meta: '出發前用官方管道' },
    { id: 'chk-licence', text: '國際駕照或駕照英譯本', done: false, meta: '駕駛都要，並帶原照' },
    { id: 'chk-hobbiton', text: '哈比村 Hobbiton', done: false, meta: '11/15，要提早訂' },
    { id: 'chk-weta', text: '威靈頓 Wētā Workshop', done: false, meta: '11/19，要提早訂' },
  ],
  links: [
    { title: '男子橄欖球世界盃 2027 決賽', href: 'https://www.rugbyworldcup.com/2027/en/match/ce721340-d1b9-4a98-aafc-1415614b35ef' },
    { title: '前往雪梨奧林匹克公園', href: 'https://transportnsw.info/travel-info/using-public-transport/getting-to-major-event-venues/getting-to-sydney-olympic-park' },
    { title: '澳洲芭蕾 Mixed Bill', href: 'https://www.sydneyoperahouse.com/the-australian-ballet/2027-season/mixed-bill' },
    { title: 'SSO《Salome》', href: 'https://www.sydneyoperahouse.com/sydney-symphony-orchestra/2027-season/simone-young-conducts-salome' },
    { title: '雪梨歌劇院導覽', href: 'https://www.sydneyoperahouse.com/tours/sydney-opera-house-tour' },
    { title: 'NZTA 訪客開車', href: 'https://nzta.govt.nz/assets/resources/factsheets/56/docs/56-new-residents.pdf' },
    { title: 'Interislander 時刻表', href: 'https://www.interislander.co.nz/plan/ferry-timetable' },
    { title: '申請 NZeTA', href: 'https://www.immigration.govt.nz' },
    { title: '哈比村', href: 'https://www.hobbitontours.com/experiences/hobbiton-movie-set-tour/' },
    { title: 'Wētā Workshop', href: 'https://www.wetaworkshop.com/tours/wellington/experiences/tour' },
    { title: 'DOC 魔戒取景', href: 'https://www.doc.govt.nz/parks-and-recreation/places-to-go/lord-of-the-rings-locations' },
    { title: 'Kaitoke 區域公園', href: 'https://www.gw.govt.nz/parks/kaitoke-regional-park/' },
    { title: 'Mt Sunday 步道', href: 'https://www.doc.govt.nz/parks-and-recreation/places-to-go/canterbury/places/hakatere-conservation-park/things-to-do/tracks/mount-sunday-track/' },
    { title: '象岩', href: 'https://waitakinz.com/explore/elephant-rocks' },
  ],
};

const hydrated = hydrateActivities(activities, places, days);
const segments = deriveSegments(hydrated, []);
const warnings = analyze(hydrated, segments);
const problems = Object.entries(warnings).filter(([, list]) => list.length);
if (problems.length) {
  console.error(JSON.stringify(problems, null, 2));
  for (const segment of segments) if (segment.warning) console.error(segment.name, segment.warning);
  process.exit(1);
}
await writeFile(new URL('../src/data/trip.json', import.meta.url), `${JSON.stringify(trip, null, 2)}\n`);
console.log(`activities ${activities.length}, places ${places.length}, segments ${segments.length}`);
