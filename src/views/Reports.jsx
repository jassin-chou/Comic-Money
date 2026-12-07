import { useMemo, useState } from 'react';
import Donut from '../components/Donut.jsx';
import { byCategory } from './Home.jsx';
import { CatGlyph } from '../lib/icons.jsx';
import { useDetail } from '../lib/detailContext.js';
import { addDays, daysInMonth, fmt, money, pad, parseKey, sumBy, toKey, todayKey, signed } from '../lib/utils.js';

function rangeOf(preset, custom) {
  const t = new Date();
  const y = t.getFullYear(), m = t.getMonth() + 1;
  switch (preset) {
    case 'month': return [`${y}-${pad(m)}-01`, `${y}-${pad(m)}-${daysInMonth(y, m)}`];
    case 'last': { const d = new Date(y, m - 2, 1); const yy = d.getFullYear(), mm = d.getMonth() + 1; return [`${yy}-${pad(mm)}-01`, `${yy}-${pad(mm)}-${daysInMonth(yy, mm)}`]; }
    case 'half': return [toKey(new Date(y, m - 6, 1)), `${y}-${pad(m)}-${daysInMonth(y, m)}`];
    case 'year': return [`${y}-01-01`, `${y}-12-31`];
    default: return custom;
  }
}

export default function Reports({ s, initialType = 'expense', onEdit, onCategory }) {
  const [preset, setPreset] = useState('month');
  const [custom, setCustom] = useState([addDays(todayKey(), -29), todayKey()]);
  const [type, setType] = useState(initialType);
  const [from, to] = rangeOf(preset, custom);
  const { openRange, openCategory } = useDetail();
  const presetLabel = () => (preset === 'custom' ? `${from.replace(/-/g, '/')}～${to.replace(/-/g, '/')}` : { month: '本月', last: '上月', half: '近半年', year: '今年' }[preset]);

  const list = useMemo(() => s.records.filter((r) => r.date >= from && r.date <= to), [s.records, from, to]);
  const exp = sumBy(list, 'expense'), inc = sumBy(list, 'income');
  const cats = byCategory(list, type, s.catMap);
  const total = type === 'expense' ? exp : inc;

  // 趨勢：區間 > 62 天以月為單位，否則以日為單位
  const trend = useMemo(() => {
    const days = Math.round((parseKey(to) - parseKey(from)) / 864e5) + 1;
    const buckets = [];
    if (days > 62) {
      const d = parseKey(from);
      d.setDate(1);
      while (toKey(d) <= to) {
        const key = toKey(d).slice(0, 7);
        buckets.push({ key, label: `${d.getMonth() + 1}月`, exp: 0, inc: 0 });
        d.setMonth(d.getMonth() + 1);
      }
      list.forEach((r) => { const b = buckets.find((x) => x.key === r.date.slice(0, 7)); if (b) b[r.type === 'expense' ? 'exp' : 'inc'] += r.amount; });
    } else {
      for (let k = from; k <= to; k = addDays(k, 1)) buckets.push({ key: k, label: String(Number(k.slice(8))), exp: 0, inc: 0 });
      const idx = Object.fromEntries(buckets.map((b, i) => [b.key, i]));
      list.forEach((r) => { const b = buckets[idx[r.date]]; if (b) b[r.type === 'expense' ? 'exp' : 'inc'] += r.amount; });
    }
    return buckets;
  }, [list, from, to]);
  const max = Math.max(1, ...trend.map((b) => Math.max(b.exp, b.inc)));
  const openBucket = (b) => {
    if (b.key.length === 7) {
      const [y, m] = b.key.split('-').map(Number);
      openRange({ from: `${b.key}-01`, to: `${b.key}-${daysInMonth(y, m)}`, label: `${y}年${m}月` });
    } else openRange({ from: b.key, to: b.key, label: b.key.replace(/-/g, '/') });
  };
  const presets = [['month', '本月'], ['last', '上月'], ['half', '近半年'], ['year', '今年'], ['custom', '自訂']];

  return (
    <div className="page">
      <h1 className="page-title">帳務報表</h1>
      <div className="chips-row">
        {presets.map(([k, l]) => <button key={k} className={`chip ${preset === k ? 'on' : ''}`} onClick={() => setPreset(k)}>{l}</button>)}
      </div>
      {preset === 'custom' && (
        <div className="range-inputs">
          <input type="date" value={custom[0]} onChange={(e) => setCustom([e.target.value, custom[1]])} />
          <span>～</span>
          <input type="date" value={custom[1]} onChange={(e) => setCustom([custom[0], e.target.value])} />
        </div>
      )}
      <p className="range-text">{from.replace(/-/g, '/')} ～ {to.replace(/-/g, '/')}</p>

      <div className="stat-row">
        <button className="stat card exp" onClick={() => openRange({ from, to, label: presetLabel(), type: 'expense' })}><small>支出</small><b>{money(exp)}</b></button>
        <button className="stat card inc" onClick={() => openRange({ from, to, label: presetLabel(), type: 'income' })}><small>收入</small><b>{money(inc)}</b></button>
        <button className="stat card" onClick={() => openRange({ from, to, label: presetLabel() })}><small>結餘</small><b className={inc - exp < 0 ? 'neg' : ''}>{signed(inc - exp)}</b></button>
      </div>

      <div className="report-layout">
      <div className="card report-card">
        <div className="seg wide">
          <button className={type === 'expense' ? 'on exp' : ''} onClick={() => setType('expense')}>支出分類</button>
          <button className={type === 'income' ? 'on inc' : ''} onClick={() => setType('income')}>收入分類</button>
        </div>
        <div className="report-donut">
          <Donut size={220} data={cats} thickness={0.3} onSlice={(d) => openCategory({ categoryId: d.id, type, from, to, label: presetLabel() })}>
            <small>{type === 'expense' ? '總支出' : '總收入'}</small>
            <b>{money(total)}</b>
          </Donut>
        </div>
        {cats.length === 0 && <p className="muted center">這段期間沒有{type === 'expense' ? '支出' : '收入'}</p>}
        <div className="rank">
          {cats.map((c) => (
            <div key={c.id}>
              <button className="rank-row" onClick={() => openCategory({ categoryId: c.id, type, from, to, label: presetLabel() })}>
                <span className="cat-icon" style={{ background: c.color }}><CatGlyph icon={c.cat?.icon || 'tag'} /></span>
                <span className="rank-main">
                  <span className="rank-top"><span>{c.cat?.name || '已刪除分類'}</span><span>{((c.value / total) * 100).toFixed(1)}%</span></span>
                  <span className="bar"><i style={{ width: `${(c.value / cats[0].value) * 100}%`, background: c.color }} /></span>
                </span>
                <b>{money(c.value)}</b>
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="card trend-card">
        <h3 className="card-title">收支趨勢</h3>
        <div className="trend">
          {trend.map((b) => (
            <button key={b.key} className="trend-col" title={`${b.label} 支出 ${fmt(b.exp)} / 收入 ${fmt(b.inc)}`} onClick={() => openBucket(b)}>
              <div className="trend-bars">
                <i className="e" style={{ height: `${(b.exp / max) * 100}%` }} />
                <i className="i" style={{ height: `${(b.inc / max) * 100}%` }} />
              </div>
              <span>{trend.length > 20 && Number(b.label) % 5 !== 1 && !b.label.includes('月') ? '' : b.label}</span>
            </button>
          ))}
        </div>
        <div className="legend"><span><i className="e" />支出</span><span><i className="i" />收入</span></div>
      </div>
      </div>
    </div>
  );
}
