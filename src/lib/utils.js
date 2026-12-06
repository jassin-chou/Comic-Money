// ---------- 日期 ----------
export const pad = (n) => String(n).padStart(2, '0');
export const toKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const todayKey = () => toKey(new Date());
export const parseKey = (k) => {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const ymKey = (y, m) => `${y}-${pad(m)}`; // m: 1-12
export const daysInMonth = (y, m) => new Date(y, m, 0).getDate(); // m: 1-12
export const WEEK = ['日', '一', '二', '三', '四', '五', '六'];
export const weekday = (k) => '星期' + WEEK[parseKey(k).getDay()];
export const addDays = (k, n) => {
  const d = parseKey(k);
  d.setDate(d.getDate() + n);
  return toKey(d);
};

// ---------- 金額 ----------
export const fmt = (n) => {
  const v = Math.round((Number(n) || 0) * 100) / 100;
  return v.toLocaleString('zh-TW', { maximumFractionDigits: 2 });
};
export const money = (n) => `$${fmt(n)}`;
export const signed = (n) => (n < 0 ? `$-${fmt(-n)}` : `$${fmt(n)}`);

// 簡易計算機：只允許數字與 + - * / . 不使用 eval
export function calc(expr) {
  const tokens = String(expr).replace(/×/g, '*').replace(/÷/g, '/').match(/\d+\.?\d*|\.\d+|[+\-*/]/g);
  if (!tokens) return 0;
  const out = [];
  const ops = [];
  const prec = { '+': 1, '-': 1, '*': 2, '/': 2 };
  const apply = () => {
    const b = out.pop() ?? 0, a = out.pop() ?? 0, o = ops.pop();
    out.push(o === '+' ? a + b : o === '-' ? a - b : o === '*' ? a * b : b === 0 ? 0 : a / b);
  };
  let expectNum = true;
  for (const t of tokens) {
    if (/[+\-*/]/.test(t)) {
      if (expectNum) continue; // 忽略連續運算子
      while (ops.length && prec[ops[ops.length - 1]] >= prec[t]) apply();
      ops.push(t);
      expectNum = true;
    } else {
      out.push(parseFloat(t));
      expectNum = false;
    }
  }
  if (expectNum && ops.length) ops.pop();
  while (ops.length) apply();
  const r = out[0] ?? 0;
  return Math.round(r * 100) / 100;
}

// ---------- 預設分類 ----------
export const DEFAULT_CATEGORIES = [
  ['expense', '早餐', 'egg-fried', '#FFD97D'],
  ['expense', '午餐', 'utensils-crossed', '#F9A86B'],
  ['expense', '晚餐', 'soup', '#F58B8B'],
  ['expense', '飲品', 'cup-soda', '#C9A27E'],
  ['expense', '點心', 'cake-slice', '#F7B8D0'],
  ['expense', '交通', 'bus', '#8EC5E8'],
  ['expense', '購物', 'shopping-bag', '#F6A5C0'],
  ['expense', '娛樂', 'gamepad', '#B9A3E3'],
  ['expense', '日用品', 'spray-can', '#9AD7C9'],
  ['expense', '居住', 'house', '#A7C7A0'],
  ['expense', '醫療', 'pill', '#E88DB8'],
  ['expense', '其他', 'package', '#C8C8C8'],
  ['income', '薪水', 'banknote', '#7FD1C7'],
  ['income', '獎金', 'gift', '#F5A623'],
  ['income', '零用錢', 'piggy-bank', '#F7B8D0'],
  ['income', '股息', 'trending-up', '#8EC5E8'],
  ['income', '投資', 'candlestick', '#B9A3E3'],
  ['income', '其他', 'sparkles', '#C8C8C8'],
].map(([type, name, icon, color], i) => ({ type, name, icon, color, order: i }));

export const SWATCHES = [
  '#FFD97D', '#F9A86B', '#F58B8B', '#F7B8D0', '#E88DB8', '#B9A3E3',
  '#8EC5E8', '#7FD1C7', '#9AD7C9', '#A7C7A0', '#C9A27E', '#C8C8C8',
];

// ---------- 主題 ----------
export const THEMES = {
  candy: { name: '糖果', bg: '#7EC8E3', bg2: '#A6DDF0', exp: '#F7C6D3', expInk: '#E8457C', inc: '#A8DCE3', incInk: '#2AA7B8', accent: '#FFC94A', paper: '#FFFFFF', ink: '#1F1F1F', soft: '#F4F4F4' },
  sunset: { name: '夕陽', bg: '#F59E62', bg2: '#FBC58F', exp: '#FFC2A8', expInk: '#E2572B', inc: '#FFE08A', incInk: '#C98A00', accent: '#8F6BD8', paper: '#FFFDF8', ink: '#1F1F1F', soft: '#FFF2E6' },
  mint: { name: '薄荷', bg: '#6CCFA8', bg2: '#A6E6CB', exp: '#FFC6C6', expInk: '#E04E5A', inc: '#BFEBD8', incInk: '#1A9A6A', accent: '#FFD34E', paper: '#FFFFFF', ink: '#1F1F1F', soft: '#F0FAF5' },
  grape: { name: '葡萄', bg: '#9C86E0', bg2: '#C3B5F0', exp: '#F7C2E4', expInk: '#C8379A', inc: '#C9E6FA', incInk: '#2E86C9', accent: '#FFD54F', paper: '#FFFFFF', ink: '#1F1F1F', soft: '#F5F2FD' },
  lemon: { name: '檸檬', bg: '#F7D44C', bg2: '#FBE68D', exp: '#FFB8B8', expInk: '#E0414B', inc: '#B8E3F5', incInk: '#1F8DC0', accent: '#3BB273', paper: '#FFFFFF', ink: '#1F1F1F', soft: '#FFFBEA' },
  night: { name: '暗夜', bg: '#24263A', bg2: '#33364F', exp: '#F48FB1', expInk: '#FF7EAA', inc: '#80DEEA', incInk: '#5FD8E8', accent: '#FFD54F', paper: '#2E3047', ink: '#F2F2F2', soft: '#3A3D58' },
};

export function applyTheme(key) {
  const t = THEMES[key] || THEMES.candy;
  const r = document.documentElement.style;
  Object.entries(t).forEach(([k, v]) => k !== 'name' && r.setProperty(`--${k}`, v));
  r.setProperty('--line', key === 'night' ? '#0E0F18' : '#1F1F1F');
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', t.bg);
}

// ---------- 字體 ----------
export const FONT_SIZES = { s: ['小', 14], m: ['標準', 16], l: ['大', 18], xl: ['特大', 20] };
export const FONT_FAMILIES = {
  noto: { name: '思源黑體', css: "'Noto Sans TC'", url: 'Noto+Sans+TC:wght@500;700;900' },
  round: { name: '圓體', css: "'Chiron GoRound TC'", url: 'Chiron+GoRound+TC:wght@500;700;900' },
  huninn: { name: '粉圓', css: "'Huninn'", url: 'Huninn' },
  wenkai: { name: '文楷', css: "'LXGW WenKai TC'", url: 'LXGW+WenKai+TC:wght@400;700' },
  system: { name: '系統字型', css: "-apple-system, 'PingFang TC', 'Microsoft JhengHei'", url: '' },
};
export function applyFont(family = 'noto', size = 'm') {
  const f = FONT_FAMILIES[family] || FONT_FAMILIES.noto;
  if (f.url && !document.getElementById('font-' + family)) {
    const l = document.createElement('link');
    l.id = 'font-' + family;
    l.rel = 'stylesheet';
    l.href = `https://fonts.googleapis.com/css2?family=${f.url}&display=swap`;
    document.head.appendChild(l);
  }
  const r = document.documentElement.style;
  r.setProperty('--font', `${f.css}, -apple-system, 'PingFang TC', 'Microsoft JhengHei', sans-serif`);
  r.fontSize = `${(FONT_SIZES[size] || FONT_SIZES.m)[1]}px`;
}

// ---------- 雜項 ----------
export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

export async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function sumBy(records, type) {
  return records.reduce((s, r) => (r.type === type ? s + Number(r.amount || 0) : s), 0);
}

export function groupByDate(records) {
  const map = new Map();
  [...records]
    .sort((a, b) => (a.date === b.date ? (b.createdAt || 0) - (a.createdAt || 0) : a.date < b.date ? 1 : -1))
    .forEach((r) => {
      if (!map.has(r.date)) map.set(r.date, []);
      map.get(r.date).push(r);
    });
  return [...map.entries()];
}

// CSV
export function toCSV(rows) {
  const esc = (v) => {
    const s = String(v ?? '');
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return '﻿' + rows.map((r) => r.map(esc).join(',')).join('\n');
}
export function parseCSV(text) {
  const rows = [];
  let row = [], cur = '', q = false;
  text = text.replace(/^﻿/, '');
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cur += '"'; i++; }
      else if (c === '"') q = false;
      else cur += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(cur); cur = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cur); rows.push(row); row = []; cur = '';
    } else cur += c;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  return rows.filter((r) => r.some((x) => x.trim()));
}
