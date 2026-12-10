// 把臺北捷運官方票價 CSV（政府資料開放平臺「臺北捷運系統票價」）轉成 public/mrt-fares.json
// 用法：node scripts/build-mrt-fares.mjs <票價.csv>
import { readFileSync, writeFileSync } from 'node:fs';
import { ALL_STATIONS, normStation } from '../src/lib/mrt.js';

const file = process.argv[2];
if (!file) { console.error('用法：node scripts/build-mrt-fares.mjs <票價.csv>'); process.exit(1); }

let text = readFileSync(file);
// 自動判斷編碼（UTF-8 / Big5）
let csv = new TextDecoder('utf-8').decode(text);
if (csv.includes('�')) csv = new TextDecoder('big5').decode(text);
csv = csv.replace(/^﻿/, '');

const rows = csv.split(/\r?\n/).filter((l) => l.trim()).map((l) => l.split(',').map((c) => c.replace(/^"|"$/g, '').trim()));
const head = rows[0];
const find = (...keys) => head.findIndex((h) => keys.some((k) => h.includes(k)));
const iFrom = find('起站', '起點', '出發');
const iTo = find('訖站', '迄站', '終點', '到達', '目的');
const iFare = find('全票', '一般票', '普通票', '票價');
if (iFrom < 0 || iTo < 0 || iFare < 0) {
  console.error('找不到欄位，表頭是：', head);
  process.exit(1);
}
console.log('使用欄位：', head[iFrom], '/', head[iTo], '/', head[iFare]);

const stations = ALL_STATIONS;
const idx = new Map(stations.map((n, i) => [n, i]));
const n = stations.length;
const fares = new Array((n * (n - 1)) / 2).fill(0);
const unknown = new Map();
let filled = 0;
for (const r of rows.slice(1)) {
  const a = normStation(r[iFrom]), b = normStation(r[iTo]), f = Number(r[iFare]);
  let i = idx.get(a), j = idx.get(b);
  if (i === undefined) { unknown.set(a, (unknown.get(a) || 0) + 1); continue; }
  if (j === undefined) { unknown.set(b, (unknown.get(b) || 0) + 1); continue; }
  if (i === j || !(f > 0)) continue;
  if (i > j) [i, j] = [j, i];
  const k = i * n - (i * (i + 1)) / 2 + (j - i - 1);
  if (!fares[k]) filled++;
  fares[k] = f;
}
writeFileSync('public/mrt-fares.json', JSON.stringify({ source: '臺北捷運系統票價（政府資料開放平臺）', updated: new Date().toISOString().slice(0, 10), stations, fares }));
console.log(`完成：${filled} / ${fares.length} 組站點有票價`);
if (unknown.size) console.log('對不到的站名（請檢查）：', [...unknown.keys()].join('、'));
