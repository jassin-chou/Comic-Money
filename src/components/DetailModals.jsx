// 彈跳視窗：分類明細、單筆紀錄明細
import { useMemo } from 'react';
import RecordList from './RecordList.jsx';
import { CatGlyph } from '../lib/icons.jsx';
import { fmt, money, weekday, parseKey, addDays } from '../lib/utils.js';
import { X, Pencil, Trash2, CopyPlus, CalendarDays, Tag, StickyNote, User, Repeat, Clock, FileInput, ChevronRight } from 'lucide-react';

function Modal({ onClose, children, className = '' }) {
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className={`sheet detail-sheet ${className}`} onClick={(e) => e.stopPropagation()}>{children}</div>
    </div>
  );
}

const fmtTime = (t) => {
  if (!t) return '';
  const d = new Date(t);
  return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

// ---------------- 分類明細 ----------------
export function CategoryDetail({ s, categoryId, type, from, to, label, onClose, onOpenRecord }) {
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
    <Modal onClose={onClose} className="cat-detail">
      <div className="detail-hero" style={{ background: cat?.color || 'var(--soft)' }}>
        <button className="icon-btn detail-close" onClick={onClose} aria-label="關閉"><X size={20} strokeWidth={2.6} /></button>
        <span className="cat-icon lg"><CatGlyph icon={cat?.icon || 'tag'} /></span>
        <div className="detail-hero-text">
          <small>{label} · {type === 'expense' ? '支出' : '收入'}</small>
          <b>{cat?.name || '已刪除分類'}</b>
        </div>
        <div className="detail-hero-amt">{type === 'expense' ? '-' : ''}{money(total)}</div>
      </div>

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
export function RecordDetail({ s, record, onClose, onEdit, onDelete, onDuplicate, onOpenCategory }) {
  const r = s.records.find((x) => x.id === record.id) || record; // 編輯後即時更新
  const cat = s.catMap[r.categoryId];
  const members = s.ledger?.memberNames || {};
  const isExp = r.type === 'expense';
  const monthKey = r.date.slice(0, 7);
  const sameMonth = s.records.filter((x) => x.categoryId === r.categoryId && x.type === r.type && x.date.startsWith(monthKey));
  const sameTotal = sameMonth.reduce((a, x) => a + x.amount, 0);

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
    <Modal onClose={onClose} className="rec-detail">
      <div className={`detail-hero ${r.type}`}>
        <button className="icon-btn detail-close" onClick={onClose} aria-label="關閉"><X size={20} strokeWidth={2.6} /></button>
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

      <button className="detail-link" onClick={() => onOpenCategory(r)}>
        <span>{Number(monthKey.slice(5))}月「{cat?.name || '未分類'}」共 {sameMonth.length} 筆，合計 {money(sameTotal)}</span>
        <ChevronRight size={18} />
      </button>

      <div className="detail-actions">
        <button className="big-btn" onClick={() => onEdit(r)}><Pencil size={18} strokeWidth={2.6} /> 編輯</button>
        <button className="big-btn alt" onClick={() => onDuplicate(r)}><CopyPlus size={18} strokeWidth={2.6} /> 再記一筆</button>
        <button className="big-btn danger" onClick={() => onDelete(r)}><Trash2 size={18} strokeWidth={2.6} /> 刪除</button>
      </div>
    </Modal>
  );
}

// ---------------- 期間明細（某一天／某個月／自訂區間） ----------------
export function RangeDetail({ s, from, to, label, type = 'all', onClose, onOpenRecord, onOpenCategory }) {
  const list = useMemo(() => s.records.filter((r) => r.date >= from && r.date <= to && (type === 'all' || r.type === type)), [s.records, from, to, type]);
  const exp = list.filter((r) => r.type === 'expense').reduce((a, r) => a + r.amount, 0);
  const inc = list.filter((r) => r.type === 'income').reduce((a, r) => a + r.amount, 0);
  const cats = useMemo(() => {
    const m = new Map();
    list.forEach((r) => { const k = `${r.type}|${r.categoryId}`; m.set(k, (m.get(k) || 0) + r.amount); });
    return [...m.entries()].map(([k, v]) => { const [t, id] = k.split('|'); return { type: t, id, value: v, cat: s.catMap[id] }; })
      .sort((a, b) => (a.type === b.type ? b.value - a.value : a.type === 'expense' ? -1 : 1));
  }, [list, s.catMap]);
  const single = from === to;
  const heroClass = type === 'income' ? 'income' : type === 'expense' ? 'expense' : 'neutral';
  const typeLabel = type === 'income' ? '收入' : type === 'expense' ? '支出' : '收支';
  const net = inc - exp;

  return (
    <Modal onClose={onClose} className="range-detail">
      <div className={`detail-hero ${heroClass}`}>
        <button className="icon-btn detail-close" onClick={onClose} aria-label="關閉"><X size={20} strokeWidth={2.6} /></button>
        <span className="cat-icon lg range-ico"><CalendarDays size="1em" /></span>
        <div className="detail-hero-text">
          <small>{typeLabel}明細{single ? ` · ${weekday(from)}` : ''}</small>
          <b>{label}</b>
        </div>
        <div className="detail-hero-amt">
          {type === 'expense' ? `-${money(exp)}` : type === 'income' ? money(inc) : `${net < 0 ? '$-' : '$'}${fmt(Math.abs(net))}`}
        </div>
      </div>

      <div className="detail-stats three">
        <div className="exp"><small>支出</small><b>{money(exp)}</b></div>
        <div className="inc"><small>收入</small><b>{money(inc)}</b></div>
        <div><small>筆數</small><b>{list.length}</b></div>
      </div>

      {cats.length > 0 && (
        <div className="range-cats">
          {cats.map((c) => (
            <button key={c.type + c.id} className="import-cat" onClick={() => onOpenCategory({ categoryId: c.id, type: c.type, from, to, label })}>
              <span className="cat-icon sm" style={{ background: c.cat?.color }}><CatGlyph icon={c.cat?.icon || 'tag'} /></span>
              {c.cat?.name || '未分類'}<small className={c.type === 'expense' ? 'neg' : 'pos'}>{c.type === 'expense' ? '-' : '+'}{fmt(c.value)}</small>
            </button>
          ))}
        </div>
      )}

      <div className="detail-list">
        <RecordList records={list} catMap={s.catMap} onEdit={onOpenRecord} members={s.ledger?.memberNames} dayClickable={!single} empty="這段期間沒有紀錄" />
      </div>
    </Modal>
  );
}
