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

// ---- 官方票價（public/mrt-fares.json），找不到檔案就回傳 null ----
let officialPromise = null;
export function loadOfficialFares() {
  if (!officialPromise) {
    officialPromise = fetch('./mrt-fares.json', { cache: 'no-cache' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d?.stations || !d?.fares) return null;
        const idx = new Map(d.stations.map((n, i) => [normStation(n), i]));
        return { ...d, idx };
      })
      .catch(() => null);
  }
  return officialPromise;
}
// fares 是上三角矩陣壓成一維：fare(i,j), i<j
export function officialFare(data, a, b) {
  if (!data) return null;
  let i = data.idx.get(normStation(a)), j = data.idx.get(normStation(b));
  if (i === undefined || j === undefined) return null;
  if (i === j) return null;
  if (i > j) [i, j] = [j, i];
  const n = data.stations.length;
  const k = i * n - (i * (i + 1)) / 2 + (j - i - 1);
  const v = data.fares[k];
  return v > 0 ? v : null;
}

// ---- 從自己過去的「捷運A-B」紀錄找票價（雙向，取最近一次） ----
export const TRIP_RE = /^捷運\s*(.+?)\s*[-－~→]\s*(.+?)\s*$/;
export function historyTrips(records) {
  const m = new Map();
  records.forEach((r) => {
    if (r.type !== 'expense') return;
    const t = TRIP_RE.exec(r.note || '');
    if (!t) return;
    const a = normStation(t[1]), b = normStation(t[2]);
    const key = [a, b].sort().join('|');
    const e = m.get(key) || { a, b, amount: r.amount, date: '', count: 0 };
    e.count++;
    if (r.date >= e.date) { e.date = r.date; e.amount = r.amount; e.a = a; e.b = b; }
    m.set(key, e);
  });
  return m;
}
export const historyFare = (trips, a, b) => trips.get([normStation(a), normStation(b)].sort().join('|')) || null;
