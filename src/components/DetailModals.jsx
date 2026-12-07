// 彈跳視窗：分類明細、單筆紀錄明細
import { useEffect, useMemo, useRef, useState } from 'react';
import RecordList from './RecordList.jsx';
import { CatGlyph } from '../lib/icons.jsx';
import { fmt, money, weekday, parseKey, addDays, daysInMonth, todayKey } from '../lib/utils.js';
import { X, Pencil, Trash2, CopyPlus, CalendarDays, Tag, StickyNote, User, Repeat, Clock, FileInput, ChevronLeft, ChevronRight } from 'lucide-react';

// ---------------- 前後切換（日／月／年） ----------------
const pad2 = (n) => String(n).padStart(2, '0');
function rangeKind(from, to) {
  if (from === to) return 'day';
  const [y, m] = from.split('-').map(Number);
  if (from.endsWith('-01') && to === `${y}-${pad2(m)}-${daysInMonth(y, m)}`) return 'month';
  if (from.endsWith('-01-01') && to === `${y}-12-31`) return 'year';
  return null;
}
function shiftRange(from, kind, n) {
  if (kind === 'day') {
    const d = addDays(from, n);
    return { from: d, to: d, label: `${d.replace(/-/g, '/')} ${weekday(d)}`, short: `${Number(d.slice(5, 7))}/${Number(d.slice(8))}` };
  }
  const [y, m] = from.split('-').map(Number);
  if (kind === 'month') {
    const idx = y * 12 + (m - 1) + n, yy = Math.floor(idx / 12), mm = (idx % 12) + 1;
    return { from: `${yy}-${pad2(mm)}-01`, to: `${yy}-${pad2(mm)}-${daysInMonth(yy, mm)}`, label: `${yy}年${mm}月`, short: `${mm}月` };
  }
  const yy = y + n;
  return { from: `${yy}-01-01`, to: `${yy}-12-31`, label: `${yy}年`, short: `${yy}年` };
}

// 回傳目前顯示的區間，與切換用的 prev / next；可用 ← → 鍵與左右滑動
function useShiftableRange({ from, to, label, isTop }) {
  const kind = rangeKind(from, to);
  const [n, setN] = useState(0);
  const cur = kind && n ? shiftRange(from, kind, n) : { from, to, label };
  const prev = kind ? shiftRange(from, kind, n - 1) : null;
  const next = kind ? shiftRange(from, kind, n + 1) : null;
  useEffect(() => {
    if (!kind || !isTop) return;
    const h = (e) => {
      if (e.target.tagName === 'INPUT') return;
      if (e.key === 'ArrowLeft') setN((x) => x - 1);
      if (e.key === 'ArrowRight') setN((x) => x + 1);
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [kind, isTop]);
  const touch = useRef(null);
  const swipe = kind ? {
    onTouchStart: (e) => { touch.current = [e.touches[0].clientX, e.touches[0].clientY]; },
    onTouchEnd: (e) => {
      if (!touch.current) return;
      const dx = e.changedTouches[0].clientX - touch.current[0], dy = e.changedTouches[0].clientY - touch.current[1];
      touch.current = null;
      if (Math.abs(dx) > 60 && Math.abs(dy) < 50) setN((x) => x + (dx < 0 ? 1 : -1));
    },
  } : {};
  const unit = { day: '天', month: '個月', year: '年' }[kind];
  return { ...cur, kind, prev, next, unit, shifted: n !== 0, go: (d) => setN((x) => x + d), reset: () => setN(0), swipe };
}

function RangeNav({ r }) {
  if (!r.kind) return null;
  const isToday = r.kind === 'day' && r.from === todayKey();
  return (
    <div className="range-nav">
      <button onClick={() => r.go(-1)} aria-label={`上一${r.unit}`}><ChevronLeft size={18} strokeWidth={2.8} />{r.prev.short}</button>
      <span className="range-nav-mid">
        {r.shifted ? <button className="link" onClick={r.reset}>回到原本</button> : <small>{isToday ? '今天' : `← → 切換${r.kind === 'day' ? '日期' : r.kind === 'month' ? '月份' : '年份'}`}</small>}
      </span>
      <button onClick={() => r.go(1)} aria-label={`下一${r.unit}`}>{r.next.short}<ChevronRight size={18} strokeWidth={2.8} /></button>
    </div>
  );
}

// 第二層以後的視窗：較窄、背景不再加深、關閉鈕改成返回
function Modal({ onClose, children, className = '', depth = 0, swipe = {} }) {
  return (
    <div className={`sheet-backdrop ${depth ? 'nested' : ''}`} onClick={onClose}>
      <div className={`sheet detail-sheet ${depth ? 'nested' : ''} ${className}`} style={{ '--depth': Math.min(depth, 3) }} onClick={(e) => e.stopPropagation()} {...swipe}>{children}</div>
    </div>
  );
}

function CloseBtn({ depth, onClose }) {
  return depth ? (
    <button className="icon-btn detail-close back" onClick={onClose} aria-label="返回"><ChevronLeft size={22} strokeWidth={2.8} /></button>
  ) : (
    <button className="icon-btn detail-close" onClick={onClose} aria-label="關閉"><X size={20} strokeWidth={2.6} /></button>
  );
}

const fmtTime = (t) => {
  if (!t) return '';
  const d = new Date(t);
  return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

// ---------------- 分類明細 ----------------
export function CategoryDetail({ s, categoryId, type, from: from0, to: to0, label: label0, onClose, onOpenRecord, depth = 0, isTop = true }) {
  const rng = useShiftableRange({ from: from0, to: to0, label: label0, isTop });
  const { from, to, label } = rng;
  const cat = s.catMap[categoryId];
  const inRange = useMemo(() => s.records.filter((r) => r.date >= from && r.date <= to), [s.records, from, to]);
  const list = useMemo(() => inRange.filter((r) => r.categoryId === categoryId && r.type === type), [inRange, categoryId, type]);
  const total = list.reduce((a, r) => a + r.amount, 0);
  const typeTotal = inRange.filter((r) => r.type === type).reduce((a, r) => a + r.amount, 0);
  const max = list.reduce((m, r) => (r.amount > (m?.amount || 0) ? r : m), null);
  const days = Math.round((parseKey(to) - parseKey(from)) / 864e5) + 1;

  // 小趨勢：區間 > 62 天按月，否則按日
  const bars = useMemo(() => {
    const b = [];
    if (days > 62) {
      const d = parseKey(from); d.setDate(1);
      while (`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}` <= to.slice(0, 7)) {
        const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        b.push({ k, label: `${d.getMonth() + 1}月`, v: 0 });
        d.setMonth(d.getMonth() + 1);
      }
      list.forEach((r) => { const x = b.find((y) => y.k === r.date.slice(0, 7)); if (x) x.v += r.amount; });
    } else {
      for (let k = from; k <= to; k = addDays(k, 1)) b.push({ k, label: String(Number(k.slice(8))), v: 0 });
      const ix = Object.fromEntries(b.map((x, i) => [x.k, i]));
      list.forEach((r) => { if (ix[r.date] !== undefined) b[ix[r.date]].v += r.amount; });
    }
    return b;
  }, [list, from, to, days]);
  const top = Math.max(1, ...bars.map((b) => b.v));

  return (
    <Modal onClose={onClose} depth={depth} className="cat-detail" swipe={rng.swipe}>
      <div className="detail-hero" style={{ background: cat?.color || 'var(--soft)' }}>
        <CloseBtn depth={depth} onClose={onClose} />
        <span className="cat-icon lg"><CatGlyph icon={cat?.icon || 'tag'} /></span>
        <div className="detail-hero-text">
          <small>{label} · {type === 'expense' ? '支出' : '收入'}</small>
          <b>{cat?.name || '已刪除分類'}</b>
        </div>
        <div className="detail-hero-amt">{type === 'expense' ? '-' : ''}{money(total)}</div>
      </div>
      <RangeNav r={rng} />

      <div className="detail-stats">
        <div><small>筆數</small><b>{list.length}</b></div>
        <div><small>佔{type === 'expense' ? '支出' : '收入'}</small><b>{typeTotal ? ((total / typeTotal) * 100).toFixed(1) : 0}%</b></div>
        <div><small>平均每筆</small><b>{money(list.length ? Math.round(total / list.length) : 0)}</b></div>
        <div><small>最高一筆</small><b>{money(max?.amount || 0)}</b></div>
      </div>

      {list.length > 0 && (
        <div className="detail-bars">
          {bars.map((b) => (
            <div key={b.k} className="detail-bar" title={`${b.label}：${fmt(b.v)}`}>
              <i style={{ height: `${(b.v / top) * 100}%`, background: cat?.color || 'var(--exp)' }} />
              <span>{bars.length > 16 && !b.label.includes('月') && Number(b.label) % 5 !== 1 ? '' : b.label}</span>
            </div>
          ))}
        </div>
      )}

      <div className="detail-list">
        <RecordList records={list} catMap={s.catMap} onEdit={onOpenRecord} members={s.ledger?.memberNames} empty="這段期間沒有紀錄" />
      </div>
    </Modal>
  );
}

// ---------------- 單筆紀錄明細 ----------------
export function RecordDetail({ s, record, onClose, onEdit, onDelete, onDuplicate, depth = 0 }) {
  const r = s.records.find((x) => x.id === record.id) || record; // 編輯後即時更新
  const cat = s.catMap[r.categoryId];
  const members = s.ledger?.memberNames || {};
  const isExp = r.type === 'expense';

  const rows = [
    [CalendarDays, '日期', `${r.date.replace(/-/g, '/')} ${weekday(r.date)}`],
    [Tag, '分類', <><span className="cat-icon sm" style={{ background: cat?.color }}><CatGlyph icon={cat?.icon || 'tag'} /></span>{cat?.name || '已刪除分類'}<small className="muted">（{isExp ? '支出' : '收入'}）</small></>],
    [StickyNote, '備註', r.note ? <span className="detail-note">{r.note}</span> : <span className="muted">（無）</span>],
    Object.keys(members).length > 1 && r.createdBy ? [User, '記錄者', members[r.createdBy] || '已離開的成員'] : null,
    r.recurringId ? [Repeat, '來源', '固定收支自動產生'] : null,
    r.imported ? [FileInput, '來源', r.imported === 'smoney' ? '從簡單記帳 SMoney 匯入' : 'CSV 匯入'] : null,
    [Clock, '建立時間', fmtTime(r.createdAt) + (r.updatedAt ? `（${fmtTime(r.updatedAt)} 修改）` : '')],
  ].filter(Boolean);

  return (
    <Modal onClose={onClose} depth={depth} className="rec-detail">
      <div className={`detail-hero ${r.type}`}>
        <CloseBtn depth={depth} onClose={onClose} />
        <span className="cat-icon lg" style={{ background: cat?.color }}><CatGlyph icon={cat?.icon || 'tag'} /></span>
        <div className="detail-hero-text">
          <small>{isExp ? '支出' : '收入'} · {cat?.name || '未分類'}</small>
          <b>{r.note || cat?.name || '未分類'}</b>
        </div>
        <div className="detail-hero-amt">{isExp ? '$-' : '$'}{fmt(r.amount)}</div>
      </div>

      <div className="detail-fields">
        {rows.map(([I, k, v], i) => (
          <div key={i} className="detail-field">
            <span className="detail-k"><I size={16} strokeWidth={2.4} />{k}</span>
            <span className="detail-v">{v}</span>
          </div>
        ))}
      </div>


      <div className="detail-actions">
        <button className="big-btn" onClick={() => onEdit(r)}><Pencil size={18} strokeWidth={2.6} /> 編輯</button>
        <button className="big-btn alt" onClick={() => onDuplicate(r)}><CopyPlus size={18} strokeWidth={2.6} /> 再記一筆</button>
        <button className="big-btn danger" onClick={() => onDelete(r)}><Trash2 size={18} strokeWidth={2.6} /> 刪除</button>
      </div>
    </Modal>
  );
}

// ---------------- 期間明細（某一天／某個月／自訂區間） ----------------
// 內容本體：彈跳視窗與月曆右側面板共用
export function RangeBody({ s, from, to, label, type = 'all', nav, onOpenRecord, closeBtn = null, swipe = {} }) {
  const list = useMemo(() => s.records.filter((r) => r.date >= from && r.date <= to && (type === 'all' || r.type === type)), [s.records, from, to, type]);
  const [filter, setFilter] = useState(null); // 篩選分類：`${type}|${categoryId}`
  const shown = filter ? list.filter((r) => `${r.type}|${r.categoryId}` === filter) : list;
  const shownTotal = shown.reduce((a, r) => a + (r.type === 'expense' ? -r.amount : r.amount), 0);
  const exp = list.filter((r) => r.type === 'expense').reduce((a, r) => a + r.amount, 0);
  const inc = list.filter((r) => r.type === 'income').reduce((a, r) => a + r.amount, 0);
  const cats = useMemo(() => {
    const m = new Map();
    list.forEach((r) => { const k = `${r.type}|${r.categoryId}`; m.set(k, (m.get(k) || 0) + r.amount); });
    return [...m.entries()].map(([k, v]) => { const [t, id] = k.split('|'); return { type: t, id, value: v, cat: s.catMap[id] }; })
      .sort((a, b) => (a.type === b.type ? b.value - a.value : a.type === 'expense' ? -1 : 1));
  }, [list, s.catMap]);
  // 切換日期後，篩選中的分類若沒有紀錄也保留標籤，方便清除
  const chips = filter && !cats.some((c) => `${c.type}|${c.id}` === filter)
    ? [...cats, { type: filter.split('|')[0], id: filter.split('|')[1], value: 0, cat: s.catMap[filter.split('|')[1]] }]
    : cats;
  const filterCat = filter ? s.catMap[filter.split('|')[1]] : null;
  const single = from === to;
  const heroClass = type === 'income' ? 'income' : type === 'expense' ? 'expense' : 'neutral';
  const typeLabel = type === 'income' ? '收入' : type === 'expense' ? '支出' : '收支';
  const net = inc - exp;

  return (
    <div className="range-body" {...swipe}>
      <div className={`detail-hero ${heroClass}`}>
        {closeBtn}
        <span className="cat-icon lg range-ico"><CalendarDays size="1em" /></span>
        <div className="detail-hero-text">
          <small>{typeLabel}明細{single ? ` · ${weekday(from)}` : ''}</small>
          <b>{label}</b>
        </div>
        <div className="detail-hero-amt">
          {type === 'expense' ? `-${money(exp)}` : type === 'income' ? money(inc) : `${net < 0 ? '$-' : '$'}${fmt(Math.abs(net))}`}
        </div>
      </div>
      {nav}

      <div className="detail-stats three">
        <div className="exp"><small>支出</small><b>{money(exp)}</b></div>
        <div className="inc"><small>收入</small><b>{money(inc)}</b></div>
        <div><small>筆數</small><b>{list.length}</b></div>
      </div>

      {chips.length > 0 && (
        <div className={`range-cats ${filter ? 'filtering' : ''}`}>
          {chips.map((c) => (
            <button key={c.type + c.id} className={`cat-chip ${filter === `${c.type}|${c.id}` ? 'on' : ''}`} aria-pressed={filter === `${c.type}|${c.id}`}
              onClick={() => setFilter((f) => (f === `${c.type}|${c.id}` ? null : `${c.type}|${c.id}`))}>
              <span className="chip-dot" style={{ background: c.cat?.color }}><CatGlyph icon={c.cat?.icon || 'tag'} /></span>
              {c.cat?.name || '未分類'}<small className={c.type === 'expense' ? 'neg' : 'pos'}>{c.type === 'expense' ? '-' : '+'}{fmt(c.value)}</small>
            </button>
          ))}
        </div>
      )}

      {filter && (
        <div className="filter-bar">
          <span>篩選「{filterCat?.name || '未分類'}」· {shown.length} 筆 · 合計 <b className={shownTotal < 0 ? 'neg' : 'pos'}>{shownTotal < 0 ? `$-${fmt(-shownTotal)}` : money(shownTotal)}</b></span>
          <button className="link" onClick={() => setFilter(null)}>清除</button>
        </div>
      )}

      <div className="detail-list">
        <RecordList records={shown} catMap={s.catMap} onEdit={onOpenRecord} members={s.ledger?.memberNames} dayClickable={!single} hideDayHeader={single}
          empty={filter ? `${single ? '這天' : '這段期間'}沒有「${filterCat?.name || '未分類'}」的紀錄` : single ? '這天沒有紀錄' : '這段期間沒有紀錄'} />
      </div>
    </div>
  );
}

export function RangeDetail({ s, from: from0, to: to0, label: label0, type = 'all', onClose, onOpenRecord, depth = 0, isTop = true }) {
  const rng = useShiftableRange({ from: from0, to: to0, label: label0, isTop });
  return (
    <Modal onClose={onClose} depth={depth} className="range-detail" swipe={rng.swipe}>
      <RangeBody s={s} from={rng.from} to={rng.to} label={rng.label} type={type} onOpenRecord={onOpenRecord}
        nav={<RangeNav r={rng} />} closeBtn={<CloseBtn depth={depth} onClose={onClose} />} />
    </Modal>
  );
}

// 月曆右側（手機在下方）的當日明細面板；日期由月曆控制
export function DayPanel({ s, date, onChange, onOpenRecord }) {
  const prev = addDays(date, -1), next = addDays(date, 1);
  const short = (d) => `${Number(d.slice(5, 7))}/${Number(d.slice(8))}`;
  const touch = useRef(null);
  const swipe = {
    onTouchStart: (e) => { touch.current = [e.touches[0].clientX, e.touches[0].clientY]; },
    onTouchEnd: (e) => {
      if (!touch.current) return;
      const dx = e.changedTouches[0].clientX - touch.current[0], dy = e.changedTouches[0].clientY - touch.current[1];
      touch.current = null;
      if (Math.abs(dx) > 60 && Math.abs(dy) < 50) onChange(dx < 0 ? next : prev);
    },
  };
  const isToday = date === todayKey();
  const nav = (
    <div className="range-nav">
      <button onClick={() => onChange(prev)} aria-label="前一天"><ChevronLeft size={18} strokeWidth={2.8} />{short(prev)}</button>
      <span className="range-nav-mid">
        {isToday ? <small>今天</small> : <button className="link" onClick={() => onChange(todayKey())}>回到今天</button>}
      </span>
      <button onClick={() => onChange(next)} aria-label="後一天">{short(next)}<ChevronRight size={18} strokeWidth={2.8} /></button>
    </div>
  );
  return (
    <div className="day-panel">
      <RangeBody s={s} from={date} to={date} label={`${date.replace(/-/g, '/')} ${weekday(date)}`} onOpenRecord={onOpenRecord} nav={nav} swipe={swipe} />
    </div>
  );
}
