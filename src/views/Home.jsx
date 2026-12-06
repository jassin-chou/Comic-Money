import { useMemo, useState } from 'react';
import Donut from '../components/Donut.jsx';
import RecordList from '../components/RecordList.jsx';
import CalendarView from './CalendarView.jsx';
import { fmt, money, sumBy, signed, todayKey } from '../lib/utils.js';

export function periodRecords(records, p) {
  const prefix = p.mode === 'year' ? `${p.y}` : `${p.y}-${String(p.m).padStart(2, '0')}`;
  return records.filter((r) => r.date?.startsWith(prefix));
}

export function byCategory(list, type, catMap) {
  const m = new Map();
  list.filter((r) => r.type === type).forEach((r) => m.set(r.categoryId, (m.get(r.categoryId) || 0) + Number(r.amount)));
  return [...m.entries()]
    .map(([id, value]) => ({ id, value, cat: catMap[id], color: catMap[id]?.color || '#ccc' }))
    .sort((a, b) => b.value - a.value);
}

export default function Home({ s, period, setPeriod, onEdit, onMenu, onReport, homeMode, setHomeMode, isDesktop }) {
  const [hide, setHide] = useState(() => localStorage.getItem('cm-hide') === '1');
  const [showTotal, setShowTotal] = useState(() => localStorage.getItem('cm-total') !== '0');
  const list = useMemo(() => periodRecords(s.records, period), [s.records, period]);
  const exp = sumBy(list, 'expense');
  const inc = sumBy(list, 'income');
  const today = todayKey();
  const total = useMemo(() => s.records.filter((r) => r.date <= today).reduce((t, r) => t + (r.type === 'income' ? r.amount : -r.amount), 0), [s.records, today]);
  const expCats = byCategory(list, 'expense', s.catMap);
  const incCats = byCategory(list, 'income', s.catMap);
  const unit = period.mode === 'year' ? '年' : '月';
  const budget = Number(s.ledger?.budget || 0) * (period.mode === 'year' ? 12 : 1);

  const shift = (d) => {
    if (period.mode === 'year') return setPeriod({ ...period, y: period.y + d });
    let m = period.m + d, y = period.y;
    if (m < 1) { m = 12; y--; } if (m > 12) { m = 1; y++; }
    setPeriod({ ...period, y, m });
  };
  const toggleHide = () => { localStorage.setItem('cm-hide', hide ? '0' : '1'); setHide(!hide); };
  const toggleTotal = () => { localStorage.setItem('cm-total', showTotal ? '0' : '1'); setShowTotal(!showTotal); };
  const bal = showTotal ? total : inc - exp;

  return (
    <div className="home">
      <header className="topbar">
        <button className="icon-btn plain" onClick={onMenu} aria-label="選單">
          <svg width="24" height="20" viewBox="0 0 24 20"><path d="M2 3h20M2 10h14M2 17h18" stroke="currentColor" strokeWidth="3" strokeLinecap="round" /></svg>
        </button>
        <div className="period-nav">
          <button onClick={() => shift(-1)} aria-label="上一期">◀</button>
          <span>{period.y}年{period.mode === 'month' ? ` ${period.m}月` : ''}</span>
          <button onClick={() => shift(1)} aria-label="下一期">▶</button>
        </div>
        <button className="pill" onClick={() => setPeriod({ ...period, mode: period.mode === 'month' ? 'year' : 'month' })}>{unit}</button>
        <button className={`icon-btn plain ${homeMode === 'calendar' ? 'active' : ''}`} onClick={() => setHomeMode(homeMode === 'calendar' ? 'list' : 'calendar')} aria-label="日曆">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4"><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M3 10h18M8 3v4M16 3v4" strokeLinecap="round" /><circle cx="8" cy="15" r="1" fill="currentColor" /><circle cx="12" cy="15" r="1" fill="currentColor" /><circle cx="16" cy="15" r="1" fill="currentColor" /></svg>
        </button>
      </header>

      <div className="home-grid">
      <div className="home-left">
      <section className="summary">
        <div className="sum-label left">
          <span className="hl exp">{unit}支出</span>
          <b>{hide ? '****' : money(exp)}</b>
        </div>
        <div className="sum-label right">
          <span className="hl inc">{unit}收入</span>
          <b>{hide ? '****' : money(inc)}</b>
        </div>
        <div className="donut-row">
          <Donut size={118} className="side" data={expCats.length ? expCats : []} onClick={() => onReport('expense')} />
          <Donut size={208} className="main" thickness={0.3} data={[{ value: exp, color: 'var(--exp)' }, { value: inc, color: 'var(--inc)' }]} offset={0}>
            <button className="center-btn" onClick={toggleTotal}>
              <span className="coin">💰</span>
              <small>{showTotal ? '總結餘' : `${unit}結餘`} ⇆</small>
              <b className={bal < 0 ? 'neg' : ''}>{hide ? '****' : signed(bal)}</b>
            </button>
            <button className="eye" onClick={toggleHide} aria-label="隱藏金額">{hide ? '🙈' : '👁'}</button>
          </Donut>
          <Donut size={118} className="side" data={incCats.length ? incCats : []} onClick={() => onReport('income')} />
        </div>
        {budget > 0 && (
          <div className="budget">
            <div className="budget-text">
              <span>🎯 {unit}預算 {money(budget)}</span>
              <span className={exp > budget ? 'neg' : ''}>{exp > budget ? `超支 ${money(exp - budget)}` : `剩 ${money(budget - exp)}`}</span>
            </div>
            <div className="bar"><i style={{ width: `${Math.min(100, (exp / budget) * 100)}%`, background: exp > budget ? 'var(--expInk)' : exp / budget > 0.8 ? 'var(--accent)' : 'var(--inc)' }} /></div>
          </div>
        )}
      </section>
      {isDesktop && (
        <section className="card side-rank">
          <div className="card-title-row">
            <h3 className="card-title">{unit}支出排行</h3>
            <button className="link-btn" onClick={() => onReport('expense')}>看報表 ›</button>
          </div>
          {expCats.length === 0 && <p className="muted">還沒有支出紀錄</p>}
          {expCats.slice(0, 6).map((c) => (
            <div className="rank-row" key={c.id}>
              <span className="cat-icon sm" style={{ background: c.color }}>{c.cat?.icon || '❔'}</span>
              <span className="rank-main">
                <span className="rank-top"><span>{c.cat?.name || '已刪除分類'}</span><span>{((c.value / exp) * 100).toFixed(0)}%</span></span>
                <span className="bar"><i style={{ width: `${(c.value / expCats[0].value) * 100}%`, background: c.color }} /></span>
              </span>
              <b>{money(c.value)}</b>
            </div>
          ))}
          <div className="mini-stats">
            <div><small>筆數</small><b>{list.length}</b></div>
            <div><small>日均支出</small><b>{money(avgDaily(exp, period))}</b></div>
            <div><small>{unit}結餘</small><b className={inc - exp < 0 ? 'neg' : 'pos'}>{signed(inc - exp)}</b></div>
          </div>
        </section>
      )}
      </div>

      <div className="home-right">
      {isDesktop && (
        <div className="right-head">
          <h2>{homeMode === 'calendar' && period.mode === 'month' ? '日曆' : '收支明細'}</h2>
          <div className="seg small">
            <button className={homeMode !== 'calendar' || period.mode !== 'month' ? 'on' : ''} onClick={() => setHomeMode('list')}>📋 列表</button>
            <button className={homeMode === 'calendar' && period.mode === 'month' ? 'on' : ''} onClick={() => { setHomeMode('calendar'); setPeriod({ ...period, mode: 'month' }); }}>📅 日曆</button>
          </div>
        </div>
      )}
      {homeMode === 'calendar' && period.mode === 'month' ? (
        <CalendarView s={s} period={period} onEdit={onEdit} />
      ) : (
        <RecordList records={list} catMap={s.catMap} onEdit={onEdit} members={s.ledger?.memberNames} />
      )}
      {!isDesktop && <p className="foot-hint">共 {list.length} 筆 · 平均每日支出 {money(avgDaily(exp, period))}</p>}
      </div>
      </div>
    </div>
  );
}

function avgDaily(exp, p) {
  const now = new Date();
  let days;
  if (p.mode === 'year') {
    days = p.y === now.getFullYear() ? Math.ceil((now - new Date(p.y, 0, 1)) / 864e5) || 1 : 365;
  } else {
    const dim = new Date(p.y, p.m, 0).getDate();
    days = p.y === now.getFullYear() && p.m === now.getMonth() + 1 ? now.getDate() : dim;
  }
  return Math.round(exp / Math.max(days, 1));
}
export { fmt };
