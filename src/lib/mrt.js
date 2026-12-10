// 臺北捷運：路線與車站（依車站編號排序）、票價查詢
// 官方票價放在 public/mrt-fares.json（由 scripts/build-mrt-fares.mjs 從政府開放資料 CSV 轉出）；
// 沒有官方資料時，改用自己過去記過的「捷運A-B」金額。

const L = (id, name, color, text, list) => ({
  id, name, color, text,
  stations: list.trim().split(/\s+/).map((x) => { const [code, ...n] = x.split(':'); return { code, name: n.join(':') }; }),
});

export const MRT_LINES = [
  L('BR', '文湖線', '#C48C31', '#fff', `BR01:動物園 BR02:木柵 BR03:萬芳社區 BR04:萬芳醫院 BR05:辛亥 BR06:麟光 BR07:六張犁 BR08:科技大樓
    BR09:大安 BR10:忠孝復興 BR11:南京復興 BR12:中山國中 BR13:松山機場 BR14:大直 BR15:劍南路 BR16:西湖 BR17:港墘 BR18:文德
    BR19:內湖 BR20:大湖公園 BR21:葫洲 BR22:東湖 BR23:南港軟體園區 BR24:南港展覽館`),
  L('R', '淡水信義線', '#E3002C', '#fff', `R02:象山 R03:台北101/世貿 R04:信義安和 R05:大安 R06:大安森林公園 R07:東門 R08:中正紀念堂 R09:台大醫院
    R10:台北車站 R11:中山 R12:雙連 R13:民權西路 R14:圓山 R15:劍潭 R16:士林 R17:芝山 R18:明德 R19:石牌 R20:唭哩岸 R21:奇岩
    R22:北投 R22A:新北投 R23:復興崗 R24:忠義 R25:關渡 R26:竹圍 R27:紅樹林 R28:淡水`),
  L('G', '松山新店線', '#008659', '#fff', `G01:新店 G02:新店區公所 G03:七張 G03A:小碧潭 G04:大坪林 G05:景美 G06:萬隆 G07:公館 G08:台電大樓 G09:古亭
    G10:中正紀念堂 G11:小南門 G12:西門 G13:北門 G14:中山 G15:松江南京 G16:南京復興 G17:台北小巨蛋 G18:南京三民 G19:松山`),
  L('O', '中和新蘆線', '#F8B61C', '#1f1f1f', `O01:南勢角 O02:景安 O03:永安市場 O04:頂溪 O05:古亭 O06:東門 O07:忠孝新生 O08:松江南京 O09:行天宮
    O10:中山國小 O11:民權西路 O12:大橋頭 O13:台北橋 O14:菜寮 O15:三重 O16:先嗇宮 O17:頭前庄 O18:新莊 O19:輔大 O20:丹鳳 O21:迴龍
    O50:三重國小 O51:三和國中 O52:徐匯中學 O53:三民高中 O54:蘆洲`),
  L('BL', '板南線', '#0070BD', '#fff', `BL01:頂埔 BL02:永寧 BL03:土城 BL04:海山 BL05:亞東醫院 BL06:府中 BL07:板橋 BL08:新埔 BL09:江子翠 BL10:龍山寺
    BL11:西門 BL12:台北車站 BL13:善導寺 BL14:忠孝新生 BL15:忠孝復興 BL16:忠孝敦化 BL17:國父紀念館 BL18:市政府 BL19:永春 BL20:後山埤
    BL21:昆陽 BL22:南港 BL23:南港展覽館`),
  L('Y', '環狀線', '#FFDB00', '#1f1f1f', `Y07:大坪林 Y08:十四張 Y09:秀朗橋 Y10:景平 Y11:景安 Y12:中和 Y13:橋和 Y14:中原 Y15:板新 Y16:板橋
    Y17:新埔民生 Y18:頭前庄 Y19:幸福 Y20:新北產業園區`),
];

// 常見簡稱 → 正式站名（歧義的簡稱如「南京」「碧潭」不轉）
const ALIASES = {
  北車: '台北車站', 台北車: '台北車站', 台北: '台北車站', 小巨蛋: '台北小巨蛋', 民權西: '民權西路', 南展: '南港展覽館',
  南港展覽: '南港展覽館', 新生: '忠孝新生', 101: '台北101/世貿', 台北101: '台北101/世貿', 世貿: '台北101/世貿', 中小: '中山國小',
  中國: '中山國中', 大湖: '大湖公園', 南軟: '南港軟體園區', 中正: '中正紀念堂', 中正紀念: '中正紀念堂', 國父: '國父紀念館', 國館: '國父紀念館',
  台大: '台大醫院', 台電: '台電大樓', 新店區所: '新店區公所', 亞東: '亞東醫院', 萬芳: '萬芳醫院', 森林公園: '大安森林公園', 科技: '科技大樓',
};
// 站名正規化：臺→台、去空白、統一斜線、去掉結尾的「站」（台北車站除外）、套用簡稱
export const normStation = (s) => {
  let n = String(s || '').trim().replace(/臺/g, '台').replace(/\s+/g, '').replace(/[／∕]/g, '/');
  if (n !== '台北車站') n = n.replace(/站$/, '');
  return ALIASES[n] || n;
};

// 每個站名出現在哪些路線（轉乘站會有多條）
export const STATION_LINES = (() => {
  const m = new Map();
  MRT_LINES.forEach((l) => l.stations.forEach((s) => {
    const k = s.name;
    if (!m.has(k)) m.set(k, []);
    m.get(k).push({ line: l.id, code: s.code, color: l.color, text: l.text });
  }));
  return m;
})();
export const ALL_STATIONS = [...STATION_LINES.keys()];

// ---- 官方票價表 ----
// 格式：{ source, updated, stations: [站名...], fares: [上三角矩陣壓成一維] }
// 存在使用者資料（users/{uid}.mrtFares），所有裝置共用
const CODE_TO_NAME = (() => {
  const m = new Map();
  MRT_LINES.forEach((l) => l.stations.forEach((s) => m.set(s.code, s.name)));
  return m;
})();
const tableIdx = new WeakMap();
const idxOf = (t) => {
  if (!tableIdx.has(t)) tableIdx.set(t, new Map(t.stations.map((n, i) => [normStation(n), i])));
  return tableIdx.get(t);
};
const triIndex = (i, j, n) => i * n - (i * (i + 1)) / 2 + (j - i - 1);

export function officialFare(table, a, b) {
  if (!table?.stations || !table?.fares) return null;
  const idx = idxOf(table);
  let i = idx.get(normStation(a)), j = idx.get(normStation(b));
  if (i === undefined || j === undefined || i === j) return null;
  if (i > j) [i, j] = [j, i];
  const v = table.fares[triIndex(i, j, table.stations.length)];
  return v > 0 ? v : null;
}

// 把 [起站, 訖站, 票價] 清單組成票價表；回傳 { table, filled, unknown }
function buildTable(pairs, source) {
  const stations = ALL_STATIONS;
  const n = stations.length;
  const idx = new Map(stations.map((s, i) => [s, i]));
  const fares = new Array((n * (n - 1)) / 2).fill(0);
  const unknown = new Set();
  let filled = 0;
  for (const [a0, b0, f] of pairs) {
    const a = normStation(a0), b = normStation(b0);
    let i = idx.get(a), j = idx.get(b);
    if (i === undefined) { unknown.add(a0); continue; }
    if (j === undefined) { unknown.add(b0); continue; }
    if (i === j || !(f > 0)) continue;
    if (i > j) [i, j] = [j, i];
    const k = triIndex(i, j, n);
    if (!fares[k]) filled++;
    fares[k] = f;
  }
  return { table: { source, updated: new Date().toISOString().slice(0, 10), stations, fares }, filled, total: fares.length, unknown: [...unknown] };
}

// 從政府資料開放平臺下載的「臺北捷運系統票價」CSV（UTF-8 或 Big5）
export function parseFareCSV(buffer) {
  let text = new TextDecoder('utf-8').decode(buffer);
  if (text.includes('�')) {
    try { text = new TextDecoder('big5').decode(buffer); } catch { /* 瀏覽器不支援 big5 */ }
  }
  text = text.replace(/^﻿/, '');
  const rows = text.split(/\r?\n/).filter((l) => l.trim()).map((l) => l.split(',').map((c) => c.replace(/^"|"$/g, '').trim()));
  const head = rows[0] || [];
  const find = (...keys) => head.findIndex((h) => keys.some((k) => h.includes(k)));
  const iFrom = find('起站', '起點', '出發');
  const iTo = find('訖站', '迄站', '終點', '到達', '目的');
  const iFare = find('全票', '一般票', '普通票', '票價');
  if (iFrom < 0 || iTo < 0 || iFare < 0) throw new Error(`找不到起站／訖站／票價欄位（表頭：${head.join('、')}）`);
  const pairs = rows.slice(1).map((r) => [r[iFrom], r[iTo], Number(String(r[iFare]).replace(/[$,]/g, ''))]);
  return buildTable(pairs, '政府資料開放平臺 CSV');
}

// 從 TDX（交通部運輸資料流通服務平臺）抓臺北捷運與環狀線（新北捷運）的起訖站票價
const TDX_TOKEN = 'https://tdx.transportdata.tw/auth/realms/TDXConnect/protocol/openid-connect/token';
const TDX_ODFARE = (op) => `https://tdx.transportdata.tw/api/basic/v2/Rail/Metro/ODFare/${op}?$format=JSON`;

export async function fetchTdxFares(clientId, clientSecret) {
  const tr = await fetch(TDX_TOKEN, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'client_credentials', client_id: clientId.trim(), client_secret: clientSecret.trim() }),
  });
  if (!tr.ok) throw new Error(tr.status === 401 || tr.status === 400 ? 'Client ID 或 Client Secret 不正確' : `取得授權失敗（${tr.status}）`);
  const { access_token: token } = await tr.json();
  const pairs = [];
  const nameOf = (id, nm) => CODE_TO_NAME.get(id) || nm?.Zh_tw || id;
  for (const op of ['TRTC', 'NTMC']) {
    const r = await fetch(TDX_ODFARE(op), { headers: { authorization: `Bearer ${token}` } });
    if (!r.ok) {
      if (op === 'TRTC') throw new Error(`下載票價失敗（${r.status}）`);
      continue; // 環狀線資料抓不到就略過
    }
    const list = await r.json();
    for (const it of list) {
      const fares = it.Fares || [];
      const adult = fares.filter((f) => f.FareClass === 1);
      const pick = adult.find((f) => f.TicketType === 1) || adult[0] || fares[0];
      if (!pick) continue;
      pairs.push([nameOf(it.OriginStationID, it.OriginStationName), nameOf(it.DestinationStationID, it.DestinationStationName), Number(pick.Price)]);
    }
  }
  if (!pairs.length) throw new Error('TDX 沒有回傳票價資料');
  return buildTable(pairs, 'TDX 運輸資料流通服務平臺');
}

// ---- 自己過去的「捷運A-B」紀錄：只用來提供「最近路線」快速選站，不用來算票價 ----
export const TRIP_RE = /^捷運\s*(.+?)\s*[-－~→]\s*(.+?)\s*$/;
export function recentTrips(records, limit = 8) {
  const m = new Map();
  records.forEach((r) => {
    if (r.type !== 'expense') return;
    const t = TRIP_RE.exec(r.note || '');
    if (!t) return;
    const a = normStation(t[1]), b = normStation(t[2]);
    if (!STATION_LINES.has(a) || !STATION_LINES.has(b)) return;
    const key = `${a}|${b}`;
    const e = m.get(key) || { a, b, date: '', count: 0 };
    e.count++;
    if (r.date > e.date) e.date = r.date;
    m.set(key, e);
  });
  return [...m.values()].sort((x, y) => y.count - x.count || (x.date < y.date ? 1 : -1)).slice(0, limit);
}
