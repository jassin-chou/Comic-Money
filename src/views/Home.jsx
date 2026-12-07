import { useMemo, useState } from 'react';
import Donut from '../components/Donut.jsx';
import RecordList from '../components/RecordList.jsx';
import CalendarView from './CalendarView.jsx';
import { fmt, money, sumBy, signed, todayKey } from '../lib/utils.js';
import { CatGlyph } from '../lib/icons.jsx';
import { useDetail } from '../lib/detailContext.js';
import { ChevronLeft, ChevronRight, Menu, CalendarDays, ArrowLeftRight, Eye, EyeOff, Target, List } from 'lucide-react';

export function periodRecords(records, p) {
  const prefix = p.mode === 'year' ? `${p.y}` : `${p.y}-${String(p.m).padStart(2, '0')}`;
  return records.filter((r) => r.date?.startsWith(prefix));
}

export function periodRange(p) {
  const mm = String(p.m).padStart(2, '0');
  return p.mode === 'year'
    ? { from: `${p.y}-01-01`, to: `${p.y}-12-31`, label: `${p.y}年` }
    : { from: `${p.y}-${mm}-01`, to: `${p.y}-${mm}-${new Date(p.y, p.m, 0).getDate()}`, label: `${p.y}年${p.m}月` };
}

export function byCategory(list, type, catMap) {
  const m = new Map();
  list.filter((r) => r.type === type).forEach((r) => m.set(r.categoryId, (m.get(r.categoryId) || 0) + Number(r.amount)));
  return [...m.entries()]
    .map(([id, value]) => ({ id, value, cat: catMap[id], color: catMap[id]?.color || '#ccc', label: catMap[id]?.name || '未分類' }))
    .sort((a, b) => b.value - a.value);
}

export default function Home({ s, period, setPeriod, onEdit, onCategory, onMenu, onReport, homeMode, setHomeMode, isDesktop }) {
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
  const { openRange, openCategory } = useDetail();
  const calMode = homeMode === 'calendar' && period.mode === 'month';
  const range = periodRange(period);
  const openType = (type) => openRange({ ...range, type });
  const sliceCat = (type) => (d) => openCategory({ categoryId: d.id, type, ...range });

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
          <Menu size={26} strokeWidth={2.8} />
        </button>
        <div className="period-nav">
          <button onClick={() => shift(-1)} aria-label="上一期"><ChevronLeft size={22} strokeWidth={3} /></button>
          <span>{period.y}年{period.mode === 'month' ? ` ${period.m}月` : ''}</span>
          <button onClick={() => shift(1)} aria-label="下一期"><ChevronRight size={22} strokeWidth={3} /></button>
        </div>
        <button className="pill" onClick={() => setPeriod({ ...period, mode: period.mode === 'month' ? 'year' : 'month' })}>{unit}</button>
        <button className={`icon-btn plain ${homeMode === 'calendar' ? 'active' : ''}`} onClick={() => setHomeMode(homeMode === 'calendar' ? 'list' : 'calendar')} aria-label="月曆">
          <CalendarDays size={24} strokeWidth={2.4} />
        </button>
      </header>

      <div className={`home-grid ${calMode && isDesktop ? 'cal-only' : ''}`}>
      {!(calMode && isDesktop) && (
      <div className="home-left">
      <section className="summary">
        <button className="sum-label left" onClick={() => openType('expense')}>
          <span className="hl exp">{unit}支出</span>
          <b>{hide ? '****' : money(exp)}</b>
        </button>
        <button className="sum-label right" onClick={() => openType('income')}>
          <span className="hl inc">{unit}收入</span>
          <b>{hide ? '****' : money(inc)}</b>
        </button>
        <div className="donut-row">
          <Donut size={118} className="side" data={expCats.length ? expCats : []} onClick={() => onReport('expense')} onSlice={sliceCat('expense')} />
          <Donut size={208} className="main" thickness={0.3} data={[{ value: exp, color: 'var(--exp)', label: `${unit}支出`, kind: 'expense' }, { value: inc, color: 'var(--inc)', label: `${unit}收入`, kind: 'income' }]} offset={0} onSlice={(d) => openType(d.kind)}>
            <button className="center-btn" onClick={toggleTotal}>
              <small>{showTotal ? '總結餘' : `${unit}結餘`} <ArrowLeftRight size="0.95em" className="inline-ico" /></small>
              <b className={bal < 0 ? 'neg' : ''}>{hide ? '****' : signed(bal)}</b>
            </button>
            <button className="eye" onClick={toggleHide} aria-label="隱藏金額">{hide ? <EyeOff size={16} /> : <Eye size={16} />}</button>
          </Donut>
          <Donut size={118} className="side" data={incCats.length ? incCats : []} onClick={() => onReport('income')} onSlice={sliceCat('income')} />
        </div>
        {budget > 0 && (
          <button className="budget" onClick={() => openType('expense')}>
            <div className="budget-text">
              <span><Target size="1.05em" className="inline-ico" /> {unit}預算 {money(budget)}</span>
              <span className={exp > budget ? 'neg' : ''}>{exp > budget ? `超支 ${money(exp - budget)}` : `剩 ${money(budget - exp)}`}</span>
            </div>
            <div className="bar"><i style={{ width: `${Math.min(100, (exp / budget) * 100)}%`, background: exp > budget ? 'var(--expInk)' : exp / budget > 0.8 ? 'var(--accent)' : 'var(--inc)' }} /></div>
          </button>
        )}
      </section>
      {isDesktop && (
        <section className="card side-rank">
          <div className="card-title-row">
            <h3 className="card-title">{unit}支出排行</h3>
            <button className="link-btn" onClick={() => onReport('expense')}>看報表 <ChevronRight size="1em" className="inline-ico" /></button>
          </div>
          {expCats.length === 0 && <p className="muted">還沒有支出紀錄</p>}
          {expCats.slice(0, 6).map((c) => (
            <button className="rank-row" key={c.id} onClick={() => openCategory({ categoryId: c.id, type: 'expense', ...range })}>
              <span className="cat-icon sm" style={{ background: c.color }}><CatGlyph icon={c.cat?.icon || 'tag'} /></span>
              <span className="rank-main">
                <span className="rank-top"><span>{c.cat?.name || '已刪除分類'}</span><span>{((c.value / exp) * 100).toFixed(0)}%</span></span>
                <span className="bar"><i style={{ width: `${(c.value / expCats[0].value) * 100}%`, background: c.color }} /></span>
              </span>
              <b>{money(c.value)}</b>
            </button>
          ))}
          <div className="mini-stats">
            <button onClick={() => openRange(range)}><small>筆數</small><b>{list.length}</b></button>
            <button onClick={() => openType('expense')}><small>日均支出</small><b>{money(avgDaily(exp, period))}</b></button>
            <button onClick={() => openRange(range)}><small>{unit}結餘</small><b className={inc - exp < 0 ? 'neg' : 'pos'}>{signed(inc - exp)}</b></button>
          </div>
        </section>
      )}
      </div>
      )}

      <div className="home-right">
      {isDesktop && (
        <div className="right-head">
          <h2>{homeMode === 'calendar' && period.mode === 'month' ? '月曆' : '收支明細'}</h2>
          <div className="seg small">
            <button className={homeMode !== 'calendar' || period.mode !== 'month' ? 'on' : ''} onClick={() => setHomeMode('list')}><List size="1em" className="inline-ico" /> 列表</button>
            <button className={homeMode === 'calendar' && period.mode === 'month' ? 'on' : ''} onClick={() => { setHomeMode('calendar'); setPeriod({ ...period, mode: 'month' }); }}><CalendarDays size="1em" className="inline-ico" /> 月曆</button>
          </div>
        </div>
      )}
      {homeMode === 'calendar' && period.mode === 'month' ? (
        <CalendarView s={s} period={period} setPeriod={setPeriod} onEdit={onEdit} />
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
