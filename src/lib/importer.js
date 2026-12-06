// CSV 匯入：自動辨識「本 App 匯出格式」與「簡單記帳 SMoney 匯出格式」
import { parseCSV, SWATCHES } from './utils.js';

const normDate = (s) => {
  const m = String(s || '').trim().match(/^(\d{4})[/.-](\d{1,2})[/.-](\d{1,2})/);
  return m ? `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}` : '';
};
const normAmount = (s) => Number(String(s ?? '').replace(/[$,\s]/g, ''));
const normType = (s) => (/收|inc/i.test(String(s)) ? 'income' : 'expense');

// 依分類名稱猜圖示（由上往下比對，先中先贏）
const ICON_RULES = [
  [/早餐/, 'egg-fried'], [/午餐|便當/, 'utensils-crossed'], [/晚餐|宵夜/, 'soup'], [/飲品|飲料|咖啡|茶/, 'cup-soda'],
  [/點心|甜點|零食/, 'cake-slice'], [/食材|買菜|超市/, 'basket'], [/旅行|旅遊|住宿/, 'plane'], [/飲食|餐/, 'utensils'],
  [/發票/, 'receipt'], [/交通|車|捷運|油/, 'bus'], [/日用/, 'spray-can'], [/禮券|票/, 'ticket'], [/禮物|送禮/, 'gift'], [/購物|消費|衣/, 'shopping-bag'],
  [/約會/, 'heart'], [/社交|聚餐|朋友/, 'users'], [/娛樂|遊戲/, 'gamepad'], [/學習|教育|書|課/, 'book'],
  [/醫療|藥/, 'pill'], [/健康|運動/, 'heart-pulse'], [/房租|租金|居住|房/, 'house'], [/數位|3C|訂閱|軟體/, 'laptop'],
  [/郵局|銀行|戶頭|提出|提款/, 'landmark'], [/股息|配息/, 'trending-up'], [/利息|定存/, 'piggy-bank'],
  [/投資/, 'candlestick'], [/獎金/, 'gift'], [/薪水|薪資/, 'banknote'], [/生活費/, 'wallet'], [/回饋|返現/, 'coins'],
  [/中獎|彩券/, 'trophy'], [/交易|買賣|金主/, 'hand-coins'], [/錢包|餘額/, 'wallet'], [/其他/, 'more'],
];
export const guessIcon = (name) => ICON_RULES.find(([re]) => re.test(name))?.[1] || 'tag';

// 解析 CSV → { format, rows: [{date,type,categoryName,group,amount,note}], invalid }
export function parseImport(text) {
  const all = parseCSV(text);
  if (!all.length) return { format: 'unknown', rows: [], invalid: 0 };
  const head = all[0].map((h) => h.trim());
  let format = 'basic', body = all, pick;

  if (head.includes('記帳日期') && head.includes('次分類')) {
    // SMoney：記帳日期, 分類(支出/收入), 主分類, 次分類, 金額, 幣別, 更新日期, 備註
    format = 'smoney';
    const ix = (k) => head.indexOf(k);
    const [iD, iT, iM, iS, iA, iN] = ['記帳日期', '分類', '主分類', '次分類', '金額', '備註'].map(ix);
    body = all.slice(1);
    pick = (r) => ({ date: r[iD], type: r[iT], group: (r[iM] || '').trim(), categoryName: (r[iS] || r[iM] || '其他').trim(), amount: r[iA], note: r[iN] });
  } else {
    // 本 App：日期, 類型, 分類, 金額, 備註
    if (head[0]?.includes('日期')) body = all.slice(1);
    pick = (r) => ({ date: r[0], type: r[1], group: '', categoryName: (r[2] || '其他').trim(), amount: r[3], note: r[4] });
  }

  let invalid = 0;
  const rows = [];
  body.forEach((r) => {
    const x = pick(r);
    const row = { ...x, date: normDate(x.date), type: normType(x.type), amount: normAmount(x.amount), note: String(x.note || '').trim() };
    if (!row.date || !(row.amount > 0)) { invalid++; return; }
    rows.push(row);
  });
  return { format, rows, invalid };
}

// 比對現有資料，算出要新增的分類與重複的紀錄
export function planImport(parsed, categories, records, catMap) {
  const key = (date, type, cat, amount, note) => `${date}|${type}|${cat}|${Number(amount)}|${note || ''}`;
  const existing = new Map();
  records.forEach((r) => {
    const k = key(r.date, r.type, catMap[r.categoryId]?.name || '', r.amount, r.note);
    existing.set(k, (existing.get(k) || 0) + 1);
  });

  const known = new Set(categories.map((c) => `${c.type}|${c.name}`));
  const freq = new Map();
  const toImport = [];
  let duplicates = 0;
  parsed.rows.forEach((r) => {
    const k = key(r.date, r.type, r.categoryName, r.amount, r.note);
    if (existing.get(k) > 0) { existing.set(k, existing.get(k) - 1); duplicates++; return; }
    toImport.push(r);
    const ck = `${r.type}|${r.categoryName}`;
    if (!known.has(ck)) freq.set(ck, (freq.get(ck) || 0) + 1);
  });

  let i = categories.length;
  const newCategories = [...freq.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([ck, n], j) => {
      const [type, name] = ck.split('|');
      return { type, name, icon: guessIcon(name), color: SWATCHES[(i + j) % SWATCHES.length], order: i + j, count: n };
    });

  const dates = toImport.map((r) => r.date).sort();
  return {
    format: parsed.format, toImport, duplicates, invalid: parsed.invalid, newCategories,
    expense: toImport.filter((r) => r.type === 'expense').length,
    income: toImport.filter((r) => r.type === 'income').length,
    from: dates[0], to: dates[dates.length - 1],
  };
}
